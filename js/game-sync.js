/* Kuro PC World — đồng bộ tiến trình giữa thiết bị (mã / QR, không tài khoản). */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const UI = KG.ui;
  const { h, btn, sfx } = KG;
  const PREFIX = 'KURO2';
  const BACKUP_KEY = 'kuro-sync-backup-v1';
  const STORAGE_KEYS = ['kuro-game-v1', 'kuro-game-live-v1', 'kuro-music', 'kuro-music-order', 'kuro-rain', 'kuro-mode', 'kuro-mute', 'kuro-sale-sign'];
  const QR_MAX_URL = 2400;
  const CHUNK = 880;

  function checksum(str) {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0;
    return (hash >>> 0).toString(36);
  }

  function pageBase() {
    const cfg = window.KURO_CONFIG || {};
    if (cfg.SYNC_PAGE_URL) return cfg.SYNC_PAGE_URL;
    const p = location.pathname.replace(/[^/]*$/, '');
    return location.origin + p;
  }

  function readLs() {
    const ls = {};
    STORAGE_KEYS.forEach((k) => {
      try {
        const v = localStorage.getItem(k);
        if (v != null) ls[k] = v;
      } catch (e) { /* ignore */ }
    });
    ['kuro-game-v1-dbg', 'kuro-game-live-v1-dbg'].forEach((k) => {
      try {
        const v = localStorage.getItem(k);
        if (v != null) ls[k] = v;
      } catch (e) { /* ignore */ }
    });
    return ls;
  }

  function collectBundle() {
    KG.save();
    return { v: 2, t: Date.now(), ls: readLs() };
  }

  function bundleToCode(bundle) {
    if (typeof LZString === 'undefined') throw new Error('Thiếu thư viện nén (LZString).');
    const json = JSON.stringify(bundle);
    const body = LZString.compressToEncodedURIComponent(json);
    const cs = checksum(body);
    return PREFIX + '.' + body + '.' + cs;
  }

  function parseFullCode(raw) {
    const code = (raw || '').trim();
    const m = new RegExp('^' + PREFIX + '\\.([\\s\\S]+)\\.([a-z0-9]+)$').exec(code);
    if (!m) return null;
    if (checksum(m[1]) !== m[2]) throw new Error('Mã bị lỗi — checksum không khớp.');
    return { body: m[1], cs: m[2] };
  }

  function codeToBundle(code) {
    const parsed = parseFullCode(code);
    if (!parsed) {
      const legacy = /^KURO1\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)$/.exec((code || '').trim());
      if (!legacy) throw new Error('Mã không đúng định dạng. Hãy dán mã từ màn hình Xuất, hoặc quét đủ tất cả mã QR.');
      if (checksum(legacy[1]) !== legacy[2]) throw new Error('Mã bị lỗi — checksum không khớp.');
      const game = decodeURIComponent(escape(atob(legacy[1])));
      return { v: 2, t: Date.now(), ls: { 'kuro-game-v1': game } };
    }
    if (typeof LZString === 'undefined') throw new Error('Thiếu thư viện nén (LZString).');
    const json = LZString.decompressFromEncodedURIComponent(parsed.body);
    if (!json) throw new Error('Không giải nén được — mã có thể bị cắt hoặc hỏng.');
    let bundle;
    try { bundle = JSON.parse(json); } catch (e) { throw new Error('Dữ liệu bị hỏng sau khi giải nén.'); }
    if (!bundle || bundle.v !== 2 || !bundle.ls || typeof bundle.ls !== 'object') throw new Error('Gói lưu không đúng phiên bản.');
    if (!bundle.ls['kuro-game-v1']) throw new Error('Thiếu dữ liệu trò chơi trong mã.');
    return bundle;
  }

  function parsePartToken(raw) {
    const s = (raw || '').trim();
    const m = /^K2P(\d+)\|(\d+)\|([a-z0-9]+)\|([\s\S]+)$/.exec(s);
    if (!m) return null;
    return { i: +m[1], total: +m[2], cs: m[3], chunk: m[4] };
  }

  function isPartToken(s) { return /^K2P\d+\|\d+\|/.test((s || '').trim()); }

  function assembleParts(state) {
    const keys = Object.keys(state.parts).map(Number).sort((a, b) => a - b);
    if (keys.length !== state.total) return null;
    for (let k = 1; k <= state.total; k++) if (!state.parts[k]) return null;
    const body = keys.map((k) => state.parts[k]).join('');
    if (checksum(body) !== state.cs) throw new Error('Các mã QR không khớp — hãy quét lại từ đầu.');
    return PREFIX + '.' + body + '.' + state.cs;
  }

  function gameFromBundle(bundle) {
    try { return JSON.parse(bundle.ls['kuro-game-v1']); } catch (e) { return null; }
  }

  function countUpgrades(S) {
    if (!S) return 0;
    let n = Object.keys(S.upg || {}).length;
    if (S.shop && S.shop.tiers) n += Object.keys(S.shop.tiers).filter((k) => S.shop.tiers[k] > 1).length;
    if (S.shop && S.shop.decor) n += Object.keys(S.shop.decor).length;
    return n;
  }

  function preview(bundle) {
    const G = gameFromBundle(bundle);
    return {
      day: G && G.day,
      money: G && G.money,
      rep: G && G.rep,
      upgrades: countUpgrades(G),
      savedAt: G && G.savedAt,
      hasLive: !!bundle.ls['kuro-game-live-v1']
    };
  }

  function backupCurrent() {
    try {
      const snap = { t: Date.now(), ls: readLs() };
      localStorage.setItem(BACKUP_KEY, JSON.stringify(snap));
    } catch (e) { /* ignore */ }
  }

  function applyBundle(bundle, opts) {
    if (!opts || !opts.skipBackup) backupCurrent();
    Object.keys(bundle.ls).forEach((k) => {
      try { localStorage.setItem(k, bundle.ls[k]); } catch (e) { /* ignore */ }
    });
    STORAGE_KEYS.forEach((k) => {
      if (!bundle.ls[k]) try { localStorage.removeItem(k); } catch (e) { /* ignore */ }
    });
    KG.load();
    if (window.KuroAudio && KuroAudio.reloadFromStorage) KuroAudio.reloadFromStorage();
    if (window.KuroAudio && KuroAudio.setMuted) KuroAudio.setMuted(bundle.ls['kuro-mute'] === '1');
    KG.clearBuffs();
    const C = KG.cust, J = KG.jobs, F = KG.flow;
    if (C && J) {
      C.clear();
      J.list = [];
      try {
        const lr = bundle.ls['kuro-game-live-v1'];
        if (lr) {
          const live = JSON.parse(lr);
          if (live && live.custs && live.custs.length) J.list = C.restore(live.custs);
        }
      } catch (e) { /* ignore */ }
    }
    if (F) {
      F.lastTick = Math.min(KG.nowMs(), KG.S.savedAt || KG.nowMs());
      F.awayLog = null;
      F.awayShow = false;
      F.presenting = false;
      F.storyDue = false;
      if (F.app) {
        if (F.app.setRain && bundle.ls['kuro-rain'] != null) F.app.setRain(bundle.ls['kuro-rain'] === '1', false);
        F.app.refreshChars();
        if (F.app.fit) F.app.fit();
      }
      if (KG.active && F.resume) F.resume(KG.nowMs());
    }
    if (UI.updateBar) UI.updateBar(true);
  }

  function restoreBackup() {
    try {
      const raw = localStorage.getItem(BACKUP_KEY);
      if (!raw) throw new Error('Không có bản sao trước khi nhập.');
      const snap = JSON.parse(raw);
      applyBundle(snap, { skipBackup: true });
      localStorage.removeItem(BACKUP_KEY);
      return true;
    } catch (e) {
      throw e;
    }
  }

  function hasBackup() {
    try { return !!localStorage.getItem(BACKUP_KEY); } catch (e) { return false; }
  }

  function splitForQr(code) {
    const base = pageBase();
    const enc = encodeURIComponent(code);
    const link = base + '#import=' + enc;
    if (link.length <= QR_MAX_URL) return { mode: 'single', link, parts: [{ n: 1, total: 1, token: code, link }] };
    const parsed = parseFullCode(code);
    if (!parsed) return { mode: 'single', link, parts: [{ n: 1, total: 1, token: code, link }] };
    const chunks = [];
    for (let i = 0; i < parsed.body.length; i += CHUNK) chunks.push(parsed.body.slice(i, i + CHUNK));
    const total = chunks.length;
    const parts = chunks.map((chunk, idx) => {
      const n = idx + 1;
      const token = 'K2P' + n + '|' + total + '|' + parsed.cs + '|' + chunk;
      return { n, total, token, link: base + '#import=' + encodeURIComponent(token) };
    });
    return { mode: 'multi', link: parts[0].link, parts };
  }

  function drawQr(canvas, text) {
    if (typeof qrcode === 'undefined') return;
    const qr = qrcode(0, 'L');
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    const margin = 2;
    const size = Math.min(220, Math.floor(240 / n) * n);
    const cell = Math.max(2, Math.floor(size / n));
    const px = n * cell + margin * 2;
    canvas.width = canvas.height = px;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = '#0a0618';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) ctx.fillRect(margin + c * cell, margin + r * cell, cell, cell);
      }
    }
  }

  let pendingHash = null;
  let partState = null;

  function normalizeImportInput(raw) {
    let s = (raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) {
      const hash = (s.split('#')[1] || '');
      const hm = /(?:^|&)import=([^&]+)/.exec(hash.replace(/^#/, '')) || /^import=(.+)$/.exec(hash);
      if (hm) s = decodeURIComponent(hm[1]);
    }
    if (s.indexOf('#import=') >= 0) s = decodeURIComponent(s.split('#import=').pop());
    return s.trim();
  }

  function showImportPreview(bundle, onDone) {
    const p = preview(bundle);
    const m = UI.modal({ title: 'Nhập tiến trình', cls: 'menu sync-modal', accent: '#3de8ff' });
    h('p', 'gm-p', 'Xem trước dữ liệu từ mã. Chỉ nhập khi anh chắc chắn muốn ghi đè tiến trình trên máy này.', m.body);
    const grid = h('div', 'sync-preview', null, m.body);
    const cell = (label, val) => { const c = h('div', 'sync-prev-cell', null, grid); h('span', null, label, c); h('b', null, val, c); };
    cell('Ngày trong game', p.day != null ? String(p.day) : '—');
    cell('Tiền', p.money != null ? KG.fmt(p.money) : '—');
    cell('Danh tiếng', p.rep != null ? p.rep.toFixed(0) + '/100' : '—');
    cell('Nâng cấp / trang trí', String(p.upgrades));
    if (p.hasLive) h('p', 'gm-p small', 'Có khách đang trong tiệm — sẽ được khôi phục sau khi nhập.', m.body);
    h('p', 'gm-p small', 'Bản lưu hiện tại sẽ được sao lưu cục bộ một lần để anh có thể hoàn tác.', m.body);
    const row = h('div', 'sync-actions', null, m.foot);
    btn('Huỷ', 'gbtn', () => { m.close(); if (onDone) onDone(false); }, row);
    btn('Nhập và ghi đè', 'gbtn primary', () => {
      try {
        applyBundle(bundle);
        m.close();
        UI.closeAll();
        UI.toast('Đã nhập tiến trình từ mã đồng bộ', 'good');
        sfx('success');
        if (onDone) onDone(true);
      } catch (e) {
        UI.toast(e.message || 'Không nhập được', 'bad');
        sfx('error');
      }
    }, row);
  }

  function ingestPart(token, hostBody) {
    const part = parsePartToken(token);
    if (!part) return false;
    if (!partState || partState.cs !== part.cs || partState.total !== part.total) {
      partState = { cs: part.cs, total: part.total, parts: {} };
    }
    partState.parts[part.i] = part.chunk;
    const got = Object.keys(partState.parts).length;
    if (hostBody) {
      hostBody.innerHTML = '';
      h('p', 'gm-p', 'Đã nhận mã QR ' + part.i + '/' + part.total + '. ' + (got < part.total ? 'Quét tiếp mã tiếp theo.' : 'Đủ mã — đang xử lý…'), hostBody);
    }
    if (got < part.total) return true;
    const full = assembleParts(partState);
    partState = null;
    const bundle = codeToBundle(full);
    showImportPreview(bundle);
    return true;
  }

  UI.syncExport = function () {
    let code;
    try { code = bundleToCode(collectBundle()); } catch (e) {
      UI.toast(e.message || 'Không xuất được', 'bad');
      return;
    }
    const qrPlan = splitForQr(code);
    const m = UI.modal({ title: 'Xuất — Đồng bộ máy', cls: 'menu sync-modal', accent: '#ff4da6' });
    h('p', 'gm-p small', 'Nhạc tải lên không kèm theo — chỉ thứ tự playlist và cài đặt máy phát.', m.body);
    const qrWrap = h('div', 'sync-qr-wrap', null, m.body);
    if (qrPlan.mode === 'multi') {
      h('p', 'gm-p', 'Mã quá dài cho một QR — quét lần lượt ' + qrPlan.parts.length + ' mã sau (hoặc sao chép / chia sẻ chuỗi bên dưới).', qrWrap);
    }
    let partIdx = 0;
    const canvas = h('canvas', 'sync-qr', null, qrWrap);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Mã QR đồng bộ');
    const qrLabel = h('p', 'sync-qr-label', null, qrWrap);
    const paintQr = () => {
      const part = qrPlan.parts[partIdx];
      drawQr(canvas, part.link);
      qrLabel.textContent = qrPlan.mode === 'multi' ? ('QR ' + part.n + ' / ' + part.total) : 'Quét để mở trên điện thoại';
    };
    paintQr();
    if (qrPlan.mode === 'multi') {
      const nav = h('div', 'sync-qr-nav', null, qrWrap);
      btn('‹ Trước', 'gbtn sm', () => { partIdx = Math.max(0, partIdx - 1); paintQr(); sfx('click'); }, nav);
      btn('Sau ›', 'gbtn sm', () => { partIdx = Math.min(qrPlan.parts.length - 1, partIdx + 1); paintQr(); sfx('click'); }, nav);
    }
    const ta = h('textarea', 'mn-code sync-code', null, m.body);
    ta.readOnly = true;
    ta.rows = 4;
    ta.value = code;
    ta.spellcheck = false;
    const actions = h('div', 'sync-actions', null, m.body);
    btn('Sao chép mã', 'gbtn', () => {
      ta.select();
      const done = () => UI.toast('Đã chép mã đồng bộ', 'good');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, () => done());
      else done();
      sfx('click');
    }, actions);
    if (navigator.share) {
      btn('Chia sẻ', 'gbtn accent', () => {
        navigator.share({ title: 'Kuro PC World — mã lưu', text: 'Mã đồng bộ Kuro PC World', url: qrPlan.parts[0].link }).catch(() => {});
        sfx('click');
      }, actions);
    }
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
  };

  UI.syncImport = function (prefill) {
    const m = UI.modal({ title: 'Nhập — Đồng bộ máy', cls: 'menu sync-modal', accent: '#3de8ff' });
    const status = h('div', 'sync-import-status', null, m.body);
    h('p', 'gm-p', 'Dán mã đồng bộ, hoặc mở link / quét QR có #import=…', m.body);
    const ta = h('textarea', 'mn-code sync-code', null, m.body);
    ta.rows = 5;
    ta.placeholder = 'Dán mã KURO2… hoặc mã QR K2P1|3|…';
    ta.spellcheck = false;
    if (prefill) ta.value = prefill;
    const row = h('div', 'sync-actions', null, m.body);
    btn('Xem trước', 'gbtn primary', () => {
      try {
        const raw = normalizeImportInput(ta.value);
        if (!raw) throw new Error('Chưa có mã để nhập.');
        if (isPartToken(raw)) {
          status.innerHTML = '';
          ingestPart(raw, status);
          if (Object.keys(partState && partState.parts || {}).length < (partState && partState.total)) return;
          return;
        }
        partState = null;
        const bundle = codeToBundle(raw);
        showImportPreview(bundle);
      } catch (e) {
        UI.toast(e.message || 'Mã không hợp lệ', 'bad');
        sfx('error');
      }
    }, row);
    if (hasBackup()) {
      btn('Hoàn tác lần nhập trước', 'gbtn', () => {
        UI.confirm('Khôi phục bản lưu ngay trước khi nhập? Tiến trình hiện tại sẽ bị thay.', () => {
          try { restoreBackup(); UI.toast('Đã hoàn tác', 'good'); m.close(); if (UI.updateBar) UI.updateBar(true); } catch (e) { UI.toast(e.message, 'bad'); }
        }, { title: 'Hoàn tác nhập', yesLabel: 'Hoàn tác' });
      }, row);
    }
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
  };

  UI.syncMenu = function () {
    const m = UI.modal({ title: 'Đồng bộ máy', cls: 'menu sync-modal', accent: '#9d8bff' });
    h('p', 'gm-p', 'Chuyển tiến trình giữa máy tính và iPhone bằng mã hoặc QR — không cần tài khoản.', m.body);
    const grid = h('div', 'mn-grid', null, m.body);
    btn('Xuất', 'gbtn accent', () => { m.close(); UI.syncExport(); sfx('click'); }, grid);
    btn('Nhập', 'gbtn primary', () => { m.close(); UI.syncImport(); sfx('click'); }, grid);
    if (hasBackup()) {
      h('p', 'gm-p small', 'Có bản sao trước lần nhập gần nhất — dùng Hoàn tác trong màn Nhập.', m.body);
    }
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
  };

  function handleHashImport() {
    const hash = location.hash || '';
    const m = /^#import=(.+)$/.exec(hash);
    if (!m) return;
    const payload = normalizeImportInput(decodeURIComponent(m[1]));
    history.replaceState(null, '', location.pathname + location.search);
    if (!payload) return;
    pendingHash = payload;
    tryOpenPending();
  }

  function tryOpenPending() {
    if (!pendingHash || !KG.flow || !KG.flow.app) return;
    const val = pendingHash;
    pendingHash = null;
    setTimeout(() => {
      if (isPartToken(val)) {
        UI.syncImport(val);
        ingestPart(val, document.querySelector('.sync-import-status'));
        return;
      }
      try {
        const bundle = codeToBundle(val);
        showImportPreview(bundle);
      } catch (e) {
        UI.toast(e.message || 'Mã trong link không hợp lệ', 'bad');
        UI.syncImport(val);
      }
    }, 400);
  }

  const sync = {
    PREFIX,
    collectBundle,
    exportCode: () => bundleToCode(collectBundle()),
    codeToBundle,
    parsePartToken,
    assembleParts,
    splitForQr,
    preview,
    applyBundle,
    backupCurrent,
    hasBackup,
    restoreBackup,
    normalizeImportInput,
    checksum,
    handleHashImport,
    tryOpenPending
  };
  KG.sync = sync;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', handleHashImport);
  else handleHashImport();
})();