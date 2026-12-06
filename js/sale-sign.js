/* Changeable floor SALE sign. localStorage plus the game save. */
(function () {
  'use strict';
  const KEY = 'kuro-sale-sign';
  const COLORS = {
    classic: { face: '#fff7e8', edge: '#5a4a78', ink: '#ff4d6a', sub: '#3a2f5e', stroke: '#ffffff' },
    pink: { face: '#ff4d8d', edge: '#a31858', ink: '#fffdf8', sub: '#fff0f6', stroke: '#7a1240' },
    cyan: { face: '#3de8ff', edge: '#0e7e96', ink: '#10283a', sub: '#083044', stroke: '#ffffff' },
    gold: { face: '#ffd36b', edge: '#a87a16', ink: '#3a2410', sub: '#3a2410', stroke: '#fff8e0' },
    purple: { face: '#9d8bff', edge: '#4c3a9e', ink: '#1b1030', sub: '#1b1030', stroke: '#f4eeff' },
    red: { face: '#ff4d6a', edge: '#a31838', ink: '#fffdf8', sub: '#fff0f3', stroke: '#6e1024' }
  };
  const PRESETS = ['pink', 'cyan', 'gold', 'purple', 'red'];
  const ICONS = ['cat', 'bolt', 'gift', 'none'];
  const DEFAULT = { title: 'SALE', line: '-20%', color: 'classic', icon: 'cat' };

  function clip(s, n) {
    return String(s == null ? '' : s).replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  }
  function norm(raw) {
    const o = raw && typeof raw === 'object' ? raw : {};
    const color = COLORS[o.color] ? o.color : DEFAULT.color;
    const icon = ICONS.indexOf(o.icon) >= 0 ? o.icon : DEFAULT.icon;
    const title = clip(o.title, 10) || DEFAULT.title;
    const line = clip(o.line, 12);
    return { title: title, line: line, color: color, icon: icon };
  }
  function readLs() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      return norm(JSON.parse(raw));
    } catch (e) { return null; }
  }
  function writeLs(v) {
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* ignore */ }
  }

  let cur = readLs() || norm(DEFAULT);

  function stampSave() {
    const KG = window.KuroGame;
    if (!KG || !KG.S) return;
    KG.S.sale = { title: cur.title, line: cur.line, color: cur.color, icon: cur.icon };
  }
  function adoptSave() {
    const KG = window.KuroGame;
    if (!KG || !KG.S) return;
    if (KG.S.sale && typeof KG.S.sale === 'object') {
      cur = norm(KG.S.sale);
      writeLs(cur);
    } else {
      const fromLs = readLs();
      if (fromLs) cur = fromLs;
      stampSave();
    }
  }
  function set(next) {
    cur = norm(Object.assign({}, cur, next || {}));
    writeLs(cur);
    stampSave();
    const KG = window.KuroGame;
    if (KG && KG.save) { try { KG.save(); } catch (e) { /* ignore */ } }
    return cur;
  }
  function discountPct() {
    const m = String(cur.line || '').match(/(\d{1,3})\s*%/);
    if (!m) return 0;
    const n = parseInt(m[1], 10);
    if (!isFinite(n)) return 0;
    return Math.max(0, Math.min(90, n));
  }

  const KG = window.KuroGame;
  if (KG && !KG.__saleHook) {
    const load = KG.load, imp = KG.importCode, reset = KG.reset;
    KG.load = function () {
      const r = load.apply(KG, arguments);
      adoptSave();
      return r;
    };
    KG.importCode = function (code) {
      imp.call(KG, code);
      adoptSave();
      try { KG.save(); } catch (e) { /* ignore */ }
    };
    KG.reset = function () {
      const r = reset.apply(KG, arguments);
      stampSave();
      try { if (KG.save) KG.save(); } catch (e) { /* ignore */ }
      return r;
    };
    KG.__saleHook = true;
  }

  window.KuroSale = {
    KEY: KEY,
    COLORS: COLORS,
    PRESETS: PRESETS,
    ICONS: ICONS,
    DEFAULT: DEFAULT,
    get: function () { return { title: cur.title, line: cur.line, color: cur.color, icon: cur.icon }; },
    colorOf: function (id) { return COLORS[id] || COLORS.classic; },
    set: set,
    discountPct: discountPct,
    trafficMul: function () { return 1 + Math.min(40, discountPct()) * 0.0035; },
    marginMul: function () { return 1 - Math.min(40, discountPct()) * 0.002; },
    norm: norm
  };
})();
