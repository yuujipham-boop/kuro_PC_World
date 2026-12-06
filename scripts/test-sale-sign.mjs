#!/usr/bin/env node
/** Edit the floor SALE sign and confirm it persists in localStorage and the game save. */
import { chromium } from 'playwright';

const base = 'http://127.0.0.1:8765/index.html';

async function dismiss(page) {
  await page.evaluate(() => {
    document.querySelectorAll('.gmodal').forEach((m) => m.remove());
    const host = document.getElementById('gmodal');
    if (host) host.innerHTML = '';
    const hint = document.getElementById('hint');
    if (hint) hint.classList.add('off');
  });
}

async function openSign(page) {
  return page.evaluate(() => {
    const INT = window.KuroInteract;
    const d = INT.DEVICES.find((x) => x.id === 'sale');
    const cx = d.hull.reduce((s, p) => s + p[0], 0) / d.hull.length;
    const cy = d.hull.reduce((s, p) => s + p[1], 0) / d.hull.length;
    const hit = INT.tap(cx, cy, 'mouse');
    const pop = document.getElementById('popup');
    return { hit, open: pop && !pop.hidden && pop.classList.contains('sale') };
  });
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', (e) => errors.push('page:' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console:' + m.text()); });
await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await dismiss(page);

const opened = await openSign(page);
assert(opened.hit && opened.open, 'game mode did not open the sale editor: ' + JSON.stringify(opened));
await page.waitForTimeout(250);

const targets = await page.evaluate(() => {
  const sw = document.querySelector('.sale-swatch').getBoundingClientRect();
  const ico = document.querySelector('.sale-ico').getBoundingClientRect();
  const input = document.querySelector('.sale-lab input').getBoundingClientRect();
  const save = document.querySelector('.sale-save').getBoundingClientRect();
  const x = document.querySelector('.popup.sale .pp-x').getBoundingClientRect();
  const cs = getComputedStyle(document.querySelector('.sale-lab input'));
  return {
    sw: [sw.width, sw.height], ico: [ico.width, ico.height], input: [input.width, input.height],
    save: [save.width, save.height], x: [x.width, x.height], font: cs.fontSize
  };
});
assert(targets.sw[0] >= 44 && targets.sw[1] >= 44, 'color swatch too small ' + targets.sw);
assert(targets.ico[0] >= 44 && targets.ico[1] >= 44, 'icon button too small ' + targets.ico);
assert(targets.input[1] >= 44, 'input too short ' + targets.input);
assert(targets.save[1] >= 44, 'save button too short ' + targets.save);
assert(targets.x[0] >= 44 && targets.x[1] >= 44, 'close button too small ' + targets.x);
assert(parseFloat(targets.font) >= 16, 'input font ' + targets.font);

await page.fill('input[aria-label="Dòng chữ"]', 'TET VUI');
await page.fill('input[aria-label="Dòng phụ"]', '-15%');
await page.click('button[data-color="gold"]');
await page.click('button[data-icon="gift"]');
await page.click('button.sale-save');
await page.waitForTimeout(200);

const saved = await page.evaluate(() => {
  const ls = JSON.parse(localStorage.getItem('kuro-sale-sign'));
  const S = window.KuroGame.S.sale;
  const code = window.KuroGame.exportCode();
  const body = code.split('.')[1];
  const obj = JSON.parse(decodeURIComponent(escape(atob(body))));
  return {
    ls, S, exported: obj.sale,
    traffic: window.KuroSale.trafficMul(),
    margin: window.KuroSale.marginMul(),
    clipped: window.KuroSale.set({ title: 'ABCDEFGHIJKLMNOP', line: '123456789012345' })
  };
});
assert(saved.ls.title === 'TET VUI' && saved.ls.line === '-15%' && saved.ls.color === 'gold' && saved.ls.icon === 'gift', 'localStorage ' + JSON.stringify(saved.ls));
assert(saved.S.title === 'TET VUI' && saved.S.color === 'gold' && saved.S.icon === 'gift', 'save state ' + JSON.stringify(saved.S));
assert(saved.exported.title === 'TET VUI' && saved.exported.color === 'gold', 'export ' + JSON.stringify(saved.exported));
assert(saved.traffic > 1 && saved.traffic < 1.2, 'traffic mul ' + saved.traffic);
assert(saved.margin < 1 && saved.margin > 0.9, 'margin mul ' + saved.margin);
assert(saved.clipped.title.length <= 10 && saved.clipped.line.length <= 12, 'clip ' + JSON.stringify(saved.clipped));

await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await dismiss(page);
const after = await page.evaluate(() => window.KuroSale.get());
assert(after.title === 'ABCDEFGHIJ' && after.line === '123456789012' && after.color === 'gold' && after.icon === 'gift', 'reload lost the edit ' + JSON.stringify(after));

await page.evaluate(() => window.KuroSale.set({ title: 'MEO', line: '-8%', color: 'cyan', icon: 'cat' }));
await page.click('#modeReal');
await page.waitForTimeout(300);
await dismiss(page);
const real = await openSign(page);
assert(real.hit && real.open, 'live view did not open the editor ' + JSON.stringify(real));
const shown = await page.inputValue('input[aria-label="Dòng chữ"]');
assert(shown === 'MEO', 'editor did not show the saved headline ' + shown);

const plain = await page.evaluate(() => {
  window.KuroSale.set({ title: 'SALE', line: 'HOT', color: 'classic', icon: 'none' });
  return { t: window.KuroSale.trafficMul(), m: window.KuroSale.marginMul(), d: window.KuroSale.discountPct() };
});
assert(plain.d === 0 && plain.t === 1 && plain.m === 1, 'non-percent line changed the economy ' + JSON.stringify(plain));

assert(!errors.length, 'console errors ' + errors.join(' | '));
console.log(JSON.stringify({ ok: true, targets, traffic: saved.traffic, margin: saved.margin }));
await browser.close();
