#!/usr/bin/env node
import fs from 'fs';
import vm from 'vm';

const files = ['js/game-repair-data.js', 'js/game-repair-codes.js', 'js/game-repair-faults.js'];
const sandbox = { window: { KuroGame: { data: {} } }, console };
vm.createContext(sandbox);
for (const f of files) vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox);
const R = sandbox.window.KuroGame.data.REPAIR;
let fail = 0;
for (const cs of R.CASES) {
  const key = cs.key || [];
  const findKeys = Object.keys(cs.find || {});
  const missing = key.filter((k) => !(cs.find && cs.find[k]));
  if (!R.FIXES[cs.fix]) { console.error('no fix', cs.id); fail++; continue; }
  if (!cs.cause || !cs.why) { console.error('no cause/why', cs.id); fail++; }
  for (const k of key) {
    const v = (cs.find || {})[k];
    if (v == null) { console.error('key missing find', cs.id, k); fail++; }
    else if (typeof v === 'string' && !v.startsWith('!')) { console.error('key find not abnormal', cs.id, k); fail++; }
  }
}
console.log('solved_checks', R.CASES.length, 'fail', fail);
process.exit(fail ? 1 : 0);