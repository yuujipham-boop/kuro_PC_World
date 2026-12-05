/* Kuro PC World - character sprites (PNG/WebP poses with SVG fallback) + cat NPC */
(function () {
  'use strict';
  const R = window.KuroR, G = R.G, P = R.P;
  const CFG = window.KURO_CONFIG;

  const cache = {};
  function loadImg(srcs) {
    const rec = { img: null, ok: false, failed: false };
    const img = new Image();
    let i = 0;
    img.decoding = 'async';
    img.onload = () => { rec.ok = true; rec.img = img; };
    img.onerror = () => {
      i++;
      if (i < srcs.length) img.src = srcs[i]; else rec.failed = true;
    };
    img.src = srcs[0];
    return rec;
  }
  function pose(key, name) {
    const id = key + '-' + name;
    if (!cache[id]) {
      const base = CFG.spriteDir + id;
      cache[id] = loadImg([base + '.webp', base + '.png']);
    }
    return cache[id];
  }
  function fallbackImg(key) {
    const id = 'fb-' + key;
    if (!cache[id]) cache[id] = loadImg([CFG.characters[key].image]);
    return cache[id];
  }
  function iconUrls(key) { return [CFG.spriteDir + key + '-icon.webp', CFG.spriteDir + key + '-icon.png']; }

  const POSES = ['idle', 'work', 'tea', 'think'];

  /* ---------- character actor ---------- */
  function Actor(key, cfg) {
    this.key = key; this.cfg = cfg;
    this.x = 0; this.y = 0; this.px = [0, 0];
    this.walking = false; this.sitting = false; this.state = 'idle'; this.resting = false;
    this.flip = false; this.phase = Math.random() * 6; this.walkT = 0;
    this.box = [0, 0, 0, 0];
    this.pose = 'idle';
    POSES.forEach((p) => pose(key, p));
    fallbackImg(key);
  }
  Actor.prototype.poseName = function () {
    if (this.walking) return 'idle';
    if (this.sitting) return 'tea';
    if (this.state === 'working') return 'work';
    if (this.state === 'thinking') return 'think';
    if (this.state === 'done') return 'idle';
    return this.resting ? 'tea' : 'idle';
  };
  Actor.prototype.update = function (dt, vx, vy) {
    this.phase += dt;
    if (this.walking) {
      this.walkT += dt;
      const sx = (vx - vy);
      if (Math.abs(sx) > 0.05) this.flip = sx < 0;
    }
  };
  Actor.prototype.drawable = function () {
    const want = this.poseName();
    let rec = pose(this.key, want);
    if (rec.ok) { this.pose = want; return { rec, fb: false }; }
    const alt = pose(this.key, this.pose);
    if (alt.ok) return { rec: alt, fb: false };
    for (let i = 0; i < POSES.length; i++) { const r = pose(this.key, POSES[i]); if (r.ok) return { rec: r, fb: false }; }
    const failed = POSES.every((p) => pose(this.key, p).failed);
    const fb = fallbackImg(this.key);
    if (failed && fb.ok) return { rec: fb, fb: true };
    return null;
  };
  Actor.prototype.draw = function (ctx, env) {
    const p = P(this.x, this.y, this.z || 0);
    this.px = p;
    const t = this.phase, c = this.cfg;
    const H = c.displayH;
    const d = this.drawable();
    // soft ground shadow
    const sw = this.sitting ? 22 : 19;
    const g = ctx.createRadialGradient(p[0], p[1] + 1, 1, p[0], p[1] + 1, sw);
    g.addColorStop(0, 'rgba(14,6,34,.5)'); g.addColorStop(1, 'rgba(14,6,34,0)');
    ctx.save(); ctx.translate(p[0], p[1] + 1); ctx.scale(1, 0.42); ctx.translate(-p[0], -p[1] - 1);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1] + 1, sw, 0, 7); ctx.fill(); ctx.restore();
    if (!d) { this.box = [p[0] - 20, p[1] - H, 40, H]; return; }
    const img = d.rec.img;
    const ar = img.naturalWidth / img.naturalHeight;
    const h = d.fb ? H * 1.05 : H, w = h * ar;
    let dy = 0, rot = 0, sy = 1, sx = 1;
    const st = this.walking ? 'walk' : this.sitting ? 'tea' : this.state;
    if (st === 'walk') {
      const ph = this.walkT * 11;
      dy = -Math.abs(Math.sin(ph)) * 4.2; rot = Math.sin(ph) * 0.05;
      sy = 1 + Math.cos(ph * 2) * 0.018; sx = 1 / sy;
    } else if (st === 'working') {
      dy = -Math.abs(Math.sin(t * 9)) * 0.9; rot = Math.sin(t * 4.5) * 0.008;
    } else if (st === 'thinking') {
      rot = Math.sin(t * 1.3) * 0.022; dy = Math.sin(t * 1.3) * -0.8;
    } else if (st === 'tea') {
      const sip = Math.max(0, Math.sin(t * 0.9 - 1.2));
      sy = 1 + Math.sin(t * 1.6) * 0.006; rot = -sip * 0.025; dy = -sip * 1.4;
    } else {
      sy = 1 + Math.sin(t * 2) * 0.01;
    }
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.rotate(rot);
    ctx.scale((this.flip ? -1 : 1) * sx, sy);
    ctx.drawImage(img, -w / 2 + (c.nudge || 0) * (this.flip ? -1 : 1), -h + dy, w, h);
    ctx.restore();
    this.box = [p[0] - w * 0.4, p[1] - h, w * 0.8, h + 4];
    // sleepy zzz while resting in the cafe
    if (this.sitting && this.resting) {
      ctx.save();
      ctx.font = '800 11px "Trebuchet MS", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
      for (let i = 0; i < 3; i++) {
        const q = ((t * 0.32 + i / 3) % 1);
        ctx.globalAlpha = Math.sin(q * Math.PI);
        ctx.strokeStyle = '#5a4aa0'; ctx.fillStyle = '#fff';
        const zx = p[0] + 16 + q * 14, zy = p[1] - h - 2 - q * 22, s = i === 1 ? 1.2 : 0.95;
        ctx.save(); ctx.translate(zx, zy); ctx.scale(s, s); ctx.strokeText('z', 0, 0); ctx.fillText('z', 0, 0); ctx.restore();
      }
      ctx.restore();
    }
    // cup prop for the vector fallback only
    if (d.fb && this.sitting) {
      const cx = p[0] + 15 * (this.flip ? -1 : 1), cy = p[1] - H * 0.28;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = R.OUT; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx - 5, cy - 6); ctx.lineTo(cx - 4, cy - 1); ctx.quadraticCurveTo(cx, cy + 2.5, cx + 4, cy - 1); ctx.lineTo(cx + 5, cy - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  };
  Actor.prototype.emit = function (ctx, env) {
    if (this.key !== 'yuki' || !this.px) return;
    const f = 0.07 + 0.3 * env.k;
    const hh = this.cfg.displayH;
    R.glow(this.px[0] + (this.flip ? 4 : -4), this.px[1] - hh * 0.62, 24, '#3de8ff', f * 0.55);
  };
  Actor.prototype.hit = function (wx, wy) {
    const b = this.box;
    return wx >= b[0] && wx <= b[0] + b[2] && wy >= b[1] && wy <= b[1] + b[3];
  };
  Actor.prototype.headTop = function () { return this.px[1] - this.cfg.displayH - 4; };

  /* ---------- cat NPC ---------- */
  function Cat() {
    this.x = 11.6; this.y = 9.6; this.px = [0, 0];
    this.mode = 'nap'; this.timer = 25; this.path = []; this.flip = false; this.phase = 0; this.walkT = 0;
    this.sleep = 1;
  }
  Cat.prototype.draw = function (ctx, env) {
    const p = P(this.x, this.y, 0), t = this.phase;
    this.px = p;
    const C = ctx, fl = this.flip ? -1 : 1;
    C.save(); C.translate(p[0], p[1]);
    C.save(); C.scale(1, 0.4); C.fillStyle = 'rgba(14,6,34,.35)'; C.beginPath(); C.arc(0, 0, 11, 0, 7); C.fill(); C.restore();
    C.scale(fl, 1);
    const ink = '#0b0912', body = '#17141f', sheen = 'rgba(160,140,255,.35)';
    if (this.mode === 'nap') {
      const br = Math.sin(t * 1.8) * 0.5;
      C.fillStyle = body; C.strokeStyle = ink; C.lineWidth = 1;
      C.beginPath(); C.ellipse(0, -5, 11, 6.4 + br * 0.5, 0, 0, 7); C.fill(); C.stroke();
      C.beginPath(); C.ellipse(-4, -7.5, 5, 2, -0.2, 0, 7); C.fillStyle = sheen; C.fill();
      C.beginPath(); C.arc(8, -6, 5.2, 0, 7); C.fillStyle = body; C.fill(); C.stroke();
      C.beginPath(); C.moveTo(5, -10); C.lineTo(5.6, -15); C.lineTo(9, -11); C.moveTo(10, -10.5); C.lineTo(12.6, -14); C.lineTo(12.6, -8.5); C.fill(); C.stroke();
      C.strokeStyle = '#ffd36b'; C.lineWidth = 1; C.beginPath(); C.moveTo(8, -6.4); C.lineTo(10.4, -6.4); C.stroke();
      C.strokeStyle = body; C.lineWidth = 3.2; C.lineCap = 'round'; C.beginPath(); C.moveTo(-10, -4); C.quadraticCurveTo(-14, 1, -4, 1.4); C.stroke();
      C.restore();
      C.save(); C.font = '800 9px "Trebuchet MS", Arial, sans-serif'; C.textAlign = 'center'; C.lineWidth = 2; C.lineJoin = 'round';
      for (let i = 0; i < 2; i++) {
        const q = ((t * 0.3 + i / 2) % 1); C.globalAlpha = Math.sin(q * Math.PI) * 0.95;
        C.strokeStyle = '#5a4aa0'; C.fillStyle = '#fff'; C.strokeText('z', p[0] + 8 + q * 8, p[1] - 14 - q * 14); C.fillText('z', p[0] + 8 + q * 8, p[1] - 14 - q * 14);
      }
      C.restore();
      return;
    }
    const walking = this.mode === 'walk';
    const ph = this.walkT * 12, bob = walking ? Math.abs(Math.sin(ph)) * 1.2 : 0;
    // tail
    C.strokeStyle = body; C.lineWidth = 3; C.lineCap = 'round';
    C.beginPath(); C.moveTo(-9, -8 - bob); C.quadraticCurveTo(-16, -14 + Math.sin(t * 3) * 3, -13 + Math.sin(t * 3) * 2, -22); C.stroke();
    // back legs / front legs
    C.strokeStyle = ink; C.lineWidth = 3.4;
    const sw = walking ? Math.sin(ph) * 3 : 0;
    C.beginPath(); C.moveTo(-6, -5); C.lineTo(-6 + sw, 0); C.moveTo(6, -5); C.lineTo(6 - sw, 0); C.moveTo(-3, -5); C.lineTo(-3 - sw, 0); C.moveTo(3, -5); C.lineTo(3 + sw, 0); C.stroke();
    C.fillStyle = body; C.lineWidth = 1;
    C.beginPath(); C.ellipse(0, -9 - bob, 10, 5.6, 0, 0, 7); C.fill(); C.stroke();
    C.beginPath(); C.ellipse(-2, -11 - bob, 6, 1.8, 0, 0, 7); C.fillStyle = sheen; C.fill();
    // head
    C.fillStyle = body; C.beginPath(); C.arc(9, -14 - bob, 5.4, 0, 7); C.fill(); C.stroke();
    C.beginPath(); C.moveTo(5.6, -18 - bob); C.lineTo(6, -23 - bob); C.lineTo(9.6, -19.4 - bob); C.moveTo(10.4, -19 - bob); C.lineTo(13.4, -22.5 - bob); C.lineTo(13.4, -17 - bob); C.fill(); C.stroke();
    C.fillStyle = '#ffd36b'; C.beginPath(); C.ellipse(10.4, -14.6 - bob, 1.3, 1.6, 0, 0, 7); C.fill();
    C.fillStyle = '#000'; C.fillRect(10.2, -15.6 - bob, 0.8, 2);
    C.restore();
  };
  Cat.prototype.update = function (dt, env, hooks) {
    this.phase += dt;
    if (this.mode === 'walk' && this.path.length) {
      this.walkT += dt;
      let step = 1.5 * dt;
      while (step > 0 && this.path.length) {
        const q = this.path[0], dx = q[0] - this.x, dy = q[1] - this.y, dist = Math.hypot(dx, dy);
        if (dist < 1e-4) { this.path.shift(); continue; }
        if (Math.abs(dx - dy) > 0.02) this.flip = (dx - dy) < 0;
        if (dist <= step) { this.x = q[0]; this.y = q[1]; this.path.shift(); step -= dist; }
        else { this.x += dx / dist * step; this.y += dy / dist * step; step = 0; }
      }
      if (!this.path.length) { this.mode = this.nextMode || 'sit'; this.timer = this.mode === 'nap' ? 30 + Math.random() * 30 : 4 + Math.random() * 5; }
      return;
    }
    this.timer -= dt;
    if (this.timer <= 0) {
      const r = Math.random();
      let target, next;
      if (r < 0.4) { target = [11.6, 9.6]; next = 'nap'; }
      else {
        const pts = hooks.wander;
        target = pts[Math.floor(Math.random() * pts.length)]; next = 'sit';
      }
      const path = hooks.findPath([Math.floor(this.x), Math.floor(this.y)], [Math.floor(target[0]), Math.floor(target[1])]);
      this.path = path.slice(1).map((c) => [c[0] + 0.5, c[1] + 0.5]);
      this.path.push([target[0], target[1]]);
      this.mode = 'walk'; this.nextMode = next;
    }
  };
  Cat.prototype.hit = function (wx, wy) { const p = this.px; return Math.abs(wx - p[0]) < 16 && wy > p[1] - 26 && wy < p[1] + 4; };

  window.KuroSprites = { Actor, Cat, iconUrls, pose, fallbackImg };
})();
