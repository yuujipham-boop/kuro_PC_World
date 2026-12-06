#!/usr/bin/env node
import fs from 'fs';
import vm from 'vm';

const files = [
  'js/game-repair-data.js',
  'js/game-repair-codes.js',
  'js/game-repair-faults.js',
];
const sandbox = { window: { KuroGame: { data: {} } }, console };
vm.createContext(sandbox);
for (const f of files) vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox);
const R = sandbox.window.KuroGame.data.REPAIR;
let bad = 0;
for (const c of R.CASES) {
  if (!R.FIXES[c.fix]) { console.error('bad fix', c.id, c.fix); bad++; }
  for (const k of [...(c.key || []), ...Object.keys(c.find || {})]) {
    if (!R.TESTS[k]) { console.error('bad test', c.id, k); bad++; }
  }
}
console.log('cases', R.CASES.length, 'codes', R.CODE_ORDER?.length, 'fact_kb', Object.keys(R.FACT_KB?.items || {}).length, 'bad', bad);
process.exit(bad ? 1 : 0);