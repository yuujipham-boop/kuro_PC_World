/* Kuro PC World - game flow: modes, shop day clock, spawning, events, rain, summary, glue to app.js */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const D = KG.data;
  const { h, btn, sfx } = KG;
  const { rnd, pick, clamp } = KG;
  const UI = KG.ui, C = KG.cust, J = KG.jobs;
  const qs = new URLSearchParams(location.search);
  const testSpeed = Math.max(1, Math.min(40, parseFloat(qs.get('gspeed')) || 1));

  KG.active = false;
  const F = (KG.flow = { phase: 'idle', clock: D.DAY.open, closeT: 0, spawnT: 2, app: null, pendingVip: false, ev: null, rainFrom: -1, rainTo: -1, evAt: -1, lastEvent: '', collected: { ach: [], lv: [] } });
  KG.timeScale = () => (KG.isPaused() ? 1 : KG.speed * testSpeed);
  KG.hour = () => (KG.active ? F.clock / 60 : null);
  KG.charEff = (key) => J.charEff(key);

  /* ---------- attach to app ---------- */
  KG.attach = function (app) {
    F.app = app; J.app = app; C.init(app);
    UI.init(app);
    C.onTap = F.onCustomerTap;
    KG.load();
    KG.ensureDaily();
    const lb = KG.loginBonus();
    F.pendingLogin = lb;
    document.getElementById('modeGame').addEventListener('click', () => { if (!KG.active) F.setMode('game', true); });
    document.getElementById('modeReal').addEventListener('click', () => { if (KG.active) F.setMode('real', true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) KG.save(); });
    window.addEventListener('pagehide', KG.save);
    setInterval(() => { if (KG.active) KG.save(); }, 20000);
    KG.on('money', () => UI.updateBar());
    KG.on('rep', () => UI.updateBar());
    KG.on('quest', (q) => { UI.toast('Nhiệm vụ xong: ' + q.text + ' (+' + KG.fmt(q.reward) + ')', 'good'); sfx('success'); UI.updateBar(true); });
    KG.on('achievement', (a) => { UI.toast('Thành tựu: ' + a.name, 'good'); sfx('levelup'); F.collected.ach.push(a.name); KG.save(); });
    KG.on('levelup', (e) => {
      const nm = KG.workerName(e.who);
      UI.toast(nm + ' lên cấp ' + e.lvl + '!', 'good'); sfx('levelup'); F.collected.lv.push(nm + ' → cấp ' + e.lvl);
      const ch = app.chars[e.who]; if (ch) ch.react('laugh', 2.4, ['spark', 'heart']);
    });
    KG.on('upgrade', (u) => { if (u.fx && u.fx.bench) UI.toast('Có thêm bàn làm việc!', 'good'); });
    KG.on('reset', () => { F.afterReset(); });
    const mode = qs.get('mode') || (function () { try { return localStorage.getItem('kuro-mode'); } catch (e) { return null; } })() || 'game';
    F.setMode(mode === 'real' ? 'real' : 'game', false);
  };

  F.setMode = function (mode, persist) {
    const game = mode === 'game';
    KG.active = game;
    document.body.classList.toggle('mode-game', game);
    document.body.classList.toggle('mode-real', !game);
    document.getElementById('modeGame').setAttribute('aria-pressed', String(game));
    document.getElementById('modeReal').setAttribute('aria-pressed', String(!game));
    document.getElementById('gbar').hidden = !game;
    document.getElementById('gtoasts').hidden = !game;
    C.setVisible(game);
    if (persist) { try { localStorage.setItem('kuro-mode', mode); } catch (e) { /* ignore */ } sfx('click'); }
    if (!game) { UI.closeAll(); }
    F.app.refreshChars();
    if (F.app.fit) F.app.fit();
    if (game) { UI.updateBar(true); F.enter(); }
  };

  /* first time in game mode (or after reset): tutorial, login bonus, then day preparation */
  F.enter = function () {
    if (F.entering) return;
    F.entering = true;
    const S = KG.S;
    const next = () => {
      F.entering = false;
      if (F.pendingLogin) {
        const lb = F.pendingLogin; F.pendingLogin = null;
        UI.toast('Quà đăng nhập: +' + KG.fmt(lb.bonus) + ' (chuỗi ' + lb.streak + ' ngày)', 'good'); sfx('coin'); UI.updateBar(true);
      }
      if (F.phase === 'idle') F.prepDay();
    };
    if (!S.tutorialDone) F.tutorial(false, next); else next();
  };
  F.tutorial = function (force, cb) {
    if (!force && KG.S.tutorialDone) { if (cb) cb(); return false; }
    UI.dialog(D.TUTORIAL, { title: 'Chào mừng đến Kuro PC World', last: 'Bắt đầu!' }, () => { KG.S.tutorialDone = true; KG.save(); if (cb) cb(); });
    return true;
  };
  F.afterReset = function () {
    C.clear(); J.clear(); KG.clearBuffs();
    F.phase = 'idle'; F.clock = D.DAY.open; F.entering = false;
    KG.ensureDaily();
    UI.updateBar(true);
    F.app.refreshChars();
    if (KG.active) { F.pendingLogin = KG.loginBonus(); F.enter(); }
  };

  /* ---------- day preparation / start ---------- */
  F.prepDay = function () {
    const S = KG.S;
    if (F.prepOpen) return;
    F.phase = 'idle'; F.clock = D.DAY.open;
    F.app.setRain(false);
    UI.updateBar(true);
    const story = D.STORIES.find((s) => s.day === S.day && !S.stories[s.id]);
    const show = () => {
      F.prepOpen = true;
      const m = UI.modal({ title: 'Ngày ' + S.day + ' · Chuẩn bị mở cửa', cls: 'menu', accent: '#ff4da6', onClose: () => { F.prepOpen = false; } });
      h('p', 'gm-p', 'Giờ mở cửa ' + KG.fmtClock(D.DAY.open) + ' - ' + KG.fmtClock(D.DAY.close) + '. Một ngày kéo dài khoảng ' + Math.round(D.DAY.seconds / 60 * 10) / 10 + ' phút thật.', m.body);
      h('h4', null, 'Nhiệm vụ hôm nay', m.body);
      KG.dailyList().forEach((q) => { const c = h('div', 'qs-card' + (q.done ? ' done' : ''), null, m.body); const t = h('div', 'qs-t', null, c); h('b', null, q.text, t); h('span', null, 'Thưởng ' + KG.fmt(q.reward), t); });
      h('p', 'gm-p small', 'Tiền hiện có ' + KG.fmt(S.money) + ' · Danh tiếng ' + S.rep.toFixed(0) + '/100. Ghé Cửa hàng để nâng cấp trước khi mở cửa nhé.', m.body);
      btn('Cửa hàng', 'gbtn', () => UI.shop(), m.foot);
      btn('Mở cửa!', 'gbtn primary', () => { m.close(); F.startDay(); }, m.foot);
    };
    if (story) { S.stories[story.id] = 1; UI.dialog(story.lines, { title: story.title, skip: true }, show); } else show();
  };
  F.openDay = function () { if (F.phase === 'idle' && !F.prepOpen) F.prepDay(); };

  F.startDay = function () {
    const S = KG.S;
    UI.closeAll();
    C.clear(); J.clear(); KG.clearBuffs();
    KG.ensureDaily();
    F.phase = 'open'; F.clock = D.DAY.open; F.closeT = 0; F.spawnT = 2.5; F.pendingVip = false;
    S.today = { day: S.day, revenue: 0, served: 0, lost: 0, reviews: [], ratings: [], best: null, repStart: S.rep, rain: false };
    F.collected = { ach: [], lv: [] };
    // rain schedule
    if (Math.random() < 0.38) {
      F.rainFrom = rnd(9.5, 15) * 60; F.rainTo = F.rainFrom + rnd(80, 170); S.today.rain = true;
    } else { F.rainFrom = F.rainTo = -1; }
    // one mid-day event
    const pool = D.EVENTS.filter((e) => e.minDay <= S.day && e.id !== F.lastEvent);
    F.evAt = pool.length && Math.random() < 0.8 ? rnd(10.5, 17) * 60 : -1;
    F.ev = F.evAt > 0 ? pick(pool) : null;
    F.app.refreshChars();
    sfx('bell');
    UI.toast('Mở cửa! Chạm vào khách để nhận việc', '');
    UI.updateBar(true);
    KG.save();
  };

  /* ---------- per-frame ---------- */
  KG.update = function (dt) {
    if (!KG.active) return;
    const paused = KG.isPaused();
    const dtg = paused ? 0 : dt * KG.speed * testSpeed;
    const dtw = dt * KG.timeScale();
    C.update(dtw, dtg);
    J.update(dtg, dt);
    if (F.phase === 'open' || F.phase === 'closing') {
      KG.tickBuffs(dtg);
      F.clock += dtg * (D.DAY.close - D.DAY.open) / D.DAY.seconds;
      F.tickOpen(dtg);
    }
    F.uiT = (F.uiT || 0) + dt;
    if (F.uiT > 0.25) { F.uiT = 0; UI.updateBar(); }
  };

  F.tickOpen = function (dtg) {
    const S = KG.S;
    if (F.phase === 'open') {
      // spawning
      F.spawnT -= dtg;
      if (F.spawnT <= 0 && F.clock < D.DAY.lastSpawn) {
        const rain = F.rainFrom > 0 && F.clock >= F.rainFrom && F.clock < F.rainTo;
        const rate = (0.78 + S.rep / 100 * 0.55 + KG.charm()) * (rain ? 0.88 : 1);
        F.spawnT = rnd(13, 22) / rate;
        if (C.count() < 6 && (F.pendingVip || true)) {
          const vip = F.pendingVip; F.pendingVip = false;
          C.spawn({ vip });
        } else F.spawnT = 3;
      }
      // rain
      if (F.rainFrom > 0) {
        if (F.clock >= F.rainFrom && !F.rainOn && F.clock < F.rainTo) { F.rainOn = true; F.app.setRain(true); UI.toast('Trời đổ mưa! Khách ít hơn nhưng nhiều máy hỏng', ''); }
        if (F.clock >= F.rainTo && F.rainOn) { F.rainOn = false; F.app.setRain(false); UI.toast('Mưa tạnh rồi', ''); }
      }
      // event
      if (F.ev && F.clock >= F.evAt) {
        const ev = F.ev; F.ev = null; F.lastEvent = ev.id;
        sfx('warn');
        UI.eventDialog(ev, (c) => F.applyEffect(c.effect));
      }
      if (F.clock >= D.DAY.close) { F.phase = 'closing'; F.closeT = 0; UI.toast('Đến giờ đóng cửa - phục vụ nốt khách còn lại', ''); }
    } else if (F.phase === 'closing') {
      F.clock = Math.min(F.clock, D.DAY.close);
      F.closeT += dtg;
      if (F.closeT > 55) C.list.filter((c) => c.state === 'wait').forEach((c) => F.customerLost(c, true));
      if (!C.list.length && !J.list.length) F.endDay();
    }
  };

  F.applyEffect = function (e) {
    if (!e) return;
    if (e.money) { if (e.money > 0) KG.addMoney(e.money, 'event'); else { KG.S.money += e.money; KG.emit('money'); } }
    if (e.rep) KG.addRep(e.rep);
    if (e.xp) Object.keys(e.xp).forEach((k) => KG.addXp(k, e.xp[k]));
    if (e.buff) KG.addBuff(e.buff.kind, e.buff.secs);
    if (e.vip) F.pendingVip = true;
    UI.updateBar(true);
  };

  F.customerLost = function (c, closing) {
    if (c.state !== 'wait') return;
    const S = KG.S;
    if (S.today) S.today.lost++;
    KG.addRep(closing ? -0.4 : -1.4);
    C.leave(c, pick(D.LEAVE_LINES));
    UI.floater(closing ? 'Hẹn lần sau' : 'Bỏ về!', c.x, c.y, 'bad');
    if (!closing) sfx('fail');
    if (S.today) S.today.reviews.push({ name: c.gname, rating: 1, text: pick(D.REVIEWS[1]) });
    if (S.today) S.today.ratings.push(1);
  };

  F.onCustomerTap = function (c) {
    if (!KG.active || KG.modalCount) return;
    if (c.state === 'wait') J.openOrder(c);
    else if (c.state === 'serve' && c.job) {
      const j = c.job;
      UI.toast(j.state === 'pending' ? 'Onii-sama đang làm việc này' : KG.workerName(j.who) + ' ' + (j.state === 'queued' ? 'đang xếp hàng' : 'đang làm: ' + Math.round(j.prog * 100) + '%'), '');
    }
  };

  /* ---------- end of day ---------- */
  F.endDay = function () {
    if (F.phase === 'summary') return;
    const S = KG.S, T = S.today;
    F.phase = 'summary';
    if (F.rainOn) { F.rainOn = false; F.app.setRain(false); }
    const avg = T.ratings.length ? T.ratings.reduce((a, b) => a + b, 0) / T.ratings.length : 0;
    S.stats.days++;
    S.stats.fiveStreak = avg >= 4.5 && T.served >= 3 ? S.stats.fiveStreak + 1 : 0;
    S.stats.bestDay = Math.max(S.stats.bestDay, T.revenue);
    KG.checkAch();
    const reviews = T.reviews.slice().sort((a, b) => b.rating - a.rating);
    const rep = {
      day: S.day, revenue: T.revenue, served: T.served, lost: T.lost, avg, repDelta: S.rep - T.repStart,
      best: T.best, reviews, questsDone: KG.dailyList().filter((q) => q.done).length,
      ach: F.collected.ach.slice(), levels: F.collected.lv.slice()
    };
    S.reviews = reviews.slice(0, 5);
    KG.save();
    F.app.refreshChars();
    sfx('bell');
    UI.updateBar(true);
    UI.summary(rep, () => F.nextDay());
  };
  F.nextDay = function () {
    const S = KG.S;
    S.day++; S.today = null; F.phase = 'idle'; F.clock = D.DAY.open;
    KG.ensureDaily();
    C.clear(); J.clear();
    KG.save();
    UI.updateBar(true);
    F.app.refreshChars();
    F.prepDay();
  };

  F.focusPoints = function () {
    if (!KG.active) return [];
    return C.list.filter((c) => c.px && c.px[0]).map((c) => c.px);
  };
  F.drawables = function () { return KG.active ? C.drawables() : []; };
  F.placeOverlays = function () { if (KG.active) C.place(); };
  F.pickExtra = function (wx, wy) { return KG.active ? C.pick(wx, wy) : []; };
  F.deviceHook = function (id) {
    if (!KG.active) return false;
    if (id === 'counter') { sfx('click'); UI.shop(); return true; }
    if (id === 'bench') { sfx('click'); J.openBench(); return true; }
    if (id === 'sale') { sfx('click'); UI.quests(); return true; }
    return false;
  };
  F.staffTap = function (npc) {
    if (!KG.active) return;
    UI.toast('Mochi: "Mochi sẽ bán phụ kiện giúp anh ạ!"', '');
    sfx('click');
  };

  /* debug / test handle */
  KG.debug = { F, C, J, testSpeed };
})();
