/* Isometric seasonal decor inside the shop + street overlays (visible at default zoom). */
(function () {
  'use strict';
  const R = window.KuroR, W = window.KuroWorld, Parts = window.KuroParts, KG = window.KuroGame;
  const { P, box, planeY, planeX, faceY, rect, circ, text, line, ell, rr, poly, shade } = R;
  const dyn = (fn) => Parts.dyn(fn);
  const emit = (fn) => Parts.emit(fn);
  const G = W.G;
  const WH = G.WH;
  const cur = () => (KG.seasons && KG.seasons.current()) || 'default';
  const is = (id) => () => cur() === id;

  W.overlayDyns = W.overlayDyns || [];
  W.seasonCeilingDyns = W.seasonCeilingDyns || [];
  W.seasonFloorDyns = W.seasonFloorDyns || [];
  const hero = (fn) => W.seasonFloorDyns.push(fn);

  /* ========== shared helpers ========== */
  function xmasTree(x, y, z, scale) {
    scale = scale || 1;
    const C = R.ctx;
    box({ x: x + 0.18, y: y + 0.15, w: 0.34 * scale, d: 0.34 * scale, h: 5, z, c: '#5a3a28', top: '#6b4834' });
    const p = P(x + 0.35 * scale, y + 0.32 * scale, z + 5);
    C.save();
    C.translate(p[0], p[1]);
    C.scale(scale, scale);
    [[0, -8, 38, '#2d8a4e'], [-7, -26, 30, '#36a65a'], [7, -44, 24, '#46c279'], [0, -60, 16, '#5ad68f']].forEach((layer) => {
      C.beginPath();
      C.moveTo(layer[0], layer[1]);
      C.lineTo(layer[0] - layer[2], layer[1] - 6);
      C.lineTo(layer[0] + layer[2], layer[1] - 6);
      C.closePath();
      C.fillStyle = layer[3];
      C.fill();
      C.strokeStyle = R.OUT;
      C.lineWidth = 1;
      C.stroke();
    });
    C.fillStyle = '#ffd36b';
    C.beginPath();
    C.moveTo(0, -62);
    C.lineTo(6, -50);
    C.lineTo(0, -44);
    C.lineTo(-6, -50);
    C.closePath();
    C.fill();
    C.strokeStyle = R.OUT;
    C.stroke();
    C.restore();
  }

  function giftBox(x, y, z, col) {
    box({ x, y, w: 0.32, d: 0.28, h: 10, z, c: col, top: shade(col, 1.15) });
    planeY(x, y, z + 10, () => {
      rect(2, -8, 0.28 * 32 - 4, 2.5, '#ffd36b', R.OUT, 0.7);
      rect(0.28 * 16 - 1.2, -10, 2.4, 0.28 * 32, '#ffd36b', R.OUT, 0.7);
    });
  }

  function maiPot(x, y) {
    box({ x: x + 0.05, y: y + 0.05, w: 0.55, d: 0.45, h: 12, z: 0, c: '#c45c26', top: '#e87840' });
    const p = P(x + 0.32, y + 0.28, 12);
    R.ctx.save();
    R.ctx.translate(p[0], p[1]);
    for (let i = 0; i < 9; i++) {
      const a = -1 + i * 0.35;
      R.ctx.beginPath();
      R.ctx.moveTo(0, 0);
      R.ctx.quadraticCurveTo(Math.sin(a) * 16, -18 - i * 2, Math.sin(a) * 22, -34 - i * 3);
      R.ctx.strokeStyle = i % 2 ? '#ffd36b' : '#ffe98a';
      R.ctx.lineWidth = 2.6;
      R.ctx.stroke();
      ell(Math.sin(a) * 20, -30 - i * 2.5, 4, 3.2, '#fff4a8', 'rgba(180,120,0,.4)', 0.6);
    }
    R.ctx.restore();
  }

  function peachPot(x, y) {
    box({ x: x + 0.05, y: y + 0.05, w: 0.55, d: 0.45, h: 12, z: 0, c: '#b84a55', top: '#e06070' });
    const p = P(x + 0.32, y + 0.28, 12);
    R.ctx.save();
    R.ctx.translate(p[0], p[1]);
    for (let i = 0; i < 7; i++) {
      const a = -0.8 + i * 0.42;
      line([0, 0], [Math.sin(a) * 20, -38 - i * 4], '#5a2430', 2.4);
      ell(Math.sin(a) * 18, -32 - i * 3, 5.5, 5.5, '#ff8a9b', 'rgba(120,20,40,.35)', 0.7);
    }
    R.ctx.restore();
  }

  function lanternIso(x, y, z, col, tall) {
    const h = tall ? 22 : 16;
    line(P(x, y, z + 8), P(x, y - 0.02, z + 28), '#8a5a28', 1.4);
    planeY(x, y - 0.02, z + 28, () => {
      rect(2, -h, 14, h - 2, col, '#ffd166', 1);
      rect(6, -h - 4, 6, 4, '#8a5a28');
      line([7, -h / 2], [7, -4], 'rgba(255,240,180,.7)', 0.8);
    });
  }

  function lanternGlow(x, y, z, col, tall, t, env) {
    const p2 = P(x + 0.12, y, z + 26);
    R.glow(p2[0], p2[1] - 8, tall ? 38 : 28, col === '#e63946' ? '#ff6b6b' : '#ffd166', (0.15 + 0.45 * env.k) * (0.85 + 0.15 * Math.sin(t * 2.2)));
  }

  /* ========== NOEL — tree, gifts, lights, wreath, snow ========== */
  hero((t, env) => {
    if (env.season !== 'noel') return;
    xmasTree(10.85, 5.05, 0, 1.65);
    xmasTree(9.0, 10.95, 0, 1.05);
    giftBox(11.95, 5.28, 0, '#e63946');
    giftBox(12.18, 5.55, 0, '#3cb06a');
    giftBox(11.68, 5.58, 0, '#58d0ff');
    const p = P(11.25, 5.35, 24);
    const cols = ['#ff4d6a', '#3de8ff', '#ffd36b', '#fff', '#7dffb0'];
    R.ctx.save();
    R.ctx.translate(p[0], p[1]);
    cols.forEach((c, i) => {
      const on = 0.4 + 0.6 * Math.sin(t * 4 + i * 1.2) > 0.55;
      if (!on) return;
      circ(-32 + (i % 3) * 32, -24 - Math.floor(i / 3) * 34, 2.8, c, 'rgba(0,0,0,.4)', 0.6);
      R.glow(-32 + (i % 3) * 32, -24 - Math.floor(i / 3) * 34, 10, c, 0.4);
    });
    R.ctx.restore();
    R.glow(P(11.25, 5.9, 8)[0], P(11.25, 5.9, 8)[1], 62, '#3de8ff', 0.1 + 0.22 * env.k);
    R.floorGlow(11.25, 6.15, 0, 1.7, '#ff4da6', 0.12 + 0.25 * env.k);
  });

  W.wallDyns.push((t, env) => {
    if (env.season !== 'noel') return;
    const C = R.ctx;
    const cols = ['#ff4d6a', '#3de8ff', '#ffd36b', '#fff', '#9dffd0'];
    for (let x = 1.2; x < 17; x += 0.95) {
      const z = 148;
      const idx = Math.floor(x * 3);
      planeY(x, 0, z, () => {
        const on = Math.sin(t * 3 + idx) > 0.15;
        circ(0, -6, 2, on ? cols[idx % cols.length] : '#555', on ? '#fff' : R.OUT, 0.6);
        if (on) line([0, -6], [0, -14], '#888', 1);
      });
      planeY(x, 0.15, z - 2, () => {
        const c2 = cols[(idx + 2) % cols.length];
        if (Math.sin(t * 3 + idx + 1) > 0.15) line([0, 0], [0.95 * 32, -4], c2, 2.2);
      });
    }
    planeY(13.7, 0, 88, () => {
      C.beginPath();
      C.ellipse(0, -22, 18, 20, 0, 0, 7);
      C.fillStyle = '#2d6a3a';
      C.fill();
      C.strokeStyle = R.OUT;
      C.lineWidth = 1.2;
      C.stroke();
      C.fillStyle = '#e63946';
      C.beginPath();
      C.moveTo(8, -18);
      C.lineTo(22, -18);
      C.lineTo(18, -8);
      C.lineTo(12, -12);
      C.closePath();
      C.fill();
      circ(-6, -32, 3.5, '#e63946');
      circ(6, -34, 3.5, '#ffd36b');
    });
  });

  W.outsideDyns.push((t, env, dt) => {
    if (env.season !== 'noel') return;
    const C = R.ctx;
    C.fillStyle = 'rgba(200,220,240,.28)';
    C.fillRect(0, 0, G.W, 200);
    xmasTree(5.2, -5.5, 0, 0.85);
    xmasTree(19.5, -4.8, 0, 0.75);
    for (let i = 0; i < (env.low ? 35 : 70); i++) {
      const ph = ((t * 0.35 + i * 0.17) % 1);
      const sx = 80 + (i * 41) % (G.W - 120);
      const sy = 20 + ph * 400;
      C.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.5 * (1 - ph)) + ')';
      C.beginPath();
      C.arc(sx, sy, 1.2 + (i % 3) * 0.5, 0, 7);
      C.fill();
    }
  });

  const snowFlakes = [];
  W.overlayDyns.push((t, env, dt) => {
    if (env.season !== 'noel') return;
    const C = R.ctx;
    const n = env.low ? 28 : 55;
    while (snowFlakes.length < n) snowFlakes.push({ x: Math.random() * G.W, y: Math.random() * G.H, s: 0.6 + Math.random() * 1.4, v: 28 + Math.random() * 40 });
    snowFlakes.forEach((f) => {
      f.y += f.v * dt;
      f.x += Math.sin(t * 0.7 + f.y * 0.02) * 12 * dt;
      if (f.y > G.H) { f.y = -4; f.x = Math.random() * G.W; }
      C.fillStyle = 'rgba(255,255,255,.82)';
      C.beginPath();
      C.arc(f.x, f.y, f.s, 0, 7);
      C.fill();
    });
  });

  hero((t, env) => {
    if (env.season !== 'tet') return;
    maiPot(10.55, 4.85);
    peachPot(12.35, 5.1);
    giftBox(11.4, 5.55, 0, '#e63946');
  });

  /* ========== TẾT ========== */
  W.add({
    id: 'season-tet-plants', minx: 1.8, miny: 0.5, maxx: 16.2, maxy: 6.5, h: 95, solid: false,
    show: is('tet'),
    draw() {
      maiPot(2.0, 0.9);
      maiPot(15.0, 1.1);
      peachPot(2.8, 2.4);
      maiPot(10.6, 5.0);
      peachPot(12.4, 5.35);
    }
  });
  W.add({
    id: 'season-tet-altar', minx: 12.5, miny: 0.3, maxx: 14.8, maxy: 1.4, h: 55, solid: false,
    show: is('tet'),
    draw() {
      const x = 12.7, y = 0.45;
      box({ x, y, w: 1.9, d: 0.85, h: 3, z: 0, c: '#8a2020', top: '#c93030' });
      planeY(x + 0.2, y + 0.15, 5, () => {
        const foods = ['#ff6b6b', '#ffd36b', '#7dffb0', '#58d0ff', '#ffb347'];
        foods.forEach((c, i) => {
          circ(8 + (i % 3) * 18, -8 - Math.floor(i / 3) * 10, 5, c, R.OUT, 0.6);
        });
        text('MÂM', 30, -2, 7, '#ffd166', { weight: 900 });
      });
      giftBox(14.1, 0.55, 0, '#e63946');
      planeY(14.35, 0.7, 12, () => { rect(0, -6, 12, 10, '#e63946'); text('LÌ', 6, 0, 8, '#ffd166', { weight: 900 }); });
    }
  });

  W.wallDyns.push((t, env) => {
    if (env.season !== 'tet') return;
    planeY(8.5, 0, 128, () => {
      rr(0, -22, 5.5 * 32, 22, 4, '#b91c1c', '#ffd166', 2);
      text('CHÚC MỪNG NĂM MỚI', 2.75 * 32, -11, 11, '#ffd166', { weight: 900, stroke: '#8a1010', strokeW: 2.5 });
    });
    [[12.4, 1.2], [14.9, 1.2]].forEach((d, side) => {
      planeY(d[0], d[1], 62, () => {
        rr(0, -48, 10, 48, 2, '#c1121f', '#ffd166', 1.5);
        text(side ? 'AN' : 'TÂN', 5, -40, 9, '#ffd166', { weight: 900 });
        text(side ? 'KHANG' : 'LỘC', 5, -24, 9, '#ffd166', { weight: 900 });
      });
    });
  });

  W.seasonCeilingDyns.push((t, env) => {
    if (env.season !== 'tet') return;
    [[4.2, 2.2], [8.5, 1.8], [12.8, 2.0], [15.2, 1.6]].forEach((h, i) => {
      lanternIso(h[0], h[1], WH - 40, '#e63946', true);
      lanternGlow(h[0], h[1], WH - 40, '#e63946', true, t, env);
    });
  });

  const petals = [];
  W.overlayDyns.push((t, env, dt) => {
    if (env.season !== 'tet') return;
    const C = R.ctx;
    const cap = env.low ? 22 : 48;
    while (petals.length < cap) petals.push({ x: Math.random() * G.W, y: -10, r: 2 + Math.random() * 2.5, vx: (Math.random() - 0.5) * 25, vy: 18 + Math.random() * 22, rot: Math.random() * 6 });
    petals.forEach((p) => {
      p.x += (p.vx + Math.sin(t + p.y * 0.01) * 8) * dt;
      p.y += p.vy * dt;
      p.rot += dt * 2;
      if (p.y > G.H + 10) { p.y = -8; p.x = Math.random() * G.W; }
      C.save();
      C.translate(p.x, p.y);
      C.rotate(p.rot);
      C.fillStyle = 'rgba(255, 170, 190, .75)';
      C.beginPath();
      C.ellipse(0, 0, p.r, p.r * 0.6, 0, 0, 7);
      C.fill();
      C.restore();
    });
  });

  /* ========== TRUNG THU ========== */
  hero((t, env) => {
    if (env.season !== 'trungthu') return;
    lanternIso(10.8, 5.15, 0, '#e63946', true);
    lanternGlow(10.8, 5.15, 0, '#e63946', true, t, env);
    const x = 9.35, y = 3.05, z = 26;
    box({ x, y, w: 1.15, d: 0.6, h: 2, z, c: '#c9996a', top: '#e8c090' });
    planeY(x + 0.12, y + 0.08, z + 2, () => {
      [['#f4a460'], ['#ffe6b0'], ['#ffb347']].forEach((c, i) => {
        ell(12 + i * 13, -7, 11, 4, c[0], R.OUT, 0.9);
      });
      text('BÁNH TT', 24, 0, 8, '#5a3a20', { weight: 900 });
    });
  });

  W.add({
    id: 'season-mid-cakes', minx: 8.8, miny: 2.8, maxx: 10.5, maxy: 4.2, h: 45, solid: false,
    show: is('trungthu'),
    draw() {
      const x = 9.1, y = 3.0, z = 26;
      box({ x, y, w: 1.1, d: 0.55, h: 2, z, c: '#c9996a', top: '#e8c090' });
      planeY(x + 0.15, y + 0.1, z + 2, () => {
        [['#f4a460'], ['#ffe6b0'], ['#ffb347']].forEach((c, i) => {
          ell(10 + i * 11, -6, 9, 3.2, c[0], R.OUT, 0.8);
          circ(10 + i * 11, -9, 1.2, '#8a5a28');
        });
        text('BÁNH', 22, 2, 7, '#5a3a20', { weight: 800 });
      });
    }
  });

  W.seasonCeilingDyns.push((t, env) => {
    if (env.season !== 'trungthu') return;
    [[3.0, 1.5], [7.0, 1.2], [11.0, 1.4], [14.5, 1.0]].forEach((h) => {
      lanternIso(h[0], h[1], WH - 36, '#ffd166', false);
      lanternGlow(h[0], h[1], WH - 36, '#ffd166', false, t, env);
    });
    const C = R.ctx;
    const p = P(6.5, 1.2, WH - 20);
    C.save();
    C.translate(p[0], p[1]);
    C.fillStyle = '#ffe6a8';
    C.strokeStyle = '#ffd166';
    C.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      const a = -0.6 + i * 0.3;
      C.beginPath();
      C.moveTo(Math.sin(a) * 8, 8);
      C.lineTo(Math.sin(a) * 28, -18);
      C.lineTo(Math.sin(a + 0.08) * 32, -16);
      C.closePath();
      C.fill();
      C.stroke();
    }
    C.restore();
  });

  W.outsideDyns.push((t, env) => {
    if (env.season !== 'trungthu') return;
    const C = R.ctx;
    const mx = G.W * 0.72, my = 95;
    const g = C.createRadialGradient(mx, my, 8, mx, my, 58);
    g.addColorStop(0, '#fff9e6');
    g.addColorStop(0.45, '#ffe8a8');
    g.addColorStop(1, 'rgba(255,200,120,0)');
    C.fillStyle = g;
    C.beginPath();
    C.arc(mx, my, 56, 0, 7);
    C.fill();
    C.strokeStyle = 'rgba(255,220,160,.6)';
    C.lineWidth = 2;
    C.stroke();
    if (env.k > 0.2) R.glow(mx, my, 120, '#ffe8a0', 0.25 * env.k);
  });

  /* ========== HALLOWEEN ========== */
  hero((t, env) => {
    if (env.season !== 'halloween') return;
    const drawPump = (x, y, sc) => {
      const p = P(x, y, 0);
      R.ctx.save();
      R.ctx.translate(p[0], p[1]);
      R.ctx.scale(sc, sc);
      ell(0, -4, 18, 14, '#ff8c42', R.OUT, 1.2);
      line([-3, -16], [3, -20], '#3cb06a', 3.2);
      R.ctx.fillStyle = '#2a1840';
      R.ctx.beginPath();
      R.ctx.moveTo(-8, -4);
      R.ctx.quadraticCurveTo(-4, 4, 0, -2);
      R.ctx.quadraticCurveTo(4, 4, 8, -4);
      R.ctx.fill();
      R.ctx.restore();
    };
    drawPump(7.0, 5.35, 1.35);
    drawPump(7.75, 5.65, 1);
    drawPump(8.55, 5.25, 1.15);
  });

  W.add({
    id: 'season-hallo-pumpkins', minx: 6.8, miny: 4.8, maxx: 9.2, maxy: 6.2, h: 40, solid: false,
    show: is('halloween'),
    draw() {
      const drawPump = (x, y, sc) => {
        const p = P(x, y, 0);
        R.ctx.save();
        R.ctx.translate(p[0], p[1]);
        R.ctx.scale(sc, sc);
        ell(0, -4, 16, 12, '#ff8c42', R.OUT, 1.2);
        line([-3, -14], [3, -18], '#3cb06a', 3);
        R.ctx.fillStyle = '#2a1840';
        R.ctx.beginPath();
        R.ctx.moveTo(-7, -4);
        R.ctx.quadraticCurveTo(-3, 2, 0, -2);
        R.ctx.quadraticCurveTo(3, 2, 7, -4);
        R.ctx.fill();
        R.ctx.restore();
      };
      drawPump(7.1, 5.2, 1);
      drawPump(7.7, 5.55, 0.75);
      drawPump(8.35, 5.15, 0.9);
    }
  });
  W.add({
    id: 'season-hallo-ghost', minx: 14.8, miny: 1.0, maxx: 15.8, maxy: 2.0, h: 50, solid: false,
    show: is('halloween'),
    draw() {
      const p = P(15.2, 1.35, 0);
      R.ctx.save();
      R.ctx.translate(p[0], p[1]);
      R.ctx.fillStyle = 'rgba(245,245,255,.92)';
      R.ctx.beginPath();
      R.ctx.moveTo(-10, 0);
      R.ctx.quadraticCurveTo(-12, -22, 0, -28);
      R.ctx.quadraticCurveTo(12, -22, 10, 0);
      R.ctx.lineTo(8, 6);
      R.ctx.lineTo(4, 2);
      R.ctx.lineTo(0, 6);
      R.ctx.lineTo(-4, 2);
      R.ctx.lineTo(-8, 6);
      R.ctx.closePath();
      R.ctx.fill();
      R.ctx.strokeStyle = R.OUT;
      R.ctx.stroke();
      circ(-4, -14, 2, '#2a2147');
      circ(4, -14, 2, '#2a2147');
      R.ctx.restore();
    }
  });

  W.wallDyns.push((t, env) => {
    if (env.season !== 'halloween') return;
    const C = R.ctx;
    for (let i = 0; i < 5; i++) {
      const bx = 100 + i * 180;
      const by = 260 + (i % 2) * 40;
      C.save();
      C.globalAlpha = 0.35 + 0.25 * Math.sin(t * 1.5 + i);
      C.translate(bx, by);
      C.fillStyle = '#1a0a28';
      C.beginPath();
      C.moveTo(0, 0);
      C.lineTo(4, -8);
      C.lineTo(12, -6);
      C.lineTo(10, 2);
      C.lineTo(14, 8);
      C.lineTo(0, 4);
      C.closePath();
      C.fill();
      C.restore();
    }
  });

  W.outsideDyns.push((t, env) => {
    if (env.season !== 'halloween') return;
  });

  hero((t, env) => {
    if (env.season !== 'valentine') return;
    const p = P(11.2, 5.2, 0);
    R.ctx.save();
    R.ctx.translate(p[0], p[1]);
    line([0, 0], [0, -34], '#3cb06a', 2.4);
    R.ctx.fillStyle = '#e63946';
    for (let i = 0; i < 5; i++) {
      const a = -0.9 + i * 0.42;
      ell(Math.sin(a) * 12, -22 - i * 5, 8, 5.5, '#ff4d6a', R.OUT, 0.7);
    }
    R.ctx.restore();
  });

  /* ========== VALENTINE ========== */
  W.add({
    id: 'season-val-decor', minx: 10.5, miny: 2.5, maxx: 13.5, maxy: 4.8, h: 70, solid: false,
    show: is('valentine'),
    draw() {
      const x = 11.0, y = 3.0;
      box({ x, y, w: 0.35, d: 0.28, h: 22, z: 0, c: '#8a5a68', top: '#aa7080' });
      planeY(x, y, 24, () => {
        R.ctx.fillStyle = '#ff4d8d';
        R.ctx.beginPath();
        R.ctx.moveTo(0, -4);
        R.ctx.bezierCurveTo(-14, -18, -16, -2, 0, 8);
        R.ctx.bezierCurveTo(16, -2, 14, -18, 0, -4);
        R.ctx.fill();
        R.ctx.strokeStyle = R.OUT;
        R.ctx.stroke();
      });
      planeY(12.2, 3.4, 32, () => {
        line([0, 0], [0, -28], '#3cb06a', 2);
        R.ctx.fillStyle = '#e63946';
        for (let i = 0; i < 4; i++) {
          const a = -0.8 + i * 0.45;
          ell(Math.sin(a) * 10, -18 - i * 4, 6, 4, '#ff4d6a', R.OUT, 0.6);
        }
      });
    }
  });

  W.wallDyns.push((t, env) => {
    if (env.season !== 'valentine') return;
    for (let x = 1.5; x < 16.5; x += 1.1) {
      planeY(x, 0.05, 142, () => {
        const sway = Math.sin(t * 1.2 + x) * 3;
        line([sway, -8], [sway + 4, -18], '#ff8fb8', 2);
        R.ctx.fillStyle = '#ff4d8d';
        R.ctx.beginPath();
        R.ctx.moveTo(sway + 4, -18);
        R.ctx.bezierCurveTo(sway - 2, -26, sway - 6, -14, sway + 4, -10);
        R.ctx.bezierCurveTo(sway + 14, -14, sway + 10, -26, sway + 4, -18);
        R.ctx.fill();
      });
    }
  });

  W.seasonCeilingDyns.push((t, env) => {
    if (env.season !== 'valentine') return;
    [[5.5, 3.5], [9.0, 3.2], [13.0, 3.6]].forEach((h, i) => {
      const p = P(h[0], h[1], WH - 24);
      R.ctx.save();
      R.ctx.translate(p[0], p[1] + Math.sin(t * 1.4 + i) * 4);
      line([0, 0], [0, -20], '#ff8fb8', 1.2);
      ell(0, -26, 10, 12, ['#ff6b9d', '#ff8fb8', '#ffb3d1'][i], R.OUT, 0.8);
      text('♥', 0, -24, 10, '#fff', { weight: 900 });
      R.ctx.restore();
    });
  });

  W.outsideDyns.push((t, env) => {
    if (env.season === 'noel' || env.season === 'tet' || env.season === 'trungthu') return;
    if (env.season === 'halloween') {
      const C = R.ctx;
      C.fillStyle = 'rgba(80,40,120,.22)';
      C.fillRect(0, 0, G.W, 200);
    }
    if (env.season === 'valentine') {
      const C = R.ctx;
      C.fillStyle = 'rgba(255,120,180,.12)';
      C.fillRect(0, 0, G.W, 220);
    }
  });
})();