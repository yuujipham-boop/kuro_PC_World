#!/usr/bin/env node
/** Pixel diff shop interior vs default; fail if any season < 8% changed pixels. */
import { chromium } from 'playwright';

const base = 'http://127.0.0.1:8765/index.html';
const MIN_PCT = 8;
const THRESH = 18;

async function dismissModals(page) {
  await page.evaluate(() => { document.querySelectorAll('.gmodal').forEach((m) => m.remove()); });
}

async function grabShopPixels(page, season) {
  const url = base + (season === 'default' ? '' : '?season=' + season);
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.click('body');
  await dismissModals(page);
  await page.evaluate((s) => {
    const KG = window.KuroGame;
    if (KG.seasons) {
      if (s === 'default') KG.seasons.setManual(null);
      else KG.seasons.setManual(s);
    }
    if (window.__kuro) window.__kuro.resetView();
    const ch = window.__kuro && window.__kuro.chars;
    if (ch) {
      ch.kuro.x = 13.65; ch.kuro.y = 6.55; ch.kuro.path = []; ch.kuro.walking = false;
      ch.yuki.x = 14.45; ch.yuki.y = 6.85; ch.yuki.path = []; ch.yuki.walking = false;
    }
  }, season);
  await page.waitForTimeout(1100);
  return page.evaluate(() => {
    const c = document.getElementById('world');
    const ctx = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    const data = ctx.getImageData(0, 0, w, h);
    const G = window.KuroWorld.G;
    const WH = G.WH;
    const P = window.KuroR.P;
    const pts = [
      P(0, G.ROWS, WH), P(0, 0, WH), P(G.COLS, 0, WH),
      P(G.COLS, 0, -G.SLAB), P(G.COLS, G.ROWS, -G.SLAB), P(0, G.ROWS, -G.SLAB)
    ];
    const sx = w / G.W;
    const sy = h / G.H;
    const poly = pts.map((p) => [p[0] * sx, p[1] * sy]);
    function inside(x, y) {
      let inPoly = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1];
        const xj = poly[j][0], yj = poly[j][1];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inPoly = !inPoly;
      }
      return inPoly;
    }
    const out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (inside(x + 0.5, y + 0.5)) out[y * w + x] = 1;
      }
    }
    return { w, h, rgba: Array.from(data.data), mask: Array.from(out) };
  });
}

function diffPct(a, b) {
  let shop = 0;
  let changed = 0;
  const n = a.mask.length;
  for (let i = 0; i < n; i++) {
    if (!a.mask[i]) continue;
    shop++;
    const o = i * 4;
    const dr = Math.abs(a.rgba[o] - b.rgba[o]);
    const dg = Math.abs(a.rgba[o + 1] - b.rgba[o + 1]);
    const db = Math.abs(a.rgba[o + 2] - b.rgba[o + 2]);
    const da = Math.abs(a.rgba[o + 3] - b.rgba[o + 3]);
    if (dr + dg + db + da > THRESH) changed++;
  }
  return shop ? (changed / shop) * 100 : 0;
}

const browser = await chromium.launch();
const page = await browser.newPage();
const defaultPx = await grabShopPixels(page, 'default');
const seasons = ['noel', 'tet', 'trungthu', 'halloween', 'valentine'];
let failed = false;
for (const s of seasons) {
  const px = await grabShopPixels(page, s);
  const pct = diffPct(defaultPx, px);
  const ok = pct >= MIN_PCT;
  console.log('season_diff', s, pct.toFixed(2) + '%', ok ? 'OK' : 'FAIL');
  if (!ok) failed = true;
}
await browser.close();
if (failed) process.exit(1);