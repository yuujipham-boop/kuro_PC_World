/* Kuro PC World - interactivity: characters, shop devices (config list), popup panels, highlights.
   To add a device: push an entry to DEVICES (id, label, box in tile coords + height, and open()/act()). */
(function () {
  'use strict';
  const R = window.KuroR, D = window.KuroData, SL = window.KuroSlides, AU = window.KuroAudio;
  const P = R.P;
  let app = null;

  const h = (tag, cls, text, parent) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  };
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];

  /* ================= devices (add more here) ================= */
  const DEVICES = [
    { id: 'jukebox', label: 'Máy phát nhạc', box: { minx: 8.3, miny: 12.7, maxx: 9.15, maxy: 13.4, h: 82 }, open: openMusic },
    { id: 'tv', label: 'TV sản phẩm', box: { minx: 7.2, miny: 6.5, maxx: 8.9, maxy: 7.05, h: 68 }, open: openTv },
    { id: 'bench', label: 'Bàn sửa chữa', box: { minx: 13.7, miny: 8.9, maxx: 17.6, maxy: 10.3, h: 80 }, open: openTickets },
    { id: 'counter', label: 'Quầy thu ngân', box: { minx: 10.1, miny: 3.3, maxx: 14.3, maxy: 4.5, h: 74 }, open: openPromos },
    { id: 'sale', label: 'Biển khuyến mãi', box: { minx: 8.95, miny: 6.45, maxx: 9.95, maxy: 6.88, h: 62 }, open: openSale },
    { id: 'umbrella', label: 'Bật/tắt mưa', box: { minx: 14.58, miny: 0.15, maxx: 15.08, maxy: 0.7, h: 50 }, act: toggleRain }
  ];

  /* ---------- geometry ---------- */
  function hullOf(b) {
    const pts = [];
    [0, b.h].forEach((z) => [[b.minx, b.miny], [b.maxx, b.miny], [b.maxx, b.maxy], [b.minx, b.maxy]].forEach((c) => pts.push(P(c[0], c[1], z))));
    pts.sort((a, c) => a[0] - c[0] || a[1] - c[1]);
    const cross = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]);
    const lo = [], up = [];
    pts.forEach((p) => { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    lo.pop(); up.pop();
    const hull = lo.concat(up);
    const cx = hull.reduce((s, p) => s + p[0], 0) / hull.length, cy = hull.reduce((s, p) => s + p[1], 0) / hull.length;
    return hull.map((p) => { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * 3.5, p[1] + dy / l * 3.5]; });
  }
  function inside(poly, x, y) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  DEVICES.forEach((d) => {
    d.hull = hullOf(d.box);
    d.depth = (d.box.minx + d.box.maxx + d.box.miny + d.box.maxy) / 2;
    d.area = Math.abs(d.hull.reduce((s, p, k) => { const q = d.hull[(k + 1) % d.hull.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    d.top = d.hull.reduce((m, p) => (p[1] < m[1] ? p : m), d.hull[0]);
    d.cxw = d.hull.reduce((s, p) => s + p[0], 0) / d.hull.length;
    d.maxx = Math.max(...d.hull.map((p) => p[0]));
  });

  /* ---------- target picking ---------- */
  function pickTarget(wx, wy) {
    const cand = [];
    app.order.map((k) => app.chars[k]).filter((c) => c.px).forEach((c) => { if (c.hit(wx, wy)) cand.push({ type: 'actor', obj: c, y: c.px[1] }); });
    if (app.extraTargets) app.extraTargets(wx, wy).forEach((t) => cand.push(t));
    if (cand.length) { cand.sort((a, b) => b.y - a.y); return cand[0]; }
    if (app.cat.hit(wx, wy)) return { type: 'cat', obj: app.cat };
    let best = null;
    DEVICES.forEach((d) => { if (inside(d.hull, wx, wy) && (!best || d.area < best.area)) best = d; });
    return best ? { type: 'device', obj: best } : null;
  }

  /* ================= popup shell ================= */
  let popup, popupKind = null, popupDev = null, popupActor = null, cleanup = null, idleTimer = 0;
  let hoverId = null, hoverActor = null;

  function closePopup() {
    if (cleanup) { cleanup(); cleanup = null; }
    popup.hidden = true; popup.textContent = ''; popup.className = 'popup';
    if (popupActor) { popupActor.hold = false; popupActor.holdUntil = Math.max(popupActor.holdUntil || 0, performance.now() + 900); }
    popupKind = null; popupDev = null; popupActor = null;
    clearTimeout(idleTimer);
  }
  function openShell(title, cls) {
    closePopup();
    popup.hidden = false; popup.className = 'popup ' + (cls || '') + (app.narrow() ? ' sheet' : '');
    const head = h('div', 'pp-head', null, popup);
    h('div', 'pp-title', title, head);
    const x = h('button', 'pp-x', '×', head); x.type = 'button'; x.setAttribute('aria-label', 'Đóng');
    x.addEventListener('click', closePopup);
    return h('div', 'pp-body', null, popup);
  }
  function placePopup() {
    if (popup.hidden || popup.classList.contains('sheet')) return;
    const W = app.wrapSize(), pw = popup.offsetWidth, ph = popup.offsetHeight;
    let x, y;
    if (popupActor) {
      const sc = app.scale(), s = app.toScreen(popupActor.px[0], popupActor.px[1]), half = 40 * sc + 14;
      x = s[0] + half;
      if (x + pw > W.w - 6) x = s[0] - half - pw;
      y = s[1] - ph / 2 - 36 * sc;
    } else if (popupDev) {
      const d = popupDev, s = app.toScreen(d.maxx, d.top[1]), s2 = app.toScreen(d.cxw, d.top[1]);
      x = s[0] + 12; y = s2[1] - 10;
      if (x + pw > W.w - 6) x = app.toScreen(Math.min(...d.hull.map((p) => p[0])), 0)[0] - pw - 12;
    } else { x = W.w - pw - 8; y = 48; }
    popup.style.transform = 'translate(' + Math.round(Math.max(6, Math.min(W.w - pw - 6, x))) + 'px,' + Math.round(Math.max(6, Math.min(W.h - ph - 6, y))) + 'px)';
  }

  /* ================= device panels ================= */
  /* ---- music player: built-in CC0 tracks + the owner's own files (IndexedDB) ---- */
  let musicUI = null;
  const fmtT = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
  const fmtMB = (b) => (b >= 1e9 ? (b / 1e9).toFixed(2) + ' GB' : (b / 1e6).toFixed(b >= 1e8 ? 0 : 1) + ' MB').replace('.', ',');
  const hasFiles = (e) => !!(e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0);

  async function addFilesUI(files) {
    const arr = Array.prototype.slice.call(files || []);
    if (!arr.length) return;
    if (!musicUI) openMusic(null);
    const say = (t, k) => { if (musicUI) musicUI.say(t, k); };
    say('Đang thêm ' + arr.length + ' tệp...', '');
    const res = await AU.addFiles(arr, (i, f) => say('Đang xử lý ' + (i + 1) + '/' + arr.length + ': ' + f.name, ''));
    const parts = [];
    if (res.added.length) parts.push('Đã thêm ' + res.added.length + ' bài vào danh sách.');
    res.errors.forEach((e) => parts.push(e));
    say(parts.join(' '), res.errors.length ? 'bad' : 'good');
    if (res.added.length && !AU.isPlaying()) AU.selectId(res.added[0].id, true);
    if (musicUI) musicUI.refreshUsage();
  }

  function openMusic(dev) {
    const body = openShell('Máy phát nhạc · Kuro Radio', 'music');
    popupKind = 'music'; popupDev = dev || null;
    const np = h('div', 'mu-nowrow', null, body);
    const cover = h('div', 'mu-cover', null, np);
    const np2 = h('div', 'mu-now', null, np);
    const npName = h('b', null, '', np2), npVibe = h('span', null, '', np2);
    const eq = h('canvas', 'mu-eq', null, body); eq.width = 280; eq.height = 44;
    const seekRow = h('div', 'mu-seek', null, body);
    const tCur = h('span', null, '0:00', seekRow);
    const seek = h('input', null, null, seekRow); seek.type = 'range'; seek.min = 0; seek.max = 1000; seek.value = 0; seek.setAttribute('aria-label', 'Tua bài');
    const tTot = h('span', null, '0:00', seekRow);
    const ctrl = h('div', 'mu-ctrl', null, body);
    const mk = (cls, html, label, fn) => { const b = h('button', 'ppb ' + cls, null, ctrl); b.type = 'button'; b.innerHTML = html; b.setAttribute('aria-label', label); b.addEventListener('click', () => { AU.unlock(); fn(); }); return b; };
    const bShuf = mk('sm', '&#8644;', 'Phát ngẫu nhiên', () => AU.setShuffle(!AU.state().shuffle));
    mk('', '&#9664;&#9664;', 'Bài trước', () => AU.prev());
    const bPlay = mk('big', '&#9654;', 'Phát / tạm dừng', () => AU.toggle());
    mk('', '&#9654;&#9654;', 'Bài kế', () => AU.next());
    const bRep = mk('sm', '&#8635;', 'Lặp lại', () => { const r = AU.state().repeat; AU.setRepeat(r === 'all' ? 'one' : r === 'one' ? 'off' : 'all'); });
    const vol = h('div', 'mu-vol', null, body);
    h('span', null, 'Âm lượng', vol);
    const rng = h('input', null, null, vol); rng.type = 'range'; rng.min = 0; rng.max = 100; rng.step = 1; rng.setAttribute('aria-label', 'Âm lượng');
    const vtxt = h('span', 'mu-vp', '', vol);
    rng.addEventListener('input', () => { AU.unlock(); AU.setVolume(rng.value / 100); });

    const acts = h('div', 'mu-acts2', null, body);
    const fi = h('input', null, null, acts); fi.type = 'file'; fi.multiple = true; fi.style.display = 'none';
    fi.accept = 'audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac';
    fi.addEventListener('change', () => { const f = fi.files; addFilesUI(f); setTimeout(() => { try { fi.value = ''; } catch (e) { /* ignore */ } }, 0); });
    const bUp = h('button', 'ppb act pink', '+ Tải nhạc lên', acts); bUp.type = 'button';
    bUp.addEventListener('click', () => { AU.unlock(); fi.click(); });
    const bUrl = h('button', 'ppb act', 'Thêm URL', acts); bUrl.type = 'button';
    const bEdit = h('button', 'ppb act', 'Sửa danh sách', acts); bEdit.type = 'button';
    const urlRow = h('div', 'mu-url', null, body); urlRow.hidden = true;
    const ui = h('input', null, null, urlRow); ui.type = 'url'; ui.placeholder = 'https://.../bai-hat.mp3'; ui.setAttribute('aria-label', 'Đường dẫn file nhạc'); ui.autocapitalize = 'off'; ui.spellcheck = false;
    const uGo = h('button', 'ppb act', 'Thêm', urlRow); uGo.type = 'button';
    const status = h('div', 'mu-status', '', body);
    const usage = h('div', 'mu-usage', null, body);
    const ubar = h('div', 'mu-ubar', null, usage); const ufill = h('i', null, null, ubar);
    const utxt = h('span', null, '', usage);
    const list = h('div', 'mu-list', null, body);
    h('p', 'mu-note', 'Nhạc của bạn chỉ lưu trong trình duyệt này (IndexedDB), không tải lên máy chủ nào. Hỗ trợ mp3, m4a/AAC, wav, ogg, flac tùy trình duyệt. Có thể kéo thả file vào trang (máy tính). Nhạc chiptune có sẵn do trang tự tạo bằng WebAudio (CC0).', body);

    let editing = false;
    const say = (t, k) => { status.textContent = t || ''; status.className = 'mu-status' + (k ? ' ' + k : ''); status.hidden = !t; };
    say('');
    const refreshUsage = () => {
      if (!window.KuroLib) return;
      window.KuroLib.usage().then((u) => {
        if (!musicUI) return;
        let t = u.count ? 'Nhạc của bạn: ' + u.count + ' mục · ' + fmtMB(u.own) : 'Chưa có nhạc của bạn.';
        if (u.quota) t += ' · Trình duyệt: đã dùng ' + fmtMB(u.used) + ' / ' + fmtMB(u.quota);
        if (!u.persistent) t += ' · Không lưu lâu dài được (chế độ riêng tư?): nhạc sẽ mất khi đóng trang.';
        utxt.textContent = t;
        ufill.style.width = (u.quota ? Math.max(u.own ? 2 : 0, Math.min(100, u.own / u.quota * 100)) : 0) + '%';
      });
    };
    bUrl.addEventListener('click', () => { urlRow.hidden = !urlRow.hidden; if (!urlRow.hidden) ui.focus(); });
    const goUrl = async () => {
      const v = ui.value.trim(); if (!v) return;
      say('Đang kiểm tra đường dẫn...', ''); uGo.disabled = true;
      try { const m = await AU.addUrl(v); ui.value = ''; urlRow.hidden = true; say('Đã thêm "' + m.title + '".', 'good'); if (!AU.isPlaying()) AU.selectId(m.id, true); } catch (e) { say(e.vn || 'Không thêm được đường dẫn.', 'bad'); }
      uGo.disabled = false; refreshUsage();
    };
    uGo.addEventListener('click', goUrl);
    ui.addEventListener('keydown', (e) => { if (e.key === 'Enter') goUrl(); });
    bEdit.addEventListener('click', () => { editing = !editing; list.classList.toggle('editing', editing); bEdit.classList.toggle('on', editing); bEdit.textContent = editing ? 'Xong' : 'Sửa danh sách'; });

    const thumb = (el, it) => {
      el.textContent = ''; el.style.backgroundImage = '';
      el.className = el.className.replace(/ ?(k-\w+)/g, '') + ' k-' + it.kind;
      if (it.art) el.style.backgroundImage = 'url(' + it.art + ')'; else el.textContent = it.kind === 'builtin' ? '\u266B' : it.kind === 'url' ? '\u2601' : '\u266A';
    };
    const buildList = () => {
      list.textContent = '';
      const items = AU.list(), cur = AU.state().id;
      items.forEach((it, i) => {
        const row = h('div', 'mu-row' + (it.id === cur ? ' on' : ''), null, list);
        const b = h('button', 'mu-track', null, row); b.type = 'button';
        const th = h('span', 'mu-th', null, b); thumb(th, it);
        const tx = h('span', 'mu-tx', null, b);
        h('b', null, it.name, tx);
        h('span', null, (it.kind === 'builtin' ? it.vibe : (it.artist || (it.kind === 'url' ? 'Đường dẫn' : 'Nhạc của bạn'))) + (it.dur ? ' · ' + fmtT(it.dur) : ''), tx);
        b.addEventListener('click', () => { AU.unlock(); AU.selectId(it.id, true); });
        const ac = h('span', 'mu-rowacts', null, row);
        const sb = (txt, label, fn, dis) => { const x = h('button', 'mu-mini', txt, ac); x.type = 'button'; x.setAttribute('aria-label', label); x.disabled = !!dis; x.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); return x; };
        sb('\u25B2', 'Đưa lên', () => AU.move(it.id, -1), i === 0);
        sb('\u25BC', 'Đưa xuống', () => AU.move(it.id, 1), i === items.length - 1);
        if (it.kind !== 'builtin') {
          sb('\u270E', 'Đổi tên', () => { const n = window.prompt('Tên bài hát', it.name); if (n && n.trim()) AU.rename(it.id, n.trim()); });
          sb('\u2715', 'Xóa', () => { if (window.confirm('Xóa "' + it.name + '" khỏi máy phát nhạc?')) AU.remove(it.id).then(refreshUsage); });
        }
      });
    };
    let lastKey = '';
    const render = (s) => {
      npName.textContent = s.name;
      npVibe.textContent = (s.kind === 'builtin' ? s.vibe : (s.artist || s.vibe)) + (s.playing ? ' · đang phát' : ' · tạm dừng');
      const it = AU.list().find((x) => x.id === s.id); if (it) thumb(cover, it);
      bPlay.innerHTML = s.playing ? '&#10074;&#10074;' : '&#9654;';
      rng.value = Math.round(s.volume * 100); vtxt.textContent = Math.round(s.volume * 100) + '%';
      bShuf.classList.toggle('on', s.shuffle);
      bRep.innerHTML = s.repeat === 'one' ? '&#8635;1' : s.repeat === 'off' ? '&#8594;' : '&#8635;';
      bRep.classList.toggle('on', s.repeat !== 'off');
      bRep.setAttribute('aria-label', 'Lặp lại: ' + (s.repeat === 'one' ? 'một bài' : s.repeat === 'off' ? 'tắt' : 'cả danh sách'));
      seek.disabled = !AU.seekable();
      if (s.error) say(s.error, 'bad');
      const key = AU.list().map((x) => x.id + '|' + x.name + '|' + x.kind).join(',') + '#' + s.id;
      if (key !== lastKey) { lastKey = key; buildList(); }
    };
    render(AU.state());
    const off = AU.onChange(render);
    seek.addEventListener('input', () => { const d = AU.duration(); if (d) AU.seek(seek.value / 1000 * d); });
    let raf = 0, lastT = 0;
    const ec = eq.getContext('2d');
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const L = AU.levels(), t = performance.now() / 1000;
      ec.clearRect(0, 0, 280, 44);
      const n = 28;
      for (let i = 0; i < n; i++) {
        const v = L ? Math.min(1, L[Math.floor(i / 4)] * (0.75 + 0.25 * Math.sin(t * 6 + i))) : 0.06 + 0.03 * Math.sin(t * 2 + i * 0.5);
        const hh = 3 + v * 38;
        ec.fillStyle = 'hsl(' + (320 - i * 4.5) + ',90%,' + (L ? 62 : 45) + '%)';
        ec.fillRect(i * 10 + 1, 44 - hh, 7, hh);
      }
      if (t - lastT > 0.2 && document.activeElement !== seek) {
        lastT = t;
        const d = AU.duration(), p = AU.position();
        seek.value = d ? Math.min(1000, p / d * 1000) : 0;
        tCur.textContent = fmtT(p); tTot.textContent = d ? fmtT(d) : '--:--';
      }
    };
    loop();
    refreshUsage();
    musicUI = { say, refreshUsage };
    cleanup = () => { cancelAnimationFrame(raf); off(); musicUI = null; };
  }

  function installDrop() {
    let zone = null, depth = 0;
    const show = (v) => {
      if (v && !zone) { zone = document.createElement('div'); zone.className = 'drop-zone'; zone.textContent = 'Thả file nhạc vào đây để thêm vào máy phát nhạc'; document.body.appendChild(zone); }
      if (zone) zone.hidden = !v;
    };
    document.addEventListener('dragenter', (e) => { if (hasFiles(e)) { depth++; e.preventDefault(); show(true); } });
    document.addEventListener('dragover', (e) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
    document.addEventListener('dragleave', (e) => { if (hasFiles(e)) { depth = Math.max(0, depth - 1); if (!depth) show(false); } });
    document.addEventListener('drop', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault(); depth = 0; show(false);
      const files = Array.prototype.filter.call(e.dataTransfer.files, (f) => window.KuroLib && window.KuroLib.isAudioFile(f));
      if (files.length) { AU.unlock(); addFilesUI(files); }
    });
  }

  function openTv(dev) {
    const body = openShell('TV sản phẩm', 'tv');
    popupKind = 'tv'; popupDev = dev;
    const cv = h('canvas', 'tv-cv', null, body); cv.width = 288; cv.height = 176;
    const cap = h('div', 'tv-cap', '', body);
    const row = h('div', 'mu-ctrl', null, body);
    const mk = (html, label, fn) => { const b = h('button', 'ppb', null, row); b.type = 'button'; b.innerHTML = html; b.setAttribute('aria-label', label); b.addEventListener('click', fn); return b; };
    const idx = () => SL.current(app.env.t);
    mk('&#9664;', 'Slide trước', () => { SL.go(idx().i - 1, app.env.t); });
    const auto = mk('Tự chạy', 'Chạy tự động', () => { SL.manual = -1; });
    mk('&#9654;', 'Slide kế', () => { SL.go(idx().i + 1, app.env.t); });
    const cx = cv.getContext('2d');
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const cur = idx(), s = D.SLIDES[cur.k > 0.5 ? cur.next : cur.i];
      SL.draw(cx, 288, 176, app.env.t);
      cap.textContent = s.title + ' · ' + s.price;
      auto.classList.toggle('on', cur.auto);
    };
    loop();
    cleanup = () => cancelAnimationFrame(raf);
  }

  function openTickets(dev) {
    const body = openShell('Phiếu sửa chữa', 'tickets');
    popupKind = 'tickets'; popupDev = dev;
    const kuro = app.chars.kuro, e = kuro && kuro.eff;
    if (e && e.state !== 'idle' && e.zone === 'repair' && e.task) {
      const now = h('div', 'tk-now', null, body);
      h('b', null, 'Kuro đang xử lý: ', now); now.append(e.task);
    }
    h('p', 'mu-note', 'Dữ liệu mẫu (sửa trong js/data.js)', body);
    const list = h('div', 'tk-list', null, body);
    D.TICKETS.forEach((t) => {
      const c = h('div', 'tk ' + t.status, null, list);
      const top = h('div', 'tk-top', null, c);
      h('b', null, '#' + t.id, top); h('span', 'tk-badge', D.TICKET_STATUS[t.status], top);
      h('div', 'tk-dev', t.device, c); h('div', 'tk-issue', t.issue, c);
      const bar = h('div', 'tk-bar', null, c); const fill = h('i', null, null, bar); fill.style.width = t.pct + '%';
      h('div', 'tk-eta', t.eta, c);
    });
  }

  function openSale(dev) {
    const Sale = window.KuroSale;
    const body = openShell('Biển khuyến mãi', 'sale');
    popupKind = 'sale'; popupDev = dev || null;
    if (!Sale) return;
    let cur = Sale.get();
    const prev = h('div', 'sale-prev', null, body);
    const board = h('div', 'sale-board', null, prev);
    const ico = h('div', 'sale-board-ico', '', board);
    const t1 = h('b', null, '', board);
    const t2 = h('span', null, '', board);
    const field = (label, key, max) => {
      const wrap = h('label', 'sale-lab', null, body);
      h('span', null, label, wrap);
      const input = h('input', null, null, wrap);
      input.type = 'text';
      input.maxLength = max;
      input.value = cur[key] || '';
      input.autocomplete = 'off';
      input.autocapitalize = 'characters';
      input.spellcheck = false;
      input.setAttribute('aria-label', label);
      input.addEventListener('input', () => { cur[key] = input.value; commit(); });
      return input;
    };
    const titleIn = field('Dòng chữ', 'title', 10);
    const lineIn = field('Dòng phụ', 'line', 12);
    h('div', 'sale-k', 'Màu', body);
    const colors = h('div', 'sale-row', null, body);
    [['classic', 'Gốc']].concat(Sale.PRESETS.map((id) => [id, id])).forEach((pair) => {
      const id = pair[0];
      const pal = Sale.colorOf(id);
      const names = { classic: 'Gốc', pink: 'Hồng', cyan: 'Xanh', gold: 'Vàng', purple: 'Tím', red: 'Đỏ' };
      const b = h('button', 'sale-swatch', null, colors);
      b.type = 'button';
      b.dataset.color = id;
      b.style.background = pal.face;
      b.setAttribute('aria-label', names[id] || id);
      b.addEventListener('click', () => { cur.color = id; commit(); });
    });
    h('div', 'sale-k', 'Hình', body);
    const icons = h('div', 'sale-row', null, body);
    [['cat', 'Mèo'], ['bolt', 'Sét'], ['gift', 'Quà'], ['none', 'Không']].forEach((pair) => {
      const b = h('button', 'sale-ico', pair[1], icons);
      b.type = 'button';
      b.dataset.icon = pair[0];
      b.setAttribute('aria-label', pair[1]);
      b.addEventListener('click', () => { cur.icon = pair[0]; commit(); });
    });
    const done = h('button', 'ppb sale-save', 'Xong', body);
    done.type = 'button';
    done.addEventListener('click', () => { commit(); closePopup(); });
    function paint() {
      const pal = Sale.colorOf(cur.color);
      board.style.background = pal.face;
      board.style.color = pal.ink;
      board.style.borderColor = pal.edge;
      t1.textContent = (cur.title || '').trim() || 'SALE';
      t2.textContent = (cur.line || '').trim();
      t2.hidden = !t2.textContent;
      ico.textContent = cur.icon === 'cat' ? 'Mèo' : cur.icon === 'bolt' ? 'Sét' : cur.icon === 'gift' ? 'Quà' : '';
      ico.hidden = cur.icon === 'none';
      colors.querySelectorAll('.sale-swatch').forEach((b) => {
        const on = b.dataset.color === cur.color;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      icons.querySelectorAll('.sale-ico').forEach((b) => {
        const on = b.dataset.icon === cur.icon;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
    function commit() {
      const focused = document.activeElement;
      cur = Sale.set({ title: titleIn.value, line: lineIn.value, color: cur.color, icon: cur.icon });
      if (focused !== titleIn) titleIn.value = cur.title;
      if (focused !== lineIn) lineIn.value = cur.line;
      paint();
    }
    titleIn.addEventListener('blur', () => { titleIn.value = Sale.get().title; paint(); });
    lineIn.addEventListener('blur', () => { lineIn.value = Sale.get().line; paint(); });
    paint();
  }

  function openPromos(dev) {
    const body = openShell('Khuyến mãi hôm nay', 'promos');
    popupKind = 'promos'; popupDev = dev;
    D.PROMOS.forEach((p) => {
      const c = h('div', 'pm', null, body); c.style.setProperty('--c', p.color);
      h('span', 'pm-tag', p.tag, c);
      const m = h('div', 'pm-main', null, c);
      h('b', null, p.title, m); h('span', null, p.note, m);
      const b = h('button', 'ppb pm-code', p.code, c); b.type = 'button'; b.title = 'Sao chép mã';
      b.addEventListener('click', () => {
        const done = () => { b.textContent = 'Đã chép'; setTimeout(() => { b.textContent = p.code; }, 1200); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(p.code).then(done, done); else done();
      });
    });
    h('p', 'mu-note', 'Mã minh họa, chưa áp dụng thật.', body);
  }

  function toggleRain(dev) {
    const on = app.toggleRain();
    toast(on ? 'Mưa: bật' : 'Mưa: tắt', dev.cxw, dev.top[1] - 6);
  }

  /* ---------- toast ---------- */
  function toast(text, wx, wy) {
    const s = app.toScreen(wx, wy);
    const t = h('div', 'toast', text, app.bubblesEl);
    t.style.transform = 'translate(' + Math.round(s[0]) + 'px,' + Math.round(s[1]) + 'px) translate(-50%,-100%)';
    setTimeout(() => t.classList.add('out'), 1100);
    setTimeout(() => t.remove(), 1600);
  }

  /* ================= characters ================= */
  const task = (ch) => (ch.eff && ch.eff.task) || '…';
  const LINES = {
    kuro: {
      greet: [
        { e: 'embarrassed', fx: ['sweat'], s: 'shy', t: 'Ch-chào Onii-sama... đ-đừng nhìn em chằm chằm như thế!' },
        { e: 'pout', fx: ['anger'], s: 'pout', t: 'Hmph! Onii-sama tới muộn đó nha. Em đâu có đợi anh đâu!' },
        { e: 'happy', fx: ['heart'], s: 'happy', t: 'Onii-sama! ...ừm, hoan nghênh đến Kuro PC World. Chỉ lần này thôi đấy!' }
      ],
      pat: [
        { e: 'embarrassed', fx: ['heart', 'sweat'], s: 'shy', t: 'H-hả?! Ai cho Onii-sama xoa đầu em... (đừng dừng lại cũng được)' },
        { e: 'pout', fx: ['anger'], s: 'pout', t: 'Đ-đừng xoa nữa! Tóc em rối hết rồi, Onii-sama baka!' },
        { e: 'happy', fx: ['heart', 'heart'], s: 'happy', t: 'Nya... dễ chịu... K-không phải em thích đâu nhé!' }
      ],
      poke: [
        { e: 'surprised', fx: ['exclaim'], s: 'surprise', t: 'Hyaa?! Đừng chọc em bất ngờ thế chứ, Onii-sama!' },
        { e: 'pout', fx: ['anger'], s: 'pout', t: 'Chọc nữa là em cắn đó!' }
      ],
      ask: (ch) => {
        const e = ch.eff || {};
        if (e.stale) return { e: 'sleepy', fx: [], s: 'shy', t: 'Zzz... em chưa ngủ đâu! Chỉ là lâu rồi chưa có việc mới thôi.' };
        if (e.state === 'working') return { e: 'pout', fx: ['spark'], s: 'pout', t: 'Em đang "' + task(ch) + '" đó, Onii-sama! Đ-đâu phải làm vì anh đâu nhé...' };
        if (e.state === 'thinking') return { e: 'surprised', fx: [], s: 'tap', t: 'Suỵt! Em đang nghĩ về "' + task(ch) + '"... đừng làm phiền!' };
        if (e.state === 'done') return { e: 'happy', fx: ['spark', 'heart'], s: 'happy', t: 'Em vừa xong "' + task(ch) + '" rồi nè! Khen em đi, Onii-sama!' };
        return { e: 'embarrassed', fx: [], s: 'shy', t: 'Em đang nghỉ chút thôi: "' + task(ch) + '". Chỉ chút thôi đó!' };
      }
    },
    yuki: {
      greet: [
        { e: 'happy', fx: ['heart'], s: 'happy', t: 'Chào anh. Hôm nay anh ghé xem bản dựng MV mới của mình nhé?' },
        { e: 'happy', fx: [], s: 'happy', t: 'Chào buổi tốt lành. Trà còn nóng đó, anh ngồi chơi chút nhé.' },
        { e: 'embarrassed', fx: ['sweat'], s: 'shy', t: 'Ơ... anh tới lúc nào vậy? Mình hơi giật mình.' }
      ],
      pat: [
        { e: 'embarrassed', fx: ['heart', 'sweat'], s: 'shy', t: 'Ưm... hơi nhột... nhưng dễ chịu. Cảm ơn anh.' },
        { e: 'happy', fx: ['heart'], s: 'happy', t: 'Fufu, anh nghịch ngợm thật đấy.' },
        { e: 'pout', fx: [], s: 'pout', t: 'Mình đang dựng cảnh quan trọng, đừng làm rối tóc mình chứ.' }
      ],
      poke: [
        { e: 'surprised', fx: ['exclaim'], s: 'surprise', t: 'A! Anh làm mình giật mình...' },
        { e: 'embarrassed', fx: ['sweat'], s: 'shy', t: 'Đừng chọc nữa, mình không ngủ gật đâu.' }
      ],
      ask: (ch) => {
        const e = ch.eff || {};
        if (e.stale) return { e: 'sleepy', fx: [], s: 'shy', t: 'Zzz... ừm? Mình mới chợp mắt thôi. Lâu rồi chưa có việc mới nên mình nghỉ.' };
        if (e.state === 'working') return { e: 'happy', fx: ['spark'], s: 'happy', t: 'Mình đang "' + task(ch) + '". Cảnh này cần thêm chút ánh sáng xanh nhạt.' };
        if (e.state === 'thinking') return { e: 'surprised', fx: [], s: 'tap', t: 'Mình đang cân nhắc: "' + task(ch) + '". Cho mình thêm một phút nhé.' };
        if (e.state === 'done') return { e: 'happy', fx: ['spark', 'heart'], s: 'happy', t: 'Xong "' + task(ch) + '" rồi. Mình khá hài lòng với kết quả.' };
        return { e: 'happy', fx: [], s: 'happy', t: 'Mình đang nghỉ: "' + task(ch) + '". Trà hôm nay ngon lắm.' };
      }
    }
  };
  const ACTIONS = [['greet', 'Chào'], ['pat', 'Xoa đầu'], ['ask', 'Hỏi đang làm gì'], ['poke', 'Chọc']];
  const last = {};
  function pickLine(ch, kind) {
    const set = LINES[ch.key] || LINES.yuki;
    const v = set[kind];
    if (typeof v === 'function') return v(ch);
    let i, tries = 0;
    do { i = Math.floor(Math.random() * v.length); tries++; } while (v.length > 1 && last[ch.key + kind] === i && tries < 6);
    last[ch.key + kind] = i;
    return v[i];
  }
  function doAction(ch, kind) {
    const L = pickLine(ch, kind);
    const sec = Math.min(8, 3.4 + L.t.length * 0.045);
    ch.react(L.e, sec, L.fx);
    app.say(ch, L.t, sec);
    app.reveal(ch);
    AU.sfx.blip(L.s);
  }
  function openActor(ch) {
    const body = openShell(ch.cfg.name, 'actor');
    popupKind = 'actor'; popupActor = ch; ch.hold = true;
    popup.querySelector('.pp-head').classList.add('mini');
    const grid = h('div', 'act-grid', null, body);
    ACTIONS.forEach(([k, label]) => {
      const b = h('button', 'ppb act', label, grid); b.type = 'button';
      b.addEventListener('click', () => { closePopup(); doAction(ch, k); });
    });
    if (app.gameOn && app.gameOn() && app.gameActions) app.gameActions(ch).forEach(([label, fn]) => {
      const gb = h('button', 'ppb act', label, grid); gb.type = 'button';
      gb.addEventListener('click', () => { closePopup(); fn(); });
    });
    const p = h('button', 'ppb act ghost', 'Hồ sơ', grid); p.type = 'button';
    p.addEventListener('click', () => { closePopup(); app.openModal(ch.key); });
    resetIdle();
    app.reveal(ch);
    ch.react(ch.state === 'idle' ? 'happy' : 'surprised', 1.6, []);
    AU.sfx.blip('tap');
  }
  function resetIdle() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (popupKind === 'actor') closePopup(); }, 14000); }

  /* ================= public API ================= */
  function openDevice(d) {
    if (app.deviceHook && app.deviceHook(d.id)) return;
    if (d.act) { d.act(d); return; }
    d.open(d);
  }
  const INT = {
    init(a) {
      app = a;
      popup = document.getElementById('popup');
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !popup.hidden) closePopup(); });
      popup.addEventListener('pointerdown', (e) => e.stopPropagation());
      installDrop();
      const mb = document.getElementById('musicBtn');
      if (mb) mb.addEventListener('click', () => { if (popupKind === 'music' && !popupDev) closePopup(); else openMusic(null); });
      const hint = document.getElementById('hint');
      if (hint) setTimeout(() => hint.classList.add('off'), 9000);
    },
    hover(wx, wy) {
      const t = pickTarget(wx, wy);
      hoverId = t && t.type === 'device' ? t.obj.id : null;
      hoverActor = t && t.type !== 'device' ? t.obj : null;
      return !!t;
    },
    closeHover() { hoverId = null; hoverActor = null; },
    tap(wx, wy, ptype) {
      const hint = document.getElementById('hint'); if (hint) hint.classList.add('off');
      const t = pickTarget(wx, wy);
      if (!t) return false;
      if (t.type === 'actor') { openActor(t.obj); hoverActor = ptype === 'mouse' ? t.obj : null; }
      else if (t.type === 'customer') { closePopup(); app.customerTap(t.obj); }
      else if (t.type === 'staff') { app.staffTap(t.obj); }
      else if (t.type === 'cat') { t.obj.pet(); AU.sfx.meow(); }
      else { openDevice(t.obj); }
      return true;
    },
    dismiss() { if (!popup.hidden) closePopup(); },
    update() { placePopup(); },
    draw(ctx, t, scale) {
      const lw = 1.6 / scale;
      const hl = (d, strong) => {
        ctx.save();
        ctx.beginPath(); d.hull.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
        const pulse = 0.5 + 0.5 * Math.sin(t * 5);
        ctx.fillStyle = 'rgba(125,252,255,' + (strong ? 0.2 : 0.12) + ')'; ctx.fill();
        ctx.shadowColor = '#3de8ff'; ctx.shadowBlur = (8 + pulse * 8) / scale * scale;
        ctx.strokeStyle = 'rgba(190,255,255,' + (0.75 + pulse * 0.25) + ')'; ctx.lineWidth = lw * (strong ? 1.5 : 1.1); ctx.setLineDash([6 / scale, 3 / scale]); ctx.lineDashOffset = -t * 14 / scale; ctx.stroke();
        ctx.restore();
        label(ctx, d.label, d.cxw, d.top[1] - 7 / scale, scale);
      };
      DEVICES.forEach((d) => { if (d.id === hoverId || (popupDev && popupDev.id === d.id)) hl(d, popupDev && popupDev.id === d.id); });
      const a = hoverActor || popupActor;
      if (a && a.px) {
        ctx.save();
        ctx.translate(a.px[0], a.px[1] + 1); ctx.scale(1, 0.42);
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.shadowColor = '#ff4da6'; ctx.shadowBlur = 8; ctx.lineWidth = 2.2 / scale / 0.42 * 0.7;
        ctx.beginPath(); ctx.arc(0, 0, 21 + Math.sin(t * 5) * 1.5, 0, 7); ctx.stroke();
        ctx.restore();
        if (a.cfg) label(ctx, a.cfg.name, a.px[0], a.headTop() - 14 / scale, scale, true);
        else label(ctx, a.gname || 'Mèo', a.px[0], a.px[1] - (a.gname ? 78 : 30), scale);
      }
    },
    openActor,
    isOpen() { return !popup.hidden; }
  };
  function label(ctx, str, x, y, scale, skip) {
    if (skip) return;
    const fs = Math.max(8, Math.min(13, 11 / scale));
    ctx.save();
    ctx.font = '800 ' + fs + 'px "Trebuchet MS","Segoe UI",Arial,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(str).width + fs * 1.2, hh = fs * 1.6;
    ctx.fillStyle = 'rgba(20,10,50,.88)';
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - w / 2, y - hh, w, hh, hh / 2); else ctx.rect(x - w / 2, y - hh, w, hh); ctx.fill();
    ctx.strokeStyle = '#7dfcff'; ctx.lineWidth = 1 / scale * 1.2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(str, x, y - hh / 2 + 0.5);
    ctx.restore();
  }
  window.KuroInteract = INT;
  INT.DEVICES = DEVICES;
})();
