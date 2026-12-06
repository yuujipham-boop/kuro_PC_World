#!/usr/bin/env node
import { chromium, devices } from 'playwright';
import fs from 'fs';
import path from 'path';

const ART = '/opt/cursor/artifacts';
fs.mkdirSync(ART, { recursive: true });
const base = 'http://127.0.0.1:8765/index.html';

async function dismiss(page) {
  for (let i = 0; i < 8; i++) {
    const b = page.locator('button:has-text("Bỏ qua"), button:has-text("Đóng"), button:has-text("Tiếp")').first();
    if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
    await page.waitForTimeout(220);
  }
  await page.evaluate(() => {
    const host = document.getElementById('gmodal');
    if (host) { host.innerHTML = ''; host.hidden = true; }
    if (window.KuroGame && KuroGame.ui) { KuroGame.ui.modals = []; KuroGame.modalCount = 0; }
  });
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(ART, name) });
}

async function openSync(page, which) {
  if (!which || which === 'menu') {
    await page.locator('#gbar button:has-text("Menu")').click({ timeout: 8000 });
    await page.locator('button:has-text("Đồng bộ máy")').click({ timeout: 8000 });
  } else {
    await page.locator('#gbar button:has-text("Menu")').click({ timeout: 8000 });
    await page.locator('button:has-text("Đồng bộ máy")').click({ timeout: 8000 });
    await page.waitForTimeout(300);
    if (which === 'export') await page.locator('.gmodal button:has-text("Xuất")').first().click();
    else await page.locator('.gmodal button:has-text("Nhập")').first().click();
  }
  await page.waitForTimeout(500);
}

const browser = await chromium.launch();
const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await desktop.goto(base, { waitUntil: 'networkidle' });
await desktop.click('body');
await dismiss(desktop);
await desktop.locator('#modeGame').click().catch(() => {});
await desktop.waitForTimeout(300);
await openSync(desktop, 'menu');
await shot(desktop, 'sync_desktop_menu.png');
await desktop.locator('.gmodal .gm-x').click().catch(() => {});
await openSync(desktop, 'export');
await shot(desktop, 'sync_desktop_export.png');
await desktop.locator('.gmodal .gm-x').click().catch(() => {});
await openSync(desktop, 'import');
await shot(desktop, 'sync_desktop_import.png');
await desktop.close();

const mobile = await browser.newPage({ ...devices['iPhone 13'] });
await mobile.goto(base, { waitUntil: 'networkidle' });
await mobile.tap('body');
await dismiss(mobile);
await mobile.locator('#modeGame').click().catch(() => {});
await mobile.waitForTimeout(400);
await openSync(mobile, 'export');
await shot(mobile, 'sync_mobile_export.png');
await mobile.locator('.gmodal .gm-x').click().catch(() => {});
await openSync(mobile, 'import');
await shot(mobile, 'sync_mobile_import.png');
await mobile.close();
await browser.close();
console.log('sync UI screenshots saved to', ART);