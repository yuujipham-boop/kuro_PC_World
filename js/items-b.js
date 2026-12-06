/* Items: studio loft, repair bench, cafe, decor */
(function () {
  'use strict';
  const R = window.KuroR, W = window.KuroWorld, Parts = window.KuroParts;
  const { P, box, faceY, faceX, quad, planeY, planeX, planeF, rect, circ, text, shade, mix, rgba, poly, line, ell, rr } = R;
  const dyn = (fn) => Parts.dyn(fn), emit = (fn) => Parts.emit(fn);
  const TW = 32, Z = 20;
  const glassBox = Parts.glassBox;

  /* ======================= STUDIO LOFT ======================= */
  W.add({
    id: 'stairs', minx: 6.0, miny: 11.0, maxx: 7.0, maxy: 13.0, h: Z, solid: false, noShadow: true,
    draw() {
      for (let i = 0; i < 4; i++) {
        const x = 7 - 0.25 * (i + 1), h = Z * (i + 1) / 4;
        box({ x, y: 11, w: 0.25, d: 2, h, c: '#4a3a7a', top: '#6a5aa6' });
        faceY(13, x, x + 0.25, h - 2.2, h - 1, '#3de8ff');
      }
      // handrail posts
      [11.05, 12.9].forEach((yy) => { box({ x: 6.0, y: yy - 0.04, w: 0.08, d: 0.08, h: 36, z: Z, c: '#c9cfdc' }); });
    }
  });
  const rail = (x0, y0, x1, y1, id) => W.add({
    id, minx: Math.min(x0, x1) - 0.05, miny: Math.min(y0, y1) - 0.05, maxx: Math.max(x0, x1) + 0.05, maxy: Math.max(y0, y1) + 0.05, z: Z, h: 26, solid: false, noShadow: true,
    draw() {
      const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0)) + 1);
      for (let i = 0; i < n; i++) { const px = x0 + (x1 - x0) * i / (n - 1), py = y0 + (y1 - y0) * i / (n - 1); box({ x: px - 0.05, y: py - 0.05, w: 0.1, d: 0.1, h: 24, z: Z, c: '#c9cfdc' }); }
      const a = P(x0, y0, Z + 22), b = P(x1, y1, Z + 22);
      line(a, b, '#e9eefc', 3); line([a[0], a[1] + 4], [b[0], b[1] + 4], 'rgba(61,232,255,.8)', 1.5);
      R.poly([P(x0, y0, Z + 4), P(x1, y1, Z + 4), P(x1, y1, Z + 21), P(x0, y0, Z + 21)], 'rgba(170,215,255,.14)', 'rgba(255,255,255,.3)', 0.8);
    }
  });
  rail(0.1, 13.9, 5.9, 13.9, 'rail-front');
  rail(5.9, 8.2, 5.9, 10.8, 'rail-side-a');
  rail(5.9, 13.2, 5.9, 13.9, 'rail-side-b');

  W.add({
    id: 'studio-desk', minx: 0.1, miny: 8.4, maxx: 1.7, maxy: 13.5, z: Z, h: 110, solid: true,
    draw() {
      const x = 0.15, y = 8.5, w = 1.5, d = 4.9, z = Z;
      box({ x, y, w, d, h: 4, z: z + 22, c: '#463a7a', top: '#6a5aaa' });
      box({ x: x + 0.05, y: y + 0.05, w: 0.14, d: 0.14, h: 22, z, c: '#2a2248' }); box({ x: x + 0.05, y: y + d - 0.2, w: 0.14, d: 0.14, h: 22, z, c: '#2a2248' });
      box({ x: x + 0.05, y: y + 2.3, w: 1.0, d: 0.12, h: 22, z, c: '#2a2248' });
      box({ x: x + 0.05, y: y + 0.4, w: 0.7, d: 1.2, h: 20, z, c: '#2f2656' });
      faceX(x + 0.75, y + 0.45, y + 1.55, z + 3, z + 18, '#3a2f66', R.OUT); faceX(x + 0.75, y + 0.9, y + 1.1, z + 10, z + 11.4, '#3de8ff');
      // LED underglow strip
      faceX(x + w, y + 0.05, y + d - 0.05, z + 20, z + 21.6, '#ff4da6');
      emit((t, env) => R.floorGlow(x + 1.6, y + 2.5, z, 2.8, R.hsl(300 + 30 * Math.sin(t * 0.5), 100, 60), 0.08 + 0.3 * env.k));
      const tz = z + 26;
      // triple monitors
      Parts.monitorX(x + 0.25, y + 0.4, tz, 1.15, 22, 'wave', 3, '#1f2236');
      Parts.monitorX(x + 0.2, y + 1.7, tz, 1.5, 28, 'timeline', 4, '#1f2236');
      Parts.monitorX(x + 0.25, y + 3.25, tz, 1.15, 22, 'video', 5, '#1f2236');
      Parts.keyboard(x + 0.9, y + 1.7, 0.45, 1.3, tz, 2, 'y');
      box({ x: x + 0.95, y: y + 3.15, w: 0.22, d: 0.18, h: 1.8, z: tz, c: '#1b1e30' });
      // speakers
      [y + 0.1, y + 4.45].forEach((sy) => {
        box({ x: x + 0.35, y: sy, w: 0.4, d: 0.36, h: 22, z: tz, c: '#1f1f33' });
        const p = P(x + 0.75, sy + 0.18, tz + 14), q = P(x + 0.75, sy + 0.18, tz + 5);
        R.ctx.save(); R.ctx.translate(p[0], p[1]); R.ctx.scale(1, 1); ell(0, 0, 4, 3.4, '#0d0d1a', '#444', 1); ell(0, 0, 1.6, 1.4, '#555'); R.ctx.restore();
        ell(q[0], q[1], 5.2, 4.6, '#0d0d1a', '#444', 1); ell(q[0], q[1], 2.4, 2, '#555');
        dyn((t) => { const pp = P(x + 0.75, sy + 0.18, tz + 5), s = 1 + Math.sin(t * 22) * 0.06; ell(pp[0], pp[1], 2.6 * s, 2.2 * s, 'rgba(255,255,255,.25)'); });
      });
      // audio interface + knobs
      box({ x: x + 1.05, y: y + 3.6, w: 0.35, d: 0.5, h: 2.6, z: tz, c: '#e86a8a' });
      for (let i = 0; i < 3; i++) { const q = P(x + 1.4, y + 3.7 + i * 0.15, tz + 1.4); ell(q[0], q[1], 1.5, 1.2, '#fff', '#333', 0.8); }
      // pad controller
      box({ x: x + 0.95, y: y + 0.7, w: 0.4, d: 0.5, h: 1.6, z: tz, c: '#2a2d40' });
      dyn((t) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = P(x + 1.0 + i * 0.07, y + 0.75 + j * 0.1, tz + 1.8); R.ctx.fillStyle = R.hsl(t * 100 + (i + j) * 30, 100, 62); R.ctx.fillRect(q[0] - 1, q[1] - 0.8, 2.6, 1.8); } });
      // boom-arm mic
      box({ x: x + 1.35, y: y + 2.9, w: 0.14, d: 0.14, h: 3, z: tz, c: '#9aa8c8' });
      const a = P(x + 1.42, y + 2.97, tz + 3), b = P(x + 1.42, y + 2.97, tz + 44), c2 = P(x + 1.0, y + 2.4, tz + 50), d2 = P(x + 0.9, y + 2.25, tz + 36);
      R.ctx.beginPath(); R.ctx.moveTo(a[0], a[1]); R.ctx.lineTo(b[0], b[1]); R.ctx.lineTo(c2[0], c2[1]); R.ctx.lineTo(d2[0], d2[1]); R.ctx.strokeStyle = '#8d98ad'; R.ctx.lineWidth = 2.2; R.ctx.lineJoin = 'round'; R.ctx.stroke();
      rr(d2[0] - 3, d2[1] - 2, 6, 14, 3, '#2a2d40', R.OUT, 1); ell(d2[0], d2[1] + 6, 11, 11, 'rgba(30,30,50,.35)', '#555', 1);
      R.ctx.beginPath(); R.ctx.arc(d2[0], d2[1] + 6, 11, 0, 7); R.ctx.setLineDash([2, 2]); R.ctx.strokeStyle = 'rgba(200,200,220,.6)'; R.ctx.stroke(); R.ctx.setLineDash([]);
      // headphone stand + headphones
      box({ x: x + 1.15, y: y + 4.05, w: 0.1, d: 0.1, h: 22, z: tz, c: '#9aa8c8' });
      const hp = P(x + 1.2, y + 4.1, tz + 22);
      R.ctx.beginPath(); R.ctx.arc(hp[0], hp[1] + 3, 11, Math.PI, 0); R.ctx.strokeStyle = '#15151f'; R.ctx.lineWidth = 3; R.ctx.stroke();
      rr(hp[0] - 14, hp[1] + 1, 7, 13, 3, '#1a1a28', R.OUT, 1); rr(hp[0] + 7, hp[1] + 1, 7, 13, 3, '#1a1a28', R.OUT, 1);
      dyn((t) => { const q = P(x + 1.2, y + 4.1, tz + 22); R.ctx.fillStyle = 'rgba(61,232,255,' + (0.6 + 0.3 * Math.sin(t * 3)) + ')'; R.ctx.fillRect(q[0] - 12.5, q[1] + 4, 4, 5); R.ctx.fillRect(q[0] + 8.5, q[1] + 4, 4, 5); });
      emit((t, env) => { const q = P(x + 1.2, y + 4.1, tz + 26); R.glow(q[0], q[1], 26, '#3de8ff', 0.05 + 0.35 * env.k); });
      // LED cube
      dyn((t) => {
        const C = R.ctx, hue = t * 60, cx = x + 1.1, cy = y + 1.3;
        const q = P(cx, cy, tz);
        const s = 0.38, mk = (f, l) => R.hsl(hue, 100, l);
        R.ctx.save();
        R.poly([P(cx, cy + s, tz), P(cx + s, cy + s, tz), P(cx + s, cy + s, tz + 12), P(cx, cy + s, tz + 12)], R.hsl(hue, 100, 62, 0.9), R.OUT, 1);
        R.poly([P(cx + s, cy + s, tz), P(cx + s, cy, tz), P(cx + s, cy, tz + 12), P(cx + s, cy + s, tz + 12)], R.hsl(hue + 30, 100, 48, 0.9), R.OUT, 1);
        R.poly([P(cx, cy, tz + 12), P(cx + s, cy, tz + 12), P(cx + s, cy + s, tz + 12), P(cx, cy + s, tz + 12)], R.hsl(hue, 100, 78, 0.95), R.OUT, 1);
        R.ctx.restore();
      });
      emit((t, env) => { const q = P(x + 1.3, y + 2.0, tz + 6); R.glow(q[0], q[1], 34, R.hsl(t * 60, 100, 60), 0.06 + 0.35 * env.k); });
    }
  });
  W.add({
    id: 'softbox', minx: 4.7, miny: 8.5, maxx: 5.4, maxy: 9.2, z: Z, h: 100, solid: true,
    draw() {
      box({ x: 4.9, y: 8.7, w: 0.12, d: 0.12, h: 72, z: Z, c: '#2a2d40' });
      [[-0.3, -0.3], [0.4, -0.3], [0.05, 0.4]].forEach((o) => { line(P(4.96, 8.76, Z + 2), P(4.96 + o[0], 8.76 + o[1], Z), '#2a2d40', 2.4); });
      box({ x: 4.7, y: 8.62, w: 0.7, d: 0.3, h: 30, z: Z + 66, c: '#ffffff', top: '#fff', left: '#fff7d6' });
      faceY(8.92, 4.72, 5.38, Z + 68, Z + 94, '#fff7d6', R.OUT);
      emit((t, env) => { const q = P(5.0, 9.0, Z + 80); R.glow(q[0], q[1], 70, '#fff1c4', 0.06 + 0.4 * env.k); R.floorGlow(4.3, 10.6, Z, 2.6, '#fff1c4', 0.04 + 0.18 * env.k); });
    }
  });
  W.add({
    id: 'tripod', minx: 4.5, miny: 12.3, maxx: 5.3, maxy: 13.1, z: Z, h: 120, solid: true,
    draw() {
      const c = P(4.9, 12.7, Z + 52);
      [[-0.4, -0.3], [0.45, -0.25], [0.0, 0.45]].forEach((o) => line([c[0], c[1] + 2], P(4.9 + o[0], 12.7 + o[1], Z), '#2a2d40', 2.6));
      box({ x: 4.82, y: 12.62, w: 0.16, d: 0.16, h: 6, z: Z + 50, c: '#3a3d58' });
      box({ x: 4.55, y: 12.5, w: 0.7, d: 0.4, h: 14, z: Z + 56, c: '#262a40' });
      const l = P(5.25, 12.7, Z + 64); ell(l[0], l[1], 6, 6, '#10142a', '#8d98ad', 1.4); ell(l[0], l[1], 3, 3, '#2a3f7a');
      dyn((t) => { const q = P(5.0, 12.55, Z + 68); R.ctx.fillStyle = Math.floor(t * 1.5) % 2 ? '#ff3d3d' : '#6a1a1a'; R.ctx.beginPath(); R.ctx.arc(q[0] - 12, q[1] - 1, 1.6, 0, 7); R.ctx.fill(); });
      // clapperboard on a stand
      const cb = P(4.5, 13.0, Z + 14);
      R.ctx.save(); R.ctx.translate(cb[0], cb[1]); rr(-9, -9, 18, 12, 1.5, '#232a40', R.OUT, 1); rr(-9, -15, 18, 6, 1.5, '#f4f9ff', R.OUT, 1);
      for (let i = 0; i < 4; i++) poly([[-8 + i * 4.5, -9], [-5 + i * 4.5, -9], [-3 + i * 4.5, -15], [-6 + i * 4.5, -15]], '#232a40'); R.ctx.restore();
    }
  });
  W.add({
    id: 'beanbag', minx: 3.4, miny: 12.2, maxx: 4.4, maxy: 13.3, z: Z, h: 30, solid: false,
    draw() {
      const p = P(3.9, 12.75, Z);
      ell(p[0], p[1] + 2, 24, 11, 'rgba(0,0,0,.28)');
      ell(p[0], p[1] - 6, 22, 14, '#7a63e0', R.OUT, 1.2); ell(p[0] + 2, p[1] - 14, 15, 9, '#9a86f2', R.OUT, 1); ell(p[0] - 2, p[1] - 16, 6, 3, 'rgba(255,255,255,.35)');
    }
  });

  /* ======================= REPAIR ======================= */
  W.add({
    id: 'bench', minx: 13.7, miny: 8.9, maxx: 17.6, maxy: 10.3, h: 80, solid: true,
    draw() {
      const x = 13.8, y = 9.0, w = 3.7, d = 1.2;
      // frame
      [[x, y], [x + w - 0.14, y], [x, y + d - 0.14], [x + w - 0.14, y + d - 0.14]].forEach((p) => box({ x: p[0], y: p[1], w: 0.14, d: 0.14, h: 26, c: '#7f93b2' }));
      box({ x, y, w, d, h: 3, z: 26, c: '#8da2c2', top: '#a3b6d4' });
      box({ x: x + 0.1, y: y + 0.1, w: w - 0.2, d: d - 0.2, h: 1.5, z: 22, c: '#6a7d9a' });
      // drawers
      box({ x: x + 0.15, y: y + 0.05, w: 1.5, d: 1.05, h: 22, c: '#6a7d9a' });
      for (let i = 0; i < 3; i++) { faceY(y + 1.1, x + 0.2, x + 1.6, 3 + i * 6.6, 8.6 + i * 6.6, '#7f93b2', R.OUT); faceY(y + 1.1, x + 0.7, x + 1.1, 5 + i * 6.6, 6.6 + i * 6.6, '#ffd36b'); }
      // anti-static mat with ESD stripes
      quad(x + 0.1, y + 0.1, x + w - 0.1, y + d - 0.1, 29.2, '#3fa68a', 'rgba(0,0,0,.3)', 1);
      planeF(x + 0.1, y + 0.1, 29.3, () => { for (let i = 0; i < 17; i++) { R.ctx.fillStyle = 'rgba(255,255,255,.12)'; R.ctx.fillRect(i * 0.2, 0, 0.012, 1.0); } for (let j = 0; j < 5; j++) R.ctx.fillRect(0, j * 0.2, 3.5, 0.012); rect(0.02, 0.02, 0.2, 0.08, '#ffd23f'); });
      planeY(x + w - 0.8, y + d, 26.5, () => { text('ESD SAFE', 12, -0.4, 5, '#ffd23f'); });
      const mz = 29.4;
      // open PC case
      const cx = x + 0.3 + 1.7, cy = y + 0.12;
      box({ x: cx, y: cy, w: 0.85, d: 0.95, h: 38, z: mz, c: '#23263c', right: '#13152a' });
      planeX(cy + 0.95, cx + 0.85, mz + 2, () => {
        const C = R.ctx, w2 = 0.95 * TW, h2 = 34;
        rect(0, -h2, w2, h2, '#0c0e1d');
        rect(2, -h2 + 2, w2 - 4, h2 - 12, '#238a5c', '#145a3a', 1);
        rect(w2 * 0.15, -h2 + 6, w2 * 0.28, w2 * 0.28, '#b8c0d0', '#6a7488', 1);
        for (let i = 0; i < 4; i++) rect(w2 * 0.58 + i * 3.6, -h2 + 5, 2.4, 14, ['#ff4da6', '#58d0ff', '#ffd36b', '#9d8bff'][i]);
        rect(w2 * 0.12, -h2 + 22, w2 * 0.72, 5, '#20233a', '#444', 0.8); rect(w2 * 0.16, -h2 + 23.4, w2 * 0.5, 1.4, '#ff4da6');
        rect(2, -9, w2 - 4, 7, '#ff6a3d', '#8a2a10', 1); text('PSU', w2 / 2, -3.5, 5, '#fff');
        C.strokeStyle = '#ffd36b'; C.lineWidth = 1.2; C.beginPath(); C.moveTo(w2 * 0.6, -9); C.bezierCurveTo(w2 * 0.9, -14, w2 * 0.9, -22, w2 * 0.7, -26); C.stroke();
        C.strokeStyle = '#ff4d6a'; C.beginPath(); C.moveTo(w2 * 0.5, -9); C.bezierCurveTo(w2 * 0.2, -14, w2 * 0.3, -20, w2 * 0.46, -24); C.stroke();
      });
      dyn((t) => planeX(cy + 0.95, cx + 0.85, mz + 2, () => {
        const w2 = 0.95 * TW, h2 = 34, C = R.ctx, fx = w2 * 0.15 + w2 * 0.14, fy = -34 + 6 + w2 * 0.14;
        C.save();
        C.beginPath(); C.rect(0, -h2, w2, h2); C.clip();
        C.translate(fx, fy); C.rotate(t * 12); C.fillStyle = '#3a4258';
        for (let b = 0; b < 6; b++) { C.rotate(1.0472); C.beginPath(); C.ellipse(3.4, 0, 3.4, 1.4, 0, 0, 7); C.fill(); }
        circ(0, 0, 1.3, '#111');
        C.restore();
      }));
      // leaning side panel
      box({ x: cx + 0.95, y: cy + 0.2, w: 0.06, d: 0.75, h: 28, z: mz, c: '#c3c9d8' });
      // laptop under repair
      const lx = x + 2.95;
      box({ x: lx, y: y + 0.3, w: 0.85, d: 0.55, h: 1.8, z: mz, c: '#8d98ad' });
      quad(lx + 0.1, y + 0.4, lx + 0.4, y + 0.7, mz + 1.9, '#1d2a2a'); quad(lx + 0.46, y + 0.4, lx + 0.76, y + 0.6, mz + 1.9, '#1a3a2a');
      box({ x: lx, y: y + 0.28, w: 0.85, d: 0.06, h: 17, z: mz + 1.8, c: '#2b2e44' });
      dyn((t) => planeY(lx + 0.05, y + 0.34, mz + 3.4, () => { Parts.screenContent('term', 0.75 * TW, 14, t, 8); }));
      emit((t, env) => { const q = P(lx + 0.4, y + 0.5, mz + 10); R.glow(q[0], q[1], 40, '#7dffb0', 0.12 + 0.35 * env.k); });
      // multimeter
      const mx = x + 0.45;
      box({ x: mx + 0.9, y: y + 0.4, w: 0.34, d: 0.55, h: 4, z: mz, c: '#ffcf3a' });
      quad(mx + 0.95, y + 0.45, mx + 1.19, y + 0.6, mz + 4, '#9dffb0'); const dial = P(mx + 1.07, y + 0.78, mz + 4.2); ell(dial[0], dial[1], 3, 1.6, '#222', '#555', 0.8);
      R.ctx.beginPath(); const q1 = P(mx + 1.05, y + 0.95, mz + 3); R.ctx.moveTo(q1[0], q1[1]); R.ctx.bezierCurveTo(q1[0] + 8, q1[1] + 16, q1[0] + 26, q1[1] + 12, q1[0] + 34, q1[1] + 4); R.ctx.strokeStyle = '#ff3d3d'; R.ctx.lineWidth = 1.6; R.ctx.stroke();
      R.ctx.beginPath(); R.ctx.moveTo(q1[0] + 2, q1[1]); R.ctx.bezierCurveTo(q1[0] + 8, q1[1] + 22, q1[0] + 32, q1[1] + 18, q1[0] + 38, q1[1] + 9); R.ctx.strokeStyle = '#222'; R.ctx.stroke();
      // soldering station
      const sx = x + 1.55;
      box({ x: sx, y: y + 0.65, w: 0.5, d: 0.45, h: 6, z: mz, c: '#2f3350' });
      quad(sx + 0.05, y + 0.7, sx + 0.3, y + 0.85, mz + 6, '#10241a'); const sd = P(sx + 0.17, y + 0.78, mz + 6.2); R.ctx.fillStyle = '#ff3d3d'; R.ctx.fillRect(sd[0] - 4, sd[1] - 1, 8, 2.4);
      box({ x: sx + 0.38, y: y + 0.5, w: 0.08, d: 0.08, h: 12, z: mz + 6, c: '#8d98ad' });
      const tip = P(sx + 0.3, y + 0.6, mz + 17); line(P(sx + 0.42, y + 0.54, mz + 14), tip, '#7a7a8a', 2.2); line(tip, [tip[0] - 4, tip[1] - 2], '#ff9a3d', 1.6);
      dyn((t) => {
        const q = P(sx + 0.3, y + 0.6, mz + 18), C = R.ctx;
        for (let i = 0; i < 4; i++) { const ph = (t * 0.45 + i / 4) % 1; C.globalAlpha = Math.sin(ph * Math.PI) * 0.4; C.strokeStyle = '#dfe3ee'; C.lineWidth = 2; C.beginPath(); C.moveTo(q[0] - 3, q[1] - ph * 22); C.quadraticCurveTo(q[0] - 3 + Math.sin(t * 2 + i) * 5, q[1] - ph * 22 - 6, q[0] - 2 + Math.sin(t * 2.4 + i) * 4, q[1] - ph * 22 - 11); C.stroke(); }
        C.globalAlpha = 1; C.fillStyle = '#ff7a3a'; C.beginPath(); C.arc(q[0] - 4, q[1] + 1, 1.3 + 0.4 * Math.sin(t * 9), 0, 7); C.fill();
      });
      emit((t, env) => { const q = P(sx + 0.3, y + 0.6, mz + 17); R.glow(q[0] - 3, q[1], 16, '#ff8a3a', 0.2 + 0.3 * env.k); });
      // screwdriver set roll
      box({ x: x + 0.15, y: y + 0.15, w: 0.2, d: 0.7, h: 1.2, z: mz, c: '#3a3f55' });
      for (let i = 0; i < 6; i++) box({ x: x + 0.18 + i * 0.0, y: y + 0.18 + i * 0.11, w: 0.14, d: 0.07, h: 3, z: mz + 1.2, c: ['#ff4d6a', '#ffd36b', '#58d0ff', '#7dffb0', '#ff9a3d', '#b07bff'][i] });
      // parts trays
      box({ x: x + 3.15, y: y + 0.12, w: 0.5, d: 0.25, h: 2, z: mz, c: '#e9e6f5' });
      for (let i = 0; i < 6; i++) { const q = P(x + 3.2 + (i % 3) * 0.14, y + 0.2 + (i % 2) * 0.1, mz + 2); R.ctx.fillStyle = ['#ffd36b', '#c9cfdc', '#ff7ab8'][i % 3]; R.ctx.fillRect(q[0], q[1] - 1, 2.4, 2); }
      // magnifier lamp
      box({ x: x + 3.45, y: y + 0.85, w: 0.22, d: 0.22, h: 2.4, z: mz, c: '#363a52' });
      const l0 = P(x + 3.56, y + 0.96, mz + 2.4), l1 = P(x + 3.3, y + 0.7, mz + 36), l2 = P(x + 2.9, y + 0.8, mz + 30);
      R.ctx.beginPath(); R.ctx.moveTo(l0[0], l0[1]); R.ctx.lineTo(l1[0], l1[1]); R.ctx.lineTo(l2[0], l2[1]); R.ctx.strokeStyle = '#363a52'; R.ctx.lineWidth = 2.4; R.ctx.stroke();
      ell(l2[0], l2[1] + 2, 11, 6, 'rgba(255,255,255,.9)', '#363a52', 2); ell(l2[0], l2[1] + 2, 8, 4, 'rgba(210,235,255,.9)');
      emit((t, env) => { R.floorGlow(x + 2.4, y + 0.5, mz, 1.5, '#fff6d0', 0.1 + 0.3 * env.k); R.glow(l2[0], l2[1] + 2, 28, '#fff6d0', 0.08 + 0.3 * env.k); });
      // pegboard? tool hanging under (storage shelf)
      box({ x: x + 1.8, y: y + 0.2, w: 1.8, d: 0.9, h: 1.2, z: 8, c: '#6a7d9a' });
      box({ x: x + 1.9, y: y + 0.4, w: 0.5, d: 0.5, h: 5, z: 9.2, c: '#c9a06a' }); box({ x: x + 2.6, y: y + 0.35, w: 0.7, d: 0.6, h: 8, z: 9.2, c: '#58b8ff' });
    }
  });
  W.add({
    id: 'parts-rack', minx: 17.1, miny: 6.8, maxx: 17.95, maxy: 9.2, h: 100, solid: true,
    draw() {
      box({ x: 17.15, y: 6.9, w: 0.75, d: 2.2, h: 96, c: '#8a93a8' });
      for (let r = 0; r < 5; r++) {
        planeX(9.05, 17.9, 6 + r * 18, () => {
          for (let i = 0; i < 4; i++) {
            const bx = i * 17 + 2;
            rect(bx, -15, 15, 15, ['#ff6fa3', '#58d0ff', '#ffd36b', '#9d8bff', '#7dffb0'][(i + r) % 5], R.OUT, 1);
            rect(bx + 3, -8, 9, 5, 'rgba(255,255,255,.75)'); text(['M3', 'M2', 'SATA', 'USB', 'RAM'][(i + r) % 5], bx + 7.5, -4.2, 3.6, '#2a2147');
            rect(bx + 5, -3.4, 5, 1.2, 'rgba(0,0,0,.35)');
          }
          rect(0, 0, 72, 2, '#6a7388');
        });
      }
    }
  });
  W.add({
    id: 'repair-crate', minx: 13.3, miny: 7.4, maxx: 14.3, maxy: 8.4, h: 40, solid: true,
    draw() {
      box({ x: 13.35, y: 7.45, w: 0.9, d: 0.9, h: 22, c: '#c9a06a' }); box({ x: 13.45, y: 7.55, w: 0.7, d: 0.7, h: 14, z: 22, c: '#d8b27a' });
      faceY(8.35, 13.45, 14.15, 6, 18, '#a9814f'); planeY(13.5, 8.35, 7, () => { text('LINH KIỆN', 11, -2, 5, '#fffbe8'); });
      box({ x: 13.6, y: 7.6, w: 0.5, d: 0.4, h: 7, z: 36, c: '#23263c' });
    }
  });

  /* ======================= CAFE ======================= */
  W.add({
    id: 'cafe-table', minx: 9.05, miny: 9.95, maxx: 10.35, maxy: 11.25, h: 56, solid: true,
    draw() {
      const base = P(9.7, 10.6, 0), top = P(9.7, 10.6, 30);
      ell(base[0], base[1], 15, 7.5, '#5a3d2b', R.OUT, 1);
      rect(base[0] - 3, top[1], 6, 30, '#7a5640'); R.ctx.strokeStyle = R.OUT; R.ctx.lineWidth = 1; R.ctx.strokeRect(base[0] - 3, top[1], 6, 30);
      ell(top[0], top[1] + 4, 30, 15, '#a47850', R.OUT, 1);
      ell(top[0], top[1], 30, 15, '#fff2e0', R.OUT, 1);
      ell(top[0], top[1], 25, 12, 'rgba(255,170,190,.35)');
      R.ctx.save(); R.ctx.beginPath(); R.ctx.ellipse(top[0], top[1], 30, 15, 0, 0, 7); R.ctx.clip();
      R.ctx.fillStyle = '#ffd1dc'; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; R.ctx.beginPath(); R.ctx.arc(top[0] + Math.cos(a) * 28, top[1] + Math.sin(a) * 14, 3, 0, 7); R.ctx.fill(); } R.ctx.restore();
      Parts.cup(9.3, 10.85, 30, '#ffffff'); Parts.cup(10.1, 10.2, 30, '#ffd7e4');
      // teapot
      const tp = P(9.75, 10.7, 30);
      R.ctx.save(); R.ctx.translate(tp[0], tp[1]);
      ell(0, -7, 9, 7, '#7cc8e6', R.OUT, 1); ell(0, -13, 5, 2.2, '#5fa8c6', R.OUT, 1); circ(0, -16, 2.2, '#fff', R.OUT, 1);
      R.ctx.beginPath(); R.ctx.moveTo(8, -9); R.ctx.quadraticCurveTo(15, -14, 13, -17); R.ctx.strokeStyle = '#5fa8c6'; R.ctx.lineWidth = 3; R.ctx.stroke();
      R.ctx.beginPath(); R.ctx.arc(-10, -8, 4, 1.6, 4.6); R.ctx.strokeStyle = '#5fa8c6'; R.ctx.lineWidth = 2; R.ctx.stroke();
      R.ctx.restore();
      dyn((t) => { Parts.steamAt(tp[0] + 13, tp[1] - 18, t, 1.3, 1.2); });
      // pastry plate
      const pp = P(9.4, 10.2, 30);
      ell(pp[0], pp[1], 10, 4.6, '#fff', R.OUT, 1); circ(pp[0] - 3, pp[1] - 3, 3.2, '#ffb3c8', R.OUT, 0.8); circ(pp[0] + 2, pp[1] - 3, 3.2, '#9ee6c9', R.OUT, 0.8); circ(pp[0] + 6, pp[1] - 2, 3.2, '#ffe38a', R.OUT, 0.8);
      // flower vase
      const vp = P(10.15, 10.95, 30); rr(vp[0] - 3, vp[1] - 10, 6, 10, 2, '#9ad8ff', R.OUT, 1);
      [[-3, -16, '#ff7ab8'], [2, -18, '#ffd36b'], [4, -14, '#ff9ec4']].forEach((f) => { line([vp[0], vp[1] - 10], [vp[0] + f[0], vp[1] + f[1]], '#3cb06a', 1.2); circ(vp[0] + f[0], vp[1] + f[1], 3, f[2], R.OUT, 0.8); });
    }
  });
  W.add({
    id: 'yuki-chair', minx: 7.85, miny: 10.25, maxx: 8.05, maxy: 11.05, h: 62, solid: false, noShadow: false,
    draw() {
      const x = 8.0, y = 10.65;
      const sh = P(x + 0.2, y, 0); ell(sh[0], sh[1] + 1, 16, 8, 'rgba(0,0,0,.28)');
      [[x + 0.45, y - 0.3], [x + 0.45, y + 0.3], [x - 0.0, y - 0.3], [x - 0.0, y + 0.3]].forEach((p) => box({ x: p[0] - 0.04, y: p[1] - 0.04, w: 0.08, d: 0.08, h: 13, c: '#6b4a33' }));
      box({ x: x - 0.1, y: y - 0.4, w: 0.12, d: 0.8, h: 34, z: 13, c: '#8a5a40' });
      box({ x: x - 0.02, y: y - 0.4, w: 0.55, d: 0.8, h: 3, z: 13, c: '#8a5a40' });
      box({ x: x + 0.02, y: y - 0.36, w: 0.48, d: 0.72, h: 3.4, z: 16, c: '#ff9ec4', top: '#ffc2d8' });
      box({ x: x - 0.06, y: y - 0.3, w: 0.08, d: 0.6, h: 20, z: 20, c: '#ff9ec4' });
    }
  });
  W.add({
    id: 'tea-bar', minx: 7.0, miny: 8.0, maxx: 10.6, maxy: 8.8, h: 80, solid: true,
    draw() {
      const x = 7.0, y = 8.05, w = 3.6, d = 0.7;
      box({ x, y, w, d, h: 32, c: '#d7b08a', top: '#f0d3ad' });
      faceY(y + d, x + 0.1, x + w - 0.1, 3, 28, '#b98f68', R.OUT); faceY(y + d, x + 0.15, x + w - 0.15, 22, 24, '#f4e4cf');
      for (let i = 0; i < 3; i++) faceY(y + d, x + 0.25 + i * 1.15, x + 1.25 + i * 1.15, 5, 19, 'rgba(0,0,0,.1)', 'rgba(0,0,0,.25)', 1);
      planeY(x + 0.5, y + d, 10, () => { text('TRÀ · BÁNH', 22, -8, 8, '#a8445f'); });
      // kettle
      const k = P(x + 0.5, y + 0.35, 32); ell(k[0], k[1] - 8, 9, 8, '#c9cfdc', R.OUT, 1); rr(k[0] - 4, k[1] - 22, 8, 5, 2, '#3a3f55', R.OUT, 1);
      R.ctx.beginPath(); R.ctx.moveTo(k[0] + 8, k[1] - 10); R.ctx.lineTo(k[0] + 15, k[1] - 16); R.ctx.strokeStyle = '#c9cfdc'; R.ctx.lineWidth = 3; R.ctx.stroke();
      dyn((t) => Parts.steamAt(k[0] + 15, k[1] - 17, t, 0.5, 1));
      // jars
      for (let i = 0; i < 4; i++) { const p = P(x + 1.2 + i * 0.42, y + 0.35, 32); rr(p[0] - 5, p[1] - 17, 10, 17, 2, ['#9ad8a0', '#ffd36b', '#ff9ec4', '#b6a2ff'][i], R.OUT, 1); rr(p[0] - 5.5, p[1] - 20, 11, 4, 1.5, '#6b4a33', R.OUT, 1); rect(p[0] - 3, p[1] - 12, 6, 5, 'rgba(255,255,255,.7)'); }
      // cups stack + plant + shelf above
      for (let i = 0; i < 4; i++) { const p = P(x + 2.95, y + 0.35, 32 + i * 4); ell(p[0], p[1] - 3, 6, 2.6, '#fff', R.OUT, 1); }
      Parts.plant(x + 3.1, y + 0.2, 0.3, 32);
      box({ x: x + 0.2, y: y + 0.05, w: 2.8, d: 0.35, h: 1.6, z: 62, c: '#a47850' });
      for (let i = 0; i < 6; i++) { const p = P(x + 0.4 + i * 0.45, y + 0.25, 63.6); rr(p[0] - 4, p[1] - 11, 8, 11, 2, ['#ff9ec4', '#9ad8a0', '#ffe38a', '#b6a2ff', '#7cc8e6', '#ffb36b'][i], R.OUT, 1); }
      box({ x: x + 0.1, y: y + 0.05, w: 0.1, d: 0.35, h: 30, z: 33, c: '#8a5a40' }); box({ x: x + 3.0, y: y + 0.05, w: 0.1, d: 0.35, h: 30, z: 33, c: '#8a5a40' });
      emit((t, env) => { const p = P(x + 1.6, y + 0.3, 66); R.glow(p[0], p[1], 50, '#ffcf8a', 0.06 + 0.3 * env.k); });
    }
  });
  W.add({
    id: 'pastry-case', minx: 10.8, miny: 8.05, maxx: 13.0, maxy: 8.9, h: 66, solid: true,
    draw() {
      const x = 10.85, y = 8.1, w = 2.1, d = 0.75;
      box({ x, y, w, d, h: 18, c: '#f4e4cf', top: '#fff2e0' });
      faceY(y + d, x + 0.08, x + w - 0.08, 3, 15, '#e0c9a8', R.OUT);
      planeY(x + 0.2, y + d, 5, () => { text('BÁNH NGỌT', 34, -3, 7, '#a8445f'); });
      // inside shelves with pastries
      [18.5, 33].forEach((z, li) => {
        box({ x: x + 0.05, y: y + 0.05, w: w - 0.1, d: d - 0.1, h: 1.6, z, c: '#fffaf0' });
        for (let i = 0; i < 5; i++) {
          const p = P(x + 0.25 + i * 0.38, y + 0.5, z + 1.6);
          if ((i + li) % 3 === 0) { ell(p[0], p[1] - 4, 6, 4, '#e8a85a', R.OUT, 1); ell(p[0], p[1] - 6, 4, 2.4, '#f6c47a'); }
          else if ((i + li) % 3 === 1) { rr(p[0] - 5, p[1] - 9, 10, 9, 2, '#fff', R.OUT, 1); rect(p[0] - 5, p[1] - 9, 10, 4, '#ff9ec4'); circ(p[0], p[1] - 11, 2, '#ff4d6a'); }
          else { ell(p[0], p[1] - 4, 6, 4, '#7a4a2a', R.OUT, 1); ell(p[0], p[1] - 4, 2.6, 1.6, '#fff0'); circ(p[0] - 2, p[1] - 6, 1.2, '#fff'); }
        }
      });
      glassBox({ x, y, w, d, h: 32, z: 18, a: 0.13 });
      box({ x: x + 0.1, y: y + 0.1, w: w - 0.2, d: 0.1, h: 3, z: 50, c: '#fff6d8' });
      emit((t, env) => { const p = P(x + 1, y + 0.45, 36); R.glow(p[0], p[1], 52, '#ffd8a0', 0.1 + 0.35 * env.k); });
    }
  });
  W.add({
    id: 'menu-board', minx: 7.2, miny: 12.2, maxx: 7.9, maxy: 12.6, h: 60, solid: true,
    draw() {
      const p = P(7.5, 12.4, 0);
      R.ctx.save(); R.ctx.translate(p[0], p[1]); line([-10, 0], [-4, -48], '#6b4a33', 3); line([10, 0], [4, -48], '#6b4a33', 3);
      rr(-14, -50, 28, 30, 2, '#2b2a3a', '#a47850', 3);
      text('MENU', 0, -42, 6, '#ffd36b'); line([-9, -38], [9, -38], '#ffd36b', 0.8);
      text('Trà đào 25k', 0, -33, 4.5, '#fff'); text('Matcha 35k', 0, -27, 4.5, '#fff'); text('Bánh 20k', 0, -22, 4.5, '#ff9ec4');
      R.ctx.restore();
    }
  });
  W.add({ id: 'plant-cafe', minx: 12.7, miny: 12.7, maxx: 13.3, maxy: 13.3, h: 60, solid: true, draw() { Parts.plant(12.72, 12.72, 0.55, 0); } });
  W.add({ id: 'plant-cafe2', minx: 6.9, miny: 13.1, maxx: 7.5, maxy: 13.7, h: 60, solid: true, draw() { Parts.plant(6.95, 13.12, 0.5, 0, 'white'); } });
  W.add({
    id: 'cushions', minx: 11.0, miny: 11.5, maxx: 12.4, maxy: 12.6, h: 18, solid: false,
    draw() {
      [[11.5, 11.9, '#ff9ec4'], [12.0, 12.3, '#9ad8ff']].forEach((c) => {
        const p = P(c[0], c[1], 0); ell(p[0], p[1] + 1, 15, 7.5, 'rgba(0,0,0,.25)');
        ell(p[0], p[1] - 4, 14, 7, c[2], R.OUT, 1.2); ell(p[0], p[1] - 7, 10, 4.6, shade(c[2], 1.2)); circ(p[0], p[1] - 7, 1.6, shade(c[2], 0.7));
      });
    }
  });

  /* extra repair-zone mood: server rack / toolbox on the floor */
  W.add({
    id: 'toolbox', minx: 13.3, miny: 11.6, maxx: 14.1, maxy: 12.2, h: 24, solid: true,
    draw() {
      box({ x: 13.35, y: 11.65, w: 0.7, d: 0.5, h: 14, c: '#e0453a' }); box({ x: 13.35, y: 11.65, w: 0.7, d: 0.5, h: 3, z: 14, c: '#b83228' });
      faceY(12.15, 13.45, 13.95, 6, 11, '#c9cfdc', R.OUT); box({ x: 13.6, y: 11.8, w: 0.2, d: 0.2, h: 3, z: 17, c: '#3a3d58' });
    }
  });
  W.add({
    id: 'wall-storage', minx: 0.05, miny: 6.3, maxx: 0.9, maxy: 7.9, h: 104, solid: true,
    draw() {
      box({ x: 0.05, y: 6.3, w: 0.85, d: 1.6, h: 100, c: '#8a93a8' });
      for (let r = 0; r < 5; r++) {
        planeX(7.85, 0.9, 6 + r * 19, () => { for (let i = 0; i < 3; i++) { rect(i * 16 + 2, -16, 14, 16, ['#c9a06a', '#d8b27a', '#b88a52'][(i + r) % 3], R.OUT, 1); rect(i * 16 + 4, -11, 10, 6, '#fffbe8'); rect(i * 16 + 6, -8, 6, 1.2, 'rgba(0,0,0,.4)'); } rect(0, 0, 50, 2, '#6a7388'); });
      }
    }
  });
})();
