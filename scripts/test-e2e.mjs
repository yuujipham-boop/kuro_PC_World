#!/usr/bin/env node
import { chromium, devices } from 'playwright';
import fs from 'fs';
import path from 'path';

const ART = '/opt/cursor/artifacts';
fs.mkdirSync(ART, { recursive: true });
const base = 'http://127.0.0.1:8765/index.html';
let consoleErr = [];

async function runDesktop() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error') consoleErr.push(m.text()); });
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.click('body');
  await page.waitForTimeout(500);
  for (let i = 0; i < 8; i++) {
    const skip = page.locator('button:has-text("Bỏ qua"), button:has-text("Đóng"), button:has-text("Tiếp"), button:has-text("Bắt đầu")').first();
    if (await skip.isVisible().catch(() => false)) await skip.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(400);
  }
  await page.evaluate(() => { const m = document.querySelector('#gmodal .gm-ov'); if (m) m.closest('.gmodal')?.remove(); });
  // Jukebox via HUD music button
  const musicBtn = page.locator('button:has-text("♪"), button:has-text("Nhạc")').first();
  if (await musicBtn.count()) await musicBtn.click();
  else await page.evaluate(() => { if (window.KuroInteract && window.KuroAudio) window.KuroAudio.prime?.(); });
  await page.waitForTimeout(300);
  const upload = page.locator('input[type=file]').first();
  if (await upload.count()) {
    const wav = Buffer.alloc(44 + 8000);
    wav.write('RIFF', 0); wav.writeUInt32LE(36 + 8000, 4); wav.write('WAVE', 8);
    wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22); wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(8000, 28);
    wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34); wav.write('data', 36); wav.writeUInt32LE(8000, 40);
    const tmp = '/tmp/test-upload.wav';
    fs.writeFileSync(tmp, wav);
    await upload.setInputFiles(tmp);
    await page.waitForTimeout(2000);
  }
  await page.screenshot({ path: path.join(ART, 'desktop_jukebox.png'), fullPage: false });
  // Handbook + beep
  await page.evaluate(() => {
    if (window.KuroGame && window.KuroGame.mg && window.KuroGame.mg.handbook) window.KuroGame.mg.handbook('dell_b_2');
  });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(ART, 'desktop_handbook_beep.png') });
  await page.evaluate(() => document.querySelector('.menu.handbook .gbtn')?.click());
  await page.evaluate(() => {
    if (window.KuroGame && window.KuroGame.mg && window.KuroGame.mg.handbook) window.KuroGame.mg.handbook();
  });
  await page.waitForTimeout(400);
  const search = page.locator('.hb-search');
  if (await search.count()) { await search.fill('Modern 14'); await page.waitForTimeout(300); }
  await page.screenshot({ path: path.join(ART, 'desktop_handbook_fault.png') });
  await page.evaluate(() => document.querySelector('.menu.handbook .gbtn')?.click());
  for (const s of ['noel', 'tet', 'trungthu', 'halloween', 'valentine', 'default']) {
    await page.goto(base + '?season=' + s, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await page.evaluate(() => { const m = document.querySelector('#gmodal .gm-ov'); if (m) m.closest('.gmodal')?.remove(); });
    await page.screenshot({ path: path.join(ART, 'season_' + s + '.png') });
  }
  await browser.close();
}

async function runMobile() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], recordVideo: { dir: ART, size: { width: 390, height: 844 } } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') consoleErr.push('mobile:' + m.text()); });
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.tap('body');
  await page.waitForTimeout(800);
  await page.evaluate(() => { const m = document.querySelector('#gmodal .gm-ov'); if (m) m.closest('.gmodal')?.remove(); });
  await page.screenshot({ path: path.join(ART, 'mobile_home.png') });
  const music = page.locator('button').filter({ hasText: /Nhạc|♪/ }).first();
  if (await music.count()) await music.tap();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(ART, 'mobile_jukebox.png') });
  await ctx.close();
  const vdir = fs.readdirSync(ART).find((f) => f.endsWith('.webm'));
  if (vdir) fs.renameSync(path.join(ART, vdir), path.join(ART, 'mobile_jukebox_demo.webm'));
  await browser.close();
}

await runDesktop();
await runMobile();
const uniq = [...new Set(consoleErr)];
console.log('console_errors', uniq.length, uniq.slice(0, 5));
if (uniq.length) process.exit(1);