/* Kuro PC World - game flow: modes, real-time (Asia/Saigon) shop day, spawning, events, rain, offline catch-up, summaries */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const D = KG.data;
  const { h, btn, sfx } = KG;
  const { rnd, pick, clamp } = KG;
  const UI = KG.ui, C = KG.cust, J = KG.jobs;
  const qs = new URLSearchParams(location.search);

  KG.active = false;
  const F = (KG.flow = {
    phase: 'closed', clock: D.DAY.open, beforeOpen: true, lastTick: null, lastReal: 0, spawnT: 20, backlog: 0, backlogT: 0,
    app: null, pendingVip: false, rainOn: false, awayLog: null, awayShow: false, catching: false, forceCatch: false,
    presenting: false, storyDue: true, collected: { ach: [], lv: [] }, lastEvent: ''
  });
  KG.timeScale = () => (KG.isPaused() ? 1 : Math.min(8, KG.timeSpeed()));
  KG.hour = () => (KG.active ? F.clock / 60 : null);
  KG.charEff = (key) => J.charEff(key);
  KG.on('skip', () => { F.forceCatch = true; });

  /* ---------- attach to app ---------- */
  KG.attach = function (app) {
    F.app = app; J.app = app; C.init(app);
    UI.init(app);
    C.onTap = F.onCustomerTap;
    KG.load();
    const now = KG.nowMs();
    const live = KG.loadLive();
    if (live && live.custs && live.custs.length) {
      try { J.list = C.restore(live.custs); } catch (e) { console.error(e); C.clear(); J.list = []; }
    }
    F.lastTick = Math.min(now, KG.S.savedAt || now);
    KG.liveSnapshot = () => {
      const custs = C.snapshot();
      return custs.length ? { t: F.lastTick, custs } : null;
    };
    document.getElementById('modeGame').addEventListener('click', () => { if (!KG.active) F.setMode('game', true); });
    document.getElementById('modeReal').addEventListener('click', () => { if (KG.active) F.setMode('real', true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) KG.save(); });
    window.addEventListener('pagehide', KG.save);
    setInterval(() => KG.save(), 20000);
    KG.on('money', () => UI.updateBar());
    KG.on('rep', () => UI.updateBar());
    KG.on('quest', (q) => { if (F.catching) return; UI.toast('Nhiệm vụ xong: ' + q.text + ' (+' + KG.fmt(q.reward) + ')', 'good'); sfx('success'); UI.updateBar(true); });
    KG.on('achievement', (a) => { F.collected.ach.push(a.name); if (F.catching) return; UI.toast('Thành tựu: ' + a.name, 'good'); sfx('levelup'); KG.save(); });
    KG.on('levelup', (e) => {
      const nm = KG.workerName(e.who);
      F.collected.lv.push(nm + ' → cấp ' + e.lvl);
      if (F.catching) { if (F.awayLog) F.awayLog.levels.push(nm + ' → cấp ' + e.lvl); return; }
      UI.toast(nm + ' lên cấp ' + e.lvl + '!', 'good'); sfx('levelup');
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
    if (!game) { UI.closeAll(); F.presenting = false; }
    F.app.refreshChars();
    if (F.app.fit) F.app.fit();
    if (game) { UI.updateBar(true); F.enter(); }
  };

  /* entering game mode: catch up with the real clock, then show tutorial / away report / daily summary / login / story */
  F.enter = function () {
    F.resume(KG.nowMs());
    F.storyDue = true;
    UI.updateBar(true);
    F.present();
  };
  F.tutorial = function (force, cb) {
    if (!force && KG.S.tutorialDone) { if (cb) cb(); return false; }
    UI.dialog(D.TUTORIAL, { title: 'Chào mừng đến Kuro PC World', last: 'Bắt đầu!' }, () => { KG.S.tutorialDone = true; KG.save(); if (cb) cb(); });
    return true;
  };
  F.afterReset = function () {
    C.clear(); J.clear(); KG.clearBuffs();
    F.phase = 'closed'; F.lastTick = KG.nowMs(); F.lastReal = Date.now(); F.awayLog = null; F.awayShow = false; F.presenting = false;
    F.rainOn = false; F.backlog = 0; F.spawnT = 20;
    F.app.setRain(false);
    KG.S.dayKey = '';
    UI.updateBar(true);
    F.app.refreshChars();
    if (KG.active) F.enter();
  };

  F.present = function () {
    if (F.presenting || !KG.active) return;
    const S = KG.S, steps = [];
    if (!S.tutorialDone) steps.push((n) => F.tutorial(false, n));
    if (F.awayLog && F.awayShow) { const l = F.awayLog; F.awayLog = null; F.awayShow = false; steps.push((n) => UI.awaySummary(l, n)); }
    while (S.pending.length) { const rep = S.pending.shift(); steps.push((n) => UI.summary(rep, n)); }
    steps.push((n) => {
      const lb = KG.loginBonus();
      if (lb) { UI.toast('Quà đăng nhập: +' + KG.fmt(lb.bonus) + ' (chuỗi ' + lb.streak + ' ngày)', 'good'); sfx('coin'); UI.updateBar(true); }
      n();
    });
    if (F.storyDue) {
      F.storyDue = false;
      const story = D.STORIES.find((s) => s.day <= S.day && !S.stories[s.id]);
      if (story) steps.push((n) => { S.stories[story.id] = 1; KG.save(); UI.dialog(story.lines, { title: story.title, skip: true }, n); });
    }
    F.presenting = true;
    const run = (i) => {
      if (i >= steps.length || !KG.active) { F.presenting = false; KG.save(); return; }
      steps[i](() => run(i + 1));
    };
    run(0);
  };

  /* ---------- real-time per-frame ---------- */
  KG.update = function (dt) {
    if (!KG.active) return;
    const now = KG.nowMs(), realNow = Date.now();
    if (F.lastTick == null || now < F.lastTick) { F.lastTick = now; F.lastReal = realNow; }
    if (realNow - F.lastReal > 20000 || F.forceCatch) {
      F.forceCatch = false; F.lastReal = realNow;
      F.resume(now); F.present();
      return;
    }
    F.lastReal = realNow;
    const dtv = Math.max(0, (now - F.lastTick) / 1000);
    F.lastTick = now;
    const paused = KG.isPaused();
    const dtw = dt * KG.timeScale();
    F.syncDay(now, false);
    C.update(dtw, dtv);
    J.update(dtv, dt, false);
    KG.tickBuffs(dtv);
    F.tickOpen(dtv, paused);
    if (!F.presenting && !KG.modalCount && (KG.S.pending.length || F.storyDue)) F.present();
    F.uiT = (F.uiT || 0) + dt;
    if (F.uiT > 0.25) { F.uiT = 0; UI.updateBar(); }
  };

  /* ---------- day lifecycle (timestamp based, also used while catching up) ---------- */
  F.syncDay = function (t, silent) {
    const S = KG.S, sg = KG.saigon(t), min = sg.min;
    F.clock = min;
    F.beforeOpen = min < D.DAY.open;
    if (S.dayKey !== sg.key) {
      if (S.today) F.closeDay(t, true, silent);
      S.dayKey = sg.key;
    }
    if (!silent && S.playedKey !== sg.key) {
      if (S.playedKey) S.day++;
      S.playedKey = sg.key;
      F.storyDue = true;
    }
    KG.ensureDaily();
    const open = min >= D.DAY.open && min < D.DAY.close;
    if (open) {
      if (!S.today) F.startDay(t, silent);
      F.phase = 'open';
    } else if (S.today && min >= D.DAY.close) {
      F.phase = 'closing';
      if (min >= D.DAY.close + D.DAY.leaveAfter) {
        C.list.filter((c) => c.state === 'wait').forEach((c) => { if (silent) { C.remove(c); if (F.awayLog) F.awayLog.missed++; } else F.customerLost(c, true); });
      }
      const running = J.list.length;
      if ((min >= D.DAY.close + D.DAY.summaryAfter && !running) || min >= D.DAY.close + D.DAY.summaryMax) F.closeDay(t, false, silent);
    } else if (!S.today) {
      F.phase = 'closed';
    }
    if (F.phase === 'closed' && F.rainOn && !S.today) { F.rainOn = false; if (!silent) F.app.setRain(false); }
  };

  F.startDay = function (t, silent) {
    const S = KG.S, sg = KG.saigon(t);
    S.today = { day: S.day, key: sg.key, revenue: 0, served: 0, lost: 0, reviews: [], ratings: [], best: null, repStart: S.rep, rain: false, sched: { rainFrom: -1, rainTo: -1, evs: [] } };
    F.collected = { ach: [], lv: [] };
    const sc = S.today.sched;
    if (Math.random() < 0.38) {
      sc.rainFrom = rnd(9.5, 17.5) * 60; sc.rainTo = sc.rainFrom + rnd(80, 170); S.today.rain = true;
    }
    const pool = D.EVENTS.filter((e) => e.minDay <= S.day).sort(() => Math.random() - 0.5);
    [[10.5, 15], [16, 19.5]].forEach((win, i) => {
      if (pool[i] && Math.random() < (i ? 0.55 : 0.85)) sc.evs.push({ id: pool[i].id, at: rnd(win[0], win[1]) * 60, done: false });
    });
    sc.evs.forEach((e) => { if (e.at < sg.min - 40) e.done = true; });
    if (KG.regulars) {
      const wk = KG.regulars.applyWeekly(sg, sc);
      if (wk && !silent) UI.toast(wk.title + ' — ' + wk.blurb, '', 6500);
    }
    F.spawnT = silent ? rnd(4, 12) : 25;
    if (!silent) { sfx('bell'); UI.toast('Mở cửa! Chạm vào khách để nhận việc', ''); F.app.refreshChars(); UI.updateBar(true); }
    KG.save();
  };

  F.closeDay = function (t, forced, silent) {
    const S = KG.S, T = S.today;
    if (!T) return;
    C.list.filter((c) => c.state === 'wait').forEach((c) => {
      T.lost++;
      if (silent || forced) C.remove(c); else F.customerLost(c, true);
    });
    if (forced) C.list.slice().forEach((c) => { if (c.state !== 'serve') C.remove(c); });
    const quiet = silent && !T.served && !T.lost && !T.revenue;
    if (quiet) { S.today = null; F.phase = 'closed'; F.collected = { ach: [], lv: [] }; return; }
    const overhead = KG.dailyOverhead();
    if (overhead > 0) {
      KG.addMoney(-overhead, 'overhead');
      T.overhead = overhead;
    }
    const avg = T.ratings.length ? T.ratings.reduce((a, b) => a + b, 0) / T.ratings.length : 0;
    S.stats.days++;
    S.stats.fiveStreak = avg >= 4.5 && T.served >= 3 ? S.stats.fiveStreak + 1 : 0;
    S.stats.bestDay = Math.max(S.stats.bestDay, T.revenue);
    KG.checkAch();
    const reviews = T.reviews.slice().sort((a, b) => b.rating - a.rating);
    const parts = (T.key || '').split('-');
    const rep = {
      day: T.day, date: parts.length === 3 ? parts[2] + '/' + parts[1] : String(T.day), revenue: T.revenue, overhead: T.overhead || 0,
      net: T.revenue - (T.overhead || 0), served: T.served, lost: T.lost, avg,
      repDelta: S.rep - T.repStart, best: T.best, reviews, questsDone: KG.dailyList().filter((q) => q.done).length,
      ach: F.collected.ach.slice(), levels: F.collected.lv.slice(), streak: S.login.streak
    };
    S.reviews = reviews.slice(0, 5);
    S.pending.push(rep); if (S.pending.length > 3) S.pending.shift();
    S.today = null;
    F.collected = { ach: [], lv: [] };
    F.phase = 'closed';
    if (F.rainOn) { F.rainOn = false; if (!silent) F.app.setRain(false); }
    if (!silent) { sfx('bell'); F.app.refreshChars(); UI.updateBar(true); }
    KG.save();
  };

  /* arrivals: real-time pace, busier at lunch and in the evening */
  F.rushMul = function (min) {
    let m = 1;
    D.DAY.rush.forEach((r) => { if (min >= r.from && min < r.to) m = r.mul; });
    return m;
  };
  F.nextGap = function () {
    const S = KG.S;
    const rain = F.rainOn;
    const wMul = (KG.regulars && KG.regulars.st().flags.spawnMul) || 1;
    const rate = (0.78 + S.rep / 100 * 0.55 + KG.charm()) * (rain ? 0.9 : 1) * F.rushMul(F.clock) * wMul;
    return D.DAY.arrive * 60 * rnd(0.5, 1.5) / rate;
  };

  F.tickOpen = function (dtv, paused) {
    const S = KG.S, T = S.today;
    if (F.phase === 'open' && !paused) {
      F.spawnT -= dtv;
      if (F.spawnT <= 0 && F.clock < D.DAY.lastSpawn) {
        F.spawnT = F.nextGap();
        if (C.count() < 6) { const vip = F.pendingVip; F.pendingVip = false; C.spawn({ vip }); } else F.spawnT = 20;
      }
      if (F.backlog > 0) {
        F.backlogT -= dtv;
        if (F.backlogT <= 0) { F.backlogT = 9; F.backlog--; if (C.count() < 6) C.spawn({}); }
      }
    }
    if (!T) return;
    const sc = T.sched;
    const raining = sc.rainFrom > 0 && F.clock >= sc.rainFrom && F.clock < sc.rainTo;
    if (raining && !F.rainOn) { F.rainOn = true; F.app.setRain(true); UI.toast('Trời đổ mưa! Khách ít hơn nhưng nhiều máy hỏng', ''); }
    if (!raining && F.rainOn) { F.rainOn = false; F.app.setRain(false); UI.toast('Mưa tạnh rồi', ''); }
    if (F.phase === 'open' && !KG.modalCount) {
      const e = sc.evs.find((x) => !x.done && F.clock >= x.at);
      if (e) {
        e.done = true;
        const ev = D.EVENTS.find((x) => x.id === e.id);
        if (ev && F.clock - e.at < 40) { F.lastEvent = ev.id; sfx('warn'); UI.eventDialog(ev, (c) => F.applyEffect(c.effect)); }
      }
    }
  };

  /* ---------- catching up after the page was closed / hidden ---------- */
  F.resume = function (now) {
    const from = F.lastTick == null ? now : F.lastTick;
    const gap = now - from;
    if (gap < 3000) { F.lastTick = now; F.syncDay(now, false); return; }
    F.catchUp(now);
    const log = F.awayLog;
    const something = log && (log.jobs.length || log.missed || log.money);
    if (something && gap >= 120000) F.awayShow = true;
    else if (something && log.jobs.length) UI.toast('Trong lúc vắng: xong ' + log.jobs.length + ' việc, +' + KG.fmt(log.money), 'good');
    if (!F.awayShow) F.awayLog = null;
    F.app.refreshChars();
    UI.updateBar(true);
  };

  F.catchUp = function (toMs) {
    const S = KG.S;
    let t = F.lastTick == null ? toMs : F.lastTick;
    const log = F.awayLog = { from: t, to: toMs, jobs: [], money: 0, missed: 0, repLoss: 0, levels: [] };
    F.catching = true;
    if (toMs - t > 72 * 3600e3) t = toMs - 72 * 3600e3;
    const step = toMs - t > 6 * 3600e3 ? 120000 : 20000;
    F.backlog = 0;
    let wasPaused = KG.userPaused; KG.userPaused = false;
    while (t < toMs) {
      const dt = Math.min(step, toMs - t);
      t += dt;
      const dtv = dt / 1000;
      F.lastTick = t;
      F.syncDay(t, true);
      C.list.slice().forEach((c) => {
        if (c.state === 'enter') c.state = 'wait';
        if (c.state === 'wait') { c.patience -= dtv; if (c.patience <= 0) { C.remove(c); log.missed++; } }
        if (c.state === 'done' || c.state === 'leave') C.remove(c);
      });
      J.update(dtv, 0, true);
      KG.tickBuffs(dtv);
      if (F.phase === 'open' && F.clock < D.DAY.lastSpawn) {
        F.spawnT -= dtv;
        if (F.spawnT <= 0) {
          F.spawnT = F.nextGap();
          if (toMs - t <= 6 * 60e3 && F.backlog < 3) F.backlog++; else log.missed++;
        }
      }
    }
    F.lastTick = toMs;
    F.syncDay(toMs, true);
    KG.userPaused = wasPaused;
    F.catching = false;
    log.missed = Math.min(log.missed, 40);
    const loss = Math.min(log.missed, 8) * 0.08;
    if (loss > 0) { KG.addRep(-loss); log.repLoss = loss; }
    F.backlogT = 4;
    F.spawnT = Math.max(F.spawnT, 15);
    // customers left over: place them calmly at their slots
    C.list.forEach((c) => { if (c.slot >= 0) { c.x = C.QUEUE[c.slot][0]; c.y = C.QUEUE[c.slot][1]; c.path = []; c.walking = false; } });
    if (!S.today && F.rainOn) { F.rainOn = false; F.app.setRain(false); }
    KG.save();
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
    KG.addRep(closing ? -0.3 : -1.0);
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
      UI.toast(j.state === 'pending' ? 'Onii-sama đang làm việc này' : KG.workerName(j.who) + ' ' + (j.state === 'queued' ? 'đang xếp hàng' : 'đang làm: ' + Math.round(j.prog * 100) + '%, còn ~' + KG.fmtDur((1 - j.prog) * j.dur)), '');
    }
  };

  /* ---------- practice mini-games ---------- */
  F.practiceRun = function (type) {
    const S = KG.S;
    const persona = pick(D.PERSONAS);
    const order = KG.genOrderOf(type, persona);
    const cust = { gname: 'Khách luyện tập', name: 'Luyện tập', order, vip: false, patience: 1, maxPatience: 1, training: type === 'repair' };
    KG.mg.run(cust, (res) => {
      if (!res) return;
      const key = KG.dayKey();
      if (S.practice.key !== key) S.practice = { key, n: 0 };
      let xp = '';
      if (S.practice.n < 6) { S.practice.n += 2; KG.addXp('self', 2); xp = ' (+2 XP)'; }
      UI.toast('Luyện tập xong: ' + KG.stars(res.stars) + xp, res.stars === 1 ? 'bad' : 'good');
      sfx(res.stars === 1 ? 'fail' : 'success');
      KG.save();
    });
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
  KG.debug = { F, C, J };
})();
