/* Kuro PC World - the owner's own music library, stored locally in IndexedDB (nothing is uploaded anywhere).
   Two object stores: "meta" (small records: title, artist, duration, cover thumbnail) and "blobs" (the audio files),
   so the playlist can be listed without reading every file. Tags are read in the browser: ID3v1/v2 (mp3), MP4 ilst (m4a/aac),
   FLAC and Ogg Vorbis/Opus comments; the filename is the fallback title. */
(function () {
  'use strict';
  const DB = 'kuro-music', STORE_META = 'meta', STORE_BLOB = 'blobs';
  const EXT = /\.(mp3|m4a|m4b|aac|mp4|wav|wave|ogg|oga|opus|flac|weba|webm|caf|aif|aiff)$/i;
  let db = null, metas = [], failed = false, readyP = null;
  const mem = {};
  const listeners = [];
  const emit = () => listeners.forEach((f) => { try { f(); } catch (e) { /* ignore */ } });
  const uid = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function openDb() {
    return new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('no-idb')); return; }
      let r;
      try { r = indexedDB.open(DB, 1); } catch (e) { rej(e); return; }
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore(STORE_META, { keyPath: 'id' }); d.createObjectStore(STORE_BLOB); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error || new Error('idb-error'));
      r.onblocked = () => rej(new Error('idb-blocked'));
    });
  }
  function run(stores, mode, fn) {
    return new Promise((res, rej) => {
      let t;
      try { t = db.transaction(stores, mode); } catch (e) { rej(e); return; }
      let out;
      try { out = fn(t); } catch (e) { rej(e); try { t.abort(); } catch (x) { /* ignore */ } return; }
      t.oncomplete = () => res(out && 'result' in out ? out.result : out);
      t.onerror = () => rej(t.error || new Error('tx-error'));
      t.onabort = () => rej(t.error || new Error('tx-abort'));
    });
  }
  const isQuota = (e) => !!e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014 || /quota/i.test(String(e.message || '')));

  /* ---------- tag parsing ---------- */
  const u8 = (buf) => new Uint8Array(buf);
  const u32be = (a, o) => ((a[o] << 24) | (a[o + 1] << 16) | (a[o + 2] << 8) | a[o + 3]) >>> 0;
  const u32le = (a, o) => (a[o] | (a[o + 1] << 8) | (a[o + 2] << 16) | (a[o + 3] << 24)) >>> 0;
  const synchsafe = (a, o) => ((a[o] & 127) << 21) | ((a[o + 1] & 127) << 14) | ((a[o + 2] & 127) << 7) | (a[o + 3] & 127);
  const ascii = (a, o, n) => { let s = ''; for (let i = 0; i < n && o + i < a.length; i++) s += String.fromCharCode(a[o + i]); return s; };
  const clean = (s) => String(s || '').replace(/\u0000+/g, ' ').replace(/^\uFEFF/, '').trim();
  function decodeText(b, enc) {
    try {
      if (enc === 3) return clean(new TextDecoder('utf-8').decode(b));
      if (enc === 1) {
        if (b[0] === 0xFE && b[1] === 0xFF) return clean(new TextDecoder('utf-16be').decode(b.subarray(2)));
        if (b[0] === 0xFF && b[1] === 0xFE) return clean(new TextDecoder('utf-16le').decode(b.subarray(2)));
        return clean(new TextDecoder('utf-16le').decode(b));
      }
      if (enc === 2) return clean(new TextDecoder('utf-16be').decode(b));
      return clean(new TextDecoder('windows-1252').decode(b));
    } catch (e) { return ''; }
  }
  const slice = async (file, a, b) => u8(await file.slice(a, b).arrayBuffer());

  function parseVorbisComments(a, o, end, tags) {
    const vlen = u32le(a, o); o += 4 + vlen;
    const n = u32le(a, o); o += 4;
    for (let i = 0; i < n && o + 4 <= end; i++) {
      const l = u32le(a, o); o += 4;
      if (o + l > end) break;
      const s = new TextDecoder('utf-8').decode(a.subarray(o, o + l)); o += l;
      const k = s.indexOf('=');
      if (k < 0) continue;
      const key = s.slice(0, k).toUpperCase(), val = clean(s.slice(k + 1));
      if (key === 'TITLE' && !tags.title) tags.title = val;
      else if (key === 'ARTIST' && !tags.artist) tags.artist = val;
      else if (key === 'ALBUM' && !tags.album) tags.album = val;
    }
  }

  async function readId3(file, tags) {
    const head = await slice(file, 0, 10);
    if (ascii(head, 0, 3) === 'ID3') {
      const ver = head[3], flags = head[5];
      const size = synchsafe(head, 6);
      if (size > 0 && size < 24 * 1024 * 1024) {
        const a = await slice(file, 10, 10 + size);
        let o = 0;
        if (flags & 0x40) o = ver === 4 ? synchsafe(a, 0) : u32be(a, 0) + 4;
        const idLen = ver === 2 ? 3 : 4, hLen = ver === 2 ? 6 : 10;
        while (o + hLen <= a.length) {
          const id = ascii(a, o, idLen);
          if (!/^[A-Z0-9]{3,4}$/.test(id)) break;
          const fs = ver === 2 ? ((a[o + 3] << 16) | (a[o + 4] << 8) | a[o + 5]) : ver === 4 ? synchsafe(a, o + 4) : u32be(a, o + 4);
          const ds = o + hLen, de = ds + fs;
          if (fs <= 0 || de > a.length) break;
          const f = a.subarray(ds, de);
          const text = () => decodeText(f.subarray(1), f[0]);
          if ((id === 'TIT2' || id === 'TT2') && !tags.title) tags.title = text();
          else if ((id === 'TPE1' || id === 'TP1') && !tags.artist) tags.artist = text();
          else if ((id === 'TALB' || id === 'TAL') && !tags.album) tags.album = text();
          else if ((id === 'APIC' || id === 'PIC') && !tags.art) {
            const enc = f[0];
            let p = 1, mime;
            if (id === 'PIC') { mime = ascii(f, p, 3).toLowerCase() === 'png' ? 'image/png' : 'image/jpeg'; p += 3; } else { const z = f.indexOf(0, p); mime = ascii(f, p, z - p) || 'image/jpeg'; p = z + 1; }
            p += 1;
            if (enc === 1 || enc === 2) { while (p + 1 < f.length && !(f[p] === 0 && f[p + 1] === 0)) p += 2; p += 2; } else { const z = f.indexOf(0, p); p = z < 0 ? f.length : z + 1; }
            if (p < f.length) tags.art = new Blob([f.subarray(p)], { type: /^image\//.test(mime) ? mime : 'image/jpeg' });
          }
          o = de;
        }
      }
    }
    if (!tags.title && file.size > 128) {
      const t = await slice(file, file.size - 128, file.size);
      if (ascii(t, 0, 3) === 'TAG') {
        const g = (s, n) => clean(new TextDecoder('windows-1252').decode(t.subarray(s, s + n)));
        tags.title = g(3, 30); tags.artist = tags.artist || g(33, 30); tags.album = tags.album || g(63, 30);
      }
    }
  }

  function mp4Atoms(a, o, end) {
    const out = [];
    while (o + 8 <= end) {
      let size = u32be(a, o), hdr = 8;
      const type = ascii(a, o + 4, 4);
      if (size === 1) { size = u32be(a, o + 12); hdr = 16; } else if (size === 0) size = end - o;
      if (size < hdr || o + size > end) break;
      out.push({ type, s: o + hdr, e: o + size });
      o += size;
    }
    return out;
  }
  async function readMp4(file, tags) {
    let o = 0, moov = null;
    for (let guard = 0; guard < 64 && o + 8 <= file.size; guard++) {
      const h = await slice(file, o, o + 16);
      let size = u32be(h, 0);
      const type = ascii(h, 4, 4);
      if (size === 1) size = u32be(h, 12); else if (size === 0) size = file.size - o;
      if (size < 8) break;
      if (type === 'moov') { if (size < 32 * 1024 * 1024) moov = await slice(file, o, o + size); break; }
      o += size;
    }
    if (!moov) return;
    const find = (list, t) => list.find((x) => x.type === t);
    const m = find(mp4Atoms(moov, 0, moov.length), 'moov');
    if (!m) return;
    const udta = find(mp4Atoms(moov, m.s, m.e), 'udta');
    if (!udta) return;
    const meta = find(mp4Atoms(moov, udta.s, udta.e), 'meta');
    if (!meta) return;
    const ilst = find(mp4Atoms(moov, meta.s + 4, meta.e), 'ilst');
    if (!ilst) return;
    mp4Atoms(moov, ilst.s, ilst.e).forEach((it) => {
      const d = find(mp4Atoms(moov, it.s, it.e), 'data');
      if (!d) return;
      const flag = u32be(moov, d.s) & 0xFFFFFF, pay = moov.subarray(d.s + 8, d.e);
      if (it.type === '\u00a9nam' && !tags.title) tags.title = clean(new TextDecoder('utf-8').decode(pay));
      else if (it.type === '\u00a9ART' && !tags.artist) tags.artist = clean(new TextDecoder('utf-8').decode(pay));
      else if (it.type === '\u00a9alb' && !tags.album) tags.album = clean(new TextDecoder('utf-8').decode(pay));
      else if (it.type === 'covr' && !tags.art) tags.art = new Blob([pay], { type: flag === 14 ? 'image/png' : 'image/jpeg' });
    });
  }

  async function readFlac(file, tags) {
    let o = 4;
    for (let guard = 0; guard < 64 && o + 4 <= file.size; guard++) {
      const h = await slice(file, o, o + 4);
      const last = h[0] & 0x80, type = h[0] & 0x7f, len = (h[1] << 16) | (h[2] << 8) | h[3];
      if (type === 4 && len < 4 * 1024 * 1024) { const a = await slice(file, o + 4, o + 4 + len); parseVorbisComments(a, 0, a.length, tags); }
      else if (type === 6 && len < 16 * 1024 * 1024 && !tags.art) {
        const a = await slice(file, o + 4, o + 4 + len);
        let p = 4; const ml = u32be(a, p); p += 4; const mime = ascii(a, p, ml); p += ml;
        const dl = u32be(a, p); p += 4 + dl + 16;
        const n = u32be(a, p); p += 4;
        if (p + n <= a.length) tags.art = new Blob([a.subarray(p, p + n)], { type: mime || 'image/jpeg' });
      }
      if (last) break;
      o += 4 + len;
    }
  }

  async function readOgg(file, tags) {
    const a = await slice(file, 0, Math.min(file.size, 96 * 1024));
    let i = -1, skip = 0;
    for (let k = 0; k < a.length - 8; k++) {
      if (a[k] === 3 && ascii(a, k + 1, 6) === 'vorbis') { i = k; skip = 7; break; }
      if (a[k] === 0x4f && ascii(a, k, 8) === 'OpusTags') { i = k; skip = 8; break; }
    }
    if (i >= 0) { try { parseVorbisComments(a, i + skip, a.length, tags); } catch (e) { /* ignore */ } }
  }

  async function readTags(file) {
    const tags = { title: '', artist: '', album: '', art: null };
    const head = await slice(file, 0, 12);
    try {
      if (ascii(head, 0, 3) === 'ID3' || (head[0] === 0xFF && (head[1] & 0xE0) === 0xE0)) await readId3(file, tags);
      else if (ascii(head, 4, 4) === 'ftyp') await readMp4(file, tags);
      else if (ascii(head, 0, 4) === 'fLaC') await readFlac(file, tags);
      else if (ascii(head, 0, 4) === 'OggS') await readOgg(file, tags);
    } catch (e) { /* tags are optional */ }
    return tags;
  }

  function thumb(blob) {
    return new Promise((res) => {
      if (!blob) { res(null); return; }
      const url = URL.createObjectURL(blob), img = new Image();
      img.onload = () => {
        try {
          const S = 160, c = document.createElement('canvas'); c.width = S; c.height = S;
          const x = c.getContext('2d'), m = Math.min(img.width, img.height), sx = (img.width - m) / 2, sy = (img.height - m) / 2;
          x.drawImage(img, sx, sy, m, m, 0, 0, S, S);
          res(c.toDataURL('image/jpeg', 0.8));
        } catch (e) { res(null); }
        URL.revokeObjectURL(url);
      };
      img.onerror = () => { URL.revokeObjectURL(url); res(null); };
      img.src = url;
    });
  }

  /* resolves the duration in seconds (0 = unknown), rejects when the browser cannot decode the file */
  function probe(src, cors) {
    return new Promise((res, rej) => {
      const a = new Audio();
      let done = false;
      const fin = (fn, v) => { if (done) return; done = true; clearTimeout(tm); a.removeAttribute('src'); try { a.load(); } catch (e) { /* ignore */ } fn(v); };
      const tm = setTimeout(() => fin(res, 0), 9000);
      a.preload = 'metadata';
      if (cors) a.crossOrigin = 'anonymous';
      a.onloadedmetadata = () => fin(res, isFinite(a.duration) ? a.duration : 0);
      a.onerror = () => fin(rej, new Error('unsupported'));
      a.src = src;
    });
  }

  const baseName = (n) => String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').trim() || 'Bài không tên';
  const sortMetas = () => metas.sort((a, b) => a.added - b.added);

  const Lib = {
    ready() { return readyP; },
    persistent() { return !failed; },
    list() { return metas.slice(); },
    get(id) { return metas.find((m) => m.id === id) || null; },
    onChange(f) { listeners.push(f); return () => { const i = listeners.indexOf(f); if (i >= 0) listeners.splice(i, 1); }; },
    isAudioFile(f) { return !!f && (/^audio\//.test(f.type) || EXT.test(f.name || '')); },
    async add(file) {
      if (!Lib.isAudioFile(file)) { const e = new Error('not-audio'); e.vn = 'Tệp "' + file.name + '" không phải file nhạc.'; throw e; }
      const url = URL.createObjectURL(file);
      let dur = 0;
      try { dur = await probe(url); } catch (e) { URL.revokeObjectURL(url); const er = new Error('unsupported'); er.vn = 'Trình duyệt này không phát được định dạng của "' + file.name + '" (thử mp3, m4a/aac hoặc wav).'; throw er; }
      URL.revokeObjectURL(url);
      const tags = await readTags(file);
      const art = await thumb(tags.art);
      const meta = { id: uid(), kind: 'file', title: tags.title || baseName(file.name), artist: tags.artist || '', album: tags.album || '', name: file.name, type: file.type || '', size: file.size, dur, art, added: Date.now() };
      if (failed) { mem[meta.id] = file; } else {
        try {
          await run([STORE_META, STORE_BLOB], 'readwrite', (t) => { t.objectStore(STORE_BLOB).put(file, meta.id); t.objectStore(STORE_META).put(meta); });
        } catch (e) {
          const er = new Error(isQuota(e) ? 'quota' : 'store');
          er.quota = isQuota(e);
          er.vn = isQuota(e) ? 'Bộ nhớ trình duyệt đã đầy, không lưu được "' + file.name + '". Hãy xóa bớt bài hoặc giải phóng dung lượng.' : 'Không lưu được "' + file.name + '" vào bộ nhớ trình duyệt.';
          throw er;
        }
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      }
      metas.push(meta); sortMetas(); emit();
      return meta;
    },
    async addUrl(raw) {
      let u;
      try { u = new URL(String(raw).trim()); } catch (e) { const er = new Error('bad-url'); er.vn = 'Đường dẫn không hợp lệ.'; throw er; }
      if (!/^https?:$/.test(u.protocol)) { const er = new Error('bad-url'); er.vn = 'Chỉ hỗ trợ đường dẫn http(s).'; throw er; }
      if (location.protocol === 'https:' && u.protocol === 'http:') { const er = new Error('mixed'); er.vn = 'Trang chạy HTTPS nên trình duyệt chặn đường dẫn http://. Hãy dùng https://.'; throw er; }
      let dur = 0;
      try { dur = await probe(u.href, true); } catch (e) { const er = new Error('cors'); er.vn = 'Không nạp được đường dẫn này: máy chủ có thể không cho phép (CORS) hoặc đó không phải file nhạc trực tiếp.'; throw er; }
      const seg = decodeURIComponent((u.pathname.split('/').pop() || '').trim());
      const meta = { id: uid(), kind: 'url', url: u.href, title: baseName(seg) === 'Bài không tên' ? u.hostname : baseName(seg), artist: u.hostname, album: '', name: seg, type: '', size: 0, dur, art: null, added: Date.now() };
      if (!failed) {
        try { await run([STORE_META], 'readwrite', (t) => { t.objectStore(STORE_META).put(meta); }); } catch (e) { const er = new Error('store'); er.quota = isQuota(e); er.vn = isQuota(e) ? 'Bộ nhớ trình duyệt đã đầy.' : 'Không lưu được đường dẫn.'; throw er; }
      }
      metas.push(meta); sortMetas(); emit();
      return meta;
    },
    async rename(id, title) {
      const m = Lib.get(id); if (!m) return;
      m.title = clean(title) || m.title;
      if (!failed) { try { await run([STORE_META], 'readwrite', (t) => { t.objectStore(STORE_META).put(m); }); } catch (e) { /* ignore */ } }
      emit();
    },
    async remove(id) {
      metas = metas.filter((m) => m.id !== id);
      delete mem[id];
      if (!failed) { try { await run([STORE_META, STORE_BLOB], 'readwrite', (t) => { t.objectStore(STORE_META).delete(id); t.objectStore(STORE_BLOB).delete(id); }); } catch (e) { /* ignore */ } }
      emit();
    },
    async blobOf(id) {
      if (mem[id]) return mem[id];
      if (failed || !db) return null;
      try { return await run([STORE_BLOB], 'readonly', (t) => t.objectStore(STORE_BLOB).get(id)); } catch (e) { return null; }
    },
    /* { own: bytes of the owner's files, used/quota: browser-wide estimate when available } */
    async usage() {
      const own = metas.reduce((a, m) => a + (m.size || 0), 0);
      let used = 0, quota = 0;
      try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); used = e.usage || 0; quota = e.quota || 0; } } catch (e) { /* ignore */ }
      return { own, used, quota, count: metas.length, persistent: !failed };
    }
  };

  readyP = openDb().then((d) => { db = d; return run([STORE_META], 'readonly', (t) => t.objectStore(STORE_META).getAll()); })
    .then((rows) => { metas = rows || []; sortMetas(); emit(); })
    .catch(() => { failed = true; })
    .then(() => true);

  window.KuroLib = Lib;
})();
