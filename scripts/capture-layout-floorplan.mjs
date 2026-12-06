#!/usr/bin/env node
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ART = '/opt/cursor/artifacts/floorplan';
fs.mkdirSync(ART, { recursive: true });
const port = process.env.KURO_PORT || '8765';
const base = `http://127.0.0.1:${port}/index.html`;
const outDesktop = process.argv[2] || 'layout_after_desktop.png';
const outMobile = process.argv[3] || 'layout_after_mobile.png';

async function dismiss(page) {
  for (let i = 0; i < 8; i++) {
    const b = page.locator('button:has-text("Bỏ qua"), button:has-text("Đóng"), button:has-text("Tiếp"), button:has-text("Bắt đầu")').first();
    if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
    await page.waitForTimeout(280);
  }
  await page.evaluate(() => {
    const host = document.getElementById('gmodal');
    if (host) host.innerHTML = '';
    if (window.KuroUI?.modals) window.KuroUI.modals = [];
    if (window.KuroUI) window.KuroUI.modalCount = 0;
  });
}

async function prep(page) {
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.click('body');
  await dismiss(page);
  await page.evaluate(() => { if (window.__kuro) window.__kuro.resetView(); });
  await page.waitForTimeout(700);
}

const browser = await chromium.launch();
const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await prep(desktop);
await desktop.screenshot({ path: path.join(ART, outDesktop) });
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
await prep(mobile);
await mobile.screenshot({ path: path.join(ART, outMobile) });
await mobile.close();
await desktop.close();
await browser.close();
console.log('saved', outDesktop, outMobile, 'to', ART);