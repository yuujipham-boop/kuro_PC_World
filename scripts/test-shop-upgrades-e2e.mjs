#!/usr/bin/env node
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ART = '/opt/cursor/artifacts';
fs.mkdirSync(ART, { recursive: true });
const base = 'http://127.0.0.1:8765/index.html';
let consoleErr = [];

async function dismiss(page) {
  await page.evaluate(() => document.querySelectorAll('.gmodal').forEach((m) => m.remove()));
}

async function dismissAll(page) {
  for (let i = 0; i < 10; i++) {
    const skip = page.locator('button:has-text("Bỏ qua"), button:has-text("Tiếp"), button:has-text("Bắt đầu"), button:has-text("Xong")').first();
    if (await skip.isVisible().catch(() => false)) await skip.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(300);
  }
  await dismiss(page);
}

async function openGame(page) {
  await page.goto(base, { waitUntil: 'networkidle' });
  await dismissAll(page);
  await page.click('#modeGame');
  await page.waitForTimeout(500);
  await dismissAll(page);
  await page.evaluate(() => {
    const KG = window.KuroGame;
    KG.S.tutorialDone = true;
    KG.save();
    if (KG.flow) KG.flow.setMode('game', false);
    if (window.__kuro) window.__kuro.resetView();
  });
  await page.waitForTimeout(600);
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(ART, name) });
}

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error') consoleErr.push(m.text()); });

await openGame(page);
await shot(page, 'shop_upgrade_before.png');

await page.evaluate(() => {
  const KG = window.KuroGame;
  KG.S.money = 55000000;
  KG.S.rep = 45;
  KG.shop.shopState();
  KG.save();
});

await page.click('button:has-text("Nâng cấp tiệm")');
await page.waitForTimeout(400);

const bought = await page.evaluate(() => {
  const KG = window.KuroGame;
  const ids = ['repair_t2', 'lights_t2', 'decor_rug_tea'];
  const results = [];
  ids.forEach((id) => {
    const ok = KG.shop.buy(id);
    results.push({ id, ok, tier: KG.shop.tier('repair'), decor: KG.shop.decorOn('rug_tea') });
  });
  return results;
});
console.log('bought', bought);
if (!bought.every((b) => b.ok)) process.exit(2);

await page.keyboard.press('Escape');
await page.waitForTimeout(300);
await shot(page, 'shop_upgrade_after.png');

await page.evaluate(() => {
  const pt = window.KuroR.P(15.2, 9.6, 0);
  window.__kuro.setCam(pt[0], pt[1], window.__kuro.homeS * 3.2);
});
await page.waitForTimeout(700);
await shot(page, 'shop_upgrade_bench_detail.png');

const persisted = await page.evaluate(async () => {
  const KG = window.KuroGame;
  const t = KG.shop.tier('repair');
  const fx = KG.fx('repairSpeed');
  localStorage.setItem('kuro-test-shop-snap', JSON.stringify(KG.S.shop));
  return { t, fx };
});

await page.reload({ waitUntil: 'networkidle' });
await openGame(page);
const afterReload = await page.evaluate(() => {
  const KG = window.KuroGame;
  return { repair: KG.shop.tier('repair'), speed: KG.fx('repairSpeed'), rug: KG.shop.decorOn('rug_tea') };
});
console.log('persist', persisted, 'reload', afterReload);

if (afterReload.repair < 2 || afterReload.speed < 0.09 || !afterReload.rug) process.exit(3);

await browser.close();
console.log('console_errors', consoleErr.length, consoleErr.slice(0, 6));
process.exit(consoleErr.length ? 1 : 0);