/* Panels for the shop-city layer. Short labels only. */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const UI = KG.ui;
  const h = KG.h, btn = KG.btn;

  function barEl() {
    let el = document.getElementById('citybar');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'citybar';
    el.className = 'citybar';
    el.hidden = true;
    document.body.appendChild(el);
    return el;
  }
  function chip(label, on, fn, parent) {
    const b = btn(label, 'city-b' + (on ? ' on' : ''), fn, parent);
    return b;
  }

  function paintBar() {
    const el = barEl();
    const C = KG.city;
    el.hidden = !(C && C.edit.on && KG.active);
    if (el.hidden) return;
    el.textContent = '';
    const sc = document.createElement('div');
    sc.className = 'city-scroll';
    el.appendChild(sc);
    C.CATALOG.forEach((d) => {
      const locked = d.lvl > C.level();
      const b = chip(d.name, C.edit.arm === d.id, () => {
        if (locked) return;
        C.edit.arm = C.edit.arm === d.id ? null : d.id;
        C.edit.rot = 0;
        paintBar();
      }, sc);
      if (locked) b.disabled = true;
    });
    const tools = document.createElement('div');
    tools.className = 'city-tools';
    el.appendChild(tools);
    chip('Xoay', false, () => {
      if (C.edit.sel) {
        const it = KG.S.city.layout.filter((p) => p.id === C.edit.sel)[0];
        if (it) C.move(it.id, it.x, it.y, (it.rot + 1) % 2);
      } else C.edit.rot = (C.edit.rot + 1) % 2;
    }, tools);
    chip('Bán', false, () => { if (C.edit.sel) { C.sell(C.edit.sel); C.edit.sel = null; } }, tools);
    chip('Khôi phục bố cục gốc', false, () => {
      UI.confirm('Khôi phục bố cục gốc?', () => { C.resetLayout(); C.edit.sel = null; C.edit.arm = null; }, { title: 'Bố cục', yesLabel: 'Gốc' });
    }, tools);
    chip('Xong', true, () => { C.edit.on = false; C.edit.arm = null; C.edit.ghost = null; paintBar(); }, tools);
    const meta = h('div', 'city-meta', 'Đẹp ' + C.beauty() + ' · Cấp ' + C.level(), el);
    meta.setAttribute('aria-hidden', 'true');
  }

  function openDecor() {
    if (!KG.active || !KG.city) return;
    KG.city.edit.on = true;
    KG.city.edit.arm = null;
    paintBar();
    if (KG.sfx) KG.sfx('click');
  }

  function openJobs() {
    const C = KG.city;
    let timer = 0;
    const m = UI.modal({ title: 'Việc', cls: 'city-jobs', accent: '#7dffb0', onClose: () => clearInterval(timer) });
    const host = h('div', 'city-jobs', null, m.body);
    function row(job) {
      const d = C.craft(job.kind);
      const card = h('div', 'qs-card', null, host);
      const t = h('div', 'qs-t', null, card);
      const ph = C.phase(job);
      h('b', null, d.name + (ph === 'late' ? ' · quá hạn' : ''), t);
      const pr = C.progress(job);
      h('span', null, ph === 'run' ? Math.round(pr * 100) + '%' : ph === 'late' ? 'Quá hạn' : 'Xong', t);
      const pb = h('div', 'qs-bar', null, card);
      h('i', null, null, pb).style.width = (pr * 100) + '%';
      if (ph !== 'run') btn('Nhận', 'gbtn primary', () => { C.collect(job.id); render(); }, card);
    }
    function render() {
      host.textContent = '';
      const active = KG.S.city.jobs.filter((j) => !j.done);
      active.forEach(row);
      C.CRAFTS.forEach((d) => {
        const locked = d.lvl > C.level();
        const busy = active.some((j) => j.station === d.station);
        const card = h('div', 'qs-card' + (locked ? ' locked' : ''), null, host);
        const t = h('div', 'qs-t', null, card);
        h('b', null, d.name, t);
        h('span', null, KG.fmt(d.cost) + ' · ' + Math.round(d.ms / 60000) + ' phút', t);
        const b = btn('Làm', 'gbtn' + (locked || busy ? '' : ' primary'), () => {
          const r = C.startJob(d.id);
          if (!r.ok && KG.ui) UI.toast(r.why === 'money' ? 'Thiếu tiền' : r.why === 'busy' ? 'Bàn bận' : 'Chưa mở', '');
          render();
        }, card);
        if (locked || busy) b.disabled = true;
      });
    }
    render();
    timer = setInterval(render, 500);
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
  }

  function openStaff() {
    const C = KG.city;
    const m = UI.modal({ title: 'Thuê', cls: 'small', accent: '#7cc8ff' });
    C.HIRE.forEach((d) => {
      const have = KG.S.city.hired.indexOf(d.id) >= 0;
      const card = h('div', 'qs-card', null, m.body);
      const t = h('div', 'qs-t', null, card);
      h('b', null, d.name, t);
      h('span', null, KG.fmt(d.wage), t);
      const b = btn(have ? 'Đã thuê' : 'Thuê', 'gbtn' + (have ? '' : ' primary'), () => {
        const r = C.hire(d.id);
        if (!r.ok) UI.toast(r.why === 'money' ? 'Thiếu tiền' : r.why === 'slot' ? 'Hết chỗ' : 'Chưa mở', '');
        else UI.toast(d.name, 'good');
        m.close();
        openStaff();
      }, card);
      if (have || d.lvl > C.level()) b.disabled = true;
    });
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
  }

  function openOrders() {
    const C = KG.city;
    const m = UI.modal({ title: 'Đơn', cls: 'menu', accent: '#ffd36b' });
    const pack = C.ensureOrders();
    pack.list.forEach((row) => {
      const d = C.orderDef(row.id);
      const card = h('div', 'qs-card', null, m.body);
      const t = h('div', 'qs-t', null, card);
      h('b', null, d.text, t);
      h('span', null, (row.done ? d.n : row.n) + '/' + d.n + ' · ' + KG.fmt(d.reward), t);
      if (!row.done) btn('Giao', 'gbtn primary', () => {
        const r = C.deliver(row.id);
        if (!r.ok) UI.toast('Thiếu hàng', '');
        m.close(); openOrders();
      }, card);
    });
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
  }

  function openFriends() {
    const C = KG.city;
    const m = UI.modal({ title: 'Bạn', cls: 'menu', accent: '#9d8bff' });
    C.NEIGHBORS.forEach((n) => {
      const card = h('div', 'qs-card', null, m.body);
      const t = h('div', 'qs-t', null, card);
      h('b', null, n.name, t);
      h('span', null, n.pieces.join(' · '), t);
      const acts = h('div', 'city-inline', null, card);
      btn('Xem', 'gbtn', () => {
        const v = UI.modal({ title: n.name, cls: 'small' });
        n.pieces.forEach((p) => h('div', 'qs-card', p, v.body));
        btn('Đóng', 'gbtn', () => v.close(), v.foot);
      }, acts);
      btn('Giúp', 'gbtn primary', () => {
        const r = C.help(n.id);
        UI.toast(r.ok ? '+' + KG.fmt(r.reward) : 'Rồi', r.ok ? 'good' : '');
      }, acts);
    });
    const share = h('div', 'city-share', null, m.body);
    const code = h('input', 'city-code', null, share);
    code.readOnly = true;
    code.value = C.exportLayout();
    code.setAttribute('aria-label', 'Mã');
    btn('Chép', 'gbtn', () => {
      code.select();
      try { document.execCommand('copy'); } catch (e) { /* ignore */ }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code.value);
    }, share);
    const inn = h('input', 'city-code', null, share);
    inn.placeholder = 'KUROL…';
    inn.setAttribute('aria-label', 'Nhập mã');
    btn('Nhập', 'gbtn primary', () => {
      const r = C.importLayout(inn.value);
      UI.toast(r.ok ? 'Xong' : 'Sai mã', r.ok ? 'good' : 'bad');
      if (r.ok) m.close();
    }, share);
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
  }

  function levelUp(e) {
    const m = UI.modal({ title: 'Cấp ' + e.lvl, cls: 'city-lv', accent: '#ffd36b' });
    h('div', 'lv-num', String(e.lvl), m.body);
    const chips = h('div', 'city-chips', null, m.body);
    (e.unlocks || []).forEach((name) => h('span', null, name, chips));
    btn('Tuyệt', 'gbtn primary big', () => m.close(), m.foot);
    if (KG.sfx) KG.sfx('levelup');
  }

  KG.on('city-level', levelUp);

  const UI2 = {
    openDecor: openDecor, openJobs: openJobs, openOrders: openOrders, openFriends: openFriends, paintBar: paintBar, levelUp: levelUp
  };
  UI2.openStaff = openStaff;
  KG.cityUI = UI2;

  const prevMode = KG.flow && KG.flow.setMode;
  if (prevMode && !KG.flow.__cityMode) {
    KG.flow.setMode = function () {
      const r = prevMode.apply(KG.flow, arguments);
      if (!KG.active && KG.city) {
        KG.city.edit.on = false;
        KG.city.edit.ghost = null;
        paintBar();
      }
      return r;
    };
    KG.flow.__cityMode = true;
  }

  const prevBar = UI.buildBar;
  if (prevBar && !UI.__cityBar) {
    UI.buildBar = function () {
      prevBar();
      const bar = document.getElementById('gbar');
      if (bar && !document.getElementById('cityDecorBtn')) {
        const b = btn('Trang trí', 'gbtn sm', () => openDecor(), bar);
        b.id = 'cityDecorBtn';
      }
    };
    UI.__cityBar = true;
  }
})();
