/* Kuro PC World - game state, save/load, economy helpers, quests, XP */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const D = KG.data;
  const qs = new URLSearchParams(location.search);

  /* ---------- time: real Asia/Saigon clock (UTC+7). Debug: ?speed=N, ?at=HH:MM, long-press the clock ---------- */
  const TZ_MS = 7 * 3600e3;
  let tSpeed = Math.max(0.1, Math.min(3600, parseFloat(qs.get('speed') || qs.get('gspeed')) || 1));
  let rBase = Date.now();
  let vBase = rBase + (qs.get('now') ? Date.parse(qs.get('now')) - rBase : 0);
  const atP = /^(\d{1,2}):(\d{2})$/.exec(qs.get('at') || '');
  if (atP) {
    const sh = new Date(vBase + TZ_MS);
    vBase = Date.UTC(sh.getUTCFullYear(), sh.getUTCMonth(), sh.getUTCDate(), +atP[1], +atP[2]) - TZ_MS;
  }
  KG.debugTime = tSpeed !== 1 || !!atP || !!qs.get('now');
  const SAVE_BASE = 'kuro-game-v1', LIVE_BASE = 'kuro-game-live-v1';
  const saveKey = () => SAVE_BASE + (KG.debugTime ? '-dbg' : '');
  const liveKey = () => LIVE_BASE + (KG.debugTime ? '-dbg' : '');
  KG.nowMs = () => vBase + (Date.now() - rBase) * tSpeed;
  KG.timeSpeed = () => tSpeed;
  KG.setSpeed = (n) => {
    vBase = KG.nowMs(); rBase = Date.now(); tSpeed = Math.max(0.1, Math.min(3600, n || 1));
    if (tSpeed !== 1) KG.debugTime = true;
    KG.emit('speed', tSpeed);
  };
  KG.skipTime = (minutes) => { vBase += minutes * 60000; KG.emit('skip', minutes); };
  const pad2 = (n) => String(n).padStart(2, '0');
  KG.saigon = function (ms) {
    const d = new Date((ms == null ? KG.nowMs() : ms) + TZ_MS);
    const h = d.getUTCHours(), mi = d.getUTCMinutes(), sec = d.getUTCSeconds();
    return {
      y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay(), h, mi, s: sec,
      min: h * 60 + mi + sec / 60, key: d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate())
    };
  };
  KG.dayKey = (ms) => KG.saigon(ms).key;
  KG.fmtDur = (sec) => {
    sec = Math.max(0, Math.round(sec));
    if (sec < 90) return sec + ' giây';
    const m = Math.round(sec / 60);
    if (m < 90) return m + ' phút';
    const hh = Math.floor(m / 60), mm = m % 60;
    return hh + ' giờ' + (mm ? ' ' + mm + ' phút' : '');
  };

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  KG.rnd = rnd; KG.pick = pick; KG.clamp = clamp;

  /* ---------- formatting ---------- */
  KG.fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
  KG.fmtShort = (n) => {
    const a = Math.abs(n);
    if (a >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, '') + ' tỷ';
    if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + ' tr';
    if (a >= 1e3) return Math.round(n / 1e3) + 'k';
    return String(Math.round(n));
  };
  KG.fmtClock = (min) => { const m = Math.floor(min); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  KG.stars = (n) => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));

  /* ---------- event bus ---------- */
  const handlers = {};
  KG.on = (e, f) => { (handlers[e] = handlers[e] || []).push(f); };
  KG.emit = (e, p) => { (handlers[e] || []).forEach((f) => { try { f(p); } catch (err) { console.error(err); } }); };

  /* ---------- state ---------- */
  function fresh() {
    return {
      v: 1, day: 1, money: D.START.money, rep: D.START.rep,
      xp: { kuro: { lvl: 1, xp: 0 }, yuki: { lvl: 1, xp: 0 }, mochi: { lvl: 1, xp: 0 }, self: { lvl: 1, xp: 0 } },
      upg: {},
      stats: { repairs: 0, builds: 0, itasha: 0, upgradeJobs: 0, sales: 0, cleans: 0, served: 0, star3: 0, earned: 0, days: 0, fiveStreak: 0, upgrades: 0, pets: 0, selfJobs: 0, vips: 0, bestDay: 0 },
      ach: {}, daily: null, login: { last: '', streak: 0 },
      notes: {}, stories: {}, tutorialDone: false, mute: false, dayKey: '', playedKey: '', pending: [], practice: { key: '', n: 0 },
      training: null,
      regulars: null,
      decor: null,
      shop: { tiers: {}, decor: {} },
      city: null,
      weather: null,
      today: null, reviews: [], created: Date.now(), savedAt: 0
    };
  }
  let S = fresh();
  KG.S = S;
  KG.fresh = fresh;

  function merge(dst, src) {
    Object.keys(src).forEach((k) => {
      if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && dst[k] && typeof dst[k] === 'object') merge(dst[k], src[k]);
      else dst[k] = src[k];
    });
    return dst;
  }
  KG.load = function () {
    try {
      const raw = localStorage.getItem(saveKey());
      if (raw) {
        S = merge(fresh(), JSON.parse(raw)); KG.S = S;
        if (KG.shop) { KG.shop.migrateLegacy(); KG.shop.shopState(); }
        return true;
      }
    } catch (e) { /* ignore */ }
    return false;
  };
  let saveTimer = 0;
  KG.save = function () {
    try {
      S.savedAt = (KG.flow && KG.flow.lastTick) || KG.nowMs();
      localStorage.setItem(saveKey(), JSON.stringify(S));
      const live = KG.liveSnapshot ? KG.liveSnapshot() : null;
      if (live) localStorage.setItem(liveKey(), JSON.stringify(live)); else localStorage.removeItem(liveKey());
    } catch (e) { /* ignore */ }
  };
  KG.loadLive = function () {
    try { const raw = localStorage.getItem(liveKey()); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  };
  KG.saveSoon = function () { clearTimeout(saveTimer); saveTimer = setTimeout(KG.save, 400); };
  KG.reset = function () {
    try { localStorage.removeItem(saveKey()); localStorage.removeItem(liveKey()); } catch (e) { /* ignore */ }
    S = fresh(); KG.S = S; KG.emit('reset');
  };
  function checksum(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  KG.exportCode = function () {
    KG.save();
    const body = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
    return 'KURO1.' + body + '.' + checksum(body);
  };
  KG.importCode = function (code) {
    const m = /^KURO1\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)$/.exec((code || '').trim());
    if (!m) throw new Error('Mã không hợp lệ');
    if (checksum(m[1]) !== m[2]) throw new Error('Mã bị lỗi (sai checksum)');
    const obj = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
    if (!obj || obj.v !== 1 || typeof obj.money !== 'number') throw new Error('Dữ liệu không đúng định dạng');
    S = merge(fresh(), obj); S.pending = []; KG.S = S; try { localStorage.removeItem(liveKey()); } catch (e) { /* ignore */ } KG.save(); KG.emit('reset');
  };

  /* ---------- upgrades / effects ---------- */
  KG.has = (id) => !!S.upg[id];
  KG.fx = (key) => {
    let s = D.UPGRADES.reduce((a, u) => a + (S.upg[u.id] && u.fx && u.fx[key] ? u.fx[key] : 0), 0);
    if (KG.shop && KG.shop.fxSum) s += KG.shop.fxSum(key);
    return s;
  };
  KG.shopTier = (track) => (KG.shop && KG.shop.tier ? KG.shop.tier(track) : 1);
  KG.benches = () => 1 + KG.fx('bench');
  KG.tierMax = () => Math.max(2, ...D.UPGRADES.filter((u) => S.upg[u.id] && u.fx && u.fx.tier).map((u) => u.fx.tier));
  KG.charm = () => KG.fx('charm') + (KG.buff('rush') ? 0.9 : 0);
  KG.upgradeCount = () => Object.keys(S.upg).length;
  KG.buyUpgrade = function (id) {
    const u = D.UPGRADES.find((x) => x.id === id);
    if (!u || S.upg[id]) return false;
    if ((u.req || []).some((r) => !S.upg[r])) return false;
    if (S.money < u.cost) return false;
    S.money -= u.cost; S.upg[id] = 1; S.stats.upgrades = Object.keys(S.upg).length;
    KG.emit('upgrade', u); KG.emit('money'); checkAch(); KG.save();
    return true;
  };

  /* ---------- buffs (timed, in game-seconds of running time) ---------- */
  const buffs = {};
  KG.buff = (k) => (buffs[k] || 0) > 0;
  KG.addBuff = (k, secs) => { buffs[k] = Math.max(buffs[k] || 0, secs); KG.emit('buff', k); };
  KG.tickBuffs = (dt) => { Object.keys(buffs).forEach((k) => { if (buffs[k] > 0) buffs[k] -= dt; }); };
  KG.clearBuffs = () => { Object.keys(buffs).forEach((k) => delete buffs[k]); };
  KG.buffList = () => Object.keys(buffs).filter((k) => buffs[k] > 0);

  /* ---------- workers: levels, speed, stars ---------- */
  const SPEC = {
    kuro: { repair: 1.15, clean: 1.1, upgrade: 1.0, build: 0.92, accessory: 1.0 },
    yuki: { repair: 0.92, clean: 1.0, upgrade: 1.05, build: 1.15, accessory: 1.05 },
    mochi: { accessory: 1.1 },
    self: {}
  };
  const SPEC_STAR = {
    kuro: { repair: 0.12, clean: 0.08, upgrade: 0.0, build: -0.04, accessory: 0.0 },
    yuki: { repair: -0.05, clean: 0.0, upgrade: 0.04, build: 0.12, accessory: 0.05 },
    mochi: { accessory: 0.0 }
  };
  const xpNeed = (lvl) => Math.round(40 * Math.pow(lvl, 1.4));
  KG.xpNeed = xpNeed;
  KG.level = (w) => S.xp[w].lvl;
  KG.speedOf = function (w, kind) {
    let s = 1 + 0.12 * (KG.level(w) - 1) + KG.fx('speed');
    if (kind === 'repair' || kind === 'clean') s *= 1 + KG.fx('repairSpeed');
    s *= (SPEC[w] && SPEC[w][kind]) || 1;
    if (w === 'kuro') s += KG.fx('kuroSpeed');
    if (KG.buff('fast')) s *= 1.35;
    if (KG.buff('slow')) s *= 0.7;
    return s;
  };
  KG.starChance = function (w, kind, diff) {
    let p = 0.3 + 0.045 * (KG.level(w) - 1) + KG.fx('star') + ((SPEC_STAR[w] && SPEC_STAR[w][kind]) || 0) - 0.1 * ((diff || 1) - 1);
    if (w === 'kuro' && kind === 'repair') p += KG.fx('kuroStar');
    if (w === 'yuki' && (kind === 'build' || kind === 'upgrade')) p += KG.fx('yukiStar');
    return clamp(p, 0.05, 0.92);
  };
  KG.addXp = function (w, amount) {
    const x = S.xp[w]; if (!x) return false;
    x.xp += amount; let up = false;
    while (x.lvl < 12 && x.xp >= xpNeed(x.lvl)) { x.xp -= xpNeed(x.lvl); x.lvl++; up = true; }
    if (x.lvl >= 12) x.xp = Math.min(x.xp, xpNeed(12));
    if (up) KG.emit('levelup', { who: w, lvl: x.lvl });
    return up;
  };

  /* ---------- money / reputation ---------- */
  KG.addMoney = function (n, why) {
    S.money += n; if (n > 0) { S.stats.earned += n; if (S.today) S.today.revenue += n; }
    KG.emit('money', { n, why }); checkAch();
  };
  KG.dailyOverhead = function () {
    const E = D.ECONOMY || { rentDay: 0, powerDay: 0, staffDay: 0 };
    let o = E.rentDay + E.powerDay;
    if (KG.has('hire_mochi')) o += E.staffDay;
    if (KG.city && KG.city.wageDay) o += KG.city.wageDay();
    return o;
  };
  KG.addRep = function (d) { S.rep = clamp(S.rep + d, 0, 100); KG.emit('rep', d); };
  KG.repStars = () => S.rep / 20;
  KG.partsAvail = (slot) => D.PARTS[slot].filter((p) => p.tier <= KG.tierMax());

  /* ---------- unlocks ---------- */
  KG.requestAllowed = function (r) {
    if (!r.req) return true;
    if (r.req.day && S.day < r.req.day) return false;
    if (r.req.served && S.stats.served < r.req.served) return false;
    if (r.req.upg && !S.upg[r.req.upg]) return false;
    return true;
  };

  /* ---------- quests & achievements ---------- */
  function newDaily(key) {
    const pool = D.DAILY_QUESTS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    return { key, list: pool.map((q) => ({ id: q.id, n: 0, done: false })) };
  }
  KG.ensureDaily = function () {
    const key = KG.dayKey();
    if (!S.daily || S.daily.key !== key) { S.daily = newDaily(key); return true; }
    return false;
  };
  KG.dailyList = function () {
    KG.ensureDaily();
    return S.daily.list.map((q) => { const d = D.DAILY_QUESTS.find((x) => x.id === q.id); return Object.assign({}, d, q, { nTarget: d.n }); });
  };
  KG.count = function (evt, n) {
    KG.ensureDaily();
    S.daily.list.forEach((q) => {
      const def = D.DAILY_QUESTS.find((d) => d.id === q.id);
      if (!def || q.done || def.evt !== evt) return;
      q.n += n == null ? 1 : n;
      if (q.n >= def.n) { q.done = true; q.n = def.n; KG.addMoney(def.reward, 'quest'); KG.emit('quest', def); }
    });
    KG.emit('count', evt);
  };
  function checkAch() {
    D.ACHIEVEMENTS.forEach((a) => {
      if (S.ach[a.id]) return;
      if ((S.stats[a.stat] || 0) >= a.n) {
        S.ach[a.id] = 1;
        if (a.reward.money) { S.money += a.reward.money; S.stats.earned += a.reward.money; }
        if (a.reward.rep) S.rep = clamp(S.rep + a.reward.rep, 0, 100);
        KG.emit('achievement', a); KG.emit('money'); KG.emit('rep');
      }
    });
  }
  KG.checkAch = checkAch;
  KG.achProgress = (a) => Math.min(a.n, S.stats[a.stat] || 0);

  /* ---------- login bonus ---------- */
  KG.loginBonus = function () {
    const key = KG.dayKey();
    if (S.login.last === key) return null;
    const yk = KG.dayKey(KG.nowMs() - 86400000);
    S.login.streak = S.login.last === yk ? S.login.streak + 1 : 1;
    S.login.last = key;
    const bonus = 50000 + 25000 * Math.min(S.login.streak, 8);
    S.money += bonus;
    KG.save();
    return { bonus, streak: S.login.streak };
  };
})();
