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
    const spots = window.KuroWorld.SPOTS.cafe;
    const k = spots.sitBy.kuro, y = spots.sitBy.yuki;
    const until = performance.now() + 20000;
    ch.kuro.x = k[0]; ch.kuro.y = k[1]; ch.kuro.path = []; ch.kuro.walking = false; ch.kuro.holdUntil = until;
    ch.yuki.x = y[0]; ch.yuki.y = y[1]; ch.yuki.path = []; ch.yuki.walking = false; ch.yuki.holdUntil = until;
  });
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__kuro.placeBubbles && window.__kuro.placeBubbles());
  await page.waitForTimeout(200);
}

async function runAtZoom(page, pct) {
  await page.evaluate((pct) => {
    window.__kuro.resetView();
    const h = window.__kuro.homeS;
    const spots = window.KuroWorld.SPOTS.cafe.sitBy;
    const pt = window.KuroR.P((spots.kuro[0] + spots.yuki[0]) / 2, (spots.kuro[1] + spots.yuki[1]) / 2, 20);
    window.__kuro.zoomAt(h * (pct / 100), 0, 0);
    window.__kuro.setCam(pt[0], pt[1], h * (pct / 100));
  }, pct);
  await page.waitForTimeout(500);
  await prepSpeech(page);
  return page.evaluate(() => window.__kuro.assertNoUiOverlaps(2));
}

/** Working stands, walk endpoints, serving, and rest. Full sprite quads must not intersect. */
async function idleSprites(page) {
  return page.evaluate(async () => {
    const W = window.KuroWorld;
    const P = window.KuroR.P;
    const sw = 360 * 0.205, sh = 478 * 0.205;
    const pairs = [
      { name: 'cafe-rest', states: ['idle'], kuro: W.SPOTS.cafe.sitBy.kuro, yuki: W.SPOTS.cafe.sitBy.yuki },
      { name: 'cafe-sit', states: ['idle'], kuro: W.SPOTS.cafe.sit[0], yuki: W.SPOTS.cafe.sit[1] }
    ];
    const stateOf = { office: ['working', 'walk-end'], sales: ['working', 'serving', 'walk-end'], repair: ['working', 'walk-end'], studio: ['working', 'walk-end'], cafe: ['working', 'walk-end'], rest: ['idle'] };
    Object.keys(W.SPOTS).forEach((zone) => {
      const st = W.SPOTS[zone].stand;
      if (st && st.length >= 2) pairs.push({ name: zone, states: stateOf[zone] || ['working', 'walk-end'], kuro: st[0], yuki: st[1] });
    });
    const bad = [];
    const box = (pt) => {
      const p = P(pt[0], pt[1], 0);
      return { left: p[0] - sw / 2, right: p[0] + sw / 2, top: p[1] - sh, bottom: p[1] };
    };
    const hit = (p, q) => p && q && p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom;
    for (const pair of pairs) {
      const until = performance.now() + 20000;
      const ch = window.__kuro.chars;
      ch.kuro.x = pair.kuro[0]; ch.kuro.y = pair.kuro[1]; ch.kuro.path = []; ch.kuro.walking = false; ch.kuro.holdUntil = until;
      ch.yuki.x = pair.yuki[0]; ch.yuki.y = pair.yuki[1]; ch.yuki.path = []; ch.yuki.walking = false; ch.yuki.holdUntil = until;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      window.__kuro.placeBubbles();
      const sprites = hit(box(pair.kuro), box(pair.yuki));
      const rs = window.__kuro.collectUiBounds();
      const bubbles = rs.filter((r) => r.kind === 'bubble');
      const bubbleHit = bubbles.length >= 2 && bubbles[0].left < bubbles[1].right && bubbles[1].left < bubbles[0].right && bubbles[0].top < bubbles[1].bottom && bubbles[1].top < bubbles[0].bottom;
      if (sprites || ((pair.name.indexOf('cafe') === 0) && bubbleHit)) {
        bad.push({ name: pair.name, states: pair.states, sprites, bubbles: bubbleHit });
      }
    }
    return { ok: !bad.length, bad };
  });
}

async function signHero(page) {
  return page.evaluate(() => {
    const W = window.KuroWorld;
    const s = (W.SHOP_SIGNS || []).find((x) => x.id === 'sign-kuro-wall');
    const tiles = s.maxy - s.miny;
    const cam = window.__kuro.cam;
    const rect = window.__kuro.collectUiBounds().find((r) => r.id === 'sign-kuro-wall');
    const worldW = rect ? rect.width / cam.scale : 0;
    const ok = tiles >= 5.5 && (s.font || 0) >= 34 && worldW >= 5.5 * 32 * 0.9;
    const ids = (W.SHOP_SIGNS || []).map((x) => x.id);
    const need = ['sign-kuro-wall', 'sign-staff-door', 'sign-laptop', 'sign-pc-rgb', 'sign-counter'];
    const missing = need.filter((id) => !ids.includes(id));
    return { ok: ok && !missing.length, tiles, font: s.font || 0, worldW: Math.round(worldW), missing };
  });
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
const results = [];
let consoleErr = [];
let readable = { ok: true };
let hero = { ok: true };
let idle = { ok: true, bad: [] };

for (const viewport of [{ name: 'desktop', width: 1280, height: 800 }, { name: 'iphone', width: 390, height: 844 }]) {
  const page = await browser.newPage({ viewport });
  page.on('console', (m) => { if (m.type() === 'error') consoleErr.push(viewport.name + ': ' + m.text()); });
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.click('body');
  await dismiss(page);
  for (const pct of (viewport.name === 'iphone' ? [100, 185, 250] : [100, 250])) {
    const r = await runAtZoom(page, pct);
    results.push({ viewport: viewport.name, pct, ...r });
    if (!r.ok) console.error('overlap_fail', viewport.name, pct, r.hits);
    const idleAt = await idleSprites(page);
    if (!idleAt.ok) {
      idle = { ok: false, bad: idle.bad.concat(idleAt.bad.map((b) => Object.assign({ viewport: viewport.name, pct }, b))) };
      console.error('idle_sprite_fail', viewport.name, pct, idleAt.bad);
    }
  }
  if (viewport.name === 'desktop') {
    readable = await signsReadableFullView(page);
    if (!readable.ok) console.error('sign_readable_fail', readable.bad);
    hero = await signHero(page);
    if (!hero.ok) console.error('sign_hero_fail', hero);
  }
  await page.close();
}

await browser.close();

const failed = results.filter((r) => !r.ok).length + (readable.ok ? 0 : 1) + (hero.ok ? 0 : 1) + (idle.ok ? 0 : 1);
console.log(JSON.stringify({ results, readable, hero, idle, console_errors: consoleErr }, null, 2));
process.exit(failed || consoleErr.length ? 1 : 0);