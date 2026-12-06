/* Kuro PC World - game UI: bar, modals, shop, quests, menu, summary, dialogs, floaters */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const D = KG.data;
  const AU = window.KuroAudio;
  const SP = window.KuroSprites;

  const h = (tag, cls, text, parent) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  };
  const btn = (label, cls, fn, parent) => {
    const b = h('button', cls || 'gbtn', label, parent); b.type = 'button';
    if (fn) b.addEventListener('click', (e) => { e.stopPropagation(); fn(e); });
    return b;
  };
  KG.h = h; KG.btn = btn;
  let gesture = false;
  ['pointerdown', 'keydown', 'touchstart'].forEach((e) => window.addEventListener(e, () => { gesture = true; }, { capture: true, passive: true }));
  const sfx = (n) => { if (gesture && AU && AU.sfx && AU.sfx.play) AU.sfx.play(n); };
  KG.sfx = sfx;

  const UI = (KG.ui = { app: null, modals: [] });
  KG.modalCount = 0;
  KG.userPaused = false;
  KG.speed = 1;
  KG.isPaused = () => !KG.active || KG.userPaused || KG.modalCount > 0;

  const AV = { kuro: 'kuro', yuki: 'yuki' };
  function avatar(who, parent) {
    const a = h('div', 'gm-av', null, parent);
    if (AV[who] && SP && SP.iconUrls) {
      const img = h('img', null, null, a); img.alt = who;
      const urls = SP.iconUrls(who);
      let i = 0; img.onerror = () => { i++; if (i < urls.length) img.src = urls[i]; };
      img.src = urls[0];
      a.style.setProperty('--c', who === 'kuro' ? '#ff4da6' : '#7cc8ff');
    } else {
      a.textContent = who === 'mochi' ? 'M' : 'O'; a.classList.add('txt');
      a.style.setProperty('--c', who === 'mochi' ? '#ffb86b' : '#9d8bff');
    }
    return a;
  }
  UI.avatar = avatar;
  const NAME = { kuro: 'Kuro-chan', yuki: 'Yuki', mochi: 'Mochi', you: 'Onii-sama', self: 'Onii-sama' };
  KG.workerName = (w) => NAME[w] || w;

  /* ---------- modal stack ---------- */
  UI.modal = function (o) {
    o = o || {};
    const host = document.getElementById('gmodal');
    const ov = h('div', 'gm-ov' + (o.cls ? ' ' + o.cls : ''), null, host);
    const card = h('div', 'gm-card', null, ov);
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true');
    if (o.accent) card.style.setProperty('--c', o.accent);
    const head = h('div', 'gm-head', null, card);
    h('div', 'gm-title', o.title || '', head);
    let closeBtn = null;
    const api = { el: ov, card, body: null, foot: null, closed: false, head };
    api.close = (reason) => {
      if (api.closed) return;
      api.closed = true;
      ov.remove();
      UI.modals = UI.modals.filter((m) => m !== api);
      KG.modalCount = UI.modals.length;
      host.hidden = !UI.modals.length;
      if (o.onClose) o.onClose(reason);
      KG.emit('modal-close', api);
    };
    if (o.closable !== false) {
      closeBtn = h('button', 'gm-x', '×', head); closeBtn.type = 'button'; closeBtn.setAttribute('aria-label', 'Đóng');
      closeBtn.addEventListener('click', () => { sfx('click'); api.close('x'); });
      ov.addEventListener('pointerdown', (e) => { if (e.target === ov && o.dismiss !== false) { api.close('bg'); } });
    }
    api.body = h('div', 'gm-body', null, card);
    api.foot = h('div', 'gm-foot', null, card);
    UI.modals.push(api);
    KG.modalCount = UI.modals.length;
    host.hidden = false;
    return api;
  };
  UI.closeAll = () => { UI.modals.slice().forEach((m) => m.close('all')); };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && UI.modals.length) { const m = UI.modals[UI.modals.length - 1]; if (m.card.querySelector('.gm-x')) m.close('esc'); }
  });

  UI.confirm = function (text, yes, opts) {
    opts = opts || {};
    const m = UI.modal({ title: opts.title || 'Xác nhận', cls: 'small' });
    h('p', 'gm-p', text, m.body);
    btn('Huỷ', 'gbtn ghost', () => m.close(), m.foot);
    btn(opts.yesLabel || 'Đồng ý', 'gbtn danger', () => { m.close(); yes(); }, m.foot);
    return m;
  };

  /* ---------- toasts and floaters ---------- */
  UI.toast = function (text, kind, ms) {
    const host = document.getElementById('gtoasts');
    if (!host) return;
    const t = h('div', 'gtoast ' + (kind || ''), text, host);
    while (host.children.length > 3) host.firstChild.remove();
    const life = ms || 2600;
    setTimeout(() => t.classList.add('out'), life);
    setTimeout(() => t.remove(), life + 600);
  };
  UI.floater = function (text, wx, wy, cls) {
    const a = UI.app; if (!a) return;
    const s = a.toScreen(wx, wy);
    const f = h('div', 'gfloat ' + (cls || ''), text, a.bubblesEl);
    f.style.left = Math.round(s[0]) + 'px'; f.style.top = Math.round(s[1]) + 'px';
    setTimeout(() => f.remove(), 1700);
  };

  /* ---------- dialogs (story / tutorial / events) ---------- */
  UI.dialog = function (lines, opts, done) {
    opts = opts || {};
    let i = 0;
    const m = UI.modal({ title: opts.title || '', cls: 'story', closable: false, accent: '#ff4da6' });
    const row = h('div', 'st-row', null, m.body);
    const av = h('div', 'st-av', null, row);
    const bubble = h('div', 'st-bubble', null, row);
    const who = h('b', null, '', bubble), tx = h('p', null, '', bubble);
    const dots = h('div', 'st-dots', null, m.foot);
    const skip = opts.skip === false ? null : btn('Bỏ qua', 'gbtn ghost', () => { m.close(); if (done) done(true); }, m.foot);
    const next = btn('Tiếp', 'gbtn primary', () => { sfx('click'); i++; show(); }, m.foot);
    function show() {
      if (i >= lines.length) { m.close(); if (done) done(false); return; }
      const L = lines[i];
      av.textContent = '';
      avatar(L.who, av);
      who.textContent = NAME[L.who] || L.who;
      bubble.style.setProperty('--c', L.who === 'kuro' ? '#ff4da6' : L.who === 'yuki' ? '#7cc8ff' : '#9d8bff');
      tx.textContent = L.t;
      next.textContent = i === lines.length - 1 ? (opts.last || 'Xong') : 'Tiếp';
      dots.textContent = (i + 1) + ' / ' + lines.length;
    }
    show();
    return m;
  };

  UI.eventDialog = function (ev, done) {
    const m = UI.modal({ title: ev.title, cls: 'story', closable: false, accent: '#ffd36b' });
    const row = h('div', 'st-row', null, m.body);
    avatar(ev.who, h('div', 'st-av', null, row));
    const bubble = h('div', 'st-bubble', null, row);
    bubble.style.setProperty('--c', ev.who === 'kuro' ? '#ff4da6' : '#7cc8ff');
    h('b', null, NAME[ev.who], bubble); h('p', null, ev.text, bubble);
    const choices = h('div', 'st-choices', null, m.foot);
    ev.choices.forEach((c) => {
      const ok = !c.needMoney || KG.S.money >= c.needMoney;
      const b = btn(c.label, 'gbtn' + (ok ? '' : ' off'), () => {
        if (!ok) { sfx('error'); return; }
        sfx('click');
        choices.remove();
        h('p', 'st-result', c.result, m.body);
        btn('OK', 'gbtn primary', () => { m.close(); done(c); }, m.foot);
      }, choices);
      if (!ok) b.title = 'Không đủ tiền';
    });
    return m;
  };

  /* ---------- game bar ---------- */
  let bar = null, barEls = {};
  UI.buildBar = function () {
    bar = document.getElementById('gbar');
    bar.textContent = '';
    const stats = h('div', 'gb-row stats', null, bar);
    const day = h('div', 'gb-day', null, stats);
    barEls.dn = h('span', 'gb-dn', 'Ngày 1', day);
    barEls.clock = h('b', 'gb-clock', '08:00', day);
    barEls.phase = h('span', 'gb-phase', '', day);
    const pr = h('div', 'gb-prog', null, day); barEls.prog = h('i', null, null, pr);
    const money = h('div', 'gb-money', null, stats);
    h('span', 'gb-lbl', 'Tiền', money);
    barEls.money = h('b', null, '0đ', money);
    const rep = h('div', 'gb-rep', null, stats);
    h('span', 'gb-lbl', 'Danh tiếng', rep);
    barEls.rep = h('b', 'gb-stars', '', rep);
    const btns = h('div', 'gb-row btns', null, bar);
    barEls.pause = btn('Tạm nghỉ', 'gbtn sm', () => { UI.togglePause(); }, btns);
    UI.longPress(barEls.clock, () => UI.debugPanel());
    barEls.shop = btn('Nâng cấp tiệm', 'gbtn sm accent', () => { sfx('click'); UI.shop(); }, btns);
    barEls.quest = btn('Nhiệm vụ', 'gbtn sm', () => { sfx('click'); UI.quests(); }, btns);
    barEls.menu = btn('Menu', 'gbtn sm', () => { sfx('click'); UI.menu(); }, btns);
    barEls.buffs = h('div', 'gb-buffs', null, bar);
  };
  UI.togglePause = function () {
    KG.userPaused = !KG.userPaused; sfx('click');
    UI.updateBar(true);
    UI.toast(KG.userPaused ? 'Tạm nghỉ: khách chưa vào và đồng hồ kiên nhẫn dừng (việc đang làm vẫn chạy theo giờ thật)' : 'Mở lại, đón khách tiếp', '');
  };
  UI.longPress = function (el, fn) {
    let t = 0, moved = false;
    const clear = () => { clearTimeout(t); t = 0; };
    el.addEventListener('pointerdown', (e) => { moved = false; clear(); t = setTimeout(() => { t = 0; fn(); }, 700); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => el.addEventListener(ev, clear));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  };
  const BUFF_VN = { fast: 'Hăng hái +35%', slow: 'Chập chờn -30%', rush: 'Khách đổ về', rich: 'Tiền công +20%' };
  let lastBar = '';
  UI.updateBar = function (force) {
    if (!bar) return;
    const S = KG.S, f = KG.flow;
    const barEl = bar;
    const sg = KG.saigon();
    const clock = KG.fmtClock(sg.min);
    const open = f && f.phase !== 'closed';
    const span = D.DAY.close - D.DAY.open;
    const prog = sg.min < D.DAY.open ? 0 : Math.min(1, (sg.min - D.DAY.open) / span);
    const buffs = KG.buffList().map((b) => BUFF_VN[b] || b).join(' · ');
    const dbg = KG.debugTime ? ' · DEBUG x' + (KG.timeSpeed() % 1 ? KG.timeSpeed().toFixed(1) : KG.timeSpeed()) : '';
    const phase = (!f ? '' : f.phase === 'open' ? 'Đang mở cửa' : f.phase === 'closing' ? 'Sắp đóng cửa' : sg.min < D.DAY.open ? 'Cửa hàng đóng cửa · mở ' + KG.fmtClock(D.DAY.open) : 'Cửa hàng đóng cửa · mở ' + KG.fmtClock(D.DAY.open) + ' mai') + dbg;
    const key = [S.day, clock.slice(0, 5) + Math.floor(sg.s / 15), Math.round(S.money), Math.round(S.rep * 10), KG.userPaused, phase, buffs, Math.round(prog * 200)].join('|');
    if (!force && key === lastBar) return;
    lastBar = key;
    barEls.dn.textContent = 'Ngày ' + sg.d + '/' + sg.mo;
    barEls.clock.textContent = clock;
    barEl.classList.toggle('closed', !open);
    barEls.phase.textContent = phase;
    barEls.prog.style.width = (prog * 100).toFixed(1) + '%';
    barEls.money.textContent = KG.fmt(S.money);
    barEls.rep.textContent = '';
    const st = KG.repStars();
    for (let i = 0; i < 5; i++) { const s = h('i', i + 1 <= Math.floor(st) ? 'on' : i < st ? 'half' : '', '★', barEls.rep); }
    barEls.pause.textContent = KG.userPaused ? 'Tiếp tục' : 'Tạm nghỉ';
    barEls.pause.classList.toggle('on', KG.userPaused);
    barEls.buffs.textContent = buffs;
    barEls.buffs.hidden = !buffs;
    const dq = KG.dailyList().filter((q) => q.done).length;
    barEls.quest.textContent = 'Nhiệm vụ ' + dq + '/3';
  };

  /* ---------- shop (nâng cấp tiệm) ---------- */
  UI.shop = function () {
    const S = KG.S;
    const SH = KG.shop;
    const legacyCat = 'Kinh doanh & nhân sự';
    const cats = SH ? SH.CATS.concat([legacyCat]) : [];
    let cur = UI.shopCat && cats.indexOf(UI.shopCat) >= 0 ? UI.shopCat : (cats[0] || legacyCat);
    const m = UI.modal({ title: 'Nâng cấp tiệm', cls: 'shop', accent: '#ffd36b' });
    const money = h('div', 'sh-money', null, m.body);
    const tabs = h('div', 'sh-tabs', null, m.body);
    const list = h('div', 'sh-list', null, m.body);
    function thumbEl(item, parent) {
      const wrap = h('div', 'sh-thumb', null, parent);
      const cv = h('canvas', null, null, wrap);
      cv.width = 72; cv.height = 72;
      if (SH && SH.drawThumb) SH.drawThumb(cv, item);
      return wrap;
    }
    function render() {
      money.textContent = '';
      h('span', null, 'Tiền', money); h('b', null, KG.fmt(S.money), money);
      h('span', null, ' · ★ ' + S.rep.toFixed(0), money);
      tabs.textContent = '';
      cats.forEach((c) => {
        let left = 0;
        if (c === legacyCat) left = D.UPGRADES.filter((u) => !S.upg[u.id]).length;
        else if (SH) left = SH.itemsInCat(c).filter((u) => SH.canBuy(u).ok).length;
        const b = btn(c + (left ? '' : ' ✓'), 'sh-tab' + (c === cur ? ' on' : ''), () => { cur = c; UI.shopCat = c; sfx('click'); render(); }, tabs);
        if (left) h('i', 'sh-n', String(left), b);
      });
      list.textContent = '';
      const items = cur === legacyCat ? null : (SH ? SH.itemsInCat(cur) : []);
      if (cur === legacyCat) {
        D.UPGRADES.forEach((u) => {
          const owned = !!S.upg[u.id];
          const missing = (u.req || []).filter((r) => !S.upg[r]).map((r) => D.UPGRADES.find((x) => x.id === r).name);
          const locked = !owned && missing.length > 0;
          const afford = S.money >= u.cost;
          const card = h('div', 'sh-card' + (owned ? ' owned' : '') + (locked ? ' locked' : ''), null, list);
          h('div', 'sh-ic', u.icon, card);
          const mid = h('div', 'sh-mid', null, card);
          h('b', null, u.name, mid); h('span', null, u.desc, mid);
          const fxL = SH && SH.effectLabel ? SH.effectLabel(u.fx) : '';
          if (fxL) h('em', 'sh-fx', fxL, mid);
          if (locked) h('em', null, 'Cần: ' + missing.join(', '), mid);
          const right = h('div', 'sh-act', null, card);
          if (owned) h('span', 'sh-own', 'Đã mua', right);
          else {
            h('b', 'sh-cost' + (afford ? '' : ' no'), KG.fmt(u.cost), right);
            btn(locked ? 'Khoá' : 'Mua', 'gbtn sm' + (afford && !locked ? ' primary' : ' off'), () => {
              if (locked || !afford) { sfx('error'); return; }
              if (KG.buyUpgrade(u.id)) { sfx('buy'); UI.toast('Đã mua: ' + u.name, 'good'); UI.updateBar(true); render(); }
            }, right);
          }
        });
        return;
      }
      (items || []).forEach((u) => {
        const chk = SH.canBuy(u);
        const owned = u.kind === 'tier' ? SH.tier(u.track) >= u.tier : SH.ownedDecor(u.id);
        const card = h('div', 'sh-card' + (owned ? ' owned' : '') + (!chk.ok && !owned ? ' locked' : ''), null, list);
        thumbEl(u, card);
        const mid = h('div', 'sh-mid', null, card);
        h('b', null, (u.tier ? 'Cấp ' + u.tier + ' · ' : '') + u.name, mid);
        h('span', null, u.desc, mid);
        const fxL = SH.effectLabel(u.fx);
        if (fxL) h('em', 'sh-fx', fxL, mid);
        if (u.rep) h('em', null, 'Cần danh tiếng ≥ ' + u.rep, mid);
        if (!owned && !chk.ok && chk.why) h('em', null, chk.why, mid);
        const right = h('div', 'sh-act', null, card);
        if (owned && u.kind === 'decor') {
          const sh = SH.shopState();
          const off = !!sh.decor[u.slot + '_off'];
          h('span', 'sh-own', off ? 'Đang tắt' : 'Đang bật', right);
          btn(off ? 'Bật' : 'Tắt', 'gbtn sm', () => { SH.toggleDecor(u.slot); sfx('click'); render(); }, right);
        } else if (owned) h('span', 'sh-own', 'Đã có', right);
        else {
          h('b', 'sh-cost' + (chk.ok ? '' : ' no'), KG.fmt(u.cost), right);
          btn('Mua', 'gbtn sm' + (chk.ok ? ' primary' : ' off'), () => {
            if (!chk.ok) { sfx('error'); UI.toast(chk.why, 'bad'); return; }
            if (SH.buy(u.id)) { sfx('buy'); UI.toast('Đã nâng cấp: ' + u.name, 'good'); KG.emit('shop-bought', u); UI.updateBar(true); render(); }
          }, right);
        }
      });
    }
    render();
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
    return m;
  };

  /* ---------- quests, achievements, staff ---------- */
  UI.quests = function (tab) {
    const S = KG.S;
    let cur = tab || 'daily';
    const m = UI.modal({ title: 'Nhiệm vụ & hồ sơ', cls: 'quests', accent: '#7dffb0' });
    const tabs = h('div', 'sh-tabs', null, m.body);
    const list = h('div', 'qs-list', null, m.body);
    function render() {
      tabs.textContent = '';
      [['daily', 'Hôm nay'], ['ach', 'Thành tựu'], ['staff', 'Nhân viên']].forEach(([id, l]) => btn(l, 'sh-tab' + (id === cur ? ' on' : ''), () => { cur = id; sfx('click'); render(); }, tabs));
      list.textContent = '';
      if (cur === 'daily') {
        h('p', 'gm-p small', 'Nhiệm vụ làm mới lúc 00:00 giờ Việt Nam. Hoàn thành sẽ tự nhận thưởng.', list);
        KG.dailyList().forEach((q) => {
          const c = h('div', 'qs-card' + (q.done ? ' done' : ''), null, list);
          const t = h('div', 'qs-t', null, c);
          h('b', null, q.text, t); h('span', null, 'Thưởng ' + KG.fmt(q.reward), t);
          const pb = h('div', 'qs-bar', null, c); h('i', null, null, pb).style.width = Math.min(100, q.n / q.nTarget * 100) + '%';
          h('span', 'qs-n', q.done ? 'Xong' : q.n + '/' + q.nTarget, c);
        });
        h('p', 'gm-p small', 'Đăng nhập liên tiếp: ' + S.login.streak + ' ngày (thưởng tăng dần, tối đa 8 ngày).', list);
      } else if (cur === 'ach') {
        D.ACHIEVEMENTS.forEach((a) => {
          const done = !!S.ach[a.id], pr = KG.achProgress(a);
          const c = h('div', 'qs-card' + (done ? ' done' : ''), null, list);
          const t = h('div', 'qs-t', null, c);
          h('b', null, a.name, t);
          h('span', null, 'Thưởng ' + (a.reward.money ? KG.fmt(a.reward.money) : '') + (a.reward.rep ? ' · +' + a.reward.rep + ' danh tiếng' : ''), t);
          const pb = h('div', 'qs-bar', null, c); h('i', null, null, pb).style.width = Math.min(100, pr / a.n * 100) + '%';
          h('span', 'qs-n', done ? 'Đạt' : (a.n >= 1e6 ? KG.fmtShort(pr) + '/' + KG.fmtShort(a.n) : pr + '/' + a.n), c);
        });
      } else {
        staffList(list);
      }
    }
    render();
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
    return m;
  };
  function staffList(list) {
    const S = KG.S;
    const info = {
      kuro: ['Kuro-chan', 'Chuyên sửa chữa. Hơi nóng tính nhưng làm rất tỉ mỉ.', ['repair', 'clean']],
      yuki: ['Yuki', 'Chuyên ráp PC, RGB và itasha. Điềm đạm, gu thẩm mỹ cao.', ['build', 'upgrade']],
      mochi: ['Mochi', S.upg.hire_mochi ? 'Thu ngân, bán phụ kiện nhanh.' : 'Chưa thuê - mua trong Cửa hàng > Nhân sự.', ['accessory']],
      self: ['Onii-sama', 'Tự tay làm qua mini-game. Cấp càng cao càng có lợi thế.', ['repair']]
    };
    ['kuro', 'yuki', 'mochi', 'self'].forEach((w) => {
      const x = S.xp[w], need = KG.xpNeed(x.lvl);
      const c = h('div', 'qs-card staff' + (w === 'mochi' && !S.upg.hire_mochi ? ' locked' : ''), null, list);
      avatar(w === 'self' ? 'you' : w, c);
      const t = h('div', 'qs-t', null, c);
      h('b', null, info[w][0] + ' · Cấp ' + x.lvl + (x.lvl >= 12 ? ' (tối đa)' : ''), t);
      h('span', null, info[w][1], t);
      const kind = info[w][2][0];
      if (w !== 'self') h('span', 'st-stats', 'Tốc độ x' + KG.speedOf(w, kind).toFixed(2) + ' · Cơ hội 3 sao ' + Math.round(KG.starChance(w, kind, 1) * 100) + '%', t);
      else h('span', 'st-stats', 'Lượt xét nghiệm miễn phí: ' + (3 + Math.floor(x.lvl / 3)) + ' · Vùng vàng rộng +' + Math.min(36, x.lvl * 3) + '%', t);
      const pb = h('div', 'qs-bar', null, c); h('i', null, null, pb).style.width = (x.lvl >= 12 ? 100 : x.xp / need * 100) + '%';
      h('span', 'qs-n', x.lvl >= 12 ? 'MAX' : x.xp + '/' + need + ' XP', c);
    });
  }

  /* ---------- menu / save / how to play ---------- */
  UI.menu = function () {
    const m = UI.modal({ title: 'Menu', cls: 'menu', accent: '#9d8bff' });
    const grid = h('div', 'mn-grid', null, m.body);
    const mute = btn('', 'gbtn', () => { AU.setMuted(!AU.isMuted()); sfx('click'); refresh(); }, grid);
    const refresh = () => { mute.textContent = AU.isMuted() ? 'Âm thanh: TẮT' : 'Âm thanh: BẬT'; };
    refresh();
    btn('Nâng cấp tiệm', 'gbtn accent', () => { m.close(); UI.shop(); }, grid);
    btn('Sổ tay sửa máy', 'gbtn', () => { m.close(); KG.mg.casebook(); }, grid);
    btn('Sổ tay kỹ thuật', 'gbtn', () => { m.close(); KG.mg.handbook(); }, grid);
    btn('Dán KuroCheck', 'gbtn', () => { m.close(); if (KG.kurocheck) KG.kurocheck.open(); }, grid);
    btn('Luyện nghề', 'gbtn', () => { m.close(); if (KG.train) KG.train.open(); else UI.practice(); }, grid);
    btn('Luyện tập (mini-game)', 'gbtn', () => { m.close(); UI.practice(); }, grid);
    btn('Hướng dẫn', 'gbtn', () => { m.close(); KG.flow.tutorial(true); }, grid);
    btn('Cách chơi', 'gbtn', () => { UI.howto(); }, grid);
    btn('Máy phát nhạc', 'gbtn', () => { m.close(); document.getElementById('musicBtn').click(); }, grid);
    if (KG.seasons) {
      h('h4', null, 'Trang trí mùa', m.body);
      const dec = h('div', 'mn-grid', null, m.body);
      const cur = KG.seasons.current();
      KG.seasons.IDS.forEach((id) => {
        btn(KG.seasons.LABELS[id] + (cur === id ? ' ✓' : ''), 'gbtn' + (cur === id ? ' primary' : ''), () => {
          KG.seasons.setManual(id === 'default' ? null : id);
          UI.toast('Chủ đề: ' + KG.seasons.LABELS[KG.seasons.current()], 'good');
          sfx('click');
        }, dec);
      });
      h('p', 'gm-p small', 'Tự động theo ngày (giờ Sài Gòn) nếu chọn Mặc định.', m.body);
    }
    h('h4', null, 'Lưu / tải', m.body);
    h('p', 'gm-p small', 'Game tự lưu trong trình duyệt. Dùng mã lưu để chuyển sang thiết bị khác.', m.body);
    const row = h('div', 'mn-grid', null, m.body);
    const area = h('textarea', 'mn-code', null, m.body); area.rows = 3; area.placeholder = 'Mã lưu hiện ra ở đây, hoặc dán mã để nhập...'; area.spellcheck = false;
    btn('Xuất mã lưu', 'gbtn', () => {
      area.value = KG.exportCode(); area.select();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(area.value).then(() => UI.toast('Đã chép mã lưu', 'good'), () => {});
      sfx('click');
    }, row);
    btn('Nhập mã lưu', 'gbtn', () => {
      try {
        const val = area.value;
        UI.confirm('Nhập mã sẽ ghi đè tiến trình hiện tại. Tiếp tục?', () => {
          try { KG.importCode(val); UI.closeAll(); KG.flow.afterReset(); UI.toast('Đã nhập tiến trình', 'good'); } catch (e) { UI.toast(e.message, 'bad'); sfx('error'); }
        }, { title: 'Nhập mã lưu', yesLabel: 'Ghi đè' });
      } catch (e) { UI.toast(e.message, 'bad'); }
    }, row);
    h('h4', null, 'Làm lại từ đầu', m.body);
    btn('Xoá dữ liệu & chơi lại', 'gbtn danger', () => {
      UI.confirm('Xoá toàn bộ tiến trình (tiền, nâng cấp, thành tựu)? Không thể hoàn tác.', () => {
        KG.reset(); UI.closeAll(); KG.flow.afterReset(); UI.toast('Đã đặt lại trò chơi', 'good');
      }, { title: 'Reset trò chơi', yesLabel: 'Xoá hết' });
    }, m.body);
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
  };
  UI.howto = function () {
    const m = UI.modal({ title: 'Cách chơi', cls: 'menu' });
    const tips = [
      ['Khách hàng', 'Khách bước vào có bóng thoại yêu cầu và thanh kiên nhẫn. Chạm vào khách để nhận việc.'],
      ['Giao việc', 'Chọn Kuro (sửa chữa), Yuki (ráp PC, RGB, itasha), Mochi (bán phụ kiện, sau khi thuê) hoặc tự tay Onii-sama.'],
      ['Mini-game', 'Sửa máy: chọn phép thử để chẩn đoán rồi chọn cách sửa. Ráp PC: chọn linh kiện hợp socket, nguồn, case và ngân sách. Vệ sinh: chạm bụi / bấm đúng nhịp.'],
      ['Tiền & danh tiếng', 'Việc 3 sao trả nhiều hơn và có tiền boa. Khách bỏ về làm giảm danh tiếng.'],
      ['Nâng cấp', 'Dùng nút Cửa hàng: thêm bàn, dụng cụ, kho linh kiện, trang trí, nhân sự. Tiệm sẽ thay đổi thật.'],
      ['Giờ thật', 'Tiệm chạy theo giờ Việt Nam: mở 08:00 - 21:30, đông khách buổi trưa và tối. Việc giao cho Kuro/Yuki mất vài phút thật và vẫn hoàn thành khi anh đóng trang; mở lại sẽ có bản tin "Trong lúc anh vắng mặt". Ban đêm tiệm đóng cửa: anh vẫn mua nâng cấp và luyện tập được.'],
      ['Điều khiển', 'Kéo / chụm tay để di chuyển và thu phóng. Nút Tạm nghỉ dừng khách đến và đồng hồ kiên nhẫn; chuyển sang "Trạng thái thật" bất cứ lúc nào.']
    ];
    tips.forEach((t) => { const c = h('div', 'qs-card', null, m.body); const x = h('div', 'qs-t', null, c); h('b', null, t[0], x); h('span', null, t[1], x); });
    btn('Đã hiểu', 'gbtn primary', () => m.close(), m.foot);
  };

  /* ---------- day summary ---------- */
  UI.summary = function (rep, next) {
    const S = KG.S;
    const m = UI.modal({ title: 'Tổng kết ngày ' + (rep.date || rep.day), cls: 'summary', closable: false, accent: '#ff4da6' });
    const big = h('div', 'su-big', null, m.body);
    h('span', null, rep.late ? 'Doanh thu (khi đóng cửa)' : 'Doanh thu hôm nay', big); h('b', null, KG.fmt(rep.revenue), big);
    const g = h('div', 'su-grid', null, m.body);
    const cell = (l, v) => { const c = h('div', 'su-cell', null, g); h('span', null, l, c); h('b', null, v, c); };
    if (rep.overhead) cell('Chi phí cố định (thuê, điện' + (KG.has('hire_mochi') ? ', lương' : '') + ')', '-' + KG.fmt(rep.overhead));
    if (rep.net != null && rep.overhead) cell('Thu về sau chi phí', KG.fmt(rep.net));
    cell('Khách phục vụ', String(rep.served));
    cell('Khách bỏ về', String(rep.lost));
    cell('Đánh giá TB', rep.avg ? rep.avg.toFixed(1) + ' ★' : '—');
    cell('Danh tiếng', (rep.repDelta >= 0 ? '+' : '') + rep.repDelta.toFixed(1) + ' (' + S.rep.toFixed(0) + '/100)');
    cell('Tổng tiền', KG.fmt(S.money));
    cell('Nhiệm vụ xong', rep.questsDone + '/3');
    if (rep.streak) cell('Đăng nhập liên tiếp', rep.streak + ' ngày');
    if (rep.best) {
      const b = h('div', 'su-best', null, m.body);
      h('span', null, 'Khoảnh khắc tuyệt nhất', b); h('b', null, rep.best.text, b); h('em', null, '+' + KG.fmt(rep.best.amount), b);
    }
    if (rep.ach.length) {
      const a = h('div', 'su-best ach', null, m.body);
      h('span', null, 'Thành tựu mới', a);
      rep.ach.forEach((x) => h('b', null, x, a));
    }
    if (rep.levels.length) {
      const a = h('div', 'su-best ach', null, m.body);
      h('span', null, 'Lên cấp', a);
      rep.levels.forEach((x) => h('b', null, x, a));
    }
    h('h4', null, 'Đánh giá của khách', m.body);
    const rv = h('div', 'su-reviews', null, m.body);
    if (!rep.reviews.length) h('p', 'gm-p small', 'Hôm nay chưa có đánh giá nào.', rv);
    rep.reviews.slice(0, 4).forEach((r) => {
      const c = h('div', 'su-rv', null, rv);
      h('b', null, r.name + ' ' + KG.stars(r.rating), c); h('span', null, '"' + r.text + '"', c);
    });
    btn('Cửa hàng', 'gbtn', () => { UI.shop(); }, m.foot);
    btn('Tuyệt!', 'gbtn primary', () => { m.close(); next(); }, m.foot);
    return m;
  };

  /* ---------- away summary ---------- */
  UI.awaySummary = function (log, next) {
    const m = UI.modal({ title: 'Trong lúc anh vắng mặt...', cls: 'summary away', closable: false, accent: '#3de8ff' });
    h('p', 'gm-p', 'Anh đã rời tiệm khoảng ' + KG.fmtDur((log.to - log.from) / 1000) + '. Kuro và Yuki vẫn làm việc theo giờ thật.', m.body);
    const big = h('div', 'su-big', null, m.body);
    h('span', null, 'Tiền kiếm được', big); h('b', null, '+' + KG.fmt(log.money), big);
    const g = h('div', 'su-grid', null, m.body);
    const cell = (l, v) => { const c = h('div', 'su-cell', null, g); h('span', null, l, c); h('b', null, v, c); };
    cell('Việc hoàn thành', String(log.jobs.length));
    cell('Khách ghé nhưng không ai tiếp', String(log.missed));
    if (log.repLoss) cell('Danh tiếng', '-' + log.repLoss.toFixed(1));
    if (log.levels.length) cell('Lên cấp', log.levels.join(', '));
    if (log.jobs.length) {
      h('h4', null, 'Việc đã xong', m.body);
      const rv = h('div', 'su-reviews', null, m.body);
      log.jobs.slice(0, 8).forEach((j) => {
        const c = h('div', 'su-rv', null, rv);
        h('b', null, (j.who === 'self' ? 'Onii-sama' : KG.workerName(j.who)) + ' · ' + j.title + ' ' + KG.stars(j.stars), c);
        h('span', null, j.name + ' trả ' + KG.fmt(j.money) + ' · đánh giá ' + j.rating + '★', c);
      });
      if (log.jobs.length > 8) h('p', 'gm-p small', '... và ' + (log.jobs.length - 8) + ' việc khác.', rv);
    } else h('p', 'gm-p small', 'Không có việc nào hoàn thành. Lần sau hãy giao việc trước khi đi nhé!', m.body);
    btn('Cảm ơn Kuro, Yuki!', 'gbtn primary', () => { m.close(); if (next) next(); }, m.foot);
    return m;
  };

  /* ---------- debug time panel (long-press the clock) ---------- */
  UI.debugPanel = function () {
    sfx('click');
    const m = UI.modal({ title: 'Thời gian (chỉ để thử nghiệm)', cls: 'menu', accent: '#ff9d3d' });
    h('p', 'gm-p small', 'Bật tăng tốc hoặc nhảy giờ sẽ lưu vào bản lưu riêng (kuro-game-v1-dbg), không ảnh hưởng tiến trình thật. Tải lại trang để về giờ thật. Cũng dùng được ?speed=60 và ?at=12:30 trên URL.', m.body);
    h('h4', null, 'Tốc độ thời gian', m.body);
    const g = h('div', 'mn-grid', null, m.body);
    [1, 10, 60, 300, 1200].forEach((n) => btn('x' + n, 'gbtn' + (KG.timeSpeed() === n ? ' primary' : ''), () => { KG.setSpeed(n); UI.updateBar(true); m.close(); UI.toast('Tốc độ thời gian x' + n, ''); }, g));
    h('h4', null, 'Nhảy thời gian (tính như vắng mặt)', m.body);
    const g2 = h('div', 'mn-grid', null, m.body);
    [['+10 phút', 10], ['+1 giờ', 60], ['+4 giờ', 240], ['Đến 21:25', -1], ['Đến 07:55', -2]].forEach(([l, v]) => btn(l, 'gbtn', () => {
      let mins = v;
      if (v < 0) { const cur = KG.saigon().min; const target = v === -1 ? 21 * 60 + 25 : 7 * 60 + 55; mins = target - cur; if (mins <= 0) mins += 1440; }
      KG.debugTime = true; m.close(); KG.skipTime(mins);
    }, g2));
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
  };

  /* ---------- practice mini-games (always available, no money) ---------- */
  UI.practice = function () {
    const m = UI.modal({ title: 'Luyện tập mini-game', cls: 'menu', accent: '#3de8ff' });
    h('p', 'gm-p small', 'Luyện tay khi tiệm đóng cửa hoặc lúc rảnh. Không tốn thời gian của khách và không tính tiền; mỗi ngày nhận tối đa 6 điểm kinh nghiệm cho Onii-sama.', m.body);
    const list = [['repair', 'Sửa máy'], ['clean', 'Vệ sinh máy'], ['accessory', 'Bán phụ kiện'], ['build', 'Ráp PC'], ['upgrade', 'Nâng cấp PC']];
    const g = h('div', 'mn-grid', null, m.body);
    list.forEach(([t, l]) => btn(l, 'gbtn', () => { m.close(); KG.flow.practiceRun(t); }, g));
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
  };

  /* ---------- init ---------- */
  UI.init = function (app) {
    UI.app = app;
    UI.buildBar();
    UI.updateBar(true);
  };
})();
