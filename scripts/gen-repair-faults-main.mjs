#!/usr/bin/env node
/**
 * Generates js/game-repair-faults.js
 * Run: node scripts/gen-repair-faults-main.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { NEW_TESTS, NEW_FIXES, FAMILY_ADDITIONS } from './gen-repair-faults-part1.mjs';
import { NEW_CASES, FACT_KB } from './gen-repair-faults-cases.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(__dirname, '../js/game-repair-faults.js');

function jsStr(s) {
  return JSON.stringify(s);
}

function fmtCase(c) {
  const lines = ['    {'];
  lines.push(`      id: ${jsStr(c.id)}, fam: ${jsStr(c.fam)}, dev: ${jsStr(c.dev)},`);
  lines.push(`      brand: ${jsStr(c.brand)}, model: ${jsStr(c.model)},`);
  if (c.backup) lines.push('      backup: true,');
  if (c.clk) lines.push('      clk: true,');
  lines.push(`      name: ${jsStr(c.name)}, tag: ${jsStr(c.tag)}, price: ${c.price}, diff: ${c.diff},`);
  lines.push(`      say: ${JSON.stringify(c.say, null, 8).replace(/\n/g, '\n      ')},`);
  lines.push('      find: {');
  Object.entries(c.find).forEach(([k, v]) => {
    lines.push(`        ${k}: ${jsStr(v)},`);
  });
  lines.push('      },');
  lines.push(`      key: ${JSON.stringify(c.key)},`);
  lines.push(`      cause: ${jsStr(c.cause)}, fix: ${jsStr(c.fix)}, alt: ${JSON.stringify(c.alt)},`);
  lines.push(`      why: ${jsStr(c.why)}`);
  lines.push('    }');
  return lines.join('\n');
}

const caseBlock = NEW_CASES.map(fmtCase).join(',\n');

const testLines = NEW_TESTS.map(
  (a) => `  addTest(${jsStr(a[0])}, ${jsStr(a[1])}, ${jsStr(a[2])}, ${a[3]}, ${a[4]}, ${a[5]}, ${jsStr(a[6])}, ${jsStr(a[7])});`
).join('\n');

const fixLines = NEW_FIXES.map(
  (a) => `  [['${a[0]}', ${jsStr(a[1])}, ${jsStr(a[2])}, ${a[3] || 0}${a[4] ? `, ${jsStr(a[4])}` : ''}${a[5] ? ', true' : ''}]].forEach((row) => { R.FIXES[row[0]] = { id: row[0], name: row[1], kind: row[2], waste: row[3] || 0, theme: row[4] || null, backup: !!row[5] }; });`
).join('\n');

// Simpler fix registration
const fixReg = NEW_FIXES.map((a) => {
  const waste = a[3] || 0;
  const theme = a[4] ? `, theme: ${jsStr(a[4])}` : '';
  const backup = a[5] ? ', backup: true' : '';
  return `  R.FIXES[${jsStr(a[0])}] = { id: ${jsStr(a[0])}, name: ${jsStr(a[1])}, kind: ${jsStr(a[2])}, waste: ${waste}, theme: ${a[4] ? jsStr(a[4]) : 'null'}${backup} };`;
}).join('\n');

const famExt = Object.entries(FAMILY_ADDITIONS)
  .map(([fam, ids]) => {
    const arr = `[${ids.map((id) => jsStr(id)).join(', ')}]`;
    return `  ${arr}.forEach((id) => { if (R.FAMILIES[${jsStr(fam)}] && R.FAMILIES[${jsStr(fam)}].pool.indexOf(id) < 0) R.FAMILIES[${jsStr(fam)}].pool.push(id); });`;
  })
  .join('\n');

const factKb = `  R.FACT_KB = ${JSON.stringify(FACT_KB, null, 2)};`;

const src = `/* Kuro PC World - verified OEM / component faults (research-backed).
 * Loaded after game-repair-codes.js. Extends window.KuroGame.data.REPAIR with cases, tests, fixes, FACT_KB.
 * Sources: block comments in gen-repair-faults-cases.mjs / handbook entries src[].
 */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const R = KG.data.REPAIR;

  const addTest = (id, name, g, t, m, c, flags, ok) => {
    R.TESTS[id] = { id, name, g, t, m, c, i: flags.indexOf('i') >= 0, p: flags.indexOf('p') >= 0, s: flags.indexOf('s') >= 0, ok };
  };

${testLines}

${fixReg}

${famExt}

${factKb}

  const NEW = [
${caseBlock}
  ];

  NEW.forEach((c) => { R.CASES.push(c); R.byId[c.id] = c; });

  NEW.forEach((c) => {
    const fam = R.FAMILIES[c.fam];
    if (!fam) console.warn('repair case', c.id, 'unknown family', c.fam);
    if (!R.FIXES[c.fix]) console.warn('repair case', c.id, 'unknown fix', c.fix);
    (c.alt || []).forEach((a) => { if (!R.FIXES[a]) console.warn('repair case', c.id, 'unknown alt fix', a); });
    (c.key || []).forEach((k) => {
      if (!R.TESTS[k]) console.warn('repair case', c.id, 'unknown key test', k);
      else if (fam && fam.pool.indexOf(k) < 0) console.warn('repair case', c.id, 'key test not in pool', k);
    });
    Object.keys(c.find || {}).forEach((k) => { if (!R.TESTS[k]) console.warn('repair case', c.id, 'unknown find test', k); });
  });
})();
`;

fs.writeFileSync(outPath, src, 'utf8');
console.log('Wrote', outPath);
console.log('Cases:', NEW_CASES.length);
console.log('Tests:', NEW_TESTS.length);
console.log('Fixes:', NEW_FIXES.length);
console.log('FACT_KB items:', Object.keys(FACT_KB.items).length);
console.log('Lines:', src.split('\\n').length);