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
      const add = (id, kind, minx, miny, maxx, maxy, z0, z1, extraH, bottomPad) => {
        const fp = worldFootprint(minx, miny, maxx, maxy, z0, z1);
        const tl = toClient(fp.x0, fp.y0);
        const br = toClient(fp.x1, fp.y1);
        const left = Math.min(tl.left, br.left);
        const right = Math.max(tl.left, br.left);
        let top = Math.min(tl.top, br.top);
        const bottom = Math.max(tl.top, br.top) + (bottomPad == null ? 10 : bottomPad);
        if (extraH) top -= extraH * scale;
        out.push({ id, kind, left, top, right, bottom, width: right - left, height: bottom - top });
      };

      meta.ZONES.forEach((z) => {
        const L = W.ZONE_LABELS[z];
        if (!L) return;
        const p = R.P(L.at[0], L.at[1], W.zAt(L.at[0], L.at[1]));
        const dy = meta.LABEL_DY[z] || 0;
        const fs = Math.max(9, Math.min(z === 'sales' && scale < 0.7 ? 10 : 15, 11 / scale));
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
          add(it.id, 'standee', it.minx, it.miny, it.maxx, it.maxy, 22, 60, 6, 2);
        }
        if (it.id && it.id.includes('holo')) {
          add(it.id, 'holo', it.minx, it.miny, it.maxx, it.maxy, 0, it.h || 90, 20);
        }
        if (it.id === 'tv-stand') add('tv-screen', 'screen', 7.29, 6.82, 8.81, 6.82, 29.6, 58.6, 8);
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
      const watch = new Set(['zone-label', 'bubble', 'standee', 'sign', 'poster', 'holo', 'character', 'screen']);
      const hits = [];
      const a = rects.map((r) => inflate(r, pad || 2));
      const care = (A, B) => {
        const pair = [A.kind, B.kind].sort().join('+');
        return pair === 'poster+sign' || pair === 'holo+standee' || pair === 'bubble+zone-label'
          || pair === 'bubble+standee' || pair === 'bubble+holo' || pair === 'bubble+bubble'
          || pair === 'bubble+sign' || pair === 'bubble+character' || pair === 'character+character'
          || pair === 'bubble+screen'
          || pair === 'sign+zone-label' || pair === 'standee+zone-label' || pair === 'sign+standee'
          || pair === 'holo+zone-label' || pair === 'poster+poster';
      };
      for (let i = 0; i < a.length; i++) {
        for (let j = i + 1; j < a.length; j++) {
          const A = a[i], B = a[j];
          if (!watch.has(A.kind) || !watch.has(B.kind)) continue;
          if (!care(A, B)) continue;
          const pair = [A.kind, B.kind].sort().join('+');
          if (pair === 'character+character') {
            const ids = [A.id, B.id].sort().join('+');
            if (ids === 'char-kuro+char-yuki') continue;
          }
          if (pair === 'bubble+character') {
            const bub = A.kind === 'bubble' ? A : B;
            const ch = A.kind === 'character' ? A : B;
            const staff = ch.id === 'char-kuro' || ch.id === 'char-yuki';
            const sameColumn = Math.abs((bub.left + bub.right) / 2 - (ch.left + ch.right) / 2) < (staff ? 140 : 70);
            const above = bub.bottom <= ch.top + (staff ? 80 : 36);
            if (sameColumn && above) continue;
          }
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
    },

    /**
     * Real quad overlaps: every ceiling beam against every sign, door, and window,
     * and every solid object against every sign. A thin graze under 2px does not count.
     * A sign painted on an object's own face is not a cover.
     */
    occlusionHits() {
      const W = window.KuroWorld;
      const surfaces = W.AUDIT_SURFACES || [];
      const beams = W.CEILING_BEAMS || [];
      const slack = 2;

      function sat(a, b) {
        for (let p = 0; p < 2; p++) {
          const poly = p === 0 ? a : b;
          for (let i = 0; i < poly.length; i++) {
            const j = (i + 1) % poly.length;
            let nx = poly[j][1] - poly[i][1];
            let ny = poly[i][0] - poly[j][0];
            const len = Math.hypot(nx, ny);
            if (len < 1e-6) continue;
            nx /= len;
            ny /= len;
            let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
            for (let k = 0; k < a.length; k++) {
              const d = a[k][0] * nx + a[k][1] * ny;
              if (d < minA) minA = d;
              if (d > maxA) maxA = d;
            }
            for (let k = 0; k < b.length; k++) {
              const d = b[k][0] * nx + b[k][1] * ny;
              if (d < minB) minB = d;
              if (d > maxB) maxB = d;
            }
            if (maxA <= minB + slack || maxB <= minA + slack) return false;
          }
        }
        return true;
      }

      function faces(b) {
        const x = b.x, y = b.y, w = b.w, d = b.d, h = b.h, z = b.z;
        const c = (X, Y, Z) => R.P(X, Y, Z);
        return [
          [c(x, y + d, z), c(x + w, y + d, z), c(x + w, y + d, z + h), c(x, y + d, z + h)],
          [c(x + w, y, z), c(x + w, y + d, z), c(x + w, y + d, z + h), c(x + w, y, z + h)],
          [c(x, y, z + h), c(x + w, y, z + h), c(x + w, y + d, z + h), c(x, y + d, z + h)]
        ];
      }

      function quad(s) {
        if (s.plane === 'x') {
          const x = s.x == null ? 0.02 : s.x;
          return [R.P(x, s.a0, s.z0), R.P(x, s.a1, s.z0), R.P(x, s.a1, s.z1), R.P(x, s.a0, s.z1)];
        }
        const y = s.y == null ? 0.02 : s.y;
        return [R.P(s.a0, y, s.z0), R.P(s.a1, y, s.z0), R.P(s.a1, y, s.z1), R.P(s.a0, y, s.z1)];
      }

      function paintedOn(sign, it) {
        const z0 = it.z || 0;
        const z1 = z0 + (it.h || 0);
        if (sign.z1 < z0 - 1 || sign.z0 > z1 + 1) return false;
        const lo = Math.min(sign.a0, sign.a1), hi = Math.max(sign.a0, sign.a1);
        if (sign.plane === 'y') {
          const y = sign.y == null ? 0 : sign.y;
          const onFace = Math.abs(y - it.maxy) < 0.4 || Math.abs(y - it.miny) < 0.4;
          return onFace && hi > it.minx - 0.3 && lo < it.maxx + 0.3;
        }
        const onWallSide = it.minx < 0.45;
        return onWallSide && hi > it.miny - 0.15 && lo < it.maxy + 0.15;
      }

      const hits = [];
      const quads = surfaces.map((s) => ({ s, q: quad(s) }));
      beams.forEach((b) => {
        const fs = faces(b);
        quads.forEach(({ s, q }) => {
          if (fs.some((f) => sat(f, q))) hits.push({ a: b.id, b: s.id, kinds: 'beam+' + s.kind });
        });
      });
      (W.items || []).forEach((it) => {
        if (!it.h || it.h < 8 || it.minx == null) return;
        if (typeof it.show === 'function' && !it.show()) return;
        const box = { x: it.minx, y: it.miny, w: it.maxx - it.minx, d: it.maxy - it.miny, h: it.h, z: it.z || 0 };
        const fs = faces(box);
        quads.forEach(({ s, q }) => {
          if (s.kind !== 'sign' || s.objects === false) return;
          if (paintedOn(s, it)) return;
          if (fs.some((f) => sat(f, q))) hits.push({ a: it.id || 'item', b: s.id, kinds: 'object+sign' });
        });
      });
      return hits;
    }
  };
})();