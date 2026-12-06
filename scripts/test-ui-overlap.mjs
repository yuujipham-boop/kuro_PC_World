#!/usr/bin/env node
import { chromium } from 'playwright';

const base = 'http://127.0.0.1:8765/index.html';

async function dismiss(page) {
  for (let i = 0; i < 8; i++) {
    const b = page.locator('button:has-text("Bỏ qua"), button:has-text("Đóng"), button:has-text("Tiếp"), button:has-text("Bắt đầu")').first();
    if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
    await page.waitForTimeout(250);
  }
  await page.evaluate(() => {
    const host = document.getElementById('gmodal');
    if (host) host.innerHTML = '';
    if (window.KuroUI?.modals) window.KuroUI.modals = [];
  });
}

async function prepSpeech(page) {
  await page.evaluate(() => {
    const ch = window.__kuro.chars;
    ch.kuro.x = 2.9; ch.kuro.y = 10.9; ch.kuro.path = []; ch.kuro.walking = false;
    ch.yuki.x = 16.55; ch.yuki.y = 2.15; ch.yuki.path = []; ch.yuki.walking = false;
    ch.kuro.sayUntil = 0;
    ch.kuro.bubble.className = 'bubble idle';
    window.__kuro.say(ch.yuki, 'Góc trà ấm áp!', 120000);
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => window.__kuro.placeBubbles && window.__kuro.placeBubbles());
  await page.waitForTimeout(200);
}

async function runAtZoom(page, pct) {
  await page.evaluate((pct) => {
    window.__kuro.resetView();
    const h = window.__kuro.homeS;
    const pt = window.KuroR.P(11, 3.2, 0);
    window.__kuro.setCam(pt[0], pt[1], h * (pct / 100));
  }, pct);
  await page.waitForTimeout(500);
  await prepSpeech(page);
  return page.evaluate(() => window.__kuro.assertNoUiOverlaps(2));
}

async function signsReadableFullView(page) {
  await page.evaluate(() => window.__kuro.resetView());
  await page.waitForTimeout(600);
  return page.evaluate(() => {
    const canvas = document.getElementById('world');
    const stage = canvas.getBoundingClientRect();
    const m = 10;
    const rects = window.__kuro.collectUiBounds().filter((r) => r.kind === 'sign');
    const bad = rects.filter((r) => r.left < stage.left + m || r.top < stage.top + m || r.right > stage.right - m || r.bottom > stage.bottom - m);
    return { ok: !bad.length, bad, signs: rects.length };
  });
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
let consoleErr = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErr.push(m.text()); });

await page.goto(base, { waitUntil: 'networkidle' });
await page.click('body');
await dismiss(page);

const results = [];
for (const pct of [100, 250]) {
  const r = await runAtZoom(page, pct);
  results.push({ pct, ...r });
  if (!r.ok) console.error('overlap_fail', pct, r.hits);
}

const readable = await signsReadableFullView(page);
if (!readable.ok) console.error('sign_readable_fail', readable.bad);

await browser.close();

const failed = results.filter((r) => !r.ok).length + (readable.ok ? 0 : 1);
console.log(JSON.stringify({ results, readable, console_errors: consoleErr }, null, 2));
process.exit(failed || consoleErr.length ? 1 : 0);