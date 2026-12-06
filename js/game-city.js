/* Restaurant-style shop layer: decor grid, craft timers, stock, level, orders, friends.
   The baked 7eff265 shop stays put. Player furniture lives in S.city.layout. */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const W = window.KuroWorld;
  const R = window.KuroR;

  const CRAFTS = [
    { id: 'office', name: 'Ráp PC văn phòng', ms: 2 * 60 * 1000, cost: 5500000, price: 8900000, xp: 18, station: 'assembly', lvl: 1 },
    { id: 'gaming', name: 'Ráp PC gaming', ms: 10 * 60 * 1000, cost: 16000000, price: 24500000, xp: 42, station: 'assembly', lvl: 3 },
    { id: 'clean', name: 'Vệ sinh laptop', ms: 1 * 60 * 1000, cost: 50000, price: 280000, xp: 8, station: 'repair', lvl: 1 },
    { id: 'paste', name: 'Thay keo tản nhiệt', ms: 3 * 60 * 1000, cost: 120000, price: 350000, xp: 12, station: 'repair', lvl: 2 },
    { id: 'win', name: 'Cài Win', ms: 5 * 60 * 1000, cost: 150000, price: 400000, xp: 14, station: 'repair', lvl: 3 },
    { id: 'art', name: 'Build PC đồ họa', ms: 30 * 60 * 1000, cost: 32000000, price: 48000000, xp: 70, station: 'assembly', lvl: 4 }
  ];
  const CATALOG = [
    { id: 'table', name: 'Bàn trưng bày', w: 2, d: 1, beauty: 4, price: 2500000, lvl: 3, c: '#c9996a' },
    { id: 'cabinet', name: 'Tủ kính', w: 1, d: 1, beauty: 5, price: 4200000, lvl: 3, c: '#9fd4ff' },
    { id: 'chair', name: 'Ghế gaming', w: 1, d: 1, beauty: 2, price: 1800000, lvl: 2, c: '#ff4da6' },
    { id: 'poster', name: 'Poster', w: 1, d: 1, beauty: 1, price: 180000, lvl: 1, c: '#9d8bff' },
    { id: 'plant', name: 'Cây', w: 1, d: 1, beauty: 2, price: 350000, lvl: 1, c: '#7dffb0' },
    { id: 'neon', name: 'Neon', w: 2, d: 1, beauty: 6, price: 7200000, lvl: 4, c: '#ff4da6' },
    { id: 'rug', name: 'Thảm', w: 2, d: 2, beauty: 3, price: 900000, lvl: 1, c: '#e8a0c0' },
    { id: 'lamp', name: 'Đèn', w: 1, d: 1, beauty: 2, price: 650000, lvl: 1, c: '#ffd36b' },
    { id: 'tea', name: 'Bàn trà', w: 2, d: 2, beauty: 4, price: 2800000, lvl: 2, c: '#f0c9a0' }
  ];
  const HIRE = [
    { id: 'linh', name: 'Linh', wage: 180000, lvl: 3 },
    { id: 'nam', name: 'Nam', wage: 220000, lvl: 4 }
  ];
  const ORDERS = [
    { id: 'net2', text: 'Giao 2 PC gaming cho quán net', item: 'gaming', n: 2, reward: 1800000, xp: 36 },
    { id: 'off3', text: 'Giao 3 PC văn phòng', item: 'office', n: 3, reward: 1200000, xp: 28 },
    { id: 'cl4', text: 'Vệ sinh 4 laptop', item: 'clean', n: 4, reward: 400000, xp: 20 },
    { id: 'ps2', text: 'Thay keo 2 máy', item: 'paste', n: 2, reward: 250000, xp: 16 },
    { id: 'wn2', text: 'Cài Win 2 máy', item: 'win', n: 2, reward: 300000, xp: 16 },
    { id: 'art1', text: 'Giao 1 PC đồ họa', item: 'art', n: 1, reward: 2500000, xp: 40 }
  ];
  const NEIGHBORS = [
    { id: 'lan', name: 'Tiệm Lan', help: 120000, xp: 12, pieces: ['Cây', 'Đèn', 'Poster'] },
    { id: 'khoa', name: 'PC Khoa', help: 150000, xp: 14, pieces: ['Bàn trưng bày', 'Ghế gaming', 'Neon'] },
    { id: 'mai', name: 'Góc Mai', help: 100000, xp: 10, pieces: ['Bàn trà', 'Thảm', 'Tủ kính'] }
  ];
  const STATIONS = {
    repair: { x: 15.2, y: 9.55 },
    assembly: { x: 3.1, y: 10.1 }
  };

  function blank() {
    return { xp: 0, lvl: 1, layout: [], stock: {}, jobs: [], hired: [], orders: null, helped: {}, craftOn: false, seq: 1 };
  }
  function S() { return KG.S; }
  function city() {
    const s = S();
    if (!s.city || typeof s.city !== 'object' || Array.isArray(s.city)) s.city = blank();
    const b = blank();
    Object.keys(b).forEach((k) => { if (s.city[k] == null) s.city[k] = b[k]; });
    if (!s.city.stock || typeof s.city.stock !== 'object') s.city.stock = {};
    if (!Array.isArray(s.city.layout)) s.city.layout = [];
    if (!Array.isArray(s.city.jobs)) s.city.jobs = [];
    if (!Array.isArray(s.city.hired)) s.city.hired = [];
    return s.city;
  }

  function cat(id) { return CATALOG.filter((d) => d.id === id)[0] || null; }
  function craft(id) { return CRAFTS.filter((d) => d.id === id)[0] || null; }
  function xpNeed(lvl) { return 50 * lvl; }
  function floorTier() {
    const lv = city().lvl;
    return lv >= 4 ? 2 : lv >= 3 ? 1 : 0;
  }
  function rowMax() { return floorTier() === 0 ? 8 : floorTier() === 1 ? 11 : 13; }
  function staffSlots() { return city().lvl >= 4 ? 2 : city().lvl >= 3 ? 1 : 0; }

  function sizeOf(kind, rot) {
    const d = cat(kind);
    if (!d) return { w: 1, d: 1 };
    const swap = (rot || 0) % 2 === 1;
    return { w: swap ? d.d : d.w, d: swap ? d.w : d.d };
  }
  function cellsOf(kind, x, y, rot) {
    const s = sizeOf(kind, rot);
    const out = [];
    for (let iy = 0; iy < s.d; iy++) for (let ix = 0; ix < s.w; ix++) out.push([x + ix, y + iy]);
    return out;
  }
  function blocked(x, y) {
    const b = W && W.blocked;
    if (!b || !b[y]) return false;
    return !!b[y][x];
  }
  function inFloor(x, y) {
    return x >= 1 && y >= 1 && x <= 16 && y < rowMax() && x < (W && W.G ? W.G.COLS : 18) && y < (W && W.G ? W.G.ROWS : 14);
  }
  function hitsLayout(cells, ignore) {
    const lay = city().layout;
    for (let i = 0; i < lay.length; i++) {
      const it = lay[i];
      if (it.id === ignore) continue;
      const theirs = cellsOf(it.kind, it.x, it.y, it.rot);
      for (let a = 0; a < cells.length; a++) {
        for (let b = 0; b < theirs.length; b++) {
          if (cells[a][0] === theirs[b][0] && cells[a][1] === theirs[b][1]) return true;
        }
      }
    }
    return false;
  }
  function canPlace(kind, x, y, rot, ignore) {
    x = x | 0; y = y | 0; rot = (rot || 0) % 2;
    const d = cat(kind);
    if (!d || d.lvl > city().lvl) return false;
    const cells = cellsOf(kind, x, y, rot);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (!inFloor(c[0], c[1]) || blocked(c[0], c[1])) return false;
    }
    if (hitsLayout(cells, ignore)) return false;
    return true;
  }

  function beauty() {
    return city().layout.reduce((n, it) => n + ((cat(it.kind) && cat(it.kind).beauty) || 0), 0);
  }
  function addXp(n) {
    const c = city();
    const before = c.lvl;
    c.xp += n;
    while (c.lvl < 8 && c.xp >= xpNeed(c.lvl)) {
      c.xp -= xpNeed(c.lvl);
      c.lvl++;
    }
    if (c.lvl > before) {
      const unlocks = CATALOG.filter((d) => d.lvl === c.lvl).map((d) => d.name)
        .concat(CRAFTS.filter((d) => d.lvl === c.lvl).map((d) => d.name));
      if (c.lvl === 3) unlocks.push('Sàn +');
      if (c.lvl === 4) unlocks.push('Sàn ++');
      if (staffSlots() && c.lvl >= 3) unlocks.push('Nhân viên');
      KG.emit('city-level', { lvl: c.lvl, unlocks: unlocks });
      return true;
    }
    return false;
  }

  function place(kind, x, y, rot) {
    const d = cat(kind);
    if (!d) return { ok: false, why: 'missing' };
    if (d.lvl > city().lvl) return { ok: false, why: 'lvl' };
    if (S().money < d.price) return { ok: false, why: 'money' };
    if (!canPlace(kind, x, y, rot)) return { ok: false, why: 'block' };
    KG.addMoney(-d.price, 'decor');
    const c = city();
    const item = { id: 'p' + (c.seq++), kind: kind, x: x | 0, y: y | 0, rot: (rot || 0) % 2, paid: d.price };
    c.layout.push(item);
    KG.saveSoon();
    return { ok: true, item: item };
  }
  function move(id, x, y, rot) {
    const it = city().layout.filter((p) => p.id === id)[0];
    if (!it) return { ok: false };
    const r = rot == null ? it.rot : (rot % 2);
    if (!canPlace(it.kind, x, y, r, id)) return { ok: false, why: 'block' };
    it.x = x | 0; it.y = y | 0; it.rot = r;
    KG.saveSoon();
    return { ok: true, item: it };
  }
  function sell(id) {
    const c = city();
    const it = c.layout.filter((p) => p.id === id)[0];
    if (!it) return { ok: false };
    const refund = Math.round((it.paid || 0) * 0.6 / 1000) * 1000;
    c.layout = c.layout.filter((p) => p.id !== id);
    if (refund) KG.addMoney(refund, 'decor');
    KG.saveSoon();
    return { ok: true, refund: refund };
  }
  function resetLayout() {
    const c = city();
    let back = 0;
    c.layout.forEach((it) => { back += it.paid || 0; });
    c.layout = [];
    if (back) KG.addMoney(back, 'decor');
    KG.saveSoon();
    return { ok: true, refund: back };
  }

  function startJob(kind, now) {
    const d = craft(kind);
    const c = city();
    if (!d) return { ok: false, why: 'missing' };
    if (d.lvl > c.lvl) return { ok: false, why: 'lvl' };
    if (c.jobs.some((j) => j.station === d.station && !j.done)) return { ok: false, why: 'busy' };
    if (S().money < d.cost) return { ok: false, why: 'money' };
    KG.addMoney(-d.cost, 'craft');
    const job = { id: 'j' + (c.seq++), kind: kind, station: d.station, start: now || Date.now(), ms: d.ms, done: false };
    c.jobs.push(job);
    c.craftOn = true;
    KG.saveSoon();
    return { ok: true, job: job };
  }
  function progress(job, now) {
    if (!job || job.done) return 1;
    return Math.max(0, Math.min(1, ((now || Date.now()) - job.start) / job.ms));
  }
  function phase(job, now) {
    if (!job || job.done) return 'done';
    const t = (now || Date.now()) - job.start;
    if (t >= job.ms * 2) return 'late';
    if (t >= job.ms) return 'ready';
    return 'run';
  }
  function collect(id, now) {
    const c = city();
    const job = c.jobs.filter((j) => j.id === id)[0];
    if (!job || job.done) return { ok: false };
    const ph = phase(job, now);
    if (ph === 'run') return { ok: false, why: 'early' };
    job.done = true;
    const d = craft(job.kind);
    c.stock[job.kind] = (c.stock[job.kind] || 0) + 1;
    const late = ph === 'late';
    addXp(late ? Math.max(1, Math.round(d.xp * 0.5)) : d.xp);
    KG.addRep(late ? 0.04 : 0.12);
    KG.saveSoon();
    return { ok: true, late: late, stock: c.stock[job.kind] };
  }

  let errand = null;
  let serveFlip = 0;
  function findCust(id) {
    const C = KG.cust;
    if (!C || !C.list) return null;
    return C.list.filter((c) => c.id === id)[0] || null;
  }
  function finishErrand() {
    const e = errand;
    errand = null;
    if (!e) return;
    const d = craft(e.item);
    const c = city();
    if ((c.stock[e.item] || 0) <= 0) {
      KG.addRep(-0.8);
      const cust = findCust(e.cid);
      if (cust && KG.cust) KG.cust.leave(cust, 'Hết hàng');
      if (KG.ui && cust && R && R.P) { const p = R.P(cust.x, cust.y, 48); KG.ui.floater('Hết', p[0], p[1], 'bad'); }
      return;
    }
    c.stock[e.item]--;
    KG.addMoney(d.price, 'stock');
    addXp(Math.round(d.xp * 0.6));
    KG.addRep(0.3);
    if (KG.count) KG.count('served');
    const cust = findCust(e.cid);
    if (KG.ui && R && R.P) { const p = R.P(e.x, e.y, 56); KG.ui.floater('+' + (KG.fmt ? KG.fmt(d.price) : d.price), p[0], p[1], 'gold'); }
    if (cust && KG.cust) KG.cust.leave(cust, 'Cảm ơn!');
    KG.saveSoon();
  }
  function serveCustomer(cust) {
    if (!cust || !cust.order || cust.order.type !== 'stock') return { ok: false };
    const item = cust.order.item;
    const c = city();
    if ((c.stock[item] || 0) <= 0) {
      KG.addRep(-0.8);
      if (KG.cust) KG.cust.leave(cust, 'Hết hàng');
      if (KG.ui && R && R.P) { const p = R.P(cust.x, cust.y, 48); KG.ui.floater('Hết', p[0], p[1], 'bad'); }
      return { ok: false, why: 'stock' };
    }
    if (errand) return { ok: false, why: 'busy' };
    const who = (serveFlip++ % 2) ? 'yuki' : 'kuro';
    cust.state = 'serve';
    cust.dirty = true;
    errand = { who: who, x: cust.x, y: cust.y, cid: cust.id, item: item, t: Date.now() };
    const chars = window.__kuro && window.__kuro.chars;
    if (!chars || !chars[who]) finishErrand();
    return { ok: true, who: who };
  }
  function tick() {
    if (!errand) return;
    if (errand.who !== 'kuro' && errand.who !== 'yuki') { finishErrand(); return; }
    const chars = window.__kuro && window.__kuro.chars;
    const ch = chars && chars[errand.who];
    if (!ch) { if (Date.now() - errand.t > 1200) finishErrand(); return; }
    if (Math.hypot(ch.x - errand.x, ch.y - errand.y) < 0.9 || Date.now() - errand.t > 7000) finishErrand();
  }
  function rollStockOrder() {
    const c = city();
    if (!c.craftOn) return null;
    if (Math.random() > 0.34) return null;
    const open = CRAFTS.filter((d) => d.lvl <= c.lvl);
    if (!open.length) return null;
    const d = open[Math.floor(Math.random() * open.length)];
    return { type: 'stock', item: d.id, title: d.name, tag: 'LẤY', diff: 1, price: d.price, say: d.name };
  }

  function hire(id) {
    const c = city();
    const d = HIRE.filter((h) => h.id === id)[0];
    if (!d) return { ok: false, why: 'missing' };
    if (d.lvl > c.lvl) return { ok: false, why: 'lvl' };
    if (c.hired.indexOf(id) >= 0) return { ok: false, why: 'have' };
    if (c.hired.length >= staffSlots()) return { ok: false, why: 'slot' };
    if (S().money < d.wage) return { ok: false, why: 'money' };
    KG.addMoney(-d.wage, 'wage');
    c.hired.push(id);
    KG.saveSoon();
    return { ok: true };
  }

  function hash(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return h >>> 0;
  }
  function ensureOrders() {
    const c = city();
    const key = KG.dayKey ? KG.dayKey() : 't';
    if (c.orders && c.orders.key === key && c.orders.list && c.orders.list.length === 3) return c.orders;
    const start = hash(String(key)) % ORDERS.length;
    const list = [];
    for (let i = 0; i < 3; i++) {
      const d = ORDERS[(start + i) % ORDERS.length];
      list.push({ id: d.id, n: 0, done: false });
    }
    c.orders = { key: key, list: list };
    return c.orders;
  }
  function orderDef(id) { return ORDERS.filter((o) => o.id === id)[0] || null; }
  function deliver(id) {
    const pack = ensureOrders();
    const row = pack.list.filter((o) => o.id === id)[0];
    const d = orderDef(id);
    if (!row || !d || row.done) return { ok: false };
    const have = city().stock[d.item] || 0;
    const need = d.n - row.n;
    if (have < need) return { ok: false, why: 'stock' };
    city().stock[d.item] = have - need;
    row.n = d.n;
    row.done = true;
    KG.addMoney(d.reward, 'order');
    addXp(d.xp);
    KG.saveSoon();
    return { ok: true, reward: d.reward };
  }

  function help(id, day) {
    const d = NEIGHBORS.filter((n) => n.id === id)[0];
    if (!d) return { ok: false };
    const key = day || (KG.dayKey ? KG.dayKey() : 't');
    const c = city();
    if (c.helped[id] === key) return { ok: false, why: 'once' };
    c.helped[id] = key;
    KG.addMoney(d.help, 'friend');
    addXp(d.xp);
    KG.saveSoon();
    return { ok: true, reward: d.help };
  }
  function checksum(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  function exportLayout() {
    const body = btoa(unescape(encodeURIComponent(JSON.stringify(city().layout))));
    return 'KUROL.' + body + '.' + checksum(body);
  }
  function importLayout(code) {
    const m = /^KUROL\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)$/.exec((code || '').trim());
    if (!m || checksum(m[1]) !== m[2]) return { ok: false };
    let arr;
    try { arr = JSON.parse(decodeURIComponent(escape(atob(m[1])))); } catch (e) { return { ok: false }; }
    if (!Array.isArray(arr)) return { ok: false };
    const lay = [];
    arr.forEach((it) => {
      if (!it || !cat(it.kind)) return;
      lay.push({ id: 'p' + (city().seq++), kind: it.kind, x: it.x | 0, y: it.y | 0, rot: (it.rot || 0) % 2, paid: 0 });
    });
    city().layout = lay;
    KG.saveSoon();
    return { ok: true, n: lay.length };
  }

  function screenToTile(wx, wy) {
    const G = (W && W.G) || { OX: 470, OY: 185, TW: 32, TH: 16 };
    const dx = (wx - G.OX) / G.TW;
    const dy = (wy - G.OY) / G.TH;
    return [Math.floor((dx + dy) / 2), Math.floor((dy - dx) / 2)];
  }
  function hitItem(tx, ty) {
    const lay = city().layout;
    for (let i = lay.length - 1; i >= 0; i--) {
      const it = lay[i];
      const cells = cellsOf(it.kind, it.x, it.y, it.rot);
      for (let k = 0; k < cells.length; k++) if (cells[k][0] === tx && cells[k][1] === ty) return it;
    }
    return null;
  }

  const edit = { on: false, arm: null, rot: 0, sel: null, drag: null, ghost: null };
  function onDown(wx, wy) {
    if (!edit.on || !KG.active) return false;
    const t = screenToTile(wx, wy);
    const hit = hitItem(t[0], t[1]);
    if (hit) {
      edit.sel = hit.id;
      edit.drag = { id: hit.id, x0: hit.x, y0: hit.y, rot: hit.rot, wx: wx, wy: wy, moved: false };
      edit.ghost = { kind: hit.kind, x: hit.x, y: hit.y, rot: hit.rot, ok: true, id: hit.id };
      return true;
    }
    if (edit.arm) {
      edit.drag = { arm: edit.arm, rot: edit.rot, wx: wx, wy: wy, moved: true };
      const ok = canPlace(edit.arm, t[0], t[1], edit.rot);
      edit.ghost = { kind: edit.arm, x: t[0], y: t[1], rot: edit.rot, ok: ok };
      return true;
    }
    edit.sel = null;
    edit.ghost = null;
    return true;
  }
  function onMove(wx, wy) {
    if (!edit.drag) return;
    const t = screenToTile(wx, wy);
    if (Math.hypot(wx - edit.drag.wx, wy - edit.drag.wy) > 6) edit.drag.moved = true;
    if (edit.drag.id) {
      const it = city().layout.filter((p) => p.id === edit.drag.id)[0];
      if (!it) return;
      edit.ghost = { kind: it.kind, x: t[0], y: t[1], rot: it.rot, ok: canPlace(it.kind, t[0], t[1], it.rot, it.id), id: it.id };
    } else if (edit.drag.arm) {
      edit.ghost = { kind: edit.drag.arm, x: t[0], y: t[1], rot: edit.rot, ok: canPlace(edit.drag.arm, t[0], t[1], edit.rot) };
    }
  }
  function onUp() {
    const g = edit.ghost;
    const d = edit.drag;
    edit.drag = null;
    if (!d || !g) return;
    if (d.id && d.moved) {
      const r = move(d.id, g.x, g.y, g.rot);
      if (!r.ok) move(d.id, d.x0, d.y0, d.rot);
    } else if (d.arm && g.ok) {
      const r = place(d.arm, g.x, g.y, g.rot);
      if (r.ok) edit.sel = r.item.id;
    }
    edit.ghost = null;
  }

  function drawOne(kind, x, y, rot, alpha, ok) {
    const d = cat(kind);
    if (!d || !R || !R.box) return;
    const s = sizeOf(kind, rot);
    const C = R.ctx;
    if (C && alpha != null) C.globalAlpha = alpha;
    if (kind === 'rug') {
      R.box({ x: x + 0.05, y: y + 0.05, w: s.w - 0.1, d: s.d - 0.1, h: 1.2, c: d.c, top: d.c });
    } else if (kind === 'plant' && C) {
      R.box({ x: x + 0.28, y: y + 0.32, w: 0.44, d: 0.4, h: 8, c: '#c9894a' });
      const p = R.P(x + 0.5, y + 0.55, 16);
      C.save(); C.translate(p[0], p[1]);
      C.fillStyle = ok === false ? '#ff6a6a' : '#3fbf6a';
      C.beginPath(); C.ellipse(0, -10, 14, 9, 0, 0, 7); C.fill();
      C.fillStyle = '#7dffb0';
      C.beginPath(); C.ellipse(-5, -16, 8, 6, 0, 0, 7); C.fill();
      C.beginPath(); C.ellipse(6, -14, 7, 5, 0, 0, 7); C.fill();
      C.restore();
    } else if (kind === 'lamp' && C) {
      R.box({ x: x + 0.38, y: y + 0.4, w: 0.24, d: 0.22, h: 22, c: '#f4f0ff' });
      const p = R.P(x + 0.5, y + 0.52, 28);
      C.save(); C.translate(p[0], p[1]);
      C.fillStyle = ok === false ? '#ff6a6a' : '#ffd36b';
      C.beginPath(); C.ellipse(0, -6, 14, 8, 0, 0, 7); C.fill();
      C.restore();
    } else if (kind === 'poster' && C) {
      const p = R.P(x + 0.5, y + 0.55, 8);
      C.save(); C.translate(p[0], p[1]);
      C.fillStyle = ok === false ? '#ff6a6a' : d.c;
      C.fillRect(-10, -26, 20, 24);
      C.fillStyle = '#fff';
      C.fillRect(-6, -20, 12, 8);
      C.restore();
    } else if (kind === 'chair' && C) {
      const p = R.P(x + 0.5, y + 0.55, 0);
      C.save(); C.translate(p[0], p[1]);
      C.fillStyle = ok === false ? '#ff6a6a' : d.c;
      C.beginPath(); C.ellipse(0, -8, 8, 3.2, 0, 0, 7); C.fill();
      C.fillRect(-5, -28, 10, 18);
      C.beginPath(); C.ellipse(0, -30, 6, 3, 0, 0, 7); C.fill();
      C.restore();
    } else {
      const h = kind === 'poster' || kind === 'neon' ? 28 : kind === 'lamp' ? 36 : kind === 'cabinet' ? 22 : kind === 'plant' ? 18 : 12;
      R.box({ x: x + 0.08, y: y + 0.08, w: Math.max(0.4, s.w - 0.16), d: Math.max(0.4, s.d - 0.16), h: h, c: ok === false ? '#ff6a6a' : d.c });
    }
    if (C) C.globalAlpha = 1;
  }
  function drawables() {
    if (!KG.active) return [];
    const out = [];
    city().layout.forEach((it) => {
      if (edit.ghost && edit.ghost.id === it.id && edit.drag && edit.drag.moved) return;
      out.push({
        x: it.x + 0.5, y: it.y + 0.5,
        draw: function (ctx) { if (R.set) R.set(ctx); drawOne(it.kind, it.x, it.y, it.rot); }
      });
    });
    if (edit.ghost && (!edit.ghost.id || (edit.drag && edit.drag.moved))) {
      const g = edit.ghost;
      out.push({
        x: g.x + 0.5, y: g.y + 0.5,
        draw: function (ctx) { if (R.set) R.set(ctx); drawOne(g.kind, g.x, g.y, g.rot, g.ok ? 0.7 : 0.45, g.ok); }
      });
    }
    city().jobs.forEach((job) => {
      if (job.done) return;
      const st = STATIONS[job.station];
      if (!st) return;
      out.push({
        x: st.x, y: st.y,
        draw: function (ctx) {
          if (R.set) R.set(ctx);
          const p = R.P(st.x, st.y, 46);
          const pr = progress(job);
          const late = phase(job) === 'late';
          ctx.save();
          ctx.fillStyle = 'rgba(20,10,40,.85)';
          ctx.fillRect(p[0] - 18, p[1] - 8, 36, 8);
          ctx.fillStyle = late ? '#ff6a6a' : '#7dffb0';
          ctx.fillRect(p[0] - 17, p[1] - 7, 34 * pr, 6);
          ctx.restore();
        }
      });
    });
    return out;
  }

  const load = KG.load;
  if (load && !KG.__cityHook) {
    KG.load = function () {
      const r = load.apply(KG, arguments);
      city();
      errand = null;
      return r;
    };
    if (KG.importCode) {
      const imp = KG.importCode;
      KG.importCode = function () {
        const r = imp.apply(KG, arguments);
        city();
        errand = null;
        return r;
      };
    }
    if (KG.reset) {
      const reset = KG.reset;
      KG.reset = function () {
        const r = reset.apply(KG, arguments);
        city();
        errand = null;
        edit.on = false;
        return r;
      };
    }
    KG.__cityHook = true;
  }
  city();

  const F = KG.flow;
  if (F && F.drawables && !F.__cityDraw) {
    const prev = F.drawables;
    F.drawables = function () {
      const list = prev() || [];
      return list.concat(drawables());
    };
    F.__cityDraw = true;
  }

  KG.city = {
    CRAFTS: CRAFTS, CATALOG: CATALOG, HIRE: HIRE, ORDERS: ORDERS, NEIGHBORS: NEIGHBORS, STATIONS: STATIONS,
    ensure: city, level: function () { return city().lvl; }, xpNeed: xpNeed, addXp: addXp,
    beauty: beauty, trafficMul: function () { return 1 + Math.min(0.35, beauty() * 0.012); },
    floorTier: floorTier, rowMax: rowMax, staffSlots: staffSlots, wageDay: function () {
      return city().hired.reduce((n, id) => {
        const d = HIRE.filter((h) => h.id === id)[0];
        return n + (d ? d.wage : 0);
      }, 0);
    },
    canPlace: canPlace, place: place, move: move, sell: sell, resetLayout: resetLayout,
    startJob: startJob, progress: progress, phase: phase, collect: collect,
    serveCustomer: serveCustomer, rollStockOrder: rollStockOrder, tick: tick,
    errandFor: function (who) { return errand && errand.who === who ? errand : null; },
    hire: hire, ensureOrders: ensureOrders, orderDef: orderDef, deliver: deliver,
    help: help, exportLayout: exportLayout, importLayout: importLayout,
    screenToTile: screenToTile, hitItem: hitItem,
    edit: edit, onDown: onDown, onMove: onMove, onUp: onUp, drawables: drawables,
    craft: craft, cat: cat
  };
})();
