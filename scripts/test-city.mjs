#!/usr/bin/env node
/** Decor, craft timers, serving, level, orders, friends, save migration. */
import vm from 'vm';
import { readFileSync } from 'fs';
import { chromium } from 'playwright';

const root = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

const store = new Map();
const sandbox = {
  console, Date, Math, setTimeout, clearTimeout, URLSearchParams,
  btoa, atob, unescape, encodeURIComponent, decodeURIComponent,
  location: { search: '' },
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  }
};
sandbox.window = sandbox;
sandbox.KuroWorld = { blocked: [], G: { OX: 470, OY: 185, TW: 32, TH: 16, COLS: 18, ROWS: 14 } };
vm.createContext(sandbox);
vm.runInContext(read('js/game-data.js'), sandbox);
vm.runInContext(read('js/game-core.js'), sandbox);
vm.runInContext(read('js/game-city.js'), sandbox);

const KG = sandbox.KuroGame;
const C = KG.city;
const W = sandbox.KuroWorld;
let bad = 0;
function check(cond, msg) {
  if (!cond) { bad++; console.error('FAIL', msg); }
  else console.log('ok', msg);
}

check(C.trafficMul() === 1, 'empty layout traffic is 1');
check(C.rollStockOrder() === null, 'no stock orders before the first craft');
check(C.level() === 1 && C.rowMax() === 8 && C.staffSlots() === 0, 'level 1 floor and staff');

const money0 = KG.S.money;
const plant = C.place('plant', 2, 2, 0);
check(plant.ok && KG.S.money === money0 - 350000, 'place plant charges 350000');
check(!C.place('plant', 2, 2, 0).ok, 'overlap rejected');
check(C.place('lamp', 4, 2, 0).ok, 'place lamp beside it');
check(!C.move(plant.item.id, 4, 2, 0).ok, 'move onto lamp rejected');
check(C.move(plant.item.id, 6, 2, 0).ok, 'move plant to an open tile');
W.blocked[3] = [];
W.blocked[3][5] = true;
check(!C.canPlace('poster', 5, 3, 0), 'blocked tile rejected');
check(!C.canPlace('plant', 2, 9, 0), 'back row locked at level 1');
const sold = C.sell(KG.S.city.layout.filter((p) => p.kind === 'lamp')[0].id);
check(sold.ok && sold.refund === 390000, 'sell refunds 60% of 650000');
const beforeReset = KG.S.money;
const reset = C.resetLayout();
check(reset.ok && reset.refund === 350000 && KG.S.money === beforeReset + 350000, 'reset refunds what was paid');
check(KG.S.city.layout.length === 0 && C.trafficMul() === 1, 'reset restores the empty default');

const t0 = 1700000000000;
const job = C.startJob('clean', t0);
check(job.ok && C.progress(job.job, t0 + 30000) > 0.49 && C.progress(job.job, t0 + 30000) < 0.51, 'timer at 30s of 60s');
check(C.phase(job.job, t0 + 120000) === 'late', 'left past 2x is quá hạn');
check(!C.startJob('paste', t0).ok, 'repair bench is busy');
const repReady = KG.S.rep;
check(!C.collect(job.job.id, t0 + 30000).ok, 'cannot collect early');
const ready = C.collect(job.job.id, t0 + 60000);
check(ready.ok && !ready.late && KG.S.city.stock.clean === 1, 'collect on time stocks the counter');
const repOnTime = KG.S.rep - repReady;

const cust = { id: 'c1', x: 8, y: 4, state: 'wait', order: { type: 'stock', item: 'clean' } };
let left = '';
KG.cust = { list: [cust], leave: (c, say) => { c.state = 'leave'; left = say; } };
const pay0 = KG.S.money;
const served = C.serveCustomer(cust);
check(served.ok && KG.S.city.stock.clean === 0 && KG.S.money === pay0 + 280000 && left === 'Cảm ơn!', 'serve pays and clears one stock');
left = '';
const sad = C.serveCustomer({ id: 'c2', x: 8, y: 5, state: 'wait', order: { type: 'stock', item: 'clean' } });
check(!sad.ok && sad.why === 'stock' && left === 'Hết hàng' && KG.S.rep < 100, 'out of stock sends the customer away');

const lateJob = C.startJob('clean', t0);
const repLate0 = KG.S.rep;
const late = C.collect(lateJob.job.id, t0 + 120001);
check(late.ok && late.late && (KG.S.rep - repLate0) < repOnTime, 'late collect gives less reputation');

let leveled = null;
KG.on('city-level', (e) => { leveled = e; });
KG.S.city.xp = 0; KG.S.city.lvl = 1;
C.addXp(150);
check(C.level() === 3 && leveled && leveled.lvl === 3 && C.rowMax() === 11 && C.staffSlots() === 1, 'level 3 opens floor and a staff slot');
check(C.canPlace('plant', 2, 9, 0), 'back row opens with the floor');
check(C.startJob('gaming', t0).ok, 'gaming job unlocks at level 3');
const over = KG.dailyOverhead();
check(C.hire('linh').ok && KG.dailyOverhead() === over + 180000, 'hired wage joins the daily overhead');
check(!C.hire('nam').ok, 'second staff stays locked');
C.addXp(150);
check(C.level() === 4 && C.rowMax() === 13 && C.staffSlots() === 2, 'level 4 opens the last floor and staff slot');

const pack = C.ensureOrders();
check(pack.list.length === 3, 'three daily orders');
const def = C.orderDef(pack.list[0].id);
KG.S.city.stock[def.item] = def.n;
check(C.deliver(pack.list[0].id).ok && KG.S.city.stock[def.item] === 0, 'deliver consumes stock');
check(!C.deliver(pack.list[0].id).ok, 'a finished order cannot be delivered twice');

check(typeof C.help !== 'function' && typeof C.exportLayout !== 'function' && typeof C.importLayout !== 'function' && !C.NEIGHBORS, 'no neighbor shops or layout share');

KG.S.city.layout.push(
  { id: 'gaming-chairs', kind: 'chair', x: 5, y: 5, rot: 0 },
  { id: 'default-chair-1', kind: 'chair', x: 6, y: 5, rot: 0, paid: 0 },
  { id: 'p99', kind: 'chair', x: 8, y: 4, rot: 0, paid: 1800000 },
  { id: 'p100', kind: 'chair', x: 5, y: 5, rot: 0, paid: 1800000 }
);
check(C.ensure().layout.length === 2 && C.ensure().layout.every((it) => it.paid === 1800000), 'unpaid default chairs drop, bought chairs stay');
KG.S.city.layout = [];

const workerXp = { kuro: { lvl: 4, xp: 9 }, yuki: { lvl: 2, xp: 1 }, mochi: { lvl: 1, xp: 0 }, self: { lvl: 1, xp: 0 } };
store.set('kuro-game-v1', JSON.stringify({
  v: 1, day: 6, money: 1234567, rep: 44, xp: workerXp, upg: { hire_mochi: 1 },
  stats: { repairs: 3, served: 2 }, ach: {}, login: { last: '', streak: 2 },
  notes: {}, stories: {}, tutorialDone: true, mute: false, dayKey: '2026-01-01', playedKey: '',
  pending: [], practice: { key: '', n: 0 }
}));
check(KG.load() === true, 'old save loads');
check(KG.S.money === 1234567 && KG.S.day === 6 && KG.S.xp.kuro.lvl === 4 && KG.S.upg.hire_mochi === 1, 'old money, day, worker xp and upgrades stay');
check(KG.S.city && KG.S.city.lvl === 1 && KG.S.city.layout.length === 0 && KG.S.city.jobs.length === 0 && KG.S.city.helped == null, 'missing city block migrates to the default');

if (bad) { console.error(bad + ' logic failures'); process.exit(1); }
console.log('logic ok');

const base = process.env.KURO_URL || 'http://127.0.0.1:8765/index.html';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', (e) => errors.push('page:' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console:' + m.text()); });
await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await page.evaluate(() => {
  document.querySelectorAll('.gmodal').forEach((m) => m.remove());
  const host = document.getElementById('gmodal');
  if (host) host.innerHTML = '';
  const hint = document.getElementById('hint');
  if (hint) hint.classList.add('off');
});
const seasons = await page.evaluate(() => window.KURO_CONFIG.SEASONS_ENABLED);
check(seasons === false, 'SEASONS_ENABLED stays false');
await page.click('#cityDecorBtn');
await page.waitForTimeout(200);
const ui = await page.evaluate(() => {
  const bar = document.getElementById('citybar');
  const buttons = [...document.querySelectorAll('#citybar .city-b')].map((b) => {
    const r = b.getBoundingClientRect();
    return { t: b.textContent, w: r.width, h: r.height, disabled: b.disabled };
  });
  return {
    hidden: !bar || bar.hidden, buttons,
    liveDraw: window.KuroGame.flow.drawables && window.KuroGame.active
  };
});
check(!ui.hidden, 'decorate bar opens');
const resetBtn = ui.buttons.find((b) => b.t === 'Khôi phục bố cục gốc');
check(!!resetBtn && resetBtn.h >= 44, 'reset control is a 44px target');
check(ui.buttons.every((b) => b.h >= 44), 'every decorate control is at least 44px');
await page.evaluate(() => window.KuroGame.flow.setMode('real', false));
const live = await page.evaluate(() => {
  const bar = document.getElementById('citybar');
  return { hidden: !bar || bar.hidden, editing: window.KuroGame.city.edit.on, active: window.KuroGame.active };
});
check(live.hidden && !live.editing && !live.active, 'live mode hides decorate');
await browser.close();
check(errors.length === 0, 'no console errors ' + errors.join(' | '));

if (bad) { console.error(bad + ' failures'); process.exit(1); }
console.log('city ok');
