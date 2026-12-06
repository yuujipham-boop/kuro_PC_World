/* Canvas isometric drawing helpers for Kuro PC World. */
(function () {
  'use strict';

  const G = { TW: 32, TH: 16, OX: 470, OY: 185, COLS: 18, ROWS: 14, WH: 176, SLAB: 16, W: 1070, H: 720 };
  let C = null;

  let shiftX = 0, shiftY = 0;
  const P = (x, y, z) => {
    x += shiftX; y += shiftY;
    return [G.OX + (x - y) * G.TW, G.OY + (x + y) * G.TH - (z || 0)];
  };
  function withShift(dx, dy, fn) {
    const px = shiftX, py = shiftY;
    shiftX = dx || 0; shiftY = dy || 0;
    try { return fn(); } finally { shiftX = px; shiftY = py; }
  }

  /* ---------- colour helpers ---------- */
  const cache = {};
  function parse(hex) {
    if (cache[hex]) return cache[hex];
    const n = parseInt(hex.slice(1), 16);
    return (cache[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  }
  const hex2 = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  function shade(hex, f) {
    let [r, g, b] = parse(hex);
    if (f < 1) { r *= f; g *= f; b *= f; } else { const t = f - 1; r += (255 - r) * t; g += (255 - g) * t; b += (255 - b) * t; }
    return '#' + hex2(r) + hex2(g) + hex2(b);
  }
  function mix(a, b, t) {
    const A = parse(a), B = parse(b);
    return '#' + hex2(A[0] + (B[0] - A[0]) * t) + hex2(A[1] + (B[1] - A[1]) * t) + hex2(A[2] + (B[2] - A[2]) * t);
  }
  function rgba(hex, a) { const c = parse(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function hsl(h, s, l, a) { return 'hsla(' + ((h % 360 + 360) % 360).toFixed(0) + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')'; }

  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const reseed = (s) => { seed = s; };

  /* ---------- primitives (world coordinates) ---------- */
  function path(pts) {
    C.beginPath();
    for (let i = 0; i < pts.length; i++) { if (i) C.lineTo(pts[i][0], pts[i][1]); else C.moveTo(pts[i][0], pts[i][1]); }
    C.closePath();
  }
  function poly(pts, fill, stroke, lw) {
    path(pts);
    if (fill) { C.fillStyle = fill; C.fill(); }
    if (stroke) { C.strokeStyle = stroke; C.lineWidth = lw || 1; C.lineJoin = 'round'; C.stroke(); }
  }
  function line(a, b, stroke, lw, cap) {
    C.beginPath(); C.moveTo(a[0], a[1]); C.lineTo(b[0], b[1]);
    C.strokeStyle = stroke; C.lineWidth = lw || 1; C.lineCap = cap || 'round'; C.stroke();
  }
  function ell(cx, cy, rx, ry, fill, stroke, lw, rot) {
    C.beginPath(); C.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2);
    if (fill) { C.fillStyle = fill; C.fill(); }
    if (stroke) { C.strokeStyle = stroke; C.lineWidth = lw || 1; C.stroke(); }
  }
  function rr(x, y, w, h, r, fill, stroke, lw) {
    C.beginPath();
    if (C.roundRect) C.roundRect(x, y, w, h, r); else C.rect(x, y, w, h);
    if (fill) { C.fillStyle = fill; C.fill(); }
    if (stroke) { C.strokeStyle = stroke; C.lineWidth = lw || 1; C.stroke(); }
  }

  const OUT = 'rgba(22,10,40,.6)';

  function box(o) {
    const x = o.x, y = o.y, w = o.w, d = o.d, h = o.h, z = o.z || 0, c = o.c || '#cccccc';
    const st = o.stroke === undefined ? OUT : o.stroke;
    const lc = o.left || shade(c, 0.9), rc = o.right || shade(c, 0.68), tc = o.top || shade(c, 1.14);
    const a = o.alpha == null ? 1 : o.alpha;
    if (a !== 1) C.globalAlpha *= a;
    // left face (normal +y)
    let pts = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)];
    let g = C.createLinearGradient(0, P(x, y + d, z + h)[1], 0, P(x, y + d, z)[1] + 0.01);
    g.addColorStop(0, shade(lc, 1.07)); g.addColorStop(1, shade(lc, 0.86));
    poly(pts, o.flat ? lc : g, st, 1);
    // right face (normal +x)
    pts = [P(x + w, y + d, z), P(x + w, y, z), P(x + w, y, z + h), P(x + w, y + d, z + h)];
    g = C.createLinearGradient(0, P(x + w, y, z + h)[1], 0, P(x + w, y, z)[1] + 0.01);
    g.addColorStop(0, shade(rc, 1.06)); g.addColorStop(1, shade(rc, 0.84));
    poly(pts, o.flat ? rc : g, st, 1);
    // top
    pts = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
    poly(pts, tc, st, 1);
    if (!o.noHi && h > 3) {
      line(P(x, y + d, z + h), P(x + w, y + d, z + h), 'rgba(255,255,255,.35)', 1, 'butt');
      line(P(x + w, y + d, z + h), P(x + w, y, z + h), 'rgba(255,255,255,.22)', 1, 'butt');
    }
    if (a !== 1) C.globalAlpha /= a;
  }

  function faceY(yc, xa, xb, za, zb, fill, stroke, lw) { poly([P(xa, yc, za), P(xb, yc, za), P(xb, yc, zb), P(xa, yc, zb)], fill, stroke, lw); }
  function faceX(xc, ya, yb, za, zb, fill, stroke, lw) { poly([P(xc, ya, za), P(xc, yb, za), P(xc, yb, zb), P(xc, ya, zb)], fill, stroke, lw); }
  function quad(xa, ya, xb, yb, z, fill, stroke, lw) { poly([P(xa, ya, z), P(xb, ya, z), P(xb, yb, z), P(xa, yb, z)], fill, stroke, lw); }

  /* planes: draw with local pixel (Y/X planes) or tile (F plane) coordinates */
  function planeY(xa, yc, z, fn) { const p = P(xa, yc, z); C.save(); C.transform(1, 0.5, 0, 1, p[0], p[1]); fn(); C.restore(); }
  function planeX(yHigh, xc, z, fn) { const p = P(xc, yHigh, z); C.save(); C.transform(1, -0.5, 0, 1, p[0], p[1]); fn(); C.restore(); }
  function planeF(x, y, z, fn) { const p = P(x, y, z); C.save(); C.transform(G.TW, G.TH, -G.TW, G.TH, p[0], p[1]); fn(); C.restore(); }

  /* local-space shapes (use inside plane*) */
  function rect(x, y, w, h, fill, stroke, lw) {
    if (fill) { C.fillStyle = fill; C.fillRect(x, y, w, h); }
    if (stroke) { C.strokeStyle = stroke; C.lineWidth = lw || 1; C.strokeRect(x, y, w, h); }
  }
  function circ(x, y, r, fill, stroke, lw) {
    C.beginPath(); C.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { C.fillStyle = fill; C.fill(); }
    if (stroke) { C.strokeStyle = stroke; C.lineWidth = lw || 1; C.stroke(); }
  }
  function text(str, x, y, size, fill, opt) {
    opt = opt || {};
    const px = opt.snap !== false;
    const tx = px ? Math.round(x * 2) / 2 : x;
    const ty = px ? Math.round(y * 2) / 2 : y;
    const smooth = opt.smooth != null ? opt.smooth : size >= 15;
    const prev = C.imageSmoothingEnabled;
    if (!smooth) C.imageSmoothingEnabled = false;
    C.font = (opt.style || '') + ' ' + (opt.weight || 700) + ' ' + size + 'px ' + (opt.family || '"Segoe UI",system-ui,"Trebuchet MS",Arial,sans-serif');
    C.textAlign = opt.align || 'center';
    C.textBaseline = opt.base || 'alphabetic';
    if (opt.spacing && 'letterSpacing' in C) C.letterSpacing = opt.spacing + 'px';
    if (opt.stroke) { C.lineWidth = opt.strokeW || 2; C.strokeStyle = opt.stroke; C.lineJoin = 'round'; C.miterLimit = 2; C.strokeText(str, tx, ty); }
    C.fillStyle = fill; C.fillText(str, tx, ty);
    if (opt.spacing && 'letterSpacing' in C) C.letterSpacing = '0px';
    C.imageSmoothingEnabled = prev;
  }

  /* ---------- lighting helpers ---------- */
  const glowCache = {};
  function glowSprite(color) {
    if (glowCache[color]) return glowCache[color];
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, rgba(color, 1)); gr.addColorStop(0.35, rgba(color, 0.45)); gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return (glowCache[color] = cv);
  }
  /* additive blob at screen position */
  function glow(px, py, r, color, a) {
    if (a <= 0.003) return;
    C.globalAlpha = Math.min(1, a);
    C.drawImage(glowSprite(color), px - r, py - r, r * 2, r * 2);
    C.globalAlpha = 1;
  }
  /* additive pool of light on the floor (iso ellipse) */
  function floorGlow(x, y, z, r, color, a) {
    if (a <= 0.003) return;
    const p = P(x, y, z);
    C.save();
    C.translate(p[0], p[1]); C.scale(1, 0.5);
    C.globalAlpha = Math.min(1, a);
    C.drawImage(glowSprite(color), -r * 1.4, -r * 1.4, r * 2.8, r * 2.8);
    C.restore();
    C.globalAlpha = 1;
  }
  /* soft contact shadow / ambient occlusion on a floor-type plane */
  function ao(xa, ya, xb, yb, z, alpha, spread) {
    spread = spread == null ? 0.3 : spread;
    const n = 4;
    for (let i = n; i >= 1; i--) {
      const s = spread * i / n;
      C.fillStyle = 'rgba(14,6,34,' + (alpha / n * 1.15).toFixed(3) + ')';
      const pts = [P(xa - s * 0.6, ya - s * 0.6, z), P(xb + s, ya - s * 0.6, z), P(xb + s, yb + s, z), P(xa - s * 0.6, yb + s, z)];
      path(pts); C.fill();
    }
  }

  function makeCanvas(w, h) {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(w); cv.height = Math.ceil(h);
    return cv;
  }

  window.KuroR = {
    G, P, withShift, set(c) { C = c; }, get ctx() { return C; },
    shade, mix, rgba, hsl, rnd, reseed, parse,
    path, poly, line, ell, rr, box, faceY, faceX, quad,
    planeY, planeX, planeF, rect, circ, text,
    glow, floorGlow, glowSprite, ao, makeCanvas, OUT
  };
})();
