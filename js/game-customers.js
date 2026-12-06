/* Kuro PC World - customers: procedural chibi sprites, queue slots, patience, DOM request bubbles */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const D = KG.data;
  const R = window.KuroR, W = window.KuroWorld;
  const { rnd, pick } = KG;
  const h = (tag, cls, text, parent) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };

  const QUEUE = [[12.4, 5.5], [13.7, 5.5], [11.1, 5.5], [15.0, 5.6], [12.7, 6.75], [14.1, 6.75], [10.9, 6.8], [15.6, 6.9]];
  const MOCHI_AT = [12.3, 2.35];
  let uid = 1;

  const C = (KG.cust = { list: [], app: null, mochi: null, QUEUE, MOCHI_AT });

  /* ---------- sprite ---------- */
  function drawChibi(ctx, c, t) {
    const p = R.P(c.x, c.y, c.z || 0);
    c.px = p;
    const L = c.look, s = L.scale;
    const walk = c.walking ? Math.sin(c.cycle * Math.PI * 2) : 0;
    const bob = c.walking ? Math.abs(Math.sin(c.cycle * Math.PI * 2)) * 1.8 : Math.sin(t * 2 + c.id) * 0.5;
    const OUT = 'rgba(30,12,50,.75)';
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.scale(s, s);
    // shadow
    ctx.save(); ctx.scale(1, 0.4); ctx.fillStyle = 'rgba(14,6,34,.38)'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill(); ctx.restore();
    const lw = 1.3;
    ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.lineJoin = 'round';
    // legs
    [-1, 1].forEach((d) => {
      const sw = walk * d * 4;
      ctx.fillStyle = L.pants;
      ctx.beginPath(); ctx.rect(d * 4 - 2.4 + sw * 0.4, -15 - bob * 0.3, 4.8, 13 + Math.max(0, -sw) * 0.3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2a2147';
      ctx.beginPath(); ctx.ellipse(d * 4 + sw * 0.7, -1.5, 3.6, 2.2, 0, 0, 7); ctx.fill(); ctx.stroke();
    });
    // back hair (long)
    const hy = -47 - bob;
    ctx.fillStyle = L.hair;
    if (L.style === 'long' || L.style === 'bun') {
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-13.5, hy - 2, 27, 30, 10) : ctx.rect(-13.5, hy - 2, 27, 30); ctx.fill(); ctx.stroke();
    }
    if (L.style === 'twin') {
      [-1, 1].forEach((d) => { ctx.beginPath(); ctx.ellipse(d * 15, hy + 8 + Math.sin(t * 3 + d) * 0.8, 4.2, 10, d * 0.15, 0, 7); ctx.fill(); ctx.stroke(); });
    }
    // body / shirt
    ctx.fillStyle = L.shirt;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-9.5, -36 - bob, 19, 23, 6) : ctx.rect(-9.5, -36 - bob, 19, 23); ctx.fill(); ctx.stroke();
    if (L.apron) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.rect(-6, -30 - bob, 12, 17); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff9bb9'; ctx.fillRect(-4.2, -33 - bob, 8.4, 2.4); }
    // arms
    [-1, 1].forEach((d) => {
      const sw = walk * -d * 3.5;
      ctx.fillStyle = L.shirt;
      ctx.beginPath(); ctx.ellipse(d * 11.2 + sw * 0.3, -27 - bob + (c.state === 'serve' && d === 1 ? -4 + Math.sin(t * 5) * 2 : 0), 3.2, 7, d * 0.12, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = L.skin;
      ctx.beginPath(); ctx.arc(d * 11.4 + sw * 0.5, -20 - bob + (c.state === 'serve' && d === 1 ? -4 : 0), 2.5, 0, 7); ctx.fill();
    });
    if (L.bag) { ctx.fillStyle = L.bag; ctx.beginPath(); ctx.rect(5, -26 - bob, 9, 9); ctx.fill(); ctx.stroke(); }
    // head
    ctx.fillStyle = L.skin;
    ctx.beginPath(); ctx.ellipse(0, hy + 1, 13.5, 13, 0, 0, 7); ctx.fill(); ctx.stroke();
    // hair top + bangs
    ctx.fillStyle = L.hair;
    ctx.beginPath(); ctx.ellipse(0, hy - 3.5, 14, 10.5, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-13, hy - 3); ctx.quadraticCurveTo(-8, hy + 5, -3, hy - 2); ctx.quadraticCurveTo(3, hy + 4, 7, hy - 2); ctx.quadraticCurveTo(11, hy + 3, 13, hy - 3); ctx.lineTo(13, hy - 6); ctx.lineTo(-13, hy - 6); ctx.closePath(); ctx.fill();
    if (L.style === 'bun') { ctx.beginPath(); ctx.arc(0, hy - 16, 5.5, 0, 7); ctx.fill(); ctx.stroke(); }
    if (L.style === 'catears') { [-1, 1].forEach((d) => { ctx.beginPath(); ctx.moveTo(d * 4, hy - 12); ctx.lineTo(d * 12, hy - 22); ctx.lineTo(d * 13.5, hy - 7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffb4cf'; ctx.beginPath(); ctx.moveTo(d * 7, hy - 11); ctx.lineTo(d * 11.4, hy - 18); ctx.lineTo(d * 12, hy - 9); ctx.closePath(); ctx.fill(); ctx.fillStyle = L.hair; }); }
    if (L.style === 'cap') {
      ctx.fillStyle = L.cap; ctx.beginPath(); ctx.ellipse(0, hy - 6, 14.5, 9, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(7, hy - 5.5, 10, 2.8, 0.05, 0, 7); ctx.fill(); ctx.stroke();
    }
    if (L.style === 'beanie') {
      ctx.fillStyle = L.cap; ctx.beginPath(); ctx.ellipse(0, hy - 6, 14.6, 10, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillRect(-14.4, hy - 7, 28.8, 4.5); ctx.strokeRect(-14.4, hy - 7, 28.8, 4.5); ctx.beginPath(); ctx.arc(0, hy - 16.5, 3.2, 0, 7); ctx.fill(); ctx.stroke();
    }
    // face
    const m = c.mood;
    const ey = hy + 2.2;
    ctx.fillStyle = '#2a1d3e';
    const blink = (t * 0.7 + c.id * 1.7) % 4 > 3.85;
    [-1, 1].forEach((d) => {
      if (m === 'happy' || blink) { ctx.strokeStyle = '#2a1d3e'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(d * 5.2, ey + 0.8, 2.3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      else {
        ctx.beginPath(); ctx.ellipse(d * 5.2, ey, 2.1, m === 'angry' ? 2.2 : 3.2, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(d * 5.2 - 0.7, ey - 1, 0.9, 0, 7); ctx.fill(); ctx.fillStyle = '#2a1d3e';
      }
      if (m === 'angry') { ctx.strokeStyle = '#2a1d3e'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(d * 8.2, ey - 5.6); ctx.lineTo(d * 2.6, ey - 3.4); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,110,140,.45)'; ctx.beginPath(); ctx.ellipse(d * 8.4, ey + 4.2, 2.6, 1.6, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#2a1d3e';
    });
    ctx.strokeStyle = '#7a3a4a'; ctx.lineWidth = 1.3; ctx.beginPath();
    if (m === 'happy') { ctx.arc(0, ey + 4.6, 2.6, 0.15, Math.PI - 0.15); }
    else if (m === 'angry' || m === 'worried') { ctx.arc(0, ey + 8.2, 2.4, Math.PI * 1.15, Math.PI * 1.85); }
    else { ctx.moveTo(-1.8, ey + 6.4); ctx.lineTo(1.8, ey + 6.4); }
    ctx.stroke();
    if (L.glasses) { ctx.strokeStyle = '#4a3a6a'; ctx.lineWidth = 1.2; [-1, 1].forEach((d) => { ctx.beginPath(); ctx.arc(d * 5.2, ey, 4.4, 0, 7); ctx.stroke(); }); ctx.beginPath(); ctx.moveTo(-0.9, ey); ctx.lineTo(0.9, ey); ctx.stroke(); }
    if (m === 'worried' && c.state === 'wait') { ctx.fillStyle = '#8fd8ff'; ctx.beginPath(); ctx.moveTo(13, hy - 6); ctx.quadraticCurveTo(17, hy - 1, 13, hy + 1); ctx.quadraticCurveTo(9, hy - 1, 13, hy - 6); ctx.fill(); }
    if (c.vip) {
      ctx.fillStyle = '#ffd36b'; ctx.strokeStyle = OUT; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-7, hy - 17); ctx.lineTo(-7, hy - 23); ctx.lineTo(-3.5, hy - 19.5); ctx.lineTo(0, hy - 25); ctx.lineTo(3.5, hy - 19.5); ctx.lineTo(7, hy - 23); ctx.lineTo(7, hy - 17); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    const hs = 66 * s;
    c.box = [p[0] - 17, p[1] - hs - 8, 34, hs + 12];
  }

  function makeLook(persona) {
    const style = pick(persona.hair);
    return {
      skin: pick(D.SKIN), hair: pick(D.HAIR), style, shirt: pick(D.SHIRT), pants: pick(D.PANTS), cap: pick(D.SHIRT),
      bag: Math.random() < 0.35 ? pick(D.SHIRT) : null, glasses: Math.random() < 0.2, scale: rnd(0.9, 1.04)
    };
  }

  /* ---------- customer class ---------- */
  function Customer(persona, order, vip) {
    this.id = uid++;
    this.persona = persona; this.order = order; this.vip = !!vip;
    this.name = pick(D.NAMES);
    this.look = makeLook(persona);
    if (vip) { this.look.style = 'bun'; this.look.shirt = '#2a2147'; this.look.glasses = true; this.look.hair = '#ece7f2'; }
    this.x = W.SPAWN[0]; this.y = W.SPAWN[1]; this.z = 0; this.px = [0, 0];
    this.path = []; this.walking = false; this.cycle = Math.random(); this.flip = false;
    const base = rnd(D.DAY.patience[0], D.DAY.patience[1]) * 60 * (1 + KG.fx('patience')) * (vip ? 1.5 : 1);
    this.maxPatience = base; this.patience = base;
    this.state = 'enter'; this.mood = 'neutral'; this.slot = -1; this.job = null;
    this.say = null; this.sayUntil = 0; this.age = 0; this.box = [0, 0, 0, 0];
    this.gname = persona.label.charAt(0).toUpperCase() + persona.label.slice(1) + ' ' + this.name;
    this.x0 = this.x;
    this.makeBubble();
  }
  Customer.prototype.draw = function (ctx, env) { drawChibi(ctx, this, env.t); };
  Customer.prototype.hit = function (wx, wy) { const b = this.box; return wx >= b[0] && wx <= b[0] + b[2] && wy >= b[1] && wy <= b[1] + b[3]; };
  Customer.prototype.walkTo = function (tx, ty) {
    const cells = C.app.findPath([Math.floor(this.x), Math.floor(this.y)], [Math.floor(tx), Math.floor(ty)]);
    this.path = cells.slice(1).map((c) => [c[0] + 0.5, c[1] + 0.5]);
    this.path.push([tx, ty]);
  };
  Customer.prototype.makeBubble = function () {
    const b = h('div', 'cbub', null, C.app.bubblesEl);
    this.bub = b;
    this.bTag = h('span', 'cb-tag', '', b);
    this.bText = h('span', 'cb-text', '', b);
    const bar = h('span', 'cb-bar', null, b);
    this.bFill = h('i', null, null, bar);
    this.bWho = h('span', 'cb-who', '', b);
    b.addEventListener('click', (e) => { e.stopPropagation(); if (C.onTap) C.onTap(this); });
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.dirty = true; this.bw = 0; this.bh = 0;
  };
  Customer.prototype.refresh = function () {
    const o = this.order, info = D.TYPE_INFO[o.type] || D.TYPE_INFO.build;
    const b = this.bub;
    let cls = 'cbub ' + this.state + (this.vip ? ' vip' : '');
    b.style.setProperty('--c', info.color);
    this.bTag.textContent = (this.vip ? 'VIP · ' : '') + (o.tag || info.tag);
    if (this.state === 'serve' && this.job) {
      const j = this.job;
      this.bText.textContent = j.state === 'queued' ? 'Xếp hàng chờ ' + KG.workerName(j.who) : j.state === 'pending' ? 'Chờ Onii-sama' : KG.workerName(j.who) + ' đang làm';
      this.bWho.textContent = '';
    } else if (this.state === 'done') {
      this.bText.textContent = this.say || 'Cảm ơn!';
    } else if (this.state === 'leave') {
      this.bText.textContent = this.say || '';
      if (!this.say) cls += ' hidden';
    } else {
      this.bText.textContent = o.title;
    }
    b.className = cls;
    this.bw = 0;
    this.dirty = false;
  };

  /* ---------- manager ---------- */
  C.init = function (app) { C.app = app; };
  C.freeSlot = () => {
    const used = new Set(C.list.filter((c) => c.slot >= 0 && c.state !== 'leave').map((c) => c.slot));
    for (let i = 0; i < QUEUE.length; i++) if (!used.has(i)) return i;
    return -1;
  };
  C.count = () => C.list.filter((c) => c.state !== 'leave').length;
  C.spawn = function (opts) {
    opts = opts || {};
    if (KG.regulars && KG.regulars.wrapSpawn) opts = KG.regulars.wrapSpawn(opts);
    const slot = C.freeSlot();
    if (slot < 0) return null;
    const persona = opts.persona || pick(D.PERSONAS);
    let order = opts.order;
    if (!order && KG.city && KG.city.rollStockOrder) order = KG.city.rollStockOrder();
    if (!order) order = KG.genOrder(persona);
    const c = new Customer(persona, order, opts.vip);
    if (opts.gname) c.gname = opts.gname;
    if (opts.name) c.name = opts.name;
    if (opts.patienceMul && opts.patienceMul !== 1) { c.maxPatience *= opts.patienceMul; c.patience = c.maxPatience; }
    c.slot = slot;
    c.walkTo(QUEUE[slot][0], QUEUE[slot][1]);
    C.list.push(c);
    KG.sfx('bell');
    return c;
  };
  C.leave = function (c, say) {
    if (c.state === 'leave') return;
    c.state = 'leave'; c.slot = -1; c.job = null;
    c.say = say || null; c.sayUntil = performance.now() + 2200; c.dirty = true;
    c.walkTo(W.SPAWN[0], W.SPAWN[1] + 0.2);
  };
  C.snapshot = function () {
    return C.list.filter((c) => c.state === 'wait' || c.state === 'enter' || (c.state === 'serve' && c.job)).map((c) => {
      const j = c.job && c.job.state !== 'pending' ? c.job : null;
      const wait = c.state !== 'serve' || !j;
      return {
        persona: D.PERSONAS.indexOf(c.persona), order: c.order.problem ? Object.assign({}, c.order, { problem: undefined }) : c.order, vip: c.vip, name: c.name, look: c.look,
        patience: c.patience, maxPatience: c.maxPatience, slot: c.slot, wait,
        job: wait ? null : { who: j.who, kind: j.kind, dur: j.dur, prog: j.prog, sayAt: j.sayAt }
      };
    });
  };
  C.restore = function (list) {
    const jobs = [];
    (list || []).forEach((r) => {
      const persona = D.PERSONAS[r.persona] || D.PERSONAS[0];
      if (r.order && r.order.type === 'repair') {
        const cs = D.REPAIR.get(r.order.caseId);
        if (cs) r.order.problem = cs; else r.order = KG.genOrderOf('repair', persona);
      }
      const c = new Customer(persona, r.order, r.vip);
      c.name = r.name; c.look = r.look; c.gname = persona.label.charAt(0).toUpperCase() + persona.label.slice(1) + ' ' + r.name;
      c.patience = r.patience; c.maxPatience = r.maxPatience;
      const slot = r.slot >= 0 && r.slot < QUEUE.length && !C.list.some((o) => o.slot === r.slot) ? r.slot : C.freeSlot();
      if (slot < 0) { c.bub.remove(); return; }
      c.slot = slot; c.x = QUEUE[slot][0]; c.y = QUEUE[slot][1]; c.path = []; c.state = 'wait'; c.dirty = true;
      if (r.job) {
        c.state = 'serve';
        const job = { id: KG.jobs.seq++, cust: c, who: r.job.who, kind: r.job.kind, dur: r.job.dur, prog: r.job.prog, state: 'queued', t: 0, sayAt: r.job.sayAt };
        c.job = job; jobs.push(job);
      }
      C.list.push(c);
    });
    return jobs;
  };
  C.remove = function (c) { c.bub.remove(); C.list = C.list.filter((x) => x !== c); };
  C.clear = function () { C.list.slice().forEach((c) => c.bub.remove()); C.list = []; };

  C.update = function (dtw, dtg) {
    const now = performance.now();
    C.list.slice().forEach((c) => {
      // walking
      if (c.path.length) {
        c.walking = true;
        let step = 1.35 * dtw;
        const x0 = c.x, y0 = c.y;
        while (step > 0 && c.path.length) {
          const [tx, ty] = c.path[0], dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
          if (d <= step) { c.x = tx; c.y = ty; c.path.shift(); step -= d; } else { c.x += dx / d * step; c.y += dy / d * step; step = 0; }
        }
        const a = R.P(x0, y0, 0), b = R.P(c.x, c.y, 0);
        c.cycle += Math.hypot(b[0] - a[0], b[1] - a[1]) / 36;
        if (!c.path.length) {
          c.walking = false;
          if (c.state === 'enter') { c.state = 'wait'; c.dirty = true; }
          else if (c.state === 'leave') { C.remove(c); return; }
        }
      } else if (c.state === 'enter') { c.state = 'wait'; c.dirty = true; }
      c.z = W.zAt(c.x, c.y);
      // patience
      if (c.state === 'wait' && !KG.isPaused()) {
        c.patience -= dtg;
        const f = c.patience / c.maxPatience;
        const mood = f < 0.28 ? 'angry' : f < 0.55 ? 'worried' : 'neutral';
        if (mood !== c.mood) c.mood = mood;
        if (c.patience <= 0) { KG.flow.customerLost(c); return; }
      } else if (c.state === 'serve') c.mood = 'happy';
      else if (c.state === 'done') c.mood = 'happy';
      if (c.say && c.sayUntil && now > c.sayUntil && c.state === 'leave') { c.say = null; c.bub.classList.add('hidden'); }
      if (c.dirty) c.refresh();
      // bar fill
      let fill = 1, col = '#7dffb0';
      if (c.state === 'wait') { fill = Math.max(0, c.patience / c.maxPatience); col = fill > 0.55 ? '#7dffb0' : fill > 0.28 ? '#ffd36b' : '#ff6a6a'; }
      else if (c.state === 'serve' && c.job) { fill = c.job.state === 'pending' ? 0 : Math.min(1, c.job.prog || 0); col = '#3de8ff'; }
      else if (c.state === 'done') { fill = 1; col = '#ffd36b'; }
      if (c.lastFill !== Math.round(fill * 200) || c.lastCol !== col) { c.lastFill = Math.round(fill * 200); c.lastCol = col; c.bFill.style.width = (fill * 100).toFixed(1) + '%'; c.bFill.style.background = col; }
    });
    if (C.mochi) { /* static */ }
  };

  /* Mochi (hired cashier) is a staff NPC drawn with the same sprite */
  const mochiLook = { skin: '#ffe3d0', hair: '#ffb4cf', style: 'catears', shirt: '#ff9bb9', pants: '#47506e', cap: '#fff', bag: null, glasses: false, scale: 0.98, apron: true };
  C.mochi = { id: 99, x: MOCHI_AT[0], y: MOCHI_AT[1], z: 0, look: mochiLook, cycle: 0, walking: false, state: 'staff', mood: 'happy', px: [0, 0], box: [0, 0, 0, 0], gname: 'Mochi', staff: true };
  C.mochi.draw = function (ctx, env) { drawChibi(ctx, this, env.t); };
  C.mochi.hit = Customer.prototype.hit;

  C.drawables = function () {
    const a = C.list.slice();
    if (KG.has('hire_mochi')) a.push(C.mochi);
    return a;
  };

  C.pick = function (wx, wy) {
    const out = [];
    C.list.forEach((c) => { if (c.state !== 'leave' && c.px && c.hit(wx, wy)) out.push({ type: 'customer', obj: c, y: c.px[1] }); });
    if (KG.has('hire_mochi') && C.mochi.px && C.mochi.hit(wx, wy)) out.push({ type: 'staff', obj: C.mochi, y: C.mochi.px[1] });
    return out;
  };

  /* ---------- overlay layout (called every frame) ---------- */
  C.place = function () {
    const a = C.app, ws = a.wrapSize(), sc = a.scale(), cw = ws.w, chh = ws.h;
    const items = [];
    const bw = Math.round(Math.max(80, Math.min(112, cw * 0.23)));
    C.list.forEach((c) => {
      if (!c.px || !c.px[0]) return;
      const b = c.bub;
      if (c.bwSet !== bw) { c.bwSet = bw; b.style.setProperty('--bw', bw + 'px'); c.bw = 0; }
      if (!c.bw) { c.bw = b.offsetWidth; c.bh = b.offsetHeight; }
      const top = c.px[1] - 82 * c.look.scale;
      const s = a.toScreen(c.px[0], top);
      items.push({ c, ax: s[0], left: s[0], bottom: s[1] - 4 });
    });
    const half = (o) => o.c.bw / 2;
    items.forEach((o) => { o.left = Math.max(half(o) + 3, Math.min(cw - half(o) - 3, o.ax)); });
    items.sort((p, q) => p.left - q.left);
    for (let i = 0; i < items.length; i++) {
      for (let j = 0; j < i; j++) {
        const A = items[j], B = items[i];
        const ox = (half(A) + half(B) + 3) - Math.abs(B.left - A.left);
        if (ox > 0 && Math.abs(A.bottom - B.bottom) < Math.max(A.c.bh, B.c.bh) + 3) B.bottom = A.bottom - A.c.bh - 5;
      }
    }
    items.forEach((o) => {
      const bottom = Math.max(o.c.bh + 3, Math.min(chh - 6, o.bottom));
      o.c.bub.style.transform = 'translate(' + (o.left - o.c.bw / 2).toFixed(1) + 'px,' + (bottom - o.c.bh).toFixed(1) + 'px)';
      o.c.bub.style.setProperty('--tail', Math.max(-o.c.bw / 2 + 10, Math.min(o.c.bw / 2 - 10, o.ax - o.left)).toFixed(1) + 'px');
    });
  };
  C.setVisible = function (on) { C.list.forEach((c) => { c.bub.style.display = on ? '' : 'none'; }); C.visible = on; };
})();
