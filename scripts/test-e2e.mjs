#!/usr/bin/env node
import { chromium, devices } from 'playwright';
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.dirname(fileURLToPath(import.meta.url)).replace(/\/scripts$/, '') || '/workspace';

const ART = '/opt/cursor/artifacts';
fs.mkdirSync(ART, { recursive: true });
const base = 'http://127.0.0.1:8765/index.html';
let consoleErr = [];

async function dismissModals(page) {
  for (let i = 0; i < 8; i++) {
    const skip = page.locator('button:has-text("Bỏ qua"), button:has-text("Đóng"), button:has-text("Tiếp"), button:has-text("Bắt đầu")').first();
    if (await skip.isVisible().catch(() => false)) await skip.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(350);
  }
  await page.evaluate(() => { document.querySelectorAll('.gmodal').forEach((m) => m.remove()); });
}

async function prepSeason(page, season) {
  const url = base + (season === 'default' ? '' : '?season=' + season);
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.click('body');
  await page.waitForTimeout(400);
  await dismissModals(page);
  await page.evaluate((s) => {
    const KG = window.KuroGame;
    if (KG.seasons) KG.seasons.refresh();
    if (window.__kuro) window.__kuro.resetView();
    const ch = window.__kuro && window.__kuro.chars;
    if (ch) {
      ch.kuro.x = 13.9; ch.kuro.y = 6.85; ch.kuro.path = []; ch.kuro.walking = false;
      ch.yuki.x = 14.65; ch.yuki.y = 7.15; ch.yuki.path = []; ch.yuki.walking = false;
    }
  }, season);
  await page.waitForTimeout(900);
}

async function runDesktop() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error') consoleErr.push(m.text()); });

  for (const s of ['noel', 'tet', 'trungthu', 'halloween', 'valentine', 'default']) {
    await prepSeason(page, s);
    await page.screenshot({ path: path.join(ART, 'season_' + s + '.png') });
    await page.evaluate(() => {
      const h = window.__kuro.homeS;
      const pt = window.KuroR.P(14.2, 7.05, 0);
      window.__kuro.setCam(pt[0], pt[1], h * 3.35);
    });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(ART, 'season_' + s + '_outfits.png') });
  }

  await prepSeason(page, 'default');
  await page.evaluate(() => window.__kuro.resetView());
  const musicBtn = page.locator('button:has-text("♪"), button:has-text("Nhạc")').first();
  if (await musicBtn.count()) await musicBtn.click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(ART, 'desktop_jukebox.png') });

  await browser.close();
}

async function runMobile() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], recordVideo: { dir: ART, size: { width: 390, height: 844 } } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') consoleErr.push('mobile:' + m.text()); });
  await page.goto(base + '?season=tet', { waitUntil: 'networkidle' });
  await page.tap('body');
  await page.waitForTimeout(600);
  await dismissModals(page);
  await page.evaluate(() => {
    window.KuroGame.seasons && window.KuroGame.seasons.setManual('tet');
    const ch = window.__kuro && window.__kuro.chars;
    if (ch) {
      ch.kuro.x = 13.9; ch.kuro.y = 6.85; ch.kuro.path = []; ch.kuro.walking = false;
      ch.yuki.x = 14.65; ch.yuki.y = 7.15; ch.yuki.path = []; ch.yuki.walking = false;
    }
    if (window.__kuro) {
      const pt = window.KuroR.P(14.05, 6.45, 0);
      window.__kuro.setCam(pt[0], pt[1], window.__kuro.homeS * 1.05);
    }
  });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(ART, 'mobile_season_tet.png') });
  await ctx.close();
  const vdir = fs.readdirSync(ART).find((f) => f.endsWith('.webm') && f !== 'mobile_jukebox_demo.webm');
  if (vdir) fs.renameSync(path.join(ART, vdir), path.join(ART, 'mobile_season_demo.webm'));
  await browser.close();
}

await runDesktop();
await runMobile();

const diff = spawnSync('node', ['scripts/test-season-diff.mjs'], { stdio: 'inherit', cwd: ROOT });
if (diff.status !== 0) process.exit(diff.status || 1);
const uiOv = spawnSync('node', ['scripts/test-ui-overlap.mjs'], { stdio: 'inherit', cwd: ROOT });
if (uiOv.status !== 0) process.exit(uiOv.status || 1);
console.log('console_errors', consoleErr.length, consoleErr.slice(0, 8));
process.exit(consoleErr.length ? 1 : 0);