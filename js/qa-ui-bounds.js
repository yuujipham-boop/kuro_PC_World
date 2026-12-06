/* Dev/CI: screen-space bounds for zone labels, signs, standees, speech bubbles */
(function () {
  'use strict';
  const R = window.KuroR;

  function inflate(r, pad) {
    return { left: r.left - pad, top: r.top - pad, right: r.right + pad, bottom: r.bottom + pad, width: r.width + pad * 2, height: r.height + pad * 2, id: r.id, kind: r.kind };
  }

  function overlaps(a, b) {
    return !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
  }

  function worldFootprint(minx, miny, maxx, maxy, z0, z1) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    [z0, z1].forEach((z) => {
      [[minx, miny], [maxx, miny], [maxx, maxy], [minx, maxy]].forEach(([x, y]) => {
        const p = R.P(x, y, z);
        x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]);
        x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
      });
    });
    return { x0, y0, x1, y1 };
  }

  window.KuroQA = {
    /** @param {{ scale: number, camTx: number, camTy: number, canvas: HTMLCanvasElement }} cam */
    collect(cam, meta) {
      const { scale, camTx, camTy, canvas } = cam;
      const W = window.KuroWorld;
      const stage = canvas.getBoundingClientRect();
      const toClient = (wx, wy) => ({
        left: stage.left + wx * scale + camTx,
        top: stage.top + wy * scale + camTy
      });

      const out = [];
      const add = (id, kind, minx, miny, maxx, maxy, z0, z1, extraH) => {
        const fp = worldFootprint(minx, miny, maxx, maxy, z0, z1);
        const tl = toClient(fp.x0, fp.y0);
        const br = toClient(fp.x1, fp.y1);
        const left = Math.min(tl.left, br.left);
        const right = Math.max(tl.left, br.left);
        let top = Math.min(tl.top, br.top);
        const bottom = Math.max(tl.top, br.top) + 10;
        if (extraH) top -= extraH * scale;
        out.push({ id, kind, left, top, right, bottom, width: right - left, height: bottom - top });
      };

      meta.ZONES.forEach((z) => {
        const L = W.ZONE_LABELS[z];
        if (!L) return;
        const p = R.P(L.at[0], L.at[1], W.zAt(L.at[0], L.at[1]));
        const dy = meta.LABEL_DY[z] || 0;
        const fs = Math.max(9, Math.min(15, 11 / scale));
        const label = meta.ZONE_VN[z];
        const m = canvas.getContext('2d');
        m.font = '800 ' + fs + 'px "Segoe UI", "Trebuchet MS", Arial, sans-serif';
        const tw = m.measureText(label).width + fs * 1.2;
        const th = fs * 1.6;
        const px = p[0] * scale + camTx;
        const py = (p[1] + dy) * scale + camTy;
        out.push({
          id: 'zone-' + z, kind: 'zone-label',
          left: stage.left + px - tw / 2,
          top: stage.top + py - th / 2,
          right: stage.left + px + tw / 2,
          bottom: stage.top + py + th / 2,
          width: tw,
          height: th
        });
      });

      (W.SHOP_SIGNS || []).forEach((s) => {
        const z0 = s.z0 != null ? s.z0 : 0;
        const z1 = s.z1 != null ? s.z1 : (s.h || 80);
        add(s.id, 'sign', s.minx, s.miny, s.maxx, s.maxy, z0, z1, s.tall || 0);
      });
      (W.SHOP_POSTERS || []).forEach((s) => add(s.id, 'poster', s.minx, s.miny, s.maxx, s.maxy, s.z0 || 0, s.z1 || 80, 0));

      W.items.forEach((it) => {
        if (it.id && it.id.includes('standee')) {
          add(it.id, 'standee', it.minx, it.miny, it.maxx, it.maxy, 0, 8, 92);
        }
        if (it.id && it.id.includes('holo')) {
          add(it.id, 'holo', it.minx, it.miny, it.maxx, it.maxy, 0, it.h || 90, 20);
        }
      });

      const chars = window.__kuro && window.__kuro.chars;
      if (chars) {
        const S = 0.205, hw = 360 * S * 0.32, top = 478 * S * 0.92;
        Object.keys(chars).forEach((key) => {
          const ch = chars[key];
          if (!ch.px) return;
          const tl = toClient(ch.px[0] - hw, ch.px[1] - top);
          const br = toClient(ch.px[0] + hw, ch.px[1] + 2);
          const left = Math.min(tl.left, br.left), right = Math.max(tl.left, br.left);
          const ctop = Math.min(tl.top, br.top), bottom = Math.max(tl.top, br.top);
          out.push({ id: 'char-' + key, kind: 'character', left, top: ctop, right, bottom, width: right - left, height: bottom - ctop });
        });
      }

      document.querySelectorAll('#bubbles .bubble').forEach((el, i) => {
        const b = el.getBoundingClientRect();
        if (b.width < 2) return;
        out.push({ id: 'bubble-' + i, kind: 'bubble', left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height });
      });

      return out.map((r) => Object.assign({}, r, { right: r.right != null ? r.right : r.left + r.width, bottom: r.bottom != null ? r.bottom : r.top + r.height }));
    },

    findOverlaps(rects, pad) {
      const watch = new Set(['zone-label', 'bubble', 'standee', 'sign', 'poster', 'holo', 'character']);
      const hits = [];
      const a = rects.map((r) => inflate(r, pad || 2));
      const care = (A, B) => {
        const pair = [A.kind, B.kind].sort().join('+');
        return pair === 'poster+sign' || pair === 'holo+standee' || pair === 'bubble+zone-label'
          || pair === 'bubble+standee' || pair === 'bubble+holo' || pair === 'bubble+bubble'
          || pair === 'character+character'
          || pair === 'sign+zone-label' || pair === 'standee+zone-label' || pair === 'sign+standee'
          || pair === 'holo+zone-label' || pair === 'poster+poster';
      };
      for (let i = 0; i < a.length; i++) {
        for (let j = i + 1; j < a.length; j++) {
          const A = a[i], B = a[j];
          if (!watch.has(A.kind) || !watch.has(B.kind)) continue;
          if (!care(A, B)) continue;
          const pair = [A.kind, B.kind].sort().join('+');
          if (overlaps(A, B)) hits.push({ a: A.id, b: B.id, kinds: pair });
        }
      }
      return hits;
    },

    signReadable(rects, stageTop, minMargin) {
      const bad = [];
      rects.filter((r) => r.kind === 'sign').forEach((r) => {
        if (r.top < stageTop + minMargin) bad.push({ id: r.id, top: r.top, need: stageTop + minMargin });
      });
      return bad;
    }
  };
})();