/* Kuro PC World - repair diagnosis mini-game (realistic symptom -> test -> cause -> fix) and the repair notebook.
   Content lives in game-repair-data.js. */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const D = KG.data;
  const R = D.REPAIR;
  const { h, btn, sfx } = KG;
  const { clamp } = KG;
  const UI = KG.ui;
  const MG = KG.mg;
  const shuffle = (a) => a.slice().sort(() => Math.random() - 0.5);
  const selfLvl = () => KG.S.xp.self.lvl;
  const T = R.TESTS;
  const TEST_ORDER = Object.keys(T);

  const PC_ONLY = ['psu_sw', 'led', 'seat', 'psu_clip', 'psu_tester', 'pwr_pins', 'bench', 'dbg_led', 'igpu', 'gpu_swap', 'cmos', 'socket', 'pump', 'airflow', 'mon_cable', 'drive_seat', 'fan_cable', 'fan_id', 'psu_bist'];
  const LAP_ONLY = ['charger_try', 'drain', 'ext_mon', 'hinge', 'dc_jack', 'kb_ext', 'kb_flex', 'lcd_flex', 'bat_report'];
  const money = (n) => KG.fmt(Math.round(n));
  const DEV = { pc: 'máy bàn', lap: 'laptop' };

  /* tests the player can choose for a case: family pool filtered by device, always including the evidence chain */
  function poolOf(cs) {
    const fam = R.FAMILIES[cs.fam];
    const must = (cs.key || []).concat(Object.keys(cs.find || {}));
    const ids = [];
    const add = (id) => { if (T[id] && ids.indexOf(id) < 0) ids.push(id); };
    fam.pool.forEach((id) => {
      const wrongDev = (cs.dev === 'pc' && LAP_ONLY.indexOf(id) >= 0) || (cs.dev === 'lap' && PC_ONLY.indexOf(id) >= 0);
      if (wrongDev && must.indexOf(id) < 0) return;
      add(id);
    });
    must.forEach(add);
    return ids.sort((a, b) => TEST_ORDER.indexOf(a) - TEST_ORDER.indexOf(b));
  }

  function causeOptions(cs) {
    const others = R.CASES.filter((c) => c.id !== cs.id && c.cause !== cs.cause);
    const sibDev = shuffle(others.filter((c) => c.fam === cs.fam && c.dev === cs.dev)), sib = shuffle(others.filter((c) => c.fam === cs.fam && c.dev !== cs.dev));
    const rest = shuffle(others.filter((c) => c.fam !== cs.fam && c.dev === cs.dev));
    const out = [cs.cause];
    sibDev.concat(rest, sib).forEach((c) => { if (out.length < 4 && out.indexOf(c.cause) < 0) out.push(c.cause); });
    return shuffle(out);
  }

  function fixOptions(cs, canBackup) {
    const ok = (id) => id !== cs.fix && R.FIXES[id] && (canBackup || !R.FIXES[id].backup);
    const list = [];
    const push = (id) => { if (ok(id) && list.indexOf(id) < 0) list.push(id); };
    (cs.alt || []).forEach(push);
    shuffle(R.CASES.filter((c) => c.fam === cs.fam && c.id !== cs.id && c.dev === cs.dev)).forEach((c) => push(c.fix));
    shuffle(R.CASES.filter((c) => c.dev === cs.dev)).forEach((c) => push(c.fix));
    return shuffle([cs.fix].concat(list.slice(0, 3)));
  }

  MG.caseTip = function (cs) {
    const s = cs.why.split(/\.\s/)[0];
    return s.length > 150 ? s.slice(0, 147) + '...' : s + '.';
  };

  /* chain of reasoning card (used after a job and in the notebook) */
  MG.caseChain = function (cs, parent) {
    const box = h('div', 'rp-chain', null, parent);
    const row = (label, text) => { const r = h('div', 'rc-row', null, box); h('span', 'rc-l', label, r); h('span', 'rc-t', text, r); };
    row('Triệu chứng', cs.name + ' (' + DEV[cs.dev] + ')');
    const ind = cs.ind && R.CODES[cs.ind];
    if (ind) row('Tín hiệu', R.CODE_SECT[ind.sect].name + '\n' + ind.mean);
    const keys = (cs.key || []).filter((id) => T[id]);
    row('Chẩn đoán chuẩn', keys.map((id, i) => (i + 1) + '. ' + T[id].name).join('\n'));
    row('Nguyên nhân', cs.cause);
    row('Cách sửa', R.FIXES[cs.fix].name);
    if (ind && MG.handbook) {
      const hb = btn('Xem trong Sổ tay kỹ thuật', 'gbtn small ghost', () => { KG.sfx('click'); MG.handbook(ind.id); }, box);
      hb.type = 'button';
    }
    return box;
  };

  /* ---------- result screen ---------- */
  function explain(cs, rep, done) {
    const m = UI.modal({ title: 'Giải thích của Kuro', cls: 'mg rp-explain', closable: false, accent: '#ff4da6' });
    const top = h('div', 'rx-top', null, m.body);
    UI.avatar('kuro', top);
    const sc = h('div', 'rx-score', null, top);
    h('b', null, KG.stars(rep.stars) + '  ' + rep.pts + '/100', sc);
    h('span', null, 'Điểm quy trình · ' + rep.minutes + ' phút chẩn đoán', sc);
    const list = h('div', 'rx-list', null, m.body);
    rep.lines.forEach((l) => {
      const r = h('div', 'rx-row ' + (l.ok ? 'ok' : 'bad'), null, list);
      h('i', null, l.ok ? '✔' : '✖', r);
      h('span', null, l.text, r);
      h('b', null, (l.d > 0 ? '+' : '') + l.d, r);
    });
    if (rep.expense > 0) {
      const e = h('p', 'rx-exp', 'Chi phí phát sinh: ' + money(rep.expense) + ' (phép thử ' + money(rep.testCost) + (rep.waste ? ', thay thừa linh kiện ' + money(rep.waste) : '') + ') - trừ vào tiền công.', m.body);
      if (rep.waste) e.classList.add('bad');
    }
    MG.caseChain(cs, m.body);
    const q = h('div', 'rx-why', null, m.body);
    h('b', null, 'Kuro: ', q);
    q.append(cs.why);
    btn('Đã hiểu!', 'gbtn primary', () => { sfx('click'); m.close(); done(); }, m.foot);
  }

  /* ======================= REPAIR ======================= */
  MG.repair = function (cust, done) {
    const order = cust.order, cs = order.problem;
    const lvl = selfLvl();
    const ids = poolOf(cs);
    const keyNS = (cs.key || []).filter((id) => T[id] && !T[id].s);
    const free = keyNS.length + 2 + Math.floor(lvl / 3);
    const canBackup = ids.indexOf('backup') >= 0;
    const budget = (cs.key || []).reduce((a, id) => a + (T[id] ? T[id].m : 0), 0) + 20;

    const ind = cs.ind ? R.CODES[cs.ind] : null;
    const st = { decodeOk: !ind, wrongDecode: 0, done: [], pw: 0, minutes: 0, cost: 0, wrongCause: 0, causeOk: false, evAtOk: 0, wrongFix: [], waste: 0, escViol: 0, preViol: 0, cycles: 0, dataLoss: false, repLoss: 0, finished: false };
    const has = (id) => st.done.indexOf(id) >= 0;

    const m = UI.modal({ title: 'Sửa ' + DEV[cs.dev], cls: 'mg rp2', closable: false, accent: '#ff4da6' });
    const quote = h('div', 'mg-quote', null, m.body);
    h('b', null, cust.gname + ': ', quote);
    quote.append('"' + order.say + '"');
    h('div', 'rp-case', cs.name, m.body);

    const stat = h('div', 'rp-stat', null, m.body);
    const sTests = h('span', null, '', stat), sTime = h('span', null, '', stat), sCost = h('span', null, '', stat);
    let hn = 0;
    const head = (t) => h('h4', null, (++hn) + '. ' + t, m.body);
    head('Chẩn đoán - đi từ đơn giản đến phức tạp');
    h('p', 'gm-p small', 'Mỗi phép thử tốn thời gian (và đôi khi tiền). Hãy hỏi khách trước, làm các bước rẻ và ngoài máy trước, xả tĩnh điện (ESD) trước khi chạm linh kiện, sao lưu trước khi can thiệp dữ liệu.', m.body);
    const log = h('div', 'rp-log', null, m.body);
    const chips = h('div', 'rp-groups', null, m.body);
    const grid = h('div', 'rp-tests2', null, m.body);
    const decBtns = [];
    let decNote = null, decBox = null, decHold = null;
    if (ind) {
      head('Giải mã tín hiệu báo lỗi');
      decNote = h('p', 'gm-p small', 'Chạy phép thử "Đọc tín hiệu báo lỗi của máy" để quan sát đèn / tiếng bíp / mã trên máy, rồi chọn ý nghĩa đúng. Không nhớ thì mở Sổ tay kỹ thuật để tra.', m.body);
      decHold = h('div', 'rp-sigholder', null, m.body);
      decBox = h('div', 'rp-causes', null, m.body);
      btn('Mở Sổ tay kỹ thuật', 'gbtn small ghost', () => { sfx('click'); MG.handbook(); }, m.body).type = 'button';
    }
    head('Kết luận nguyên nhân');
    const lockCause = h('p', 'gm-p small', ind ? 'Hãy giải mã tín hiệu báo lỗi trước khi kết luận nguyên nhân.' : '', m.body);
    if (!ind) lockCause.hidden = true;
    const causes = h('div', 'rp-causes', null, m.body);
    head('Chọn cách sửa');
    const lockNote = h('p', 'gm-p small', 'Hãy kết luận đúng nguyên nhân trước khi sửa.', m.body);
    const fixes = h('div', 'rp-fixes', null, m.body);
    const msg = h('div', 'rp-msg', '', m.body);

    const groups = R.GROUPS.filter((g) => ids.some((id) => T[id].g === g.id));
    let active = groups[0].id;

    function counters() {
      const ns = st.done.filter((id) => !T[id].s).length;
      sTests.textContent = 'Phép thử: ' + ns + (ns > free ? ' (quá ' + (ns - free) + ')' : ' / ' + free + ' hợp lý');
      sTests.className = ns > free ? 'bad' : '';
      sTime.textContent = 'Thời gian: ' + st.minutes + ' phút';
      sTime.className = st.minutes > budget ? 'bad' : '';
      sCost.textContent = 'Chi phí: ' + money(st.cost + st.waste);
      sCost.className = st.cost + st.waste > 0 ? 'bad' : '';
    }
    function row(cls, label, text) {
      const r = h('div', 'rp-clue ' + cls, null, log);
      if (label) h('b', null, label + ': ', r);
      r.append(text);
      log.scrollTop = log.scrollHeight;
    }

    function runTest(id) {
      if (has(id) || st.finished) return;
      const t = T[id];
      sfx('tick');
      if (t.i && !has('esd')) { st.escViol++; row('warn', 'Cảnh báo', 'Bạn chạm vào linh kiện bên trong khi chưa rút nguồn / xả tĩnh điện (ESD): có thể làm hỏng linh kiện!'); }
      if (t.pre) t.pre.need.forEach((p) => { if (!has(p)) { st.preViol++; row('warn', 'Cảnh báo', t.pre.warn); } });
      if (t.p) { st.pw++; if (cs.clk && st.pw > 1) { st.cycles++; row('warn', 'Cảnh báo', 'Cấp điện nhiều lần cho ổ đang phát tiếng click có thể làm hỏng đĩa từ vĩnh viễn!'); } }
      st.done.push(id); st.minutes += t.m; st.cost += t.c;
      const raw = (cs.find && cs.find[id]) || (id === 'read_ind' && ind ? '!' + ind.obs : t.ok);
      const hot = raw.charAt(0) === '!';
      row(hot ? 'hot' : '', t.name.split(':')[0].split(' (')[0], hot ? raw.slice(1) : raw);
      if (id === 'read_ind' && ind) {
        decHold.textContent = '';
        MG.signal(decHold, ind, { autoSound: true });
        decBtns.forEach((x) => { x.disabled = x.classList.contains('wrong'); });
        decNote.textContent = 'Đã đọc tín hiệu. Chọn ý nghĩa đúng của tín hiệu này (bấm "Phát lại" ở khung tín hiệu bên dưới để xem / nghe lại).';
      }
      counters(); renderTests();
    }

    function renderChips() {
      chips.textContent = '';
      groups.forEach((g) => {
        const all = ids.filter((id) => T[id].g === g.id), used = all.filter(has).length;
        const c = btn(g.name + ' ' + used + '/' + all.length, 'rp-chip' + (g.id === active ? ' on' : ''), () => { active = g.id; renderChips(); renderTests(); sfx('click'); }, chips);
        c.type = 'button';
      });
    }
    function renderTests() {
      renderChips();
      grid.textContent = '';
      ids.filter((id) => T[id].g === active).forEach((id) => {
        const t = T[id];
        const b = btn('', 'gbtn test' + (has(id) ? ' used' : ''), () => runTest(id), grid);
        h('span', 't-n', t.name, b);
        h('span', 't-m', (t.m + ' phút') + (t.c ? ' · ' + money(t.c) : ''), b);
        if (has(id)) b.disabled = true;
      });
    }

    const causeBtns = [];
    if (ind) {
      const others = R.CODE_ORDER.map((id) => R.CODES[id]).filter((e) => e.id !== ind.id && e.mean !== ind.mean);
      const pick = shuffle(others.filter((e) => e.sect === ind.sect)).concat(shuffle(others.filter((e) => e.sect !== ind.sect && R.CODE_SECT[e.sect].grp === R.CODE_SECT[ind.sect].grp)), shuffle(others.filter((e) => e.pat.k === ind.pat.k)), shuffle(others));
      const opts = [ind.mean];
      pick.forEach((e) => { if (opts.length < 4 && opts.indexOf(e.mean) < 0) opts.push(e.mean); });
      shuffle(opts).forEach((text) => {
        const b = btn(text, 'gbtn cause', () => {
          if (st.decodeOk || st.finished || !has('read_ind')) return;
          if (text !== ind.mean) {
            st.wrongDecode++; b.classList.add('wrong'); b.disabled = true; sfx('error');
            msg.textContent = 'Chưa đúng ý nghĩa của tín hiệu này. Đối chiếu lại mẫu đèn / bíp / mã với Sổ tay kỹ thuật.'; msg.className = 'rp-msg bad';
            m.card.classList.remove('shake'); void m.card.offsetWidth; m.card.classList.add('shake');
            return;
          }
          st.decodeOk = true; b.classList.add('right'); sfx('success');
          decBtns.forEach((x) => { x.disabled = true; });
          causeBtns.forEach((x) => { x.disabled = false; });
          row('hot', 'Đã giải mã', ind.mean);
          decNote.textContent = 'Đã giải mã tín hiệu. Giờ kết luận nguyên nhân thực tế.';
          lockCause.textContent = 'Dựa vào ý nghĩa tín hiệu và các kết quả đo để chọn nguyên nhân.';
          msg.textContent = 'Đúng ý nghĩa tín hiệu! Giờ tìm nguyên nhân thật sự.'; msg.className = 'rp-msg good';
        }, decBox);
        b.disabled = true;
        decBtns.push(b);
      });
    }
    causeOptions(cs).forEach((text) => {
      const b = btn(text, 'gbtn cause', () => {
        if (st.causeOk || st.finished || !st.decodeOk) return;
        if (text !== cs.cause) {
          st.wrongCause++; b.classList.add('wrong'); b.disabled = true; sfx('error');
          msg.textContent = 'Kết luận này chưa khớp với các kết quả đo. Xem lại bằng chứng!'; msg.className = 'rp-msg bad';
          m.card.classList.remove('shake'); void m.card.offsetWidth; m.card.classList.add('shake');
          return;
        }
        st.causeOk = true; st.evAtOk = keyNS.filter(has).length;
        b.classList.add('right'); sfx('success');
        causeBtns.forEach((x) => { x.disabled = true; });
        fixBtns.forEach((x) => { x.disabled = false; x.classList.remove('locked'); });
        lockNote.textContent = 'Đã xác định nguyên nhân. Chọn cách sửa phù hợp.';
        msg.textContent = 'Đúng nguyên nhân! Giờ chọn cách sửa.'; msg.className = 'rp-msg good';
      }, causes);
      b.disabled = !st.decodeOk;
      causeBtns.push(b);
    });

    const fixBtns = [];
    const tried = {};
    fixOptions(cs, canBackup).forEach((id) => {
      const f = R.FIXES[id];
      const b = btn('', 'gbtn fix locked', () => {
        if (st.finished || tried[id] || !st.causeOk) return;
        if (f.backup && !has('backup') && !has('clone_img') && !st.dataLoss) st.dataLoss = true;
        if (id !== cs.fix) {
          tried[id] = true; st.wrongFix.push(id); b.classList.add('wrong'); b.disabled = true; sfx('error');
          let t = 'Không hiệu quả! Máy vẫn lỗi - xem lại chẩn đoán.';
          if (f.kind === 'part') { st.waste += f.waste; st.repLoss += 0.4; t = 'Đã thay thừa linh kiện! Mất ' + money(f.waste) + ' và uy tín cửa hàng.'; }
          if (f.backup && st.dataLoss) { t += ' Dữ liệu của khách đã bị mất vì chưa sao lưu!'; }
          msg.textContent = t; msg.className = 'rp-msg bad';
          m.card.classList.remove('shake'); void m.card.offsetWidth; m.card.classList.add('shake');
          counters();
          return;
        }
        st.finished = true; b.classList.add('right'); sfx('success');
        fixBtns.forEach((x) => { x.disabled = true; });
        const finish = (q) => {
          const rep = grade(q);
          m.close();
          if (KG.train && KG.train.record) KG.train.record(cs, st, rep, { training: cust.training || (cust.order && cust.order.training) });
          explain(cs, rep, () => done({ stars: rep.stars, note: 'Quy trình ' + rep.pts + '/100', pts: rep.pts, tests: rep.tests, wrong: st.wrongFix.length, expense: rep.expense, rep: rep.rep, dataLoss: st.dataLoss }));
        };
        if (f.theme) {
          msg.textContent = 'Đúng rồi! Giờ thực hiện thao tác cho khéo...'; msg.className = 'rp-msg good';
          setTimeout(() => MG.quick(f.theme, (q) => finish(q)), 450);
        } else { msg.textContent = 'Sửa thành công!'; msg.className = 'rp-msg good'; setTimeout(() => finish(null), 600); }
      }, fixes);
      h('span', 't-n', f.name, b);
      if (f.kind === 'part') h('span', 't-m', 'thay linh kiện', b);
      b.disabled = true;
      fixBtns.push(b);
    });

    function grade(q) {
      const lines = [];
      let pts = 80;
      const add = (ok, text, d) => { pts += d; lines.push({ ok, text, d }); };
      const ns = st.done.filter((id) => !T[id].s);
      if (st.done[0] === 'ask') add(true, 'Hỏi khách trước khi làm', 4);
      let maxT = 0, bad = null;
      ns.forEach((id) => { if (!bad && T[id].t < maxT) bad = id; maxT = Math.max(maxT, T[id].t); });
      if (ns.length >= 2) {
        if (!bad) add(true, 'Đi từ kiểm tra đơn giản đến phức tạp', 8);
        else add(false, 'Làm bước phức tạp trước bước đơn giản (' + T[bad].name.split(':')[0].split(' (')[0] + ')', -6);
      }
      if (keyNS.length) {
        const ratio = st.evAtOk / keyNS.length;
        if (st.evAtOk === 0) add(false, 'Kết luận khi chưa có bằng chứng (đoán mò)', -20);
        else if (ratio < 0.5) add(false, 'Kết luận khi còn thiếu bằng chứng then chốt', -8);
        else if (ratio >= 1) add(true, 'Thu thập đủ bằng chứng then chốt', 6);
      }
      const inside = st.done.filter((id) => T[id].i).length;
      if (st.escViol) add(false, 'Chạm linh kiện khi chưa xả tĩnh điện / rút nguồn (ESD)', -10);
      else if (inside) add(true, 'Đảm bảo an toàn ESD trước khi mở máy', 3);
      const backedUp = has('backup') || has('clone_img');
      if (cs.backup && backedUp && !st.dataLoss) add(true, 'Sao lưu dữ liệu trước khi can thiệp', 6);
      if (st.dataLoss) add(false, 'Thao tác phá dữ liệu khi chưa sao lưu', -25);
      if (st.preViol) add(false, 'Chạy phục hồi trực tiếp trên ổ gốc thay vì bản clone', -15 * st.preViol);
      if (st.cycles) add(false, 'Cấp điện nhiều lần cho ổ đang click', -8 * st.cycles);
      const extra = Math.max(0, ns.length - free);
      if (extra) add(false, extra + ' phép thử thừa (tốn thời gian và tiền)', -3 * extra);
      if (ind) {
        if (!st.wrongDecode) add(true, 'Giải mã đúng tín hiệu báo lỗi ngay lần đầu', 6);
        else add(false, 'Giải mã sai tín hiệu ' + st.wrongDecode + ' lần', -4 * st.wrongDecode);
      }
      if (st.wrongCause) add(false, 'Kết luận sai nguyên nhân ' + st.wrongCause + ' lần', -6 * st.wrongCause);
      if (st.wrongFix.length) add(false, 'Chọn sai cách sửa ' + st.wrongFix.length + ' lần' + (st.waste ? ' (thay thừa linh kiện)' : ''), -12 * st.wrongFix.length);
      const over = Math.floor((st.minutes - budget) / 10);
      if (over > 0) add(false, 'Chẩn đoán mất nhiều thời gian hơn cần thiết', -2 * over);
      pts = clamp(Math.round(pts), 0, 100);
      let stars = pts >= 88 ? 3 : pts >= 60 ? 2 : 1;
      if (q != null) {
        if (q < 0.35) { stars = Math.max(1, stars - 1); lines.push({ ok: false, text: 'Thao tác cẩu thả khi sửa', d: 0 }); }
        else if (q >= 0.85 && pts >= 80) { stars = 3; lines.push({ ok: true, text: 'Thao tác sửa hoàn hảo', d: 0 }); }
      }
      if (st.dataLoss) stars = 1;
      const testCost = st.cost, waste = st.waste;
      return { stars, pts, lines, minutes: st.minutes, tests: ns.length, testCost, waste, expense: testCost + waste, rep: -st.repLoss - (st.dataLoss ? 2.5 : 0) };
    }

    renderTests(); counters();
    btn('Sổ tay kỹ thuật', 'gbtn', () => { sfx('click'); if (MG.handbook) MG.handbook(); }, m.foot).type = 'button';
    btn('Huỷ - để sau', 'gbtn ghost', () => { if (st.finished) return; m.close(); done(null); }, m.foot);
    MG.last = { m };
  };

  /* ======================= NOTEBOOK ======================= */
  MG.casebook = function () {
    const S = KG.S;
    const notes = S.notes || {};
    const m = UI.modal({ title: 'Sổ tay sửa máy của Kuro', cls: 'menu casebook', accent: '#ff4da6' });
    const seen = R.CASES.filter((c) => notes[c.id]).length;
    h('p', 'gm-p small', 'Đã gặp ' + seen + ' / ' + R.CASES.length + ' ca. Mỗi ca ghi lại chuỗi triệu chứng, phép thử, nguyên nhân, cách sửa và lời giải thích thật của nghề sửa máy tính.', m.body);
    Object.keys(R.FAMILIES).forEach((fid) => {
      const cases = R.CASES.filter((c) => c.fam === fid);
      const sec = h('div', 'cb-fam', null, m.body);
      h('h4', null, R.FAMILIES[fid].name + ' (' + cases.filter((c) => notes[c.id]).length + '/' + cases.length + ')', sec);
      cases.forEach((c) => {
        const n = notes[c.id];
        const card = h('div', 'cb-case' + (n ? '' : ' lock'), null, sec);
        const head = h('button', 'cb-head', null, card); head.type = 'button';
        h('span', 'cb-n', n ? c.name : '??? ' + (DEV[c.dev] === 'laptop' ? '(laptop)' : '(máy bàn)'), head);
        h('span', 'cb-s', n ? KG.stars(n.best) + ' · ' + n.n + ' lần' : 'chưa gặp', head);
        if (!n) return;
        const bodyEl = h('div', 'cb-body', null, card); bodyEl.hidden = true;
        MG.caseChain(c, bodyEl);
        const q = h('div', 'rx-why', null, bodyEl); h('b', null, 'Kuro: ', q); q.append(c.why);
        head.addEventListener('click', () => { sfx('click'); bodyEl.hidden = !bodyEl.hidden; });
      });
    });
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
  };

  KG.noteCase = function (caseId, stars) {
    const S = KG.S;
    S.notes = S.notes || {};
    const n = S.notes[caseId] || { n: 0, best: 0 };
    n.n++; n.best = Math.max(n.best, stars);
    S.notes[caseId] = n;
  };
})();
