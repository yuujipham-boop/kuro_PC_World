/* Reusable furniture parts (static bake + animated overlays) */
(function () {
  'use strict';
  const R = window.KuroR;
  const { P, box, faceY, faceX, planeY, planeX, rect, circ, text, shade, mix, rgba, poly, line, ell, rr } = R;
  const TW = R.G.TW;

  let cur = null;
  const Parts = {
    begin(spec) { cur = spec; spec.dyns = spec.dyns || []; spec.emits = spec.emits || []; },
    dyn(fn) { cur.dyns.push(fn); },
    emit(fn) { cur.emits.push(fn); }
  };
  const dyn = (fn) => cur.dyns.push(fn);
  const emit = (fn) => cur.emits.push(fn);
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  Parts.hash = hash;

  const COLS = ['#58d0ff', '#ff6fb5', '#9d8bff', '#7dffb0', '#ffd36b', '#ff8a5c'];

  function screenContent(kind, w, h, t, s) {
    const C = R.ctx;
    C.save();
    C.beginPath(); C.rect(0, -h, w, h); C.clip();
    rect(0, -h, w, h, '#0a1430');
    if (kind === 'code') {
      const rh = 4.2, k = Math.floor(t * 5 / rh), off = (t * 5) % rh;
      for (let i = -1; i < h / rh + 1; i++) {
        const j = i + k;
        const indent = Math.floor(hash(j * 3 + s) * 3) * 4;
        const len = 5 + hash(j + s * 7) * (w - 16 - indent);
        rect(3 + indent, -h + 2 + i * rh + off, len, 2, COLS[Math.floor(hash(j * 5 + s) * 5)], null);
      }
    } else if (kind === 'wave' || kind === 'timeline' || kind === 'video') {
      const ph = kind === 'wave' ? 0 : h * 0.46;
      if (kind !== 'wave') {
        rect(2, -h + 2, w * 0.5, ph - 4, '#1d2b66');
        const g = C.createLinearGradient(2, 0, 2 + w * 0.5, 0);
        g.addColorStop(0, R.hsl(300 + t * 20 + s * 40, 80, 55)); g.addColorStop(1, R.hsl(200 + t * 20 + s * 40, 80, 50));
        C.fillStyle = g; C.fillRect(3, -h + 3, w * 0.5 - 2, ph - 6);
        circ(2 + w * 0.25, -h + ph / 2, 3.2, '#fff6d6');
        rect(w * 0.58, -h + 2, w * 0.38, ph - 4, '#14204e');
        for (let i = 0; i < 4; i++) rect(w * 0.6, -h + 5 + i * 4.4, w * (0.12 + hash(i + s) * 0.22), 1.6, COLS[i], null);
      }
      const top = -h + ph + 1, rows = 3, rowH = (h - ph - 3) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < 4; c++) {
          const cw = (w - 6) / 4;
          rect(3 + c * cw + 1, top + r * rowH + 0.5, cw - 2.5, rowH - 1.6, rgba(COLS[(r * 2 + c + s) % 5], 0.8), null);
        }
      }
      if (kind === 'wave') {
        const n = Math.floor((w - 6) / 2.4);
        for (let i = 0; i < n; i++) {
          const a = (Math.abs(Math.sin(i * 0.6 + t * 3 + s) * Math.cos(i * 0.23 - t * 1.4)) * 0.8 + 0.12) * h * 0.22;
          rect(3 + i * 2.4, -h * 0.74 - a, 1.5, a * 2, '#58d0ff', null);
        }
      }
      const px = 3 + ((t * 9 + s * 11) % (w - 6));
      rect(px, -h + 1, 1.2, h - 2, '#fff', null);
    } else if (kind === 'doc') {
      rect(3, -h + 2, w - 6, h - 4, '#f2f6ff');
      for (let i = 0; i < Math.floor((h - 8) / 3.6); i++) rect(5, -h + 5 + i * 3.6, (w - 12) * (0.55 + hash(i + s) * 0.45), 1.3, '#9aa8c8', null);
      if (Math.floor(t * 2) % 2) rect(5 + (w - 12) * 0.5, -h + 5 + 3.6 * 2, 1, 2.6, '#3a2f5e', null);
    } else if (kind === 'pos') {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) rect(3 + c * ((w - 6) / 4), -h + 3 + r * 5.4, (w - 6) / 4 - 1.4, 4, COLS[(r + c) % 5], null);
      rect(3, -h * 0.28, w - 6, h * 0.22, '#0d3a2a'); rect(5, -h * 0.22, (w - 10) * (0.4 + 0.3 * Math.sin(t) ** 2), 2, '#7dffb0', null);
    } else if (kind === 'term') {
      const k = Math.floor(t * 3);
      for (let i = 0; i < h / 4; i++) rect(3, -h + 2 + i * 4, 4 + hash(i + k * 0.2 + s) * (w - 16), 1.6, i % 4 === 0 ? '#ff6a6a' : '#7dffb0', null);
    } else {
      const g = C.createLinearGradient(0, -h, 0, 0);
      g.addColorStop(0, '#6a4fd8'); g.addColorStop(1, '#ff7ab8');
      C.fillStyle = g; C.fillRect(0, -h, w, h);
      circ(w * 0.7, -h * 0.65, 4, 'rgba(255,255,255,.85)');
    }
    const g2 = C.createLinearGradient(0, -h, w, 0);
    g2.addColorStop(0, 'rgba(255,255,255,.13)'); g2.addColorStop(0.5, 'rgba(255,255,255,0)');
    C.fillStyle = g2; C.fillRect(0, -h, w, h);
    C.restore();
  }
  Parts.screenContent = screenContent;

  function screenGlow(px, py, r, color) {
    emit((t, env) => R.glow(px, py, r, color, 0.28 + 0.4 * env.k));
  }

  function monitorY(x, y, z, w, h, kind, seed, c) {
    box({ x: x + w / 2 - 0.1, y: y + 0.03, w: 0.2, d: 0.16, h: 3, z, c: '#3b3f55' });
    box({ x: x + w / 2 - 0.3, y: y, w: 0.6, d: 0.3, h: 1.2, z, c: '#2c3048' });
    box({ x, y, w, d: 0.1, h, z: z + 3, c: c || '#262a40' });
    const sw = (w - 0.1) * TW, sh = h - 3.6;
    dyn((t) => planeY(x + 0.05, y + 0.1, z + 4.8, () => screenContent(kind, sw, sh, t, seed)));
    const p = P(x + w / 2, y + 0.3, z + 3 + h / 2);
    screenGlow(p[0], p[1], 40 + w * 10, kind === 'doc' ? '#cfe0ff' : '#58d0ff');
  }
  function monitorX(x, y, z, d, h, kind, seed, c) {
    box({ x: x + 0.03, y: y + d / 2 - 0.1, w: 0.16, d: 0.2, h: 3, z, c: '#3b3f55' });
    box({ x, y: y + d / 2 - 0.3, w: 0.3, d: 0.6, h: 1.2, z, c: '#2c3048' });
    box({ x, y, w: 0.1, d, h, z: z + 3, c: c || '#262a40' });
    const sw = (d - 0.1) * TW, sh = h - 3.6;
    dyn((t) => planeX(y + d - 0.05, x + 0.1, z + 4.8, () => screenContent(kind, sw, sh, t, seed)));
    const p = P(x + 0.3, y + d / 2, z + 3 + h / 2);
    screenGlow(p[0], p[1], 40 + d * 10, kind === 'doc' ? '#cfe0ff' : '#58d0ff');
  }
  function laptop(x, y, z, c, kind, seed, tilt) {
    box({ x, y: y + 0.05, w: 0.7, d: 0.46, h: 1.6, z, c: c || '#c9cfdc' });
    box({ x, y: y + 0.05, w: 0.7, d: 0.06, h: 15, z: z + 1.6, c: '#2b2e44' });
    const sw = 0.62 * TW;
    dyn((t) => planeY(x + 0.04, y + 0.11, z + 2.9, () => screenContent(kind || 'code', sw, 12, t, seed || 0)));
    const p = P(x + 0.35, y + 0.2, z + 9);
    screenGlow(p[0], p[1], 26, '#58d0ff');
  }
  Parts.monitorY = monitorY; Parts.monitorX = monitorX; Parts.laptop = laptop;

  /* PC tower with glass side (facing +y) and animated RGB fans */
  function tower(x, y, z, w, d, h, seed, o) {
    o = o || {};
    box({ x, y, w, d, h, z, c: o.c || '#23263c' });
    const gw = w * TW, gh = h - 6;
    const hue0 = o.hue != null ? o.hue : seed * 67;
    dyn((t, env) => {
      planeY(x, y + d, z + 3, () => {
        const C = R.ctx;
        rect(1.5, -gh - 1, gw - 3, gh, '#0b0d1c');
        C.save();
        C.beginPath(); C.rect(1.5, -gh - 1, gw - 3, gh); C.clip();
        const fans = Math.max(1, Math.floor(gh / 17));
        for (let i = 0; i < fans; i++) {
          const cx = gw * 0.3, cy = -gh + 7 + i * 16.5 + 2, r = Math.min(7, gw * 0.18);
          const hue = hue0 + t * 70 + i * 40;
          C.beginPath(); C.arc(cx, cy, r + 1.3, 0, Math.PI * 2); C.strokeStyle = R.hsl(hue, 100, 62); C.lineWidth = 1.6; C.stroke();
          C.save(); C.translate(cx, cy); C.rotate(t * (4 + i) + seed);
          C.fillStyle = 'rgba(210,225,255,.7)';
          for (let b = 0; b < 5; b++) { C.rotate(Math.PI * 2 / 5); C.beginPath(); C.ellipse(r * 0.5, 0, r * 0.5, 1.7, 0, 0, Math.PI * 2); C.fill(); }
          C.restore();
          circ(cx, cy, 1.4, '#222');
        }
        if (gw > 14) {
          rect(gw * 0.58, -gh * 0.62, gw * 0.36, 4, '#2f3350'); rect(gw * 0.58, -gh * 0.62, gw * 0.36, 1.2, R.hsl(hue0 + t * 70, 100, 60));
          rect(gw * 0.58, -gh * 0.38, gw * 0.36, 7, '#171a2e', null); rect(gw * 0.6, -gh * 0.36, gw * 0.32, 1.4, R.hsl(hue0 + 80 + t * 70, 100, 62));
          for (let k = 0; k < 3; k++) rect(gw * 0.6 + k * 4, -gh + 3, 2, 8, R.hsl(hue0 + 40 * k + t * 90, 95, 58), null);
        }
        const g = C.createLinearGradient(0, -gh, gw, 0); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(0.5, 'rgba(255,255,255,0)');
        C.fillStyle = g; C.fillRect(1.5, -gh - 1, gw - 3, gh);
        C.restore();
      });
    });
    const p = P(x + w / 2, y + d, z + h / 2);
    emit((t, env) => R.glow(p[0], p[1], 22 + h * 0.5, R.hsl(hue0 + t * 70, 100, 60), 0.2 + 0.5 * env.k));
  }
  Parts.tower = tower;

  function cup(x, y, z, color, steam) {
    const p = P(x, y, z);
    R.ctx.save();
    R.ctx.translate(p[0], p[1]);
    poly([[-5, -6], [-4, -1], [0, 2], [4, -1], [5, -6]], color || '#fff', R.OUT, 1);
    ell(0, -6, 5, 2.2, '#b9652a', R.OUT, 1);
    R.ctx.beginPath(); R.ctx.arc(6, -4, 2.4, -1.4, 1.4); R.ctx.strokeStyle = R.OUT; R.ctx.lineWidth = 1.5; R.ctx.stroke();
    R.ctx.restore();
    if (steam !== false) dyn((t) => steamAt(p[0], p[1] - 8, t, 2 + (x * 7) % 3));
  }
  Parts.cup = cup;

  function steamAt(px, py, t, seed, s) {
    const C = R.ctx; s = s || 1;
    for (let i = 0; i < 3; i++) {
      const ph = ((t * 0.5 + i / 3 + seed * 0.13) % 1);
      C.globalAlpha = Math.sin(ph * Math.PI) * 0.55;
      C.strokeStyle = '#fff'; C.lineWidth = 1.6 * s; C.lineCap = 'round';
      C.beginPath(); C.moveTo(px + (i - 1) * 3 * s, py - ph * 16 * s);
      C.quadraticCurveTo(px + (i - 1) * 3 * s + Math.sin(t * 2 + i + seed) * 4 * s, py - ph * 16 * s - 6 * s, px + (i - 1) * 3 * s + Math.sin(t * 2 + i) * 2 * s, py - ph * 16 * s - 11 * s);
      C.stroke();
    }
    C.globalAlpha = 1;
  }
  Parts.steamAt = steamAt;

  function plant(x, y, s, z, type) {
    z = z || 0;
    const ph = 15 * s * 1.5;
    box({ x, y, w: s, d: s, h: ph, z, c: type === 'white' ? '#efe6ff' : '#d98a5f' });
    box({ x: x - 0.02, y: y - 0.02, w: s + 0.04, d: s + 0.04, h: 2.5, z: z + ph - 2.5, c: type === 'white' ? '#fff' : '#e99a6f' });
    const p = P(x + s / 2, y + s / 2, z + ph);
    const leaves = ['#34a361', '#4cbd78', '#2a8d52', '#66d28c'];
    R.reseed(Math.floor(x * 97 + y * 31 + 5));
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + R.rnd();
      const L = (16 + R.rnd() * 14) * s * 1.5;
      const ex = p[0] + Math.cos(a) * L * 0.8, ey = p[1] - L * (0.7 + R.rnd() * 0.5) + Math.sin(a) * 4;
      R.ctx.beginPath(); R.ctx.moveTo(p[0], p[1]);
      R.ctx.quadraticCurveTo(p[0] + Math.cos(a) * L * 0.2, p[1] - L * 0.8, ex, ey);
      R.ctx.quadraticCurveTo(p[0] + Math.cos(a) * L * 0.7, p[1] - L * 0.5, p[0], p[1]);
      R.ctx.fillStyle = leaves[i % 4]; R.ctx.fill(); R.ctx.strokeStyle = 'rgba(10,50,30,.5)'; R.ctx.lineWidth = 1; R.ctx.stroke();
    }
  }
  Parts.plant = plant;

  /* row of books/binders on a Y plane (faces +y) */
  function booksY(xa, xb, yc, z, hmax, seed) {
    R.reseed(seed || 3);
    planeY(xa, yc, z, () => {
      let x = 0; const W = (xb - xa) * TW;
      while (x < W - 3) {
        const w = 3 + R.rnd() * 3, h = hmax * (0.65 + R.rnd() * 0.35);
        rect(x, -h, w, h, COLS[Math.floor(R.rnd() * 6)], 'rgba(0,0,0,.3)', 0.7);
        rect(x + 0.8, -h + 3, w - 1.6, 1, 'rgba(255,255,255,.5)');
        x += w + 0.4;
      }
    });
  }
  function booksX(ya, yb, xc, z, hmax, seed) {
    R.reseed(seed || 3);
    planeX(yb, xc, z, () => {
      let x = 0; const W = (yb - ya) * TW;
      while (x < W - 3) {
        const w = 3 + R.rnd() * 3, h = hmax * (0.65 + R.rnd() * 0.35);
        rect(x, -h, w, h, COLS[Math.floor(R.rnd() * 6)], 'rgba(0,0,0,.3)', 0.7);
        rect(x + 0.8, -h + 3, w - 1.6, 1, 'rgba(255,255,255,.5)');
        x += w + 0.4;
      }
    });
  }
  Parts.booksY = booksY; Parts.booksX = booksX;

  /* RGB keyboard lying on a surface (top at z) */
  function keyboard(x, y, w, d, z, seed, axis) {
    box({ x, y, w, d, h: 1.6, z, c: '#1b1e30', noHi: true });
    dyn((t) => {
      const C = R.ctx;
      R.planeF(x, y, z + 1.7, () => {
        const nx = 9, ny = 3, ya = axis === 'y';
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          C.fillStyle = R.hsl(t * 90 + (i + j * 2) * 22 + seed * 50, 100, 60, 0.95);
          if (ya) C.fillRect(w * (0.1 + j * 0.3), d * (0.05 + i * 0.1), w * 0.2, d * 0.07);
          else C.fillRect(w * (0.05 + i * 0.1), d * (0.1 + j * 0.3), w * 0.07, d * 0.2);
        }
      });
    });
  }
  Parts.keyboard = keyboard;

  Parts.COLS = COLS;
  window.KuroParts = Parts;
})();
