/* Mini-game báo giá: linh kiện + công, khách chấp nhận theo mức hợp lý (VN). */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const { h, btn, sfx } = KG;
  const { clamp } = KG;
  const UI = KG.ui;
  const PV = () => KG.partsVn;

  const Q = (KG.quote = {});

  function fairFor(order) {
    if (order.type === 'clean') return PV().estimateClean();
    if (order.problem) return PV().estimateRepair(order.problem);
    return PV().estimateRepair({ fam: 'default', diff: order.diff || 1, dev: order.dev || 'pc' });
  }

  Q.run = function (cust, cb) {
    const o = cust.order;
    const fair = fairFor(o);
    const m = UI.modal({ title: 'Báo giá', cls: 'mg quote', accent: '#7cf5c8' });
    h('p', 'gm-p small', 'Tham chiếu thị trường VN (cập nhật ' + PV().CATALOG.lastUpdated + '). Chọn linh kiện + tiền công.', m.body);
    const hint = h('p', 'gm-p', null, m.body);
    hint.textContent = 'Khoảng hợp lý: ' + KG.fmt(fair.fairMin) + ' – ' + KG.fmt(fair.fairMax);
    if (fair.marketList && fair.marketList.length) {
      const ul = h('ul', 'gm-p small', null, m.body);
      fair.marketList.slice(0, 4).forEach((p) => {
        const li = h('li', null, p.label + ': ' + KG.fmt(p.min) + '–' + KG.fmt(p.max), ul);
        void li;
      });
    }
    const grid = h('div', 'od-info', null, m.body);
    let partsVal = Math.round((fair.partsMin + fair.partsMax) / 2 / 10000) * 10000;
    let laborVal = Math.round((fair.laborMin + fair.laborMax) / 2 / 10000) * 10000;
    const row = (label, valRef, min, max, step) => {
      const c = h('div', 'su-cell', null, grid);
      h('span', null, label, c);
      const inp = h('input', null, null, c);
      inp.type = 'range'; inp.min = String(min); inp.max = String(max); inp.step = String(step); inp.value = String(valRef);
      const out = h('b', null, KG.fmt(valRef), c);
      return { inp, out, get: () => parseInt(inp.value, 10), set: (v) => { inp.value = String(v); out.textContent = KG.fmt(v); } };
    };
    const pRow = row('Linh kiện (ước tính)', partsVal, Math.max(0, fair.partsMin - 200000), fair.partsMax + 3000000, 10000);
    const lRow = row('Tiền công', laborVal, fair.laborMin, fair.laborMax + 800000, 10000);
    pRow.inp.addEventListener('input', () => { partsVal = pRow.get(); pRow.out.textContent = KG.fmt(partsVal); totalEl.textContent = KG.fmt(partsVal + lRow.get()); });
    lRow.inp.addEventListener('input', () => { laborVal = lRow.get(); lRow.out.textContent = KG.fmt(laborVal); totalEl.textContent = KG.fmt(pRow.get() + laborVal); });
    const tot = h('p', 'gm-p', null, m.body);
    const totalEl = h('b', null, KG.fmt(partsVal + laborVal), tot);
    tot.insertBefore(document.createTextNode('Tổng báo giá: '), totalEl);
    const footMsg = h('p', 'gm-p small', '', m.body);
    btn('Gửi báo giá', 'gbtn primary', () => {
      const total = pRow.get() + lRow.get();
      let j = PV().judgeQuote(total, fair);
      if (o.difficult || o.haggle) {
        if (j.ok && total > fair.fairMax) j = Object.assign({}, j, { ok: Math.random() < 0.65 });
      }
      if (j.ok) {
        o.price = total;
        o.quoted = true;
        cust.quoteOk = true;
        sfx('coin');
        UI.toast(j.msg, j.mood === 'happy' ? 'good' : '');
        m.close();
        if (cb) cb({ ok: true, total, fair: j });
      } else {
        sfx('fail');
        footMsg.textContent = j.msg;
        KG.addRep(-1.2);
        setTimeout(() => { m.close(); KG.cust.leave(cust, 'Giá không hợp lý, mình ghé chỗ khác!'); if (cb) cb({ ok: false }); }, 1200);
      }
    }, m.foot);
    btn('Để sau', 'gbtn ghost', () => { m.close(); if (cb) cb({ ok: false, cancel: true }); }, m.foot);
    return m;
  };

  Q.needs = (o) => o && (o.type === 'repair' || o.type === 'clean') && !o.quoted && (o.needsQuote !== false);
})();