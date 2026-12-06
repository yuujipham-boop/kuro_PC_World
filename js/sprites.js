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

  /* ---------- sprites v2: expression + walk atlas ---------- */
  const V2 = CFG.v2;
  const atlases = {};
  function atlas(key) {
    if (!atlases[key]) {
      const base = V2.dir + key;
      atlases[key] = loadImg([base + '.webp', base + '.png']);
    }
    return atlases[key];
  }
  const atlasesHi = {};
  function atlasHi(key) {
    if (!atlasesHi[key]) atlasesHi[key] = loadImg([V2.dir + key + '@2x.webp']);
    return atlasesHi[key];
  }
  const sleepPose = {};
  function sleepImg(key) {
    if (!sleepPose[key]) sleepPose[key] = loadImg(['assets/sprites-v2/sleep/' + key + '.png']);
    return sleepPose[key];
  }
  const IDX = {};
  V2.names.forEach((n, i) => { IDX[n] = i; });
  const BREATH = [1, 2, 3, 4, 3, 2].map((n) => 'breath' + n);
  const rnd = (a, b) => a + Math.random() * (b - a);

  const MOODS = {
    working: [['focus', 6, 4, 8], ['happy', 1.6, 1.4, 2.2], ['pout', 0.4, 1.2, 1.8], ['embarrassed', 0.3, 1.2, 1.8]],
    thinking: [['focus', 5, 3, 6], ['surprised', 1.8, 1.0, 1.6], ['embarrassed', 0.3, 1.2, 1.8]],
    done: [['laugh', 3, 2, 3.2], ['happy', 3, 2.5, 4], ['embarrassed', 0.6, 1.5, 2.2]],
    idle: [['idle', 3, 3, 6], ['happy', 3, 3, 5], ['sleepy', 2, 4, 7], ['embarrassed', 0.4, 1.4, 2], ['pout', 0.4, 1.4, 2]],
    stale: [['sleepy', 6, 5, 9], ['idle', 2, 2, 4]]
  };
  const PERSONALITY = { kuro: { pout: 2.5, embarrassed: 1 }, yuki: { pout: 0.3, embarrassed: 2.2 } };

  /* ---------- character actor ---------- */
  function Actor(key, cfg) {
    this.key = key; this.cfg = cfg;
    this.x = 0; this.y = 0; this.px = [0, 0];
    this.walking = false; this.sitting = false; this.state = 'idle'; this.resting = false; this.stale = false;
    this.flip = false; this.phase = Math.random() * 6; this.walkT = 0; this.cycle = 0; this.wasWalking = false;
    this.box = [0, 0, 0, 0];
    this.pose = 'idle';
    this.moodKey = ''; this.mood = { n: 'idle', until: 0 }; this.override = null; this.fx = []; this.bounceAt = -9;
    this.blinkAt = this.phase + rnd(2, 5); this.nextSpeak = this.phase + rnd(5, 10); this.blinkEnd = 0; this.talkUntil = 0;
    this.frameName = 'idle';
    atlas(key);
    sleepImg(key);
    ['idle', 'tea', 'work', 'think'].forEach((p) => pose(key, p));
    fallbackImg(key);
  }
  Actor.prototype.speak = function (sec) { this.talkUntil = this.phase + sec; };
    Actor.prototype.react = function (expr, sec, fx) {
      this.override = { n: expr, until: this.phase + sec };
      this.bounceAt = this.phase;
      this.blinkAt = this.phase + sec;
      (fx || []).forEach((k, i) => this.fx.push({ k, t0: this.phase + i * 0.18, x: (i - (fx.length - 1) / 2) * 12 + rnd(-4, 4) }));
    };
  Actor.prototype.v2 = function () {
    const a = atlas(this.key);
    return a.ok ? a.img : null;
  };
  Actor.prototype.nextMood = function () {
    const k = this.stale ? 'stale' : this.state;
    const pers = PERSONALITY[this.key] || {};
    const opts = (MOODS[k] || MOODS.idle).filter((o) => o[0] !== this.mood.n || this.mood.until === 0);
    const ws = opts.map((o) => o[1] * (pers[o[0]] || 1));
    let r = Math.random() * ws.reduce((a, b) => a + b, 0), pick = opts[0];
    for (let i = 0; i < opts.length; i++) { r -= ws[i]; if (r <= 0) { pick = opts[i]; break; } }
    this.mood = { n: pick[0], until: this.phase + rnd(pick[2], pick[3]) };
  };
  Actor.prototype.update = function (dt, vx, vy, moved) {
    this.phase += dt;
    if (this.lying) {
      this.walking = false;
      this.mood = { n: 'sleepy', until: this.phase + 60 };
      this.wasWalking = false;
      return;
    }
    const key = this.state + (this.stale ? '!' : '');
    if (key !== this.moodKey) { this.moodKey = key; this.mood = { n: '', until: 0 }; this.nextMood(); }
    else if (this.phase >= this.mood.until) this.nextMood();
    if (this.walking) {
      if (!this.wasWalking) this.cycle = 0;
      this.walkT += dt;
      this.cycle += (moved || 0) / (this.cfg.strideCyclePx * V2.scale);
      const sx = (vx - vy);
      if (Math.abs(sx) > 0.05) this.flip = sx < 0;
    }
    if (!this.walking && this.phase >= this.nextSpeak) { this.speak(rnd(1.6, 2.6)); this.nextSpeak = this.phase + rnd(10, 20); }
    this.wasWalking = this.walking;
  };
  Actor.prototype.chooseFrame = function () {
    const t = this.phase;
    if (this.lying) return 'sleepy';
    if (this.walking) return 'walk' + (Math.floor((this.cycle % 1 + 1) % 1 * V2.walkFrames) + 1);
    const e = this.override && t < this.override.until ? this.override.n : this.mood.n;
    if (t >= this.blinkAt) { this.blinkEnd = t + 0.14; this.blinkAt = t + rnd(3, 6); }
    const closed = e === 'sleepy' || e === 'laugh';
    if (t < this.blinkEnd && !closed) return 'blink';
    if (t < this.talkUntil && e !== 'sleepy' && Math.floor(t * 5.5) % 2 === 0) return 'talk';
    if (e === 'idle') return BREATH[Math.floor(t * V2.breathFps) % BREATH.length];
    return e;
  };
  Actor.prototype.shadow = function (ctx, p, sw) {
    const g = ctx.createRadialGradient(p[0], p[1] + 1, 1, p[0], p[1] + 1, sw);
    g.addColorStop(0, 'rgba(14,6,34,.5)'); g.addColorStop(1, 'rgba(14,6,34,0)');
    ctx.save(); ctx.translate(p[0], p[1] + 1); ctx.scale(1, 0.42); ctx.translate(-p[0], -p[1] - 1);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1] + 1, sw, 0, 7); ctx.fill(); ctx.restore();
  };
  Actor.prototype.zzz = function (ctx, p, h, t) {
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
  };
  Actor.prototype.draw = function (ctx, env) {
    const p = P(this.x, this.y, this.z || 0);
    this.px = p;
    let img = this.v2();
    if (!img) return this.drawLegacy(ctx, env, p);
    const S = V2.scale, t = this.phase;
    let cw = V2.cell[0], ch = V2.cell[1];
    if (env && env.px * S > 0.5) {
      const hi = atlasHi(this.key);
      if (hi.ok) { img = hi.img; cw = V2.frame[0]; ch = V2.frame[1]; }
    }
    const name = this.chooseFrame();
    this.frameName = name;
    const i = IDX[name];
    const sx = (i % V2.cols) * cw, sy = Math.floor(i / V2.cols) * ch;
    const fw = V2.frame[0] * S, fh = V2.frame[1] * S;
    if (this.lying) {
      this.shadow(ctx, p, 24);
      const bob = Math.sin(t * 1.7) * 0.85;
      const breath = 1 + Math.sin(t * 1.7) * 0.028;
      const rec = sleepImg(this.key);
      if (rec.ok) {
        const im = rec.img;
        const len = 54;
        const wid = len * (im.height / im.width);
        const tilt = Math.atan2(G.TH, G.TW);
        const c = Math.cos(tilt), s = Math.sin(tilt);
        const face = this.key === 'yuki' ? { fx: 0.286, fy: 0.42 } : { fx: 0.343, fy: 0.41 };
        const dx = -20, dy = -17;
        const flx = c * dx + s * dy;
        const fly = -s * dx + c * dy;
        ctx.save();
        ctx.translate(p[0], p[1] + bob);
        ctx.rotate(tilt);
        ctx.scale(1, breath);
        ctx.drawImage(im, flx - face.fx * len, fly - face.fy * wid, len, wid);
        ctx.restore();
        this.box = [p[0] - 36, p[1] - 22, 72, 38];
        if ((t % 8) < 2.8) this.zzz(ctx, [p[0] + dx - 4, p[1] + dy + bob - 10], 2, t);
        return;
      }
      const tilt = Math.atan2(-0.894427, 0.447214);
      const len = fh * 0.5, wid = fw * 0.33;
      ctx.save();
      ctx.translate(p[0], p[1] + bob);
      ctx.rotate(tilt);
      ctx.scale(breath, 1);
      ctx.drawImage(img, sx, sy, cw, ch, -wid / 2, -len * 0.5, wid, len);
      ctx.fillStyle = this.key === 'yuki' ? 'rgba(150, 214, 245, .92)' : 'rgba(255, 176, 208, .92)';
      ctx.strokeStyle = this.key === 'yuki' ? '#3d6ea8' : '#c45b88';
      ctx.lineWidth = 1.1;
      const bx = -wid * 0.55, by = -len * 0.02, bw = wid * 1.1, bh = len * 0.46;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 5); else ctx.rect(bx, by, bw, bh);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      this.box = [p[0] - 34, p[1] - 16, 68, 26];
      const hx = Math.sin(tilt) * len * 0.62, hy = -Math.cos(tilt) * len * 0.62;
      this.zzz(ctx, [p[0] + hx, p[1] + hy], 6, t);
      return;
    }
    this.shadow(ctx, p, this.walking ? 17 : 19);
    const ax = V2.anchor[0] * S, ay = V2.anchor[1] * S;
    const bt = t - this.bounceAt;
    const dance = env && env.musicDance && !this.walking ? Math.sin(t * 9) * 2.2 : 0;
    const breath = (this.walking ? 1 : 1 + Math.sin(t * 2.1) * 0.006) * (bt >= 0 && bt < 0.5 ? 1 + Math.sin(bt / 0.5 * Math.PI) * Math.exp(-bt * 3) * 0.06 : 1);
    ctx.save();
    ctx.translate(p[0], p[1] + dance);
    ctx.scale(this.flip && this.walking ? -1 : 1, breath);
    ctx.drawImage(img, sx, sy, cw, ch, -ax, -ay, fw, fh);
    ctx.restore();
    const hw = fw * 0.3, top = V2.headTop * S;
    this.box = [p[0] - hw, p[1] - top, hw * 2, top + 4];
    if (!this.walking && this.frameName === 'sleepy') this.zzz(ctx, p, top * 0.9, t);
    if (env && env.seasonAcc && env.seasonAcc[this.key]) this.drawSeasonAcc(ctx, p, top, env.seasonAcc[this.key], t, fh);
    if (this.fx.length) this.drawFx(ctx, p, top, t);
  };
  Actor.prototype.drawSeasonAcc = function (ctx, p, top, kind, t, fh) {
    fh = fh || top * 1.05;
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(20,8,40,.82)';
    if (kind === 'santa') {
      const hatY = -top * 1.02;
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.moveTo(-22, hatY + 28);
      ctx.lineTo(22, hatY + 28);
      ctx.lineTo(0, hatY - 8);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-22, hatY + 22, 44, 9);
      ctx.beginPath();
      ctx.arc(0, hatY + 4, 8, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(16, hatY + 14, 7, 0, 7);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'suonxam' || kind === 'aodai') {
      const gold = '#f0c040';
      const red = '#d61f2c';
      const neck = -top * 0.92;
      const shoulder = neck + 18;
      const hem = fh * 0.28;
      const slitX = 12;

      ctx.globalAlpha = 0.98;
      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.moveTo(-24, shoulder + 2);
      ctx.quadraticCurveTo(-26, shoulder + 18, -22, shoulder + 26);
      ctx.lineTo(-18, shoulder + 30);
      ctx.lineTo(-17, hem);
      ctx.quadraticCurveTo(-6, hem + 6, slitX - 2, hem);
      ctx.lineTo(slitX + 2, hem - 10);
      ctx.lineTo(slitX, shoulder + 28);
      ctx.quadraticCurveTo(24, shoulder + 14, 22, shoulder + 2);
      ctx.lineTo(18, shoulder);
      ctx.lineTo(-18, shoulder);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = 'rgba(20,8,40,.85)';
      ctx.stroke();

      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.moveTo(-14, neck + 16);
      ctx.lineTo(-16, neck - 4);
      ctx.lineTo(-7, neck - 13);
      ctx.lineTo(0, neck - 15);
      ctx.lineTo(7, neck - 13);
      ctx.lineTo(16, neck - 4);
      ctx.lineTo(14, neck + 16);
      ctx.lineTo(0, neck + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-12, neck + 12);
      ctx.lineTo(-14, neck - 2);
      ctx.lineTo(0, neck - 12);
      ctx.lineTo(14, neck - 2);
      ctx.lineTo(12, neck + 12);
      ctx.stroke();

      [-1, 1].forEach((d) => {
        ctx.fillStyle = red;
        ctx.beginPath();
        ctx.ellipse(d * 22, shoulder + 12, 10, 7, d * 0.35, 0, 7);
        ctx.fill();
        ctx.strokeStyle = 'rgba(20,8,40,.8)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.strokeStyle = gold;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(d * 21, shoulder + 10, 7, 4.5, d * 0.35, 0, 7);
        ctx.stroke();
      });

      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-17, hem);
      ctx.quadraticCurveTo(0, hem + 5, slitX - 1, hem);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(slitX, shoulder + 26);
      ctx.lineTo(slitX + 1, hem - 8);
      ctx.stroke();
      ctx.fillStyle = 'rgba(40,8,14,.35)';
      ctx.fillRect(slitX, shoulder + 28, 6, hem - shoulder - 26);

      ctx.fillStyle = gold;
      [[-9, neck + 5], [0, neck + 3], [9, neck + 5]].forEach(([bx, by]) => {
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, 7);
        ctx.fill();
        ctx.strokeStyle = 'rgba(60,30,0,.5)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      });
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.strokeRect(-4, neck + 2, 8, 10);
    } else if (kind === 'lantern') {
      ctx.scale(2.2, 2.2);
      ctx.translate(0, -top * 0.55 / 2.2);
      ctx.lineWidth = 1.35;
      ctx.strokeStyle = '#8a5a28';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -26 + Math.sin(t * 2) * 1.5); ctx.lineTo(0, -12); ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.beginPath(); ctx.ellipse(0, -6, 9, 11, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,230,150,.55)'; ctx.fillRect(-4, -10, 8, 8);
    } else if (kind === 'witchcat') {
      ctx.scale(2.4, 2.4);
      ctx.translate(0, -top * 0.55 / 2.4);
      ctx.lineWidth = 1.35;
      ctx.fillStyle = '#3d2a66';
      ctx.beginPath(); ctx.moveTo(-15, 4); ctx.lineTo(0, -24); ctx.lineTo(15, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2a2147';
      [-1, 1].forEach((d) => {
        ctx.beginPath(); ctx.moveTo(d * 4, -10); ctx.lineTo(d * 12, -22); ctx.lineTo(d * 8, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      ctx.fillStyle = '#ffb4cf';
      ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(-8, -16); ctx.lineTo(-4, -14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(6, -10); ctx.lineTo(8, -16); ctx.lineTo(4, -14); ctx.closePath(); ctx.fill();
    } else if (kind === 'valentine') {
      ctx.scale(2.5, 2.5);
      ctx.translate(0, -top * 0.7 / 2.5);
      ctx.lineWidth = 1.35;
      ctx.fillStyle = '#ff4d8d';
      ctx.beginPath();
      ctx.moveTo(0, 2); ctx.bezierCurveTo(-14, -10, -14, 6, 0, 14); ctx.bezierCurveTo(14, 6, 14, -10, 0, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.ellipse(-4, 0, 2.5, 3, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };
  Actor.prototype.drawFx = function (ctx, p, top, t) {
    this.fx = this.fx.filter((f) => t - f.t0 < 1.5);
    this.fx.forEach((f) => {
      const a = t - f.t0; if (a < 0) return;
      const k = a / 1.5, x = p[0] + f.x + Math.sin(a * 5 + f.x) * 2.5, y = p[1] - top * 0.92 - a * 20;
      ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 2.2); ctx.translate(x, y);
      ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(60,20,70,.9)'; ctx.lineJoin = 'round';
      if (f.k === 'heart') {
        const s = 0.9 + Math.sin(a * 8) * 0.08; ctx.scale(s, s);
        ctx.fillStyle = '#ff4d8d'; ctx.beginPath(); ctx.moveTo(0, 3.5); ctx.bezierCurveTo(-8, -2, -4, -8, 0, -3.5); ctx.bezierCurveTo(4, -8, 8, -2, 0, 3.5); ctx.fill(); ctx.stroke();
      } else if (f.k === 'sweat') {
        ctx.fillStyle = '#8fd8ff'; ctx.beginPath(); ctx.moveTo(0, -5); ctx.quadraticCurveTo(5, 1, 0, 4); ctx.quadraticCurveTo(-5, 1, 0, -5); ctx.fill(); ctx.stroke();
      } else if (f.k === 'anger') {
        ctx.strokeStyle = '#e8243c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(-1, -1); ctx.moveTo(4, -4); ctx.lineTo(1, -1); ctx.moveTo(-4, 4); ctx.lineTo(-1, 1); ctx.moveTo(4, 4); ctx.lineTo(1, 1); ctx.stroke();
      } else if (f.k === 'spark') {
        ctx.fillStyle = '#ffe36b'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 2 : 5, q = i * Math.PI / 4; ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        ctx.font = '900 13px "Trebuchet MS",Arial,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff5a7a'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.strokeText('!', 0, 4); ctx.fillText('!', 0, 4);
      }
      ctx.restore();
    });
  };
  Actor.prototype.poseName = function () {
    if (this.walking) return 'idle';
    if (this.sitting) return 'tea';
    if (this.state === 'working') return 'work';
    if (this.state === 'thinking') return 'think';
    if (this.state === 'done') return 'idle';
    return this.resting ? 'tea' : 'idle';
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
  /* v1 single-pose sprites: used only until the v2 atlas has loaded (or if it fails) */
  Actor.prototype.drawLegacy = function (ctx, env, p) {
    const t = this.phase, c = this.cfg;
    const H = c.displayH;
    const d = this.drawable();
    this.shadow(ctx, p, 19);
    if (!d) { this.box = [p[0] - 20, p[1] - H, 40, H]; return; }
    const img = d.rec.img;
    const ar = img.naturalWidth / img.naturalHeight;
    const h = d.fb ? H * 1.05 : H, w = h * ar;
    const dy = this.walking ? -Math.abs(Math.sin(this.walkT * 11)) * 4.2 : 0;
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.scale(this.flip ? -1 : 1, 1 + Math.sin(t * 2) * 0.01);
    ctx.drawImage(img, -w / 2, -h + dy, w, h);
    ctx.restore();
    this.box = [p[0] - w * 0.4, p[1] - h, w * 0.8, h + 4];
  };
  Actor.prototype.emit = function (ctx, env) {
    if (this.key !== 'yuki' || !this.px) return;
    const f = 0.07 + 0.3 * env.k;
    R.glow(this.px[0] + (this.flip && this.walking ? 4 : -4), this.px[1] - V2.anchor[1] * V2.scale * 0.62 - 2, 24, '#3de8ff', f * 0.55);
  };
  Actor.prototype.hit = function (wx, wy) {
    const b = this.box;
    return wx >= b[0] && wx <= b[0] + b[2] && wy >= b[1] && wy <= b[1] + b[3];
  };
  Actor.prototype.headTop = function () { return this.px[1] - V2.headTop * V2.scale - 4; };
  Actor.prototype.headScale = function () { return V2.scale; };


  /* ---------- cat NPC ---------- */
  function Cat() {
    this.x = 11.6; this.y = 9.6; this.px = [0, 0];
    this.mode = 'nap'; this.timer = 25; this.path = []; this.flip = false; this.phase = 0; this.walkT = 0;
    this.sleep = 1;
  }
  Cat.prototype.pet = function () {
    this.petAt = this.phase; this.petUntil = this.phase + 2;
    if (this.mode === 'nap') { this.mode = 'sit'; this.timer = 5 + Math.random() * 4; }
    else if (this.mode === 'sit') this.timer = Math.max(this.timer, 4);
  };
  Cat.prototype.draw = function (ctx, env) {
    this.drawBody(ctx, env);
    if (this.petUntil && this.phase < this.petUntil) {
      const p = this.px, a = this.phase - this.petAt, k = a / 2;
      ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 2.5); ctx.translate(p[0], p[1] - 38 - Math.sin(Math.min(a, 0.4) / 0.4 * Math.PI) * 3);
      ctx.font = '800 12px "Trebuchet MS", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3.4; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#fff'; ctx.fillStyle = '#e0457a'; ctx.strokeText('Meo~', 0, 0); ctx.fillText('Meo~', 0, 0);
      ctx.restore();
    }
  };
  Cat.prototype.drawBody = function (ctx, env) {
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
