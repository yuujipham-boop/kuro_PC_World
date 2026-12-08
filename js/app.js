(function () {
  'use strict';

  const CFG = window.KURO_CONFIG;
  const R = window.KuroR, W = window.KuroWorld, SP = window.KuroSprites, KG = window.KuroGame;
  const G = R.G;
  const qs = new URLSearchParams(location.search);

  const clockOffset = qs.get('now') ? Date.parse(qs.get('now')) - Date.now() : 0;
  const nowMs = () => (window.KuroGame && window.KuroGame.debugTime ? window.KuroGame.nowMs() : Date.now() + clockOffset);

  const STATES = ['working', 'idle', 'thinking', 'done'];
  const ZONES = ['repair', 'sales', 'studio', 'office', 'cafe', 'rest', 'store'];
  const STATE_VN = { working: 'Đang làm việc', thinking: 'Đang suy nghĩ', done: 'Hoàn thành', idle: 'Nghỉ ngơi' };
  const STATE_SHORT = { working: 'Đang làm', thinking: 'Đang nghĩ', done: 'Xong rồi', idle: 'Nghỉ trà' };
  const ZONE_VN = { repair: 'Bàn sửa chữa', sales: 'Quầy bán hàng', studio: 'Studio MV', office: 'Văn phòng', cafe: 'Góc trà', rest: 'Phòng nghỉ', store: 'Nhà kho' };
  const WORK_STALE_MS = 3 * 3600e3;
  let hourForce = null;
  const hourOverride = qs.has('hour') ? parseFloat(qs.get('hour')) : null;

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
  let baseScale = 1, scale = 1, zoomOn = true, narrow = false, dpr = 1, manual = false, homeS = 1;
  let camX = G.W / 2, camY = G.H / 2, wrapW = 0, wrapH = 0, camTx = 0, camTy = 0;
  const ZOOM = 2.3, ZMIN = 0.6, ZMAX = 3;
  const zoomLabel = $('zoomPct');

  function clampCam() {
    const hw = wrapW / (2 * scale), hh = wrapH / (2 * scale);
    const lim = (v, hv, full) => (hv * 2 >= full ? full / 2 : Math.max(hv, Math.min(full - hv, v)));
    camX = lim(camX, hw, G.W); camY = lim(camY, hh, G.H);
    camTx = wrapW / 2 - camX * scale;
    camTy = wrapH / 2 - camY * scale;
  }
  const clampScale = (v) => Math.max(Math.min(ZMIN * homeS, baseScale), Math.min(ZMAX * homeS, v));
  function updateTouchMode() {
    canvas.style.touchAction = narrow && !manual ? 'pan-y' : 'none';
    wrap.classList.toggle('manual', manual);
    if (zoomLabel) zoomLabel.textContent = Math.round(scale / homeS * 100) + '%';
  }

  function fit() {
    const r = wrap.getBoundingClientRect();
    wrapW = r.width; wrapH = r.height;
    narrow = r.width < 700;
    wrap.classList.toggle('narrow', narrow);
    const base = Math.min(r.width / G.W, r.height / G.H);
    baseScale = base;
    homeS = narrow ? Math.max(base * 1.6, r.height / G.H * 0.98) : base;
    const zoomed = narrow && zoomOn && !manual;
    if (manual) scale = clampScale(scale);
    else {
      scale = zoomed ? Math.max(base * 1.6, scale || 0, r.height / G.H * 0.98) : base;
      if (!zoomed) { camX = G.W / 2; camY = G.H / 2; }
    }
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.max(1, Math.round(r.width * dpr)), ph = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    clampCam();
    updateTouchMode();
  }
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(wrap);
  window.addEventListener('resize', fit);

  function markManual() { if (!manual) { manual = true; updateTouchMode(); } }
  function zoomAt(newScale, ax, ay) {
    markManual();
    const s2 = clampScale(newScale);
    const wx = (ax - camTx) / scale, wy = (ay - camTy) / scale;
    scale = s2;
    camX = wx - (ax - wrapW / 2) / scale;
    camY = wy - (ay - wrapH / 2) / scale;
    clampCam(); updateTouchMode();
  }
  function panBy(dx, dy) { markManual(); camX -= dx / scale; camY -= dy / scale; clampCam(); }
  function resetView() {
    manual = false;
    if (narrow && zoomOn) scale = homeS; else { scale = baseScale; camX = G.W / 2; camY = G.H / 2; }
    fit();
  }
  const zoomBtn = $('zoomBtn');
  zoomBtn.addEventListener('click', () => {
    zoomOn = !zoomOn; manual = false;
    zoomBtn.textContent = zoomOn ? 'Toàn cảnh' : 'Phóng to';
    zoomBtn.setAttribute('aria-pressed', String(zoomOn));
    if (!zoomOn) { scale = baseScale; camX = G.W / 2; camY = G.H / 2; }
    fit();
  });
  $('zoomIn').addEventListener('click', () => zoomAt(scale * 1.3, wrapW / 2, wrapH / 2));
  $('zoomOut').addEventListener('click', () => zoomAt(scale / 1.3, wrapW / 2, wrapH / 2));
  $('zoomReset').addEventListener('click', resetView);
  document.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+' || e.key === '=') zoomAt(scale * 1.3, wrapW / 2, wrapH / 2);
    else if (e.key === '-' || e.key === '_') zoomAt(scale / 1.3, wrapW / 2, wrapH / 2);
    else if (e.key === '0') resetView();
  });

  function followCamera(dt) {
    if (!(narrow && zoomOn) || manual) return;
    const ps = order.map((k) => chars[k]).filter((c) => c.px);
    if (!ps.length) return;
    const pp = ps.map((c) => c.px).concat(KG.flow.focusPoints());
    const xs = pp.map((c) => c[0]), ys = pp.map((c) => c[1]);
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

  let revealCh = null, revealUntil = 0;
  function reveal(ch) { revealCh = ch; revealUntil = performance.now() + 2500; }
  function revealStep(dt) {
    if (!revealCh || performance.now() > revealUntil || !revealCh.px) { revealCh = null; return; }
    const c = revealCh, bubbleRoom = Math.min(90, wrapH * 0.2);
    const topW = c.headTop();
    const sx = c.px[0] * scale + camTx, topY = topW * scale + camTy - bubbleRoom, botY = c.px[1] * scale + camTy + 14;
    const mx = Math.min(70, wrapW * 0.2);
    let dx = 0, dy = 0;
    if (sx < mx) dx = mx - sx; else if (sx > wrapW - mx) dx = wrapW - mx - sx;
    if (topY < 6) dy = 6 - topY; else if (botY > wrapH - 6) dy = wrapH - 6 - botY;
    if (dy && topY + dy < 6) dy = 6 - topY;
    if (!dx && !dy) return;
    const f = 1 - Math.pow(0.01, dt);
    camX -= dx * f / scale; camY -= dy * f / scale;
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
    const bProg = h('span', 'b-prog', null, bubble);
    const bBar = h('i', null, null, bProg);
    bubblesEl.appendChild(bubble);
    bubble.addEventListener('click', () => { if (INT) INT.openActor(chars[key]); });
    const i = order.indexOf(key);
    actor.x = W.SPAWN[0] + i * 0.5; actor.y = W.SPAWN[1] + i * 0.2;
    actor.z = 0;
    const ch = Object.assign(actor, { bubble, bState, bText, bBar, gprog: null, path: [], target: null, eff: null, realEff: null, bw: 0, bh: 0, sig: '' });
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

  function agentStamp(a) {
    if (!a) return null;
    const raw = a.updated_at || a.updatedAt || '';
    if (!raw) return null;
    const t = Date.parse(raw);
    return isFinite(t) ? t : null;
  }
  function viewHour() {
    if (hourForce != null) return hourForce;
    if (hourOverride != null && isFinite(hourOverride)) return hourOverride;
    const t = saigon(nowMs());
    return t.h + t.mi / 60 + t.s / 3600;
  }
  function isSleepHour(hr) { return hr >= 22 || hr < 6; }
  function effective(key, agent) {
    const a = agent || {};
    const upd = agentStamp(a);
    const age = upd == null ? 0 : nowMs() - upd;
    const stale = upd != null && age > CFG.staleHours * 3600e3;
    let rawState = STATES.indexOf(a.state) >= 0 ? a.state : 'idle';
    const rawZone = ZONES.indexOf(a.zone) >= 0 ? a.zone : 'office';
    if (upd != null && age > WORK_STALE_MS && (rawState === 'working' || rawState === 'thinking')) rawState = 'idle';
    const resting = rawState === 'idle' || stale;
    return {
      name: a.name || CFG.characters[key].name,
      rawState, rawZone,
      state: resting ? 'idle' : rawState,
      zone: rawZone === 'rest' ? 'rest' : resting ? 'cafe' : rawZone,
      resting: resting || rawZone === 'rest',
      stale,
      sleeping: false,
      task: a.task || '',
      updated: upd
    };
  }
  function withNight(eff) {
    const night = isSleepHour(viewHour());
    const explicit = eff.zone === 'rest' || eff.rawZone === 'rest';
    if (!night) {
      if (explicit) return Object.assign({}, eff, { zone: 'rest', resting: true, sleeping: false });
      return Object.assign({}, eff, { sleeping: false });
    }
    if (eff.state === 'working' && !eff.resting) return Object.assign({}, eff, { sleeping: false });
    const nap = eff.resting || eff.state === 'idle' || eff.state === 'done' || explicit;
    if (!nap) return Object.assign({}, eff, { sleeping: false });
    return Object.assign({}, eff, { state: 'idle', zone: 'rest', resting: true, sleeping: true });
  }

  function retarget(ch, eff, slots) {
    if (KG && KG.city && KG.city.errandFor) {
      const er = KG.city.errandFor(ch.key);
      if (er) {
        const sig = 'errand:' + er.cid;
        if (ch.sig !== sig) {
          ch.sig = sig;
          ch.sitting = false;
          ch.target = { x: er.x, y: er.y, mode: 'stand' };
          const from = [Math.floor(ch.x), Math.floor(ch.y)];
          const to = [Math.floor(er.x), Math.floor(er.y)];
          const cells = findPath(from, to);
          ch.path = cells.slice(1).map((c) => [c[0] + 0.5, c[1] + 0.5]);
          if (!ch.path.length || ch.path[ch.path.length - 1][0] !== er.x || ch.path[ch.path.length - 1][1] !== er.y) ch.path.push([er.x, er.y]);
          ch.walking = true;
        }
        return;
      }
    }
    const mode = 'stand';
    const k = eff.zone + ':' + (eff.resting ? 'rest' : 'work');
    const slot = slots[k] = (slots[k] == null ? 0 : slots[k] + 1);
    const sp = W.SPOTS[eff.zone];
    const spot = (eff.resting && sp.sitBy && sp.sitBy[ch.key]) || sp.stand[Math.min(slot, sp.stand.length - 1)];
    const sig = k + ':' + spot.join(',');
    if (ch.sig === sig) return;
    ch.sig = sig;
    ch.sitting = false;
    ch.lying = false;
    ch.target = { x: spot[0], y: spot[1], mode };
    ch.path = buildPath(ch, spot[0], spot[1]);
    ch.walking = true;
  }
  function buildPath(ch, x, y) {
    const outsideNow = ch.x < -0.05;
    const outsideDest = x < -0.05;
    const cellsTo = (a, b) => findPath(a, b).slice(1).map((c) => [c[0] + 0.5, c[1] + 0.5]);
    const shop = () => cellsTo([Math.max(0, Math.floor(ch.x)), Math.max(0, Math.floor(ch.y))], [0, 5]);
    let path = [];
    if (outsideNow && outsideDest && W.routeToDoor && W.routeToRest) {
      const back = W.routeToDoor(ch.x, ch.y);
      const join = [-7.05, 0.25];
      for (let i = 0; i < back.length; i++) {
        path.push(back[i]);
        if (Math.hypot(back[i][0] - join[0], back[i][1] - join[1]) < 0.3) break;
      }
      const onward = W.routeToRest(x, y);
      const at = onward.findIndex((p) => Math.hypot(p[0] - join[0], p[1] - join[1]) < 0.3);
      path = path.concat(onward.slice(at < 0 ? 0 : at + 1));
    } else if (outsideNow && !outsideDest && W.routeToDoor) {
      path = W.routeToDoor(ch.x, ch.y).concat(cellsTo([0, 5], [Math.floor(x), Math.floor(y)]));
    } else if (outsideDest && W.routeToRest) {
      path = shop().concat(W.routeToRest(x, y));
    } else {
      path = cellsTo([Math.floor(ch.x), Math.floor(ch.y)], [Math.floor(x), Math.floor(y)]);
    }
    if (!path.length || path[path.length - 1][0] !== x || path[path.length - 1][1] !== y) path.push([x, y]);
    return path;
  }
  function settleLie(ch) {
    ch.lying = !!(ch.sleeping && ch.target && !ch.path.length && Math.hypot(ch.x - ch.target.x, ch.y - ch.target.y) < 0.45);
  }

  const labelOcc = {};
  function applyAgents() {
    const gameOn = KG && KG.active;
    if (!data && !gameOn) return;
    const slots = {};
    ZONES.forEach((z) => { labelOcc[z] = false; });
    order.forEach((key) => {
      const ch = chars[key];
      const real = withNight(effective(key, data ? (data.agents || {})[key] : null));
      ch.realEff = real;
      const merged = gameOn ? Object.assign({}, real, KG.charEff(key), { name: real.name, updated: real.updated, sleeping: false }) : real;
      const eff = withNight(merged);
      ch.eff = eff;
      ch.state = eff.state; ch.resting = eff.resting; ch.stale = eff.stale; ch.sleeping = !!eff.sleeping;
      retarget(ch, eff, slots);
      settleLie(ch);
      labelOcc[eff.zone] = true;
      ch.statusText = eff.stale ? 'Zzz… lâu rồi chưa có việc mới' : eff.task || '…';
      ch.statusLabel = eff.stale && eff.rawState !== 'idle' ? 'Ngủ gật' : STATE_SHORT[eff.state];
      const pc = ch.gprog != null ? ' prog' : '';
      if (ch.sayUntil > performance.now()) { ch.bubble.className = 'bubble say ' + eff.state + pc; return; }
      ch.bubble.className = 'bubble ' + eff.state + pc;
      ch.bState.textContent = ch.statusLabel;
      if (ch.bText.textContent !== ch.statusText) ch.speak(3.4);
      ch.bText.textContent = ch.statusText;
      ch.bw = 0;
    });
    renderHud();
    updateModal();
  }

  function say(ch, text, sec) {
    ch.sayUntil = performance.now() + sec * 1000;
    ch.bubble.className = 'bubble say ' + (ch.eff ? ch.eff.state : 'idle') + (ch.gprog != null ? ' prog' : '');
    ch.bState.textContent = ch.cfg.name;
    ch.bText.textContent = text;
    ch.speak(Math.min(sec, 3.2));
    ch.holdUntil = performance.now() + Math.min(sec, 4.5) * 1000;
    ch.bw = 0;
  }
  function endSay(ch) {
    ch.sayUntil = 0;
    ch.bubble.className = 'bubble ' + (ch.eff ? ch.eff.state : 'idle') + (ch.gprog != null ? ' prog' : '');
    ch.bState.textContent = ch.statusLabel || '';
    ch.bText.textContent = ch.statusText || '…';
    ch.bw = 0;
  }

  /* ---------- movement + rendering loop ---------- */
  const SPEED = 1.2;
  let lastT = performance.now();
  let lowFx = qs.get('low') === '1', frameEma = 0, slowFrames = 0;
  const TARGET_DT = 1000 / 58;
  const fps = { n: 0, t: performance.now(), v: 0 };
  const env = { t: 0, k: 0.3, tint: [255, 255, 255, 0], sec: 0, view: null, rain: false, low: lowFx };
  let tclock = 0, frameNo = 0;

  function stepChar(ch, dt) {
    let vx = 0, vy = 0, moved = 0;
    if (ch.hold || ch.holdUntil > performance.now()) {
      if (ch.path.length) ch.walking = false;
      ch.z = W.zAt(ch.x, ch.y);
      ch.update(dt, 0, 0, 0);
      return;
    }
    if (ch.path.length && !ch.walking) ch.walking = true;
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
    settleLie(ch);
    if (ch.bubble) ch.bubble.style.visibility = ch.lying ? 'hidden' : '';
    ch.update(dt, vx, vy, moved);
  }

  function drawLabels(ctx) {
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ZONES.forEach((z) => {
      const L = W.ZONE_LABELS[z]; if (!L) return;
      const fs = Math.max(9, Math.min(z === 'sales' && scale < 0.7 ? 10 : 15, 11 / scale));
      ctx.font = '800 ' + fs + 'px "Trebuchet MS", "Segoe UI", Arial, sans-serif';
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

    const gts = KG.active ? KG.timeScale() : 1;
    order.forEach((key) => stepChar(chars[key], dt * gts));
    cat.update(dt * gts, env, { findPath, wander: WANDER });
    KG.update(dt);
    if (KG.life && KG.life.tick) KG.life.tick(dt, t);
    followCamera(dt);
    revealStep(dt);

    env.t = tclock;
    env.px = scale * dpr;
    env.low = lowFx;
    const s = saigon(nowMs());
    const gHour = KG.hour();
    env.sec = gHour != null ? gHour * 3600 : s.h * 3600 + s.mi * 60 + s.s;
    updateEnv();
    const sx = scale * dpr;
    env.view = { x0: -camTx / scale - 20, y0: -camTy / scale - 20, x1: (wrapW - camTx) / scale + 20, y1: (wrapH - camTy) / scale + 20 };
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.fillStyle = '#120a2a'; cx.fillRect(0, 0, canvas.width, canvas.height);
    cx.setTransform(sx, 0, 0, sx, camTx * dpr, camTy * dpr);
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    W.render(cx, env, order.map((k) => chars[k]).concat([cat]).concat(KG.flow.drawables()), dt);
    drawLabels(cx);
    INT.draw(cx, tclock, scale);
    placeBubbles();
    KG.flow.placeOverlays();
    INT.update();
    order.forEach((k) => { const c = chars[k]; if (c.sayUntil && performance.now() > c.sayUntil) endSay(c); });
    if (zoomLabel && (frameNo++ & 15) === 0) zoomLabel.textContent = Math.round(scale / homeS * 100) + '%';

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
    function screenBox(minx, miny, maxx, maxy, z0, z1, extra) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      [z0, z1].forEach((z) => {
        [[minx, miny], [maxx, miny], [maxx, maxy], [minx, maxy]].forEach(([x, y]) => {
          const p = R.P(x, y, z);
          if (p[0] < x0) x0 = p[0]; if (p[1] < y0) y0 = p[1];
          if (p[0] > x1) x1 = p[0]; if (p[1] > y1) y1 = p[1];
        });
      });
      const left = x0 * scale + camTx, right = x1 * scale + camTx;
      let top = y0 * scale + camTy; const bottom = y1 * scale + camTy + 10;
      if (extra) top -= extra * scale;
      return { left, right, top, bottom };
    }
    function brect(o) {
      return { left: o.left - o.ch.bw / 2, right: o.left + o.ch.bw / 2, top: o.bottom - o.ch.bh, bottom: o.bottom };
    }
    function overlaps(a, b) {
      return a.right + 4 > b.left && b.right + 4 > a.left && a.bottom + 4 > b.top && b.bottom + 4 > a.top;
    }
    const blocks = [];
    (W.SHOP_SIGNS || []).forEach((s) => {
      blocks.push(screenBox(s.minx, s.miny, s.maxx, s.maxy, s.z0 || 0, s.z1 || 80, 0));
    });
    W.items.forEach((it) => {
      if (it.id && it.id.indexOf('standee') >= 0) blocks.push(screenBox(it.minx, it.miny, it.maxx, it.maxy, 22, 60, 6));
      if (it.id && it.id.indexOf('holo') >= 0) blocks.push(screenBox(it.minx, it.miny, it.maxx, it.maxy, 0, it.h || 90, 20));
      if (it.id === 'tv-stand') {
        const tv = screenBox(7.29, 6.82, 8.81, 6.82, 29.6, 58.6, 8);
        tv.tv = true;
        blocks.push(tv);
      }
    });
    cx.save();
    ZONES.forEach((z) => {
      const L = W.ZONE_LABELS[z]; if (!L) return;
      const lfs = Math.max(9, Math.min(z === 'sales' && scale < 0.7 ? 10 : 15, 11 / scale));
      cx.font = '800 ' + lfs + 'px "Trebuchet MS", "Segoe UI", Arial, sans-serif';
      const p = R.P(L.at[0], L.at[1], W.zAt(L.at[0], L.at[1]));
      const tw = cx.measureText(ZONE_VN[z]).width + lfs * 1.2, th = lfs * 1.6;
      const px = p[0] * scale + camTx, py = p[1] * scale + camTy;
      blocks.push({ left: px - tw / 2, right: px + tw / 2, top: py - th / 2, bottom: py + th / 2 });
    });
    cx.restore();
    const stage = canvas.getBoundingClientRect();
    const zoomBtn = document.getElementById('zoomBtn');
    let buttonBlock = null;
    if (zoomBtn) {
      const zr = zoomBtn.getBoundingClientRect();
      if (zr.width > 2 && zr.height > 2) {
        buttonBlock = { left: zr.left - stage.left, top: zr.top - stage.top, right: zr.right - stage.left, bottom: zr.bottom - stage.top };
        blocks.push(buttonBlock);
      }
    }
    document.querySelectorAll('#gtoasts .gtoast, #bubbles .toast').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      blocks.push({ left: r.left - stage.left, top: r.top - stage.top, right: r.right - stage.left, bottom: r.bottom - stage.top });
    });
    const hw = 360 * 0.205 * 0.32, topH = 478 * 0.205 * 0.92;
    function charRect(ch) {
      if (!ch.px) return null;
      const left = (ch.px[0] - hw) * scale + camTx, right = (ch.px[0] + hw) * scale + camTx;
      const top = (ch.px[1] - topH) * scale + camTy, bottom = (ch.px[1] + 2) * scale + camTy;
      return { left, right, top, bottom };
    }
    function blocked(o, r) {
      if (blocks.some((b) => overlaps(r, b))) return true;
      if (items.some((q) => q !== o && overlaps(r, brect(q)))) return true;
      return order.some((key) => {
        const ch = chars[key], cr = charRect(ch);
        if (!cr || !overlaps(r, cr)) return false;
        const staff = ch.key === 'kuro' || ch.key === 'yuki';
        const col = (ch === o.ch || staff) ? 140 : 70;
        const slack = (ch === o.ch || staff) ? 64 : 36;
        const same = Math.abs((r.left + r.right) / 2 - (cr.left + cr.right) / 2) < col;
        if (same && r.bottom <= cr.top + slack) return false;
        return true;
      });
    }
    for (let pass = 0; pass < 2; pass++) {
      items.forEach((o) => {
        if (!blocked(o, brect(o))) return;
        let best = null, bestD = 1e9;
        for (let dy = -160; dy <= 240; dy += 10) {
          for (let dx = -170; dx <= 170; dx += 10) {
            if (!dx && !dy) continue;
            const left = Math.max(o.ch.bw / 2 + 4, Math.min(cw - o.ch.bw / 2 - 4, o.left + dx));
            const bottom = Math.max(o.ch.bh + 4, Math.min(chh - 4, o.bottom + dy));
            const trial = { left: left - o.ch.bw / 2, right: left + o.ch.bw / 2, top: bottom - o.ch.bh, bottom };
            if (blocked(o, trial)) continue;
            const d = dx * dx + dy * dy;
            if (d < bestD) { bestD = d; best = { left, bottom }; }
          }
        }
        if (best) { o.left = best.left; o.bottom = best.bottom; }
      });
    }
    items.forEach((o) => {
      const tv = blocks.find((b) => b.tv);
      if (!tv || !overlaps(brect(o), tv)) return;
      const gap = 8;
      const bw = o.ch.bw, bh = o.ch.bh;
      const clamp = (left, bottom) => ({
        left: Math.max(bw / 2 + 4, Math.min(cw - bw / 2 - 4, left)),
        bottom: Math.max(bh + 4, Math.min(chh - 4, bottom))
      });
      const trialOf = (left, bottom) => ({ left: left - bw / 2, right: left + bw / 2, top: bottom - bh, bottom });
      const clear = (left, bottom) => {
        const p = clamp(left, bottom);
        const trial = trialOf(p.left, p.bottom);
        if (overlaps(trial, tv)) return null;
        if (blocks.some((b) => !b.tv && overlaps(trial, b))) return null;
        if (items.some((q) => q !== o && overlaps(trial, brect(q)))) return null;
        const onSomeone = order.some((key) => {
          const ch = chars[key], cr = charRect(ch);
          if (!cr || !overlaps(trial, cr)) return false;
          const staff = ch.key === 'kuro' || ch.key === 'yuki';
          const col = (ch === o.ch || staff) ? 140 : 70;
          const slack = (ch === o.ch || staff) ? 64 : 36;
          const same = Math.abs((trial.left + trial.right) / 2 - (cr.left + cr.right) / 2) < col;
          if (same && trial.bottom <= cr.top + slack) return false;
          return true;
        });
        if (onSomeone) return null;
        return p;
      };
      const xs = [tv.left - gap - bw / 2, tv.right + gap + bw / 2, o.ax];
      const opts = [];
      xs.forEach((x) => {
        for (let dy = -80; dy <= 160; dy += 8) {
          const spot = clear(x, o.bottom + dy);
          if (spot) opts.push(spot);
        }
      });
      if (!opts.length) return;
      opts.sort((a, b) => ((a.left - o.ax) ** 2 + (a.bottom - o.bottom) ** 2) - ((b.left - o.ax) ** 2 + (b.bottom - o.bottom) ** 2));
      o.left = opts[0].left;
      o.bottom = opts[0].bottom;
    });
    items.forEach((o) => {
      const bottom = Math.max(o.ch.bh + 4, Math.min(chh - 4, o.bottom));
      o.ch.bubble.style.transform = 'translate(' + (o.left - o.ch.bw / 2).toFixed(1) + 'px,' + (bottom - o.ch.bh).toFixed(1) + 'px)';
      o.ch.bubble.style.setProperty('--tail', Math.max(-o.ch.bw / 2 + 12, Math.min(o.ch.bw / 2 - 12, o.ax - o.left)).toFixed(1) + 'px');
    });
  }

  /* ---------- pointer input: tap / hover / drag-pan / pinch / wheel ---------- */
  const INT = window.KuroInteract;
  function worldAt(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left - camTx) / scale, (e.clientY - r.top - camTy) / scale];
  }
  const ptrs = new Map();
  let gesture = null, lastTap = { t: 0, x: 0, y: 0 };

  function localXY(e) { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function startGesture() {
    const pts = [...ptrs.values()];
    if (pts.length >= 2) {
      const [a, b] = pts;
      gesture = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, s0: scale, moved: true };
      gesture.mx = (a.x + b.x) / 2; gesture.my = (a.y + b.y) / 2;
    } else if (pts.length === 1) {
      gesture = { type: 'one', x0: pts[0].x, y0: pts[0].y, px: pts[0].x, py: pts[0].y, t0: performance.now(), moved: false, pan: false };
      if (KG && KG.active && KG.city && KG.city.edit.on) {
        KG.city.onDown((pts[0].x - camTx) / scale, (pts[0].y - camTy) / scale);
        gesture.city = true;
        gesture.moved = true;
      }
    } else gesture = null;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const [x, y] = localXY(e);
    ptrs.set(e.pointerId, { x, y, type: e.pointerType });
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    startGesture();
  });
  canvas.addEventListener('pointermove', (e) => {
    const [x, y] = localXY(e);
    const p = ptrs.get(e.pointerId);
    if (!p) {
      if (e.pointerType === 'mouse') { const [wx, wy] = worldAt(e); const hit = INT.hover(wx, wy); canvas.style.cursor = hit ? 'pointer' : manual || scale > baseScale * 1.02 ? 'grab' : 'default'; }
      return;
    }
    p.x = x; p.y = y;
    if (!gesture) return;
    if (gesture.type === 'pinch' && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const target = gesture.s0 * d / gesture.d0;
      panBy(mx - gesture.mx, my - gesture.my);
      zoomAt(target, mx, my);
      gesture.mx = mx; gesture.my = my;
      e.preventDefault();
    } else if (gesture.type === 'one') {
      if (gesture.city && KG.city) {
        const [wx, wy] = worldAt(e);
        KG.city.onMove(wx, wy);
        return;
      }
      const slop = p.type === 'mouse' ? 4 : 8;
      if (!gesture.moved && Math.hypot(x - gesture.x0, y - gesture.y0) > slop) { gesture.moved = true; gesture.pan = true; INT.closeHover(); }
      if (gesture.pan) {
        if (manual || p.type === 'mouse' || !(narrow)) { panBy(x - gesture.px, y - gesture.py); canvas.style.cursor = 'grabbing'; }
        gesture.px = x; gesture.py = y;
      }
    }
  });
  function endPointer(e, cancelled) {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    const g = gesture;
    ptrs.delete(e.pointerId);
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (g && g.city && KG.city) {
      if (cancelled) { KG.city.edit.drag = null; KG.city.edit.ghost = null; }
      else KG.city.onUp();
    } else if (g && g.type === 'one' && !g.moved && !cancelled && performance.now() - g.t0 < 600) onTap(e, p.x, p.y, p.type);
    if (ptrs.size === 1 && g && g.type === 'pinch') { const q = [...ptrs.values()][0]; gesture = { type: 'one', x0: q.x, y0: q.y, px: q.x, py: q.y, t0: 0, moved: true, pan: true }; }
    else if (!ptrs.size) { gesture = null; canvas.style.cursor = 'default'; }
  }
  canvas.addEventListener('pointerup', (e) => endPointer(e, false));
  canvas.addEventListener('pointercancel', (e) => endPointer(e, true));
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !ptrs.size) INT.closeHover(); });
  function onTap(e, x, y, type) {
    const wx = (x - camTx) / scale, wy = (y - camTy) / scale;
    const handled = INT.tap(wx, wy, type);
    const now = performance.now();
    if (!handled) {
      INT.dismiss();
      if (now - lastTap.t < 330 && Math.hypot(x - lastTap.x, y - lastTap.y) < 36) {
        const zoomedIn = scale > homeS * 1.5;
        if (zoomedIn) resetView(); else zoomAt(Math.max(scale * 2.2, homeS * 2.4), x, y);
        lastTap.t = 0;
        return;
      }
      lastTap = { t: now, x, y };
    } else lastTap.t = 0;
  }
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const [x, y] = localXY(e);
    let dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 16; else if (e.deltaMode === 2) dy *= 100;
    const k = e.ctrlKey ? 0.012 : 0.0017;
    zoomAt(scale * Math.exp(-dy * k), x, y);
  }, { passive: false });
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((n) => canvas.addEventListener(n, (e) => e.preventDefault()));
  canvas.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || manual) e.preventDefault(); }, { passive: false });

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
      const ch = chars[key], e = ch.realEff || ch.eff, hc = hudCards[key];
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
    const c = CFG.characters[modalKey], ch = chars[modalKey], e = ch.realEff || ch.eff;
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
  const REMOTE = !qs.get('status') && CFG.remoteStatus && (/\.github\.io$/.test(location.hostname) || qs.get('live') === '1') ? CFG.remoteStatus : null;
  let polling = false, dataStamp = 0, dataSrc = '';
  const apiSt = { next: 0 }, rawSt = { next: 0 };

  function stamp(j) {
    let m = Date.parse(j && j.updated_at) || 0;
    Object.values((j && j.agents) || {}).forEach((a) => { m = Math.max(m, Date.parse(a && a.updated_at) || 0); });
    ((j && j.log) || []).forEach((l) => { m = Math.max(m, Date.parse(l && l.at) || 0); });
    return m;
  }
  function accept(json, src) {
    if (!json || typeof json !== 'object' || !json.agents) return false;
    const st = stamp(json);
    if (data && st < dataStamp) return true;
    const first = !data;
    data = json; dataStamp = st; dataSrc = src;
    lastFetchOk = Date.now();
    setConn(true);
    applyAgents();
    renderFeed(first);
    return true;
  }
  async function getPages() {
    const sep = statusUrl.indexOf('?') >= 0 ? '&' : '?';
    const r = await fetch(statusUrl + sep + 't=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return accept(await r.json(), 'pages');
  }
  async function getRaw() {
    if (Date.now() < rawSt.next) return false;
    rawSt.next = Date.now() + 30000;
    const r = await fetch(REMOTE.raw + '?t=' + Math.floor(Date.now() / 1000), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return accept(await r.json(), 'raw');
  }
  /* GitHub REST contents API: always current, but unauthenticated callers get 60 req/h per IP.
     'no-cache' makes the browser revalidate with If-None-Match (ETag); the interval backs off as the quota shrinks. */
  async function getApi() {
    if (Date.now() < apiSt.next || document.hidden) return false;
    apiSt.next = Date.now() + (REMOTE.apiMs || 60000);
    const r = await fetch(REMOTE.api, { cache: 'no-cache', headers: { Accept: 'application/vnd.github.raw+json' } });
    const rem = parseInt(r.headers.get('x-ratelimit-remaining'), 10);
    const reset = parseInt(r.headers.get('x-ratelimit-reset'), 10) * 1000;
    if (r.status === 403 || r.status === 429) { apiSt.next = Math.max(Date.now() + 600000, reset || 0); throw new Error('rate limited'); }
    if (!isNaN(rem)) {
      if (rem <= 6) apiSt.next = Math.max(apiSt.next, (reset || Date.now() + 3600000) + 5000);
      else if (rem <= 20) apiSt.next = Date.now() + 180000;
    }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return accept(await r.json(), 'api');
  }
  async function poll() {
    if (polling) return;
    polling = true;
    try {
      const jobs = [getPages()];
      if (REMOTE) { jobs.push(getApi()); jobs.push(getRaw()); }
      const res = await Promise.allSettled(jobs);
      const ok = res.some((x) => x.status === 'fulfilled');
      if (!ok) setConn(false, res[0].reason);
      else if (data) setConn(true);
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
      c.title = 'Nguồn: ' + (dataSrc || 'pages');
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
  let rainOn = false;
  let lastSky = 0;

  function updateEnv() {
    env.rain = rainOn;
    const gh = KG.hour();
    const hr = hourForce != null ? hourForce : gh != null ? gh : viewHour();
    env.asleep = isSleepHour(viewHour());
    const c = tintAt(hr);
    let a = Math.min(0.75, c[3] + (rainOn ? 0.1 : 0));
    if (env.asleep) a = Math.min(0.75, a + 0.06);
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
  const toggleRain = () => { setRain(!rainOn, true); return rainOn; };
  let rainPref = null;
  try { rainPref = localStorage.getItem('kuro-rain'); } catch (e) { /* ignore */ }
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rainQs = qs.get('rain');
  const startRain = rainQs != null ? rainQs === '1' : rainPref != null ? rainPref === '1' : !reduce;
  setRain(startRain, false);

  INT.init({
    chars, order, cat, env, bubblesEl, say, reveal, openModal, toggleRain,
    extraTargets: (wx, wy) => KG.flow.pickExtra(wx, wy),
    customerTap: (c) => KG.flow.onCustomerTap(c),
    staffTap: (n) => KG.flow.staffTap(n),
    deviceHook: (id) => KG.flow.deviceHook(id),
    gameOn: () => KG.active,
    gameActions: (ch) => [['Kỹ năng', () => KG.ui.quests('staff')]],
    narrow: () => narrow,
    scale: () => scale,
    wrapSize: () => ({ w: wrapW, h: wrapH }),
    toScreen: (wx, wy) => [wx * scale + camTx, wy * scale + camTy]
  });
  KG.attach({
    chars, order, cat, W, env, bubblesEl, findPath, say, reveal, openModal, setRain,
    refreshChars: applyAgents, fit,
    narrow: () => narrow,
    scale: () => scale,
    wrapSize: () => ({ w: wrapW, h: wrapH }),
    toScreen: (wx, wy) => [wx * scale + camTx, wy * scale + camTy]
  });
  if (KG.seasons) KG.seasons.refresh();
  requestAnimationFrame(frame);
  function qaMeta() {
    return { ZONES, ZONE_VN, LABEL_DY: {} };
  }
  function collectUiBounds() {
    const canvas = document.getElementById('world');
    return window.KuroQA.collect({ scale, camTx, camTy, canvas }, qaMeta());
  }
  function assertNoUiOverlaps(pad) {
    const rects = collectUiBounds();
    const hits = window.KuroQA.findOverlaps(rects, pad == null ? 2 : pad);
    const blocked = window.KuroQA.occlusionHits ? window.KuroQA.occlusionHits() : [];
    const all = hits.concat(blocked);
    return { ok: !all.length, hits: all, signBad: [], count: rects.length };
  }
  window.__kuro = {
    KG, bake, chars, cat, env, W, buildMs, get data() { return data; }, get fps() { return fps.v; }, get lowFx() { return lowFx; }, get cost() { return frameEma; }, poll, setZoom(v) { zoomOn = v; fit(); }, zoomAt, panBy, resetView, get manual() { return manual; }, get homeS() { return homeS; }, say,
    get cam() { return { scale, camX, camY, camTx, camTy }; }, setCam(x, y, s) { camX = x; camY = y; if (s) scale = s; clampCam(); },
    collectUiBounds, assertNoUiOverlaps, qaMeta, placeBubbles,
    effective, withNight, viewHour, forceHour(h) { hourForce = h == null || h === '' ? null : +h; updateEnv(); applyAgents(); },
    debugStatus(next) { data = next; lastFetchOk = nowMs(); applyAgents(); }
  };
})();
