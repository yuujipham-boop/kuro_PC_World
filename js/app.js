(function () {
  'use strict';

  const CFG = window.KURO_CONFIG;
  const S = window.KuroScene;
  const NS = 'http://www.w3.org/2000/svg';
  const qs = new URLSearchParams(location.search);

  const clockOffset = qs.get('now') ? Date.parse(qs.get('now')) - Date.now() : 0;
  const nowMs = () => Date.now() + clockOffset;

  const STATES = ['working', 'idle', 'thinking', 'done'];
  const ZONES = ['repair', 'sales', 'studio', 'office', 'cafe'];
  const STATE_VN = { working: 'Đang làm việc', thinking: 'Đang suy nghĩ', done: 'Hoàn thành', idle: 'Nghỉ ngơi' };
  const STATE_SHORT = { working: 'Đang làm', thinking: 'Đang nghĩ', done: 'Xong rồi', idle: 'Nghỉ trà' };
  const ZONE_VN = { repair: 'Bàn sửa chữa', sales: 'Quầy bán hàng', studio: 'Studio MV', office: 'Văn phòng', cafe: 'Góc trà' };

  const $ = (id) => document.getElementById(id);
  const svgEl = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const h = (tag, cls, text, parent) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  };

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

  /* ---------- scene ---------- */
  const world = $('world');
  const scene = S.build(world);
  const stage = $('stage');
  const wrap = $('stageWrap');
  const bubblesEl = $('bubbles');
  let scale = 1, baseScale = 1, zoomOn = true, narrow = false;
  let camX = S.W / 2, camY = S.H / 2, wrapW = 0, wrapH = 0;
  const ZOOM = 1.55;

  function applyCamera() {
    const half = [wrapW / (2 * scale), wrapH / (2 * scale)];
    const lim = (v, hv, full) => (hv * 2 >= full ? full / 2 : Math.max(hv, Math.min(full - hv, v)));
    const cx = lim(camX, half[0], S.W), cy = lim(camY, half[1], S.H);
    camTx = -(cx - S.W / 2) * scale;
    camTy = -(cy - S.H / 2) * scale;
    stage.style.transform = 'translate(-50%,-50%) translate(' + camTx.toFixed(1) + 'px,' + camTy.toFixed(1) + 'px) scale(' + scale + ')';
  }
  let camTx = 0, camTy = 0;

  function fit() {
    const r = wrap.getBoundingClientRect();
    wrapW = r.width; wrapH = r.height;
    baseScale = Math.min(r.width / S.W, r.height / S.H);
    narrow = r.width < 700;
    wrap.classList.toggle('narrow', narrow);
    scale = baseScale * (narrow && zoomOn ? ZOOM : 1);
    if (!(narrow && zoomOn)) { camX = S.W / 2; camY = S.H / 2; }
    applyCamera();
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
    const tx = ps.reduce((a, c) => a + c.px[0], 0) / ps.length;
    const ty = ps.reduce((a, c) => a + c.px[1], 0) / ps.length - 40;
    const f = 1 - Math.pow(0.001, dt);
    camX += (tx - camX) * f;
    camY += (ty - camY) * f;
    applyCamera();
  }

  /* ---------- pathfinding ---------- */
  function findPath(from, to) {
    const bl = scene.blocked;
    const free = (x, y) => x >= 0 && y >= 0 && x < S.COLS && y < S.ROWS && (!bl[y][x] || (x === to[0] && y === to[1]));
    const key = (x, y) => y * S.COLS + x;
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
          if (!free(nx, ny)) continue;
          if (dx && dy && (!free(cur.x + dx, cur.y) || !free(cur.x, cur.y + dy))) continue;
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

  function loadAsset(c, holder, hit) {
    const [w, hgt] = c.size;
    const x = -w * c.anchor[0], y = -hgt * c.anchor[1];
    const fallback = () => svgEl('image', { href: c.image, x, y, width: w, height: hgt, preserveAspectRatio: 'xMidYMax meet' }, holder);
    if (!/\.svg(\?|#|$)/i.test(c.image)) { fallback(); return; }
    fetch(c.image).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).then((txt) => {
      const root = new DOMParser().parseFromString(txt, 'image/svg+xml').documentElement;
      if (!root || root.nodeName.toLowerCase() !== 'svg' || root.querySelector('parsererror')) throw new Error('bad svg');
      const vb = root.getAttribute('viewBox') || ('0 0 ' + (parseFloat(root.getAttribute('width')) || 120) + ' ' + (parseFloat(root.getAttribute('height')) || 160));
      const inner = svgEl('svg', { x, y, width: w, height: hgt, viewBox: vb, overflow: 'visible' });
      Array.from(root.childNodes).forEach((n) => { if (n.nodeName !== 'title') inner.appendChild(document.importNode(n, true)); });
      holder.appendChild(inner);
    }).catch(fallback);
  }

  function makeChar(key) {
    const c = CFG.characters[key];
    const [w, hgt] = c.size;
    const g = svgEl('g', { class: 'char', 'data-key': key, tabindex: 0, role: 'button', 'aria-label': 'Xem chi tiết ' + c.name });
    svgEl('ellipse', { class: 'shadow', cx: 0, cy: 1, rx: 17, ry: 6 }, g);
    const pose = svgEl('g', { class: 'pose' }, g);
    const bobber = svgEl('g', { class: 'bobber' }, pose);
    loadAsset(c, bobber);
    const cup = svgEl('g', { class: 'cup' }, pose);
    const cx = 16, cy = -25;
    svgEl('path', { d: 'M' + (cx - 5) + ' ' + (cy - 6) + ' L' + (cx - 4) + ' ' + (cy - 1) + ' Q' + cx + ' ' + (cy + 2.5) + ' ' + (cx + 4) + ' ' + (cy - 1) + ' L' + (cx + 5) + ' ' + (cy - 6) + 'Z', fill: '#fff', stroke: 'rgba(28,14,50,.7)', 'stroke-width': 1 }, cup);
    svgEl('ellipse', { cx, cy: cy - 6, rx: 5, ry: 2.2, fill: '#c7782f', stroke: 'rgba(28,14,50,.7)', 'stroke-width': 1 }, cup);
    svgEl('path', { d: 'M' + (cx - 2) + ' ' + (cy - 9) + ' q-3 -4 0 -7 q3 -3 0 -6', fill: 'none', stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round', class: 'steam s1', opacity: 0.8 }, cup);
    const zzz = svgEl('g', { class: 'zzz' }, pose);
    [['z', 22, -76, 11], ['Z', 30, -86, 14], ['z', 40, -96, 11]].forEach((q) => {
      svgEl('text', { x: q[1] + 6, y: q[2], 'font-size': q[3] }, zzz).textContent = q[0];
    });
    svgEl('rect', { class: 'hit', x: -w * 0.4, y: -hgt, width: w * 0.8, height: hgt + 4 }, g);

    const bubble = h('div', 'bubble');
    bubble.style.setProperty('--c', c.color);
    bubble.dataset.key = key;
    const bState = h('span', 'b-state', '', bubble);
    const bText = h('span', 'b-text', '', bubble);
    bubblesEl.appendChild(bubble);

    const open = () => openModal(key);
    g.addEventListener('click', open);
    bubble.addEventListener('click', open);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });

    const ch = {
      key, cfg: c, g, bubble, bState, bText,
      x: S.SPAWN[0] + order.indexOf(key) * 0.4, y: S.SPAWN[1],
      path: [], walking: false, sitting: false, target: null, eff: null, bw: 0, bh: 0, sig: ''
    };
    scene.things.appendChild(g);
    chars[key] = ch;
    return ch;
  }
  order.forEach(makeChar);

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
    const mode = eff.resting ? 'sit' : 'stand';
    const k = eff.zone + ':' + mode;
    const slot = slots[k] = (slots[k] == null ? 0 : slots[k] + 1);
    const list = S.SPOTS[eff.zone][mode] || S.SPOTS[eff.zone].stand;
    const spot = list[Math.min(slot, list.length - 1)];
    const sig = k + ':' + slot;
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

  function applyAgents() {
    if (!data) return;
    const slots = {};
    const occupied = {};
    order.forEach((key) => {
      const ch = chars[key];
      const eff = effective(key, (data.agents || {})[key], data.updated_at);
      ch.eff = eff;
      retarget(ch, eff, slots);
      occupied[eff.zone] = true;
      ch.g.classList.toggle('resting', eff.resting);
      ch.g.classList.toggle('working', eff.state === 'working' && !ch.walking);
      ch.bubble.className = 'bubble ' + eff.state;
      ch.bState.textContent = eff.stale && eff.rawState !== 'idle' ? 'Ngủ gật' : STATE_SHORT[eff.state];
      let text = eff.task || '…';
      if (eff.stale) text = 'Zzz… lâu rồi chưa có việc mới';
      ch.bText.textContent = text;
      ch.bw = 0;
    });
    Object.keys(scene.labelEls).forEach((z) => scene.labelEls[z].classList.toggle('occupied', !!occupied[z]));
    renderHud();
    updateModal();
  }

  /* ---------- movement + rendering loop ---------- */
  const SPEED = 2.5;
  let lastT = performance.now();
  let orderSig = '';

  function frame(t) {
    const dt = Math.min(0.1, (t - lastT) / 1000);
    lastT = t;
    order.forEach((key) => {
      const ch = chars[key];
      if (ch.path.length) {
        let step = SPEED * dt;
        while (step > 0 && ch.path.length) {
          const [tx, ty] = ch.path[0];
          const dx = tx - ch.x, dy = ty - ch.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= step) { ch.x = tx; ch.y = ty; ch.path.shift(); step -= dist; }
          else { ch.x += (dx / dist) * step; ch.y += (dy / dist) * step; step = 0; }
        }
        if (!ch.path.length) {
          ch.walking = false;
          ch.sitting = ch.target && ch.target.mode === 'sit';
          ch.g.classList.toggle('working', !!ch.eff && ch.eff.state === 'working');
        }
      }
      const p = S.P(ch.x, ch.y, 0);
      ch.g.setAttribute('transform', 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')');
      ch.g.classList.toggle('walking', ch.walking);
      ch.g.classList.toggle('sitting', ch.sitting);
      if (ch.walking) ch.g.classList.remove('working');
      ch.px = p;
    });
    sortChars();
    followCamera(dt);
    placeBubbles();
    requestAnimationFrame(frame);
  }

  function sortChars() {
    const list = order.map((k) => chars[k]).map((ch) => ({ ch, idx: S.charOrderKey(scene.items, ch.x, ch.y), depth: ch.x + ch.y }));
    list.sort((a, b) => a.idx - b.idx || a.depth - b.depth);
    const sig = list.map((o) => o.ch.key + o.idx).join('|');
    if (sig === orderSig) return;
    orderSig = sig;
    list.forEach((o) => {
      const ref = o.idx < scene.items.length ? scene.items[o.idx].g : null;
      scene.things.insertBefore(o.ch.g, ref);
    });
  }

  function placeBubbles() {
    const r = wrap.getBoundingClientRect();
    const cw = r.width, chh = r.height;
    const rects = [];
    order.forEach((key) => {
      const ch = chars[key];
      if (!ch.px) return;
      const b = ch.bubble;
      if (!ch.bw) { ch.bw = b.offsetWidth; ch.bh = b.offsetHeight; }
      const headY = ch.px[1] - ch.cfg.size[1] * ch.cfg.anchor[1] - 6 + (ch.sitting ? 13 : 0);
      const ax = cw / 2 + (ch.px[0] - S.W / 2) * scale + camTx;
      const ay = chh / 2 + (headY - S.H / 2) * scale + camTy;
      let left = Math.max(ch.bw / 2 + 4, Math.min(cw - ch.bw / 2 - 4, ax));
      let top = Math.max(ch.bh + 6, ay - 8);
      rects.push({ ch, left, top, ax });
    });
    rects.sort((a, b) => a.top - b.top);
    for (let i = 0; i < rects.length; i++) {
      for (let j = 0; j < i; j++) {
        const A = rects[i], B = rects[j];
        const overlapX = Math.abs(A.left - B.left) < (A.ch.bw + B.ch.bw) / 2 + 4;
        const overlapY = Math.abs(A.top - B.top) < Math.max(A.ch.bh, B.ch.bh) + 6;
        if (overlapX && overlapY) {
          if (A.top >= B.top) A.top = B.top - B.ch.bh - 8;
        }
      }
    }
    rects.forEach((o) => {
      o.top = Math.max(o.ch.bh + 2, o.top);
      o.ch.bubble.style.transform = 'translate(' + (o.left - o.ch.bw / 2).toFixed(1) + 'px,' + (o.top - o.ch.bh).toFixed(1) + 'px)';
      o.ch.bubble.style.setProperty('--tail', Math.max(-o.ch.bw / 2 + 14, Math.min(o.ch.bw / 2 - 14, o.ax - o.left)).toFixed(1) + 'px');
    });
  }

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
      img.src = c.image; img.alt = c.name;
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
      const img = h('img', null, null, av); img.src = c.image; img.alt = c.name;
    }
    const dl = $('mList');
    dl.textContent = '';
    const row = (k, v) => { h('dt', null, k, dl); h('dd', null, v, dl); };
    if (e) {
      row('Trạng thái', e.stale && e.rawState !== 'idle' ? 'Ngủ gật (quá ' + CFG.staleHours + ' giờ không cập nhật)' : STATE_VN[e.state]);
      row('Công việc', e.task || '—');
      row('Khu vực', ZONE_VN[e.zone] + (e.zone !== e.rawZone && !e.resting ? '' : ''));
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

  function updateSky() {
    const t = saigon(nowMs());
    const hr = hourOverride != null && isFinite(hourOverride) ? hourOverride : t.h + t.mi / 60 + t.s / 3600;
    const c = tintAt(hr);
    const rainBoost = rainOn ? 0.12 : 0;
    const a = Math.min(0.75, c[3] + rainBoost);
    const col = rainOn ? mix(c.slice(0, 3), [90, 100, 150], 0.35) : c.slice(0, 3).map(Math.round);
    scene.tint.setAttribute('fill', 'rgb(' + col.join(',') + ')');
    scene.tint.setAttribute('fill-opacity', a.toFixed(3));
    const night = Math.min(1, c[3] / 0.5 + (rainOn ? 0.2 : 0));
    const dark = Math.min(1, night);
    const r = document.documentElement.style;
    r.setProperty('--glow', Math.max(0.12, Math.min(1, night * 1.05)).toFixed(2));
    r.setProperty('--sky1', 'rgb(' + mix(SKY_DAY[0], SKY_NIGHT[0], dark).join(',') + ')');
    r.setProperty('--sky2', 'rgb(' + mix(SKY_DAY[1], SKY_NIGHT[1], dark).join(',') + ')');
    document.querySelector('meta[name="theme-color"]').setAttribute('content', 'rgb(' + mix(SKY_DAY[0], SKY_NIGHT[0], dark).join(',') + ')');
  }

  function updateClock() {
    const t = saigon(nowMs());
    const ck = $('clock');
    ck.textContent = '';
    const b = h('b', null, pad(t.h) + ':' + pad(t.mi), ck);
    ck.append(' ');
    h('span', 'd', dayPart(t.h), ck);
    ck.append(document.createElement('br'));
    ck.append('Sài Gòn · ' + pad(t.d) + '/' + pad(t.mo));
    const mm = t.mi + t.s / 60;
    scene.clockHands.hh.setAttribute('transform', 'rotate(' + (((t.h % 12) + mm / 60) * 30).toFixed(1) + ')');
    scene.clockHands.mm.setAttribute('transform', 'rotate(' + (mm * 6).toFixed(1) + ')');
  }
  function slowTick() {
    updateClock();
    updateSky();
    applyAgents();
  }
  setInterval(slowTick, 20000);
  setInterval(updateClock, 1000);
  updateClock();

  /* ---------- rain ---------- */
  const rainCv = $('rain');
  const ctx = rainCv.getContext('2d');
  let drops = [];
  let ripples = [];
  function sizeRain() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    rainCv.width = Math.floor(innerWidth * dpr);
    rainCv.height = Math.floor(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(260, Math.floor(innerWidth * innerHeight / 5200));
    drops = [];
    for (let i = 0; i < n; i++) drops.push(newDrop(true));
  }
  function newDrop(initial) {
    return { x: Math.random() * (innerWidth + 120) - 60, y: initial ? Math.random() * innerHeight : -20, l: 10 + Math.random() * 16, v: 520 + Math.random() * 380, a: 0.18 + Math.random() * 0.3 };
  }
  let rainLast = performance.now();
  function rainFrame(t) {
    if (!rainOn) return;
    const dt = Math.min(0.05, (t - rainLast) / 1000);
    rainLast = t;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    for (const d of drops) {
      d.y += d.v * dt; d.x -= d.v * dt * 0.18;
      if (d.y > innerHeight) {
        if (Math.random() < 0.12 && ripples.length < 24) ripples.push({ x: d.x, y: innerHeight - Math.random() * 40, r: 1, a: 0.35 });
        Object.assign(d, newDrop(false));
      }
      ctx.strokeStyle = 'rgba(190,220,255,' + (d.a * 0.8).toFixed(2) + ')';
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + d.l * 0.18, d.y - d.l);
      ctx.stroke();
    }
    ripples = ripples.filter((r) => { r.r += dt * 26; r.a -= dt * 0.5; return r.a > 0; });
    ripples.forEach((r) => {
      ctx.strokeStyle = 'rgba(190,220,255,' + r.a + ')';
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    requestAnimationFrame(rainFrame);
  }
  function setRain(on, persist) {
    rainOn = on;
    document.body.classList.toggle('rain', on);
    const btn = $('rainBtn');
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = 'Mưa: ' + (on ? 'bật' : 'tắt');
    if (persist) { try { localStorage.setItem('kuro-rain', on ? '1' : '0'); } catch (e) { /* ignore */ } }
    if (on) { sizeRain(); rainLast = performance.now(); requestAnimationFrame(rainFrame); }
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
    updateSky();
  }
  window.addEventListener('resize', () => { if (rainOn) sizeRain(); });
  $('rainBtn').addEventListener('click', () => setRain(!rainOn, true));
  let rainPref = null;
  try { rainPref = localStorage.getItem('kuro-rain'); } catch (e) { /* ignore */ }
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rainQs = qs.get('rain');
  const startRain = rainQs != null ? rainQs === '1' : rainPref != null ? rainPref === '1' : !reduce;
  setRain(startRain, false);

  updateSky();
  requestAnimationFrame(frame);
  window.__kuro = { chars, get data() { return data; }, poll };
})();
