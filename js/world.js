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
    if (cx < 5 && cy < 6) return 'office';
    if (cx < 6 && cy >= 8) return 'studio';
    if (cx >= 12 && cy >= 6) return 'repair';
    if (cy >= 6 && cx === 11) return 'repair';
    if (cy >= 1 && cy < 4 && cx >= 14 && cx < 18) return 'cafe';
    if (cy < 6 && cx >= 5 && cx < 12) return 'sales';
    if (cy < 3 && cx >= 12 && cx < 17) return 'sales';
    return 'aisle';
  };
  W.SPOTS = {
    office: { stand: [[2.0, 2.2], [3.5, 2.2]] },
    sales: { stand: [[11.4, 3.85], [13.0, 3.85]] },
    studio: { stand: [[2.7, 9.6], [2.7, 11.6]] },
    repair: { stand: [[15.0, 10.5], [16.4, 10.5]] },
    cafe: {
      stand: [[15.6, 2.05], [16.5, 2.15]],
      sitBy: { kuro: [15.35, 2.0], yuki: [16.75, 2.1] },
      sit: [[15.25, 1.95], [16.85, 2.05], [17.15, 1.75]]
    }
  };
  W.SPAWN = [13.4, 1.15];
  W.ZONE_LABELS = {
    office: { at: [2.8, 3.8] },
    sales: { at: [12.9, 5.7] },
    studio: { at: [3.0, 13.2] },
    repair: { at: [15.4, 11.2] },
    cafe: { at: [16.0, 2.35] }
  };

  /** Screen-space QA: approximate readable sign footprints (tile coords). */
  W.SHOP_SIGNS = [
    { id: 'sign-linh-kien', minx: 6.3, miny: 1.2, maxx: 6.42, maxy: 4.0, h: 104, tall: 10 },
    { id: 'sign-laptop', minx: 5.78, miny: 0.88, maxx: 7.22, maxy: 0.96, h: 86, tall: 8 },
    { id: 'sign-pc-rgb', minx: 7.75, miny: 0.88, maxx: 9.35, maxy: 0.96, h: 86, tall: 8 },
    { id: 'sign-laptop-demo', minx: 7.5, miny: 10.2, maxx: 8.75, maxy: 10.3, h: 12, tall: 8 },
    { id: 'sign-rgb-a', minx: 7.3, miny: 7.65, maxx: 8.0, maxy: 7.75, h: 12, tall: 8 },
    { id: 'sign-rgb-b', minx: 9.1, miny: 7.65, maxx: 9.8, maxy: 7.75, h: 12, tall: 8 },
    { id: 'sign-kuro-neon', minx: 0.08, miny: 9.62, maxx: 0.42, maxy: 10.38, h: 130, tall: 40 },
    { id: 'sign-kuro-pc-counter', minx: 10.45, miny: 3.4, maxx: 12.45, maxy: 3.5, h: 42, tall: 8 },
    { id: 'sign-entrance-neon', minx: 12.88, miny: 0.44, maxx: 13.48, maxy: 0.54, h: 4, tall: 6 }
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
        const base = ev ? '#14182c' : '#121628';
        rect(0, 0, 1, 1, base);
        C.fillStyle = 'rgba(61,232,255,.09)'; C.fillRect(0, 0, 1, 0.04);
        C.fillStyle = 'rgba(255,77,166,.06)'; C.fillRect(0, 0.96, 1, 0.04);
        for (let i = 0; i < 5; i++) {
          const ox = 0.08 + i * 0.19 + R.rnd() * 0.04;
          C.fillStyle = 'rgba(255,255,255,' + (0.04 + R.rnd() * 0.06) + ')';
          C.fillRect(ox, 0.12 + R.rnd() * 0.7, 0.06, 0.02);
        }
        C.fillStyle = 'rgba(0,0,0,.35)'; C.fillRect(0, 0, 1, 0.008); C.fillRect(0, 0, 0.008, 1);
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
        rect(0, 0, 1, 1, ev ? '#1a2438' : '#172032');
        C.fillStyle = 'rgba(157,139,255,.08)'; C.fillRect(0, 0, 1, 0.03);
        for (let i = 0; i < 6; i++) { C.fillStyle = 'rgba(88,208,255,.05)'; C.fillRect(R.rnd(), R.rnd(), 0.05, 0.018); }
        C.fillStyle = 'rgba(0,0,0,.4)'; C.fillRect(0, 0, 1, 0.01); C.fillRect(0, 0, 0.01, 1);
      } else if (zone === 'office') {
        rect(0, 0, 1, 1, ev ? '#5e6dac' : '#5565a3');
        for (let i = 0; i < 14; i++) { C.fillStyle = 'rgba(255,255,255,' + (0.05 + R.rnd() * 0.08) + ')'; C.fillRect(R.rnd(), R.rnd(), 0.035, 0.035); }
        C.fillStyle = 'rgba(15,10,50,.22)'; C.fillRect(0, 0, 1, 0.02); C.fillRect(0, 0, 0.02, 1);
      } else {
        rect(0, 0, 1, 1, ev ? '#262044' : '#221c3c');
        const g = C.createLinearGradient(0, 0, 1, 1);
        g.addColorStop(0, 'rgba(255,77,166,.04)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(61,232,255,.05)');
        C.fillStyle = g; C.fillRect(0, 0, 1, 1);
        C.fillStyle = 'rgba(255,255,255,.06)'; C.fillRect(0.08, 0.86, 0.35, 0.02);
        C.fillStyle = 'rgba(0,0,0,.45)'; C.fillRect(0, 0, 1, 0.01); C.fillRect(0, 0, 0.01, 1);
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
    // main aisle (entrance → counter) — pink neon guide
    planeF(6.15, 1.15, 0, () => {
      const C = R.ctx;
      rect(0, 0, 0.9, 5.2, 'rgba(255,77,166,.1)');
      C.strokeStyle = 'rgba(255,77,166,.55)'; C.lineWidth = 0.04;
      C.beginPath(); C.moveTo(0.12, 0.1); C.lineTo(0.12, 5.05); C.stroke();
      C.strokeStyle = 'rgba(61,232,255,.45)';
      C.beginPath(); C.moveTo(0.78, 0.1); C.lineTo(0.78, 5.05); C.stroke();
    });
    planeF(6.95, 6.35, 0, () => {
      const C = R.ctx;
      rect(0, 0, 4.9, 5.4, 'rgba(255,77,166,.16)', 'rgba(255,77,166,.55)', 0.045);
      rect(0.16, 0.16, 4.58, 5.08, 'none', 'rgba(61,232,255,.4)', 0.025);
      C.fillStyle = 'rgba(61,232,255,.55)';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { C.fillRect(0.55 + i * 1.15, 0.55 + j * 1.25, 0.08, 0.08); }
    });
    planeF(9.0, 0.45, 0, () => { rect(0, 0, 3.8, 2.4, 'rgba(255,77,166,.05)', 'rgba(255,77,166,.18)', 0.02); });
    planeY(10.2, 0.35, 2, () => { rect(0, -10, 88, 10, 'rgba(20,12,40,.55)', 'rgba(255,77,166,.3)', 0.6); text('TRƯNG BÀY', 44, -2.5, 6.5, '#ff7ab8', { weight: 800, spacing: 1, smooth: false }); });
    // entrance mat
    planeF(12.9, 0.35, 0, () => { rect(0, 0, 1.6, 1.3, '#2a2147'); rect(0.06, 0.06, 1.48, 1.18, 'none', '#ff4da6', 0.03); });
    planeF(12.9, 0.35, 0, () => {
      rect(0, 0, 1.6, 1.3, '#15102a', '#3de8ff', 0.03);
      text('クロ', 0.8, 0.55, 0.42, '#ff7ab8', { weight: 900, smooth: false });
    });
    // waiting / tea nook (near counter, away from repair)
    planeF(15.6, 1.55, 0, () => {
      const C = R.ctx;
      const rings = [[1.25, '#f4b6c9'], [1.1, '#fff0e6'], [0.95, '#e88fae']];
      rings.forEach((r) => { C.beginPath(); C.arc(0.5, 0.55, r[0], 0, 7); C.fillStyle = r[1]; C.fill(); });
      C.strokeStyle = 'rgba(255,77,166,.3)'; C.lineWidth = 0.025; C.stroke();
    });
    // repair zone boundary (cyan)
    planeF(11.35, 6.0, 0, () => {
      const C = R.ctx;
      rect(0, 0, 0.22, 7.5, 'rgba(61,232,255,.12)', 'rgba(61,232,255,.45)', 0.03);
    });
    // repair mat (hazard border)
    planeF(13.4, 10.5, 0, () => {
      const C = R.ctx;
      rect(0, 0, 4.6, 2.6, '#40585a');
      C.save(); C.beginPath(); C.rect(0, 0, 4.6, 2.6); C.rect(0.14, 0.14, 4.32, 2.32); C.clip('evenodd');
      for (let i = -8; i < 20; i++) { C.fillStyle = i % 2 ? '#1a1a1a' : '#ffd23f'; C.beginPath(); C.moveTo(i * 0.3, 0); C.lineTo(i * 0.3 + 0.3, 0); C.lineTo(i * 0.3 + 0.3 - 2.6, 2.6); C.lineTo(i * 0.3 - 2.6, 2.6); C.fill(); }
      C.restore();
    });
    // cat bed (tea corner)
    planeF(16.55, 2.15, 0, () => {
      R.ctx.beginPath(); R.ctx.ellipse(0, 0, 0.55, 0.42, 0.2, 0, 7); R.ctx.fillStyle = '#7a63c2'; R.ctx.fill();
      R.ctx.beginPath(); R.ctx.ellipse(0, 0, 0.38, 0.28, 0.2, 0, 7); R.ctx.fillStyle = '#9a86e0'; R.ctx.fill();
    });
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
    // Primary neon sign mount (text drawn in items-a.js wallDyns)
    planeX(G.ROWS, 0, 0, () => {
      const x = LX(10.0), w = 4.4 * 32, top = -WH + 8, h = 72;
      rect(x - 8, top - 4, w + 16, h + 8, '#0a0618', '#1a1030', 2);
      const C = R.ctx;
      const g = C.createLinearGradient(x, top, x + w, top + h);
      g.addColorStop(0, '#1a1238'); g.addColorStop(0.5, '#120c28'); g.addColorStop(1, '#1a1238');
      rect(x - 2, top, w + 4, h, g);
      rect(x - 2, top, w + 4, h, null, 'rgba(61,232,255,.35)', 1.2);
      rect(x + 2, top + 4, w - 4, h - 8, null, 'rgba(255,77,166,.22)', 0.8);
      [[x - 4, top + 4], [x + w + 4, top + 4], [x - 4, top + h - 4], [x + w + 4, top + h - 4]].forEach((p) => {
        circ(p[0], p[1], 2, '#6a7488', '#2a3048', 0.8); circ(p[0], p[1], 0.8, '#d0d6e8');
      });
    });
    // staff door (moved down so it does not crowd the sign)
    planeX(G.ROWS, 0, 0, () => {
      const x = LX(4.35), w = 1.4 * 32;
      rect(x - 5, -112, w + 10, 112, '#241a3d', R.OUT, 1);
      rect(x, -108, w, 108, '#5a3d86');
      rect(x + 5, -100, w - 10, 40, '#6e4fa0', 'rgba(0,0,0,.3)', 1); rect(x + 5, -52, w - 10, 40, '#6e4fa0', 'rgba(0,0,0,.3)', 1);
      circ(x + 6, -50, 2.4, '#ffd36b', '#241a3d', 1);
      rect(x + 4, -98, w - 8, 10, 'rgba(244,236,255,.92)', R.OUT, 0.8); text('NHÂN VIÊN', x + w / 2, -92, 6.5, '#4a3366', { weight: 700, smooth: false });
    });
    // framed art above office bookshelf
    planeX(G.ROWS, 0, 108, () => {
      [[3.6, 34, 28, '#7cc89a'], [2.4, 26, 26, '#ffb3d1']].forEach((f, i) => {
        const x = LX(f[0]);
        rect(x - 3, -f[2] - 3, f[1] + 6, f[2] + 6, '#5a3f2b', R.OUT, 1); rect(x, -f[2], f[1], f[2], '#fff8e2');
        const C = R.ctx; C.fillStyle = f[3]; C.beginPath(); C.moveTo(x + 3, -3); C.lineTo(x + f[1] * 0.35, -f[2] * 0.7); C.lineTo(x + f[1] * 0.55, -f[2] * 0.35); C.lineTo(x + f[1] * 0.75, -f[2] * 0.8); C.lineTo(x + f[1] - 3, -3); C.fill();
        circ(x + f[1] * 0.8, -f[2] * 0.78, 3.4, '#ffb347');
      });
    });
    // studio posters + LED strips
    planeX(G.ROWS, 0, PLAT_Z, () => {
      const C = R.ctx;
      const posters = [[8.5, 1.5, '#ff4da6', '#3b1d7a', 'MV'], [10.4, 1.5, '#3de8ff', '#12285c', '雪'], [12.3, 1.4, '#ffd36b', '#4a1d5a', 'クロ']];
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
    // large anime hero banner (SFW original art) — sales wall
    planeY(16.2, 4.6, 118, () => {
      const C = R.ctx, w = 2.2 * 32, h = 78;
      rect(-4, -h - 6, w + 8, h + 8, '#0a0618', 'rgba(61,232,255,.35)', 1.2);
      const g = C.createLinearGradient(0, -h - 4, 0, -4);
      g.addColorStop(0, '#1a1060'); g.addColorStop(0.5, '#6a2fa8'); g.addColorStop(1, '#ff7ab8');
      rect(0, -h - 4, w, h, g);
      circ(w * 0.72, -h * 0.72, 12, '#fff6d0', 'rgba(255,255,255,.5)', 1.5);
      C.fillStyle = '#0d0820';
      C.beginPath(); C.ellipse(w * 0.38, -h * 0.55, 11, 12, 0, 0, 7); C.fill();
      poly([[w * 0.38 - 11, -h * 0.58], [w * 0.38 - 9, -h * 0.72], [w * 0.38 - 2, -h * 0.62]], '#0d0820');
      poly([[w * 0.38 + 11, -h * 0.58], [w * 0.38 + 9, -h * 0.72], [w * 0.38 + 2, -h * 0.62]], '#0d0820');
      text('KURO × ANIME', w * 0.5, -14, 9, '#fff', { weight: 900, stroke: 'rgba(0,0,0,.45)', strokeW: 2, smooth: false });
      rect(2, -h - 2, w - 4, 3, '#3de8ff'); rect(2, -5, w - 4, 2, '#ff4da6');
    });
    // clock face (static, clear of sign)
    planeY(5.8, 0, 138, () => {
      circ(0, 0, 17, '#2a2147', '#111', 1.5); circ(0, 0, 14.5, '#fff7ee');
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; line([Math.sin(a) * 11.2, -Math.cos(a) * 11.2], [Math.sin(a) * 13.4, -Math.cos(a) * 13.4], '#3a2f5e', i % 3 ? 1 : 2, 'butt'); }
    });
    W.wallDyns.push((t, env) => {
      const s = env.sec, h = (s / 3600) % 12, m = (s / 60) % 60;
      planeY(5.8, 0, 138, () => {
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
      text('KURO PC', 0, -18, 17, '#ffd0ea', { stroke: '#ff4da6', strokeW: 2.2, smooth: false });
      text('OPEN', 0, -6, 8, '#9dffd0', { weight: 800, smooth: false });
      C.globalAlpha = 1; C.restore();
    });
  }

  /* ---------- ceiling beams / pendants ---------- */
  const pendants = [];
  function ceiling() {
    const z = WH - 16;
    // beams stay over the office and the left aisle, clear of the shelf faces and the repair signs
    box({ x: 1.5, y: 5.15, w: 4.2, d: 0.22, h: 8, z, c: '#4a3a30', top: '#6a5240' });
    box({ x: 2.35, y: 1.7, w: 0.22, d: 3.4, h: 8, z, c: '#4a3a30', top: '#6a5240' });
    pendants.push({ x: 2.6, y: 4.6, col: '#ffb86a', len: 26 }, { x: 8.4, y: 2.2, col: '#ff8fd0', len: 34 }, { x: 13.6, y: 3.6, col: '#7ee8ff', len: 30 }, { x: 4.6, y: 3.0, col: '#ffd98a', len: 30 }, { x: 10.0, y: 9.0, col: '#ff7ab8', len: 36 });
    // hanging plants
    W.hangPlants = [{ x: 8.0, y: 1.4, len: 24 }, { x: 13.6, y: 1.0, len: 26 }, { x: 2.6, y: 1.2, len: 24 }];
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
    if (day > 0.02) {
      ctx.globalAlpha = 0.62 * day; ctx.fillStyle = env.rain ? '#8d9bb8' : '#a9c4ea';
      ctx.fillRect(0, 0, G.W, G.H); ctx.globalAlpha = 1;
    }
    W.outsideDyns.forEach((f) => f(env.t, env, dt));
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

    // day/night tint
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
