/* Isometric seasonal decor inside the shop + street overlays (visible at default zoom). */
(function () {
  'use strict';
  const R = window.KuroR, W = window.KuroWorld, Parts = window.KuroParts, KG = window.KuroGame;
  const { P, box, planeY, planeX, faceY, rect, circ, text, line, ell, rr, poly, shade } = R;
  const dyn = (fn) => Parts.dyn(fn);
  const emit = (fn) => Parts.emit(fn);
  const G = W.G;
  const WH = G.WH;
  const cur = () => {
    if (KG.seasons && !KG.seasons.showDecor()) return 'default';
    return (KG.seasons && KG.seasons.current()) || 'default';
  };
  const sid = (env) => {
    if (KG.seasons && !KG.seasons.showDecor()) return 'default';
    return (env && env.season) || cur();
  };
  const is = (id) => () => cur() === id;

  /** Front-right open floor by entrance queue (not behind counter). */
  const HERO_X = 14.05;
  const HERO_Y = 6.35;
  const HERO_SC = 3.35;

  W.overlayDyns = W.overlayDyns || [];
  W.seasonCeilingDyns = W.seasonCeilingDyns || [];
  W.seasonTopDyns = W.seasonTopDyns || [];
  const topHero = (fn) => W.seasonTopDyns.push(fn);

  /* ========== shared helpers ========== */
  function xmasTree(x, y, z, scale) {
    scale = scale || 1;
    const C = R.ctx;
    box({ x: x + 0.14, y: y + 0.12, w: 0.38 * scale, d: 0.38 * scale, h: 6, z, c: '#5a3a28', top: '#6b4834' });
    const p = P(x + 0.33 * scale, y + 0.3 * scale, z + 6);
    C.save();
    C.translate(p[0], p[1]);
    C.scale(scale, scale);
    const layers = [[0, -6, 42, '#1f7a42'], [-6, -28, 34, '#2d9a55'], [5, -48, 28, '#3cbc6a'], [0, -66, 20, '#52d882']];
    layers.forEach((layer) => {
      C.beginPath();
      C.moveTo(layer[0], layer[1]);
      C.lineTo(layer[0] - layer[2], layer[1] - 8);
      C.lineTo(layer[0] + layer[2], layer[1] - 8);
      C.closePath();
      C.fillStyle = layer[3];
      C.fill();
      C.strokeStyle = 'rgba(20,50,30,.85)';
      C.lineWidth = 1.4;
      C.stroke();
    });
    const ornaments = ['#ff4d6a', '#3de8ff', '#ffd36b', '#fff', '#9dffd0', '#ff8fb8'];
    ornaments.forEach((c, i) => {
      const ox = -22 + (i % 4) * 14;
      const oy = -20 - Math.floor(i / 4) * 18;
      C.fillStyle = c;
      C.beginPath();
      C.arc(ox, oy, 3.2, 0, 7);
      C.fill();
      C.strokeStyle = 'rgba(0,0,0,.35)';
      C.lineWidth = 0.8;
      C.stroke();
    });
    C.fillStyle = '#ffd36b';
    C.beginPath();
    C.moveTo(0, -70);
    C.lineTo(7, -54);
    C.lineTo(0, -48);
    C.lineTo(-7, -54);
    C.closePath();
    C.fill();
    C.strokeStyle = R.OUT;
    C.lineWidth = 1.2;
    C.stroke();
    C.restore();
  }

  function maiTreeHero(wx, wy, scale) {
    const C = R.ctx;
    const p = P(wx, wy, 0);
    C.save();
    C.translate(p[0], p[1]);
    C.scale(scale, scale);
    C.fillStyle = '#b84a20';
    C.fillRect(-24, -6, 48, 16);
    C.strokeStyle = R.OUT;
    C.lineWidth = 1.2;
    C.strokeRect(-24, -6, 48, 16);
    C.fillStyle = '#d86a30';
    C.fillRect(-20, -10, 40, 5);
    for (let i = 0; i < 13; i++) {
      const a = -1.05 + i * 0.17;
      C.beginPath();
      C.moveTo(0, 0);
      C.quadraticCurveTo(Math.sin(a) * 18, -38 - i * 3.5, Math.sin(a) * 26, -58 - i * 4.5);
      C.strokeStyle = i % 2 ? '#ffd36b' : '#ffb800';
      C.lineWidth = 3.8;
      C.stroke();
      C.fillStyle = i % 3 ? '#fff9c4' : '#ffe566';
      C.beginPath();
      C.arc(Math.sin(a) * 24, -52 - i * 3.8, 5.5, 0, 7);
      C.fill();
      C.strokeStyle = 'rgba(120,80,0,.45)';
      C.lineWidth = 0.9;
      C.stroke();
    }
    C.restore();
  }

  function seasonFloorWash(color, alpha, tight) {
    const step = tight ? 1.55 : 2.2;
    for (let gx = 2; gx < 16.5; gx += step) {
      for (let gy = 1.2; gy < 12; gy += step) {
        R.floorGlow(gx, gy, 0, 1.25, color, alpha);
      }
    }
  }

  function wreathOnDoor(C, t) {
    planeY(13.55, 0.06, 102, () => {
      C.beginPath();
      C.ellipse(0, -26, 22, 24, 0, 0, 7);
      C.fillStyle = '#2d7a3a';
      C.fill();
      C.strokeStyle = R.OUT;
      C.lineWidth = 1.4;
      C.stroke();
      C.fillStyle = '#e63946';
      C.beginPath();
      C.moveTo(10, -22);
      C.lineTo(28, -22);
      C.lineTo(22, -10);
      C.lineTo(14, -14);
      C.closePath();
      C.fill();
      circ(-8, -38, 4.5, '#e63946', R.OUT, 0.7);
      circ(8, -40, 4.5, '#ffd36b', R.OUT, 0.7);
      circ(0, -44, 3.5, '#fff', R.OUT, 0.6);
    });
  }

  function garlandBothWalls(t, mode) {
    const zWire = WH - 20;
    const colsNoel = ['#ff3355', '#00e5ff', '#ffdd44', '#ffffff', '#66ff99', '#ff66cc'];
    const colsTet = ['#e63946', '#ffd166', '#ff4d4d', '#ffec8a'];
    const colsHallo = ['#ff8c42', '#9d4edd', '#ff6b35', '#c77dff'];
    const colsVal = ['#ff4d8d', '#ff8fb8', '#e63946', '#ffb3d9'];
    const colsMid = ['#ffd166', '#ffaa44', '#fff3c4', '#ff8c42'];
    const pick = (mode, idx) => {
      if (mode === 'noel') return colsNoel[idx % colsNoel.length];
      if (mode === 'tet') return colsTet[idx % colsTet.length];
      if (mode === 'halloween') return colsHallo[idx % colsHallo.length];
      if (mode === 'valentine') return colsVal[idx % colsVal.length];
      if (mode === 'trungthu') return colsMid[idx % colsMid.length];
      return colsTet[idx % colsTet.length];
    };
    const wire = (mode) => (mode === 'noel' ? '#888' : mode === 'halloween' ? '#4a2060' : '#8a3018');
    const blink = (mode, t, idx) => (mode === 'noel' || mode === 'halloween' ? Math.sin(t * 3.8 + idx) > -0.05 : true);
    for (let x = 0.5; x < G.COLS - 0.3; x += 0.48) {
      const idx = Math.floor(x * 4.2);
      planeY(x, 0.04, zWire, () => {
        const on = blink(mode, t, idx);
        const col = pick(mode, idx);
        line([0, 0], [0.48 * 32, -3], wire(mode), 2.4);
        if (on) {
          circ(0, -10, 4.2, col, '#fff', 0.8);
          if ((mode === 'noel' || mode === 'halloween') && on) R.glow(0, -10, 14, col, 0.35 + 0.25 * Math.sin(t * 5 + idx));
        } else circ(0, -10, 3.2, '#444', R.OUT, 0.5);
      });
    }
    for (let y = 0.5; y < G.ROWS - 0.3; y += 0.48) {
      const idx = Math.floor(y * 4.2);
      planeX(y, G.COLS, zWire, () => {
        const on = blink(mode, t, idx + 2);
        const col = pick(mode, idx + 1);
        line([0, 0], [0.48 * 32, 3], wire(mode), 2.4);
        if (on) {
          circ(0, -10, 4.2, col, '#fff', 0.8);
          if ((mode === 'noel' || mode === 'halloween') && on) R.glow(0, -10, 14, col, 0.35 + 0.25 * Math.sin(t * 5 + idx));
        } else circ(0, -10, 3.2, '#444', R.OUT, 0.5);
      });
    }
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

  W.seasonTopDyns.push((t, env) => {
    const s = sid(env);
    if (s === 'trungthu' || s === 'valentine' || s === 'halloween') {
      const C = R.ctx;
      C.save();
      const fill = s === 'trungthu' ? 'rgba(255,195,90,0.11)' : s === 'valentine' ? 'rgba(255,110,175,0.12)' : 'rgba(120,70,190,0.11)';
      C.fillStyle = fill;
      C.fillRect(0, 0, G.W, G.H);
      C.restore();
    }
  });

  /* ========== Hero props (drawn on top, entrance floor) ========== */
  topHero((t, env) => {
    const s = sid(env);
    const C = R.ctx;
    if (s === 'noel') {
      xmasTree(HERO_X, HERO_Y, 0, HERO_SC);
      giftBox(HERO_X + 0.55, HERO_Y + 0.22, 0, '#e63946');
      giftBox(HERO_X + 0.78, HERO_Y - 0.08, 0, '#3cb06a');
      giftBox(HERO_X - 0.35, HERO_Y + 0.18, 0, '#58d0ff');
      wreathOnDoor(C, t);
      const lp = P(HERO_X, HERO_Y + 0.35, 12);
      R.glow(lp[0], lp[1], 90, '#5ad68f', 0.15 + 0.28 * env.k);
    } else if (s === 'tet') {
      maiTreeHero(HERO_X, HERO_Y, HERO_SC);
      giftBox(HERO_X + 0.45, HERO_Y + 0.25, 0, '#e63946');
      giftBox(HERO_X - 0.28, HERO_Y + 0.12, 0, '#ffd166');
      const lp = P(HERO_X, HERO_Y, 8);
      R.glow(lp[0], lp[1], 85, '#ffd166', 0.12 + 0.22 * env.k);
    } else if (s === 'trungthu') {
      for (let i = 0; i < 3; i++) lanternIso(HERO_X - 0.15 + i * 0.22, HERO_Y, 0, i === 1 ? '#e63946' : '#ffd166', true);
      lanternGlow(HERO_X, HERO_Y, 0, '#e63946', true, t, env);
      planeY(8.2, 0.07, 118, () => {
        circ(0, -42, 34, '#ffe8a0', '#ffd166', 2.2);
        circ(-14, -46, 5, '#fff9e6');
        circ(12, -50, 4, '#fff9e6');
        circ(8, -32, 4, '#fff9e6');
        text('TRUNG THU', 0, -10, 13, '#c45a20', { weight: 900 });
      });
      const mp = P(HERO_X, HERO_Y - 0.2, 0);
      C.fillStyle = '#ffe8a0';
      C.strokeStyle = '#e8b040';
      C.lineWidth = 2;
      C.beginPath();
      C.arc(mp[0], mp[1] - 55, 42, 0, 7);
      C.fill();
      C.stroke();
      seasonFloorWash('#ffd166', 0.38, true);
      seasonFloorWash('#ff9f40', 0.16, true);
      const x = HERO_X - 0.55, y = HERO_Y + 0.15, z = 0;
      box({ x, y, w: 1.0, d: 0.55, h: 2, z, c: '#c9996a', top: '#e8c090' });
      planeY(x + 0.1, y + 0.08, z + 2, () => {
        [['#f4a460'], ['#ffe6b0'], ['#ffb347']].forEach((c, i) => {
          ell(10 + i * 14, -8, 12, 4.5, c[0], R.OUT, 1);
        });
        text('BÁNH TT', 26, 2, 9, '#5a3a20', { weight: 900 });
      });
    } else if (s === 'halloween') {
      const drawPump = (dx, dy, sc) => {
        const p = P(HERO_X + dx, HERO_Y + dy, 0);
        C.save();
        C.translate(p[0], p[1]);
        C.scale(sc, sc);
        ell(0, -6, 24, 18, '#ff8c42', R.OUT, 1.4);
        line([-4, -22], [4, -28], '#3cb06a', 4);
        C.fillStyle = '#2a1840';
        C.beginPath();
        C.moveTo(-10, -6);
        C.quadraticCurveTo(-5, 6, 0, -2);
        C.quadraticCurveTo(5, 6, 10, -6);
        C.fill();
        C.restore();
      };
      drawPump(0, 0, 2.4);
      drawPump(-0.35, 0.25, 1.6);
      drawPump(0.4, 0.2, 1.75);
      planeY(6.2, 0.06, 115, () => {
        rr(-2.8 * 32, -40, 5.6 * 32, 36, 6, '#ff8c42', '#4a2060', 2.5);
        text('HALLOWEEN', 0.8 * 32, -18, 13, '#fff', { weight: 900 });
      });
      seasonFloorWash('#9d4edd', 0.34, true);
    } else if (s === 'valentine') {
      const p = P(HERO_X, HERO_Y, 0);
      C.save();
      C.translate(p[0], p[1]);
      line([0, 0], [0, -48], '#3cb06a', 3);
      for (let i = 0; i < 6; i++) {
        const a = -1 + i * 0.38;
        C.fillStyle = i % 2 ? '#ff4d8d' : '#e63946';
        C.beginPath();
        C.moveTo(Math.sin(a) * 14, -28 - i * 7);
        C.bezierCurveTo(Math.sin(a) * 14 - 12, -38 - i * 7, Math.sin(a) * 14 - 12, -22 - i * 7, Math.sin(a) * 14, -28 - i * 7);
        C.bezierCurveTo(Math.sin(a) * 14 + 12, -22 - i * 7, Math.sin(a) * 14 + 12, -38 - i * 7, Math.sin(a) * 14, -28 - i * 7);
        C.fill();
        C.strokeStyle = R.OUT;
        C.lineWidth = 0.9;
        C.stroke();
      }
      C.restore();
      planeY(7.8, 0.06, 112, () => {
        const c2 = R.ctx;
        c2.fillStyle = '#ff4d8d';
        c2.beginPath();
        c2.moveTo(0, -8);
        c2.bezierCurveTo(-28, -32, -32, -4, 0, 16);
        c2.bezierCurveTo(32, -4, 28, -32, 0, -8);
        c2.fill();
        c2.strokeStyle = R.OUT;
        c2.lineWidth = 1.5;
        c2.stroke();
        text('VALENTINE', 0, 42, 11, '#fff', { weight: 900 });
      });
      seasonFloorWash('#ff4d8d', 0.42, true);
      seasonFloorWash('#ff8fb8', 0.14, true);
    }
  });

  W.seasonTopDyns.push((t, env) => {
    const s = sid(env);
    if (!s || s === 'default' || !env.seasonAcc) return;
    const app = KG.app;
    if (!app || !app.chars) return;
    const V2 = window.KURO_CONFIG.v2;
    const S = V2.scale;
    const fh = V2.frame[1] * S;
    const top = V2.headTop * S;
    ['kuro', 'yuki'].forEach((k) => {
      const ch = app.chars[k];
      if (!ch || !ch.px || !env.seasonAcc[k]) return;
      ch.drawSeasonAcc(R.ctx, ch.px, top, env.seasonAcc[k], t, fh);
    });
  });

  W.wallDyns.push((t, env) => {
    const s = sid(env);
    if (s === 'noel' || s === 'tet' || s === 'trungthu' || s === 'halloween' || s === 'valentine') garlandBothWalls(t, s);
  });

  W.outsideDyns.push((t, env, dt) => {
    if (sid(env) !== 'noel') return;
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
    if (sid(env) !== 'noel') return;
    const C = R.ctx;
    const n = env.low ? 42 : 58;
    while (snowFlakes.length < n) {
      snowFlakes.push({ x: Math.random() * G.W, y: Math.random() * G.H, s: 2.2 + Math.random() * 3.5, v: 34 + Math.random() * 48 });
    }
    snowFlakes.forEach((f) => {
      f.y += f.v * dt;
      f.x += Math.sin(t * 0.7 + f.y * 0.02) * 16 * dt;
      if (f.y > G.H + 8) { f.y = -8; f.x = Math.random() * G.W; }
      C.fillStyle = '#ffffff';
      C.strokeStyle = 'rgba(180,200,255,.55)';
      C.lineWidth = 0.8;
      C.beginPath();
      C.arc(f.x, f.y, f.s, 0, 7);
      C.fill();
      C.stroke();
    });
  });

  /* ========== TẾT ========== */
  W.add({
    id: 'season-tet-plants', minx: 1.8, miny: 0.5, maxx: 16.2, maxy: 6.5, h: 95, solid: false,
    show: is('tet'),
    draw() {
      maiPot(2.0, 0.9);
      maiPot(15.0, 1.1);
      peachPot(2.8, 2.4);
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
    if (sid(env) !== 'tet') return;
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
    if (sid(env) !== 'tet') return;
    [[4.2, 2.2], [8.5, 1.8], [12.8, 2.0], [15.2, 1.6]].forEach((h, i) => {
      lanternIso(h[0], h[1], WH - 40, '#e63946', true);
      lanternGlow(h[0], h[1], WH - 40, '#e63946', true, t, env);
    });
  });

  const petals = [];
  W.overlayDyns.push((t, env, dt) => {
    if (sid(env) !== 'tet') return;
    const C = R.ctx;
    const cap = env.low ? 44 : 52;
    while (petals.length < cap) {
      petals.push({
        x: Math.random() * G.W, y: Math.random() * G.H * 0.3 - 10,
        r: 3.5 + Math.random() * 4, vx: (Math.random() - 0.5) * 28, vy: 22 + Math.random() * 26,
        rot: Math.random() * 6, col: Math.random() > 0.45 ? '#ff6b9d' : '#ffd166'
      });
    }
    petals.forEach((p) => {
      p.x += (p.vx + Math.sin(t + p.y * 0.01) * 10) * dt;
      p.y += p.vy * dt;
      p.rot += dt * 2.2;
      if (p.y > G.H + 12) { p.y = -12; p.x = Math.random() * G.W; }
      C.save();
      C.translate(p.x, p.y);
      C.rotate(p.rot);
      C.fillStyle = p.col;
      C.strokeStyle = 'rgba(120,40,60,.4)';
      C.lineWidth = 0.9;
      C.beginPath();
      C.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, 7);
      C.fill();
      C.stroke();
      C.restore();
    });
  });

  /* ========== TRUNG THU ========== */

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
    if (sid(env) !== 'trungthu') return;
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
    if (sid(env) !== 'trungthu') return;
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
    if (sid(env) !== 'halloween') return;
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
    if (sid(env) !== 'valentine') return;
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
    if (sid(env) !== 'valentine') return;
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
    const s = sid(env);
    if (s === 'noel' || s === 'tet' || s === 'trungthu') return;
    if (s === 'halloween') {
      const C = R.ctx;
      C.fillStyle = 'rgba(80,40,120,.22)';
      C.fillRect(0, 0, G.W, 200);
    }
    if (s === 'valentine') {
      const C = R.ctx;
      C.fillStyle = 'rgba(255,120,180,.12)';
      C.fillRect(0, 0, G.W, 220);
    }
  });

  const sparkles = [];
  W.overlayDyns.push((t, env, dt) => {
    if (sid(env) !== 'trungthu') return;
    const C = R.ctx;
    while (sparkles.length < 52) sparkles.push({ x: Math.random() * G.W, y: Math.random() * G.H, s: 3.5 + Math.random() * 5, ph: Math.random() * 6 });
    sparkles.forEach((f, i) => {
      const a = 0.65 + 0.35 * Math.sin(t * 3 + f.ph);
      C.fillStyle = 'rgba(255,200,80,' + a + ')';
      C.beginPath();
      C.arc(f.x, f.y + Math.sin(t + i) * 6, f.s, 0, 7);
      C.fill();
    });
  });

  const bats = [];
  W.overlayDyns.push((t, env, dt) => {
    if (sid(env) !== 'halloween') return;
    const C = R.ctx;
    while (bats.length < 44) bats.push({ x: Math.random() * G.W, y: Math.random() * G.H, s: 3 + Math.random() * 2, vx: 20 + Math.random() * 30 });
    bats.forEach((b) => {
      b.x += b.vx * dt;
      b.y += Math.sin(t * 2 + b.x * 0.01) * 18 * dt;
      if (b.x > G.W + 20) { b.x = -10; b.y = Math.random() * G.H; }
      C.fillStyle = 'rgba(60,20,90,.75)';
      C.beginPath();
      C.moveTo(b.x, b.y);
      C.lineTo(b.x - b.s * 2, b.y - b.s);
      C.lineTo(b.x - b.s * 0.5, b.y);
      C.lineTo(b.x - b.s * 2, b.y + b.s);
      C.closePath();
      C.fill();
    });
  });

  const valHearts = [];
  W.overlayDyns.push((t, env, dt) => {
    if (sid(env) !== 'valentine') return;
    const C = R.ctx;
    while (valHearts.length < 58) valHearts.push({ x: Math.random() * G.W, y: Math.random() * G.H, s: 3.5 + Math.random() * 4, vy: 12 + Math.random() * 18 });
    valHearts.forEach((h) => {
      h.y += h.vy * dt;
      h.x += Math.sin(t + h.y * 0.02) * 10 * dt;
      if (h.y > G.H + 8) { h.y = -8; h.x = Math.random() * G.W; }
      C.fillStyle = '#ff4d8d';
      C.beginPath();
      C.moveTo(h.x, h.y + h.s);
      C.bezierCurveTo(h.x - h.s * 2, h.y - h.s, h.x - h.s * 2, h.y + h.s, h.x, h.y + h.s * 2);
      C.bezierCurveTo(h.x + h.s * 2, h.y + h.s, h.x + h.s * 2, h.y - h.s, h.x, h.y + h.s);
      C.fill();
    });
  });
})();