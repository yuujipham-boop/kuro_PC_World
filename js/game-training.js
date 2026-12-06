/* Kuro PC World - Luyện nghề: filtered repair drills, scoring, weak-spot review (localStorage via KG.S). */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const R = () => KG.data.REPAIR;
  const { h, btn, sfx, clamp } = KG;
  const UI = KG.ui;
  const MG = KG.mg;

  function freshTrain() {
    return { sessions: 0, totalPts: 0, bestPts: 0, byBrand: {}, misses: {} };
  }
  function data() {
    const S = KG.S;
    if (!S.training) S.training = freshTrain();
    return S.training;
  }

  function brands() {
    const set = new Set();
    R().CASES.forEach((c) => set.add((c.brand && String(c.brand).trim()) || 'Tổng quát'));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }
  function categories() {
    return Object.keys(R().FAMILIES).map((id) => ({ id, name: R().FAMILIES[id].name }));
  }

  function filterCases(f) {
    const q = (f.modelQ || '').toLowerCase().trim();
    return R().CASES.filter((c) => {
      if (f.brand && f.brand !== 'all') {
        const b = (c.brand && String(c.brand).trim()) || 'Tổng quát';
        if (b !== f.brand) return false;
      }
      if (f.fam && f.fam !== 'all' && c.fam !== f.fam) return false;
      if (c.diff < f.diffMin || c.diff > f.diffMax) return false;
      if (q) {
        const hay = [c.name, c.model, c.tag, c.cause, (c.brand || '')].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function shuffle(a) { return a.slice().sort(() => Math.random() - 0.5); }

  function record(cs, st, rep, opts) {
    opts = opts || {};
    if (!opts.training) return;
    const t = data();
    t.sessions++;
    t.totalPts += rep.pts;
    t.bestPts = Math.max(t.bestPts, rep.pts);
    const brand = (cs.brand && String(cs.brand).trim()) || 'Tổng quát';
    const bb = t.byBrand[brand] || { n: 0, sumPts: 0, best: 0 };
    bb.n++; bb.sumPts += rep.pts; bb.best = Math.max(bb.best, rep.pts);
    t.byBrand[brand] = bb;

    const bump = (key, kind) => {
      const m = t.misses[key] || { n: 0, kind: kind, label: key };
      m.n++; m.last = Date.now(); m.kind = kind;
      t.misses[key] = m;
    };
    if (st.wrongDecode) bump(cs.ind ? 'ind:' + cs.ind : 'decode:' + cs.id, 'decode');
    if (st.wrongCause) bump('cause:' + cs.id, 'cause');
    if (st.wrongFix && st.wrongFix.length) bump('fix:' + cs.id, 'fix');
    if (rep.pts < 60) bump('case:' + cs.id, 'low_score');

    if (rep.stars >= 2) KG.noteCase(cs.id, rep.stars);
    KG.save();
  }

  function weakCases(limit) {
    const t = data();
    const scores = {};
    Object.keys(t.misses).forEach((k) => {
      const m = t.misses[k];
      if (k.indexOf('case:') === 0) scores[k.slice(5)] = (scores[k.slice(5)] || 0) + m.n * 2;
      else if (k.indexOf('cause:') === 0) scores[k.slice(6)] = (scores[k.slice(6)] || 0) + m.n * 3;
      else if (k.indexOf('fix:') === 0) scores[k.slice(4)] = (scores[k.slice(4)] || 0) + m.n * 2;
      else if (k.indexOf('ind:') === 0) {
        const id = k.slice(4);
        R().CASES.filter((c) => c.ind === id).forEach((c) => { scores[c.id] = (scores[c.id] || 0) + m.n * 2; });
      }
    });
    return Object.keys(scores).sort((a, b) => scores[b] - scores[a]).slice(0, limit || 12)
      .map((id) => R().byId[id] || R().CASES.find((c) => c.id === id)).filter(Boolean);
  }

  function runCase(cs, onDone) {
    const order = {
      type: 'repair', caseId: cs.id, problem: cs, dev: cs.dev, title: cs.name, tag: cs.tag,
      price: cs.price, diff: cs.diff, say: cs.say[0], time: 600, training: true
    };
    const cust = { gname: 'Luyện nghề', name: 'Học việc', order, vip: false, patience: 1, maxPatience: 1, training: true };
    MG.repair(cust, (res) => {
      if (!res) { if (onDone) onDone(null); return; }
      const msg = 'Điểm ' + (res.pts != null ? res.pts : '—') + '/100 · ' + KG.stars(res.stars);
      UI.toast(msg, res.stars >= 2 ? 'good' : 'bad', 5000);
      sfx(res.stars >= 2 ? 'success' : 'fail');
      if (onDone) onDone(res);
    });
  }

  function sessionLoop(pool, idx, summary) {
    if (!pool.length) { UI.toast('Không có ca nào khớp bộ lọc', 'bad'); return; }
    if (idx >= pool.length) {
      const avg = summary.n ? Math.round(summary.pts / summary.n) : 0;
      const endM = UI.modal({ title: 'Luyện nghề xong', cls: 'small', accent: '#3de8ff' });
      h('p', 'gm-p', summary.n + ' ca · điểm TB ' + avg + '/100 · cao nhất ' + summary.best + '/100.', endM.body);
      btn('OK', 'gbtn primary', () => endM.close(), endM.foot);
      return;
    }
    const cs = pool[idx];
    runCase(cs, (res) => {
      if (!res) return sessionLoop(pool, idx + 1, summary);
      summary.n++; summary.pts += res.pts || 0; summary.best = Math.max(summary.best, res.pts || 0);
      sessionLoop(pool, idx + 1, summary);
    });
  }

  function statsPanel(parent) {
    const t = data();
    const avg = t.sessions ? Math.round(t.totalPts / t.sessions) : 0;
    h('p', 'gm-p small', 'Phiên luyện: ' + t.sessions + ' · Điểm TB ' + avg + '/100 · Cao nhất ' + t.bestPts + '/100. Lưu trên thiết bị này.', parent);
    const grid = h('div', 'trn-brand-grid', null, parent);
    brands().forEach((b) => {
      const st = t.byBrand[b];
      if (!st || !st.n) return;
      const cell = h('div', 'trn-brand-cell', null, grid);
      h('b', null, b, cell);
      h('span', null, st.n + ' ca · TB ' + Math.round(st.sumPts / st.n) + ' · max ' + st.best, cell);
    });
    if (!grid.children.length) h('p', 'gm-p small', 'Chưa có thống kê theo hãng — bắt đầu một phiên luyện.', parent);
  }

  function openMenu() {
    const m = UI.modal({ title: 'Luyện nghề', cls: 'menu training-menu', accent: '#3de8ff' });
    h('p', 'gm-p', 'Chọn ca theo hãng, dòng máy, nhóm lỗi và độ khó. Điểm dựa trên quy trình chẩn đoán giống khách thật; lỗi hay mắc được ghi để ôn lại.', m.body);
    statsPanel(m.body);
    const form = h('div', 'trn-form', null, m.body);
    const row = (label, el) => { const r = h('label', 'trn-row', null, form); h('span', null, label, r); r.appendChild(el); };
    const brandSel = document.createElement('select'); brandSel.className = 'trn-sel';
    [['all', 'Mọi hãng']].concat(brands().map((b) => [b, b])).forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; brandSel.appendChild(o); });
    row('Hãng', brandSel);
    const famSel = document.createElement('select'); famSel.className = 'trn-sel';
    [['all', 'Mọi nhóm lỗi']].concat(categories().map((c) => [c.id, c.name])).forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; famSel.appendChild(o); });
    row('Nhóm lỗi', famSel);
    const modelIn = h('input', 'trn-in', null, null); modelIn.type = 'search'; modelIn.placeholder = 'VD: XPS, Modern 14, 4090...';
    row('Dòng / model', modelIn);
    const diffWrap = h('div', 'trn-diff', null, null);
    const diffMin = h('input', null, null, diffWrap); diffMin.type = 'range'; diffMin.min = '0.5'; diffMin.max = '1.5'; diffMin.step = '0.1'; diffMin.value = '0.5';
    const diffMax = h('input', null, null, diffWrap); diffMax.type = 'range'; diffMax.min = '0.5'; diffMax.max = '1.5'; diffMax.step = '0.1'; diffMax.value = '1.5';
    const diffLbl = h('span', 'trn-diff-lbl', 'Độ khó: 0.5 – 1.5', diffWrap);
    const updDiff = () => {
      let a = +diffMin.value, b = +diffMax.value;
      if (a > b) { const t = a; a = b; b = t; diffMin.value = a; diffMax.value = b; }
      diffLbl.textContent = 'Độ khó: ' + a.toFixed(1) + ' – ' + b.toFixed(1);
    };
    diffMin.addEventListener('input', updDiff); diffMax.addEventListener('input', updDiff);
    row('Độ khó', diffWrap);
    const countSel = document.createElement('select'); countSel.className = 'trn-sel';
    [[3, '3 ca'], [5, '5 ca'], [8, '8 ca'], [12, '12 ca']].forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; countSel.appendChild(o); });
    countSel.value = '5';
    row('Số ca / phiên', countSel);

    const actions = h('div', 'mn-grid', null, m.body);
    btn('Bắt đầu phiên', 'gbtn primary', () => {
      sfx('click');
      const f = { brand: brandSel.value, fam: famSel.value, modelQ: modelIn.value, diffMin: +diffMin.value, diffMax: +diffMax.value };
      let pool = shuffle(filterCases(f));
      const n = Math.min(+countSel.value, pool.length);
      pool = pool.slice(0, n);
      h('p', 'trn-count gm-p small', 'Đã chọn ' + pool.length + ' ca.', form);
      m.close();
      sessionLoop(pool, 0, { n: 0, pts: 0, best: 0 });
    }, actions);
    btn('Ôn điểm yếu', 'gbtn', () => {
      sfx('click');
      const pool = shuffle(weakCases(8));
      if (!pool.length) { UI.toast('Chưa có dữ liệu lỗi — hãy luyện vài ca trước', ''); return; }
      m.close();
      UI.toast('Ôn ' + pool.length + ' ca hay sai', 'good');
      sessionLoop(pool, 0, { n: 0, pts: 0, best: 0 });
    }, actions);
    btn('Một ca ngẫu nhiên', 'gbtn', () => {
      sfx('click');
      const f = { brand: brandSel.value, fam: famSel.value, modelQ: modelIn.value, diffMin: +diffMin.value, diffMax: +diffMax.value };
      const pool = filterCases(f);
      if (!pool.length) { UI.toast('Không có ca khớp', 'bad'); return; }
      m.close();
      runCase(pick(pool));
    }, actions);
    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
    btn('Đóng', 'gbtn ghost', () => m.close(), m.foot);
  }

  KG.train = { open: openMenu, record, filterCases, weakCases, data };
  KG.training = KG.train;
})();