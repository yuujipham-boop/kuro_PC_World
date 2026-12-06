#!/usr/bin/env node
/** Sanity check Biên Hòa arrival calibration (loads game-traffic + stubs only). */
import vm from 'vm';
import { readFileSync } from 'fs';

const root = new URL('..', import.meta.url);
const dataSrc = readFileSync(new URL('js/game-data.js', root), 'utf8');
const trafficSrc = readFileSync(new URL('js/game-traffic.js', root), 'utf8');

const sandbox = { console, Date, Math };
sandbox.window = sandbox;
sandbox.KuroGame = sandbox.window.KuroGame = {};
vm.createContext(sandbox);
vm.runInContext(dataSrc, sandbox);
vm.runInContext(trafficSrc, sandbox);
const KG = sandbox.KuroGame;
KG.S = { rep: 30, weather: { rain: false } };
KG.flow = { rainOn: false };
KG.charm = () => 0;
KG.regulars = { st: () => ({ flags: {} }) };

const weekdays = (y, mo, d) => ({ y, mo, d, dow: new Date(Date.UTC(y, mo - 1, d)).getUTCDay() });

let bad = 0;
const cases = [
  ['weekday baseline', weekdays(2026, 3, 10), (n) => n >= 11 && n <= 19],
  ['Saturday', weekdays(2026, 3, 14), (n) => n >= 14],
  ['pre-Tết', weekdays(2026, 2, 5), (n) => n >= 17],
  ['post-Tết lull', weekdays(2026, 2, 25), (n) => n <= 13]
];
for (const [label, sg, ok] of cases) {
  const n = KG.traffic.expectedDaily(sg);
  console.log(label, '≈', n, 'khách/ngày');
  if (!ok(n)) bad++;
}
KG.S.weather = { rain: true, code: 65, at: Date.now() };
KG.flow.rainOn = true;
if (KG.traffic.rainMul() >= 0.9) bad++;
console.log('rain mul', KG.traffic.rainMul());
process.exit(bad ? 1 : 0);