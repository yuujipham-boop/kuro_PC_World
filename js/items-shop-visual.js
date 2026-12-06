/* Visible shop upgrades (tiers + decor slots) — detailed isometric overlays, @2x-friendly strokes. */
(function () {
  'use strict';
  const R = window.KuroR, W = window.KuroWorld, KG = window.KuroGame, Parts = window.KuroParts;
  const { P, box, planeY, planeX, planeF, rect, circ, text, line, ell, rr, poly, shade } = R;

  function T(track) { return KG.shop && KG.shop.tier ? KG.shop.tier(track) : 1; }
  function D(slot) { return KG.shop && KG.shop.decorOn ? KG.shop.decorOn(slot) : null; }

  const find = (id) => W.items.find((i) => i.id === id);
  function onItem(id, fn, emitFn) {
    const it = find(id);
    if (!it) return;
    (it.dyns = it.dyns || []).push(fn);
    if (emitFn) (it.emits = it.emits || []).push(emitFn);
  }

  /* ----- QUẦY BÁN HÀNG ----- */
  onItem('counter', (t) => {
    const tier = T('counter');
    planeY(10.28, 4.38, 35, () => {
      rect(0, -2, 118, 2, 'rgba(61,232,255,.55)');
      rect(0, -5, 118, 1.2, 'rgba(255,77,166,.45)');
    });
    if (tier >= 2) {
      planeY(10.35, 4.48, 76, () => {
        rect(0, -4, 118, 4, '#e8e0f8', 'rgba(0,0,0,.2)', 0.8);
        for (let i = 0; i < 5; i++) {
          rect(6 + i * 22, -14, 18, 10, '#1b1730', R.OUT, 0.6);
          rect(8 + i * 22, -12, 14, 2, ['#58d0ff', '#ff7ab8', '#ffd36b'][i % 3]);
        }
      });
      box({ x: 13.5, y: 3.55, w: 0.35, d: 0.28, h: 3, z: 74, c: '#2c3048', top: '#4a4f68' });
      planeY(13.55, 3.62, 77, () => { rect(0, -6, 10, 6, '#3de8ff'); text('NFC', 5, -1, 4, '#fff', { weight: 900 }); });
    }
    if (tier >= 3) {
      faceY(4.45, 10.25, 14.1, 28, 32, '#ff4da6');
      for (let i = 0; i < 8; i++) {
        planeY(10.3 + i * 0.48, 4.42, 73, () => {
          const on = Math.sin(t * 4 + i) > 0;
          circ(0, -2, 2.2, on ? ['#ff4da6', '#3de8ff', '#ffd36b'][i % 3] : '#555', '#fff', 0.5);
        });
      }
      box({ x: 13.8, y: 3.45, w: 0.45, d: 0.35, h: 12, z: 74, c: '#e63946', top: '#ff6b6b' });
      planeY(13.9, 3.5, 86, () => { text('GIFT', 6, 0, 5, '#fff', { weight: 900 }); });
    }
  }, (t, env) => {
    if (T('counter') >= 3) R.glow(P(12.2, 3.9, 80)[0], P(12.2, 3.9, 80)[1], 55, '#ff4da6', 0.08 + 0.2 * env.k);
  });

  /* ----- BÀN SỬA ----- */
  onItem('bench', (t) => {
    const tier = T('repair');
    const z = 80;
    if (tier >= 2) {
      planeF(13.9, 9.05, 29.5, () => {
        R.ctx.fillStyle = '#2d8a65';
        R.ctx.fillRect(0, 0, 3.4, 1.0);
        for (let i = 0; i < 12; i++) R.ctx.fillStyle = i % 2 ? '#3fa68a' : '#2a7058', R.ctx.fillRect(i * 0.28, 0, 0.14, 1.0);
      });
      box({ x: 15.1, y: 9.48, w: 0.55, h: 6, z, c: '#2f3350', d: 0.45 });
      const p = P(15.35, 9.7, z + 6);
      line([p[0] - 4, p[1]], [p[0] + 4, p[1] - 3], '#d6e4ff', 1.8);
      box({ x: 14.0, y: 9.15, w: 1.6, h: 0.08, z: 8, c: '#6a7d9a', d: 0.9 });
      for (let i = 0; i < 4; i++) {
        planeY(14.15 + i * 0.35, 9.2, 18, () => {
          line([0, 0], [0, -14], '#8d98ad', 1.2);
          circ(0, -14, 2, '#ff4d6a', R.OUT, 0.5);
        });
      }
    }
    if (tier >= 3) {
      box({ x: 16.75, y: 9.38, w: 0.5, d: 0.42, h: 14, z, c: '#1c1e36', top: '#3d4260' });
      const mic = P(16.98, 9.58, z + 14);
      rect(mic[0] - 1.5, mic[1] - 22, 3, 18, '#c4cdf0', R.OUT, 0.7);
      rr(mic[0] - 6, mic[1] - 26, 12, 6, 2, '#58d0ff', R.OUT, 0.8);
      box({ x: 15.0, y: 9.0, w: 0.85, d: 0.55, h: 10, z, c: '#363a52', top: '#4a5070' });
      for (let i = 0; i < 5; i++) {
        faceY(9.55, 15.02 + i * 0.14, 15.14 + i * 0.14, 4 + i * 5, 8 + i * 5, ['#ffd36b', '#58d0ff', '#ff7ab8', '#9d8bff', '#7dffb0'][i]);
        planeY(15.05 + i * 0.14, 9.56, 6 + i * 4.5, () => { text(['M2', 'SSD', 'RAM', 'USB', 'PSU'][i], 4, -2, 4, '#fff', { weight: 800 }); });
      }
      box({ x: 15.12, y: 9.42, w: 0.55, d: 0.48, h: 12, z, c: '#2c3048', top: '#4a5078' });
      const tip = P(15.38, 9.64, z + 12);
      circ(tip[0], tip[1] - 2, 2.5, 'rgba(255,140,60,' + (0.65 + 0.35 * Math.sin(t * 7)) + ')');
      const lp = P(17.2, 9.55, z + 30);
      ell(lp[0], lp[1] + 2, 13, 7, 'rgba(255,255,255,.92)', '#363a52', 2);
    }
  }, (t, env) => {
    if (T('repair') >= 3) {
      const lp = P(17.2, 9.55, 110);
      R.glow(lp[0], lp[1], 35, '#fff6d0', 0.12 + 0.28 * env.k);
    }
  });

  onItem('shelf-laptops', (t) => {
    planeY(5.55, 0.95, 106, () => { rect(0, -2, 68, 2, 'rgba(61,232,255,.6)'); rect(0, -5, 68, 1.2, 'rgba(255,77,166,.4)'); });
  });
  /* ----- KỆ ----- */
  onItem('shelf-pcs', (t) => {
    planeY(7.62, 1.0, 106, () => { rect(0, -2, 66, 2, 'rgba(255,77,166,.55)'); rect(0, -5, 66, 1.2, 'rgba(61,232,255,.4)'); });
    const tier = T('shelf');
    if (tier >= 2) {
      planeY(6.2, 0.08, 105, () => {
        for (let i = 0; i < 6; i++) rect(i * 18 + 2, -6, 14, 3, Math.sin(t * 3 + i) > 0 ? '#ff7ab8' : '#3a2f5e');
        text('RTX DEMO', 54, -2, 6, '#ffd36b', { weight: 900 });
      });
      box({ x: 7.2, y: 0.35, w: 0.35, d: 0.25, h: 18, z: 88, c: '#23263c', top: '#3de8ff' });
    }
    if (tier >= 3) {
      box({ x: 5.9, y: 0.2, w: 0.12, d: 3.5, h: 95, z: 0, c: '#bfe9ff', alpha: 0.35, stroke: 'rgba(200,245,255,.9)', noHi: true });
      planeY(8.0, 0.1, 118, () => {
        rect(0, -28, 90, 24, '#0a1430', R.OUT, 1);
        rect(4, -24, 82, 16, '#1a2848');
        for (let k = 0; k < 4; k++) rect(8 + k * 18, -20, 14, 8, ['#3de8ff', '#ff4da6'][k % 2]);
      });
    }
  });

  /* ----- GÓC TRÀ ----- */
  onItem('tea-bar', () => {
    const tier = T('tea');
    if (tier >= 2) {
      box({ x: 15.5, y: 1.46, w: 0.48, d: 0.38, h: 22, z: 72, c: '#fff3f8', top: '#ffffff', alpha: 0.25, stroke: 'rgba(255,200,220,.8)', noHi: true });
    }
    if (tier >= 3) {
      planeY(15.44, 1.96, 74, () => { rect(0, -10, 32, 10, '#2a1d30'); text('PHÊ TRÀ', 16, -3.5, 5.5, '#ffd36b', { weight: 900 }); });
      R.floorGlow(16.2, 2.0, 0, 1.15, '#ffb3d1', 0.12);
    }
    if (D('rug_tea')) {
      const p = P(16.35, 1.95, 0);
      R.ctx.save();
      R.ctx.translate(p[0], p[1]);
      R.ctx.scale(1, 0.5);
      R.ctx.fillStyle = '#ffb3d9';
      R.ctx.beginPath();
      R.ctx.arc(0, 0, 22, 0, 7);
      R.ctx.fill();
      R.ctx.strokeStyle = '#ff4da6';
      R.ctx.lineWidth = 2;
      R.ctx.stroke();
      for (let i = 0; i < 5; i++) {
        R.ctx.fillStyle = '#fff';
        R.ctx.beginPath();
        R.ctx.arc(-8 + i * 4, -4 + (i % 2) * 3, 2.5, 0, 7);
        R.ctx.fill();
      }
      R.ctx.restore();
    }
    if (D('aquarium_tea')) {
      box({ x: 8.15, y: 8.05, w: 0.55, d: 0.35, h: 22, z: 80, c: '#bfe9ff', alpha: 0.4, stroke: '#88c8e8', noHi: true });
      planeY(8.2, 8.08, 102, () => {
        ell(10, -10, 14, 8, '#58d0ff', '#fff', 0.8);
        circ(6, -12, 1.5, '#ff7ab8');
        circ(14, -8, 1.2, '#ffd36b');
      });
    }
  });

  /* ----- STUDIO ----- */
  onItem('studio-desk', (t) => {
    const tier = T('studio');
    if (tier >= 2) {
      box({ x: 1.2, y: 9.8, w: 0.08, d: 0.08, h: 55, z: 20, c: '#3a3d58' });
      const p = P(1.24, 9.84, 75);
      ell(p[0] + 18, p[1] - 8, 20, 12, 'rgba(255,248,240,.85)', '#555', 1.2);
      box({ x: 3.2, y: 11.0, w: 0.5, d: 0.35, h: 8, z: 20, c: '#2a2447' });
    }
    if (tier >= 3) {
      planeY(2.5, 10.2, 95, () => {
        rect(0, -32, 8, 32, '#ff4da6', '#fff', 1);
        rect(12, -28, 6, 28, '#3de8ff');
        circ(22, -20, 6, '#ffd36b', R.OUT, 0.8);
      });
      line(P(1.5, 10.5, 90), P(4.2, 11.8, 70), '#8a5a28', 1.4);
      planeY(4.0, 11.6, 68, () => { ell(0, -6, 5, 9, '#333', '#111', 1); circ(0, -6, 3, '#555'); });
    }
  });

  /* ----- VĂN PHÒNG ----- */
  onItem('office-desk', (t) => {
    const tier = T('office');
    if (tier >= 2) {
      box({ x: 2.1, y: 1.4, w: 1.4, d: 0.65, h: 3, z: 26, c: '#c9996a', top: '#e8c090' });
      planeY(2.15, 1.45, 29, () => {
        rect(4, -8, 36, 14, '#1a2848', R.OUT, 0.8);
        rect(6, -6, 32, 10, '#3de8ff', 'rgba(0,0,0,.3)', 0.6);
      });
      box({ x: 1.5, y: 0.8, w: 0.35, d: 1.2, h: 55, z: 0, c: '#8a5a68', top: '#a87080' });
    }
    if (tier >= 3) {
      planeY(1.8, 0.15, 72, () => {
        rr(0, -28, 52, 24, 3, '#fff', '#8b6cff', 1.5);
        text('KPI', 26, -18, 7, '#3a2f5e', { weight: 900 });
        text('DOANH THU', 26, -8, 5, '#ff4da6', { weight: 800 });
      });
      box({ x: 3.6, y: 0.5, w: 0.55, d: 0.45, h: 18, z: 0, c: '#e9e6f5' });
    }
  });

  const WH = W.G.WH;

  /* ----- ĐÈN / NEON ----- */
  W.wallDyns.push((t, env) => {
    if (T('lights') >= 2) {
      planeY(2.1, 0.07, 118, () => {
        const C = R.ctx;
        rr(0, -12, 5.2 * 32, 12, 3, '#0c1020', 'rgba(61,232,255,.4)', 1);
        const on = 0.7 + 0.3 * Math.sin(t * 2.8);
        C.globalAlpha = on;
        for (let i = 0; i < 22; i++) rect(i * 7.4 + 2, -10, 5, 6, ['#ff4da6', '#3de8ff', '#ffd36b', '#9d8bff'][i % 4]);
        C.globalAlpha = 1;
      });
      for (let x = 1.0; x < 16; x += 1.1) {
        planeY(x, 0.03, WH - 24, () => {
          circ(0, -8, 2.8, '#ffd36b', '#fff', 0.6);
          line([0, -8], [0.9 * 32, -4], '#888', 1.2);
        });
      }
    }
    if (T('lights') >= 3) {
      planeY(4.5, 0.06, 118, () => {
        const C = R.ctx;
        C.fillStyle = '#0a1430';
        C.fillRect(0, -20, 5.5 * 32, 20);
        const msg = 'KURO PC · OPEN';
        for (let i = 0; i < msg.length; i++) {
          const on = Math.floor(t * 2 + i) % 3 !== 0;
          C.fillStyle = on ? ['#ff4da6', '#3de8ff', '#ffd36b'][i % 3] : '#333';
          C.fillRect(4 + i * 9, -16, 7, 12);
        }
      });
    }
    if (D('wall_rgb')) {
      planeY(9.5, 0.05, 98, () => {
        for (let i = 0; i < 8; i++) rect(0, -40 + i * 5, 5.5 * 32, 4, ['#3de8ff', '#ff4da6', '#9d8bff'][i % 3], null, 0);
      });
    }
    if (D('curtains_front')) {
      planeY(10.5, 0.04, 75, () => {
        const C = R.ctx;
        C.fillStyle = 'rgba(255,220,240,.55)';
        C.fillRect(-8, -52, 28, 52);
        C.fillRect(5.2 * 32 - 20, -52, 28, 52);
      });
    }
  });
  W.wallEmits.push((t, env) => {
    if (T('lights') >= 2) {
      const p = P(7.6, 0.2, 132);
      R.glow(p[0], p[1], 78, '#ff4da6', 0.15 + 0.3 * env.k);
    }
  });

  /* ----- SÀN ----- */
  W.shopDyns.push((t, env) => {
    const ft = T('floor');
    if (ft >= 2) {
      for (let gx = 1.5; gx < 16; gx += 2.2) {
        for (let gy = 1.2; gy < 12; gy += 2.0) {
          planeF(gx, gy, 0.1, () => {
            R.ctx.fillStyle = 'rgba(210,180,140,.12)';
            R.ctx.fillRect(0, 0, 2, 0.4);
            R.ctx.strokeStyle = 'rgba(120,90,50,.15)';
            R.ctx.strokeRect(0, 0, 2, 0.4);
          });
        }
      }
    }
    if (ft >= 3) {
      for (let gx = 2; gx < 15; gx += 1.8) {
        planeF(gx, 6, 0.05, () => {
          R.ctx.fillStyle = 'rgba(100,180,255,.08)';
          R.ctx.fillRect(0, 0, 1.6, 3.5);
        });
      }
    }
  });

  /* ----- CÂY / DECOR ----- */
  onItem('plant-sales', () => {
    const pt = T('plants');
    if (pt >= 2) Parts.plant(17.05, 3.05, 0.65, 0, 'white');
    if (pt >= 3) {
      Parts.plant(16.5, 2.5, 0.75, 0, 'terra');
      box({ x: 16.2, y: 1.1, w: 0.15, d: 2.5, h: 55, z: 0, c: '#8a5a68' });
      planeY(16.25, 1.2, 60, () => { circ(0, -20, 8, '#7dffb0', '#3a6a40', 1); });
    }
    if (D('cat_bed')) {
      box({ x: 12.05, y: 9.5, w: 0.75, d: 0.55, h: 3, z: 0, c: '#ff9bb9', top: '#ffc0d4' });
      ell(P(12.4, 9.75, 3)[0], P(12.4, 9.75, 3)[1], 14, 8, '#ffb3d9', R.OUT, 1);
    }
  });

  onItem('bookshelf', () => {
    if (D('wall_poster_mv')) {
      const poster = (ofs, z, hue, label) => {
        planeX(6.2, 0.03, z, () => {
          const C = R.ctx;
          const g = C.createLinearGradient(0, -34, 0, 0);
          g.addColorStop(0, 'hsl(' + hue + ',80%,62%)');
          g.addColorStop(1, 'hsl(' + (hue + 50) + ',75%,38%)');
          C.fillStyle = g;
          C.fillRect(ofs, -34, 24, 34);
          C.strokeStyle = '#fff';
          C.lineWidth = 1.4;
          C.strokeRect(ofs, -34, 24, 34);
          text(label, ofs + 12, -4, 6, '#fff', { weight: 900 });
        });
      };
      poster(2, 64, 330, 'MV');
      poster(31, 70, 200, 'ANIME');
    }
  });

  onItem('counter', () => {
    if (D('figures_counter')) {
      const x = 10.35, y = 3.62, z = 74;
      box({ x, y, w: 1.15, d: 0.55, h: 2, z, c: '#2a1d55' });
      ['#ff7aa8', '#7cc8ff', '#ffd36b'].forEach((c, i) => {
        const p = P(x + 0.25 + i * 0.32, y + 0.3, z + 2);
        rect(p[0] - 3, p[1] - 11, 6, 9, c, R.OUT, 0.8);
        circ(p[0], p[1] - 14.5, 4.2, '#ffe3c8', R.OUT, 0.8);
      });
      box({ x, y, w: 1.15, d: 0.55, h: 21, z: z + 2, c: '#bfe9ff', alpha: 0.22, stroke: 'rgba(200,245,255,.8)', noHi: true });
    }
  });

  /* ----- MẶT TIỀN ----- */
  W.outsideDyns.push((t, env) => {
    const fc = T('facade');
    if (fc >= 2) {
      planeY(12.8, -0.5, 28, () => {
        rr(-20, -35, 140, 22, 4, '#ff4da6', '#fff', 2);
        text('KURO PC', 50, -22, 11, '#fff', { weight: 900 });
      });
      for (let i = 0; i < 4; i++) circ(P(11 + i * 2.2, -0.8, 40)[0], P(11 + i * 2.2, -0.8, 40)[1], 0, '#ffd36b');
    }
    if (fc >= 3) {
      box({ x: 12.5, y: -1.2, w: 2.2, d: 0.35, h: 45, z: 0, c: '#bfe9ff', alpha: 0.35, stroke: '#fff', noHi: true });
      planeY(13.5, -0.9, 50, () => { text('WELCOME', 0, -10, 9, '#ff4da6', { weight: 900 }); });
    }
    if (D('arcade_entry')) {
      box({ x: 15.5, y: -1.5, w: 0.9, d: 0.6, h: 55, z: 0, c: '#4a2060', top: '#7d4aa8' });
      planeY(15.85, -1.2, 58, () => {
        rect(-12, -22, 24, 22, '#1a1430', R.OUT, 1);
        rect(-10, -20, 20, 14, '#3de8ff');
        text('RUN', 0, -10, 7, '#ffd36b', { weight: 900 });
      });
    }
  });
})();