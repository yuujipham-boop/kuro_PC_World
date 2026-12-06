#!/usr/bin/env node
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ART = '/opt/cursor/artifacts';
fs.mkdirSync(ART, { recursive: true });
const base = 'http://127.0.0.1:8765/index.html';

async function dismiss(page) {
  for (let i = 0; i < 8; i++) {
    const b = page.locator('button:has-text("Bỏ qua"), button:has-text("Đóng"), button:has-text("Tiếp"), button:has-text("Bắt đầu")').first();
    if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
    await page.waitForTimeout(280);
  }
  await page.evaluate(() => document.querySelectorAll('.gmodal').forEach((m) => m.remove()));
}

async function prep(page) {
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.click('body');
  await dismiss(page);
  await page.evaluate(() => { if (window.__kuro) window.__kuro.resetView(); });
  await page.waitForTimeout(700);
}

async function camAt(page, wx, wy, zoomPct, wz = 0) {
  await page.evaluate(({ wx, wy, zoomPct, wz }) => {
    const pt = window.KuroR.P(wx, wy, wz);
    window.__kuro.setCam(pt[0], pt[1], window.__kuro.homeS * (zoomPct / 100));
  }, { wx, wy, zoomPct, wz });
  await page.waitForTimeout(500);
}

const browser = await chromium.launch();
const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await prep(desktop);
await desktop.screenshot({ path: path.join(ART, 'redesign_desktop_full.png') });
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
await prep(mobile);
await mobile.screenshot({ path: path.join(ART, 'redesign_mobile_full.png') });
await mobile.close();
for (const row of [
  ['sign', 0.5, 7.2, 310, 100],
  ['counter', 12.2, 3.9, 280, 0],
  ['bench', 15.6, 9.8, 260, 0],
  ['studio', 3.5, 11.2, 240, 0],
  ['tea', 10.5, 11.8, 260, 0],
  ['shelves', 8.5, 0.55, 250, 0]
]) {
  const [tag, wx, wy, zoomPct, wz] = row;
  await camAt(desktop, wx, wy, zoomPct, wz);
  await desktop.screenshot({ path: path.join(ART, `redesign_closeup_${tag}.png`) });
}
await desktop.close();
await browser.close();
console.log('saved redesign screenshots to', ART);