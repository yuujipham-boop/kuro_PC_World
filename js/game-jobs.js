/* Kuro PC World - jobs: order dialog, assigning workers, auto work with progress bars, payouts, reviews, XP */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const D = KG.data;
  const { h, btn, sfx } = KG;
  const { rnd, pick, clamp } = KG;
  const UI = KG.ui;
  const J = (KG.jobs = { list: [], seq: 1 });

  const KIND = { repair: 'repair', clean: 'clean', accessory: 'accessory', build: 'build', build_itasha: 'build', build_stream: 'build', upgrade: 'upgrade' };
  const kindOf = (o) => KIND[o.type] || 'build';
  const VERB = { repair: 'Sửa', clean: 'Vệ sinh', accessory: 'Bán', build: 'Ráp', upgrade: 'Nâng cấp' };
  const WORKERS = ['kuro', 'yuki', 'mochi'];
  J.kindOf = kindOf;

  function rollStars(p) {
    const r = Math.random();
    return r < p ? 3 : r < p + (1 - p) * 0.7 ? 2 : 1;
  }

  /* ---------- helpers ---------- */
  J.jobsOf = (w) => J.list.filter((j) => j.who === w);
  const queueCap = () => 1 + (KG.has('bench3') ? 1 : 0);
  const needsBench = (j) => j.kind !== 'accessory' && j.who !== 'mochi';
  J.benchActive = () => J.list.filter((j) => needsBench(j) && (j.state === 'walking' || j.state === 'working')).length;
  J.eta = (order, who) => {
    const kind = kindOf(order);
    return Math.round((order.time || 300) / KG.speedOf(who, kind));
  };

  function canAssign(cust, who) {
    const o = cust.order, kind = kindOf(o);
    if (who === 'self') return { ok: true };
    if (who === 'mochi') {
      if (!KG.has('hire_mochi')) return { ok: false, reason: 'Chưa thuê' };
      if (kind !== 'accessory') return { ok: false, reason: 'Chỉ bán phụ kiện' };
    }
    if (J.jobsOf(who).length >= queueCap()) return { ok: false, reason: J.jobsOf(who).length ? 'Đang bận' : 'Hàng đợi đầy' };
    return { ok: true };
  }
  J.canAssign = canAssign;

  /* ---------- order dialog ---------- */
  J.openOrder = function (cust) {
    if (!cust || cust.state !== 'wait') return;
    const o = cust.order, info = D.TYPE_INFO[o.type] || D.TYPE_INFO.build, kind = kindOf(o);
    sfx('click');
    const m = UI.modal({ title: cust.gname, cls: 'order', accent: info.color });
    const q = h('div', 'mg-quote', null, m.body);
    h('b', null, o.title, q);
    h('p', null, '"' + o.say + '"', q);
    const g = h('div', 'od-info', null, m.body);
    const cell = (l, v) => { const c = h('div', 'su-cell', null, g); h('span', null, l, c); h('b', null, v, c); };
    cell('Loại việc', info.name + (cust.vip ? ' (VIP)' : ''));
    if (o.type === 'repair' || o.type === 'clean') cell('Tiền công', KG.fmt(o.price) + (o.warranty ? ' (bảo hành)' : '') + (o.quoted ? ' ✓' : ''));
    else if (o.type === 'accessory') cell('Ngân sách', KG.fmt(o.budget));
    else cell('Ngân sách', KG.fmt(o.budget));
    if (KG.regulars && o.regularId) {
      const hl = KG.regulars.haggleLine(o);
      if (hl) h('p', 'gm-p small', hl, m.body);
    }
    if (KG.quote && KG.quote.needs(o) && !cust.quoteOk) {
      h('p', 'gm-p', 'Khách cần báo giá linh kiện + công trước khi giao việc.', m.body);
      btn('Lập báo giá', 'gbtn primary', () => { m.close(); KG.quote.run(cust, (r) => { if (r && r.ok) J.openOrder(cust); }); }, m.foot);
      btn('Để sau', 'gbtn ghost', () => m.close(), m.foot);
      return m;
    }
    if (D.USES[o.use]) cell('Nhu cầu', D.USES[o.use].name);
    if (o.type === 'repair' && o.dev) cell('Thiết bị', o.dev === 'lap' ? 'Laptop' : 'Máy bàn');
    cell('Độ khó', o.diffLabel || (o.diff >= 1.2 ? 'khó' : o.diff >= 0.9 ? 'vừa' : 'dễ'));
    const pat = h('div', 'od-pat', null, m.body);
    h('span', null, 'Kiên nhẫn của khách', pat);
    const pb = h('div', 'qs-bar', null, pat); const pf = h('i', null, null, pb);
    pf.style.width = Math.max(0, cust.patience / cust.maxPatience * 100) + '%';
    h('h4', null, 'Giao cho ai?', m.body);
    const list = h('div', 'od-workers', null, m.body);
    const spec = { kuro: ['repair', 'clean'], yuki: ['build', 'upgrade'], mochi: ['accessory'], self: [] };
    const blurb = { kuro: 'Sửa chữa, tsundere', yuki: 'Ráp PC, RGB, itasha', mochi: 'Thu ngân', self: 'Tự làm - mini-game' };
    ['kuro', 'yuki'].concat(KG.has('hire_mochi') && kind === 'accessory' ? ['mochi'] : []).concat(['self']).forEach((w) => {
      const ca = canAssign(cust, w);
      const row = h('div', 'od-w' + (ca.ok ? '' : ' off'), null, list);
      UI.avatar(w === 'self' ? 'you' : w, row);
      const mid = h('div', 'od-wm', null, row);
      const nm = h('b', null, KG.workerName(w) + (w === 'self' ? '' : ' · Cấp ' + KG.level(w)), mid);
      if (spec[w].indexOf(kind) >= 0) h('i', 'od-tag', 'Chuyên môn', nm);
      let line;
      if (w === 'self') line = 'Tự làm bằng mini-game. Thời gian dừng khi bạn đang làm. Cấp ' + KG.level('self') + '.';
      else line = blurb[w] + ' · ~' + KG.fmtDur(J.eta(o, w)) + ' · 3 sao ' + Math.round(KG.starChance(w, kind, o.diff) * 100) + '%';
      h('span', null, line, mid);
      const busy = J.jobsOf(w).length;
      const b = btn(ca.ok ? (w !== 'self' && busy ? 'Xếp hàng' : w === 'self' ? 'Làm' : 'Giao việc') : ca.reason, 'gbtn sm' + (ca.ok ? ' primary' : ' off'), () => {
        if (!ca.ok) { sfx('error'); return; }
        m.close(); J.assign(cust, w);
      }, row);
      if (!ca.ok) b.disabled = true;
    });
    btn('Để sau', 'gbtn ghost', () => m.close(), m.foot);
    return m;
  };

  /* ---------- assign ---------- */
  J.assign = function (cust, who) {
    if (!cust || cust.state !== 'wait') return;
    const o = cust.order, kind = kindOf(o);
    if (who === 'self') {
      cust.state = 'serve'; cust.dirty = true;
      const job = { id: J.seq++, cust, who: 'self', kind, state: 'pending', prog: 0 };
      cust.job = job; J.list.push(job);
      KG.mg.run(cust, (res) => {
        J.list = J.list.filter((j) => j !== job);
        if (!res) { cust.state = 'wait'; cust.job = null; cust.dirty = true; return; }
        KG.S.stats.selfJobs++; KG.count('self');
        J.complete(cust, 'self', res);
      });
      return;
    }
    const job = { id: J.seq++, cust, who, kind, dur: (o.time || 300) / KG.speedOf(who, kind), prog: 0, state: 'queued', t: 0, sayAt: rnd(10, 25) };
    cust.state = 'serve'; cust.job = job; cust.dirty = true;
    J.list.push(job);
    KG.sfx('click');
    UI.updateBar(true);
  };

  /* ---------- update ---------- */
  J.update = function (dtg, dtReal, silent) {
    let changed = false;
    WORKERS.forEach((w) => {
      const q = J.jobsOf(w);
      const head = q[0];
      if (!head) return;
      if (head.state === 'queued') {
        if (!needsBench(head) || J.benchActive() < KG.benches()) {
          head.state = w === 'mochi' || silent ? 'working' : 'walking'; head.t = 0; head.cust.dirty = true; changed = true;
        }
      }
      if (head.state === 'walking') {
        head.t += dtReal;
        const ch = J.app.chars[w];
        if ((ch && !ch.path.length && !ch.walking && head.t > 0.4) || head.t > 14) { head.state = 'working'; head.cust.dirty = true; }
      }
      if (head.state === 'working' && dtg > 0) {
        head.prog += dtg / head.dur;
        head.sayAt -= dtg;
        const ch = J.app.chars[w];
        if (!silent && ch && head.sayAt <= 0) {
          head.sayAt = rnd(45, 100);
          if (Math.random() < 0.7 && !(ch.sayUntil > performance.now())) J.app.say(ch, pick(D.WORK_LINES[w]), 2.6);
        }
        if (head.prog >= 1) J.finishAuto(head, silent);
      }
    });
    if (silent) return;
    // progress bars on characters
    J.app.order.forEach((k) => {
      const ch = J.app.chars[k];
      const j = J.jobsOf(k)[0];
      const p = j && j.state === 'working' ? Math.min(1, j.prog) : null;
      if (p !== ch.gprog) { ch.gprog = p; ch.bubble.classList.toggle('prog', p != null); }
      if (p != null && ch.bBar) ch.bBar.style.width = (p * 100).toFixed(1) + '%';
    });
    // signature check for char targets
    const sig = WORKERS.map((w) => { const j = J.jobsOf(w)[0]; return j ? j.id + j.state : '-'; }).join(',');
    if (sig !== J.sig) { J.sig = sig; changed = true; }
    if (changed) J.app.refreshChars();
  };

  J.finishAuto = function (job, silent) {
    const cust = job.cust, o = cust.order, w = job.who;
    J.list = J.list.filter((j) => j !== job);
    const lvl = KG.level(w);
    let res;
    if (job.kind === 'build' || job.kind === 'upgrade') {
      const bonus = w === 'yuki' ? KG.fx('yukiStar') : 0;
      const r = KG.autoBuildResult(o, lvl, bonus + KG.fx('star'));
      res = { stars: r.stars, ev: r.ev, spent: r.ev ? (o.type === 'upgrade' ? r.ev.spent : r.ev.total) : 0, note: r.ev ? 'Độ phù hợp ' + r.ev.fit + '%' : '' };
    } else {
      const stars = rollStars(KG.starChance(w, job.kind, o.diff));
      res = { stars };
      if (job.kind === 'accessory') res.pick = stars === 3 ? o.idx : stars === 2 ? Math.max(0, o.idx - 1) : (o.idx < 2 ? o.idx + 1 : 0);
    }
    J.complete(cust, w, res, silent);
    if (!silent && job.kind === 'repair' && o.problem) UI.toast('Kuro giải thích: ' + KG.mg.caseTip(o.problem), 'good', 7000);
  };

  /* ---------- payout ---------- */
  const STAR_MULT = { 1: 0.55, 2: 1, 3: 1.3 };
  J.payout = function (order, stars, res) {
    let base;
    if (order.type === 'repair' || order.type === 'clean') base = order.price;
    else if (order.type === 'accessory') {
      const it = order.A.items[res.pick != null ? res.pick : order.idx];
      base = it.p * D.ACC_MARGIN;
    } else if (order.type === 'upgrade') base = (res.spent || 0) * 0.12 + 350000;
    else base = (res.spent || 0) * 0.08 + (order.use === 'itasha' ? 1000000 : 600000);
    let total = base * STAR_MULT[stars];
    if (res && res.expense) total = Math.max(base * 0.25, total - res.expense);
    if (KG.buff('rich')) total *= 1.2;
    if (window.KuroSale && KuroSale.marginMul) total *= KuroSale.marginMul();
    return Math.round(total / 1000) * 1000;
  };

  /* ---------- completion ---------- */
  J.complete = function (cust, who, res, silent) {
    const S = KG.S, o = cust.order, stars = clamp(res.stars, 1, 3), kind = kindOf(o);
    const T = S.today;
    let money = J.payout(o, stars, res);
    if (cust.vip) money = Math.round(money * 1.5 / 1000) * 1000;
    const tip = stars === 3 ? Math.round(money * (0.1 + KG.fx('tip')) / 1000) * 1000 : 0;
    KG.addMoney(money + tip, 'job');
    const st = S.stats;
    st.served++; if (T) T.served++;
    if (kind === 'repair') st.repairs++; else if (kind === 'clean') st.cleans++; else if (kind === 'accessory') st.sales++;
    else if (kind === 'upgrade') st.upgradeJobs++;
    else { st.builds++; if (o.use === 'itasha') st.itasha++; }
    if (cust.vip) st.vips++;
    if (stars === 3) { st.star3++; KG.count('star3'); }
    KG.count(kind === 'accessory' ? 'sale' : kind === 'build' ? 'build' : kind);
    KG.count('served');
    KG.addRep((stars === 3 ? 1.3 : stars === 2 ? 0.45 : -0.9) * (cust.vip ? 2 : 1) + (res.rep || 0));
    if (kind === 'repair' && o.caseId) KG.noteCase(o.caseId, stars);
    const xpAmt = Math.round(8 + o.diff * 6 + stars * 5);
    const wk = who === 'self' ? 'self' : who;
    const up = KG.addXp(wk, xpAmt);
    KG.checkAch();
    // review
    const pf = cust.patience / cust.maxPatience;
    const rating = stars === 3 ? (pf > 0.35 ? 5 : 4) : stars === 2 ? (pf > 0.5 ? 4 : 3) : (pf > 0.4 ? 2 : 1);
    const text = pick(D.REVIEWS[rating]);
    if (T) {
      T.reviews.push({ name: cust.gname, rating, text });
      T.ratings.push(rating);
      const act = VERB[kind] + ' ' + o.title.toLowerCase() + ' cho ' + cust.name + ' (' + (who === 'self' ? 'Onii-sama' : KG.workerName(who)) + ')';
      if (!T.best || money + tip > T.best.amount) T.best = { text: act, amount: money + tip };
    }
    if (silent) {
      KG.flow.awayLog.jobs.push({ who, title: o.title, name: cust.gname, stars, rating, money: money + tip });
      KG.flow.awayLog.money += money + tip;
      cust.state = 'leave'; cust.job = null; KG.cust.remove(cust);
      KG.emit('job-done', { cust, who, stars, money: money + tip, res });
      J.sig = null;
      return;
    }
    // feedback
    const A = J.app;
    cust.state = 'done'; cust.job = null; cust.say = pick(D.THANKS) + ' ' + '★'.repeat(rating); cust.dirty = true;
    UI.floater('+' + KG.fmt(money + tip), cust.x, cust.y, stars === 3 ? 'gold' : '');
    if (stars === 3) UI.floater('Hoàn hảo!', cust.x + 0.2, cust.y, 'star');
    sfx(stars === 1 ? 'fail' : 'coin'); if (stars === 3) setTimeout(() => sfx('success'), 160);
    const ch = who !== 'self' && who !== 'mochi' ? A.chars[who] : null;
    if (ch) {
      ch.react(stars === 3 ? 'laugh' : stars === 2 ? 'happy' : 'embarrassed', 2.6, stars === 3 ? ['heart', 'spark'] : stars === 1 ? ['sweat'] : ['spark']);
      A.say(ch, pick(D.DONE_LINES[who][stars]), 3);
    }
    if (res.note && who === 'self') UI.toast(res.note + ' · ' + KG.stars(stars), stars === 1 ? 'bad' : 'good');
    if (cust.vip) UI.toast('Khách VIP rất ' + (stars >= 2 ? 'hài lòng!' : 'thất vọng...'), stars >= 2 ? 'good' : 'bad');
    KG.emit('job-done', { cust, who, stars, money: money + tip, res });
    UI.updateBar(true);
    setTimeout(() => { KG.cust.leave(cust, cust.say); }, 1400);
    KG.saveSoon();
    J.sig = null;
  };

  /* ---------- character states for the world (real status is HUD only in game mode) ---------- */
  J.charEff = function (key) {
    const j = J.jobsOf(key)[0];
    const F = KG.flow;
    if (j && (j.state === 'walking' || j.state === 'working')) {
      const o = j.cust.order;
      return { state: 'working', rawState: 'working', zone: j.kind === 'accessory' ? 'sales' : 'repair', resting: false, stale: false, task: VERB[j.kind] + ': ' + o.title };
    }
    if (j && j.state === 'queued') return { state: 'thinking', rawState: 'thinking', zone: 'repair', resting: false, stale: false, task: 'Chờ bàn trống: ' + j.cust.order.title };
    const closed = !F || F.phase === 'closed';
    if (closed) {
      const sleep = F && (F.beforeOpen || (F.clock >= D.DAY.close));
      return { state: 'idle', rawState: 'idle', zone: 'cafe', resting: true, stale: true, task: sleep ? 'Đang ngủ... Zzz (tiệm đóng cửa)' : 'Nghỉ ngơi - cửa hàng đóng cửa' };
    }
    return { state: 'idle', rawState: 'idle', zone: 'cafe', resting: true, stale: false, task: 'Rảnh - chờ khách' };
  };

  J.openBench = function () {
    const m = UI.modal({ title: 'Công việc đang làm', cls: 'menu', accent: '#ff4da6' });
    h('p', 'gm-p small', 'Số bàn làm việc: ' + KG.benches() + ' · Hàng đợi mỗi người: ' + queueCap(), m.body);
    if (!J.list.length) h('p', 'gm-p', 'Chưa có việc nào đang làm. Chạm vào khách để giao việc.', m.body);
    J.list.forEach((j) => {
      const c = h('div', 'qs-card', null, m.body);
      const t = h('div', 'qs-t', null, c);
      h('b', null, KG.workerName(j.who) + ' · ' + j.cust.order.title, t);
      h('span', null, j.state === 'queued' ? 'Xếp hàng' : j.state === 'pending' ? 'Onii-sama đang làm' : j.state === 'walking' ? 'Đang đến bàn' : Math.round(j.prog * 100) + '% · còn ~' + KG.fmtDur((1 - j.prog) * j.dur), t);
      const pb = h('div', 'qs-bar', null, c); h('i', null, null, pb).style.width = Math.min(100, j.prog * 100) + '%';
    });
    if (KG.cityUI) btn('Món việc', 'gbtn primary', () => { m.close(); KG.cityUI.openJobs(); }, m.foot);
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
  };
  J.clear = function () { J.list = []; J.sig = null; };
})();
