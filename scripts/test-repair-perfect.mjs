#!/usr/bin/env node
/** Every case must expose hot evidence on a keyed test (or read_ind when ind is set). */
import fs from 'fs';
import vm from 'vm';

const files = ['js/game-repair-data.js', 'js/game-repair-codes.js', 'js/game-repair-faults.js'];
const sandbox = { window: { KuroGame: { data: {} } }, console };
vm.createContext(sandbox);
for (const f of files) vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox);
const R = sandbox.window.KuroGame.data.REPAIR;

const bad = [];
for (const c of R.CASES) {
  const keys = new Set(c.key || []);
  const hotKeys = Object.entries(c.find || {})
    .filter(([, v]) => typeof v === 'string' && v.charAt(0) === '!')
    .map(([k]) => k);
  const hasHotPath = hotKeys.some((k) => keys.has(k)) || (c.ind && keys.has('read_ind'));
  if (hotKeys.length && !hasHotPath) bad.push(`${c.id}: key missing for hot [${hotKeys.join(', ')}]`);
  if (c.ind && !keys.has('read_ind')) bad.push(`${c.id}: ind without read_ind in key`);
  if (!R.FIXES[c.fix]) bad.push(`${c.id}: missing fix ${c.fix}`);
  const dup = R.CASES.some((x) => x.id !== c.id && x.cause === c.cause);
  if (dup) bad.push(`${c.id}: duplicate cause string`);
}
console.log('cases', R.CASES.length, 'perfect_play_issues', bad.length);
if (bad.length) {
  bad.forEach((l) => console.error(l));
  process.exit(1);
}