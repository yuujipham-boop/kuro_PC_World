/* Kuro PC World - shell (floor, walls, storefront, street), layout, rendering pipeline */
(function () {
  'use strict';
  const R = window.KuroR, G = R.G, Parts = window.KuroParts;
  const { P, box, faceY, faceX, quad, planeY, planeX, planeF, rect, circ, text, shade, mix, rgba, poly, line, ell } = R;
  let B = 2;
  const WH = G.WH;

  const W = (window.KuroWorld = {
    items: [], order: [], blocked: [], wallDyns: [], wallEmits: [], outsideDyns: [], outsideEmits: [], shopDyns: [],
    labels: {}, G
  });

  /* ---------- layout ---------- */
  const WIN_A = { xa: 9.8, xb: 12.4 }, DOOR = { xa: 12.8, xb: 14.6 }, WIN_B = { xa: 15.0, xb: 17.8 };
  const SILL = 50, WTOP = 150;
  W.openings = [
    { xa: WIN_A.xa, xb: WIN_A.xb, za: SILL, zb: WTOP, kind: 'win' },
    { xa: DOOR.xa, xb: DOOR.xb, za: 0, zb: WTOP, kind: 'door' },
    { xa: WIN_B.xa, xb: WIN_B.xb, za: SILL, zb: WTOP, kind: 'win' }
  ];
  const PLAT_Z = 20;
  W.zAt = (x, y) => {
    if (x < 6 && y >= 8) return PLAT_Z;
    if (x >= 6 && x < 7 && y >= 11 && y < 13) return PLAT_Z * (7 - x);
    return 0;
  };
  W.cellType = (cx, cy) => (cx < 6 && cy >= 8 ? 'P' : cx === 6 && cy >= 11 && cy < 13 ? 'R' : 'F');
  W.zoneAtCell = (cx, cy) => {
    if (cx < 6 && cy >= 8) return 'studio';
    if (cx < 5 && cy < 6) return 'office';
    if (cx >= 5 && cy < 7) return 'sales';
    if (cx >= 13 && cy >= 7) return 'repair';
    if (cx >= 7 && cx < 13 && cy >= 8) return 'cafe';
    return 'aisle';
  };
  W.SPOTS = {
    office: { stand: [[2.55, 2.45], [4.7, 2.05]] },
    sales: { stand: [[11.0, 2.3], [13.6, 2.3]] },
    studio: { stand: [[2.7, 9.3], [2.7, 11.7]] },
    repair: { stand: [[14.5, 11.05], [17.1, 11.05]] },
    cafe: { stand: [[7.6, 12.35], [13.15, 10.9]], sitBy: { kuro: [7.55, 11.55], yuki: [13.2, 10.15] }, sit: [[7.55, 11.55], [13.2, 10.15]] },
    rest: { stand: [[-7.45, -2.91], [-7.45, 0.39]], sitBy: { kuro: [-7.45, -2.91], yuki: [-7.45, 0.39] } }
  };
  W.REST_DOOR = [0.42, 5.35];
  W.SPAWN = [13.7, 1.0];
  W.ZONE_LABELS = {
    office: { at: [2.4, 4.6] }, sales: { at: [11.15, 6.15] }, studio: { at: [3.0, 13.2] },
    repair: { at: [15.6, 13.2] }, cafe: { at: [9.6, 13.4] }, rest: { at: [-8.25, -3.05] }, store: { at: [-7.55, 4.9] }
  };
  /* Measured plates of the 7eff265 signs. Drawing is unchanged; the overlap test reads these. */
  W.SHOP_SIGNS = [
    { id: 'sign-kuro-wall', minx: 0.02, miny: 1.6, maxx: 0.18, maxy: 7.2, z0: 110, z1: 162, font: 34, tiles: 5.6 },
    { id: 'sign-staff-door', minx: 0.02, miny: 4.9, maxx: 0.16, maxy: 5.75, z0: 93, z1: 104 },
    { id: 'sign-laptop', minx: 5.7, miny: 0.92, maxx: 7.89, maxy: 1.0, z0: 100, z1: 109 },
    { id: 'sign-pc-rgb', minx: 7.75, miny: 0.97, maxx: 9.81, maxy: 1.04, z0: 100, z1: 109 },
    { id: 'sign-counter', minx: 12.6, miny: 4.42, maxx: 14.3, maxy: 4.5, z0: 1, z1: 16 }
  ];
  /* Posters sit just past the banner. Anchors are 0.52 tiles back from 7eff265 so the MV frame clears the board. */
  W.SHOP_POSTERS = [
    { id: 'poster-mv', minx: 0.02, miny: 7.738, maxx: 0.16, maxy: 9.363, z0: 90, z1: 156 },
    { id: 'poster-yuki', minx: 0.02, miny: 9.938, maxx: 0.16, maxy: 11.563, z0: 90, z1: 156 },
    { id: 'poster-kuro', minx: 0.02, miny: 12.038, maxx: 0.16, maxy: 13.563, z0: 90, z1: 156 }
  ];
  W.AUDIT_SURFACES = [
    { id: 'sign-kuro-wall', kind: 'sign', plane: 'x', a0: 1.6, a1: 7.39, z0: 110, z1: 158 },
    { id: 'sign-staff-door', kind: 'sign', plane: 'x', a0: 4.9, a1: 5.75, z0: 93, z1: 104 },
    { id: 'poster-mv', kind: 'sign', plane: 'x', a0: 7.738, a1: 9.363, z0: 90, z1: 156 },
    { id: 'poster-yuki', kind: 'sign', plane: 'x', a0: 9.938, a1: 11.563, z0: 90, z1: 156 },
    { id: 'poster-kuro', kind: 'sign', plane: 'x', a0: 12.038, a1: 13.563, z0: 90, z1: 156 },
    { id: 'sign-window', kind: 'sign', plane: 'y', y: 0.02, a0: 10.09, a1: 12.11, z0: 116, z1: 146 },
    { id: 'sign-linhkien', kind: 'sign', plane: 'y', y: 8.35, a0: 13.45, a1: 14.15, z0: 6, z1: 18, objects: false },
    { id: 'sign-laptop', kind: 'sign', plane: 'y', y: 0.95, a0: 5.7, a1: 7.89, z0: 100, z1: 109 },
    { id: 'sign-pc-rgb', kind: 'sign', plane: 'y', y: 1.0, a0: 7.75, a1: 9.81, z0: 100, z1: 109 },
    { id: 'sign-counter', kind: 'sign', plane: 'y', y: 4.45, a0: 12.6, a1: 14.3, z0: 1, z1: 16, objects: false }
  ];
  /* Beams are the 7eff265 boxes, shifted or shortened only where a face covered a sign. */
  W.CEILING_BEAMS = [
    { id: 'beam-y-a', x: 2.46, y: 0, w: 0.28, d: 5.6 },
    { id: 'beam-y-b', x: 7.00, y: 0, w: 0.28, d: 5.0 },
    { id: 'beam-y-c', x: 13.80, y: 0, w: 0.28, d: 4.4 },
    { id: 'beam-x-a', x: 0, y: 1.40, w: 5.0, d: 0.28 },
    { id: 'beam-x-b', x: 2.56, y: 9.86, w: 1.84, d: 0.28 }
  ];

  /* ---------- items ---------- */
  W.add = function (spec) {
    spec.z = spec.z || 0;
    W.items.push(spec);
    return spec;
  };

  function bakeItems() {
    W.items.forEach((it) => {
      Parts.begin(it);
      const m = 16;
      const x0 = P(it.minx, it.maxy, 0)[0] - m, x1 = P(it.maxx, it.miny, 0)[0] + m;
      const y0 = P(it.minx, it.miny, it.z + it.h)[1] - m, y1 = P(it.maxx, it.maxy, it.z)[1] + m;
      const cv = R.makeCanvas((x1 - x0) * B, (y1 - y0) * B);
      const c = cv.getContext('2d');
      c.setTransform(B, 0, 0, B, -x0 * B, -y0 * B);
      R.set(c);
      it.draw();
      it.cv = cv; it.bx = x0; it.by = y0; it.bw = x1 - x0; it.bh = y1 - y0;
    });
  }

  function topoSort() {
    const front = (a, b) => a.minx >= b.maxx - 0.001 || a.miny >= b.maxy - 0.001;
    const seen = new Set(), order = [];
    const visit = (it) => {
      if (seen.has(it)) return; seen.add(it);
      W.items.forEach((o) => { if (o !== it && front(it, o) && !front(o, it)) visit(o); });
      order.push(it);
    };
    W.items.slice().sort((a, b) => (a.minx + a.miny) - (b.minx + b.miny)).forEach(visit);
    W.order = order;
  }
  W.orderKey = function (x, y) {
    const c = { minx: x - 0.25, maxx: x + 0.25, miny: y - 0.25, maxy: y + 0.25 };
    const front = (a, b) => a.minx >= b.maxx - 0.001 || a.miny >= b.maxy - 0.001;
    const o = W.order;
    for (let i = 0; i < o.length; i++) if (front(o[i], c) && !front(c, o[i])) return i;
    return o.length;
  };

  function computeBlocked() {
    const bl = [];
    for (let y = 0; y < G.ROWS; y++) bl.push(new Array(G.COLS).fill(false));
    W.items.forEach((it) => {
      if (!it.solid) return;
      for (let cy = Math.floor(it.miny + 0.2); cy <= Math.floor(it.maxy - 0.2); cy++)
        for (let cx = Math.floor(it.minx + 0.2); cx <= Math.floor(it.maxx - 0.2); cx++)
          if (cx >= 0 && cx < G.COLS && cy >= 0 && cy < G.ROWS) bl[cy][cx] = true;
    });
    W.blocked = bl;
  }

  /* ---------- floor ---------- */
  function floorTile(cx, cy, z) {
    const zone = W.zoneAtCell(cx, cy), ev = (cx + cy) % 2;
    R.reseed(cx * 53 + cy * 17 + 3);
    planeF(cx, cy, z, () => {
      const C = R.ctx;
      if (zone === 'sales') {
        for (let k = 0; k < 3; k++) {
          rect(0, k / 3, 1, 1 / 3 + 0.004, shade(ev ? '#c99b69' : '#c19262', 0.94 + R.rnd() * 0.12));
          const jx = R.rnd();
          C.fillStyle = 'rgba(70,35,15,.28)'; C.fillRect(jx, k / 3, 0.012, 1 / 3);
          C.fillStyle = 'rgba(70,35,15,.3)'; C.fillRect(0, k / 3, 1, 0.012);
          C.fillStyle = 'rgba(255,230,190,.12)'; C.fillRect(0.05, k / 3 + 0.1, 0.5 * R.rnd() + 0.2, 0.01);
        }
      } else if (zone === 'studio') {
        for (let k = 0; k < 3; k++) {
          rect(0, k / 3, 1, 1 / 3 + 0.004, shade(ev ? '#3e3166' : '#463875', 0.92 + R.rnd() * 0.14));
          C.fillStyle = 'rgba(10,5,30,.35)'; C.fillRect(0, k / 3, 1, 0.012); C.fillRect(R.rnd(), k / 3, 0.012, 1 / 3);
        }
      } else if (zone === 'cafe') {
        rect(0, 0, 1, 1, ev ? '#f6e7d4' : '#eab5c6');
        C.fillStyle = 'rgba(255,255,255,.35)'; C.fillRect(0, 0, 1, 0.05); C.fillRect(0, 0, 0.05, 1);
        C.fillStyle = 'rgba(120,60,80,.12)'; C.fillRect(0, 0.95, 1, 0.05);
      } else if (zone === 'repair') {
        rect(0, 0, 1, 1, ev ? '#8da6a8' : '#829c9e');
        C.fillStyle = 'rgba(20,40,50,.2)'; C.fillRect(0, 0, 1, 0.025); C.fillRect(0, 0, 0.025, 1);
        for (let i = 0; i < 4; i++) { C.fillStyle = 'rgba(255,255,255,.1)'; C.fillRect(R.rnd(), R.rnd(), 0.04, 0.04); }
      } else if (zone === 'office') {
        rect(0, 0, 1, 1, ev ? '#5e6dac' : '#5565a3');
        for (let i = 0; i < 14; i++) { C.fillStyle = 'rgba(255,255,255,' + (0.05 + R.rnd() * 0.08) + ')'; C.fillRect(R.rnd(), R.rnd(), 0.035, 0.035); }
        C.fillStyle = 'rgba(15,10,50,.22)'; C.fillRect(0, 0, 1, 0.02); C.fillRect(0, 0, 0.02, 1);
      } else {
        rect(0, 0, 1, 1, ev ? '#c4b8dc' : '#b8acd2');
        C.fillStyle = 'rgba(60,40,100,.16)'; C.fillRect(0, 0, 1, 0.025); C.fillRect(0, 0, 0.025, 1);
        C.fillStyle = 'rgba(255,255,255,.1)'; C.beginPath(); C.moveTo(0.1, 0.9); C.lineTo(0.5, 0.1); C.lineTo(0.62, 0.1); C.lineTo(0.22, 0.9); C.fill();
      }
    });
  }

  function floorDecor() {
    // office carpet
    planeF(1.0, 1.7, 0, () => {
      rect(0, 0, 3.8, 3.0, '#3c4a8a'); rect(0.08, 0.08, 3.64, 2.84, 'none', '#ff7ab8', 0.04); rect(0.2, 0.2, 3.4, 2.6, 'none', '#7ee8ff', 0.02);
      R.ctx.fillStyle = 'rgba(255,255,255,.08)';
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { R.ctx.beginPath(); R.ctx.arc(0.45 + i * 0.62, 0.45 + j * 0.7, 0.07, 0, 7); R.ctx.fill(); }
    });
    // sales runner
    planeF(9.4, 4.9, 0, () => {
      rect(0, 0, 5.2, 1.7, '#8a3a5c'); rect(0.06, 0.06, 5.08, 1.58, 'none', '#ffd36b', 0.035);
      for (let i = 0; i < 9; i++) { R.ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.12)'; R.ctx.fillRect(0.2 + i * 0.55, 0.2, 0.3, 1.3); }
    });
    // entrance mat
    planeF(12.9, 0.35, 0, () => { rect(0, 0, 1.6, 1.3, '#2a2147'); rect(0.06, 0.06, 1.48, 1.18, 'none', '#ff4da6', 0.03); });
    planeF(12.9, 0.35, 0, () => { R.ctx.save(); R.ctx.scale(0.02, 0.02); text('KURO', 40, 40, 20, '#ffd0ea'); R.ctx.restore(); });
    // puddles near the door
    [[13.6, 1.9, 0.8, 0.35], [14.9, 2.3, 0.5, 0.25], [12.4, 2.8, 0.4, 0.2]].forEach((p) => {
      planeF(p[0], p[1], 0, () => {
        R.ctx.beginPath(); R.ctx.ellipse(0, 0, p[2], p[3], 0.4, 0, 7); R.ctx.fillStyle = 'rgba(150,180,255,.28)'; R.ctx.fill();
        R.ctx.strokeStyle = 'rgba(255,255,255,.35)'; R.ctx.lineWidth = 0.02; R.ctx.stroke();
      });
    });
    // cafe rug
    planeF(9.7, 10.7, 0, () => {
      const C = R.ctx;
      const rings = [[2.0, '#e57f9f'], [1.82, '#fff0e6'], [1.64, '#f4b6c9'], [1.2, '#fff0e6'], [1.05, '#e88fae']];
      rings.forEach((r) => { C.beginPath(); C.arc(0, 0, r[0], 0, 7); C.fillStyle = r[1]; C.fill(); });
      for (let i = 0; i < 16; i++) { const a = i / 16 * 7; C.beginPath(); C.arc(Math.cos(a) * 1.73, Math.sin(a) * 1.73, 0.07, 0, 7); C.fillStyle = '#e57f9f'; C.fill(); }
    });
    // repair mat (hazard border)
    planeF(13.4, 10.5, 0, () => {
      const C = R.ctx;
      rect(0, 0, 4.6, 2.6, '#40585a');
      C.save(); C.beginPath(); C.rect(0, 0, 4.6, 2.6); C.rect(0.14, 0.14, 4.32, 2.32); C.clip('evenodd');
      for (let i = -8; i < 20; i++) { C.fillStyle = i % 2 ? '#1a1a1a' : '#ffd23f'; C.beginPath(); C.moveTo(i * 0.3, 0); C.lineTo(i * 0.3 + 0.3, 0); C.lineTo(i * 0.3 + 0.3 - 2.6, 2.6); C.lineTo(i * 0.3 - 2.6, 2.6); C.fill(); }
      C.restore();
    });
    // cat bed rug
    planeF(11.6, 9.6, 0, () => { R.ctx.beginPath(); R.ctx.ellipse(0, 0, 0.8, 0.6, 0.3, 0, 7); R.ctx.fillStyle = '#7a63c2'; R.ctx.fill(); R.ctx.beginPath(); R.ctx.ellipse(0, 0, 0.55, 0.4, 0.3, 0, 7); R.ctx.fillStyle = '#9a86e0'; R.ctx.fill(); });
  }

  function floorAO() {
    const C = R.ctx;
    planeF(0, 0, 0, () => {
      let g = C.createLinearGradient(0, 0, 0, 1.1); g.addColorStop(0, 'rgba(12,6,40,.45)'); g.addColorStop(1, 'rgba(12,6,40,0)');
      C.fillStyle = g; C.fillRect(0, 0, G.COLS, 1.1);
      g = C.createLinearGradient(0, 0, 1.1, 0); g.addColorStop(0, 'rgba(12,6,40,.4)'); g.addColorStop(1, 'rgba(12,6,40,0)');
      C.fillStyle = g; C.fillRect(0, 0, 1.1, G.ROWS);
    });
    W.items.forEach((it) => {
      if (it.noShadow) return;
      R.ao(it.minx, it.miny, it.maxx, it.maxy, it.z, it.aoA || 0.5, 0.35);
    });
  }

  function platform() {
    const x0 = 0, x1 = 6, y0 = 8, y1 = 14, z = PLAT_Z;
    // side faces
    // +y face (front-left)
    let g = R.ctx.createLinearGradient(0, P(0, y1, z)[1], 0, P(0, y1, 0)[1]);
    g.addColorStop(0, '#4a3a7a'); g.addColorStop(1, '#2a2048');
    faceY(y1, x0, x1, 0, z, g, R.OUT);
    faceY(y1, x0 + 0.05, x1 - 0.05, z - 3.5, z - 1.5, '#ff4da6');
    g = R.ctx.createLinearGradient(0, P(x1, y0, z)[1], 0, P(x1, y0, 0)[1]);
    g.addColorStop(0, '#3a2c64'); g.addColorStop(1, '#1f1740');
    faceX(x1, y0, y1, 0, z, g, R.OUT);
    faceX(x1, y0 + 0.05, y1 - 0.05, z - 3.5, z - 1.5, '#3de8ff');
    for (let cy = 8; cy < 14; cy++) for (let cx = 0; cx < 6; cx++) floorTile(cx, cy, z);
    // platform rug
    planeF(1.9, 9.3, z, () => {
      const C = R.ctx;
      C.beginPath(); C.ellipse(1.1, 1.9, 1.5, 1.9, 0, 0, 7); C.fillStyle = '#2a1f5a'; C.fill();
      C.lineWidth = 0.05; C.strokeStyle = '#ff4da6'; C.stroke();
      C.beginPath(); C.ellipse(1.1, 1.9, 1.15, 1.55, 0, 0, 7); C.lineWidth = 0.025; C.strokeStyle = '#3de8ff'; C.stroke();
    });
    R.ao(0, 8, 6, 14, 0, 0.0, 0);
    // contact shadow at platform base
    const C = R.ctx;
    C.fillStyle = 'rgba(10,5,30,.25)';
    poly([P(6, 8, 0), P(6.45, 8, 0), P(6.45, 14.2, 0), P(6, 14.2, 0)], 'rgba(10,5,30,.22)');
  }

  /* ---------- walls ---------- */
  function wallRight() {
    const C = R.ctx, LW = G.COLS * 32;
    planeY(0, 0, 0, () => {
      let g = C.createLinearGradient(0, -WH, 0, 0); g.addColorStop(0, '#53478f'); g.addColorStop(1, '#7468b4');
      rect(0, -WH, LW, WH, g);
      for (let i = 0; i < LW / 12; i++) rect(i * 12, -WH, 5, WH, 'rgba(255,255,255,.04)');
      // motif band
      for (let i = 0; i < LW / 24; i++) { C.fillStyle = 'rgba(255,255,255,.06)'; C.beginPath(); C.moveTo(i * 24 + 12, -WH + 28); C.lineTo(i * 24 + 17, -WH + 33); C.lineTo(i * 24 + 12, -WH + 38); C.lineTo(i * 24 + 7, -WH + 33); C.fill(); }
      // wainscot
      g = C.createLinearGradient(0, -46, 0, 0); g.addColorStop(0, '#3a3568'); g.addColorStop(1, '#262248');
      rect(0, -46, LW, 46, g);
      for (let i = 0; i < LW / 40; i++) { rect(i * 40 + 5, -40, 30, 28, 'rgba(255,255,255,.05)', 'rgba(255,255,255,.14)', 1); rect(i * 40 + 8, -37, 24, 22, null, 'rgba(0,0,0,.25)', 1); }
      rect(0, -50, LW, 5, '#efe6ff'); rect(0, -45, LW, 2, 'rgba(0,0,0,.25)');
      rect(0, -8, LW, 8, '#1d1a3c'); rect(0, -9, LW, 1, 'rgba(255,255,255,.2)');
      // crown molding
      rect(0, -WH, LW, 9, '#efe6ff'); rect(0, -WH + 9, LW, 3, 'rgba(0,0,0,.3)');
      g = C.createLinearGradient(0, -WH + 12, 0, -WH + 40); g.addColorStop(0, 'rgba(10,5,40,.35)'); g.addColorStop(1, 'rgba(10,5,40,0)');
      rect(0, -WH + 12, LW, 28, g);
      // openings
      C.globalCompositeOperation = 'destination-out';
      W.openings.forEach((o) => rect(o.xa * 32, -o.zb, (o.xb - o.xa) * 32, o.zb - o.za, '#000'));
      C.globalCompositeOperation = 'source-over';
      // frames
      W.openings.forEach((o) => {
        const x = o.xa * 32, w = (o.xb - o.xa) * 32, h = o.zb - o.za;
        rect(x - 4, -o.zb - 4, w + 8, h + 8, null, '#171433', 5);
        rect(x - 1.5, -o.zb - 1.5, w + 3, h + 3, null, '#3b3670', 1.5);
        if (o.kind === 'win') {
          const n = o.xb - o.xa > 2.7 ? 3 : 2;
          for (let i = 1; i < n; i++) rect(x + w * i / n - 2, -o.zb, 4, h, '#171433');
          rect(x, -o.zb + h * 0.62 - 2, w, 4, '#171433');
          rect(x - 8, -o.za, w + 16, 6, '#d8cfee', 'rgba(0,0,0,.35)', 1); rect(x - 8, -o.za + 6, w + 16, 3, 'rgba(0,0,0,.25)');
        } else {
          rect(x + w / 2 - 2, -o.zb, 4, h, '#171433'); rect(x, -o.zb + 30, w, 3, '#171433'); rect(x, -34, w, 3, '#171433');
          rect(x + w / 2 - 12, -64, 3, 28, '#d8cfee'); rect(x + w / 2 + 9, -64, 3, 28, '#d8cfee');
          rect(x - 4, -WH + 12, w + 8, WH - WTOP - 12, '#171433');
          text('ĐẨY · PUSH', x + w / 2, -WTOP - 6, 7, '#c7bdf0');
        }
      });
    });
  }

  function wallLeft() {
    const C = R.ctx, LW = G.ROWS * 32;
    planeX(G.ROWS, 0, 0, () => {
      let g = C.createLinearGradient(0, -WH, 0, 0); g.addColorStop(0, '#8478cc'); g.addColorStop(1, '#a095e0');
      rect(0, -WH, LW, WH, g);
      for (let i = 0; i < LW / 20; i++) { rect(i * 20, -WH, 2, WH, 'rgba(255,255,255,.07)'); rect(i * 20 + 10, -WH, 10, WH, 'rgba(60,40,140,.04)'); }
      for (let r = 0; r < 4; r++) for (let i = 0; i < LW / 40; i++) { C.fillStyle = 'rgba(255,255,255,.07)'; C.beginPath(); C.arc(i * 40 + (r % 2) * 20 + 10, -WH + 30 + r * 22, 2.2, 0, 7); C.fill(); }
      g = C.createLinearGradient(0, -46, 0, 0); g.addColorStop(0, '#6a4d86'); g.addColorStop(1, '#4a3366');
      rect(0, -46, LW, 46, g);
      for (let i = 0; i < LW / 14; i++) { rect(i * 14, -46, 1.5, 46, 'rgba(0,0,0,.2)'); rect(i * 14 + 1.5, -46, 1, 46, 'rgba(255,255,255,.07)'); }
      rect(0, -50, LW, 5, '#f4ecff'); rect(0, -45, LW, 2, 'rgba(0,0,0,.25)');
      rect(0, -8, LW, 8, '#2c1f48');
      rect(0, -WH, LW, 9, '#f4ecff'); rect(0, -WH + 9, LW, 3, 'rgba(0,0,0,.3)');
      g = C.createLinearGradient(0, -WH + 12, 0, -WH + 40); g.addColorStop(0, 'rgba(10,5,40,.3)'); g.addColorStop(1, 'rgba(10,5,40,0)');
      rect(0, -WH + 12, LW, 28, g);
      // edge shading near corner
      g = C.createLinearGradient(LW - 40, 0, LW, 0); g.addColorStop(0, 'rgba(20,10,60,0)'); g.addColorStop(1, 'rgba(20,10,60,.28)');
      rect(LW - 40, -WH, 40, WH, g);
    });
  }

  function wallCaps() {
    // tops + end caps (wall thickness 0.4)
    quad(0, -0.4, G.COLS, 0, WH, '#f2eaff', R.OUT);
    quad(-0.4, 0, 0, G.ROWS, WH, '#f2eaff', R.OUT);
    quad(-0.4, -0.4, 0, 0, WH, '#fff', R.OUT);
    faceX(G.COLS, -0.4, 0, 0, WH, '#8d84c8', R.OUT);
    faceY(G.ROWS, -0.4, 0, 0, WH, '#6a5fa6', R.OUT);
    faceX(0, -0.4, 0, 0, WH, '#5a4f96');
    // slab edges
    let g = R.ctx.createLinearGradient(0, P(0, G.ROWS, 0)[1], 0, P(0, G.ROWS, -G.SLAB)[1]);
    g.addColorStop(0, '#4a3b7a'); g.addColorStop(1, '#1e1640');
    faceY(G.ROWS, 0, 6, -G.SLAB, 0, '#2a2048', R.OUT);
    faceY(G.ROWS, 6, G.COLS, -G.SLAB, 0, g, R.OUT);
    faceX(G.COLS, 0, G.ROWS, -G.SLAB, 0, '#231a44', R.OUT);
    faceY(G.ROWS, 0, G.COLS, -G.SLAB * 0.4, -G.SLAB * 0.2, '#ff4da6');
    faceX(G.COLS, 0, G.ROWS, -G.SLAB * 0.4, -G.SLAB * 0.2, '#3de8ff');
  }

  function wallDecor() {
    // ---- right wall decor
    // kanban whiteboard (office)
    planeY(0.9, 0, 72, () => {
      const C = R.ctx, bw = 3.5 * 32, bh = 74;
      rect(-4, -bh - 4, bw + 8, bh + 8, '#c9cfdc', R.OUT, 1);
      rect(-2, -bh - 2, bw + 4, bh + 4, '#8d98ad');
      rect(0, -bh, bw, bh, '#fbfbff');
      const cw = bw / 3, heads = ['SẮP', 'ĐANG', 'XONG'], hc = ['#ff6fb5', '#58b8ff', '#4cc98a'];
      heads.forEach((h, i) => {
        rect(i * cw + 2, -bh + 2, cw - 4, 11, hc[i]); text(h, i * cw + cw / 2, -bh + 10.4, 8, '#fff');
        if (i) rect(i * cw - 0.5, -bh + 14, 1, bh - 16, '#d5d9e8');
      });
      const nc = ['#ffe37a', '#ffb3d1', '#9de6ff', '#c6f1a8', '#ffc58f'];
      [[3, 1, 2], [2, 0, 4], [3, 2, 3]].forEach((col, c) => {
        for (let r = 0; r < col[0]; r++) {
          const x = c * cw + 4 + (r % 2) * 2, y = -bh + 17 + r * 19;
          rect(x, y, cw - 11, 15, nc[(c * 2 + r) % 5], 'rgba(0,0,0,.18)', 1);
          rect(x + 3, y + 4, cw - 18, 1.5, 'rgba(60,40,90,.5)'); rect(x + 3, y + 8, (cw - 18) * 0.6, 1.5, 'rgba(60,40,90,.4)');
          circ(x + cw - 17, y + 2.5, 1.6, '#e0445a');
        }
      });
      rect(bw * 0.35, 2, bw * 0.3, 3, '#6b4a33');
      rect(bw * 0.1, 2, 10, 3, '#ff6fb5'); rect(bw * 0.1 + 14, 2, 10, 3, '#58b8ff');
    });
    // ---- left wall decor (x = 0 plane, local x = (14 - y)*32)
    const LX = (y) => (G.ROWS - y) * 32;
    // neon sign board
    planeX(G.ROWS, 0, 0, () => {
      const x = LX(7.2), w = 5.6 * 32;
      rect(x - 6, -WH + 14, w + 12, 56, '#120c24', '#05030d', 2);
      rect(x - 2, -WH + 18, w + 4, 48, null, 'rgba(255,77,166,.5)', 1.5);
      // mounting bolts
      [[x - 3, -WH + 17], [x + w + 3, -WH + 17], [x - 3, -WH + 63], [x + w + 3, -WH + 63]].forEach((p) => circ(p[0], p[1], 1.6, '#8d98ad'));
    });
    // staff door
    planeX(G.ROWS, 0, 0, () => {
      const x = LX(6.1), w = 1.4 * 32;
      rect(x - 5, -112, w + 10, 112, '#241a3d', R.OUT, 1);
      rect(x, -108, w, 108, '#5a3d86');
      rect(x + 5, -100, w - 10, 40, '#6e4fa0', 'rgba(0,0,0,.3)', 1); rect(x + 5, -52, w - 10, 40, '#6e4fa0', 'rgba(0,0,0,.3)', 1);
      circ(x + 6, -50, 2.4, '#ffd36b', '#241a3d', 1);
      /* On the door, just under the banner (board ends at z 106) and above the next cabinet. */
      rect(x + 3, -104, w - 6, 12, '#f4ecff', R.OUT, 1); text('NHÂN VIÊN', x + w / 2, -95.2, 5.2, '#4a3366');
    });
    // studio posters + LED strips
    planeX(G.ROWS, 0, PLAT_Z, () => {
      const C = R.ctx;
      const posters = [[9.3, 1.5, '#ff4da6', '#3b1d7a', 'MV'], [11.5, 1.5, '#3de8ff', '#12285c', '雪'], [13.5, 1.4, '#ffd36b', '#4a1d5a', 'クロ']];
      posters.forEach((p, i) => {
        const x = LX(p[0]), w = p[1] * 32, h = 62;
        rect(x - 2, -h - 74, w + 4, h + 4, '#0e0a20', R.OUT, 1);
        const g = C.createLinearGradient(0, -h - 70, 0, -70); g.addColorStop(0, p[3]); g.addColorStop(1, p[2]);
        rect(x, -h - 72, w, h, g);
        circ(x + w / 2, -h - 72 + 22, 10, 'rgba(255,255,255,.9)');
        C.fillStyle = 'rgba(10,5,40,.8)'; C.beginPath(); C.moveTo(x, -72); C.lineTo(x + w * 0.3, -h - 72 + 38); C.lineTo(x + w * 0.55, -72 - 14); C.lineTo(x + w * 0.8, -h - 72 + 42); C.lineTo(x + w, -72); C.fill();
        text(p[4], x + w / 2, -80, 13, '#fff', { stroke: 'rgba(0,0,0,.5)', strokeW: 3 });
      });
    });
    // clock face (static)
    planeY(7.6, 0, 138, () => {
      circ(0, 0, 17, '#2a2147', '#111', 1.5); circ(0, 0, 14.5, '#fff7ee');
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; line([Math.sin(a) * 11.2, -Math.cos(a) * 11.2], [Math.sin(a) * 13.4, -Math.cos(a) * 13.4], '#3a2f5e', i % 3 ? 1 : 2, 'butt'); }
    });
    W.wallDyns.push((t, env) => {
      const s = env.sec, h = (s / 3600) % 12, m = (s / 60) % 60;
      planeY(7.6, 0, 138, () => {
        const ha = h / 12 * 6.2832, ma = m / 60 * 6.2832, sa = (s % 60) / 60 * 6.2832;
        line([0, 0], [Math.sin(ha) * 7.5, -Math.cos(ha) * 7.5], '#2a2147', 2.6);
        line([0, 0], [Math.sin(ma) * 11.5, -Math.cos(ma) * 11.5], '#2a2147', 1.8);
        line([0, 0], [Math.sin(sa) * 12.5, -Math.cos(sa) * 12.5], '#ff3d8b', 0.9);
        circ(0, 0, 1.8, '#ff3d8b');
      });
    });
  }

  /* ---------- outside street ---------- */
  function outside() {
    const C = R.ctx;
    let g = C.createLinearGradient(0, 0, 0, 420);
    g.addColorStop(0, '#2c3568'); g.addColorStop(0.6, '#55589a'); g.addColorStop(1, '#8b78b8');
    C.fillStyle = g; C.fillRect(0, 0, G.W, G.H);
    R.reseed(77);
    // far skyline
    for (let i = 0; i < 16; i++) {
      const x = 2 + i * 1.7, h = 150 + R.rnd() * 160;
      box({ x, y: -15, w: 1.5, d: 1.5, h, c: shade('#40467e', 0.8 + R.rnd() * 0.3), stroke: null, noHi: true });
      planeY(x, -13.5, 0, () => {
        for (let k = 0; k < h / 14; k++) for (let j = 0; j < 4; j++) if (R.rnd() > 0.55) rect(3 + j * 10, -10 - k * 14, 5, 7, R.rnd() > 0.5 ? '#ffd98a' : '#9fe3ff', null);
      });
    }
    // shopfronts across the street
    const shops = [['CAFÉ', '#ff7ab8', '#2a1840'], ['24/7', '#58d0ff', '#1d2a50'], ['PHỞ', '#ffb347', '#3a2030'], ['KARAOKE', '#b07bff', '#241a4a'], ['SPA', '#7dffb0', '#1a3040'], ['BOBA', '#ff9ec4', '#2e1a44']];
    shops.forEach((s, i) => {
      const x = 4.2 + i * 3.4, h = 96 + (i % 3) * 22;
      box({ x, y: -9, w: 3.2, d: 1.6, h, c: shade(s[2], 1.5), stroke: 'rgba(10,5,30,.5)' });
      planeY(x, -7.4, 0, () => {
        rect(4, -50, 3.2 * 32 - 8, 46, '#ffe6b0'); rect(4, -50, 3.2 * 32 - 8, 46, null, '#1a1030', 2);
        rect(14, -44, 28, 30, 'rgba(255,255,255,.3)'); rect(52, -44, 28, 30, 'rgba(255,255,255,.25)');
        rect(0, -h, 3.2 * 32, 22, s[2]); text(s[0], 3.2 * 16, -h + 16, 13, s[1], { stroke: s[1], strokeW: 0.6 });
        for (let k = 0; k < 6; k++) rect(k * 17, -64, 17, 12, k % 2 ? s[1] : shade(s[1], 0.7));
      });
    });
    // road, sidewalk
    quad(-4, -7, 26, -2.6, 0, '#2a2c48');
    quad(-4, -7.8, 26, -7, 0, '#8683a6'); quad(-4, -2.6, 26, 0, 0, '#9996b8');
    for (let i = -4; i < 26; i++) { planeF(i, -2.6, 0, () => { R.ctx.fillStyle = 'rgba(20,10,60,.16)'; R.ctx.fillRect(0, 0, 0.03, 2.6); R.ctx.fillRect(0, 1.3, 1, 0.025); }); }
    box({ x: -4, y: -2.75, w: 30, d: 0.15, h: 3, c: '#bbb8d8', stroke: null });
    for (let i = -3; i < 26; i += 2.2) quad(i, -4.85, i + 1.1, -4.7, 0, '#e8e4a8');
    // puddles + neon reflections
    [[8, -4.0], [12, -5.6], [15.5, -3.4], [10.5, -1.4], [18, -4.6], [6.4, -5.4]].forEach((p, i) => {
      planeF(p[0], p[1], 0, () => {
        const C2 = R.ctx;
        C2.beginPath(); C2.ellipse(0, 0, 1.0 + (i % 3) * 0.3, 0.55, 0.3, 0, 7); C2.fillStyle = 'rgba(130,160,255,.28)'; C2.fill();
        C2.strokeStyle = 'rgba(255,255,255,.3)'; C2.lineWidth = 0.025; C2.stroke();
        const gg = C2.createLinearGradient(-0.4, 0, 0.4, 0); gg.addColorStop(0, 'rgba(255,77,166,0)'); gg.addColorStop(0.5, i % 2 ? 'rgba(255,77,166,.5)' : 'rgba(61,232,255,.5)'); gg.addColorStop(1, 'rgba(255,77,166,0)');
        C2.fillStyle = gg; C2.fillRect(-0.4, -0.3, 0.8, 0.6);
      });
    });
    // parked scooter on sidewalk
    (function () {
      const p = P(6.2, -1.3, 0);
      C.save(); C.translate(p[0], p[1]);
      ell(0, 2, 26, 6, 'rgba(0,0,0,.28)');
      ell(-18, -4, 8, 8, '#222', '#111', 1.5); ell(18, -4, 8, 8, '#222', '#111', 1.5); ell(-18, -4, 3, 3, '#999'); ell(18, -4, 3, 3, '#999');
      R.rr(-20, -22, 34, 14, 6, '#ff7ab8', R.OUT, 1.2); R.rr(8, -34, 6, 16, 3, '#e0558f', R.OUT, 1);
      R.rr(-12, -28, 18, 6, 3, '#2a2147', R.OUT, 1); line([10, -34], [18, -38], '#333', 3);
      ell(20, -22, 3, 3, '#fff2b0'); C.restore();
    })();
    // planter tree
    (function () {
      const p = P(17.2, -1.2, 0);
      box({ x: 16.7, y: -1.7, w: 1, d: 1, h: 16, c: '#6a5a8a' });
      C.save(); C.translate(p[0], p[1] - 16);
      line([0, 0], [0, -40], '#5a3a2a', 4);
      [[-14, -50, 18], [12, -56, 20], [0, -70, 22], [-4, -44, 18]].forEach((b, i) => ell(b[0], b[1], b[2], b[2] * 0.85, ['#2f9a5a', '#3cb06a', '#278a4e', '#46c279'][i], 'rgba(10,50,30,.5)', 1));
      C.restore();
    })();
    // street lamp
    (function () {
      const x = 13.4, y = -2.2;
      box({ x: x - 0.15, y: y - 0.15, w: 0.3, d: 0.3, h: 6, c: '#2a2d44' });
      box({ x: x - 0.07, y: y - 0.07, w: 0.14, d: 0.14, h: 118, z: 6, c: '#3a3d58' });
      const t = P(x, y, 124);
      line(P(x, y, 122), [t[0] + 18, t[1] + 6], '#3a3d58', 4);
      R.rr(t[0] + 6, t[1] + 2, 26, 8, 4, '#2a2d44', R.OUT, 1); R.rr(t[0] + 9, t[1] + 8, 20, 4, 2, '#fff1c4');
    })();
    W.lampPos = P(13.4, -2.2, 124);
    backHouse();
    restRoom();
    // dynamic parts: ripples, rain, passer-by, lamp light
    const ripples = [];
    W.outsideDyns.push((t, env, dt) => {
      const C2 = R.ctx;
      if (env.rain) {
        if (Math.random() < dt * 14 && ripples.length < 26) ripples.push({ x: 6 + Math.random() * 14, y: -6.4 + Math.random() * 3.6, a: 0, life: 1 });
        for (let i = ripples.length - 1; i >= 0; i--) {
          const r = ripples[i]; r.a += dt * 1.1;
          if (r.a > 1) { ripples.splice(i, 1); continue; }
          planeF(r.x, r.y, 0, () => { C2.beginPath(); C2.arc(0, 0, 0.1 + r.a * 0.35, 0, 7); C2.strokeStyle = 'rgba(210,225,255,' + (0.6 * (1 - r.a)).toFixed(2) + ')'; C2.lineWidth = 0.03; C2.stroke(); });
        }
        // falling rain behind the glass
        const n = env.low ? 40 : 90;
        C2.strokeStyle = 'rgba(200,220,255,.45)'; C2.lineWidth = 1; C2.beginPath();
        for (let i = 0; i < n; i++) {
          const sp = 380 + (i % 5) * 60, ph = ((t * sp / 400 + i * 0.6180339) % 1);
          const x = 760 + ((i * 97) % 340) - ph * 40, y = 20 + ph * 420;
          C2.moveTo(x, y); C2.lineTo(x - 3, y - 12);
        }
        C2.stroke();
      }
      passerby(t, env, dt);
    });
    W.outsideEmits.push((t, env) => {
      const k = env.k;
      const fl = flick(t, 3) * 0.08 + 0.92;
      R.glow(W.lampPos[0] + 22, W.lampPos[1] + 12, 90, '#ffe2a0', (0.2 + 0.7 * k) * fl);
      floorLampPool(env, fl);
    });
    function floorLampPool(env, fl) { R.floorGlow(13.4, -2.2, 0, 3.4, '#ffd98a', (0.12 + 0.45 * env.k) * fl); }
  }

  /* Wing seated on the shop wall: its near edge is the wall top, full length.
     Storeroom is the left end, rest room the right end. */
  function backHouse() {
    const C = R.ctx;
    const xOut = -8.7, xWall = -6.35, xShop = -5.48;
    const y0 = -3.5, y1 = 8.45, ySplit = 1.28;
    quad(xOut, y0, xShop, y1, 0, '#e3d4ee', 'rgba(40,24,60,.25)');
    quad(xOut, ySplit, xWall, y1, 0, '#c5ced8', 'rgba(30,32,44,.35)');
    quad(-8.35, 3.15, -6.55, 4.55, 0.15, '#b7c0cc', null);
    quad(-6.15, y0 + 0.25, -5.65, y1 - 0.2, 0.25, '#f7c4e4', 'rgba(120,40,90,.3)');
    quad(-6.0, y0 + 0.4, -5.78, y1 - 0.35, 0.4, '#f3a8d4', null);
    quad(-6.22, -0.55, -5.62, 0.95, 0.45, '#d7c4a2', 'rgba(80,50,30,.35)');
    quad(-6.2, 4.95, -5.58, 5.85, 0.45, '#c9b48a', 'rgba(80,50,30,.35)');
    [[4.55, 4.72], [6.55, 6.72]].forEach((seg) => {
      for (let x = -8.2; x < -6.55; x += 0.42) quad(x, seg[0], x + 0.24, seg[1], 0.32, '#e6b325', null);
    });
    faceY(y0, xWall, xShop, 0, 22, '#6a5fa6', R.OUT);
    faceY(y1, xOut, xShop, 0, 22, '#7d6cb8', R.OUT);
    faceX(xOut, ySplit, y1, 0, 32, '#525c6c', R.OUT);
    function pier(y) { faceX(xWall, y, y + 0.16, 0, 26, '#4e5668', R.OUT); }
    faceX(xWall, y0, -0.45, 0, 11, '#6d5cae', R.OUT);
    pier(-0.47); pier(0.9);
    poly([P(xWall, -0.45, 22), P(xWall, 1.05, 22), P(xWall, 1.05, 26), P(xWall, -0.45, 26)], '#6a7384', R.OUT, 1);
    faceX(xWall, 1.07, 5.1, 0, 11, '#6d5cae', R.OUT);
    pier(5.08); pier(6.5);
    poly([P(xWall, 5.1, 22), P(xWall, 6.65, 22), P(xWall, 6.65, 26), P(xWall, 5.1, 26)], '#6a7384', R.OUT, 1);
    faceX(xWall, 6.67, y1, 0, 11, '#6458a4', R.OUT);
    function doorMark(y, kind) {
      const p = P(xWall - 0.04, y, 30);
      C.save(); C.translate(p[0], p[1]);
      R.rr(-9, -7, 18, 14, 2, '#f6f0e4', 'rgba(22,10,40,.8)', 1);
      if (kind === 'bed') {
        circ(-3.2, -1.2, 2.6, '#ffd36b', 'rgba(40,22,10,.55)', 0.7);
        ell(2.4, 1.4, 4.2, 1.8, '#e7c39a', 'rgba(40,22,10,.55)', 0.7);
      } else {
        rect(-5, -3.2, 10, 7, '#d7c4a2', 'rgba(40,22,10,.7)', 0.8);
        line([-5, -0.4], [5, -0.4], 'rgba(40,22,10,.4)', 0.7);
        line([-5, 1.6], [5, 1.6], 'rgba(40,22,10,.4)', 0.7);
      }
      C.restore();
    }
    doorMark(0.3, 'bed');
    doorMark(5.85, 'box');

    function sconce(y) {
      const p = P(-5.62, y, 16);
      C.save(); C.translate(p[0], p[1]);
      R.rr(-10, -6, 20, 14, 3, '#6a4a32', 'rgba(22,10,40,.75)', 1.2);
      circ(0, 11, 7.2, '#ffe6b0', 'rgba(22,10,40,.8)', 1.2);
      circ(0, 11, 3.2, '#fff4d2');
      C.restore();
      W.hallLamps.push({ x: -5.62, y, px: p[0], py: p[1] + 11 });
    }
    W.hallLamps = [];
    W.hallWindows = [];
    [-2.7, -1.35, 1.55, 3.15, 4.35, 7.15].forEach(sconce);

    box({ x: -6.42, y: -2.85, w: 0.85, d: 0.48, h: 14, c: '#8d5a32', top: '#e8c48a', left: '#6b4326', right: '#5a3820' });
    [[-6.22, -2.7, '#ffd0e6', '#f2a0c4'], [-5.95, -2.52, '#d5ecff', '#8eb4e0']].forEach((s) => {
      const p = P(s[0], s[1], 15);
      C.save(); C.translate(p[0], p[1]);
      ell(-11, 0, 10, 4.2, s[2], 'rgba(22,10,40,.8)', 1.2);
      ell(11, 0, 10, 4.2, s[3], 'rgba(22,10,40,.8)', 1.2);
      C.restore();
    });
    (function () {
      const p = P(-6.22, 1.85, 22);
      C.save(); C.translate(p[0], p[1]);
      line([-28, 0], [28, 0], '#6a4a32', 3.2);
      [-16, 14].forEach((x) => { line([x, 0], [x, 8], '#5c6574', 2.2); circ(x, 9, 2.2, '#e7eef8'); });
      R.rr(-28, 10, 22, 28, 4, '#3a4a78', 'rgba(22,10,40,.75)', 1.2);
      R.rr(6, 11, 20, 26, 4, '#c45b88', 'rgba(22,10,40,.6)', 1.2);
      C.restore();
    })();
    (function () {
      const p = P(-6.22, 3.35, 24);
      C.save(); C.translate(p[0], p[1]);
      R.rr(-28, -18, 56, 34, 3, '#c4895a', 'rgba(40,22,10,.85)', 1.4);
      rect(-24, -14, 48, 26, '#f6e6c4');
      rect(-22, -12, 13, 9, '#ffd0e6');
      rect(-7, -11, 14, 8, '#d5ecff');
      rect(9, -11, 11, 8, '#d8f5d0');
      rect(-21, 0, 16, 8, '#fff6d0');
      rect(-2, 1, 14, 7, '#f0d0d8');
      C.restore();
    })();
    box({ x: -6.38, y: 7.35, w: 0.62, d: 0.55, h: 22, c: '#e7eef8', top: '#f7fbff', left: '#c5d0e0', right: '#a8b4c8' });
    (function () {
      const p = P(-6.05, 7.65, 22);
      C.save(); C.translate(p[0], p[1]);
      circ(0, -14, 11, '#5eb6f5', 'rgba(20,40,80,.7)', 1.4);
      circ(-3.2, -18, 3.4, 'rgba(255,255,255,.85)');
      rect(-4.6, 1, 9.2, 5, '#b9c6da');
      circ(6.2, 3.4, 2.8, '#9fd0ff', '#5a6a84', 1);
      C.restore();
    })();

    (function () {
      const p = P(-6.28, -1.45, 3);
      box({ x: -6.4, y: -1.62, w: 0.28, d: 0.28, h: 5, c: '#c45b4a', top: '#e7a090', left: '#a84838', right: '#8a382c' });
      C.save(); C.translate(p[0], p[1] - 6);
      ell(-3, -6, 3.4, 2.6, '#3aaa62', 'rgba(12,48,28,.7)', 0.8);
      ell(3, -7, 3.2, 2.5, '#57c47e', 'rgba(12,48,28,.7)', 0.8);
      ell(0, -9, 3.3, 2.6, '#1f7a46', 'rgba(12,48,28,.75)', 0.8);
      C.restore();
    })();
    (function () {
      box({ x: -6.4, y: 4.15, w: 0.2, d: 0.2, h: 14, c: '#e23d3d', top: '#ff8d7a', left: '#c42e2e', right: '#9a2424' });
      const p = P(-6.28, 4.32, 14);
      C.save(); C.translate(p[0], p[1]);
      circ(0, -2, 2.4, '#2a2e38', '#111', 0.7);
      line([2, 0], [7, 4], '#2a2e38', 1.4);
      C.restore();
    })();
    (function () {
      const p = P(-6.15, 6.55, 8);
      C.save(); C.translate(p[0], p[1]);
      ell(0, 0, 8, 3.2, '#2a2e38', 'rgba(22,10,40,.7)', 1);
      ell(-3, -1, 5, 2.2, '#f0d15a', 'rgba(40,30,10,.55)', 0.8);
      ell(3, 0.4, 4.5, 2, '#3a4258', 'rgba(22,10,40,.55)', 0.8);
      C.restore();
    })();

    function upright(x, y, h) {
      box({ x, y, w: 0.07, d: 0.08, h, c: '#8b95a6', top: '#d5dbe6', left: '#6e7788', right: '#5c6574' });
    }
    function rack(x, y, w, d) {
      upright(x, y, 32); upright(x + w - 0.07, y, 32);
      upright(x, y + d - 0.08, 32); upright(x + w - 0.07, y + d - 0.08, 32);
      [8, 17, 26].forEach((z) => box({ x, y, w, d, h: 1.1, z, c: '#9aa3b4', top: '#e4e8f0', left: '#7d8798', right: '#6a7384' }));
    }
    const labels = [];
    function carton(x, y, z, w, d, h, col, label) {
      box({ x, y, w, d, h, z, c: col, top: shade(col, 1.16), left: shade(col, 0.84), right: shade(col, 0.7) });
      if (!label) return;
      const q = P(x + w * 0.5, y + d * 0.96, z + h * 0.55);
      labels.push([label, q, w > 0.7 ? 6 : 5]);
    }
    function pcCase(x, y, z) {
      box({ x, y, w: 0.38, d: 0.5, h: 11, z, c: '#2c3348', top: '#45506e', left: '#232838', right: '#1a1e2c' });
      const q = P(x + 0.2, y + 0.48, z + 6);
      circ(q[0], q[1], 2.4, '#7ee0ff', '#0c1428', 0.7);
      circ(q[0] + 5, q[1] + 3, 1.15, '#5dff9a');
    }
    function keyboard(x, y, z, col) {
      box({ x, y, w: 0.55, d: 0.2, h: 1.3, z, c: col, top: shade(col, 1.2), left: shade(col, 0.8), right: shade(col, 0.65) });
    }
    rack(-8.55, 1.7, 1.9, 0.42);
    carton(-8.48, 1.76, 9, 0.7, 0.3, 5.4, '#d7c4a2', 'CASE');
    carton(-7.55, 1.76, 9, 0.62, 0.3, 5, '#d5e4f4', 'GPU');
    carton(-8.42, 1.78, 18, 0.62, 0.3, 4.8, '#e7d3a4', 'RAM');
    carton(-7.58, 1.78, 18, 0.55, 0.3, 4.6, '#f0d0d8', 'MAIN');
    carton(-8.15, 1.8, 26.5, 0.85, 0.3, 3.4, '#c9d4e8', 'MON');
    rack(-8.5, 6.55, 1.55, 0.4);
    carton(-8.42, 6.6, 9, 0.7, 0.3, 5.4, '#e7c9a0', 'SSD');
    carton(-7.65, 6.6, 9, 0.55, 0.3, 5, '#d8def0', 'PSU');
    pcCase(-8.38, 6.62, 18);
    keyboard(-7.7, 6.68, 18.2, '#3a4466');
    keyboard(-7.7, 6.68, 20, '#ff8fb8');

    box({ x: -8.5, y: 2.4, w: 0.48, d: 0.38, h: 14, c: '#8d5a32', top: '#e4b67e', left: '#6b4326', right: '#5a3820' });
    [4, 8, 12].forEach((z) => line(P(-8.5, 2.76, z), P(-8.02, 2.76, z), 'rgba(40,22,10,.55)', 0.9));
    text('PARTS', P(-8.26, 2.72, 15)[0], P(-8.26, 2.72, 15)[1], 4, '#3a2414', { stroke: '#fff', strokeW: 1.4 });
    box({ x: -7.15, y: 1.85, w: 0.55, d: 0.42, h: 6, c: '#2f6b45', top: '#163828', left: '#245538', right: '#1c4230' });
    [-6.95, -6.78].forEach((dx, i) => {
      const q = P(dx, 2.2, 7);
      circ(q[0], q[1], 2.2, i ? '#ffd36b' : '#7ee0ff', 'rgba(8,20,12,.7)', 0.7);
    });
    box({ x: -8.45, y: 3.05, w: 0.95, d: 0.42, h: 11, c: '#6a7384', top: '#f3b7d4', left: '#5c6574', right: '#4e5664' });
    [-8.28, -8.02, -7.76].forEach((dx, i) => {
      const q = P(dx, 3.4, 12);
      C.save(); C.translate(q[0], q[1]);
      rect(-4, -1.4, 8, 2, i === 1 ? '#f3b7d4' : '#d5dbe8', 'rgba(22,10,40,.5)', 0.6);
      C.restore();
    });
    text('ESD', P(-8.0, 3.38, 14)[0], P(-8.0, 3.38, 14)[1], 5, '#5a3050', { stroke: '#fff', strokeW: 1.6 });
    box({ x: -7.4, y: 2.45, w: 0.78, d: 0.42, h: 11, c: '#8d5a32', top: '#e4b67e', left: '#6b4326', right: '#5a3820' });
    keyboard(-7.22, 2.55, 11.2, '#2a3144');
    (function () {
      const p = P(-7.02, 2.78, 12);
      C.save(); C.translate(p[0], p[1]);
      ell(-7, 0, 3, 1.5, '#f7f7f7', 'rgba(40,40,40,.65)', 0.8);
      R.rr(-1, -4, 10, 6, 1, '#e7eef8', 'rgba(22,10,40,.65)', 0.8);
      rect(0.4, -3, 7, 3, '#243056');
      C.restore();
    })();
    box({ x: -7.45, y: 3.55, w: 0.46, d: 0.36, h: 10, c: '#d5dbe6', top: '#f4f7fb', left: '#b7c0d0', right: '#9aa3b4' });
    (function () {
      const p = P(-7.22, 3.82, 11);
      C.save(); C.translate(p[0], p[1]);
      R.rr(-6, -3, 9, 5, 0.7, '#1c1830', 'rgba(22,10,40,.7)', 0.7);
      rect(-5, -2.3, 7, 3.4, '#9fd0ff');
      R.rr(3.4, -4, 4.2, 5.4, 0.4, '#f6e6c0', 'rgba(40,22,10,.55)', 0.6);
      C.restore();
    })();
    (function () {
      const p = P(-7.55, 4.25, 2);
      C.save(); C.translate(p[0], p[1]);
      ell(-6, 0, 5.5, 2.4, '#f0d15a', 'rgba(40,30,10,.65)', 0.9);
      ell(5, 1, 5, 2.2, '#2a3142', 'rgba(22,10,40,.65)', 0.9);
      ell(0, -1.2, 4, 1.8, '#ff8fb8', 'rgba(40,16,30,.5)', 0.7);
      C.restore();
    })();
    (function () {
      const p = P(-8.55, 4.7, 16);
      C.save(); C.translate(p[0], p[1]);
      R.rr(-16, -12, 32, 22, 2, '#f4f7fb', 'rgba(40,22,10,.75)', 1.1);
      rect(-13, -9, 26, 16, '#f7fbff');
      [[-11, -6, 14], [-11, -1, 10], [-11, 3, 16]].forEach((s) => {
        line([s[0], s[1]], [s[0] + s[2], s[1]], s[1] < 0 ? '#5b8def' : '#e07a9a', 1.1);
      });
      C.restore();
    })();
    box({ x: -8.45, y: 5.15, w: 0.22, d: 0.22, h: 14, c: '#e23d3d', top: '#ff8d7a', left: '#c42e2e', right: '#9a2424' });
    (function () {
      const p = P(-8.32, 5.32, 14);
      circ(p[0], p[1], 2.2, '#2a2e38');
      line([p[0], p[1]], [p[0] + 6, p[1] + 3], '#2a2e38', 1.3);
    })();
    (function () {
      const p = P(-8.35, 6.05, 2);
      box({ x: -8.48, y: 5.92, w: 0.26, d: 0.26, h: 5, c: '#e07a9a', top: '#f6b4cb', left: '#c45b88', right: '#a84870' });
      C.save(); C.translate(p[0], p[1] - 5);
      ell(-3.5, -5, 3.6, 2.6, '#2f9a5a', 'rgba(12,48,28,.75)', 0.8);
      ell(3.2, -6, 3.4, 2.5, '#46c279', 'rgba(12,48,28,.75)', 0.8);
      ell(0, -8.5, 3.6, 2.6, '#1f7a46', 'rgba(12,48,28,.8)', 0.8);
      C.restore();
    })();
    function chair(x, y, cloth) {
      box({ x, y, w: 0.36, d: 0.34, h: 6, c: cloth, top: shade(cloth, 1.15), left: shade(cloth, 0.82), right: shade(cloth, 0.68) });
      box({ x, y: y + 0.26, w: 0.36, d: 0.08, h: 9, z: 6, c: shade(cloth, 0.75), top: shade(cloth, 0.9), left: shade(cloth, 0.6), right: shade(cloth, 0.5) });
    }
    chair(-6.95, 4.25, '#6a7eb8');
    chair(-7.15, 6.95, '#c46b8a');
    box({ x: -8.5, y: 7.45, w: 1.05, d: 0.62, h: 3, c: '#c4a574', top: '#e8cca0', left: '#a68458', right: '#8d6d44' });
    box({ x: -8.38, y: 7.55, w: 0.46, d: 0.38, h: 5, z: 3, c: '#e7d3a4', top: '#f3e4c4', left: '#c4b08a', right: '#a89070' });
    box({ x: -7.84, y: 7.62, w: 0.4, d: 0.34, h: 4.6, z: 3, c: '#d5e4f4', top: '#eaf3fb', left: '#b0c0d4', right: '#94a4b8' });
    text('CASE', P(-8.14, 7.9, 5.6)[0], P(-8.14, 7.9, 5.6)[1], 5, '#1a1428', { stroke: '#fff', strokeW: 1.8 });
    text('PSU', P(-7.64, 7.92, 5.2)[0], P(-7.64, 7.92, 5.2)[1], 5, '#1a1428', { stroke: '#fff', strokeW: 1.8 });
    (function () {
      box({ x: -7.25, y: 7.55, w: 0.55, d: 0.22, h: 2, c: '#6a7384', top: '#c5ccd8', left: '#5c6574', right: '#4e5664' });
      const a = P(-7.12, 7.74, 2), b = P(-6.82, 7.74, 2);
      circ(a[0], a[1], 3.2, '#2a3142', '#8b95a6', 1.2);
      circ(b[0], b[1], 3.2, '#2a3142', '#8b95a6', 1.2);
      const foot = P(-6.96, 7.7, 3), grip = P(-6.82, 7.82, 16);
      line(foot, grip, '#5c6574', 2.2);
      line([grip[0] - 6, grip[1]], [grip[0] + 6, grip[1] - 2], '#4a5568', 2.2);
    })();
    (function () {
      const foot = P(-7.55, 8.15, 1), top = P(-7.15, 8.22, 26);
      line(foot, top, '#c4a574', 2.4);
      line([foot[0] + 8, foot[1] + 2], [top[0] + 8, top[1] + 2], '#a68458', 2.4);
      for (let i = 1; i <= 4; i++) {
        const t = i / 5;
        line(
          [foot[0] + (top[0] - foot[0]) * t, foot[1] + (top[1] - foot[1]) * t],
          [foot[0] + 8 + (top[0] - foot[0]) * t, foot[1] + 2 + (top[1] - foot[1]) * t],
          '#e8cca0', 1.6
        );
      }
    })();
    (function () {
      const p = P(-7.15, 7.15, 8);
      C.save(); C.translate(p[0], p[1]);
      R.rr(-11, -6, 16, 11, 1, '#1c2030', 'rgba(22,10,40,.75)', 1);
      rect(-9, -4.5, 12, 8, '#243056');
      rect(-8, -3.5, 10, 1.4, '#7ee0ff');
      line([-2, 5], [2, 9], '#5c6574', 1.6);
      C.restore();
    })();
    labels.forEach((l) => text(l[0], l[1][0], l[1][1], l[2], '#1a1428', { stroke: '#fff', strokeW: 2 }));
    (function () {
      const p = P(-7.55, 4.6, 42);
      line([p[0], p[1] + 10], [p[0], p[1]], '#5c6574', 1.5);
      circ(p[0], p[1] + 2, 6.5, '#fff1c4', 'rgba(40,30,10,.65)', 1);
      circ(p[0], p[1] + 2, 2.8, '#ffe08a');
      W.storeLamp = { x: -7.55, y: 4.6, px: p[0], py: p[1] + 2 };
    })();

    function hullOf(corners, top) {
      const pts = [];
      corners.forEach((q) => { pts.push(P(q[0], q[1], 0)); pts.push(P(q[0], q[1], top)); });
      return convexHull(pts);
    }
    W.backPolys = [hullOf([[xOut, y0], [xShop, y0], [xShop, y1], [xOut, y1]], 44)];
    const join = [-6.0, 0.25];
    const door = [0.42, 5.35];
    const toShop = [[-5.85, 2.4], [-5.8, 5.35], [-4.4, 5.3], [-2.2, 5.35], door];
    function hallPoints() {
      return [door, [-2.2, 5.35], [-4.4, 5.3], [-5.8, 5.35], [-5.85, 2.4], [-5.85, 0.3], join];
    }
    function bedApproach(x, y) {
      if (y < -1) return [join, [-6.5, -0.15], [-7.15, -1.5], [x, y]];
      return [join, [-6.5, 0.45], [-7.15, 0.4], [x, y]];
    }
    W.routeToRest = function (x, y) { return hallPoints().concat(bedApproach(x, y)); };
    W.routeToDoor = function (x, y) {
      if (x < -6.2 && y < 1.35) return bedApproach(x, y).slice().reverse().concat(toShop);
      if (x < -6.2) return [[-5.9, Math.max(1.6, Math.min(8.0, y))], join].concat(toShop);
      return [join].concat(toShop);
    };
  }

  function restRoom() {
    /* Slide the approved room onto the right end of the wing. Interior stays put. */
    const DX = 1.05, DY = -3.55;
    const P = (x, y, z) => R.P(x + DX, y + DY, z);
    const box = (o) => R.box(Object.assign({}, o, { x: o.x + DX, y: o.y + DY }));
    const faceY = (yc, xa, xb, za, zb, fill, stroke, lw) => R.faceY(yc + DY, xa + DX, xb + DX, za, zb, fill, stroke, lw);
    const faceX = (xc, ya, yb, za, zb, fill, stroke, lw) => R.faceX(xc + DX, ya + DY, yb + DY, za, zb, fill, stroke, lw);
    const quad = (xa, ya, xb, yb, z, fill, stroke, lw) => R.quad(xa + DX, ya + DY, xb + DX, yb + DY, z, fill, stroke, lw);
    const planeY = (xa, yc, z, fn) => R.planeY(xa + DX, yc + DY, z, fn);
    const planeX = (yHigh, xc, z, fn) => R.planeX(yHigh + DY, xc + DX, z, fn);
    const planeF = (x, y, z, fn) => R.planeF(x + DX, y + DY, z, fn);
    const rx0 = -9.65, rx1 = -7.35, ry0 = 0.05, ry1 = 4.8;
    const C = R.ctx;
    quad(rx0, ry0, rx1, ry1, 0, '#e7c39a', 'rgba(40,20,10,.35)');
    quad(-9.35, 0.15, -7.55, 1.35, 0.35, '#f3c3d8');
    quad(-9.35, 3.4, -7.55, 4.6, 0.35, '#c5e6f6');
    planeF(-8.55, 2.29, 0.55, () => {
      C.beginPath(); C.ellipse(0, 0, 0.9, 0.78, 0, 0, 7);
      C.fillStyle = 'rgba(90,40,70,.16)'; C.fill();
      C.beginPath(); C.ellipse(0, 0, 0.86, 0.74, 0, 0, 7);
      const rg = C.createRadialGradient(-0.15, -0.12, 0.05, 0, 0, 0.86);
      rg.addColorStop(0, '#ffe4f2'); rg.addColorStop(0.55, '#f3b7d4'); rg.addColorStop(1, '#e08aaf');
      C.fillStyle = rg; C.fill();
      C.lineWidth = 0.045; C.strokeStyle = 'rgba(74,32,58,.72)'; C.stroke();
      C.beginPath(); C.ellipse(0, 0, 0.58, 0.48, 0, 0, 7);
      C.lineWidth = 0.028; C.strokeStyle = 'rgba(255,255,255,.7)'; C.stroke();
      C.beginPath(); C.ellipse(0, 0, 0.14, 0.11, 0, 0, 7);
      C.fillStyle = '#fff7fb'; C.fill();
      C.lineWidth = 0.02; C.strokeStyle = 'rgba(196,91,136,.8)'; C.stroke();
    });
    (function () {
      const top = [P(rx0, ry0, 52), P(rx1, ry0, 52), P(rx1, ry0, 0), P(rx0, ry0, 0)];
      const g = C.createLinearGradient(top[0][0], top[0][1], top[3][0], top[3][1]);
      g.addColorStop(0, '#9a86cc'); g.addColorStop(0.7, '#6d5cae'); g.addColorStop(1, '#564888');
      poly(top, g, R.OUT, 1);
      const left = [P(rx0, ry1, 46), P(rx0, ry0, 46), P(rx0, ry0, 0), P(rx0, ry1, 0)];
      const h = C.createLinearGradient(left[1][0], left[1][1], left[0][0], left[0][1]);
      h.addColorStop(0, '#7d6cb8'); h.addColorStop(1, '#4e3f86');
      poly(left, h, R.OUT, 1);
    })();
    faceY(ry1, rx0, rx1, 0, 16, '#7d6cbe', R.OUT);
    faceY(ry0, rx0, rx1, 0, 5, '#3e326c', null);
    faceX(rx0, ry0, ry1, 0, 5, '#342a5e', null);
    faceY(ry0, rx0, rx1, 49, 52, '#4a3d80', null);
    faceX(rx0, ry0, ry1, 43, 46, '#433674', null);
    faceY(ry0 + 0.02, -9.15, -7.7, 18, 44, '#141433', '#f4ecff', 1.5);
    const win = P(-8.4, ry0 + 0.02, 31);
    W.restWindowPx = win;
    C.save();
    C.translate(win[0], win[1]);
    circ(-8, -4, 5, '#f4f0ff');
    circ(-6, -3, 4.2, '#141433');
    [[6, -8], [-2, 4], [10, 1], [2, 3]].forEach((s) => circ(s[0], s[1], 0.9, '#fff'));
    C.restore();
    W.restWindow = { x: -9.15, y: ry0 + 0.02, z0: 18, z1: 44 };
    planeY(-9.58, ry0 + 0.02, 50, () => {
      const rod = C.createLinearGradient(0, 0, 78, 0);
      rod.addColorStop(0, '#8a6240'); rod.addColorStop(0.5, '#e6c392'); rod.addColorStop(1, '#8a6240');
      rect(-2, 0, 80, 2.4, rod, 'rgba(22,10,40,.55)', 0.8);
      circ(-2, 1.2, 2.1, '#e6c392', 'rgba(22,10,40,.6)', 0.8);
      circ(78, 1.2, 2.1, '#e6c392', 'rgba(22,10,40,.6)', 0.8);
      function drape(x, w) {
        const g = C.createLinearGradient(x, 0, x + w, 0);
        g.addColorStop(0, '#f8e7fb'); g.addColorStop(0.45, '#e7c0ea'); g.addColorStop(1, '#f6e2f8');
        R.rr(x, 2, w, 32, 2, g, 'rgba(40,16,60,.6)', 1);
        C.strokeStyle = 'rgba(130,70,150,.4)'; C.lineWidth = 1;
        C.beginPath(); C.moveTo(x + w * 0.38, 4); C.quadraticCurveTo(x + w * 0.55, 16, x + w * 0.34, 32); C.stroke();
        circ(x + w * 0.5, 20, 2.1, '#ffb7d4', 'rgba(40,16,60,.65)', 1);
      }
      drape(0, 14);
      drape(64, 14);
    });
    /* Same back-wall clock, lowered so the whole face sits on the wall. Hands are drawn live. */
    const clk = P(-7.5, ry0 + 0.04, 44);
    W.restWallClock = [clk[0], clk[1]];
    C.save();
    C.translate(clk[0], clk[1]);
    circ(0.5, 0.9, 7.4, 'rgba(40,18,40,.2)');
    circ(0, 0, 7.1, '#c4895a', 'rgba(40,22,10,.8)', 1.1);
    circ(0, 0, 5.8, '#f6c9da', 'rgba(120,50,80,.35)', 0.7);
    circ(0, 0, 4.7, '#fffaf4');
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.2832;
      line([Math.sin(a) * 3.0, -Math.cos(a) * 3.0], [Math.sin(a) * 4.1, -Math.cos(a) * 4.1], '#6a4a32', i % 3 ? 0.7 : 1.15, 'butt');
    }
    C.restore();
    W.outsideDyns.push(() => {
      const p = W.restWallClock;
      if (!p) return;
      const d = new Date(Date.now() + 7 * 3600000);
      const mi = d.getUTCMinutes() + d.getUTCSeconds() / 60;
      const hr = (d.getUTCHours() % 12) + mi / 60;
      const ha = hr / 12 * 6.2832, ma = mi / 60 * 6.2832;
      const C2 = R.ctx;
      C2.save();
      C2.translate(p[0], p[1]);
      line([0, 0], [Math.sin(ha) * 2.6, -Math.cos(ha) * 2.6], '#4a3424', 1.25);
      line([0, 0], [Math.sin(ma) * 3.8, -Math.cos(ma) * 3.8], '#4a3424', 0.9);
      circ(0, 0, 0.75, '#e07a9a', 'rgba(40,22,10,.55)', 0.6);
      C2.restore();
    });
    W.restBulbs = [];
    [-9.42, -9.16, -8.5, -8.18, -7.82, -7.5].forEach((x, i) => {
      W.restBulbs.push(P(x, ry0 + 0.03, 49.5 - (i % 2) * 1.2));
    });
    C.beginPath();
    W.restBulbs.forEach((p, i) => (i ? C.lineTo(p[0], p[1]) : C.moveTo(p[0], p[1])));
    C.strokeStyle = '#5c4630'; C.lineWidth = 1; C.stroke();
    W.restBulbs.forEach((p, i) => circ(p[0], p[1], 2.2, i % 2 ? '#ffd0ea' : '#fff1c4', 'rgba(22,10,40,.7)', 1));
    planeX(ry1, rx0, 0, () => {
      const x = (ry1 - 2.55) * 32, w = 36, top = -40;
      rect(x - 2, top - 2, w + 4, 24, '#241838', R.OUT, 1);
      const g = C.createLinearGradient(x, top, x, top + 20);
      g.addColorStop(0, '#ff4da6'); g.addColorStop(1, '#6a3d9a');
      rect(x, top, w, 20, g);
      C.beginPath();
      C.moveTo(x + 8, top + 2.5); C.lineTo(x + 10.6, top + 6.2); C.lineTo(x + 8, top + 9.6); C.lineTo(x + 5.4, top + 6.2);
      C.closePath(); C.fillStyle = '#fff'; C.fill();
      text('Kuro PC', x + w / 2 + 4, top + 16.2, 7.5, '#fff', { stroke: 'rgba(40,8,30,.9)', strokeW: 2.4 });
      rect(x, -16, w, 3, '#6a4a32', R.OUT, 0.8);
      const spines = ['#ff4da6', '#3de8ff', '#ffd36b', '#fff', '#9d8bff'];
      spines.forEach((col, i) => rect(x + 2 + i * 6.4, -15, 5.2, 9, col, 'rgba(22,10,40,.45)', 0.6));
    });
    function futon(x, y, blanket, pillow) {
      box({ x, y, w: 1.9, d: 1.12, h: 5, c: '#f6ead8', top: blanket, left: shade(blanket, 0.82), right: shade(blanket, 0.7) });
      box({ x: x + 0.08, y: y + 0.14, w: 0.48, d: 0.82, h: 5, z: 5, c: pillow, top: shade(pillow, 1.08) });
      box({ x: x + 1.15, y: y + 0.18, w: 0.62, d: 0.74, h: 3, z: 5, c: shade(blanket, 0.78) });
    }
    futon(-9.45, 0.08, '#ffb7d4', '#fff');
    futon(-9.45, 3.38, '#b9e6ff', '#fff');
    function slippers(x, y, color) {
      const p = P(x, y, 1.2);
      C.save(); C.translate(p[0], p[1]);
      ell(0, 1.4, 7.2, 2.5, 'rgba(20,8,30,.2)');
      ell(-3.1, -0.4, 3.6, 2.15, color, 'rgba(22,10,40,.75)', 1);
      ell(3.1, -0.4, 3.6, 2.15, shade(color, 0.88), 'rgba(22,10,40,.75)', 1);
      ell(-3.1, -1.3, 2.1, 1.15, shade(color, 1.15), 'rgba(22,10,40,.35)', 0.6);
      ell(3.1, -1.3, 2.1, 1.15, shade(color, 1.12), 'rgba(22,10,40,.35)', 0.6);
      C.restore();
    }
    slippers(-8.05, 1.34, '#ffd0e6');
    slippers(-8.05, 3.16, '#d5ecff');
    box({ x: -7.9, y: 2.2, w: 0.44, d: 0.48, h: 7, c: '#a56b3c', top: '#e4b67e', left: '#8d5a32', right: '#6b4326' });
    (function () {
      const p = P(-7.68, 2.44, 7);
      C.save(); C.translate(p[0], p[1]);
      line([0, 0], [0, -9], '#6a4a32', 1.8);
      C.beginPath();
      C.moveTo(-8, -14); C.lineTo(8, -14); C.lineTo(5.5, -6); C.lineTo(-5.5, -6); C.closePath();
      C.fillStyle = '#ffe3a8'; C.fill(); C.strokeStyle = 'rgba(22,10,40,.7)'; C.lineWidth = 1; C.stroke();
      C.fillStyle = '#fff6d2'; C.fillRect(-6.5, -14.6, 13, 1.6);
      circ(0, -10, 1.3, '#fff');
      C.restore();
      W.restLamp = [p[0], p[1] - 12];
    })();
    W.restLampAt = [-7.68 + DX, 2.44 + DY];
    (function () {
      const p = P(-8.42, 2.72, 0);
      box({ x: -8.54, y: 2.6, w: 0.24, d: 0.24, h: 4, c: '#e07a9a', top: '#f6b4cb', left: '#c45b88', right: '#a84870' });
      C.save(); C.translate(p[0], p[1] - 4);
      line([0, 2], [0, -7], '#5a3a2a', 1.6);
      ell(-4, -8, 4.4, 3.3, '#2f9a5a', 'rgba(12,48,28,.75)', 1);
      ell(4.2, -9, 4.2, 3.2, '#46c279', 'rgba(12,48,28,.75)', 1);
      ell(0, -12, 4.5, 3.4, '#1f7a46', 'rgba(12,48,28,.8)', 1);
      C.restore();
    })();
    (function () {
      const p = P(-9.35, 2.25, 5);
      C.save(); C.translate(p[0], p[1]);
      ell(0, 2, 7, 2.6, 'rgba(0,0,0,.22)');
      ell(0, -4, 6, 5, '#ff8fb8', '#5a3050', 1);
      ell(-4.5, -8, 2.6, 2.8, '#ff8fb8', '#5a3050', 1);
      ell(4.5, -8, 2.6, 2.8, '#ff8fb8', '#5a3050', 1);
      ell(-1.8, -4.5, 0.9, 1, '#2a1830');
      ell(1.8, -4.5, 0.9, 1, '#2a1830');
      C.restore();
    })();
    const pts = [];
    [[rx0, ry0], [rx1, ry0], [rx1, ry1], [rx0, ry1]].forEach((q) => { pts.push(P(q[0], q[1], 0)); pts.push(P(q[0], q[1], 120)); });
    W.restPoly = convexHull(pts);
    /* Closet against the left wall, in the gap between the beds, clear of the poster. */
    box({ x: -9.55, y: 2.9, w: 0.28, d: 0.42, h: 20, c: '#a56b3c', top: '#e4b67e', left: '#8d5a32', right: '#6b4326' });
    (function () {
      const a = P(-9.55, 3.32, 4), b = P(-9.27, 3.32, 4);
      line(a, [a[0], a[1] - 14], 'rgba(40,22,10,.45)', 0.8);
      line(b, [b[0], b[1] - 14], 'rgba(40,22,10,.45)', 0.8);
      line([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 14], 'rgba(40,22,10,.7)', 1);
      circ(a[0] + 2.5, a[1] - 7, 0.7, '#ffe6b0');
      circ(b[0] - 2.5, b[1] - 7, 0.7, '#ffe6b0');
    })();
    planeX(ry1, rx0, 0, () => {
      const x = (ry1 - 3.7) * 32, w = 34, board = -32;
      rect(x, board, w, 2.4, '#6a4a32', R.OUT, 0.8);
      const ink = 'rgba(22,10,40,.8)';
      ell(x + 5, board - 4.2, 3, 2.3, '#ff8fb8', ink, 0.8);
      C.beginPath(); C.moveTo(x + 3.2, board - 5.4); C.lineTo(x + 2.6, board - 8); C.lineTo(x + 5.2, board - 5.6); C.moveTo(x + 6.6, board - 5.6); C.lineTo(x + 7.6, board - 8); C.lineTo(x + 6.2, board - 5.2);
      C.fillStyle = '#ff8fb8'; C.fill(); C.strokeStyle = ink; C.lineWidth = 0.7; C.stroke();
      circ(x + 12, board - 3.4, 2.5, '#fff', ink, 0.8);
      circ(x + 12, board - 7, 1.8, '#fff', ink, 0.8);
      circ(x + 12.7, board - 3.3, 0.45, '#e07a3a');
      rect(x + 17, board - 8, 4.6, 6.2, '#2c2848', ink, 0.8);
      rect(x + 17.6, board - 7.2, 3.4, 2.6, '#7ec8ff');
      rect(x + 23.4, board - 7.2, 6.4, 5.2, '#f6e6c0', ink, 0.8);
      circ(x + 25.2, board - 4.8, 1.15, '#241838');
      circ(x + 27.6, board - 4.8, 1.15, '#e7eef8');
    });
    function phone(x, y) {
      const p = P(x, y, 1.4);
      C.save(); C.translate(p[0], p[1]);
      R.rr(-3.2, -6.2, 6.4, 10, 1.2, '#1c1830', 'rgba(22,10,40,.8)', 0.8);
      rect(-2.2, -5, 4.4, 6.2, '#2a3558');
      circ(2.2, -5.4, 0.9, '#1d6b3a');
      line([-1.5, 4.2], [-5.5, 8], '#6a4a32', 0.8);
      C.restore();
      return [p[0] + 2.2, p[1] - 5.4];
    }
    W.restLeds = [phone(-9.55, 1.5), phone(-8.35, 3.1)];
    W.restCatAt = P(-7.78, 0.16, 18);
    W.outsideDyns.push((t, env) => {
      if (!env.rain && !env.asleep) return;
      const w = W.restWindow;
      if (!w) return;
      const C2 = R.ctx;
      const hard = !!env.rain;
      const n = hard ? 16 : 7;
      C2.save();
      C2.strokeStyle = hard ? 'rgba(226,238,255,.82)' : 'rgba(210,225,255,.42)';
      C2.lineWidth = hard ? 1.15 : 0.85;
      C2.beginPath();
      for (let i = 0; i < n; i++) {
        const a = P(w.x + 0.08 + ((i * 0.19) % 1.28), w.y, w.z0 + 2 + ((t * (hard ? 42 : 24) + i * 8) % (w.z1 - w.z0 - 4)));
        C2.moveTo(a[0], a[1]);
        C2.lineTo(a[0] - (hard ? 2.6 : 1.5), a[1] + (hard ? 9 : 6));
      }
      C2.stroke();
      C2.restore();
    });
    W.drawRestScene = function (ctx, env) {
      const t = env.t || 0;
      const p = W.restCatAt;
      if (!p) return;
      const br = Math.sin(t * 1.6) * 0.6;
      ctx.save();
      ctx.translate(p[0], p[1] + br * 0.15);
      ctx.fillStyle = 'rgba(14,6,34,.28)';
      ctx.beginPath(); ctx.ellipse(0, 2, 8, 2.4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#17141f'; ctx.strokeStyle = '#0b0912'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(0, -3, 8, 4.2 + br * 0.35, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(6, -4, 3.6, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, -6.5); ctx.lineTo(4.4, -9.5); ctx.lineTo(6.6, -6.8); ctx.moveTo(7.2, -6.6); ctx.lineTo(9, -9.2); ctx.lineTo(9, -5.6); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(5.6, -4.2); ctx.lineTo(7.2, -4.2); ctx.stroke();
      ctx.strokeStyle = '#17141f'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-7, -2); ctx.quadraticCurveTo(-11, 1, -3, 1.2); ctx.stroke();
      ctx.restore();
    };
    W.drawRestBits = function (ctx, env) {
      const t = env.t || 0;
      (W.restLeds || []).forEach((p) => {
        const on = !env.asleep || Math.sin(t * 3.2) > 0;
        circ(p[0], p[1], 0.9, on ? '#5dff9a' : '#145c32');
      });
      if (env.asleep && W.restLamp) {
        ctx.save();
        ctx.fillStyle = 'rgba(255,236,200,.55)';
        for (let i = 0; i < 5; i++) {
          const a = t * 0.35 + i * 1.3;
          const x = W.restLamp[0] + Math.sin(a) * (10 + i * 3);
          const y = W.restLamp[1] + 8 + ((t * 6 + i * 9) % 16) - 8;
          ctx.globalAlpha = 0.15 + 0.2 * (0.5 + 0.5 * Math.sin(t * 1.4 + i));
          ctx.beginPath(); ctx.arc(x, y, 0.8, 0, 7); ctx.fill();
        }
        ctx.restore();
      }
    };
    /* One night mask for the back rooms, with the rest room cut out so it cannot
       paint a second shadow over the futons or the lamp. */
    const mask = document.createElement('canvas');
    mask.width = G.W;
    mask.height = G.H;
    const m = mask.getContext('2d');
    m.fillStyle = '#12183f';
    (W.backPolys || []).forEach((poly) => {
      if (!poly || poly.length < 3) return;
      m.beginPath();
      poly.forEach((p, i) => (i ? m.lineTo(p[0], p[1]) : m.moveTo(p[0], p[1])));
      m.closePath();
      m.fill();
    });
    if (W.restPoly && W.restPoly.length) {
      m.globalCompositeOperation = 'destination-out';
      m.beginPath();
      W.restPoly.forEach((p, i) => (i ? m.lineTo(p[0], p[1]) : m.moveTo(p[0], p[1])));
      m.closePath();
      m.fill();
    }
    W.backNightMask = mask;
  }
  function convexHull(pts) {
    const p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (let i = 0; i < p.length; i++) {
      while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop();
      lo.push(p[i]);
    }
    for (let i = p.length - 1; i >= 0; i--) {
      while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p[i]) <= 0) hi.pop();
      hi.push(p[i]);
    }
    hi.pop(); lo.pop();
    return lo.concat(hi);
  }

  function flick(t, seed) {
    const hs = (n) => { const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5; return s - Math.floor(s); };
    const burst = hs(Math.floor(t / 5)) > 0.78;
    if (burst) return hs(Math.floor(t * 16)) < 0.45 ? 0.3 + hs(Math.floor(t * 16) + 9) * 0.3 : 1;
    return hs(Math.floor(t * 9)) < 0.012 ? 0.4 : 1;
  }
  W.flick = flick;

  /* passer-by with umbrella */
  const walker = { on: false, x: 0, dir: 1, next: 6, col: '#ff7ab8', coat: '#2f3a63' };
  function passerby(t, env, dt) {
    if (!walker.on) {
      walker.next -= dt;
      if (walker.next <= 0) {
        walker.on = true; walker.dir = Math.random() < 0.5 ? 1 : -1; walker.x = walker.dir > 0 ? 3 : 22;
        walker.col = ['#ff7ab8', '#58d0ff', '#ffd36b', '#9d8bff', '#7dffb0', '#ff6a6a'][Math.floor(Math.random() * 6)];
        walker.coat = ['#2f3a63', '#5a2f4a', '#2f5a52', '#4a4a6a'][Math.floor(Math.random() * 4)];
        walker.y = -1.0 - Math.random() * 0.8;
      }
      return;
    }
    walker.x += walker.dir * dt * 1.25;
    if ((walker.dir > 0 && walker.x > 22) || (walker.dir < 0 && walker.x < 3)) { walker.on = false; walker.next = 14 + Math.random() * 22; return; }
    const C = R.ctx, p = P(walker.x, walker.y, 0), step = Math.sin(t * 7), bob = Math.abs(step) * 1.2;
    C.save(); C.translate(p[0], p[1]);
    ell(0, 1, 11, 4, 'rgba(0,0,0,.3)');
    // reflection in puddle
    C.save(); C.globalAlpha = 0.18; C.scale(1, -0.5); C.translate(0, 0); ell(0, -20, 6, 14, walker.coat); C.restore();
    // legs
    line([-3, -14], [-3 + step * 4, -1], '#1d1b30', 3.4); line([3, -14], [3 - step * 4, -1], '#1d1b30', 3.4);
    // body
    C.beginPath(); C.moveTo(-6, -14 - bob); C.lineTo(6, -14 - bob); C.lineTo(5, -32 - bob); C.lineTo(-5, -32 - bob); C.closePath(); C.fillStyle = walker.coat; C.fill(); C.strokeStyle = R.OUT; C.lineWidth = 1; C.stroke();
    ell(0, -37 - bob, 5.6, 5.6, '#ffe0cf', R.OUT, 1);
    ell(0, -39 - bob, 6, 4.4, '#1a1428');
    // umbrella
    const ux = walker.dir * 3, uy = -52 - bob;
    line([ux, -30 - bob], [ux, uy], '#222', 1.6);
    C.beginPath(); C.moveTo(ux - 22, uy + 2); C.quadraticCurveTo(ux, uy - 26, ux + 22, uy + 2); C.quadraticCurveTo(ux + 11, uy - 3, ux, uy + 3); C.quadraticCurveTo(ux - 11, uy - 3, ux - 22, uy + 2); C.fillStyle = walker.col; C.fill(); C.strokeStyle = R.OUT; C.lineWidth = 1; C.stroke();
    line([ux, uy + 3], [ux, uy - 12], 'rgba(255,255,255,.4)', 1);
    C.restore();
  }

  /* ---------- glass / storefront overlay ---------- */
  const drops = [];
  function glassInit() {
    W.openings.forEach((o, oi) => {
      const n = o.kind === 'door' ? 14 : 26;
      for (let i = 0; i < n; i++) drops.push({ o, x: o.xa * 32 + 4 + Math.random() * ((o.xb - o.xa) * 32 - 8), y: -o.zb + 8 + Math.random() * (o.zb - o.za - 12), r: 1 + Math.random() * 1.8, v: 0.3 + Math.random() * 1.6, trail: Math.random() * 8, pause: Math.random() * 6 });
    });
  }
  function glassLayer(t, env, dt) {
    const C = R.ctx;
    // reflection sheen + tint
    W.openings.forEach((o) => {
      planeY(o.xa, 0, o.za, () => {
        const w = (o.xb - o.xa) * 32, h = o.zb - o.za;
        let g = C.createLinearGradient(0, -h, w, 0);
        g.addColorStop(0, 'rgba(180,200,255,.2)'); g.addColorStop(0.35, 'rgba(180,200,255,.03)'); g.addColorStop(0.5, 'rgba(255,255,255,.12)'); g.addColorStop(0.62, 'rgba(180,200,255,.02)'); g.addColorStop(1, 'rgba(180,200,255,.12)');
        rect(0, -h, w, h, g);
        g = C.createLinearGradient(0, -h * 0.25, 0, 0); g.addColorStop(0, 'rgba(200,215,255,0)'); g.addColorStop(1, 'rgba(200,215,255,' + (env.rain ? 0.2 : 0.08) + ')');
        rect(0, -h * 0.25, w, h * 0.25, g);
      });
    });
    // raindrops on the glass
    if (env.rain) {
      planeY(0, 0, 0, () => {
        C.lineCap = 'round';
        drops.forEach((d) => {
          if (d.pause > 0) { d.pause -= dt; } else { d.y += d.v * dt * 30; d.trail = Math.min(18, d.trail + dt * 12); if (d.y > -d.o.za - 4) { d.y = -d.o.zb + 6; d.x = d.o.xa * 32 + 4 + Math.random() * ((d.o.xb - d.o.xa) * 32 - 8); d.trail = 2; d.pause = Math.random() * 8; } if (Math.random() < dt * 0.6) d.pause = 1 + Math.random() * 4; }
          C.strokeStyle = 'rgba(210,230,255,.35)'; C.lineWidth = d.r * 0.7;
          C.beginPath(); C.moveTo(d.x, d.y - d.trail); C.lineTo(d.x, d.y); C.stroke();
          C.fillStyle = 'rgba(235,245,255,.75)'; C.beginPath(); C.ellipse(d.x, d.y, d.r, d.r * 1.3, 0, 0, 7); C.fill();
          C.fillStyle = 'rgba(255,255,255,.9)'; C.fillRect(d.x - d.r * 0.4, d.y - d.r * 0.7, d.r * 0.6, d.r * 0.6);
        });
      });
    }
    // mirrored neon sign hanging in window A
    const f = flick(t, 7);
    planeY(WIN_A.xa + 0.1, 0, 112, () => {
      const w = (WIN_A.xb - WIN_A.xa - 0.2) * 32;
      C.save(); C.translate(w / 2, 0); C.scale(-1, 1);
      line([-w * 0.3, -34], [-w * 0.3, -44], '#c9cfdc', 1); line([w * 0.3, -34], [w * 0.3, -44], '#c9cfdc', 1);
      rect(-w / 2 + 6, -34, w - 12, 30, 'rgba(10,6,24,.55)', 'rgba(255,77,166,' + (0.4 * f) + ')', 1);
      C.globalAlpha = 0.45 + 0.55 * f;
      text('KURO PC', 0, -16, 19, '#ffd0ea', { stroke: '#ff4da6', strokeW: 2.4 });
      text('MỞ CỬA · OPEN', 0, -6.5, 7.5, '#9dffd0');
      C.globalAlpha = 1; C.restore();
    });
  }

  /* ---------- ceiling beams / pendants ---------- */
  const pendants = [];
  function ceiling() {
    const z = WH - 16;
    W.CEILING_BEAMS.forEach((b) => {
      b.h = 10; b.z = z;
      box({ x: b.x, y: b.y, w: b.w, d: b.d, h: b.h, z, c: '#4a3a30', top: '#6a5240' });
    });
    // cross hangers
    pendants.push({ x: 2.6, y: 4.6, col: '#ffb86a', len: 26 }, { x: 7.14, y: 4.0, col: '#ff8fd0', len: 34 }, { x: 13.94, y: 3.6, col: '#7ee8ff', len: 30 }, { x: 4.6, y: 1.54, col: '#ffd98a', len: 30 }, { x: 10.0, y: 9.0, col: '#ff7ab8', len: 36 });
    // hanging plants stay on the beams that moved
    W.hangPlants = [{ x: 7.9, y: 3.8, len: 24 }, { x: 13.94, y: 1.0, len: 26 }, { x: 2.6, y: 1.2, len: 24 }];
  }
  function drawCeilingDyn(t, env) {
    const C = R.ctx, zt = WH - 16;
    (W.seasonCeilingDyns || []).forEach((f) => { f(t, env); });
    pendants.forEach((p, i) => {
      const top = P(p.x, p.y, zt), sway = Math.sin(t * 0.8 + i * 1.7) * 2;
      line(top, [top[0] + sway * 0.5, top[1] + p.len], '#2a2438', 1.4);
      const lx = top[0] + sway * 0.5, ly = top[1] + p.len;
      C.beginPath(); C.moveTo(lx - 5, ly); C.lineTo(lx - 12, ly + 12); C.lineTo(lx + 12, ly + 12); C.lineTo(lx + 5, ly); C.closePath();
      C.fillStyle = p.col; C.fill(); C.strokeStyle = R.OUT; C.lineWidth = 1; C.stroke();
      ell(lx, ly + 12, 12, 3.2, shade(p.col, 1.3), R.OUT, 1);
      p.lx = lx; p.ly = ly + 12;
    });
    (W.hangPlants || []).forEach((h, i) => {
      const top = P(h.x, h.y, zt), sw = Math.sin(t * 0.7 + i * 2) * 1.5;
      line(top, [top[0] + sw, top[1] + h.len], '#7a5a40', 1.2);
      const px = top[0] + sw, py = top[1] + h.len;
      C.beginPath(); C.moveTo(px - 9, py); C.lineTo(px + 9, py); C.lineTo(px + 6, py + 11); C.lineTo(px - 6, py + 11); C.closePath(); C.fillStyle = '#d98a5f'; C.fill(); C.strokeStyle = R.OUT; C.stroke();
      for (let k = 0; k < 7; k++) {
        const a = -1.2 + k * 0.4; const L = 14 + (k % 3) * 8;
        C.beginPath(); C.moveTo(px, py + 1); C.quadraticCurveTo(px + Math.sin(a) * 14 + sw * 2, py + L * 0.4, px + Math.sin(a) * 10 + Math.sin(t + k) * 1.5, py + L + 8);
        C.strokeStyle = k % 2 ? '#3cb06a' : '#2a9055'; C.lineWidth = 2.2; C.stroke();
        ell(px + Math.sin(a) * 10 + Math.sin(t + k) * 1.5, py + L + 8, 2.6, 4, '#4cc97a');
      }
      ell(px - 4, py - 3, 7, 5, '#3cb06a'); ell(px + 5, py - 4, 7, 5.5, '#4cc97a'); ell(px, py - 7, 7, 5, '#2f9a5a');
    });
  }
  function ceilingEmit(t, env) {
    pendants.forEach((p, i) => {
      if (p.lx == null) return;
      const f = 0.9 + 0.1 * Math.sin(t * 1.3 + i);
      R.glow(p.lx, p.ly + 4, 46, p.col, (0.1 + 0.55 * env.k) * f);
      const gx = (p.x), gy = (p.y);
      R.floorGlow(gx + 0.5, gy + 1.8, 0, 2.6, p.col, (0.08 + 0.4 * env.k) * f);
    });
  }

  /* ---------- build + render ---------- */
  let shellCv, outsideCv, ceilCv;
  W.build = function (bake) {
    if (bake) B = bake;
    // items are registered by items-*.js before build() is called
    topoSort();
    computeBlocked();

    shellCv = R.makeCanvas(G.W * B, G.H * B);
    let c = shellCv.getContext('2d'); c.setTransform(B, 0, 0, B, 0, 0); R.set(c);
    R.reseed(5);
    for (let cy = 0; cy < G.ROWS; cy++) for (let cx = 0; cx < G.COLS; cx++) if (W.cellType(cx, cy) === 'F' || W.cellType(cx, cy) === 'R') floorTile(cx, cy, 0);
    floorDecor();
    floorAO();
    platform();
    wallLeft(); wallRight(); wallCaps(); wallDecor();
    // wall item bakes (neon sign boards handled as items)
    bakeItems();

    outsideCv = R.makeCanvas(G.W * B, G.H * B);
    c = outsideCv.getContext('2d'); c.setTransform(B, 0, 0, B, 0, 0); R.set(c);
    outside();

    ceilCv = R.makeCanvas(G.W * B, G.H * B);
    c = ceilCv.getContext('2d'); c.setTransform(B, 0, 0, B, 0, 0); R.set(c);
    ceiling();
    glassInit();
  };

  const clipPts = [P(0, G.ROWS, WH), P(0, 0, WH), P(G.COLS, 0, WH), P(G.COLS, 0, -G.SLAB), P(G.COLS, G.ROWS, -G.SLAB), P(0, G.ROWS, -G.SLAB)];
  W.clipInterior = function (ctx) {
    ctx.beginPath();
    clipPts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.clip();
  };

  W.render = function (ctx, env, actors, dt) {
    R.set(ctx);
    const view = env.view;
    ctx.drawImage(outsideCv, 0, 0, G.W, G.H);
    const day = Math.max(0, 1 - env.k) / 0.88;
      if (day > 0.02 && !env.asleep) {
      ctx.globalAlpha = 0.62 * day; ctx.fillStyle = env.rain ? '#8d9bb8' : '#a9c4ea';
      ctx.fillRect(0, 0, G.W, G.H); ctx.globalAlpha = 1;
      [W.restPoly].concat(W.backPolys || []).forEach((poly) => {
        if (!poly || !poly.length) return;
        ctx.save();
        ctx.beginPath();
        poly.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(outsideCv, 0, 0, G.W, G.H);
        ctx.restore();
      });
    }
    W.outsideDyns.forEach((f) => f(env.t, env, dt));
    if (env.asleep && W.backNightMask) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.78;
      ctx.drawImage(W.backNightMask, 0, 0, G.W, G.H);
      ctx.restore();
    }
    ctx.drawImage(shellCv, 0, 0, G.W, G.H);
    W.wallDyns.forEach((f) => f(env.t, env));
    W.shopDyns.forEach((f) => { ctx.save(); f(env.t, env, dt); ctx.restore(); });
    glassLayer(env.t, env, dt);

    const list = actors.map((a) => ({ a, k: W.orderKey(a.x, a.y) })).sort((p, q) => p.k - q.k || (p.a.x + p.a.y) - (q.a.x + q.a.y));
    let ai = 0;
    const o = W.order;
    for (let i = 0; i <= o.length; i++) {
      while (ai < list.length && list[ai].k === i) { list[ai].a.draw(ctx, env); R.set(ctx); ai++; }
      if (i === o.length) break;
      const it = o[i];
      if (view && (it.bx > view.x1 || it.bx + it.bw < view.x0 || it.by > view.y1 || it.by + it.bh < view.y0)) continue;
      if (it.show && !it.show()) continue;
      ctx.drawImage(it.cv, it.bx, it.by, it.bw, it.bh);
      const dy = it.dyns || [];
      for (let k = 0; k < dy.length; k++) { ctx.save(); dy[k](env.t, env); ctx.restore(); }
    }
    ctx.drawImage(ceilCv, 0, 0, G.W, G.H);
    ctx.save(); drawCeilingDyn(env.t, env); ctx.restore();
    if (W.drawRestScene) W.drawRestScene(ctx, env);

    // day/night tint
    if (W.restPoly && W.restPoly.length) {
      const clipRest = () => {
        ctx.save();
        ctx.beginPath();
        W.restPoly.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.clip();
      };
      if (env.asleep) {
        clipRest();
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.78;
        ctx.fillStyle = '#12183f';
        ctx.fillRect(0, 0, G.W, G.H);
        ctx.restore();
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const fl = W.flick ? W.flick(env.t, 4) : 1;
        const warm = 0.86 + 0.14 * fl;
        if (W.restWindowPx) R.glow(W.restWindowPx[0], W.restWindowPx[1], 46, '#8eaeef', 0.34);
        if (W.restLamp) R.glow(W.restLamp[0], W.restLamp[1], 42, '#ffd7a8', 0.62 * warm);
        if (W.restLampAt) R.floorGlow(W.restLampAt[0], W.restLampAt[1], 0, 1.55, '#ffcc88', 0.5 * warm);
        (W.restBulbs || []).forEach((p, i) => {
          const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(env.t * 2.4 + i * 1.7));
          R.glow(p[0], p[1], 11, i % 2 ? '#ffc4e0' : '#ffe6b0', 0.7 * tw);
        });
        (W.restLeds || []).forEach((p) => {
          if (Math.sin(env.t * 3.2) > 0) R.glow(p[0], p[1], 6, '#7dffb0', 0.55);
        });
        ctx.restore();
      }
      if (env.asleep && W.backPolys) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        (W.hallLamps || []).forEach((l, i) => {
          const tw = 0.82 + 0.18 * Math.sin(env.t * 1.6 + i);
          R.glow(l.px, l.py, 16, '#ffd7a8', 0.55 * tw);
          R.floorGlow(l.x, l.y, 0, 0.85, '#ffcc88', 0.28 * tw);
        });
        if (W.storeLamp) {
          const tw = 0.9 + 0.1 * Math.sin(env.t * 1.4);
          R.glow(W.storeLamp.px, W.storeLamp.py, 28, '#fff1c4', 0.5 * tw);
          R.floorGlow(W.storeLamp.x, W.storeLamp.y, 0, 1.6, '#ffcc88', 0.32 * tw);
        }
        (W.hallWindows || []).forEach((w) => {
          const c = P(w.x + 0.55, w.y, (w.z0 + w.z1) / 2);
          R.glow(c[0], c[1], 22, '#8eaeef', 0.28);
        });
        ctx.restore();
      }
    }
    if (W.drawRestBits) W.drawRestBits(ctx, env);
    const tn = env.tint;
    if (tn && tn[3] > 0.004) {
      ctx.save();
      ctx.beginPath(); clipPts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.clip();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = tn[3];
      ctx.fillStyle = 'rgb(' + tn[0] + ',' + tn[1] + ',' + tn[2] + ')';
      ctx.fillRect(0, 0, G.W, G.H);
      ctx.restore();
    }
    // emissive pass (lights)
    ctx.save();
    ctx.beginPath(); clipPts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    W.outsideEmits.forEach((f) => f(env.t, env));
    W.wallEmits.forEach((f) => f(env.t, env));
    for (let i = 0; i < o.length; i++) {
      const it = o[i];
      if (view && (it.bx > view.x1 || it.bx + it.bw < view.x0 || it.by > view.y1 || it.by + it.bh < view.y0)) continue;
      if (it.show && !it.show()) continue;
      for (let k = 0; k < it.emits.length; k++) { ctx.save(); it.emits[k](env.t, env); ctx.restore(); }
    }
    ceilingEmit(env.t, env);
    actors.forEach((a) => { if (a.emit) a.emit(ctx, env); });
    ctx.restore();
    if (env.seasonTint && env.seasonTint[3] > 0.004) {
      ctx.save();
      ctx.beginPath(); clipPts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.clip();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = env.seasonTint[3];
      const st = env.seasonTint;
      ctx.fillStyle = 'rgb(' + st[0] + ',' + st[1] + ',' + st[2] + ')';
      ctx.fillRect(0, 0, G.W, G.H);
      ctx.restore();
    }
    (W.seasonTopDyns || []).forEach((f) => {
      ctx.save();
      R.set(ctx);
      W.clipInterior(ctx);
      f(env.t, env, dt);
      ctx.restore();
    });
    (W.overlayDyns || []).forEach((f) => {
      ctx.save();
      R.set(ctx);
      W.clipInterior(ctx);
      f(env.t, env, dt);
      ctx.restore();
    });
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };
})();
