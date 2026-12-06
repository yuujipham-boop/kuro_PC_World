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
    id: 'bookshelf', minx: 0.05, miny: 2.0, maxx: 0.9, maxy: 4.3, h: 98, solid: true,
    draw() {
      box({ x: 0.05, y: 2.0, w: 0.85, d: 2.3, h: 96, c: '#a87a52' });
      for (let k = 0; k < 5; k++) {
        const z0 = 5 + k * 17;
        faceX(0.9, 2.1, 4.2, z0, z0 + 15, '#4a2f20');
        Parts.booksX(2.15, 4.15, 0.9, z0, 13, 10 + k);
        faceX(0.9, 2.1, 4.2, z0 - 2, z0, '#c9996a');
      }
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
      planeY(x + 0.2, y + d, 100, () => { rect(0, -9, 70, 9, '#1b1730'); text('LAPTOP', 35, -2, 7, '#ffd36b', { spacing: 1 }); });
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
      planeY(x + 0.2, y + d, 100, () => { rect(0, -9, 66, 9, '#1b1730'); text('PC RGB', 33, -2, 7, '#ff7ab8', { spacing: 1 }); });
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
      planeY(x + 2.25, y + d, 8, () => { text('KURO PC', 52, 0, 12, '#3a2f5e', { spacing: 1.5 }); text('Where the dream come true', 52, 7.5, 5.8, '#8b6cff', { style: 'italic' }); });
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
    id: 'laptop-table', minx: 5.9, miny: 3.6, maxx: 8.9, maxy: 4.5, h: 50, solid: true,
    draw() {
      box({ x: 5.95, y: 3.65, w: 2.9, d: 0.8, h: 20, c: '#c9996a', top: '#e8c08f' });
      box({ x: 6.05, y: 3.75, w: 2.7, d: 0.6, h: 4, z: 20, c: '#2a2447', top: '#3a3260' });
      for (let i = 0; i < 4; i++) {
        const x = 6.1 + i * 0.65;
        box({ x, y: 3.9, w: 0.55, d: 0.3, h: 3 + (i % 2) * 3, z: 24, c: '#e9e6f5' });
        Parts.laptop(x - 0.05, 3.72, 27 + (i % 2) * 3, ['#c9cfdc', '#2a2d40', '#f0c9d8', '#9fb8d8'][i], ['video', 'code', 'wave', 'doc'][i], i + 20);
      }
      planeY(6.1, 4.45, 8, () => { rect(0, -11, 94, 11, '#1b1730', R.OUT, 1); text('GAMING · VĂN PHÒNG · ĐỒ HỌA', 47, -3.5, 6.2, '#ffd36b'); });
    }
  });

  /* ---------- SALES : gaming chairs ---------- */
  function drawGamingChair(accent, x, y) {
    const C = R.ctx;
    const dark = '#16131f';
    const frame = '#2c2740';
    const floor = P(x + 0.2, y + 0.22, 0);
    const round = (x0, y0, w, h, r) => {
      C.beginPath();
      if (C.roundRect) C.roundRect(x0, y0, w, h, r);
      else C.rect(x0, y0, w, h);
    };
    C.save();
    C.translate(Math.round(floor[0]), Math.round(floor[1]));
    C.lineJoin = 'round';
    C.lineCap = 'round';
    C.fillStyle = 'rgba(0,0,0,.28)';
    C.beginPath(); C.ellipse(0, 4, 16, 6.5, 0, 0, Math.PI * 2); C.fill();
    C.translate(0, -6);
    C.scale(1.12, 1.12);
    C.save();
    C.scale(1, 0.46);
    C.strokeStyle = frame;
    C.lineWidth = 2.2;
    for (let i = 0; i < 5; i++) {
      const a = (-90 + i * 72) * Math.PI / 180;
      const wx = Math.cos(a) * 16, wy = Math.sin(a) * 16;
      C.beginPath(); C.moveTo(0, 0); C.lineTo(wx, wy); C.stroke();
      C.fillStyle = '#14121c';
      C.beginPath(); C.arc(wx, wy, 3.4, 0, Math.PI * 2); C.fill();
      C.strokeStyle = '#6e6884'; C.lineWidth = 1; C.stroke();
      C.fillStyle = '#c8c4d8';
      C.beginPath(); C.arc(wx - 0.7, wy - 0.8, 0.85, 0, Math.PI * 2); C.fill();
      C.strokeStyle = frame; C.lineWidth = 2.2;
    }
    C.fillStyle = '#3a3450';
    C.beginPath(); C.arc(0, 0, 3.2, 0, Math.PI * 2); C.fill();
    C.strokeStyle = '#8a84a4'; C.lineWidth = 1; C.stroke();
    C.restore();
    C.fillStyle = '#3a3d58';
    C.fillRect(-1.6, -19, 3.2, 19);
    C.fillStyle = '#6a6688';
    C.fillRect(-2.7, -8, 5.4, 2.2);
    C.fillStyle = dark;
    C.beginPath(); C.ellipse(0, -18, 12.4, 6.2, 0, 0, Math.PI * 2); C.fill();
    C.strokeStyle = 'rgba(22,10,40,.55)'; C.lineWidth = 1; C.stroke();
    C.fillStyle = accent;
    C.beginPath(); C.ellipse(0, -20.2, 10.6, 4.4, 0, 0, Math.PI * 2); C.fill();
    C.fillStyle = 'rgba(255,255,255,.4)';
    C.beginPath(); C.ellipse(-3, -21.2, 4, 1.2, -0.35, 0, Math.PI * 2); C.fill();
    [-1, 1].forEach((side) => {
      const x0 = side * 11.2 - 2.5;
      C.fillStyle = frame;
      round(x0, -31, 5, 13, 2); C.fill();
      C.fillStyle = accent;
      round(x0 - 0.2, -32.2, 5.4, 4.2, 1.6); C.fill();
      C.fillStyle = 'rgba(255,255,255,.35)';
      round(x0 + 0.6, -31.6, 2.2, 1.4, 0.6); C.fill();
    });
    C.beginPath();
    C.moveTo(-8.2, -22);
    C.quadraticCurveTo(-13.2, -34, -10.6, -46);
    C.quadraticCurveTo(-7.4, -54, 0, -55);
    C.quadraticCurveTo(7.4, -54, 10.6, -46);
    C.quadraticCurveTo(13.2, -34, 8.2, -22);
    C.closePath();
    C.fillStyle = accent; C.fill();
    C.strokeStyle = dark; C.lineWidth = 1.6; C.stroke();
    C.beginPath();
    C.moveTo(-4.4, -28);
    C.quadraticCurveTo(-6.4, -38, -3.8, -46);
    C.quadraticCurveTo(0, -50, 3.8, -46);
    C.quadraticCurveTo(6.4, -38, 4.4, -28);
    C.closePath();
    C.fillStyle = shade(accent, 0.76); C.fill();
    C.strokeStyle = 'rgba(255,255,255,.55)'; C.lineWidth = 1;
    C.beginPath(); C.moveTo(0, -30); C.lineTo(0, -45); C.stroke();
    C.fillStyle = frame;
    C.fillRect(-1.3, -58.2, 2.6, 4.6);
    C.beginPath(); C.ellipse(0, -61.2, 7.2, 4.3, 0, 0, Math.PI * 2);
    C.fillStyle = accent; C.fill();
    C.strokeStyle = dark; C.lineWidth = 1.4; C.stroke();
    C.fillStyle = 'rgba(255,255,255,.45)';
    C.beginPath(); C.ellipse(-2.1, -62.2, 2.6, 1.1, -0.2, 0, Math.PI * 2); C.fill();
    C.restore();
  }
  W.add({
    id: 'gaming-chairs', minx: 5.3, miny: 5.3, maxx: 8.5, maxy: 6.2, h: 70, solid: true,
    draw() {
      [['#ff4da6'], ['#3de8ff'], ['#9d8bff']].forEach((c, i) => {
        drawGamingChair(c[0], 5.35 + i * 1.05, 5.35);
      });
      priceTag(6.2, 6.2, 0, 'GHẾ GAMING', '#ff4da6');
    }
  });

  /* ---------- storefront bay: showcase PC with anime panel ---------- */
  W.add({
    id: 'showcase', minx: 10.1, miny: 0.15, maxx: 12.1, maxy: 1.5, h: 100, solid: true,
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
    id: 'parts-case', minx: 15.1, miny: 0.15, maxx: 17.8, maxy: 1.2, h: 44, solid: true,
    draw() {
      const x = 15.15, y = 0.2, w = 2.6, d = 0.95;
      box({ x, y, w, d, h: 14, c: '#2a2447', top: '#3a3260' });
      faceY(y + d, x + 0.1, x + w - 0.1, 3, 11, '#1c1636', R.OUT);
      priceTag(x + 0.2, y + d, 2.5, 'GPU RTX', '#76b900'); priceTag(x + 1.1, y + d, 2.5, 'DDR5', '#ff4d6a'); priceTag(x + 2.0, y + d, 2.5, 'NVMe', '#58b8ff');
      // GPUs
      for (let i = 0; i < 2; i++) {
        const gx = x + 0.15 + i * 0.7;
        box({ x: gx, y: y + 0.3, w: 0.6, d: 0.45, h: 3.2, z: 14, c: '#20233a' });
        box({ x: gx + 0.05, y: y + 0.3, w: 0.5, d: 0.45, h: 0.8, z: 17.2, c: '#3a3f60', noHi: true });
        dyn((t) => { const C = R.ctx; [0.15, 0.45].forEach((fx, k) => { const q = P(gx + fx, y + 0.5, 18.4); C.save(); C.translate(q[0], q[1]); ell(0, 0, 5, 2.6, '#10122a', R.hsl(t * 80 + i * 70 + k * 40, 100, 60), 1.4); C.rotate(t * 8); C.fillStyle = 'rgba(200,215,255,.8)'; for (let b = 0; b < 5; b++) { C.rotate(1.2566); C.fillRect(0, -0.5, 4, 1); } C.restore(); }); });
      }
      // RAM sticks
      for (let i = 0; i < 6; i++) {
        const rx = x + 1.5 + i * 0.17;
        box({ x: rx, y: y + 0.4, w: 0.1, d: 0.35, h: 10, z: 14, c: '#2a2d44' });
        dyn((t) => { const q = P(rx + 0.05, y + 0.4, 24); R.ctx.fillStyle = R.hsl(t * 90 + i * 35, 100, 60); R.ctx.fillRect(q[0] - 1, q[1] - 1, 5, 2); });
      }
      // SSDs
      for (let i = 0; i < 3; i++) box({ x: x + 2.35, y: y + 0.3 + i * 0.2, w: 0.28, d: 0.16, h: 1.4, z: 14, c: ['#2a2d44', '#3a4a7a', '#2a2d44'][i] });
      glassBox({ x, y, w, d, h: 30, z: 14, a: 0.12 });
      emit((t, env) => R.floorGlow(x + 1.3, y + 1.5, 0, 1.8, '#9d8bff', 0.1 + 0.3 * env.k));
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
    id: 'standee', minx: 8.95, miny: 6.45, maxx: 9.95, maxy: 6.88, h: 62, solid: true,
    draw() {
      const x = 8.95, y = 6.48;
      box({ x: x + 0.18, y: y + 0.02, w: 0.55, d: 0.34, h: 2.4, c: '#2c2450', top: '#4a4274' });
      box({ x: x + 0.38, y: y + 0.12, w: 0.1, d: 0.1, h: 20, z: 2.4, c: '#d7dbe8' });
      dyn(() => planeY(x, y + 0.26, 22, () => {
        const sale = (window.KuroSale && KuroSale.get()) || { title: 'SALE', line: '-20%', color: 'classic', icon: 'cat' };
        const pal = (window.KuroSale && KuroSale.colorOf(sale.color)) || { face: '#fff7e8', edge: '#5a4a78', ink: '#ff4d6a', sub: '#3a2f5e', stroke: '#ffffff' };
        const classic = sale.color === 'classic';
        rr(0, -38, 34, 38, 4, pal.face, classic ? R.OUT : pal.edge, 1.2);
        rr(3, -35, 28, 22, 3, '#1b1060');
        if (sale.icon === 'cat') {
          ell(17, -24, 6.2, 5.8, '#14101e');
          poly([[11, -28], [12, -35], [16, -30]], '#14101e');
          poly([[23, -28], [22, -35], [18, -30]], '#14101e');
          circ(15, -24, 1.15, '#ffbf3d'); circ(19, -24, 1.15, '#ffbf3d');
        } else if (sale.icon === 'bolt') {
          poly([[18.2, -33.5], [13.2, -24.2], [16.4, -24.2], [14.6, -16.6], [22.2, -26.2], [18.6, -26.2], [20.4, -33.5]], '#ffd36b', '#fff7e8', 0.8);
        } else if (sale.icon === 'gift') {
          rr(11.2, -30.5, 11.6, 10, 1.6, '#ff4d6a', '#fff7e8', 0.8);
          rect(16.2, -30.5, 1.6, 10, '#ffd36b');
          rect(11.2, -26.4, 11.6, 1.6, '#ffd36b');
          poly([[17, -30.5], [14.2, -34.2], [16.2, -30.5]], '#ffd36b');
          poly([[17, -30.5], [19.8, -34.2], [17.8, -30.5]], '#ffd36b');
        }
        const fit = (str, max, maxW) => {
          const C = R.ctx;
          const fam = '"Trebuchet MS","Segoe UI",system-ui,Arial,sans-serif';
          let sz = max;
          while (sz > 3.1) {
            C.font = '800 ' + sz + 'px ' + fam;
            if (C.measureText(str).width <= maxW) break;
            sz = Math.round((sz - 0.2) * 10) / 10;
          }
          return sz;
        };
        const title = sale.title || 'SALE';
        const line = sale.line || '';
        const tSz = fit(title, sale.icon === 'none' ? 9 : 7.4, 22);
        const lSz = line ? fit(line, sale.icon === 'none' ? 7.2 : 6.4, 24) : 0;
        const ty = sale.icon === 'none' ? -16 : -8.2;
        const ly = sale.icon === 'none' ? -6 : -1.4;
        text(title, 17, ty, tSz, pal.ink, { weight: 800, stroke: pal.stroke, strokeW: classic ? 2.2 : 1.6 });
        if (line) text(line, 17, ly, lSz, pal.sub, { weight: 800 });
      }));
    }
  });
  W.add({ id: 'plant-sales', minx: 17.0, miny: 4.6, maxx: 17.8, maxy: 5.4, h: 70, solid: true, draw() { Parts.plant(17.05, 4.65, 0.7, 0); } });
  W.add({ id: 'plant-aisle', minx: 5.2, miny: 7.1, maxx: 5.8, maxy: 7.7, h: 60, solid: true, draw() { Parts.plant(5.25, 7.15, 0.55, 0, 'white'); } });

  /* ---------- neon signs on the interior left wall ---------- */
  (function () {
    const LX = (y) => (R.G.ROWS - y) * 32;
    const base = (t, env, glowOnly) => {
      const f = W.flick(t, 1), x = LX(7.2), w = 5.6 * 32, C = R.ctx;
      planeX(R.G.ROWS, 0, 0, () => {
        C.globalAlpha = glowOnly ? 1 : 1;
        const a = (glowOnly ? 0.9 : 0.55 + 0.45 * env.k) * (0.35 + 0.65 * f);
        C.globalAlpha = a;
        if (glowOnly) { C.shadowColor = '#ff4da6'; C.shadowBlur = 18; }
        text('KURO PC', x + w / 2, -R.G.WH + 49, 34, glowOnly ? '#ff7ab8' : '#ffd0ea', { stroke: '#ff4da6', strokeW: glowOnly ? 5 : 2.4, spacing: 3 });
        C.shadowBlur = 0;
        C.globalAlpha = (glowOnly ? 0.85 : 0.5 + 0.5 * env.k) * (0.4 + 0.6 * W.flick(t, 4));
        if (glowOnly) { C.shadowColor = '#3de8ff'; C.shadowBlur = 12; }
        text('Where the dream come true', x + w / 2, -R.G.WH + 63, 11.5, glowOnly ? '#3de8ff' : '#d4faff', { style: 'italic', stroke: glowOnly ? '#3de8ff' : null, strokeW: 2.2 });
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
