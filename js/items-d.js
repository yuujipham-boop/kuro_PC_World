/* Shop upgrades that visibly change the isometric shop. Each decoration is drawn on top of an existing baked item
   (immediate mode, only when the matching upgrade is owned) so it costs almost nothing when hidden. */
(function () {
  'use strict';
  const R = window.KuroR, W = window.KuroWorld, KG = window.KuroGame;
  const { P, box, planeY, planeX, rect, circ, text, line, ell, rr } = R;
  const Parts = window.KuroParts;
  const has = (id) => KG.has(id);

  const find = (id) => W.items.find((i) => i.id === id);
  function onItem(id, fn, emitFn) {
    const it = find(id);
    if (!it) return;
    (it.dyns = it.dyns || []).push(fn);
    if (emitFn) (it.emits = it.emits || []).push(emitFn);
  }
  const pt = (x, y, z) => P(x, y, z);

  /* ----- neon sign "Where the dream come true" over the shelves on the back wall ----- */
  const lightsTier = () => (KG.shop && KG.shop.tier ? KG.shop.tier('lights') : 1);
  onItem('shelf-pcs', (t) => {
    if (!has('decor_neon') || lightsTier() >= 2) return;
    const x0 = 5.7, w = 3.8, z = 117;
    planeY(x0, 0.07, z, () => {
      rr(0, -30, w * 32, 30, 6, '#17102f', 'rgba(255,255,255,.35)', 1);
      const on = 0.82 + 0.18 * Math.sin(t * 3.1);
      R.ctx.globalAlpha = on;
      text('WHERE THE DREAM', w * 16, -17.5, 10.5, '#ffe3f3', { weight: 900, stroke: '#ff4da6', strokeW: 3.4, spacing: 0.6 });
      text('WHERE THE DREAM', w * 16, -17.5, 10.5, '#fff', { weight: 900, spacing: 0.6 });
      text('COME TRUE', w * 16, -5.2, 10.5, '#c8f8ff', { weight: 900, stroke: '#3de8ff', strokeW: 3.2, spacing: 2.2 });
      text('COME TRUE', w * 16, -5.2, 10.5, '#fff', { weight: 900, spacing: 2.2 });
      R.ctx.globalAlpha = 1;
    });
  }, (t, env) => {
    if (!has('decor_neon') || lightsTier() >= 2) return;
    const p = pt(7.6, 0.2, 132);
    R.glow(p[0], p[1], 78, '#ff4da6', 0.2 + 0.32 * env.k);
    R.glow(p[0] + 20, p[1], 50, '#3de8ff', 0.1 + 0.2 * env.k);
  });

  /* ----- plants ----- */
  onItem('plant-sales', () => { if (has('decor_plants')) Parts.plant(17.1, 3.0, 0.6, 0, 'white'); });
  onItem('shelf-pcs', () => { if (has('decor_plants')) Parts.plant(9.0, 1.35, 0.55, 0, 'terra'); });

  /* ----- posters on the left wall ----- */
  onItem('bookshelf', () => {
    if (!has('decor_posters')) return;
    const poster = (ofs, z, hue, label) => {
      planeX(6.2, 0.03, z, () => {
        const C = R.ctx;
        const g = C.createLinearGradient(0, -34, 0, 0);
        g.addColorStop(0, 'hsl(' + hue + ',80%,62%)'); g.addColorStop(1, 'hsl(' + (hue + 50) + ',75%,38%)');
        C.fillStyle = g; C.fillRect(ofs, -34, 24, 34);
        C.strokeStyle = '#fff'; C.lineWidth = 1.4; C.strokeRect(ofs, -34, 24, 34);
        circ(ofs + 12, -22, 5.6, '#ffe3c8', 'rgba(60,20,60,.6)', 0.8);
        C.fillStyle = 'rgba(30,10,50,.85)'; C.beginPath(); C.ellipse(ofs + 12, -26, 7, 5, 0, Math.PI, 0); C.fill();
        text(label, ofs + 12, -4, 6, '#fff', { weight: 900, stroke: 'rgba(40,10,60,.8)', strokeW: 2 });
      });
    };
    poster(2, 64, 330, 'KURO');
    poster(31, 70, 200, 'YUKI MV');
  });

  /* ----- anime figure cabinet on the counter ----- */
  onItem('counter', (t) => {
    if (!has('decor_figures')) return;
    const x = 10.35, y = 3.62, w = 1.15, d = 0.55, z = 74;
    box({ x, y, w, d, h: 2, z, c: '#2a1d55' });
    const cols = ['#ff7aa8', '#7cc8ff', '#ffd36b'];
    cols.forEach((c, i) => {
      const p = pt(x + 0.25 + i * 0.32, y + 0.3, z + 2);
      rect(p[0] - 3, p[1] - 11, 6, 9, c, R.OUT, 0.8);
      circ(p[0], p[1] - 14.5, 4.2, '#ffe3c8', R.OUT, 0.8);
      circ(p[0], p[1] - 16.2, 4.4, ['#2a1d2e', '#d8f0ff', '#ff8fb8'][i]);
      ell(p[0], p[1] - 2, 5, 2, 'rgba(0,0,0,.25)');
    });
    box({ x, y, w, d, h: 21, z: z + 2, c: '#bfe9ff', alpha: 0.22, stroke: 'rgba(200,245,255,.8)', noHi: true });
  }, (t, env) => {
    if (!has('decor_figures')) return;
    const p = pt(10.9, 3.9, 86);
    R.glow(p[0], p[1], 30, '#ff7ac6', 0.12 + 0.26 * env.k);
  });

  /* ----- pastry corner on the tea bar ----- */
  onItem('tea-bar', () => {
    if (!has('decor_cafe')) return;
    const x = 15.38, y = 1.42, z = 72;
    const p = pt(x + 0.35, y + 0.28, z);
    box({ x: x + 0.02, y: y + 0.08, w: 0.55, d: 0.35, h: 2.5, z, c: '#ffe1ee', top: '#fff3f8' });
    const cakes = [['#ff9bb9', -9], ['#ffe6a8', 0], ['#b6f0d6', 9]];
    cakes.forEach((c, i) => {
      const cx = p[0] + c[1], cy = p[1] - 6;
      ell(cx, cy, 6, 2.6, '#fff', R.OUT, 0.8);
      R.ctx.fillStyle = c[0]; R.ctx.beginPath(); R.ctx.arc(cx, cy - 1, 5, Math.PI, 0); R.ctx.fill();
      R.ctx.strokeStyle = R.OUT; R.ctx.lineWidth = 0.8; R.ctx.stroke();
      circ(cx, cy - 6.4, 1.4, '#ff3d70');
    });
    box({ x: x + 0.42, y: y + 0.1, w: 0.22, d: 0.22, h: 8, z, c: '#8a5a3a' });
  });

  /* ----- cat tree and fish bowl ----- */
  onItem('pastry-case', () => {
    if (!has('decor_cat')) return;
    box({ x: 12.1, y: 9.35, w: 0.7, d: 0.7, h: 3, z: 0, c: '#b58a62' });
    box({ x: 12.35, y: 9.6, w: 0.2, d: 0.2, h: 44, z: 3, c: '#e9d2b0' });
    box({ x: 12.15, y: 9.4, w: 0.6, d: 0.6, h: 3.5, z: 26, c: '#ff9bb9', top: '#ffc0d4' });
    box({ x: 12.0, y: 9.25, w: 0.8, d: 0.8, h: 4, z: 46, c: '#7cc8ff', top: '#a8dcff' });
    const p = pt(12.8, 10.2, 1);
    ell(p[0], p[1], 8, 3.4, '#ffd36b', R.OUT, 0.8);
    ell(p[0], p[1] - 1, 5.5, 2, '#ff9a5c');
    R.ctx.fillStyle = '#fff'; R.ctx.beginPath(); R.ctx.moveTo(p[0] - 2, p[1] - 3); R.ctx.lineTo(p[0] + 2, p[1] - 3); R.ctx.lineTo(p[0], p[1] - 5); R.ctx.fill();
  });

  /* ----- extra workbenches + better tools on the repair bench (top is z=80) ----- */
  onItem('bench', (t) => {
    const z = 80;
    if (has('tools1')) {
      box({ x: 14.0, y: 9.55, w: 0.55, d: 0.4, h: 6, z, c: '#e85d3c', top: '#ff8a5c' });
      const p = pt(14.28, 9.75, z + 6);
      line([p[0] - 5, p[1] - 1], [p[0] + 5, p[1] - 4], '#d6e4ff', 1.6);
    }
    if (has('tools2')) {
      const p = pt(16.9, 9.5, z);
      box({ x: 16.75, y: 9.4, w: 0.45, d: 0.4, h: 4, z, c: '#3b3f55' });
      rect(p[0] - 1.5, p[1] - 24, 3, 20, '#c4cdf0', R.OUT, 0.7);
      rr(p[0] - 5, p[1] - 28, 12, 6, 2, '#58d0ff', R.OUT, 0.8);
    }
    if (has('tools3')) {
      box({ x: 15.15, y: 9.45, w: 0.55, d: 0.45, h: 9, z, c: '#2c3048', top: '#3d4260' });
      const p = pt(15.4, 9.65, z + 9);
      circ(p[0], p[1] - 2, 2.2, 'rgba(255,120,60,' + (0.7 + 0.3 * Math.sin(t * 8)) + ')');
    }
    if (has('bench2')) {
      box({ x: 16.0, y: 9.0, w: 0.7, d: 0.45, h: 11, z, c: '#24284a', top: '#3a3f6e' });
      const sx = pt(16.35, 9.45, z + 7);
      rect(sx[0] - 8, sx[1] - 12, 16, 10, '#0a1430'); rect(sx[0] - 6.5, sx[1] - 10.8, 13, 7.6, '#3de8ff');
      rect(sx[0] - 5, sx[1] - 9, 7 + 3 * Math.sin(t * 2), 1.2, '#fff');
    }
    if (has('bench3')) {
      box({ x: 14.7, y: 9.0, w: 0.7, d: 0.45, h: 11, z, c: '#24284a', top: '#3a3f6e' });
      const sx = pt(15.05, 9.45, z + 7);
      rect(sx[0] - 8, sx[1] - 12, 16, 10, '#0a1430'); rect(sx[0] - 6.5, sx[1] - 10.8, 13, 7.6, '#ff6fb5');
      rect(sx[0] - 5, sx[1] - 7, 8 + 2 * Math.sin(t * 2.6), 1.2, '#fff');
    }
  });

  /* ----- stock: crates of parts on the parts-case ----- */
  onItem('parts-case', (t) => {
    const z = 44;
    const bx = 5.55, by = 1.15;
    if (has('stock1')) {
      box({ x: bx + 0.1, y: by + 0.28, w: 0.32, d: 0.38, h: 10, z, c: '#c7945d', top: '#e2b27a' });
      box({ x: bx + 0.44, y: by + 0.52, w: 0.28, d: 0.35, h: 8, z, c: '#6a45b8', top: '#8a65d8' });
      const p = pt(bx + 0.28, by + 0.48, z + 10);
      text('GPU', p[0], p[1] - 1, 5, '#fff', { weight: 900 });
    }
    if (has('stock2')) {
      box({ x: bx + 0.12, y: by + 2.05, w: 0.3, d: 0.38, h: 16, z, c: '#1c1e36', top: '#3d4260' });
      const p = pt(bx + 0.52, by + 2.35, z + 9);
      R.ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 2.5);
      rect(p[0] - 7, p[1] - 5, 14, 2, '#3de8ff'); rect(p[0] - 7, p[1] - 1, 14, 2, '#ff4da6');
      R.ctx.globalAlpha = 1;
    }
  });
})();
