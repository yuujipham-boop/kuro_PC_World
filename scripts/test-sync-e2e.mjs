#!/usr/bin/env node
import { chromium } from 'playwright';

const base = 'http://127.0.0.1:8765/index.html';
const consoleErr = [];

async function dismiss(page) {
  for (let i = 0; i < 8; i++) {
    const b = page.locator('button:has-text("Bỏ qua"), button:has-text("Đóng"), button:has-text("Tiếp"), button:has-text("Bắt đầu")').first();
    if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
    await page.waitForTimeout(220);
  }
  await page.evaluate(() => {
    const host = document.getElementById('gmodal');
    if (host) { host.innerHTML = ''; host.hidden = true; }
    if (window.KuroGame && KuroGame.ui) { KuroGame.ui.modals = []; KuroGame.modalCount = 0; }
  });
}

async function prep(page) {
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.click('body');
  await dismiss(page);
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function roundTrip(context) {
  const a = await context.newPage();
  a.on('console', (m) => { if (m.type() === 'error') consoleErr.push('a:' + m.text()); });
  await prep(a);
  const seed = await a.evaluate(() => {
    const KG = window.KuroGame;
    KG.S.money = 87654321;
    KG.S.day = 42;
    KG.S.rep = 77.5;
    KG.S.shop = KG.S.shop || { tiers: {}, decor: {} };
    KG.S.shop.tiers.shelves = 3;
    KG.S.stats.repairs = 99;
    KG.S.training = { key: 'test', n: 5 };
    KG.S.regulars = { met: { a: 1 } };
    localStorage.setItem('kuro-music-order', JSON.stringify(['neon', 'rain']));
    localStorage.setItem('kuro-rain', '1');
    KG.save();
    return {
      money: KG.S.money,
      day: KG.S.day,
      rep: KG.S.rep,
      repairs: KG.S.stats.repairs,
      tiers: KG.S.shop.tiers.shelves,
      order: localStorage.getItem('kuro-music-order')
    };
  });
  const code = await a.evaluate(() => window.KuroGame.sync.exportCode());
  await a.close();

  const b = await context.newPage();
  b.on('console', (m) => { if (m.type() === 'error') consoleErr.push('b:' + m.text()); });
  await prep(b);
  await b.evaluate(() => {
    document.getElementById('modeReal').click();
    window.KuroGame.reset();
    window.KuroGame.S.money = 1;
    window.KuroGame.save();
    document.getElementById('modeGame').click();
  });
  await b.evaluate((c) => {
    const bundle = window.KuroGame.sync.codeToBundle(c);
    window.KuroGame.sync.applyBundle(bundle);
  }, code);
  const got = await b.evaluate(() => {
    const S = window.KuroGame.S;
    return {
      money: S.money,
      day: S.day,
      rep: S.rep,
      repairs: S.stats.repairs,
      tiers: S.shop.tiers.shelves,
      order: localStorage.getItem('kuro-music-order')
    };
  });
  await b.close();
  assert(got.money === seed.money && got.day === seed.day && Math.abs(got.rep - seed.rep) < 0.01, 'roundTrip state mismatch');
  assert(got.repairs === seed.repairs && got.tiers === seed.tiers, 'roundTrip extra fields');
  assert(got.order === seed.order, 'roundTrip music order');
  console.log('roundTrip OK');
}

async function multiQr(context) {
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error') consoleErr.push('multi:' + m.text()); });
  await prep(page);
  const parts = await page.evaluate(() => {
    const KG = window.KuroGame;
    const S = KG.S;
    const notes = {};
    for (let i = 0; i < 120; i++) notes['n' + i] = 'abcdefghij'.repeat(80);
    S.notes = notes;
    KG.save();
    const code = KG.sync.exportCode();
    const split = KG.sync.splitForQr(code);
    return { mode: split.mode, parts: split.parts.map((p) => p.token) };
  });
  assert(parts.parts.length >= 2, 'expected multi-part split, got ' + parts.parts.length);
  const rebuilt = await page.evaluate((tokens) => {
    const sync = window.KuroGame.sync;
    let state = null;
    tokens.forEach((t) => {
      const p = sync.parsePartToken(t);
      if (!state || state.cs !== p.cs) state = { cs: p.cs, total: p.total, parts: {} };
      state.parts[p.i] = p.chunk;
    });
    const keys = Object.keys(state.parts).map(Number).sort((a, b) => a - b);
    const body = keys.map((k) => state.parts[k]).join('');
    const full = 'KURO2.' + body + '.' + state.cs;
    const bundle = sync.codeToBundle(full);
    return bundle.ls['kuro-game-v1'].length;
  }, parts.parts);
  assert(rebuilt > 50000, 'multiQr bundle size');
  console.log('multiQr OK parts=' + parts.parts.length);
  await page.close();
}

async function errorPath(context) {
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error') consoleErr.push('err:' + m.text()); });
  await prep(page);
  const msg = await page.evaluate(() => {
    try {
      window.KuroGame.sync.codeToBundle('KURO2.badbody.xxxx');
      return '';
    } catch (e) {
      return e.message;
    }
  });
  assert(/checksum|không khớp|hỏng/i.test(msg), 'expected vn error, got: ' + msg);
  console.log('errorPath OK', msg);
  await page.close();
}

const browser = await chromium.launch();
const ctx = await browser.newContext();
await roundTrip(ctx);
await multiQr(ctx);
await errorPath(ctx);
await browser.close();
console.log('console_errors', consoleErr);
if (consoleErr.length) process.exit(1);