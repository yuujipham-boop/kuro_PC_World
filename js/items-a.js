/* Items: office, sales floor, storefront bay, neon signs */
(function () {
  'use strict';
  const R = window.KuroR, W = window.KuroWorld, Parts = window.KuroParts;
  const { P, box, faceY, faceX, quad, planeY, planeX, planeF, rect, circ, text, shade, mix, rgba, poly, line, ell, rr } = R;
  const dyn = (fn) => Parts.dyn(fn), emit = (fn) => Parts.emit(fn);
  const TW = 32;
  const WOOD = '#c9996a';

  /* helper: translucent glass box */
  function glassBox(o) {
    const x = o.x, y = o.y, w = o.w, d = o.d, h = o.h, z = o.z || 0, C = R.ctx;
    const a = o.a == null ? 0.16 : o.a;
    R.poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], 'rgba(190,220,255,' + a + ')', 'rgba(255,255,255,.55)', 1);
    R.poly([P(x + w, y + d, z), P(x + w, y, z), P(x + w, y, z + h), P(x + w, y + d, z + h)], 'rgba(150,190,255,' + a * 1.2 + ')', 'rgba(255,255,255,.4)', 1);
    R.poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], 'rgba(230,242,255,' + a * 1.5 + ')', 'rgba(255,255,255,.6)', 1);
    // streak highlight
    const a0 = P(x + w * 0.15, y + d, z + 2), a1 = P(x + w * 0.35, y + d, z + 2), b0 = P(x + w * 0.35, y + d, z + h - 2), b1 = P(x + w * 0.55, y + d, z + h - 2);
    R.poly([a0, a1, b0, [b1[0] - 0, b1[1]]].slice(0, 4), 'rgba(255,255,255,.14)');
  }

  Parts.glassBox = glassBox;

  function shelfFrame(x, y, w, d, h, levels, itemsFn, c) {
    c = c || '#b98550';
    faceY(y + 0.1, x, x + w, 0, h, '#3d2a24');
    levels.forEach((z) => box({ x, y, w, d, h: 2.4, z, c }));
    itemsFn();
    box({ x, y, w: 0.12, d, h, c: shade(c, 0.92) });
    box({ x: x + w - 0.12, y, w: 0.12, d, h, c: shade(c, 0.92) });
    box({ x: x - 0.04, y: y - 0.02, w: w + 0.08, d: d + 0.04, h: 3.4, z: h - 3.4, c: shade(c, 1.08) });
  }

  function priceTag(x, y, z, str, col) {
    planeY(x, y, z, () => {
      rect(0, -9, 24, 9, '#fffbe8', 'rgba(0,0,0,.4)', 0.6); rect(0, -9, 24, 2.2, col || '#ff4d6a');
      text(str, 12, -1.6, 5.6, '#2a2147', { weight: 800 });
    });
  }

  /* ---------- OFFICE ---------- */
  W.add({
    id: 'office-desk', minx: 0.85, miny: 0.1, maxx: 4.65, maxy: 1.5, h: 74, solid: true,
    draw() {
      box({ x: 0.9, y: 0.15, w: 3.7, d: 1.3, h: 4, z: 22, c: '#dcbd93', top: '#f2d9b2' });
      box({ x: 0.95, y: 0.2, w: 0.14, d: 1.2, h: 22, c: '#b89468' });
      box({ x: 3.2, y: 0.2, w: 1.35, d: 1.2, h: 22, c: '#c9a578' });
      faceY(1.4, 3.25, 4.5, 3, 20.5, '#b08e62', R.OUT);
      faceY(1.4, 3.3, 4.45, 12, 14, '#8a6a42');
      for (let i = 0; i < 3; i++) { faceY(1.4, 3.35, 4.4, 4 + i * 6.2, 9 + i * 6.2, 'rgba(0,0,0,.08)', 'rgba(0,0,0,.25)', 1); faceY(1.4, 3.72, 4.0, 6 + i * 6.2, 7.4 + i * 6.2, '#ffd36b'); }
      // under-desk shadow
      faceY(0.2, 1.1, 3.2, 0, 22, 'rgba(20,10,50,.35)');
      // dual monitors
      Parts.monitorY(1.15, 0.3, 26, 1.15, 22, 'doc', 1, '#e9e4f5');
      Parts.monitorY(2.4, 0.3, 26, 1.15, 22, 'code', 2);
      Parts.keyboard(1.7, 0.95, 1.0, 0.36, 26, 1, 'x');
      box({ x: 2.9, y: 1.0, w: 0.2, d: 0.28, h: 1.8, z: 26, c: '#dcdcf0' });
      // documents
      box({ x: 3.5, y: 0.35, w: 0.55, d: 0.42, h: 3.5, z: 26, c: '#fffdf4' });
      box({ x: 3.55, y: 0.4, w: 0.55, d: 0.42, h: 2.6, z: 29.5, c: '#fff6d8' });
      box({ x: 3.4, y: 0.95, w: 0.5, d: 0.38, h: 2, z: 26, c: '#d6f0ff' });
      box({ x: 3.46, y: 1.0, w: 0.5, d: 0.36, h: 1.4, z: 28, c: '#ffd7e4' });
      Parts.cup(1.15, 1.1, 26, '#ffffff');
      // lamp
      box({ x: 4.05, y: 0.25, w: 0.3, d: 0.3, h: 3, z: 26, c: '#363a52' });
      const a = P(4.2, 0.4, 29), b = P(3.8, 0.8, 52), c = P(3.4, 1.05, 47);
      R.ctx.beginPath(); R.ctx.moveTo(a[0], a[1]); R.ctx.lineTo(b[0], b[1]); R.ctx.lineTo(c[0], c[1]); R.ctx.strokeStyle = '#363a52'; R.ctx.lineWidth = 2.4; R.ctx.stroke();
      poly([[c[0] - 7, c[1] + 1], [c[0] + 7, c[1] + 1], [c[0] + 4, c[1] - 8], [c[0] - 4, c[1] - 8]], '#ffd36b', R.OUT, 1);
      emit((t, env) => { R.glow(c[0], c[1] + 3, 48, '#ffe7a0', 0.25 + 0.5 * env.k); R.floorGlow(3.5, 1.1, 26, 1.4, '#ffe7a0', 0.15 + 0.35 * env.k); });
      // desk fan
      const fp = P(0.98, 1.1, 26);
      box({ x: 0.95, y: 1.05, w: 0.3, d: 0.25, h: 2, z: 26, c: '#9aa8c8' });
      dyn((t) => {
        const C = R.ctx, q = P(1.1, 1.17, 33);
        C.save(); C.translate(q[0], q[1]);
        ell(0, 0, 7.5, 7.5, 'rgba(210,225,255,.25)', '#5a6a88', 1.2);
        C.rotate(t * 14); C.fillStyle = 'rgba(170,200,255,.8)';
        for (let b = 0; b < 4; b++) { C.rotate(Math.PI / 2); C.beginPath(); C.ellipse(3.5, 0, 3.6, 1.6, 0, 0, 7); C.fill(); }
        C.restore();
      });
      // pen cup + sticky notes on monitor
      box({ x: 2.2, y: 1.12, w: 0.18, d: 0.18, h: 6, z: 26, c: '#7cc8ff' });
      planeY(1.2, 0.4, 41, () => { rect(0, -6, 6, 6, '#ffe37a'); rect(8, -4, 6, 6, '#ffb3d1'); });
    }
  });
  W.add({
    id: 'filing', minx: 4.7, miny: 0.1, maxx: 5.4, maxy: 0.95, h: 58, solid: true,
    draw() {
      box({ x: 4.7, y: 0.1, w: 0.7, d: 0.85, h: 44, c: '#8d98ad' });
      for (let i = 0; i < 3; i++) { faceY(0.95, 4.78, 5.32, 3 + i * 14, 14 + i * 14, '#7c879c', R.OUT); faceY(0.95, 4.98, 5.12, 8 + i * 14, 9.6 + i * 14, '#ffd36b'); faceY(0.95, 4.86, 5.24, 10.5 + i * 14, 13 + i * 14, '#fffbe8'); }
      // printer on top
      box({ x: 4.76, y: 0.2, w: 0.55, d: 0.55, h: 6, z: 44, c: '#e9e6f5' });
      faceY(0.75, 4.82, 5.2, 46, 48, '#3a3f55'); box({ x: 4.9, y: 0.78, w: 0.3, d: 0.1, h: 0.8, z: 50, c: '#fff' });
    }
  });
  W.add({
    id: 'bookshelf', minx: 0.05, miny: 2.0, maxx: 0.9, maxy: 4.3, h: 112, solid: true,
    draw() {
      box({ x: 0.05, y: 2.0, w: 0.85, d: 2.3, h: 108, c: '#a87a52' });
      for (let k = 0; k < 5; k++) {
        const z0 = 6 + k * 20.5;
        faceX(0.9, 2.1, 4.2, z0, z0 + 18, '#4a2f20');
        Parts.booksX(2.15, 4.15, 0.9, z0, 15, 10 + k);
        faceX(0.9, 2.1, 4.2, z0 - 2, z0, '#c9996a');
      }
      // knick-knacks on top
      plantTop();
      function plantTop() { Parts.plant(0.2, 2.2, 0.35, 108); box({ x: 0.3, y: 3.2, w: 0.45, d: 0.45, h: 6, z: 108, c: '#ffd36b' }); ell(...P(0.5, 3.8, 112), 5, 5, '#7cc8ff', R.OUT, 1); }
    }
  });
  W.add({ id: 'office-plant', minx: 0.1, miny: 0.1, maxx: 0.8, maxy: 0.8, h: 60, solid: true, draw() { Parts.plant(0.12, 0.12, 0.65, 0); } });

  /* ---------- SALES : laptop shelf ---------- */
  W.add({
    id: 'shelf-laptops', minx: 5.5, miny: 0.05, maxx: 7.55, maxy: 0.95, h: 112, solid: true,
    draw() {
      const x = 5.5, y = 0.05, w = 2.05, d = 0.9;
      shelfFrame(x, y, w, d, 108, [0, 34, 70], () => {
        [2.4, 36.4, 72.4].forEach((z, li) => {
          for (let i = 0; i < 2; i++) {
            const lx = x + 0.15 + i * 0.95;
            if (li === 1 && i === 0) { box({ x: lx, y: y + 0.3, w: 0.7, d: 0.5, h: 10, z, c: '#f4a0c4' }); faceY(y + 0.8, lx + 0.08, lx + 0.62, z + 3, z + 8, '#fff', 'rgba(0,0,0,.3)'); continue; }
            Parts.laptop(lx, y + 0.28, z, ['#c9cfdc', '#2a2d40', '#f0c9d8', '#9fb8d8'][(li * 2 + i) % 4], ['code', 'video', 'doc', 'wave'][(li + i) % 4], li * 3 + i);
          }
          priceTag(x + 0.2, y + d, z - 0.6, ['14.9tr', '22.5tr', '9.9tr'][li], ['#ff4d6a', '#4cc98a', '#58b8ff'][li]);
          priceTag(x + 1.1, y + d, z - 0.6, ['18.2tr', '25.0tr', '11.5tr'][li], '#ffb347');
        });
      });
      planeY(x + 0.2, y + d, 86, () => { rect(0, -9, 70, 9, '#1b1730'); text('LAPTOP', 35, -2, 7, '#ffd36b', { spacing: 1, smooth: false }); });
    }
  });

  /* ---------- SALES : RGB prebuilt PCs ---------- */
  W.add({
    id: 'shelf-pcs', minx: 7.55, miny: 0.05, maxx: 9.65, maxy: 1.0, h: 112, solid: true,
    draw() {
      const x = 7.55, y = 0.05, w = 2.1, d = 0.95;
      shelfFrame(x, y, w, d, 108, [0, 52], () => {
        [2.4, 54.4].forEach((z, li) => {
          for (let i = 0; i < 3; i++) {
            const tx = x + 0.15 + i * 0.64;
            Parts.tower(tx, y + 0.18, z, 0.54, 0.62, 42, li * 3 + i, { hue: 190 + i * 70 + li * 40 });
          }
          priceTag(x + 0.15, y + d, z - 0.6, ['24.9tr', '35.5tr'][li], ['#ff4d6a', '#8b6cff'][li]);
          priceTag(x + 1.1, y + d, z - 0.6, ['31.0tr', '42.0tr'][li], '#58b8ff');
        });
      });
      planeY(x + 0.2, y + d, 86, () => { rect(0, -9, 66, 9, '#1b1730'); text('PC RGB', 33, -2, 7, '#ff7ab8', { spacing: 1, smooth: false }); });
    }
  });

  /* ---------- SALES : counter ---------- */
  W.add({
    id: 'counter', minx: 10.1, miny: 3.3, maxx: 14.3, maxy: 4.5, h: 74, solid: true,
    draw() {
      const x = 10.2, y = 3.35, w = 4.0, d = 1.1;
      box({ x, y, w, d, h: 34, c: '#f4effa', top: '#ffffff' });
      // front panel with glass display section
      faceY(y + d, x + 0.1, x + 1.9, 4, 30, '#13102a', R.OUT);
      [[x + 0.2, 20, '#58d0ff'], [x + 0.2, 8, '#ff7ab8']].forEach((s, i) => {
        planeY(x + 0.15, y + d, s[1] - 2, () => {
          for (let k = 0; k < 4; k++) { rect(k * 13 + 3, -9, 10, 9, ['#2a2d44', '#3a3f60'][k % 2], R.OUT, 0.8); rect(k * 13 + 4.5, -6, 7, 1.6, s[2]); rect(k * 13 + 4.5, -3.2, 7, 1, '#ffd36b'); }
        });
      });
      glassBox({ x: x + 0.1, y: y + d - 0.04, w: 1.8, d: 0.04, h: 26, z: 4, a: 0.2 });
      faceY(y + d, x + 2.05, x + w - 0.1, 22, 25, '#ff4da6'); faceY(y + d, x + 2.05, x + w - 0.1, 5, 20, '#e8e0f6', R.OUT);
      planeY(x + 2.25, y + d, 8, () => {
        text('クロ PC', 52, -2, 11, '#3de8ff', { weight: 900, spacing: 2, smooth: false });
        rect(8, 4, 88, 1.2, 'rgba(255,77,166,.55)');
      });
      faceX(x + w, y + 0.1, y + d - 0.1, 22, 25, '#ff4da6');
      // top: POS, printer, card reader, lucky cat
      box({ x: x + 2.4, y: y + 0.3, w: 0.2, d: 0.2, h: 8, z: 34, c: '#2c3048' });
      box({ x: x + 2.15, y: y + 0.25, w: 0.9, d: 0.1, h: 14, z: 42, c: '#262a40' });
      dyn((t) => planeY(x + 2.2, y + 0.35, 43.6, () => Parts.screenContent('pos', 0.8 * TW, 11, t, 5)));
      box({ x: x + 3.1, y: y + 0.35, w: 0.5, d: 0.45, h: 6, z: 34, c: '#e9e6f5' });
      box({ x: x + 3.18, y: y + 0.6, w: 0.34, d: 0.3, h: 6, z: 40, c: '#fffdf4', noHi: true });
      box({ x: x + 2.5, y: y + 0.62, w: 0.4, d: 0.28, h: 2.4, z: 34, c: '#3a3f55' });
      box({ x: x + 0.3, y: y + 0.3, w: 0.8, d: 0.55, h: 2, z: 34, c: '#4a4a66' });
      // maneki-neko
      const m = P(x + 1.6, y + 0.55, 34);
      R.ctx.save(); R.ctx.translate(m[0], m[1]);
      ell(0, -9, 8.5, 9, '#fff', R.OUT, 1); ell(0, -23, 8, 7, '#fff', R.OUT, 1);
      poly([[-7, -27], [-5, -34], [-1, -29]], '#fff', R.OUT, 1); poly([[7, -27], [5, -34], [1, -29]], '#fff', R.OUT, 1);
      ell(0, -9, 5, 3.4, '#ffd36b', R.OUT, 1); circ(-3, -24, 1, '#222'); circ(3, -24, 1, '#222'); ell(0, -21, 1.4, 1, '#ff7a9a');
      rr(-4, -17, 8, 3, 1.5, '#e8465a');
      R.ctx.restore();
      dyn((t) => {
        const C = R.ctx, q = P(x + 1.6, y + 0.55, 34), a = Math.sin(t * 3) * 0.5 - 0.2;
        C.save(); C.translate(q[0] + 7, q[1] - 12); C.rotate(a - 0.7);
        ell(0, -5, 3.2, 6.5, '#fff', R.OUT, 1); circ(0, -9, 1.3, '#ffb3c8');
        C.restore();
      });
      emit((t, env) => R.floorGlow(x + 2.6, y + 0.7, 34, 1.4, '#9de6ff', 0.1 + 0.3 * env.k));
    }
  });

  /* ---------- SALES : laptop display table ---------- */
  W.add({
    id: 'laptop-table', minx: 7.35, miny: 9.42, maxx: 8.9, maxy: 10.22, h: 50, solid: true,
    draw() {
      const tx = 7.4, ty = 9.48;
      box({ x: tx, y: ty, w: 1.5, d: 0.72, h: 20, c: '#c9996a', top: '#e8c08f' });
      box({ x: tx + 0.05, y: ty + 0.08, w: 1.4, d: 0.56, h: 4, z: 20, c: '#2a2447', top: '#3a3260' });
      for (let i = 0; i < 3; i++) {
        const x = tx + 0.12 + i * 0.46;
        Parts.laptop(x - 0.05, ty + 0.05, 24 + (i % 2) * 3, ['#c9cfdc', '#2a2d40', '#f0c9d8'][i], ['video', 'code', 'wave'][i], i + 20);
      }
      planeY(tx + 0.1, ty + 0.72, 8, () => { rect(0, -10, 72, 10, '#1b1730', R.OUT, 1); text('LAPTOP DEMO', 36, -3.2, 6, '#ffd36b', { weight: 800, smooth: false }); });
      emit((t, env) => R.floorGlow(tx + 0.75, ty + 0.45, 0, 1.6, '#58b8ff', 0.06 + 0.22 * env.k));
    }
  });

  function glassPedestal(id, minx, miny, hue, label, accent) {
    W.add({
      id, minx, miny, maxx: minx + 0.9, maxy: miny + 0.84, h: 66, solid: true,
      draw() {
        const x = minx + 0.03, y = miny + 0.03, w = 0.84, d = 0.78;
        box({ x, y, w, d, h: 4, c: '#161a30', top: '#262c4c' });
        box({ x: x + 0.05, y: y + 0.05, w: w - 0.1, d: d - 0.1, h: 14, z: 4, c: '#232848', top: '#3a4272' });
        faceY(y + d - 0.05, x + 0.08, x + w - 0.08, 6, 8, accent);
        faceX(x + w - 0.05, y + 0.08, y + d - 0.08, 6, 8, '#3de8ff');
        [[x + 0.1, y + d - 0.06], [x + w - 0.12, y + d - 0.06]].forEach((s) => { const p = P(s[0], s[1], 3); circ(p[0], p[1], 1.1, '#aab2cc', '#2a3048', 0.6); });
        box({ x: x + 0.02, y: y + 0.02, w: w - 0.04, d: d - 0.04, h: 1.4, z: 18, c: '#0e1226', top: '#1a2040' });
        Parts.tower(x + 0.18, y + 0.14, 19.4, 0.48, 0.48, 36, id.length * 7, { hue, c: '#15162a' });
        const c0 = P(x + 0.44, y + 0.62, 19.4), c1 = P(x + 0.56, y + 0.7, 8);
        R.ctx.beginPath(); R.ctx.moveTo(c0[0], c0[1]); R.ctx.bezierCurveTo(c0[0] + 7, c0[1] + 6, c1[0] + 8, c1[1] - 5, c1[0], c1[1]);
        R.ctx.strokeStyle = '#0a0c18'; R.ctx.lineWidth = 1.6; R.ctx.stroke();
        glassBox({ x, y, w, d, h: 42, z: 19, a: 0.12 });
        const t0 = P(x + 0.02, y + d - 0.02, 61), t1 = P(x + w - 0.02, y + d - 0.02, 61);
        line(t0, t1, 'rgba(230,248,255,.85)', 1.1);
        planeY(x + 0.12, y + d, 9.4, () => { text(label, 28, -1.2, 4.6, '#fff', { weight: 800, smooth: false }); });
        emit((t, env) => {
          R.floorGlow(x + 0.42, y + 0.45, 0, 1.5, accent, 0.07 + 0.26 * env.k);
          const p = P(x + 0.42, y + 0.4, 46); R.glow(p[0], p[1], 52, accent, 0.08 + 0.2 * env.k);
          const f = W.flick(t, id.length);
          const q = P(x + w - 0.1, y + d - 0.07, 60); R.glow(q[0], q[1], 7, '#7dffb0', 0.5 * f);
        });
      }
    });
  }
  glassPedestal('pedestal-rgb-a', 7.2, 6.85, 300, 'RGB #A', '#ff4da6');
  glassPedestal('pedestal-rgb-b', 9.0, 6.85, 190, 'RGB #B', '#3de8ff');

  W.add({
    id: 'figure-case', minx: 9.95, miny: 9.42, maxx: 10.95, maxy: 10.25, h: 92, solid: true,
    draw() {
      const x = 10.0, y = 9.47, w = 0.9, d = 0.72;
      box({ x, y, w, d, h: 12, c: '#2a2147', top: '#3a2f66' });
      faceY(y + d, x + 0.06, x + w - 0.06, 3, 5, '#ff4da6');
      [0.18, 0.4, 0.62].forEach((f, i) => {
        const z = 12 + i * 0, bx = x + 0.1 + i * 0.27;
        box({ x: bx, y: y + 0.2, w: 0.2, d: 0.2, h: 3, z, c: '#e8e0f6', top: '#fff' });
        const p = P(bx + 0.1, y + 0.3, z + 3);
        const col = ['#ff7ab8', '#3de8ff', '#ffd36b'][i];
        R.ctx.save(); R.ctx.translate(p[0], p[1]);
        poly([[-4, 0], [4, 0], [3, -12], [-3, -12]], col, R.OUT, 0.7);
        ell(0, -16, 4.4, 4.2, '#fde6d8', R.OUT, 0.7);
        poly([[-4.4, -17], [-3.6, -22], [-1, -19]], '#14101e'); poly([[4.4, -17], [3.6, -22], [1, -19]], '#14101e');
        ell(0, -18, 4.6, 2.6, '#14101e'); circ(-1.6, -15.6, 0.7, '#14101e'); circ(1.6, -15.6, 0.7, '#14101e');
        R.ctx.restore();
      });
      box({ x: x + 0.04, y: y + 0.04, w: w - 0.08, d: d - 0.08, h: 1.4, z: 38, c: '#e8e0f6' });
      [0.2, 0.45, 0.7].forEach((f, i) => { const p = P(x + 0.1 + i * 0.27, y + 0.3, 38 + 1.4); circ(p[0], p[1] - 3, 2, ['#ff4da6', '#3de8ff', '#ffd36b'][i], R.OUT, 0.5); });
      glassBox({ x, y, w, d, h: 56, z: 12, a: 0.12 });
      const t0 = P(x + 0.02, y + d - 0.02, 68), t1 = P(x + w - 0.02, y + d - 0.02, 68);
      line(t0, t1, '#ff7ab8', 1.6);
      planeY(x + 0.1, y + d, 5, () => { text('FIGURE', 28, -1.2, 5, '#ffe0f0', { weight: 800, smooth: false }); });
      emit((t, env) => { const p = P(x + 0.45, y + 0.35, 52); R.glow(p[0], p[1], 52, '#ff7ab8', 0.08 + 0.22 * env.k); R.floorGlow(x + 0.45, y + 0.5, 0, 1.4, '#ff7ab8', 0.06 + 0.2 * env.k); });
    }
  });

  W.add({
    id: 'counter-holo', minx: 11.55, miny: 2.15, maxx: 12.85, maxy: 2.85, h: 120, solid: false,
    draw() {
      const x = 12.05, y = 2.2;
      box({ x: x - 0.05, y: y - 0.05, w: 1.15, d: 0.08, h: 4, z: 96, c: '#2a3048' });
      const p = P(x + 0.52, y + 0.35, 0);
      R.ctx.save(); R.ctx.translate(p[0], p[1]);
      rr(-38, -88, 76, 72, 4, 'rgba(12,18,48,.45)', 'rgba(61,232,255,.65)', 1.2);
      rr(-32, -80, 64, 58, 3, 'rgba(20,30,70,.55)', 'rgba(255,77,166,.45)', 1);
      text('KURO', 0, -62, 11, '#3de8ff', { weight: 900, smooth: false });
      text('SUPPORT', 0, -48, 8, '#ff7ab8', { weight: 800, smooth: false });
      for (let i = 0; i < 5; i++) {
        R.ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + (i % 2) * 0.1) + ')';
        R.ctx.fillRect(-28 + i * 12, -38 + (i % 3) * 6, 8, 2);
      }
      R.ctx.restore();
    },
    dyns: [(t) => {
      const p = P(12.57, 2.55, 108 + Math.sin(t * 2.5) * 5);
      R.ctx.save(); R.ctx.globalAlpha = 0.45 + 0.25 * Math.sin(t * 3.2);
      R.glow(p[0], p[1], 40, '#3de8ff', 0.2); R.ctx.restore();
    }]
  });

  /* ---------- SALES : gaming chairs ---------- */
  W.add({
    id: 'gaming-chairs', minx: 14.35, miny: 4.62, maxx: 15.95, maxy: 5.28, h: 70, solid: true,
    draw() {
      [['#ff4da6', '#16131f'], ['#3de8ff', '#16131f']].forEach((c, i) => {
        const x = 14.4 + i * 0.82, y = 4.68;
        const b = P(x + 0.45, y + 0.45, 0);
        ell(b[0], b[1] + 1, 15, 7, 'rgba(0,0,0,.3)');
        box({ x: x + 0.35, y: y + 0.35, w: 0.2, d: 0.2, h: 12, c: '#3a3d58' });
        box({ x: x + 0.05, y: y + 0.05, w: 0.8, d: 0.8, h: 5, z: 12, c: c[1], top: shade(c[1], 1.6) });
        box({ x: x + 0.05, y: y + 0.05, w: 0.1, d: 0.8, h: 36, z: 15, c: c[1] });
        box({ x: x + 0.02, y: y + 0.12, w: 0.16, d: 0.66, h: 30, z: 17, c: c[0], top: shade(c[0], 1.2) });
        box({ x: x + 0.08, y: y + 0.28, w: 0.1, d: 0.34, h: 12, z: 50, c: c[0] });
        box({ x: x + 0.05, y: y + 0.82, w: 0.8, d: 0.06, h: 3, z: 12, c: c[0] });
      });
      priceTag(15.0, 5.05, 0, 'GHẾ GAMING', '#ff4da6');
    }
  });

  /* ---------- storefront bay: showcase PC with anime panel ---------- */
  W.add({
    id: 'showcase', minx: 9.75, miny: 0.12, maxx: 11.55, maxy: 1.45, h: 100, solid: true,
    draw() {
      const x = 10.2, y = 0.25;
      box({ x, y, w: 1.8, d: 1.15, h: 12, c: '#241c40', top: '#352a5c' });
      faceY(y + 1.15, x + 0.05, x + 1.75, 2, 4, '#ff4da6'); faceX(x + 1.8, y + 0.05, y + 1.1, 2, 4, '#3de8ff');
      // tower
      const tx = x + 0.4, ty = y + 0.2, tw = 1.0, td = 0.75, th = 70;
      box({ x: tx, y: ty, w: tw, d: td, h: th, z: 12, c: '#15162a' });
      // +x face: anime art panel
      planeX(ty + td, tx + tw, 14, () => {
        const C = R.ctx, w = td * TW, h = th - 4;
        let g = C.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, '#1b1060'); g.addColorStop(0.55, '#8a3fc0'); g.addColorStop(1, '#ff7ab8');
        rect(1, -h, w - 2, h, g);
        circ(w * 0.62, -h * 0.72, 11, '#fff0cf'); circ(w * 0.62, -h * 0.72, 11, null, 'rgba(255,255,255,.6)', 2);
        for (let i = 0; i < 14; i++) { C.fillStyle = 'rgba(255,255,255,' + (0.4 + (i % 3) * 0.2) + ')'; C.fillRect((i * 37) % (w - 4) + 2, -((i * 53) % (h * 0.7)) - h * 0.2, 1.4, 1.4); }
        // chibi silhouette with cat ears
        C.fillStyle = '#0d0820';
        C.beginPath(); C.moveTo(w * 0.16, 0); C.lineTo(w * 0.22, -h * 0.34); C.quadraticCurveTo(w * 0.5, -h * 0.4, w * 0.76, -h * 0.34); C.lineTo(w * 0.84, 0); C.closePath(); C.fill();
        ell(w * 0.5, -h * 0.5, 9.5, 9, '#0d0820'); poly([[w * 0.5 - 9, -h * 0.55], [w * 0.5 - 8, -h * 0.66], [w * 0.5 - 2, -h * 0.58]], '#0d0820'); poly([[w * 0.5 + 9, -h * 0.55], [w * 0.5 + 8, -h * 0.66], [w * 0.5 + 2, -h * 0.58]], '#0d0820');
        circ(w * 0.5 - 3.4, -h * 0.5, 1.5, '#ffbf3d'); circ(w * 0.5 + 3.4, -h * 0.5, 1.5, '#ffbf3d');
        C.strokeStyle = '#b26bff'; C.lineWidth = 2; C.beginPath(); C.arc(w * 0.5, -h * 0.45, 12, 0.3, 2.84); C.stroke();
        text('黒', w * 0.5, -h * 0.82, 11, '#fff', { stroke: 'rgba(0,0,0,.4)', strokeW: 2 });
        rect(1, -h, w - 2, h, null, 'rgba(255,255,255,.35)', 1.2);
      });
      // +y face glass with fans
      Parts.tower(tx, ty, 12, tw, td, th, 9, { hue: 320, c: '#15162a' });
      box({ x: tx - 0.02, y: ty - 0.02, w: tw + 0.04, d: 0.06, h: 3, z: 12 + th, c: '#2a2d44' });
      // sign
      planeY(x, y + 1.15, 4, () => { text('KURO BUILD #01 — 39.990.000đ', 28, -10.5, 5.4, '#ffd36b', { weight: 800 }); });
      emit((t, env) => {
        const f = W.flick(t, 2);
        R.floorGlow(x + 1.4, y + 1.6, 0, 2.2, '#ff4da6', (0.12 + 0.4 * env.k) * f);
        const p = P(x + 0.9, y + 0.6, 40); R.glow(p[0], p[1], 90, '#b26bff', (0.12 + 0.35 * env.k));
      });
    }
  });

  /* ---------- storefront bay: glass display case with parts (under window B) ---------- */
  W.add({
    id: 'parts-case', minx: 5.52, miny: 1.12, maxx: 6.38, maxy: 4.08, h: 108, solid: true,
    draw() {
      const x = 5.55, y = 1.15, w = 0.78, d = 2.85;
      shelfFrame(x, y, w, d, 102, [0, 34, 68], () => {
        const tiers = [
          { z: 4, label: 'CPU', col: '#58b8ff' },
          { z: 38, label: 'GPU', col: '#76b900' },
          { z: 72, label: 'RAM', col: '#ff4d6a' }
        ];
        tiers.forEach((t) => {
          for (let i = 0; i < 2; i++) {
            box({ x: x + 0.12 + i * 0.32, y: y + 0.25 + i * 0.15, w: 0.26, d: 0.42, h: 8, z: t.z, c: '#20233a' });
            planeY(x + 0.05, y + d, t.z - 2, () => {
              rect(0, -9, 52, 9, '#1b1730', R.OUT, 0.6);
              text(t.label, 26, -2, 5.5, t.col, { weight: 800, smooth: false });
            });
          }
        });
        [[x + 0.14, y + 0.22, '#2a2d44'], [x + 0.48, y + 0.55, '#3a4a7a']].forEach((s, i) => {
          box({ x: s[0], y: s[1], w: 0.22, d: 0.18, h: 1.2, z: 92, c: s[2] });
        });
        planeY(x + 0.05, y + d, 88, () => { text('SSD', 26, -2, 5.5, '#ffd36b', { weight: 800 }); });
        planeY(x + 0.42, y + d, 88, () => { text('PSU', 26, -2, 5.5, '#9d8bff', { weight: 800 }); });
      });
      planeX(y + d - 0.06, x + w + 0.004, 100, () => {
        rect(0, -11, 86, 11, '#0f0b24', 'rgba(61,232,255,.55)', 0.8);
        rect(1.5, -1.8, 83, 1, 'rgba(255,77,166,.7)');
        text('LINH KIỆN', 43, -3, 6.2, '#c8f0ff', { weight: 800, spacing: 0.6, smooth: false });
      });
      emit((t, env) => R.floorGlow(x + 0.4, y + 1.6, 0, 2.2, '#9d8bff', 0.08 + 0.25 * env.k));
    }
  });
  W.add({
    id: 'umbrella-stand', minx: 14.58, miny: 0.15, maxx: 15.08, maxy: 0.7, h: 50, solid: true,
    draw() {
      const p = P(14.83, 0.45, 0);
      R.ctx.save(); R.ctx.translate(p[0], p[1]);
      ['#ff7ab8', '#58d0ff', '#ffd36b'].forEach((c, i) => { line([-6 + i * 6, -14], [-9 + i * 8, -44 + i * 2], '#333', 2); poly([[-12 + i * 8, -44 + i * 2], [-6 + i * 8, -44 + i * 2], [-8 + i * 8, -26]], c, R.OUT, 1); });
      poly([[-9, 0], [9, 0], [8, -18], [-8, -18]], '#3a3d58', R.OUT, 1); ell(0, -18, 8, 3, '#2a2d44', R.OUT, 1); ell(0, 0, 9, 3, '#2a2d44');
      R.ctx.restore();
    }
  });

  W.add({
    id: 'holo-mascot', minx: 11.85, miny: 2.05, maxx: 12.45, maxy: 2.62, h: 88, solid: false,
    draw() {
      const p = P(12.15, 2.335, 0);
      R.ctx.save(); R.ctx.translate(p[0], p[1]);
      rect(-22, -2, 44, 3, '#2a3048', '#3de8ff', 0.6);
      ell(0, -32, 16, 20, 'rgba(61,232,255,.12)');
      rr(-14, -58, 28, 54, 4, 'rgba(30,20,60,.35)', 'rgba(61,232,255,.75)', 1.2);
      circ(0, -44, 9, 'rgba(255,77,166,.25)', '#ff4da6', 1);
      ell(0, -30, 10, 12, 'rgba(157,139,255,.35)', '#9d8bff', 1);
      text('♪', 0, -28, 11, '#fff', { weight: 900 });
      R.ctx.restore();
    },
    dyns: [(t) => {
      const p = P(12.15, 2.335, 56 + Math.sin(t * 2.2) * 4);
      R.ctx.save(); R.ctx.translate(p[0], p[1]); R.ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 3);
      ell(0, 0, 20, 26, 'rgba(61,232,255,.18)'); R.ctx.restore();
    }]
  });

  W.add({
    id: 'standee', minx: 11.72, miny: 0.88, maxx: 12.32, maxy: 1.38, h: 100, solid: true,
    draw() {
      const p = P(12.02, 1.13, 0);
      R.ctx.save(); R.ctx.translate(p[0], p[1]);
      ell(0, 1, 14, 6, 'rgba(0,0,0,.3)');
      rr(-18, -92, 36, 90, 6, '#fff7e8', R.OUT, 1.4);
      rr(-14, -88, 28, 56, 4, '#1b1060');
      ell(0, -62, 10, 9.5, '#14101e'); poly([[-10, -68], [-9, -80], [-2, -71]], '#14101e'); poly([[10, -68], [9, -80], [2, -71]], '#14101e');
      circ(-3.5, -62, 1.6, '#ffbf3d'); circ(3.5, -62, 1.6, '#ffbf3d');
      R.rr(-8, -52, 16, 16, 4, '#14101e'); rr(-4, -48, 8, 3, 1.5, '#b26bff');
      text('SALE', 0, -22, 14, '#ff4d6a', { stroke: '#fff', strokeW: 3 }); text('-20%', 0, -8, 11, '#3a2f5e');
      R.ctx.restore();
    }
  });
  W.add({ id: 'plant-sales', minx: 17.0, miny: 4.6, maxx: 17.8, maxy: 5.4, h: 70, solid: true, draw() { Parts.plant(17.05, 4.65, 0.7, 0); } });
  W.add({ id: 'plant-aisle', minx: 5.2, miny: 7.1, maxx: 5.8, maxy: 7.7, h: 60, solid: true, draw() { Parts.plant(5.25, 7.15, 0.55, 0, 'white'); } });

  /* ---------- primary storefront sign (left wall, single layout — no duplicate slogans) ---------- */
  (function () {
    const LX = (y) => (R.G.ROWS - y) * 32;
    const SIGN_Y = 10.0;
    const base = (t, env, glowOnly) => {
      const f = W.flick(t, 1), x = LX(SIGN_Y), w = 4.4 * 32, cx = x + w / 2, C = R.ctx;
      const top = -R.G.WH + 12;
      planeX(R.G.ROWS, 0, 0, () => {
        const a = (glowOnly ? 0.92 : 0.6 + 0.4 * env.k) * (0.4 + 0.6 * f);
        C.globalAlpha = a;
        if (glowOnly) { C.shadowColor = '#ff4da6'; C.shadowBlur = 14; }
        text('クロ', cx - 18, top + 22, 22, glowOnly ? '#ff7ab8' : '#ffd0ea', { stroke: '#ff4da6', strokeW: glowOnly ? 4 : 2, weight: 900, smooth: false });
        text('PC', cx + 22, top + 22, 22, glowOnly ? '#7df8ff' : '#d4faff', { stroke: '#3de8ff', strokeW: glowOnly ? 4 : 2, weight: 900, smooth: false });
        C.shadowBlur = 0;
        text('KURO PC', cx, top + 42, 13, glowOnly ? '#fff' : '#ebe6ff', { weight: 800, spacing: 2.5, smooth: false });
        C.globalAlpha = (glowOnly ? 0.88 : 0.55 + 0.45 * env.k) * (0.45 + 0.55 * W.flick(t, 5));
        if (glowOnly) { C.shadowColor = '#9d8bff'; C.shadowBlur = 8; }
        text('Where the dream come true', cx, top + 58, 9.5, glowOnly ? '#e8f4ff' : '#c8e8ff', { weight: 600, spacing: 0.4, smooth: false });
        C.shadowBlur = 0; C.globalAlpha = 1;
      });
    };
    W.wallDyns.push((t, env) => base(t, env, false));
    W.wallEmits.push((t, env) => {
      if (env.k > 0.2) { ctxSave(); base(t, env, true); ctxRestore(); }
      const f = W.flick(t, 1);
      const p = P(0, 4.4, 138);
      R.glow(p[0], p[1], 150, '#ff4da6', (0.05 + 0.4 * env.k) * f);
      R.floorGlow(3.5, 4.4, 0, 3.5, '#ff4da6', (0.04 + 0.2 * env.k) * f);
      // LED strips (studio wall)
      const q = P(0, 11, 20 + 158 - 20);
      R.glow(q[0], q[1], 120, '#3de8ff', 0.04 + 0.22 * env.k);
    });
    function ctxSave() { R.ctx.save(); } function ctxRestore() { R.ctx.restore(); }
    // LED cove strips on studio wall
    W.wallDyns.push((t, env) => {
      planeX(R.G.ROWS, 0, 20, () => {
        const C = R.ctx, g = C.createLinearGradient(LX(13.6), 0, LX(8.2), 0);
        g.addColorStop(0, R.hsl(180 + t * 20, 100, 60)); g.addColorStop(1, R.hsl(320 + t * 20, 100, 65));
        C.fillStyle = g; C.fillRect(LX(13.6), -154, 5.4 * 32, 2.6);
        C.globalAlpha = 0.2 + 0.3 * env.k; C.fillRect(LX(13.6), -151, 5.4 * 32, 7); C.globalAlpha = 1;
      });
    });
  })();
})();
