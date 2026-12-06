#!/usr/bin/env node
import { chromium } from 'playwright';
import { applyUpdate, ZONES } from './set-status.mjs';

const base = 'http://127.0.0.1:8765/index.html';
const fails = [];
const check = (name, ok, extra) => {
  if (!ok) fails.push(Object.assign({ name }, extra || {}));
  console.log(name, ok ? 'ok' : 'FAIL', extra ? JSON.stringify(extra) : '');
};

if (!ZONES.includes('rest') || !ZONES.includes('cafe')) check('zones-export', false, { ZONES });
else check('zones-export', true);
const stamped = applyUpdate({ agents: {} }, { agent: 'yuki', state: 'idle', zone: 'rest', task: '' }, new Date('2026-12-06T10:00:00Z'));
check('set-status-rest', stamped.agents.yuki.zone === 'rest' && /\+07:00$/.test(stamped.agents.yuki.updated_at), stamped.agents.yuki);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(base + '?hour=11', { waitUntil: 'networkidle' });
await page.waitForTimeout(400);

const logic = await page.evaluate(() => {
  const k = window.__kuro;
  if (window.KuroGame && window.KuroGame.flow) window.KuroGame.flow.setMode('real', false);
  const iso = (ms) => new Date(ms).toISOString();
  const now = Date.now();
  const out = {};
  k.forceHour(11);
  k.debugStatus({
    agents: {
      kuro: { state: 'working', zone: 'office', updated_at: iso(now - 60e3), task: 'a' },
      yuki: { state: 'thinking', zone: 'studio', updated_at: iso(now - 4 * 3600e3), task: 'b' }
    }
  });
  out.freshWork = { state: k.chars.kuro.eff.state, zone: k.chars.kuro.eff.zone, sleeping: k.chars.kuro.eff.sleeping };
  out.staleThinkDay = { state: k.chars.yuki.eff.state, zone: k.chars.yuki.eff.zone, sleeping: k.chars.yuki.eff.sleeping };
  k.debugStatus({
    agents: {
      kuro: { state: 'working', zone: 'sales', task: 'no stamp' },
      yuki: { state: 'working', zone: 'repair', updatedAt: iso(now - 4 * 3600e3), task: 'camel' }
    }
  });
  out.missing = { state: k.chars.kuro.eff.state, zone: k.chars.kuro.eff.zone, sleeping: !!k.chars.kuro.eff.sleeping };
  out.camel = { state: k.chars.yuki.eff.state, zone: k.chars.yuki.eff.zone };
  k.forceHour(23);
  k.debugStatus({
    agents: {
      kuro: { state: 'idle', zone: 'cafe', updated_at: iso(now), task: '' },
      yuki: { state: 'done', zone: 'studio', updated_at: iso(now), task: '' }
    }
  });
  out.nightIdle = { state: k.chars.kuro.eff.state, zone: k.chars.kuro.eff.zone, sleeping: k.chars.kuro.eff.sleeping, path: k.chars.kuro.path.slice(-2), target: k.chars.kuro.target };
  out.nightDone = { zone: k.chars.yuki.eff.zone, sleeping: k.chars.yuki.eff.sleeping, target: k.chars.yuki.target };
  k.debugStatus({
    agents: {
      kuro: { state: 'working', zone: 'office', updated_at: iso(now), task: 'ship' },
      yuki: { state: 'working', zone: 'repair', updated_at: iso(now - 4 * 3600e3), task: 'old' }
    }
  });
  out.nightWork = { zone: k.chars.kuro.eff.zone, sleeping: !!k.chars.kuro.eff.sleeping, state: k.chars.kuro.eff.state };
  out.nightStaleWork = { zone: k.chars.yuki.eff.zone, sleeping: !!k.chars.yuki.eff.sleeping, state: k.chars.yuki.eff.state };
  k.forceHour(7);
  k.debugStatus({
    agents: {
      kuro: { state: 'idle', zone: 'cafe', updated_at: iso(now), task: '' },
      yuki: { state: 'idle', zone: 'cafe', updated_at: iso(now), task: '' }
    }
  });
  out.morning = { zone: k.chars.kuro.eff.zone, sleeping: !!k.chars.kuro.eff.sleeping, yuki: k.chars.yuki.eff.zone };
  const edge = k.effective('kuro', { state: 'working', zone: 'office', updated_at: iso(now - 3 * 3600e3 + 5000) });
  const over = k.effective('kuro', { state: 'thinking', zone: 'sales', updated_at: iso(now - 3 * 3600e3 - 5000) });
  out.edge = { state: edge.state, over: over.state };
  const W = window.KuroWorld;
  const P = window.KuroR.P;
  const sw = 360 * 0.205, sh = 478 * 0.205;
  const box = (pt) => {
    const p = P(pt[0], pt[1], 0);
    return { left: p[0] - sw / 2, right: p[0] + sw / 2, top: p[1] - sh, bottom: p[1] };
  };
  const a = box(W.SPOTS.rest.sitBy.kuro), b = box(W.SPOTS.rest.sitBy.yuki);
  const hit = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  out.beds = { hit, a, b };
  k.forceHour(23);
  k.debugStatus({
    agents: {
      kuro: { state: 'idle', zone: 'cafe', updated_at: iso(now), task: '' },
      yuki: { state: 'idle', zone: 'cafe', updated_at: iso(now), task: '' }
    }
  });
  const beds = W.SPOTS.rest.sitBy;
  ['kuro', 'yuki'].forEach((id) => {
    const ch = k.chars[id];
    ch.x = beds[id][0]; ch.y = beds[id][1]; ch.path = []; ch.walking = false;
  });
  k.chars.kuro.lying = true; k.chars.yuki.lying = true;
  return out;
});

check('fresh-working-stays', logic.freshWork.state === 'working' && logic.freshWork.zone === 'office' && !logic.freshWork.sleeping, logic.freshWork);
check('stale-thinking-day-idle', logic.staleThinkDay.state === 'idle' && logic.staleThinkDay.zone === 'cafe' && !logic.staleThinkDay.sleeping, logic.staleThinkDay);
check('missing-stamp-fresh', logic.missing.state === 'working' && logic.missing.zone === 'sales' && !logic.missing.sleeping, logic.missing);
check('updatedAt-counts', logic.camel.state === 'idle' && logic.camel.zone === 'cafe', logic.camel);
check('night-idle-rest', logic.nightIdle.zone === 'rest' && logic.nightIdle.sleeping && logic.nightIdle.target && logic.nightIdle.target.x < 0, logic.nightIdle);
check('night-done-rest', logic.nightDone.zone === 'rest' && logic.nightDone.sleeping, logic.nightDone);
check('night-working-stays', logic.nightWork.state === 'working' && logic.nightWork.zone === 'office' && !logic.nightWork.sleeping, logic.nightWork);
check('night-stale-sleeps', logic.nightStaleWork.state === 'idle' && logic.nightStaleWork.zone === 'rest' && logic.nightStaleWork.sleeping, logic.nightStaleWork);
check('morning-cafe', logic.morning.zone === 'cafe' && !logic.morning.sleeping && logic.morning.yuki === 'cafe', logic.morning);
check('three-hour-edge', logic.edge.state === 'working' && logic.edge.over === 'idle', logic.edge);
check('beds-apart', !logic.beds.hit, logic.beds);
check('distinct-beds', logic.nightIdle.target && logic.nightDone.target && (logic.nightIdle.target.x !== logic.nightDone.target.x || logic.nightIdle.target.y !== logic.nightDone.target.y), { k: logic.nightIdle.target, y: logic.nightDone.target });

await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const pose = await page.evaluate(() => {
  const k = window.__kuro.chars;
  return { kuro: k.kuro.frameName, yuki: k.yuki.frameName, lying: k.kuro.lying && k.yuki.lying, asleep: window.__kuro.env.asleep };
});
check('lying-sleepy', pose.kuro === 'sleepy' && pose.yuki === 'sleepy' && pose.lying && pose.asleep, pose);
check('page-errors', !errors.length, { errors });

await browser.close();
if (fails.length) {
  console.error(JSON.stringify(fails, null, 2));
  process.exit(1);
}
console.log('rest_ok');
