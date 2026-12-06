/* Items: interactive devices (jukebox in the cafe, product TV on the sales floor) */
(function () {
  'use strict';
  const R = window.KuroR, W = window.KuroWorld, Parts = window.KuroParts;
  const { P, box, faceY, planeY, rect, circ, text, poly, line, ell, rr } = R;
  const dyn = (fn) => Parts.dyn(fn), emit = (fn) => Parts.emit(fn);
  const TW = 32;
  const levels = () => (window.KuroAudio ? window.KuroAudio.levels() : null);
  const playing = () => !!(window.KuroAudio && window.KuroAudio.isPlaying());

  /* ---------- jukebox (cafe) ---------- */
  W.add({
    id: 'jukebox', minx: 8.3, miny: 12.7, maxx: 9.15, maxy: 13.4, h: 82, solid: true,
    draw() {
      const x = 8.3, y = 12.7, w = 0.85, d = 0.7;
      box({ x, y, w, d, h: 50, c: '#4b2a8a', top: '#6a45b8' });
      box({ x: x + 0.04, y: y + 0.04, w: w - 0.08, d: d - 0.08, h: 16, z: 50, c: '#5b34a8', top: '#7a52c8' });
      const fy = y + d;
      // speaker grille + neon trim
      planeY(x + 0.06, fy, 17, () => {
        rect(0, -15, 23, 15, '#1a0f3a', R.OUT, 1);
        for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) circ(3 + k * 3, -12 + r * 3.4, 0.9, '#ff9ad2');
      });
      planeY(x + 0.06, fy, 34, () => { rect(0, -16, 23, 16, '#0d0826', R.OUT, 1.2); rect(0.8, -15.2, 21.4, 14.4, 'rgba(0,0,0,.4)'); });
      planeY(x + 0.04, fy - 0.04, 66, () => {
        const C = R.ctx;
        C.beginPath(); C.moveTo(0, 0); C.lineTo(0, -4); C.quadraticCurveTo(13.7, -26, 27.4, -4); C.lineTo(27.4, 0); C.closePath();
        C.fillStyle = '#7a52c8'; C.fill(); C.strokeStyle = R.OUT; C.lineWidth = 1.2; C.stroke();
        C.strokeStyle = '#3de8ff'; C.lineWidth = 1.6; C.beginPath(); C.moveTo(3, -4); C.quadraticCurveTo(13.7, -21, 24.4, -4); C.stroke();
        C.strokeStyle = '#ff4da6'; C.lineWidth = 1.2; C.beginPath(); C.moveTo(5.5, -4); C.quadraticCurveTo(13.7, -16.5, 21.9, -4); C.stroke();
      });
      planeY(x + 0.04, fy - 0.04, 52, () => { rect(0, -2, 27.4, 2, '#ff4da6'); rect(0, -12, 27.4, 1.4, '#3de8ff'); });
      // side neon
      line(P(x + w, y + 0.1, 6), P(x + w, y + 0.1, 46), '#ff7ac6', 1.4);
      line(P(x + w, y + d - 0.05, 6), P(x + w, y + d - 0.05, 46), '#3de8ff', 1.4);
      // dynamic equaliser + notes
      dyn((t) => {
        const L = levels(), on = playing(), C = R.ctx;
        planeY(x + 0.06, fy, 34.8, () => {
          C.save();
          C.beginPath(); C.rect(0.8, -15.2, 21.4, 14.4); C.clip();
          const n = 7, bw = 2.2;
          for (let i = 0; i < n; i++) {
            const v = on && L ? L[i % L.length] : 0.08 + 0.05 * Math.sin(t * 2 + i);
            const hh = 1.5 + v * 12.4;
            const col = ['#ff4da6', '#ff7ac6', '#b26bff', '#3de8ff', '#7dffb0', '#ffd36b', '#ff8a5c'][i];
            rect(1.4 + i * 3.1, -0.8 - hh, bw, hh, on ? col : 'rgba(180,170,230,.5)');
          }
          C.restore();
        });
        if (on) {
          for (let i = 0; i < 3; i++) {
            const q = ((t * 0.5 + i / 3) % 1), p = P(x + 0.4, y + 0.3, 84 + q * 26);
            C.save(); C.globalAlpha = Math.sin(q * Math.PI);
            C.translate(p[0] + Math.sin(t * 2 + i * 2) * 5 + (i - 1) * 8, p[1]);
            C.fillStyle = ['#ff7ac6', '#3de8ff', '#ffd36b'][i]; C.strokeStyle = R.OUT; C.lineWidth = 0.8;
            C.beginPath(); C.ellipse(0, 0, 2.6, 1.9, -0.4, 0, 7); C.fill(); C.stroke();
            C.fillRect(1.6, -9, 1.2, 9); C.beginPath(); C.moveTo(2.8, -9); C.quadraticCurveTo(6, -7, 5, -3.5); C.lineTo(2.8, -5.5); C.fill();
            C.restore();
          }
        }
      });
      emit((t, env) => {
        const on = playing(), p = P(x + 0.42, y + d, 38);
        R.glow(p[0], p[1], on ? 34 : 22, on ? '#ff4da6' : '#9d6bff', (on ? 0.32 : 0.16) + 0.25 * env.k);
        R.floorGlow(x + 0.45, y + d + 0.5, 0, 1.3, on ? '#ff4da6' : '#9d6bff', 0.08 + 0.22 * env.k);
      });
    }
  });

  /* ---------- product TV on a stand (sales floor) ---------- */
  W.add({
    id: 'tv-stand', minx: 7.2, miny: 6.5, maxx: 8.9, maxy: 7.05, h: 68, solid: true,
    draw() {
      const x = 7.2, y = 6.5;
      box({ x: x + 0.45, y: y + 0.05, w: 0.8, d: 0.45, h: 3, c: '#2c3048', top: '#3d4260' });
      box({ x: x + 0.77, y: y + 0.22, w: 0.16, d: 0.1, h: 24, z: 3, c: '#3b3f55' });
      box({ x: x + 0.02, y: y + 0.2, w: 1.66, d: 0.12, h: 35, z: 27, c: '#1c1e36' });
      const sw = (1.66 - 0.14) * TW, sh = 29;
      dyn((t) => planeY(x + 0.09, y + 0.32, 29.6, () => {
        const C = R.ctx;
        C.save();
        C.beginPath(); C.rect(0, -sh, sw, sh); C.clip();
        C.translate(0, -sh);
        window.KuroSlides.draw(C, sw, sh, t);
        C.restore();
      }));
      // kuro-pc badge on the stand
      planeY(x + 0.58, y + 0.5, 2.6, () => rect(0, -2, 17, 2, '#ff4da6'));
      emit((t, env) => {
        const p = P(x + 0.85, y + 0.4, 45);
        R.glow(p[0], p[1], 46, '#58d0ff', 0.22 + 0.3 * env.k);
        R.floorGlow(x + 0.85, y + 1.2, 0, 1.6, '#58d0ff', 0.06 + 0.16 * env.k);
      });
    }
  });
})();
