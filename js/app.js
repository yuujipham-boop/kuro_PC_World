(function () {
  'use strict';

  const CFG = window.KURO_CONFIG;
  const R = window.KuroR, W = window.KuroWorld, SP = window.KuroSprites;
  const G = R.G;
  const qs = new URLSearchParams(location.search);

  const clockOffset = qs.get('now') ? Date.parse(qs.get('now')) - Date.now() : 0;
  const nowMs = () => Date.now() + clockOffset;

  const STATES = ['working', 'idle', 'thinking', 'done'];
  const ZONES = ['repair', 'sales', 'studio', 'office', 'cafe'];
  const STATE_VN = { working: 'Đang làm việc', thinking: 'Đang suy nghĩ', done: 'Hoàn thành', idle: 'Nghỉ ngơi' };
  const STATE_SHORT = { working: 'Đang làm', thinking: 'Đang nghĩ', done: 'Xong rồi', idle: 'Nghỉ trà' };
  const ZONE_VN = { repair: 'Bàn sửa chữa', sales: 'Quầy bán hàng', studio: 'Studio MV', office: 'Văn phòng', cafe: 'Góc trà' };

  const $ = (id) => document.getElementById(id);
  const h = (tag, cls, text, parent) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  };
  function setIcon(img, key) {
    const urls = SP.iconUrls(key).concat([CFG.characters[key].image]);
    let i = 0;
    img.onerror = () => { i++; if (i < urls.length) img.src = urls[i]; else img.onerror = null; };
    img.decoding = 'async';
    img.src = urls[0];
  }

  /* ---------- time helpers (Asia/Saigon = UTC+7, no DST) ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  function saigon(ms) {
    const d = new Date(ms + 7 * 3600e3);
    return { d: d.getUTCDate(), mo: d.getUTCMonth() + 1, y: d.getUTCFullYear(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() };
  }
  const fmtHM = (ms) => { const t = saigon(ms); return pad(t.h) + ':' + pad(t.mi); };
  const fmtFull = (ms) => { const t = saigon(ms); return pad(t.h) + ':' + pad(t.mi) + ' · ' + pad(t.d) + '/' + pad(t.mo); };
  function ago(ms) {
    const diff = Math.max(0, nowMs() - ms);
    const m = Math.floor(diff / 60000);
    if (diff < 45000) return 'vừa xong';
    if (m < 1) return '1 phút trước';
    if (m < 60) return m + ' phút trước';
    const hr = Math.floor(m / 60);
    if (hr < 24) return hr + ' giờ' + (m % 60 ? ' ' + (m % 60) + ' phút' : '') + ' trước';
    return Math.floor(hr / 24) + ' ngày trước';
  }
  const dayPart = (hr) => (hr < 5 ? 'Đêm khuya' : hr < 11 ? 'Buổi sáng' : hr < 13 ? 'Buổi trưa' : hr < 18 ? 'Buổi chiều' : hr < 22 ? 'Buổi tối' : 'Đêm');

  /* ---------- world + camera ---------- */
  const t0 = performance.now();
  const dprNow = Math.min(2, window.devicePixelRatio || 1);
  const wr0 = $('stageWrap').getBoundingClientRect();
  const effScale = Math.max(wr0.width < 700 ? Math.max(wr0.width / G.W * 2.0, wr0.height / G.H) : Math.min(wr0.width / G.W, wr0.height / G.H), 0.3) * dprNow;
  const bake = Math.max(1.25, Math.min(2, Math.round(effScale * 1.5 * 4) / 4));
  W.build(bake);
  const buildMs = Math.round(performance.now() - t0);

  const canvas = $('world');
  const cx = canvas.getContext('2d', { alpha: false });
  const wrap = $('stageWrap');
  const bubblesEl = $('bubbles');
  let baseScale = 1, scale = 1, zoomOn = true, narrow = false, dpr = 1;
  let camX = G.W / 2, camY = G.H / 2, wrapW = 0, wrapH = 0, camTx = 0, camTy = 0;
  const ZOOM = 2.3;

  function clampCam() {
    const hw = wrapW / (2 * scale), hh = wrapH / (2 * scale);
    const lim = (v, hv, full) => (hv * 2 >= full ? full / 2 : Math.max(hv, Math.min(full - hv, v)));
    const x = lim(camX, hw, G.W), y = lim(camY, hh, G.H);
    camTx = wrapW / 2 - x * scale;
    camTy = wrapH / 2 - y * scale;
  }

  function fit() {
    const r = wrap.getBoundingClientRect();
    wrapW = r.width; wrapH = r.height;
    narrow = r.width < 700;
    wrap.classList.toggle('narrow', narrow);
    const base = Math.min(r.width / G.W, r.height / G.H);
    const zoomed = narrow && zoomOn;
    baseScale = base;
    scale = zoomed ? Math.max(base * 1.6, scale || 0, r.height / G.H * 0.98) : base;
    if (!zoomed) { camX = G.W / 2; camY = G.H / 2; }
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.max(1, Math.round(r.width * dpr)), ph = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    clampCam();
  }
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(wrap);
  window.addEventListener('resize', fit);
  const zoomBtn = $('zoomBtn');
  zoomBtn.addEventListener('click', () => {
    zoomOn = !zoomOn;
    zoomBtn.textContent = zoomOn ? 'Toàn cảnh' : 'Phóng to';
    zoomBtn.setAttribute('aria-pressed', String(zoomOn));
    fit();
  });

  function followCamera(dt) {
    if (!(narrow && zoomOn)) return;
    const ps = order.map((k) => chars[k]).filter((c) => c.px);
    if (!ps.length) return;
    const xs = ps.map((c) => c.px[0]), ys = ps.map((c) => c.px[1]);
    const x0 = Math.min(...xs) - 80, x1 = Math.max(...xs) + 80, y0 = Math.min(...ys) - 175, y1 = Math.max(...ys) + 40;
    const fitS = Math.min(wrapW / (x1 - x0), wrapH / (y1 - y0));
    const minS = Math.max(baseScale * 1.15, wrapH / G.H * 0.98);
    const target = Math.max(minS, Math.min(baseScale * ZOOM, fitS));
    const f = 1 - Math.pow(0.002, dt);
    scale += (target - scale) * f;
    camX += ((x0 + x1) / 2 - camX) * f;
    camY += ((y0 + y1) / 2 - camY) * f;
    clampCam();
  }

  /* ---------- pathfinding ---------- */
  function findPath(from, to) {
    const bl = W.blocked;
    const free = (x, y) => x >= 0 && y >= 0 && x < G.COLS && y < G.ROWS && (!bl[y][x] || (x === to[0] && y === to[1]));
    const link = (ax, ay, bx, by) => !((W.cellType(ax, ay) === 'P' && W.cellType(bx, by) === 'F') || (W.cellType(ax, ay) === 'F' && W.cellType(bx, by) === 'P'));
    const key = (x, y) => y * G.COLS + x;
    const open = [{ x: from[0], y: from[1], g: 0, f: 0 }];
    const best = new Map([[key(from[0], from[1]), 0]]);
    const prev = new Map();
    const hfn = (x, y) => { const dx = Math.abs(x - to[0]), dy = Math.abs(y - to[1]); return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy); };
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
      const cur = open.splice(bi, 1)[0];
      if (cur.x === to[0] && cur.y === to[1]) {
        const path = [[cur.x, cur.y]];
        let k = key(cur.x, cur.y);
        while (prev.has(k)) { const p = prev.get(k); path.unshift(p); k = key(p[0], p[1]); }
        return path;
      }
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cur.x + dx, ny = cur.y + dy;
          if (!free(nx, ny) || !link(cur.x, cur.y, nx, ny)) continue;
          if (dx && dy && (!free(cur.x + dx, cur.y) || !free(cur.x, cur.y + dy) || !link(cur.x, cur.y, cur.x + dx, cur.y) || !link(cur.x, cur.y, cur.x, cur.y + dy) || !link(cur.x + dx, cur.y, nx, ny) || !link(cur.x, cur.y + dy, nx, ny))) continue;
          const g = cur.g + (dx && dy ? Math.SQRT2 : 1);
          const nk = key(nx, ny);
          if (best.has(nk) && best.get(nk) <= g) continue;
          best.set(nk, g);
          prev.set(nk, [cur.x, cur.y]);
          open.push({ x: nx, y: ny, g, f: g + hfn(nx, ny) });
        }
      }
    }
    return [from, to];
  }

  /* ---------- characters ---------- */
  const chars = {};
  const order = Object.keys(CFG.characters);

  function makeChar(key) {
    const c = CFG.characters[key];
    const actor = new SP.Actor(key, c);
    const bubble = h('div', 'bubble');
    bubble.style.setProperty('--c', c.color);
    bubble.dataset.key = key;
    const bState = h('span', 'b-state', '', bubble);
    const bText = h('span', 'b-text', '', bubble);
    bubblesEl.appendChild(bubble);
    bubble.addEventListener('click', () => openModal(key));
    const i = order.indexOf(key);
    actor.x = W.SPAWN[0] + i * 0.5; actor.y = W.SPAWN[1] + i * 0.2;
    actor.z = 0;
    const ch = Object.assign(actor, { bubble, bState, bText, path: [], target: null, eff: null, bw: 0, bh: 0, sig: '' });
    chars[key] = ch;
    return ch;
  }
  order.forEach(makeChar);

  const cat = new SP.Cat();
  const WANDER = [[8.4, 12.9], [10.8, 12.4], [12.2, 12.9], [9.2, 9.0], [11.6, 9.6], [12.8, 10.4], [11.2, 5.4], [8.8, 6.0]];

  /* ---------- state model ---------- */
  let data = null;
  let lastFetchOk = 0;
  let seenLog = new Set();

  function effective(key, agent, rootUpdated) {
    const a = agent || {};
    const upd = Date.parse(a.updated_at || rootUpdated || '');
    const age = isFinite(upd) ? nowMs() - upd : 0;
    const stale = age > CFG.staleHours * 3600e3;
    const rawState = STATES.indexOf(a.state) >= 0 ? a.state : 'idle';
    const rawZone = ZONES.indexOf(a.zone) >= 0 ? a.zone : 'office';
    const resting = rawState === 'idle' || stale;
    return {
      name: a.name || CFG.characters[key].name,
      rawState, rawZone,
      state: resting ? 'idle' : rawState,
      zone: resting ? 'cafe' : rawZone,
      resting, stale,
      task: a.task || '',
      updated: isFinite(upd) ? upd : null
    };
  }

  function retarget(ch, eff, slots) {
    const mode = 'stand';
    const k = eff.zone + ':' + (eff.resting ? 'rest' : 'work');
    const slot = slots[k] = (slots[k] == null ? 0 : slots[k] + 1);
    const sp = W.SPOTS[eff.zone];
    const spot = (eff.resting && sp.sitBy && sp.sitBy[ch.key]) || sp.stand[Math.min(slot, sp.stand.length - 1)];
    const sig = k + ':' + spot.join(',');
    if (ch.sig === sig) return;
    ch.sig = sig;
    ch.sitting = false;
    ch.target = { x: spot[0], y: spot[1], mode };
    const from = [Math.floor(ch.x), Math.floor(ch.y)];
    const to = [Math.floor(spot[0]), Math.floor(spot[1])];
    const cells = findPath(from, to);
    ch.path = cells.slice(1).map((c) => [c[0] + 0.5, c[1] + 0.5]);
    if (!ch.path.length || ch.path[ch.path.length - 1][0] !== spot[0] || ch.path[ch.path.length - 1][1] !== spot[1]) ch.path.push([spot[0], spot[1]]);
    ch.walking = true;
  }

  const labelOcc = {};
  function applyAgents() {
    if (!data) return;
    const slots = {};
    ZONES.forEach((z) => { labelOcc[z] = false; });
    order.forEach((key) => {
      const ch = chars[key];
      const eff = effective(key, (data.agents || {})[key], data.updated_at);
      ch.eff = eff;
      ch.state = eff.state; ch.resting = eff.resting; ch.stale = eff.stale;
      retarget(ch, eff, slots);
      labelOcc[eff.zone] = true;
      ch.bubble.className = 'bubble ' + eff.state;
      ch.bState.textContent = eff.stale && eff.rawState !== 'idle' ? 'Ngủ gật' : STATE_SHORT[eff.state];
      let text = eff.task || '…';
      if (eff.stale) text = 'Zzz… lâu rồi chưa có việc mới';
      if (ch.bText.textContent !== text) ch.speak(3.4);
      ch.bText.textContent = text;
      ch.bw = 0;
    });
    renderHud();
    updateModal();
  }

  /* ---------- movement + rendering loop ---------- */
  const SPEED = 1.2;
  let lastT = performance.now();
  let lowFx = qs.get('low') === '1', frameEma = 0, slowFrames = 0;
  const TARGET_DT = 1000 / 58;
  const fps = { n: 0, t: performance.now(), v: 0 };
  const env = { t: 0, k: 0.3, tint: [255, 255, 255, 0], sec: 0, view: null, rain: false, low: lowFx };
  let tclock = 0;

  function stepChar(ch, dt) {
    let vx = 0, vy = 0, moved = 0;
    if (ch.path.length) {
      const p0 = R.P(ch.x, ch.y, 0);
      let step = SPEED * dt;
      while (step > 0 && ch.path.length) {
        const [tx, ty] = ch.path[0];
        const dx = tx - ch.x, dy = ty - ch.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= step) { ch.x = tx; ch.y = ty; ch.path.shift(); step -= dist; vx = dx; vy = dy; }
        else { ch.x += (dx / dist) * step; ch.y += (dy / dist) * step; step = 0; vx = dx; vy = dy; }
      }
      const p1 = R.P(ch.x, ch.y, 0);
      moved = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      if (!ch.path.length) {
        ch.walking = false;
        ch.walkT = 0;
      }
    }
    ch.z = W.zAt(ch.x, ch.y);
    ch.update(dt, vx, vy, moved);
  }

  function drawLabels(ctx) {
    const fs = Math.max(9, Math.min(15, 11 / scale));
    ctx.save();
    ctx.font = '800 ' + fs + 'px "Trebuchet MS", "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ZONES.forEach((z) => {
      const L = W.ZONE_LABELS[z]; if (!L) return;
      const p = R.P(L.at[0], L.at[1], W.zAt(L.at[0], L.at[1]));
      const label = ZONE_VN[z], tw = ctx.measureText(label).width + fs * 1.2, th = fs * 1.6;
      const on = labelOcc[z];
      ctx.globalAlpha = on ? 1 : 0.78;
      ctx.fillStyle = on ? 'rgba(255,77,166,.9)' : 'rgba(26,14,56,.72)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(p[0] - tw / 2, p[1] - th / 2, tw, th, th / 2); else ctx.rect(p[0] - tw / 2, p[1] - th / 2, tw, th);
      ctx.fill();
      ctx.strokeStyle = on ? '#ffd0ea' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 1 / scale * 1.2; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillText(label, p[0], p[1] + 0.5);
    });
    ctx.restore();
  }

  function frame(t) {
    requestAnimationFrame(frame);
    const sinceLast = t - lastT;
    if (lowFx && sinceLast < 1000 / 31) return;
    const dt = Math.min(0.1, sinceLast / 1000);
    lastT = t;
    tclock += dt;
    const w0 = performance.now();

    order.forEach((key) => stepChar(chars[key], dt));
    cat.update(dt, env, { findPath, wander: WANDER });
    followCamera(dt);

    env.t = tclock;
    env.low = lowFx;
    const s = saigon(nowMs());
    env.sec = s.h * 3600 + s.mi * 60 + s.s;
    updateEnv();
    const sx = scale * dpr;
    env.view = { x0: -camTx / scale - 20, y0: -camTy / scale - 20, x1: (wrapW - camTx) / scale + 20, y1: (wrapH - camTy) / scale + 20 };
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.fillStyle = '#120a2a'; cx.fillRect(0, 0, canvas.width, canvas.height);
    cx.setTransform(sx, 0, 0, sx, camTx * dpr, camTy * dpr);
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    W.render(cx, env, order.map((k) => chars[k]).concat([cat]), dt);
    drawLabels(cx);
    placeBubbles();

    const cost = performance.now() - w0;
    frameEma = frameEma ? frameEma * 0.92 + cost * 0.08 : cost;
    if (!lowFx) {
      if (frameEma > 20) slowFrames++; else slowFrames = Math.max(0, slowFrames - 1);
      if (slowFrames > 120) { lowFx = true; }
    }
    fps.n++;
    if (t - fps.t > 1000) { fps.v = fps.n * 1000 / (t - fps.t); fps.n = 0; fps.t = t; }
  }

  function placeBubbles() {
    const cw = wrapW, chh = wrapH;
    const items = [];
    order.forEach((key) => {
      const ch = chars[key];
      if (!ch.px) return;
      const b = ch.bubble;
      const charH = CFG.v2.headTop * CFG.v2.scale * scale;
      const bw = Math.round(Math.max(76, Math.min(150, charH * 1.45, cw - 12)) * 2) / 2;
      const fs = Math.round(Math.max(9.5, Math.min(12.5, charH * 0.115)) * 4) / 4;
      if (ch.bwSet !== bw || ch.bfSet !== fs) {
        ch.bwSet = bw; ch.bfSet = fs;
        b.style.setProperty('--bw', bw + 'px');
        b.style.setProperty('--bf', fs + 'px');
        ch.bw = 0;
      }
      if (!ch.bw) { ch.bw = b.offsetWidth; ch.bh = b.offsetHeight; }
      const ax = ch.px[0] * scale + camTx;
      const ay = ch.headTop() * scale + camTy - 4;
      items.push({ ch, ax, left: ax, bottom: ay - 6 });
    });
    const half = (o) => o.ch.bw / 2;
    items.forEach((o) => { o.left = Math.max(half(o) + 4, Math.min(cw - half(o) - 4, o.ax)); });
    items.sort((a, b) => a.left - b.left);
    for (let i = 1; i < items.length; i++) {
      const A = items[i - 1], B = items[i];
      const ox = (half(A) + half(B) + 4) - (B.left - A.left);
      const oy = Math.abs(A.bottom - B.bottom) < Math.max(A.ch.bh, B.ch.bh) + 4;
      if (ox > 0 && oy) {
        const sh = ox / 2;
        A.left = Math.max(half(A) + 4, A.left - sh);
        B.left = Math.min(cw - half(B) - 4, B.left + sh);
        if ((half(A) + half(B) + 4) - (B.left - A.left) > 0) {
          const hi = A.bottom <= B.bottom ? A : B, lo = hi === A ? B : A;
          hi.bottom = lo.bottom - lo.ch.bh - 10;
        }
      }
    }
    items.forEach((o) => {
      const bottom = Math.max(o.ch.bh + 4, Math.min(chh - 4, o.bottom));
      o.ch.bubble.style.transform = 'translate(' + (o.left - o.ch.bw / 2).toFixed(1) + 'px,' + (bottom - o.ch.bh).toFixed(1) + 'px)';
      o.ch.bubble.style.setProperty('--tail', Math.max(-o.ch.bw / 2 + 12, Math.min(o.ch.bw / 2 - 12, o.ax - o.left)).toFixed(1) + 'px');
    });
  }

  /* ---------- click / hover on the canvas ---------- */
  function worldAt(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left - camTx) / scale, (e.clientY - r.top - camTy) / scale];
  }
  function pick(e) {
    const [wx, wy] = worldAt(e);
    const list = order.map((k) => chars[k]).sort((a, b) => b.px[1] - a.px[1]);
    for (const ch of list) if (ch.hit(wx, wy)) return ch;
    return null;
  }
  canvas.addEventListener('click', (e) => { const ch = pick(e); if (ch) openModal(ch.key); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') canvas.style.cursor = pick(e) ? 'pointer' : 'default'; });

  /* ---------- HUD, feed ---------- */
  const hudCards = {};
  function buildHud() {
    const hud = $('hud');
    order.forEach((key) => {
      const c = CFG.characters[key];
      const card = h('div', 'agent', null, hud);
      card.style.setProperty('--c', c.color);
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      const av = h('div', 'avatar', null, card);
      const img = h('img', null, null, av);
      setIcon(img, key); img.alt = c.name;
      const main = h('div', 'a-main', null, card);
      const nm = h('div', 'a-name', null, main);
      const nameEl = h('span', null, c.name, nm);
      const pill = h('span', 'pill', '', nm);
      const task = h('div', 'a-task', '', main);
      const meta = h('div', 'a-meta', '', main);
      card.addEventListener('click', () => openModal(key));
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(key); } });
      hudCards[key] = { card, nameEl, pill, task, meta };
    });
  }
  buildHud();

  function renderHud() {
    order.forEach((key) => {
      const ch = chars[key], e = ch.eff, hc = hudCards[key];
      if (!e) return;
      hc.nameEl.textContent = e.name;
      hc.pill.className = 'pill ' + e.state;
      hc.pill.textContent = e.stale && e.rawState !== 'idle' ? 'Ngủ gật' : STATE_VN[e.state];
      hc.task.textContent = e.stale ? 'Đang nghỉ (quá ' + CFG.staleHours + ' giờ chưa cập nhật)' : e.task || '—';
      hc.meta.textContent = '';
      const zl = h('div', null, null, hc.meta);
      zl.append('Khu vực: ');
      h('b', null, ZONE_VN[e.zone], zl);
      const tl = h('div', null, null, hc.meta);
      tl.append('Cập nhật: ');
      h('b', null, e.updated ? ago(e.updated) : 'chưa rõ', tl);
      if (e.updated) tl.append(' (' + fmtFull(e.updated) + ')');
    });
  }

  function renderFeed(first) {
    const list = $('feed');
    const log = ((data && data.log) || []).filter((l) => l && l.text).map((l) => Object.assign({}, l, { ms: Date.parse(l.at) }));
    log.sort((a, b) => (b.ms || 0) - (a.ms || 0));
    const shown = log.slice(0, CFG.logLimit);
    const sig = shown.map((l) => l.at + l.agent + l.text).join('\n');
    if (list.dataset.sig === sig) return;
    list.dataset.sig = sig;
    list.textContent = '';
    $('feedCount').textContent = shown.length ? '(' + shown.length + ')' : '';
    if (!shown.length) { h('li', 'empty', 'Chưa có hoạt động nào.', list); return; }
    shown.forEach((l) => {
      const ag = CFG.characters[l.agent];
      const li = h('li', null, null, list);
      li.style.setProperty('--c', ag ? ag.color : '#aaa');
      const id = l.at + '|' + l.agent + '|' + l.text;
      if (!first && !seenLog.has(id)) li.classList.add('new');
      seenLog.add(id);
      const top = h('span', 'f-who', ag ? ag.name : (l.agent || 'Hệ thống'), li);
      h('span', 'f-time', isFinite(l.ms) ? fmtFull(l.ms) : '', li);
      h('span', 'f-text', l.text, li);
    });
  }

  /* ---------- modal ---------- */
  let modalKey = null;
  const modal = $('modal');
  function openModal(key) {
    modalKey = key;
    modal.hidden = false;
    updateModal();
    $('mClose').focus();
  }
  function closeModal() { modal.hidden = true; modalKey = null; }
  function updateModal() {
    if (!modalKey) return;
    const c = CFG.characters[modalKey], ch = chars[modalKey], e = ch.eff;
    modal.querySelector('.modal-card').style.setProperty('--c', c.color);
    $('mTitle').textContent = c.name + (c.ja ? '  ·  ' + c.ja : '');
    $('mRole').textContent = c.role;
    $('mAbout').textContent = c.about;
    const av = $('mAvatar');
    if (!av.firstChild || av.dataset.key !== modalKey) {
      av.textContent = ''; av.dataset.key = modalKey;
      av.style.setProperty('--c', c.color);
      const img = h('img', null, null, av); setIcon(img, modalKey); img.alt = c.name;
    }
    const dl = $('mList');
    dl.textContent = '';
    const row = (k, v) => { h('dt', null, k, dl); h('dd', null, v, dl); };
    if (e) {
      row('Trạng thái', e.stale && e.rawState !== 'idle' ? 'Ngủ gật (quá ' + CFG.staleHours + ' giờ không cập nhật)' : STATE_VN[e.state]);
      row('Công việc', e.task || '—');
      row('Khu vực', ZONE_VN[e.zone]);
      row('Cập nhật', e.updated ? ago(e.updated) + ' (' + fmtFull(e.updated) + ' giờ Sài Gòn)' : 'chưa rõ');
    }
    const lg = $('mLog');
    lg.textContent = '';
    const mine = ((data && data.log) || []).filter((l) => l.agent === modalKey).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 4);
    if (!mine.length) h('li', null, 'Chưa có hoạt động nào.', lg);
    mine.forEach((l) => { const li = h('li', null, null, lg); h('span', null, fmtFull(Date.parse(l.at)), li); li.append(l.text); });
  }
  $('mClose').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  /* ---------- polling ---------- */
  const statusUrl = qs.get('status') || CFG.statusUrl;
  let polling = false;
  async function poll() {
    if (polling) return;
    polling = true;
    try {
      const sep = statusUrl.indexOf('?') >= 0 ? '&' : '?';
      const r = await fetch(statusUrl + sep + 't=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const json = await r.json();
      const first = !data;
      data = json;
      lastFetchOk = Date.now();
      setConn(true);
      applyAgents();
      renderFeed(first);
    } catch (err) {
      setConn(false, err);
    } finally {
      polling = false;
    }
  }
  function setConn(ok) {
    const c = $('conn');
    c.classList.toggle('bad', !ok);
    if (ok) {
      const t = saigon(Date.now());
      c.textContent = 'Đồng bộ lúc ' + pad(t.h) + ':' + pad(t.mi) + ':' + pad(t.s);
      $('foot').textContent = 'Tự làm mới mỗi ' + Math.round(CFG.pollMs / 1000) + ' giây · Giờ hiển thị: Asia/Saigon (UTC+7)';
    } else {
      c.textContent = data ? 'Mất kết nối - đang hiển thị dữ liệu cũ' : 'Không tải được status.json';
      if (!data) $('foot').textContent = 'Không tải được status.json - sẽ thử lại sau ít giây.';
    }
  }
  poll();
  setInterval(poll, CFG.pollMs);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });

  /* ---------- day / night + clock ---------- */
  const TINT = [
    [0, 44, 52, 128, 0.62],
    [5, 52, 58, 134, 0.56],
    [6.2, 255, 160, 120, 0.3],
    [7.8, 255, 226, 190, 0.1],
    [9, 255, 255, 255, 0],
    [16.3, 255, 255, 255, 0],
    [17.5, 255, 222, 170, 0.14],
    [18.5, 255, 140, 110, 0.3],
    [19.5, 96, 80, 160, 0.48],
    [21, 44, 52, 128, 0.6],
    [24, 44, 52, 128, 0.62]
  ];
  function tintAt(hr) {
    for (let i = 1; i < TINT.length; i++) {
      if (hr <= TINT[i][0]) {
        const a = TINT[i - 1], b = TINT[i];
        const f = (hr - a[0]) / (b[0] - a[0]);
        return a.slice(1).map((v, k) => v + (b[k + 1] - v) * f);
      }
    }
    return TINT[TINT.length - 1].slice(1);
  }
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const SKY_DAY = [[64, 46, 140], [236, 140, 200]];
  const SKY_NIGHT = [[10, 7, 34], [48, 24, 86]];
  const hourOverride = qs.has('hour') ? parseFloat(qs.get('hour')) : null;
  let rainOn = false;
  let lastSky = 0;

  function updateEnv() {
    env.rain = rainOn;
    const t = saigon(nowMs());
    const hr = hourOverride != null && isFinite(hourOverride) ? hourOverride : t.h + t.mi / 60 + t.s / 3600;
    const c = tintAt(hr);
    const a = Math.min(0.75, c[3] + (rainOn ? 0.1 : 0));
    const col = rainOn ? mix(c.slice(0, 3), [90, 100, 150], 0.3) : c.slice(0, 3).map(Math.round);
    env.tint = [col[0], col[1], col[2], a];
    const night = Math.min(1, c[3] / 0.5 + (rainOn ? 0.15 : 0));
    env.k = Math.max(0.12, Math.min(1, night * 1.05));
    env.hr = hr;
    if (performance.now() - lastSky > 1000) { lastSky = performance.now(); updateSky(night); }
  }
  function updateSky(night) {
    const dark = Math.min(1, night);
    document.querySelector('meta[name="theme-color"]').setAttribute('content', 'rgb(' + mix(SKY_DAY[0], SKY_NIGHT[0], dark).join(',') + ')');
    const r = document.documentElement.style;
    r.setProperty('--sky1', 'rgb(' + mix(SKY_DAY[0], SKY_NIGHT[0], dark).join(',') + ')');
    r.setProperty('--sky2', 'rgb(' + mix(SKY_DAY[1], SKY_NIGHT[1], dark).join(',') + ')');
  }

  function updateClock() {
    const t = saigon(nowMs());
    const ck = $('clock');
    ck.textContent = '';
    h('b', null, pad(t.h) + ':' + pad(t.mi), ck);
    ck.append(' ');
    h('span', 'd', dayPart(t.h), ck);
    ck.append(document.createElement('br'));
    ck.append('Sài Gòn · ' + pad(t.d) + '/' + pad(t.mo));
  }
  setInterval(() => { updateClock(); applyAgents(); }, 20000);
  setInterval(updateClock, 1000);
  updateClock();

  /* ---------- rain toggle (street + windows) ---------- */
  function setRain(on, persist) {
    rainOn = on;
    document.body.classList.toggle('rain', on);
    const btn = $('rainBtn');
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = 'Mưa: ' + (on ? 'bật' : 'tắt');
    if (persist) { try { localStorage.setItem('kuro-rain', on ? '1' : '0'); } catch (e) { /* ignore */ } }
  }
  $('rainBtn').addEventListener('click', () => setRain(!rainOn, true));
  let rainPref = null;
  try { rainPref = localStorage.getItem('kuro-rain'); } catch (e) { /* ignore */ }
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rainQs = qs.get('rain');
  const startRain = rainQs != null ? rainQs === '1' : rainPref != null ? rainPref === '1' : !reduce;
  setRain(startRain, false);

  requestAnimationFrame(frame);
  window.__kuro = { bake, chars, cat, env, W, buildMs, get data() { return data; }, get fps() { return fps.v; }, get lowFx() { return lowFx; }, get cost() { return frameEma; }, poll, setZoom(v) { zoomOn = v; fit(); }, get cam() { return { scale, camX, camY, camTx, camTy }; }, setCam(x, y, s) { camX = x; camY = y; if (s) scale = s; clampCam(); } };
})();
