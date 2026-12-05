(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const TW = 32, TH = 16;
  const OX = 400, OY = 160;
  const COLS = 14, ROWS = 12;
  const WALL_H = 150, SLAB = 14;
  const W = 864, H = 600;

  const P = (x, y, z) => [OX + (x - y) * TW, OY + (x + y) * TH - (z || 0)];
  const pts = (arr) => arr.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f < 1) { r *= f; g *= f; b *= f; }
    else { const t = f - 1; r += (255 - r) * t; g += (255 - g) * t; b += (255 - b) * t; }
    const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }

  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  const OUTLINE = 'rgba(28,14,50,.55)';

  function box(parent, o) {
    const x = o.x, y = o.y, w = o.w, d = o.d, h = o.h, z = o.z || 0, c = o.c || '#cccccc';
    const g = el('g', null, parent);
    const st = { stroke: o.stroke || OUTLINE, 'stroke-width': 1, 'stroke-linejoin': 'round' };
    el('polygon', Object.assign({ points: pts([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)]), fill: o.left || shade(c, 0.86) }, st), g);
    el('polygon', Object.assign({ points: pts([P(x + w, y + d, z), P(x + w, y, z), P(x + w, y, z + h), P(x + w, y + d, z + h)]), fill: o.right || shade(c, 0.66) }, st), g);
    el('polygon', Object.assign({ points: pts([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]), fill: o.top || shade(c, 1.14) }, st), g);
    return g;
  }

  function faceY(parent, yc, xa, xb, za, zb, fill, extra) {
    return el('polygon', Object.assign({ points: pts([P(xa, yc, za), P(xb, yc, za), P(xb, yc, zb), P(xa, yc, zb)]), fill }, extra || {}), parent);
  }
  function faceX(parent, xc, ya, yb, za, zb, fill, extra) {
    return el('polygon', Object.assign({ points: pts([P(xc, ya, za), P(xc, yb, za), P(xc, yb, zb), P(xc, ya, zb)]), fill }, extra || {}), parent);
  }
  function floorPoly(parent, xa, ya, xb, yb, z, fill, extra) {
    return el('polygon', Object.assign({ points: pts([P(xa, ya, z), P(xb, ya, z), P(xb, yb, z), P(xa, yb, z)]), fill }, extra || {}), parent);
  }

  function gY(parent, xa, yc, z) {
    const p = P(xa, yc, z);
    return el('g', { transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') matrix(1 .5 0 1 0 0)' }, parent);
  }
  function gX(parent, yHigh, xc, z) {
    const p = P(xc, yHigh, z);
    return el('g', { transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') matrix(1 -.5 0 1 0 0)' }, parent);
  }

  function ellipseOnFloor(parent, cx, cy, r, z, fill, extra) {
    const p = P(cx, cy, z);
    return el('ellipse', Object.assign({ cx: p[0], cy: p[1], rx: r * TW * 1.4142, ry: r * TH * 1.4142, fill }, extra || {}), parent);
  }

  function screenContent(g, wpx, hpx, kind) {
    el('rect', { x: 0, y: -hpx, width: wpx, height: hpx, fill: '#10203f' }, g);
    const cols = ['#58d0ff', '#ff6fb5', '#9d8bff', '#7dffb0', '#ffd36b'];
    if (kind === 'code') {
      for (let i = 0; i < Math.floor((hpx - 3) / 3.6); i++) {
        el('rect', { x: 2 + (i % 3) * 3, y: -hpx + 2 + i * 3.6, width: 4 + rnd() * (wpx - 12), height: 1.8, fill: cols[i % cols.length], opacity: 0.9 }, g);
      }
    } else if (kind === 'wave') {
      const n = Math.floor((wpx - 4) / 2.6);
      for (let i = 0; i < n; i++) {
        const hh = 2 + Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.21)) * (hpx * 0.45);
        el('rect', { x: 2 + i * 2.6, y: -hpx * 0.62 - hh / 2, width: 1.6, height: hh, fill: '#58d0ff' }, g);
      }
      el('rect', { x: 2, y: -hpx * 0.28, width: wpx * 0.5, height: 2.4, fill: '#ff6fb5' }, g);
      el('rect', { x: 2 + wpx * 0.3, y: -hpx * 0.16, width: wpx * 0.55, height: 2.4, fill: '#7dffb0' }, g);
      el('rect', { x: wpx * 0.55, y: -hpx + 1, width: 1.2, height: hpx - 2, fill: '#fff' }, g);
    } else if (kind === 'video') {
      el('rect', { x: 3, y: -hpx + 3, width: wpx * 0.55, height: hpx * 0.45, fill: '#3b2a7a' }, g);
      el('circle', { cx: 3 + wpx * 0.27, cy: -hpx + 3 + hpx * 0.22, r: 3, fill: '#ff6fb5' }, g);
      for (let i = 0; i < 3; i++) el('rect', { x: 3 + i * 7, y: -hpx * 0.3, width: 5 + rnd() * 6, height: 2.4, fill: cols[(i + 1) % cols.length] }, g);
      el('rect', { x: wpx * 0.65, y: -hpx + 3, width: wpx * 0.28, height: hpx - 6, fill: '#1c2f58' }, g);
    } else if (kind === 'doc') {
      el('rect', { x: 3, y: -hpx + 2, width: wpx - 6, height: hpx - 4, fill: '#f4f7ff' }, g);
      for (let i = 0; i < 4; i++) el('rect', { x: 5, y: -hpx + 5 + i * 3.4, width: (wpx - 10) * (0.5 + rnd() * 0.5), height: 1.4, fill: '#9aa8c8' }, g);
    } else {
      el('rect', { x: 2, y: -hpx + 2, width: wpx - 4, height: hpx - 4, fill: '#1d3d78' }, g);
    }
    el('rect', { x: 0, y: -hpx, width: wpx, height: hpx * 0.4, fill: '#fff', opacity: 0.06 }, g);
  }

  const glowSpots = [];

  function monitorY(parent, x, y, z, w, h, kind, c) {
    const g = el('g', null, parent);
    box(g, { x: x + w / 2 - 0.12, y: y + 0.02, w: 0.24, d: 0.2, h: 3, z, c: '#3b3f55' });
    box(g, { x, y, w, d: 0.1, h, z: z + 3, c: c || '#2b2f44' });
    const sg = gY(g, x + 0.05, y + 0.1, z + 3.8);
    sg.setAttribute('class', 'screen');
    screenContent(sg, (w - 0.1) * TW, h - 1.6 - 0.6, kind);
    glowSpots.push({ p: P(x + w / 2, y + 0.4, z + h / 2 + 3), r: 34, c: '#58d0ff' });
    return g;
  }
  function monitorX(parent, x, y, z, d, h, kind, c) {
    const g = el('g', null, parent);
    box(g, { x: x + 0.02, y: y + d / 2 - 0.12, w: 0.2, d: 0.24, h: 3, z, c: '#3b3f55' });
    box(g, { x, y, w: 0.1, d, h, z: z + 3, c: c || '#2b2f44' });
    const sg = gX(g, y + d - 0.05, x + 0.1, z + 3.8);
    sg.setAttribute('class', 'screen');
    screenContent(sg, (d - 0.1) * TW, h - 1.6 - 0.6, kind);
    glowSpots.push({ p: P(x + 0.4, y + d / 2, z + h / 2 + 3), r: 36, c: '#58d0ff' });
    return g;
  }
  function laptop(parent, x, y, z, c, kind) {
    const g = el('g', null, parent);
    box(g, { x, y: y + 0.05, w: 0.7, d: 0.45, h: 1.6, z, c: c || '#c9cfdc' });
    box(g, { x, y: y + 0.05, w: 0.7, d: 0.06, h: 15, z: z + 1.6, c: '#30344a' });
    const sg = gY(g, x + 0.04, y + 0.11, z + 2.8);
    screenContent(sg, 0.62 * TW, 12.2, kind || 'code');
    return g;
  }
  function tower(parent, x, y, z, c, led) {
    const g = el('g', null, parent);
    box(g, { x, y, w: 0.34, d: 0.5, h: 22, z, c: c || '#2f3350' });
    faceY(g, y + 0.5, x + 0.04, x + 0.3, z + 15, z + 17, led || '#ff4da6');
    faceY(g, y + 0.5, x + 0.04, x + 0.3, z + 6, z + 12, '#1a1d30');
    for (let i = 0; i < 3; i++) faceY(g, y + 0.5, x + 0.06, x + 0.28, z + 7 + i * 2, z + 7.8 + i * 2, '#3d4268');
    glowSpots.push({ p: P(x + 0.17, y + 0.5, z + 16), r: 16, c: led || '#ff4da6' });
    return g;
  }
  function cup(parent, x, y, z, color) {
    const p = P(x, y, z);
    const g = el('g', null, parent);
    el('path', { d: 'M' + (p[0] - 5) + ' ' + (p[1] - 6) + ' L' + (p[0] - 4) + ' ' + (p[1] - 1) + ' Q' + p[0] + ' ' + (p[1] + 2.5) + ' ' + (p[0] + 4) + ' ' + (p[1] - 1) + ' L' + (p[0] + 5) + ' ' + (p[1] - 6) + 'Z', fill: color || '#fff', stroke: OUTLINE, 'stroke-width': 1 }, g);
    el('ellipse', { cx: p[0], cy: p[1] - 6, rx: 5, ry: 2.2, fill: '#c7782f', stroke: OUTLINE, 'stroke-width': 1 }, g);
    el('path', { d: 'M' + (p[0] + 5) + ' ' + (p[1] - 5) + ' q4 0 3 3 q-1 2 -4 2', fill: 'none', stroke: OUTLINE, 'stroke-width': 1.6 }, g);
    el('path', { class: 'steam s1', d: 'M' + (p[0] - 2) + ' ' + (p[1] - 9) + ' q-3 -4 0 -7 q3 -3 0 -6', fill: 'none', stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.8 }, g);
    el('path', { class: 'steam s2', d: 'M' + (p[0] + 2) + ' ' + (p[1] - 9) + ' q-3 -4 0 -7 q3 -3 0 -6', fill: 'none', stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.8 }, g);
    return g;
  }
  function plant(parent, x, y, s, z) {
    const g = el('g', null, parent);
    box(g, { x, y, w: s, d: s, h: 14 * s * 1.6, z: z || 0, c: '#d98a5f' });
    const p = P(x + s / 2, y + s / 2, (z || 0) + 14 * s * 1.6);
    const leaves = ['#3fae6a', '#58c47e', '#2f9658'];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      el('ellipse', { cx: p[0] + Math.cos(a) * 9 * s * 1.4, cy: p[1] - 10 * s * 1.4 + Math.sin(a) * 4, rx: 7 * s * 1.4, ry: 13 * s * 1.4, transform: 'rotate(' + (Math.cos(a) * 28) + ' ' + p[0] + ' ' + p[1] + ')', fill: leaves[i % 3], stroke: 'rgba(10,50,30,.5)', 'stroke-width': 1 }, g);
    }
    el('ellipse', { cx: p[0], cy: p[1] - 14 * s * 1.4, rx: 6 * s * 1.4, ry: 12 * s * 1.4, fill: '#58c47e', stroke: 'rgba(10,50,30,.5)' }, g);
    return g;
  }
  function headphones(parent, x, y, z) {
    const p = P(x, y, z);
    const g = el('g', null, parent);
    el('path', { d: 'M' + (p[0] - 9) + ' ' + (p[1] - 2) + ' Q' + (p[0] - 9) + ' ' + (p[1] - 20) + ' ' + p[0] + ' ' + (p[1] - 20) + ' Q' + (p[0] + 9) + ' ' + (p[1] - 20) + ' ' + (p[0] + 9) + ' ' + (p[1] - 2), fill: 'none', stroke: '#1a1a26', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    el('rect', { x: p[0] - 12, y: p[1] - 9, width: 7, height: 11, rx: 3, fill: '#ff3d8b', stroke: '#1a1a26', 'stroke-width': 1.4 }, g);
    el('rect', { x: p[0] + 5, y: p[1] - 9, width: 7, height: 11, rx: 3, fill: '#ff3d8b', stroke: '#1a1a26', 'stroke-width': 1.4 }, g);
    return g;
  }

  const items = [];
  function item(minx, miny, maxx, maxy, solid, fn) {
    const g = document.createElementNS(NS, 'g');
    fn(g);
    items.push({ g, minx, miny, maxx, maxy, solid });
    return g;
  }

  const zoneAtCell = (cx, cy) => {
    if (cx < 5 && cy < 5) return 'office';
    if (cx >= 5 && cy < 4) return 'sales';
    if (cx < 4 && cy >= 6) return 'studio';
    if (cx >= 8 && cy >= 6) return 'repair';
    if (cx >= 4 && cx < 8 && cy >= 7) return 'cafe';
    return 'aisle';
  };
  const FLOOR = {
    office: ['#b4c3ea', '#a5b6e0'],
    sales: ['#ebcfa6', '#dfbd90'],
    studio: ['#6c5aa6', '#604e9a'],
    cafe: ['#f6e6d2', '#e9d2b6'],
    repair: ['#a9ddce', '#97cfbe'],
    aisle: ['#dcd4ee', '#cfc6e4']
  };

  const ZONE_LABELS = {
    office: { name: 'Văn phòng', at: [2.4, 4.3] },
    sales: { name: 'Quầy bán hàng', at: [9.8, 4.9] },
    studio: { name: 'Studio MV', at: [2.2, 11.3] },
    repair: { name: 'Bàn sửa chữa', at: [11.2, 11.3] },
    cafe: { name: 'Góc trà', at: [5.9, 11.4] }
  };

  const SPOTS = {
    office: { stand: [[2.0, 2.0], [3.5, 2.0]] },
    sales: { stand: [[8.6, 1.6], [11.0, 1.6]] },
    studio: { stand: [[2.5, 8.0], [2.5, 9.7]] },
    repair: { stand: [[9.8, 9.6], [11.8, 9.6]] },
    cafe: { stand: [[5.5, 10.6], [4.6, 10.4]], sit: [[6.0, 7.85], [4.8, 9.0]] }
  };
  const SPAWN = [0.6, 5.5];

  function build(svg) {
    seed = 7;
    items.length = 0;
    glowSpots.length = 0;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

    const defs = el('defs', null, svg);
    const clip = el('clipPath', { id: 'shopclip' }, defs);
    el('polygon', { points: pts([P(0, 12, WALL_H), P(0, 0, WALL_H), P(14, 0, WALL_H), P(14, 0, -SLAB), P(14, 12, -SLAB), P(0, 12, -SLAB)]) }, clip);
    el('filter', { id: 'blur3', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs).appendChild(el('feGaussianBlur', { stdDeviation: 3 }));
    el('filter', { id: 'blur6', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs).appendChild(el('feGaussianBlur', { stdDeviation: 11 }));
    const rg = el('radialGradient', { id: 'glowGrad' }, defs);
    el('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': 0.9 }, rg);
    el('stop', { offset: '1', 'stop-color': '#fff', 'stop-opacity': 0 }, rg);

    const gFloor = el('g', { id: 'floor' }, svg);
    const gWalls = el('g', { id: 'walls' }, svg);
    const gThings = el('g', { id: 'things' }, svg);
    const gTint = el('g', { 'clip-path': 'url(#shopclip)', 'pointer-events': 'none' }, svg);
    const gGlow = el('g', { 'clip-path': 'url(#shopclip)', id: 'glow' }, svg);
    const gLabels = el('g', { id: 'labels' }, svg);
    const tint = el('rect', { id: 'tint', x: 0, y: 0, width: W, height: H, fill: 'rgba(0,0,0,0)', style: 'mix-blend-mode:multiply' }, gTint);

    // slab
    el('polygon', { points: pts([P(0, 12, 0), P(14, 12, 0), P(14, 12, -SLAB), P(0, 12, -SLAB)]), fill: '#3a2f5e', stroke: OUTLINE }, gFloor);
    el('polygon', { points: pts([P(14, 12, 0), P(14, 0, 0), P(14, 0, -SLAB), P(14, 12, -SLAB)]), fill: '#2a2147', stroke: OUTLINE }, gFloor);
    el('polygon', { points: pts([P(0, 12, -3), P(14, 12, -3), P(14, 12, -5), P(0, 12, -5)]), fill: '#ff4da6', opacity: 0.75 }, gFloor);
    el('polygon', { points: pts([P(14, 12, -3), P(14, 0, -3), P(14, 0, -5), P(14, 12, -5)]), fill: '#3de8ff', opacity: 0.7 }, gFloor);

    for (let cy = 0; cy < ROWS; cy++) {
      for (let cx = 0; cx < COLS; cx++) {
        const z = zoneAtCell(cx, cy);
        floorPoly(gFloor, cx, cy, cx + 1, cy + 1, 0, FLOOR[z][(cx + cy) % 2], { stroke: 'rgba(40,20,70,.12)', 'stroke-width': 0.8 });
      }
    }
    // rugs
    floorPoly(gFloor, 1.7, 7.4, 3.9, 10.6, 0, '#3a2a78', { stroke: '#ff4da6', 'stroke-width': 2 });
    floorPoly(gFloor, 1.95, 7.65, 3.65, 10.35, 0, 'none', { stroke: '#3de8ff', 'stroke-width': 1, 'stroke-dasharray': '4 3' });
    ellipseOnFloor(gFloor, 5.9, 9.0, 1.7, 0, '#e98ba8', { stroke: '#fff', 'stroke-width': 2 });
    ellipseOnFloor(gFloor, 5.9, 9.0, 1.25, 0, '#f7c9d6');
    floorPoly(gFloor, 8.6, 7.4, 13.0, 10.2, 0, '#6aa99a', { stroke: '#ffd23f', 'stroke-width': 2.4, 'stroke-dasharray': '7 5' });
    floorPoly(gFloor, 0.1, 5.0, 1.6, 6.1, 0, '#7a5a8f', { stroke: '#ff4da6', 'stroke-width': 1.5 });
    floorPoly(gFloor, 6.0, 4.1, 12.9, 5.1, 0, '#c9bfe6', { opacity: 0.6 });

    // walls
    box(gWalls, { x: -0.3, y: 0, w: 0.3, d: 12, h: WALL_H, c: '#9a8cdc', top: '#efe9ff', right: '#9a8cdc', left: '#7566c0' });
    box(gWalls, { x: 0, y: -0.3, w: 14, d: 0.3, h: WALL_H, c: '#b5a8ea', top: '#efe9ff', left: '#b5a8ea', right: '#7566c0' });
    faceY(gWalls, 0, 0, 14, 0, 38, '#8f80d4');
    faceY(gWalls, 0, 0, 14, 36, 40, '#efe9ff', { opacity: 0.8 });
    faceY(gWalls, 0, 0, 14, 0, 9, '#5f4fa8');
    faceX(gWalls, 0, 0, 12, 0, 38, '#7f70c6');
    faceX(gWalls, 0, 0, 12, 36, 40, '#efe9ff', { opacity: 0.8 });
    faceX(gWalls, 0, 0, 12, 0, 9, '#54449c');

    // --- right wall decor (plane y = 0)
    // planning board
    (function () {
      const g = gY(gWalls, 1.2, 0, 70);
      const bw = 3.2 * TW;
      el('rect', { x: -3, y: -66, width: bw + 6, height: 66, rx: 3, fill: '#5a3f2b', stroke: OUTLINE }, g);
      el('rect', { x: 0, y: -63, width: bw, height: 60, fill: '#f6f2e8' }, g);
      const heads = ['SẮP', 'ĐANG', 'XONG'];
      const cw = bw / 3;
      heads.forEach((t, i) => {
        el('text', { x: i * cw + cw / 2, y: -53, 'text-anchor': 'middle', 'font-size': 7, 'font-weight': 700, fill: '#5a4a7a', class: 'svgtext' }, g).textContent = t;
        if (i) el('line', { x1: i * cw, y1: -62, x2: i * cw, y2: -4, stroke: '#cfc6e0', 'stroke-width': 1 }, g);
      });
      const nc = ['#ffd36b', '#ff9ec4', '#9de6ff', '#b5f0a6'];
      for (let c = 0; c < 3; c++) {
        const n = c === 0 ? 3 : c === 1 ? 2 : 3;
        for (let r = 0; r < n; r++) el('rect', { x: c * cw + 4 + (r % 2) * 3, y: -47 + r * 14, width: cw - 12, height: 11, rx: 1.5, fill: nc[(c + r) % 4], stroke: 'rgba(0,0,0,.12)' }, g);
      }
    })();
    // neon sign
    const signGlow = [];
    (function () {
      const make = (parent, glow) => {
        const g = gY(parent, 5.9, 0, 98);
        if (!glow) {
          el('rect', { x: -4, y: -56, width: 6 * TW + 8, height: 56, rx: 6, fill: '#1a1230', stroke: '#0c0818', 'stroke-width': 2 }, g);
          el('rect', { x: 0, y: -52, width: 6 * TW, height: 48, rx: 4, fill: 'none', stroke: '#ff4da6', 'stroke-width': 1.6, opacity: 0.55 }, g);
        }
        const t1 = el('text', { x: 3 * TW, y: -26, 'text-anchor': 'middle', 'font-size': 29, 'font-weight': 900, 'letter-spacing': 2, class: 'svgtext neon', fill: glow ? '#ff4da6' : '#ffd0ea', stroke: glow ? '#ff4da6' : '#ff4da6', 'stroke-width': glow ? 4 : 0.8 }, g);
        t1.textContent = 'KURO PC';
        const t2 = el('text', { x: 3 * TW, y: -10, 'text-anchor': 'middle', 'font-size': 10.5, 'font-style': 'italic', 'font-weight': 700, class: 'svgtext neon', fill: glow ? '#3de8ff' : '#d4faff', stroke: glow ? '#3de8ff' : 'none', 'stroke-width': glow ? 2 : 0 }, g);
        t2.textContent = 'Where the dream come true';
        return g;
      };
      make(gWalls, false);
      const gg = make(gGlow, true);
      gg.setAttribute('filter', 'url(#blur3)');
      gg.setAttribute('class', 'glow-el');
      const g2 = make(gGlow, false);
      g2.setAttribute('class', 'glow-el');
    })();
    // wall clock
    let clockHands = null;
    (function () {
      const g = gY(gWalls, 12.7, 0, 112);
      el('circle', { cx: 0, cy: 0, r: 15, fill: '#fff', stroke: '#3a2f5e', 'stroke-width': 3 }, g);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        el('line', { x1: Math.sin(a) * 11.5, y1: -Math.cos(a) * 11.5, x2: Math.sin(a) * 13.2, y2: -Math.cos(a) * 13.2, stroke: '#3a2f5e', 'stroke-width': 1.2 }, g);
      }
      const hh = el('line', { x1: 0, y1: 0, x2: 0, y2: -7, stroke: '#2a2147', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, g);
      const mm = el('line', { x1: 0, y1: 0, x2: 0, y2: -11, stroke: '#ff3d8b', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, g);
      el('circle', { cx: 0, cy: 0, r: 1.8, fill: '#2a2147' }, g);
      clockHands = { hh, mm };
    })();
    // fairy lights along right wall
    const bulbs = [];
    (function () {
      const cols = ['#ff4da6', '#3de8ff', '#ffd36b', '#9d8bff', '#7dffb0'];
      let d = '';
      for (let i = 0; i <= 28; i++) {
        const x = 0.4 + i * 0.47;
        const p = P(x, 0, 145 - Math.sin((i % 7) / 7 * Math.PI) * 5 - 2);
        d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
      }
      el('path', { d, fill: 'none', stroke: '#2a2147', 'stroke-width': 1 }, gWalls);
      for (let i = 0; i <= 28; i += 2) {
        const x = 0.4 + i * 0.47;
        if (x > 5.7 && x < 12) continue;
        const p = P(x, 0, 145 - Math.sin((i % 7) / 7 * Math.PI) * 5 - 6);
        const c = cols[(i / 2) % cols.length];
        el('circle', { cx: p[0], cy: p[1], r: 2.6, fill: c, stroke: 'rgba(0,0,0,.35)', 'stroke-width': 0.6 }, gWalls);
        const b = el('circle', { cx: p[0], cy: p[1], r: 7, fill: c, class: 'bulb', style: 'animation-delay:' + (i * 0.17).toFixed(2) + 's', opacity: 0.55 }, gGlow);
        bulbs.push(b);
      }
    })();

    // --- left wall decor (plane x = 0)
    // window
    (function () {
      const g = gX(gWalls, 1.9, 0, 66);
      const ww = 1.4 * TW;
      el('rect', { x: -3, y: -68, width: ww + 6, height: 68, rx: 3, fill: '#f4f0ff', stroke: OUTLINE }, g);
      el('rect', { x: 0, y: -65, width: ww, height: 62, fill: '#7fb8e8' }, g);
      el('rect', { x: 0, y: -65, width: ww, height: 30, fill: '#a9d5ff' }, g);
      el('path', { d: 'M2 -35 L2 -42 L8 -42 L8 -50 L16 -50 L16 -38 L24 -38 L24 -46 L32 -46 L32 -35Z', fill: '#4b5fa0', opacity: 0.8 }, g);
      el('line', { x1: ww / 2, y1: -65, x2: ww / 2, y2: -3, stroke: '#f4f0ff', 'stroke-width': 3 }, g);
      el('line', { x1: 0, y1: -34, x2: ww, y2: -34, stroke: '#f4f0ff', 'stroke-width': 3 }, g);
      for (let i = 0; i < 6; i++) {
        el('line', { class: 'drop', x1: 6 + i * 7, y1: -62, x2: 6 + i * 7, y2: -54, stroke: '#ffffff', 'stroke-width': 1.2, opacity: 0, style: 'animation-delay:' + (i * 0.23).toFixed(2) + 's' }, g);
      }
    })();
    // framed certificate above bookshelf
    (function () {
      const g = gX(gWalls, 3.8, 0, 108);
      el('rect', { x: 0, y: -28, width: 30, height: 28, fill: '#5a3f2b', stroke: OUTLINE }, g);
      el('rect', { x: 3, y: -25, width: 24, height: 22, fill: '#fff8e2' }, g);
      el('path', { d: 'M6 -8 L12 -16 L16 -11 L20 -19 L24 -8Z', fill: '#7cc89a' }, g);
      el('circle', { cx: 21, cy: -20, r: 2.4, fill: '#ffb347' }, g);
    })();
    // door
    (function () {
      const g = gX(gWalls, 6.25, 0, 0);
      const dw = 1.3 * TW;
      el('rect', { x: -4, y: -110, width: dw + 8, height: 110, rx: 3, fill: '#3a2a4f', stroke: OUTLINE }, g);
      el('rect', { x: 0, y: -106, width: dw, height: 106, fill: '#6a4b8e' }, g);
      el('rect', { x: 5, y: -98, width: dw - 10, height: 52, rx: 3, fill: '#bfe3ff', stroke: '#3a2a4f', 'stroke-width': 1.5 }, g);
      el('path', { d: 'M8 -52 L20 -92 M20 -52 L32 -92', stroke: '#fff', 'stroke-width': 3, opacity: 0.55 }, g);
      el('circle', { cx: dw - 6, cy: -38, r: 2.6, fill: '#ffd36b', stroke: '#3a2a4f' }, g);
      el('rect', { x: 8, y: -36, width: dw - 22, height: 24, rx: 2, fill: '#59397c', stroke: '#3a2a4f' }, g);
      const sg = gX(gGlow, 6.25, 0, 0);
      const t = el('g', { class: 'glow-el' }, sg);
      el('rect', { x: 8, y: -126, width: 28, height: 12, rx: 3, fill: '#13261f', stroke: '#7dffb0', 'stroke-width': 1.4 }, t);
      const tx = el('text', { x: 22, y: -117, 'text-anchor': 'middle', 'font-size': 8.5, 'font-weight': 900, fill: '#9dffc4', class: 'svgtext' }, t);
      tx.textContent = 'MỞ CỬA';
    })();
    // MV poster
    (function () {
      const g = gX(gWalls, 8.9, 0, 70);
      const pw = 1.6 * TW;
      el('rect', { x: -2, y: -70, width: pw + 4, height: 70, fill: '#14102a', stroke: OUTLINE }, g);
      el('rect', { x: 2, y: -66, width: pw - 4, height: 62, fill: '#2a1f66' }, g);
      el('rect', { x: 2, y: -34, width: pw - 4, height: 30, fill: '#ff4da6', opacity: 0.55 }, g);
      el('circle', { cx: pw / 2, cy: -42, r: 11, fill: '#fff6d6' }, g);
      el('path', { d: 'M6 -4 L14 -22 L22 -10 L32 -28 L46 -4Z', fill: '#1b1448' }, g);
      const tt = el('text', { x: pw / 2, y: -52, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 900, fill: '#fff', class: 'svgtext' }, g);
      tt.textContent = 'MV';
      const t2 = el('text', { x: pw / 2, y: -8, 'text-anchor': 'middle', 'font-size': 6.5, 'font-weight': 700, fill: '#ffe', class: 'svgtext' }, g);
      t2.textContent = '雪 × クロ';
    })();
    // neon cat logo
    (function () {
      const make = (parent, glow) => {
        const g = gX(parent, 11.0, 0, 76);
        if (glow) g.setAttribute('class', 'glow-el');
        const inner = glow ? el('g', { filter: 'url(#blur3)' }, g) : g;
        const st = { fill: 'none', stroke: '#ff4da6', 'stroke-width': glow ? 4 : 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
        el('path', { d: 'M8 -12 L10 -36 L22 -28 Q30 -30 38 -28 L50 -36 L52 -12 Q50 -2 30 -2 Q10 -2 8 -12Z', ...st }, inner);
        el('circle', { cx: 21, cy: -16, r: 2.4, fill: '#3de8ff', stroke: 'none' }, inner);
        el('circle', { cx: 39, cy: -16, r: 2.4, fill: '#3de8ff', stroke: 'none' }, inner);
        el('path', { d: 'M27 -10 Q30 -7 33 -10', ...st, 'stroke-width': glow ? 3 : 1.6 }, inner);
        return g;
      };
      const g = make(gWalls, false);
      const bg = el('rect', { x: 2, y: -42, width: 56, height: 46, rx: 6, fill: '#1a1230', stroke: '#0c0818' });
      g.insertBefore(bg, g.firstChild);
      make(gGlow, true);
    })();

    // --- furniture ---
    // OFFICE ---------------------------------------------------------
    item(1.0, 0.1, 4.7, 1.5, true, (g) => {
      box(g, { x: 1.0, y: 0.15, w: 3.6, d: 1.3, h: 26, c: '#d8b78e', top: '#f0d6b0' });
      faceY(g, 1.45, 1.1, 2.1, 3, 22, '#b89468', { stroke: OUTLINE });
      faceY(g, 1.45, 2.2, 4.5, 3, 22, '#c9a578', { stroke: OUTLINE });
      faceY(g, 1.45, 3.0, 3.7, 10, 12, '#6b4f33');
      monitorY(g, 1.5, 0.3, 26, 1.1, 22, 'doc', '#e9e4f5');
      monitorY(g, 2.7, 0.3, 26, 1.1, 22, 'code');
      box(g, { x: 1.7, y: 0.95, w: 0.9, d: 0.32, h: 1.4, z: 26, c: '#e3e0ee' });
      box(g, { x: 3.9, y: 0.35, w: 0.55, d: 0.4, h: 2.5, z: 26, c: '#fff8d6' });
      box(g, { x: 3.95, y: 0.4, w: 0.45, d: 0.3, h: 2, z: 28.5, c: '#fffdf0' });
      box(g, { x: 3.85, y: 0.9, w: 0.5, d: 0.4, h: 3, z: 26, c: '#ffd7e4' });
      box(g, { x: 3.9, y: 0.95, w: 0.45, d: 0.34, h: 1.6, z: 29, c: '#d6f0ff' });
      cup(g, 3.6, 1.05, 26, '#ffffff');
      box(g, { x: 4.15, y: 0.2, w: 0.26, d: 0.26, h: 3, z: 26, c: '#3b3f55' });
      el('path', { d: 'M' + P(4.28, 0.33, 29).join(' ') + ' L' + P(4.0, 0.7, 48).join(' ') + ' L' + P(3.7, 1.0, 44).join(' '), fill: 'none', stroke: '#3b3f55', 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
      glowSpots.push({ p: P(3.7, 1.0, 40), r: 26, c: '#ffe7a0' });
    });
    item(0.05, 2.3, 0.8, 4.5, true, (g) => {
      box(g, { x: 0.05, y: 2.3, w: 0.75, d: 2.2, h: 100, c: '#a87a52' });
      for (let k = 0; k < 4; k++) {
        const z0 = 6 + k * 24;
        faceX(g, 0.8, 2.4, 4.4, z0, z0 + 20, '#5a3b27');
        for (let b = 0; b < 8; b++) {
          const ya = 2.45 + b * 0.24;
          const hh = 13 + rnd() * 6;
          faceX(g, 0.8, ya, ya + 0.2, z0, z0 + hh, ['#ff6fa3', '#58d0ff', '#ffd36b', '#9d8bff', '#7dffb0', '#fff'][(b + k) % 6], { stroke: 'rgba(0,0,0,.25)' });
        }
      }
    });
    item(4.7, 0.1, 5.3, 0.8, true, (g) => {
      box(g, { x: 4.7, y: 0.1, w: 0.6, d: 0.7, h: 38, c: '#8d98ad' });
      faceY(g, 0.8, 4.78, 5.22, 20, 36, '#7a8499');
      faceY(g, 0.8, 4.78, 5.22, 4, 18, '#7a8499');
      faceY(g, 0.8, 4.95, 5.05, 26, 28, '#ffd36b');
      faceY(g, 0.8, 4.95, 5.05, 10, 12, '#ffd36b');
    });
    item(0.1, 11.1, 0.8, 11.9, true, (g) => { plant(g, 0.12, 11.15, 0.7, 0); });

    // SALES ----------------------------------------------------------
    const shelf = (x, w, variant) => item(x, 0.05, x + w, 0.85, true, (g) => {
      const y = 0.05, d = 0.8, z0 = 0;
      faceY(g, y + 0.1, x, x + w, 0, 86, '#4a3022');
      box(g, { x, y, w, d, h: 6, c: '#b98550' });
      const levels = [6, 32, 58];
      levels.forEach((z, li) => {
        let cx = x + 0.2;
        let k = 0;
        while (cx < x + w - 0.75) {
          const t = (k + li * 2 + variant) % 4;
          if (li === 0) {
            tower(g, cx, y + 0.3, z, ['#2f3350', '#e9e6f5', '#3a2a5e', '#243a4f'][t], ['#ff4da6', '#3de8ff', '#7dffb0', '#ffd36b'][t]);
            cx += 0.55;
          } else if (li === 1) {
            if (t % 2) { laptop(g, cx, y + 0.28, z, ['#c9cfdc', '#2a2d40', '#f0c9d8'][t % 3], t === 1 ? 'video' : 'code'); cx += 0.85; }
            else { box(g, { x: cx, y: y + 0.28, w: 0.6, d: 0.45, h: 9, z, c: ['#ffd36b', '#ff9ec4', '#9de6ff'][t % 3] }); faceY(g, y + 0.73, cx + 0.1, cx + 0.5, z + 3, z + 7, '#fff', { opacity: 0.8 }); cx += 0.8; }
          } else {
            if (t % 2 === 0) { monitorY(g, cx, y + 0.35, z, 0.8, 18, t ? 'wave' : 'video'); cx += 1.0; }
            else { laptop(g, cx, y + 0.28, z, '#c9cfdc', 'doc'); cx += 0.85; }
          }
          k++;
        }
        box(g, { x, y, w, d, h: 2.2, z: z + (li === 0 ? 24 : 22), c: '#b98550' });
      });
      box(g, { x, y, w: 0.12, d, h: 86, c: '#a87445' });
      box(g, { x: x + w - 0.12, y, w: 0.12, d, h: 86, c: '#a87445' });
      box(g, { x, y, w, d, h: 3, z: 84, c: '#c99560' });
    });
    shelf(5.5, 3.6, 0);
    shelf(9.5, 3.6, 2);
    item(7.3, 2.4, 12.3, 3.4, true, (g) => {
      box(g, { x: 7.3, y: 2.4, w: 5, d: 1.0, h: 34, c: '#f2eef8', top: '#ffffff' });
      faceY(g, 3.4, 7.4, 12.2, 24, 27, '#ff4da6');
      faceY(g, 3.4, 7.4, 12.2, 10, 22, '#e2dcf0');
      const tg = gY(g, 8.3, 3.4, 11);
      const tt = el('text', { x: 0, y: 0, 'font-size': 13, 'font-weight': 900, fill: '#3a2f5e', 'letter-spacing': 1, class: 'svgtext' }, tg);
      tt.textContent = 'KURO PC';
      const t2 = el('text', { x: 0, y: 9, 'font-size': 7, 'font-weight': 700, fill: '#8b6cff', class: 'svgtext' }, tg);
      t2.textContent = 'Bán & sửa máy tính';
      faceX(g, 12.3, 2.5, 3.3, 24, 27, '#ff4da6');
      box(g, { x: 8.0, y: 2.55, w: 0.55, d: 0.45, h: 7, z: 34, c: '#d9d4e8' });
      faceY(g, 3.0, 8.08, 8.47, 38, 41, '#9de6ff');
      box(g, { x: 9.0, y: 2.6, w: 0.3, d: 0.3, h: 2, z: 34, c: '#ffd36b' });
      laptop(g, 10.2, 2.55, 34, '#c9cfdc', 'video');
      plant(g, 11.7, 2.6, 0.38, 34);
      glowSpots.push({ p: P(8.3, 3.0, 40), r: 16, c: '#9de6ff' });
    });
    item(13.0, 4.4, 13.8, 5.2, true, (g) => { plant(g, 13.05, 4.45, 0.7, 0); });

    // STUDIO ---------------------------------------------------------
    item(0.15, 6.8, 1.75, 11.0, true, (g) => {
      box(g, { x: 0.15, y: 6.8, w: 1.5, d: 4.2, h: 26, c: '#4a3f7a', top: '#6a5aa6' });
      faceX(g, 1.65, 6.9, 10.9, 3, 24, '#3a3162', { stroke: OUTLINE });
      faceX(g, 1.65, 7.0, 8.2, 12, 14, '#8b6cff');
      faceX(g, 1.65, 9.6, 10.8, 12, 14, '#8b6cff');
      box(g, { x: 0.3, y: 6.85, w: 0.45, d: 0.45, h: 24, z: 26, c: '#1f1f33' });
      faceX(g, 0.75, 6.9, 7.25, 30, 42, '#33334f');
      el('circle', { cx: P(0.75, 7.0, 36)[0] + 0, cy: P(0.75, 7.0, 36)[1], r: 3, fill: '#58d0ff', opacity: 0.0 }, g);
      box(g, { x: 0.3, y: 10.45, w: 0.45, d: 0.45, h: 24, z: 26, c: '#1f1f33' });
      faceX(g, 0.75, 10.5, 10.85, 30, 42, '#33334f');
      monitorX(g, 0.45, 7.5, 26, 1.3, 24, 'wave');
      monitorX(g, 0.45, 8.95, 26, 1.3, 24, 'video');
      box(g, { x: 1.0, y: 8.5, w: 0.45, d: 1.2, h: 1.6, z: 26, c: '#e3e0ee' });
      for (let k = 0; k < 6; k++) faceX(g, 1.45, 8.55 + k * 0.19, 8.67 + k * 0.19, 27.6, 28.2, '#3a3162');
      box(g, { x: 1.05, y: 7.25, w: 0.5, d: 0.9, h: 2, z: 26, c: '#2a2d40' });
      for (let k = 0; k < 4; k++) {
        const p = P(1.55, 7.35 + k * 0.2, 28.2);
        el('circle', { cx: p[0], cy: p[1], r: 1.6, fill: ['#ff4da6', '#3de8ff', '#ffd36b', '#7dffb0'][k] }, g);
      }
      headphones(g, 1.3, 10.35, 26);
      glowSpots.push({ p: P(1.0, 9.5, 36), r: 40, c: '#9d8bff' });
    });
    item(3.3, 10.8, 3.9, 11.4, true, (g) => {
      box(g, { x: 3.55, y: 11.0, w: 0.12, d: 0.12, h: 70, c: '#2a2d40' });
      box(g, { x: 3.3, y: 10.85, w: 0.6, d: 0.6, h: 3, c: '#2a2d40' });
      box(g, { x: 3.25, y: 10.85, w: 0.7, d: 0.14, h: 28, z: 62, c: '#ffffff', top: '#fff' });
      faceY(g, 10.99, 3.3, 3.9, 64, 88, '#fff7d6', { stroke: OUTLINE });
      glowSpots.push({ p: P(3.6, 11.0, 74), r: 38, c: '#fff1c4' });
    });
    item(2.9, 6.1, 3.9, 7.1, true, (g) => {
      const p = P(3.4, 6.6, 0);
      el('ellipse', { cx: p[0], cy: p[1] - 6, rx: 22, ry: 13, fill: '#ff6fa3', stroke: OUTLINE }, g);
      el('ellipse', { cx: p[0] + 3, cy: p[1] - 12, rx: 16, ry: 8, fill: '#ff9ec4', stroke: OUTLINE }, g);
      el('circle', { cx: p[0] - 3, cy: p[1] - 12, r: 3, fill: '#fff', opacity: 0.8 }, g);
    });

    // REPAIR ---------------------------------------------------------
    item(9.0, 7.8, 12.6, 9.0, true, (g) => {
      box(g, { x: 9.0, y: 7.8, w: 3.6, d: 1.2, h: 30, c: '#7f93b2', top: '#6f8c85' });
      floorPoly(g, 9.1, 7.9, 12.5, 8.9, 30, '#5fa58f', { stroke: 'rgba(0,0,0,.25)' });
      for (let i = 0; i < 3; i++) faceY(g, 9.0, 9.15 + i * 1.15, 10.2 + i * 1.15, 3, 26, '#6a7d9a', { stroke: OUTLINE });
      for (let i = 0; i < 3; i++) faceY(g, 9.0, 9.5 + i * 1.15, 9.85 + i * 1.15, 13, 15, '#ffd36b');
      box(g, { x: 9.4, y: 8.05, w: 0.7, d: 0.85, h: 31, z: 30, c: '#2f3350', right: '#1a1d30' });
      const ig = gX(g, 8.9, 10.1, 33);
      el('rect', { x: 0, y: -25, width: 27, height: 25, fill: '#1c2236' }, ig);
      el('rect', { x: 2, y: -23, width: 23, height: 15, fill: '#2f9a6a', stroke: '#1b6a47' }, ig);
      for (let i = 0; i < 4; i++) el('rect', { x: 14 + i * 2.6, y: -22, width: 1.8, height: 9, fill: ['#ff4da6', '#58d0ff', '#ffd36b', '#9d8bff'][i] }, ig);
      el('circle', { cx: 8, cy: -16, r: 5, fill: '#10203f', stroke: '#3de8ff', 'stroke-width': 1.6 }, ig);
      el('circle', { cx: 8, cy: -16, r: 1.4, fill: '#3de8ff' }, ig);
      el('rect', { x: 3, y: -7, width: 21, height: 4, fill: '#ff6a3d', stroke: '#8a2a10' }, ig);
      box(g, { x: 10.25, y: 8.35, w: 0.06, d: 0.75, h: 26, z: 30, c: '#c3c9d8' });
      monitorY(g, 11.0, 8.1, 30, 1.0, 20, 'code');
      box(g, { x: 10.5, y: 8.55, w: 0.3, d: 0.42, h: 4, z: 30, c: '#ffd23f' });
      faceY(g, 8.97, 10.55, 10.75, 33, 33.9, '#2a2d40');
      box(g, { x: 11.2, y: 8.55, w: 0.6, d: 0.35, h: 1.6, z: 30, c: '#e3e0ee' });
      box(g, { x: 11.9, y: 8.4, w: 0.5, d: 0.5, h: 2, z: 30, c: '#3a3f55' });
      [['#ff4da6', 0.12, 0.12], ['#3de8ff', 0.3, 0.12], ['#ffd36b', 0.12, 0.3], ['#7dffb0', 0.3, 0.3]].forEach((q) => {
        const p = P(11.9 + q[1], 8.4 + q[2], 32);
        el('circle', { cx: p[0], cy: p[1], r: 1.7, fill: q[0] }, g);
      });
      box(g, { x: 9.7, y: 8.7, w: 0.6, d: 0.05, h: 1, z: 30, c: '#ff4d4d' });
      glowSpots.push({ p: P(10.3, 8.9, 45), r: 30, c: '#3de8ff' });
    });
    item(12.9, 6.3, 13.8, 9.3, true, (g) => {
      box(g, { x: 12.9, y: 6.3, w: 0.8, d: 3.0, h: 72, c: '#8a93a8' });
      for (let r = 0; r < 4; r++) {
        const gg = gX(g, 9.25, 13.7, 6 + r * 17);
        for (let i = 0; i < 5; i++) {
          el('rect', { x: i * 18 + 2, y: -14, width: 15, height: 14, rx: 2, fill: ['#ff6fa3', '#58d0ff', '#ffd36b', '#9d8bff', '#7dffb0'][(i + r) % 5], stroke: OUTLINE }, gg);
          el('rect', { x: i * 18 + 6, y: -9, width: 7, height: 2, fill: '#fff', opacity: 0.7 }, gg);
        }
        el('rect', { x: 0, y: 0, width: 96, height: 2, fill: '#6a7388' }, gg);
      }
    });
    item(8.2, 10.4, 9.0, 11.1, true, (g) => {
      box(g, { x: 8.3, y: 10.5, w: 0.5, d: 0.5, h: 20, c: '#2f3350' });
      faceY(g, 11.0, 8.35, 8.75, 10, 12, '#3de8ff');
      box(g, { x: 8.8, y: 10.9, w: 0.2, d: 0.4, h: 4, c: '#ffd23f' });
    });
    item(12.8, 10.4, 13.7, 11.5, true, (g) => {
      box(g, { x: 12.85, y: 10.45, w: 0.85, d: 0.85, h: 22, c: '#c9a06a' });
      box(g, { x: 12.95, y: 10.55, w: 0.65, d: 0.65, h: 16, z: 22, c: '#d8b27a' });
      faceY(g, 11.3, 13.0, 13.55, 8, 12, '#a9814f');
    });

    // CAFE -----------------------------------------------------------
    item(5.35, 8.35, 6.65, 9.65, true, (g) => {
      const base = P(6, 9, 0), top = P(6, 9, 27);
      el('ellipse', { cx: base[0], cy: base[1], rx: 15, ry: 7, fill: '#6b4a33', stroke: OUTLINE }, g);
      el('rect', { x: base[0] - 3, y: top[1], width: 6, height: 27, fill: '#8a6244', stroke: OUTLINE }, g);
      el('ellipse', { cx: top[0], cy: top[1] + 4, rx: 30, ry: 15, fill: '#a87a52', stroke: OUTLINE }, g);
      el('ellipse', { cx: top[0], cy: top[1], rx: 30, ry: 15, fill: '#f6e7d2', stroke: OUTLINE }, g);
      el('ellipse', { cx: top[0], cy: top[1], rx: 24, ry: 11.5, fill: '#fff4e3' }, g);
      cup(g, 6.05, 8.62, 27, '#ffffff');
      cup(g, 5.55, 9.0, 27, '#ffd7e4');
      const tp = P(6.35, 9.2, 27);
      el('ellipse', { cx: tp[0], cy: tp[1] - 5, rx: 7, ry: 5.5, fill: '#7cc8e6', stroke: OUTLINE }, g);
      el('path', { d: 'M' + (tp[0] + 6) + ' ' + (tp[1] - 6) + ' l6 -4', stroke: '#5fa8c6', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }, g);
      el('circle', { cx: tp[0], cy: tp[1] - 11, r: 1.8, fill: '#fff' }, g);
      const cp = P(6.1, 9.45, 27);
      el('path', { d: 'M' + (cp[0] - 7) + ' ' + cp[1] + ' L' + (cp[0] + 7) + ' ' + cp[1] + ' L' + cp[0] + ' ' + (cp[1] - 9) + 'Z', fill: '#ffe0e8', stroke: OUTLINE }, g);
      el('circle', { cx: cp[0], cy: cp[1] - 9, r: 2.2, fill: '#ff4d6a' }, g);
    });
    const chair = (x, y, backAxis) => {
      const cx0 = backAxis === 'y' ? x - 0.35 : x - 0.1;
      const cy0 = backAxis === 'y' ? y - 0.1 : y - 0.35;
      const fx = backAxis === 'y' ? [x - 0.35, y - 0.12, x + 0.35, y - 0.04] : [x - 0.12, y - 0.35, x - 0.04, y + 0.35];
      item(fx[0], fx[1], fx[2], fx[3], false, (g) => {
        box(g, { x: x - 0.33, y: y - 0.33, w: 0.66, d: 0.66, h: 5, z: 9, c: '#e98ba8' });
        box(g, { x: x - 0.28, y: y - 0.28, w: 0.1, d: 0.1, h: 9, c: '#6b4a33' });
        box(g, { x: x + 0.18, y: y + 0.18, w: 0.1, d: 0.1, h: 9, c: '#6b4a33' });
        if (backAxis === 'y') box(g, { x: x - 0.33, y: y - 0.36, w: 0.66, d: 0.1, h: 22, z: 14, c: '#e98ba8' });
        else box(g, { x: x - 0.36, y: y - 0.33, w: 0.1, d: 0.66, h: 22, z: 14, c: '#e98ba8' });
      });
    };
    chair(6.0, 7.85, 'y');
    chair(4.8, 9.0, 'x');
    item(6.9, 10.6, 8.1, 11.3, true, (g) => {
      box(g, { x: 6.9, y: 10.6, w: 1.2, d: 0.7, h: 30, c: '#9be0d0' });
      faceY(g, 11.3, 7.0, 8.0, 4, 14, '#fff7e8', { stroke: OUTLINE });
      const tg = gY(g, 7.05, 11.3, 5.5);
      el('text', { x: 14, y: 0, 'font-size': 8, 'font-weight': 800, fill: '#d94f78', class: 'svgtext', 'text-anchor': 'middle', transform: 'translate(0 0)' }, tg).textContent = 'TRÀ';
      const tp = P(7.3, 10.95, 30);
      el('ellipse', { cx: tp[0], cy: tp[1] - 6, rx: 8, ry: 6.5, fill: '#ffb3c8', stroke: OUTLINE }, g);
      el('circle', { cx: tp[0], cy: tp[1] - 13, r: 2, fill: '#fff' }, g);
      el('path', { d: 'M' + (tp[0] + 7) + ' ' + (tp[1] - 7) + ' l6 -4', stroke: '#e87aa0', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }, g);
      box(g, { x: 7.7, y: 10.8, w: 0.25, d: 0.25, h: 9, z: 30, c: '#ffd36b' });
      box(g, { x: 7.45, y: 11.0, w: 0.2, d: 0.2, h: 6, z: 30, c: '#7dffb0' });
    });
    item(7.4, 7.2, 8.0, 7.8, true, (g) => { plant(g, 7.4, 7.2, 0.6, 0); });
    item(4.2, 11.2, 4.5, 11.5, true, (g) => {
      box(g, { x: 4.2, y: 11.2, w: 0.3, d: 0.3, h: 4, c: '#2a2d40' });
      box(g, { x: 4.3, y: 11.3, w: 0.1, d: 0.1, h: 50, z: 4, c: '#2a2d40' });
      const p = P(4.35, 11.35, 54);
      el('path', { d: 'M' + (p[0] - 11) + ' ' + p[1] + ' L' + (p[0] - 7) + ' ' + (p[1] - 14) + ' L' + (p[0] + 7) + ' ' + (p[1] - 14) + ' L' + (p[0] + 11) + ' ' + p[1] + 'Z', fill: '#ffd9a0', stroke: OUTLINE }, g);
      glowSpots.push({ p: [p[0], p[1] - 4], r: 46, c: '#ffc87a' });
    });

    // register items sorted
    const front = (a, b) => a.minx >= b.maxx - 0.001 || a.miny >= b.maxy - 0.001;
    const order = [];
    const seen = new Set();
    const visit = (it) => {
      if (seen.has(it)) return;
      seen.add(it);
      items.forEach((o) => { if (o !== it && front(it, o) && !front(o, it)) visit(o); });
      order.push(it);
    };
    items.slice().sort((a, b) => (a.minx + a.miny) - (b.minx + b.miny)).forEach(visit);
    order.forEach((it) => gThings.appendChild(it.g));

    // blocked grid
    const blocked = [];
    for (let y = 0; y < ROWS; y++) { blocked.push(new Array(COLS).fill(false)); }
    items.forEach((it) => {
      if (!it.solid) return;
      for (let cy = Math.floor(it.miny + 0.15); cy <= Math.floor(it.maxy - 0.15); cy++) {
        for (let cx = Math.floor(it.minx + 0.15); cx <= Math.floor(it.maxx - 0.15); cx++) {
          if (cx >= 0 && cx < COLS && cy >= 0 && cy < ROWS) blocked[cy][cx] = true;
        }
      }
    });

    // glow blobs
    glowSpots.forEach((s) => {
      el('circle', { cx: s.p[0], cy: s.p[1], r: s.r * 0.6, fill: s.c, opacity: 0.3, style: 'mix-blend-mode:screen', class: 'glow-el', filter: 'url(#blur6)' }, gGlow);
    });
    gGlow.setAttribute('style', 'mix-blend-mode:screen');

    // zone labels
    const labelEls = {};
    Object.keys(ZONE_LABELS).forEach((k) => {
      const p = P(ZONE_LABELS[k].at[0], ZONE_LABELS[k].at[1], 0);
      const g = el('g', { class: 'zone-label', 'data-zone': k, transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')' }, gLabels);
      const t = el('text', { x: 0, y: 4, 'text-anchor': 'middle', class: 'svgtext', 'font-size': 10.5, 'font-weight': 700, fill: '#fff' }, g);
      t.textContent = ZONE_LABELS[k].name;
      const bw = ZONE_LABELS[k].name.length * 6.2 + 14;
      const r = el('rect', { x: -bw / 2, y: -8, width: bw, height: 17, rx: 8.5, fill: 'rgba(38,24,70,.78)', stroke: 'rgba(255,255,255,.55)' });
      g.insertBefore(r, t);
      labelEls[k] = g;
    });

    return { things: gThings, tint, glow: gGlow, clockHands, blocked, items: order, labelEls, bulbs };
  }

  function charOrderKey(order, x, y) {
    const c = { minx: x - 0.25, maxx: x + 0.25, miny: y - 0.25, maxy: y + 0.25 };
    const front = (a, b) => a.minx >= b.maxx - 0.001 || a.miny >= b.maxy - 0.001;
    for (let i = 0; i < order.length; i++) {
      const it = order[i];
      if (front(it, c) && !front(c, it)) return i;
    }
    return order.length;
  }

  window.KuroScene = {
    W, H, COLS, ROWS, TW, TH, P, build, charOrderKey,
    SPOTS, SPAWN, ZONE_LABELS
  };
})();
