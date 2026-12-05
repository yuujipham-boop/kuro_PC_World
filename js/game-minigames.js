/* Kuro PC World - mini-games: repair diagnosis, PC build, quick timing / dust tapping, accessory sale */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const D = KG.data;
  const { h, btn, sfx } = KG;
  const { rnd, pick, clamp } = KG;
  const UI = KG.ui;
  const MG = (KG.mg = {});
  const shuffle = (a) => a.slice().sort(() => Math.random() - 0.5);

  function frame(title, accent, cust, opts) {
    const m = UI.modal({ title, cls: 'mg ' + ((opts && opts.cls) || ''), closable: false, accent });
    if (cust) {
      const q = h('div', 'mg-quote', null, m.body);
      h('b', null, cust.gname + ': ', q);
      q.append('"' + cust.order.say + '"');
    }
    return m;
  }
  const selfLvl = () => KG.S.xp.self.lvl;

  /* ======================= REPAIR ======================= */
  MG.repair = function (cust, done) {
    const order = cust.order, prob = order.problem;
    const free = 3 + Math.floor(selfLvl() / 3);
    const m = frame('Sửa máy: ' + prob.name, '#ff4da6', cust);
    let tests = 0, wrong = 0, finished = false;
    const used = {};
    const fixDef = D.FIXES.find((f) => f.id === prob.fix);
    const options = shuffle([fixDef].concat(shuffle(D.FIXES.filter((f) => f.id !== prob.fix)).slice(0, 3)));
    const tried = {};

    const stat = h('div', 'rp-stat', null, m.body);
    const sTests = h('span', null, '', stat), sWrong = h('span', null, '', stat);
    h('h4', null, '1. Chẩn đoán - chọn phép thử', m.body);
    h('p', 'gm-p small', 'Vượt quá ' + free + ' lượt thử miễn phí sẽ bị trừ sao. Sửa sai cũng bị trừ sao.', m.body);
    const grid = h('div', 'rp-tests', null, m.body);
    const log = h('div', 'rp-log', null, m.body);
    h('h4', null, '2. Chọn cách sửa', m.body);
    const fixes = h('div', 'rp-fixes', null, m.body);
    const msg = h('div', 'rp-msg', '', m.body);

    function counters() {
      sTests.textContent = 'Phép thử: ' + tests + (tests > free ? ' (quá ' + (tests - free) + ')' : ' / ' + free + ' miễn phí');
      sTests.className = tests > free ? 'bad' : '';
      sWrong.textContent = 'Sửa sai: ' + wrong;
      sWrong.className = wrong ? 'bad' : '';
    }
    D.TESTS.forEach((t) => {
      const b = btn(t.name, 'gbtn test', () => {
        if (used[t.id]) return;
        used[t.id] = true; tests++; b.classList.add('used'); sfx('tick');
        const text = prob.clues[t.id];
        const row = h('div', 'rp-clue' + (/!/.test(text) ? ' hot' : ''), null, log);
        h('b', null, t.name + ': ', row); row.append(text);
        log.scrollTop = log.scrollHeight;
        counters();
      }, grid);
    });
    options.forEach((f) => {
      const b = btn(f.name, 'gbtn fix', () => {
        if (finished || tried[f.id]) return;
        if (f.id !== prob.fix) {
          tried[f.id] = true; wrong++; b.classList.add('wrong'); b.disabled = true; sfx('error');
          msg.textContent = 'Không hiệu quả! Máy vẫn lỗi - thử cách khác.'; msg.className = 'rp-msg bad';
          m.card.classList.remove('shake'); void m.card.offsetWidth; m.card.classList.add('shake');
          counters();
          return;
        }
        finished = true; b.classList.add('right'); sfx('success');
        let stars = tests <= free && wrong === 0 ? 3 : (tests <= free + 2 && wrong <= 1 ? 2 : 1);
        const finish = (q) => {
          let s = stars, note = '';
          if (q != null) {
            if (q < 0.35) { s = Math.max(1, s - 1); note = 'Thao tác cẩu thả'; }
            else if (q >= 0.85 && s === 2 && tests <= free + 1) { s = 3; note = 'Thao tác hoàn hảo'; }
          }
          m.close(); done({ stars: s, note, tests, wrong });
        };
        if (f.theme) {
          msg.textContent = 'Đúng rồi! Giờ thực hiện thao tác cho khéo...'; msg.className = 'rp-msg good';
          setTimeout(() => MG.quick(f.theme, (q) => finish(q)), 450);
        } else { msg.textContent = 'Sửa thành công!'; msg.className = 'rp-msg good'; setTimeout(() => finish(null), 600); }
      }, fixes);
    });
    counters();
    btn('Huỷ - để sau', 'gbtn ghost', () => { if (finished) return; m.close(); done(null); }, m.foot);
    MG.last = { m };
  };

  /* ======================= QUICK (timing / dust) ======================= */
  MG.quick = function (theme, done, cancel) {
    const lvl = selfLvl();
    const titles = { paste: 'Tra keo tản nhiệt', cable: 'Đi dây gọn gàng', dust: 'Quét bụi trong case' };
    const m = UI.modal({ title: titles[theme] || 'Thao tác nhanh', cls: 'mg quick', closable: false, accent: '#3de8ff' });
    let finished = false;
    const end = (q) => { if (finished) return; finished = true; m.close(); done(q); };
    if (theme === 'dust') {
      h('p', 'gm-p small', 'Chạm vào cục bụi trước khi nó bay mất! (9 cục)', m.body);
      const info = h('div', 'rp-stat', null, m.body);
      const sh = h('span', null, 'Đã quét: 0 / 9', info);
      const arena = h('div', 'dust-arena', null, m.body);
      h('div', 'dust-pc', null, arena);
      let hits = 0, spawned = 0, alive = 0;
      const total = 9, life = 1900 - Math.min(500, lvl * 40);
      const timers = [];
      const spawn = () => {
        if (finished) return;
        if (spawned >= total) return;
        spawned++; alive++;
        const d = h('button', 'dust', '', arena); d.type = 'button'; d.setAttribute('aria-label', 'Bụi');
        d.style.left = (8 + Math.random() * 78) + '%'; d.style.top = (10 + Math.random() * 72) + '%';
        let gone = false;
        const out = () => { if (gone) return; gone = true; d.remove(); alive--; check(); };
        d.addEventListener('pointerdown', (e) => { e.preventDefault(); if (gone) return; hits++; sh.textContent = 'Đã quét: ' + hits + ' / ' + total; sfx('wipe'); d.classList.add('pop'); gone = true; alive--; setTimeout(() => d.remove(), 160); check(); });
        timers.push(setTimeout(out, life));
        timers.push(setTimeout(spawn, 520 + Math.random() * 380));
      };
      const check = () => { if (spawned >= total && alive <= 0) timers.push(setTimeout(() => end(hits / total), 350)); };
      timers.push(setTimeout(spawn, 500));
      btn('Bỏ qua (sơ sài)', 'gbtn ghost', () => { timers.forEach(clearTimeout); end(Math.min(0.3, hits / total)); }, m.foot);
      return;
    }
    const tight = theme === 'cable' ? 0.78 : 1;
    h('p', 'gm-p small', theme === 'paste' ? 'Bấm "DỪNG" khi con trượt nằm trong vùng xanh để tra keo vừa đủ (3 lần).' : 'Bấm "DỪNG" đúng nhịp khi dây thẳng hàng với khe (3 lần).', m.body);
    const info = h('div', 'rp-stat', null, m.body);
    const sr = h('span', null, 'Lượt 1 / 3', info), ss = h('span', null, 'Điểm: 0%', info);
    const track = h('div', 'tm-track', null, m.body);
    const zone = h('div', 'tm-zone', null, track);
    const cur = h('div', 'tm-cursor', null, track);
    const res = h('div', 'tm-res', '', m.body);
    let round = 0, pos = 0, dirn = 1, zc = 0.5, zw = 0.2, raf = 0, last = performance.now(), scores = [], locked = false;
    function setup() {
      zw = [0.24, 0.19, 0.15][round] * tight * (1 + Math.min(0.36, lvl * 0.03));
      zc = 0.2 + Math.random() * 0.6;
      zc = clamp(zc, zw / 2 + 0.02, 1 - zw / 2 - 0.02);
      zone.style.left = ((zc - zw / 2) * 100) + '%'; zone.style.width = (zw * 100) + '%';
      pos = Math.random() < 0.5 ? 0 : 1; dirn = pos ? -1 : 1;
      sr.textContent = 'Lượt ' + (round + 1) + ' / 3';
      res.textContent = '';
    }
    const speeds = [0.9, 1.15, 1.45];
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      if (locked) return;
      pos += dirn * speeds[round] * dt * (theme === 'cable' ? 1.15 : 1);
      if (pos >= 1) { pos = 1; dirn = -1; } else if (pos <= 0) { pos = 0; dirn = 1; }
      cur.style.left = (pos * 100) + '%';
    };
    const stop = btn('DỪNG!', 'gbtn primary big tm-btn', () => {
      if (locked || finished) return;
      locked = true;
      const d = Math.abs(pos - zc), half = zw / 2;
      const sc = d <= half ? 0.6 + 0.4 * (1 - d / half) : Math.max(0, 0.32 - (d - half) * 1.6);
      scores.push(sc);
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      ss.textContent = 'Điểm: ' + Math.round(avg * 100) + '%';
      res.textContent = d <= half * 0.35 ? 'Hoàn hảo!' : d <= half ? 'Tốt!' : 'Trượt rồi...';
      res.className = 'tm-res ' + (d <= half ? 'good' : 'bad');
      sfx(d <= half ? 'coin' : 'error');
      round++;
      setTimeout(() => {
        if (round >= 3) { cancelAnimationFrame(raf); end(avg); } else { locked = false; setup(); }
      }, 650);
    }, m.foot);
    btn('Bỏ qua (sơ sài)', 'gbtn ghost', () => { cancelAnimationFrame(raf); end(0.25); }, m.foot);
    setup();
    raf = requestAnimationFrame(loop);
    MG.last = { m, get pos() { return pos; }, get zc() { return zc; }, get zw() { return zw; }, stop };
  };

  /* ======================= PC BUILD ======================= */
  const specOf = (slot, p) => {
    switch (slot) {
      case 'cpu': return p.socket + ' · ' + p.tdp + 'W';
      case 'board': return p.socket + ' · ' + p.size + ' · DDR' + p.ddr;
      case 'cooler': return (p.type === 'aio' ? 'AIO ' + p.rad + 'mm' : 'Tản khí') + ' · làm mát ' + p.rating + 'W';
      case 'ram': return 'DDR' + p.ddr + ' · ' + p.gb + 'GB';
      case 'gpu': return p.len ? p.len + 'mm · ' + p.tdp + 'W' : 'Không cần card rời';
      case 'ssd': return 'Tốc độ ' + p.perf;
      case 'psu': return p.watts + 'W';
      case 'case': return 'Hỗ trợ ' + p.maxBoard + ' · card ≤' + p.gpuMax + 'mm · tản nước ' + (p.rad || 'không');
      case 'rgb': return p.level ? 'Mức đẹp ' + p.level : 'Không có';
      default: return '';
    }
  };
  MG.specOf = specOf;

  MG.build = function (cust, done) {
    const order = cust.order;
    const isUp = order.type === 'upgrade';
    const budget = isUp ? order.budget : order.budget;
    const sel = {};
    if (isUp) Object.keys(order.keep).forEach((k) => { sel[k] = order.keep[k]; });
    const title = isUp ? 'Nâng cấp PC' : order.use === 'itasha' ? 'Ráp PC itasha' : 'Ráp PC';
    const m = frame(title, '#9d8bff', cust, { cls: 'build' });
    const need = h('div', 'bd-need', null, m.body);
    const useName = D.USES[order.use].name;
    h('span', null, 'Nhu cầu: ', need).append(h('b', null, useName, need));
    h('span', null, 'Ngân sách: ' + KG.fmt(budget) + (isUp ? ' (chỉ phần linh kiện mới)' : ''), need);
    const hint = { office: 'Ưu tiên CPU, RAM, SSD. Card rời không cần mạnh.', gaming: 'Ưu tiên card đồ họa và CPU.', streaming: 'Cần CPU mạnh, RAM nhiều, card khá.', itasha: 'Ưu tiên ngoại hình: case đẹp, RAM/RGB, rồi mới đến sức mạnh.' }[order.use];
    h('p', 'gm-p small', hint, m.body);
    const rows = h('div', 'bd-slots', null, m.body);
    const stats = h('div', 'bd-stats', null, m.body);
    const msgs = h('div', 'bd-msgs', null, m.body);
    let doneBtn;
    const evalNow = () => KG.evalOrderBuild(order, sel);

    function render() {
      const ev = evalNow();
      rows.textContent = '';
      D.SLOTS.forEach((s) => {
        const locked = isUp && order.locked[s.id];
        const p = locked ? KG.partById(s.id, order.locked[s.id]) : sel[s.id];
        const open = !locked;
        const r = h('button', 'bd-slot' + (p ? ' has' : '') + (locked ? ' locked' : ''), null, rows); r.type = 'button';
        h('span', 'bd-l', s.name, r);
        const mid = h('span', 'bd-p', null, r);
        h('b', null, p ? p.name : 'Chạm để chọn...', mid);
        if (p) h('em', null, specOf(s.id, p), mid);
        h('span', 'bd-pr', locked ? 'Đang dùng' : p ? (p.price ? KG.fmt(p.price) : '0đ') : '', r);
        if (open) r.addEventListener('click', () => { sfx('click'); choose(s.id); });
      });
      stats.textContent = '';
      const spent = isUp ? ev.spent : ev.total;
      const cell = (l, v, cls) => { const c = h('div', 'bd-cell ' + (cls || ''), null, stats); h('span', null, l, c); h('b', null, v, c); return c; };
      cell(isUp ? 'Chi phí mới' : 'Tổng tiền', KG.fmt(spent) + ' / ' + KG.fmtShort(budget), spent > budget ? 'bad' : '');
      const psu = ev.parts.psu;
      cell('Công suất', (psu ? psu.watts : '?') + 'W / cần ' + ev.watts + 'W', psu && psu.watts < ev.watts ? 'bad' : '');
      cell('Độ phù hợp', ev.complete && !ev.errors.length ? ev.fit + '%' : '—', ev.fit >= 97 ? 'good' : '');
      cell('Dự kiến', ev.complete && !ev.errors.length && spent <= budget * 1.0001 ? KG.stars(ev.stars) : '—', '');
      msgs.textContent = '';
      ev.errors.forEach((e) => h('div', 'bd-msg bad', 'Lỗi: ' + e, msgs));
      if (spent > budget) h('div', 'bd-msg bad', 'Vượt ngân sách ' + KG.fmt(spent - budget) + ' - khách sẽ không hài lòng.', msgs);
      if (!ev.errors.length) ev.warns.forEach((e) => h('div', 'bd-msg warn', 'Lưu ý: ' + e, msgs));
      if (!ev.complete) h('div', 'bd-msg', 'Chọn đủ linh kiện để hoàn tất.', msgs);
      if (doneBtn) { doneBtn.disabled = !ev.complete || ev.errors.length > 0; doneBtn.classList.toggle('off', doneBtn.disabled); }
    }

    function choose(slot) {
      const cm = UI.modal({ title: 'Chọn ' + D.SLOTS.find((s) => s.id === slot).name, cls: 'mg choose', closable: true, accent: '#9d8bff' });
      const baseErr = KG.evalOrderBuild(order, sel).errors;
      let list = isUp ? [order.keep[slot]].concat(KG.partsAvail(slot)) : KG.partsAvail(slot);
      list = list.filter((p, i, a) => a.findIndex((q) => q.id === p.id) === i);
      if (!isUp) list.sort((a, b) => a.price - b.price);
      else { const k = list.shift(); list.sort((a, b) => a.price - b.price); list.unshift(k); }
      list.forEach((p) => {
        const trial = Object.assign({}, sel, { [slot]: p });
        const ev = KG.evalOrderBuild(order, trial);
        const newErr = ev.errors.find((e) => baseErr.indexOf(e) < 0);
        const r = h('button', 'ch-opt' + (sel[slot] && sel[slot].id === p.id ? ' on' : '') + (newErr ? ' bad' : ''), null, cm.body); r.type = 'button';
        const mid = h('span', 'ch-mid', null, r);
        h('b', null, p.name, mid); h('em', null, specOf(slot, p), mid);
        if (newErr) h('i', null, 'Không hợp: ' + newErr, mid);
        h('span', 'ch-pr', p.price ? KG.fmt(p.price) : (p.keepOf ? 'Miễn phí' : '0đ'), r);
        r.addEventListener('click', () => { sfx('click'); sel[slot] = p; cm.close(); render(); });
      });
      btn('Đóng', 'gbtn', () => cm.close(), cm.foot);
    }

    doneBtn = btn('Hoàn tất & giao máy', 'gbtn primary', () => {
      const ev = evalNow();
      if (!ev.complete || ev.errors.length) { sfx('error'); return; }
      m.close();
      const spent = isUp ? ev.spent : ev.total;
      let stars = ev.stars;
      if (spent > budget) stars = 1;
      done({ stars, ev, spent, note: 'Độ phù hợp ' + ev.fit + '%' });
    }, m.foot);
    btn('Huỷ - để sau', 'gbtn ghost', () => { m.close(); done(null); }, m.foot);
    render();
    MG.last = { m, sel, order, render, evalNow };
  };

  /* ======================= ACCESSORY ======================= */
  MG.accessory = function (cust, done) {
    const o = cust.order;
    const m = frame('Bán ' + o.A.name, '#ffd36b', cust);
    h('p', 'gm-p', 'Ngân sách của khách: ' + KG.fmt(o.budget) + '. Chọn món phù hợp nhất.', m.body);
    o.A.items.forEach((it, i) => {
      const r = btn('', 'bd-slot has acc', () => {
        m.close();
        const stars = i === o.idx ? 3 : (it.p <= o.budget ? (o.idx - i === 1 ? 2 : 1) : 1);
        done({ stars, pick: i, note: it.p > o.budget ? 'Quá ngân sách' : i === o.idx ? 'Chọn đúng nhu cầu' : 'Hơi sai ý khách' });
      }, m.body);
      h('span', 'bd-l', i === 0 ? 'Cơ bản' : i === 1 ? 'Tầm trung' : 'Cao cấp', r);
      const mid = h('span', 'bd-p', null, r); h('b', null, it.n, mid);
      h('span', 'bd-pr', KG.fmt(it.p), r);
      if (it.p > o.budget) r.classList.add('over');
    });
    btn('Huỷ - để sau', 'gbtn ghost', () => { m.close(); done(null); }, m.foot);
  };

  /* entry used by jobs when Onii-sama works himself */
  MG.run = function (cust, done) {
    const t = cust.order.type;
    if (t === 'repair') return MG.repair(cust, done);
    if (t === 'build' || t === 'upgrade' || t === 'build_itasha' || t === 'build_stream') return MG.build(cust, done);
    if (t === 'accessory') return MG.accessory(cust, done);
    if (t === 'clean') {
      const m = frame('Vệ sinh máy', '#3de8ff', cust);
      h('p', 'gm-p', 'Hai bước: quét bụi rồi đi lại dây cho gọn.', m.body);
      btn('Bắt đầu', 'gbtn primary', () => {
        m.close();
        MG.quick('dust', (q1) => MG.quick('cable', (q2) => {
          const q = (q1 + q2) / 2;
          done({ stars: q >= 0.75 ? 3 : q >= 0.45 ? 2 : 1, note: 'Điểm thao tác ' + Math.round(q * 100) + '%' });
        }));
      }, m.foot);
      btn('Huỷ - để sau', 'gbtn ghost', () => { m.close(); done(null); }, m.foot);
      return null;
    }
    return null;
  };
})();
