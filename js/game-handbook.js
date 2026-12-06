/* Kuro PC World - animated signal widget (LED / blink / beep / POST code) and the "So tay ky thuat" reference.
   Data comes from game-repair-codes.js (R.CODES, R.CODE_SECT, R.CODE_GRP); sources are cited there. */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const R = KG.data.REPAIR;
  const { h, btn, sfx } = KG;
  const UI = KG.ui;
  const MG = KG.mg;
  const AU = window.KuroAudio;

  const COLOR = { amber: '#ffb347', white: '#f4f7ff', red: '#ff4d5e', blue: '#4da3ff' };
  /* Default AMI/Award-style lengths (vendors rarely document ms). Dell/HP/Apple/NUC profiles use cited timings. */
  const BEEP_PROFILE = {
    approx: { s: 150, l: 450, gap: 170, grp: 520, freq: 896, wave: 'piezo', label: 'Minh họa (AMI/Award/Phoenix không công bố ms)' },
    dell: { s: 300, l: 300, gap: 300, grp: 3000, freq: 896, wave: 'piezo', label: 'Theo Dell KB: bíp 300 ms, khoảng cách 300 ms, 3 s giữa chuỗi' },
    hp: { s: 1000, l: 1000, gap: 2000, grp: 0, freq: 896, wave: 'piezo', label: 'HP legacy: 1 blink/s, nghỉ 2 s (5 chu kỳ có bíp)' },
    apple: { s: 400, l: 1200, gap: 5000, grp: 0, freq: 660, wave: 'mac', label: 'Apple: số tiếng & khoảng nghỉ 5 s (độ dài tiếng không công bố)' },
    nuc: { s: 1000, l: 1000, gap: 2500, grp: 0, freq: 896, wave: 'piezo', label: 'Intel NUC: LED/beep 1 s on/off, nghỉ 2,5 s' },
    ibm: { s: 230, l: 1400, gap: 230, grp: 470, freq: 896, wave: 'piezo', label: 'IBM PC BIOS ~896 Hz (ước từ listing, ms gần đúng)' }
  };
  const BEEP = BEEP_PROFILE.approx;
  const TONES = { pc: { freq: 896, type: 'square', vol: 0.55, wave: 'piezo' }, mac: { freq: 660, type: 'triangle', vol: 0.8, wave: 'mac' }, melody: { freq: 660, type: 'triangle', vol: 0.85, wave: 'mac' } };
  function beepProfile(p) { return (p && p.profile && BEEP_PROFILE[p.profile]) || BEEP_PROFILE.approx; }
  function timingBadge(p) {
    if (p.k === 'beep') {
      const pr = beepProfile(p);
      const exact = p.timing === 'exact' || (p.profile && p.profile !== 'approx');
      return exact ? ('⏱ ' + pr.label) : ('⏱ ' + (p.timingNote || BEEP_PROFILE.approx.label));
    }
    if (p.k === 'blink') {
      return p.timing === 'exact' ? '⏱ Thời gian nháy theo tài liệu hãng' : '⏱ Nhịp nháy minh họa (hãng có thể không ghi ms)';
    }
    return '';
  }

  /* timeline: events [{t, d, c?, f?}] in ms, plus loop length (0 = play once) */
  function timeline(p) {
    const ev = [];
    let t = 0, loop = 0;
    if (p.k === 'blink') {
      p.g.forEach((g, gi) => {
        const on = g[2] != null ? g[2] : p.on, off = g[3] != null ? g[3] : p.off;
        for (let i = 0; i < g[1]; i++) { ev.push({ t, d: on, c: g[0], gi, first: i === 0 && gi > 0 }); t += on + off; }
        if (gi < p.g.length - 1) t += p.gap;
      });
      const lastB = ev[ev.length - 1];
      loop = p.once ? 0 : (p.loop === 0 ? Math.max(t, 1) : lastB.t + lastB.d + (p.loop || 2600));
      return { ev, len: t, loop, once: !!p.once };
    }
    if (p.k === 'beep') {
      const B = beepProfile(p);
      if (p.notes) {
        p.notes.forEach((n) => { ev.push({ t, d: n[1], f: n[0] }); t += n[1] + 30; });
      } else {
        let sp = false;
        const parts = p.s.indexOf(' ') >= 0 ? p.s.split(' ') : [p.s];
        parts.forEach((seg, si) => {
          if (si > 0) { t += B.grp; sp = true; }
          seg.split('').forEach((ch) => {
            if (ch === 's' || ch === 'l') {
              ev.push({ t, d: B[ch], first: sp }); sp = false; t += B[ch] + B.gap;
            }
          });
        });
      }
      const lastP = ev[ev.length - 1];
      const tail = p.loop === 0 ? 0 : (B.grp || p.loop || 2200);
      loop = p.once ? 0 : (p.loop === 0 ? Math.max(t, 1) : lastP.t + lastP.d + tail);
      return { ev, len: t, loop, once: !!p.once };
    }
    return { ev, len: 0, loop: 0, once: true };
  }

  /* o: { mini, autoSound } -> { el, play(sound) } */
  MG.signal = function (parent, e, o) {
    o = o || {};
    const p = e.pat;
    const el = h('div', 'sg sg-' + p.k + (o.mini ? ' sg-mini' : ''), null, parent);
    const stage = h('div', 'sg-stage', null, el);
    let lamp = null, spk = null, chips = [];
    const tl = timeline(p);

    if (p.k === 'led') {
      const bar = h('div', 'sg-board', null, stage);
      h('span', 'sg-cap', 'Cạnh đầu cắm 24-pin', bar);
      p.all.forEach((n) => { const l = h('span', 'sg-led' + (p.on.indexOf(n) >= 0 ? ' on' : ''), null, bar); h('i', null, null, l); h('b', null, n, l); });
    } else if (p.k === 'pcode') {
      const d = h('div', 'sg-seg', null, stage);
      h('span', 'sg-cap', 'Màn hình mã trên mainboard', d);
      const digits = h('div', 'sg-digits', null, d);
      p.code.split('').forEach((ch) => h('b', null, ch.toUpperCase(), digits));
    } else if (p.k === 'blink' || p.k === 'solid') {
      const row = h('div', 'sg-lamprow', null, stage);
      lamp = h('span', 'sg-lamp', null, row);
      h('span', 'sg-cap', p.k === 'blink' ? p.led : (p.led || 'Đèn nguồn'), row);
      if (p.k === 'solid') { lamp.classList.add('on'); lamp.style.setProperty('--lc', COLOR[p.c] || COLOR.white); }
    } else if (p.k === 'beep') {
      const row = h('div', 'sg-lamprow', null, stage);
      spk = h('span', 'sg-spk', '🔊', row);
      h('span', 'sg-cap', p.tone === 'melody' ? 'Giai điệu' : p.tone === 'mac' ? 'Tiếng chuông / bíp' : 'Loa buzzer', row);
    } else {
      stage.classList.add('sg-darkscr');
      h('span', 'sg-cap', 'Màn hình đen', stage);
    }

    if (tl.ev.length && tl.ev.length <= 24 && (p.k === 'beep' || p.k === 'blink')) {
      const cr = h('div', 'sg-chips', null, el);
      tl.ev.forEach((x) => {
        const Bl = beepProfile(p);
        const c = h('i', 'sg-c' + (p.k === 'beep' && !p.notes && x.d >= Bl.l ? ' long' : '') + (x.first ? ' grp' : ''), null, cr);
        if (x.c) c.style.setProperty('--lc', COLOR[x.c]);
        chips.push(c);
      });
    }
    h('p', 'sg-pl', e.pl, el);
    const tb = timingBadge(p);
    if (tb) h('p', 'sg-timing small', tb, el);

    const ctl = h('div', 'sg-ctl', null, el);
    let gen = 0, raf = 0;
    const setOn = (idx) => {
      chips.forEach((c, i) => c.classList.toggle('on', i === idx));
      const x = idx >= 0 ? tl.ev[idx] : null;
      if (lamp && p.k === 'blink') {
        lamp.classList.toggle('on', !!x);
        if (x) lamp.style.setProperty('--lc', COLOR[x.c] || COLOR.white);
      }
      if (spk) spk.classList.toggle('on', !!x);
    };
    function sound() {
      if (!AU || !AU.sfx || !AU.sfx.beeps || p.k !== 'beep') return;
      const tn = TONES[p.tone] || TONES.pc;
      const B = beepProfile(p);
      AU.sfx.beeps(tl.ev.map((x) => [x.t / 1000, x.d / 1000, x.f || tn.freq]), { type: tn.type, vol: tn.vol, wave: B.wave || tn.wave || 'piezo' });
    }
    function play(withSound) {
      const my = ++gen;
      cancelAnimationFrame(raf);
      if (withSound) sound();
      if (!tl.ev.length) return;
      const t0 = performance.now();
      const frame = (now) => {
        if (my !== gen || !el.isConnected) { if (my === gen) setOn(-1); return; }
        let t = now - t0;
        if (tl.once && t > tl.len + 200) { setOn(-1); return; }
        if (!tl.once) t %= tl.loop;
        let idx = -1;
        for (let i = 0; i < tl.ev.length; i++) { if (t >= tl.ev[i].t && t < tl.ev[i].t + tl.ev[i].d) { idx = i; break; } }
        setOn(idx);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }
    if (tl.ev.length) {
      btn('↻ Phát lại', 'gbtn small', () => { sfx('click'); play(true); }, ctl).type = 'button';
      if (p.k === 'beep') btn('🔊 Nghe', 'gbtn small', () => { play(true); }, ctl).type = 'button';
    }
    if (tl.ev.length) setTimeout(() => play(!!o.autoSound), 30);
    return { el, play };
  };

  /* ======================= HANDBOOK ======================= */
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const BRAND = { asus: 'ASUS', gigabyte: 'GIGABYTE', asrock: 'ASRock' };
  const hostOf = (u) => u.replace(/^https?:\/\//, '').replace(/^www\./, '');

  MG.handbook = function (focusId) {
    const m = UI.modal({ title: 'Sổ tay kỹ thuật', cls: 'menu handbook', accent: '#3de8ff' });
    h('p', 'gm-p small', 'Tra cứu đèn báo, tiếng bíp, mã POST và lỗi theo hãng/model. Nguồn có link ở từng nhóm. Dòng ⏱ trên mỗi mục cho biết nhịp bíp/nháy là theo tài liệu hãng hay minh họa.', m.body);
    const search = h('input', 'hb-search', null, m.body);
    search.type = 'search'; search.placeholder = 'Tìm: Dell XPS, Modern 14, 12VHPWR, flexgate, 3 bíp...'; search.setAttribute('aria-label', 'Tìm trong sổ tay');
    const chips = h('div', 'rp-groups', null, m.body);
    const list = h('div', 'hb-list', null, m.body);
    let grp = 'all', query = '';
    const open = {};
    let focusEl = null;

    function factRow(it, parent, sc) {
      const row = h('div', 'hb-entry hb-fact', null, parent);
      row.dataset.id = it.id;
      const head = h('div', 'hb-eh', null, row);
      const t = h('div', 'hb-et', null, head);
      h('b', null, it.title, t);
      const tags = h('span', 'hb-by', null, t);
      if (it.brand) h('em', null, it.brand, tags);
      if (it.model) h('em', null, it.model, tags);
      h('p', 'hb-mean', it.symptom || '', row);
      if (it.cause) h('p', 'hb-tip', 'Nguyên nhân: ' + it.cause, row);
      if (it.fix) h('p', 'hb-tip', 'Sửa chuẩn: ' + it.fix, row);
      if (it.diag) h('p', 'gm-p small', 'Chẩn đoán: ' + it.diag, row);
      if (it.id === focusId) focusEl = row;
      return row;
    }

    function entryRow(e, parent) {
      const row = h('div', 'hb-entry', null, parent);
      row.dataset.id = e.id;
      const head = h('div', 'hb-eh', null, row);
      const t = h('div', 'hb-et', null, head);
      h('b', null, e.title, t);
      if (e.by) { const by = h('span', 'hb-by', null, t); e.by.forEach((b) => h('em', null, BRAND[b] || b, by)); }
      const demo = h('button', 'hb-play', '▶ Xem', head); demo.type = 'button';
      h('p', 'hb-mean', e.mean, row);
      h('p', 'hb-tip', 'Hướng xử lý: ' + e.tip, row);
      let w = null;
      demo.addEventListener('click', () => {
        if (w) { w.el.remove(); w = null; demo.textContent = '▶ Xem'; return; }
        sfx('click');
        w = MG.signal(row, e, { mini: true, autoSound: true });
        demo.textContent = '✕ Ẩn';
      });
      if (e.id === focusId) focusEl = row;
      return row;
    }

    function render() {
      list.textContent = '';
      const q = norm(query).trim();
      const factKb = R.FACT_KB;
      if (factKb && factKb.sect && (grp === 'all' || grp === 'fault')) {
        (factKb.order || Object.keys(factKb.sect)).forEach((sid) => {
          const sc = factKb.sect[sid];
          if (!sc) return;
          let items = Object.values(factKb.items || {}).filter((x) => x.sect === sid);
          if (q) {
            const secHit = norm(sc.name).indexOf(q) >= 0;
            items = secHit ? items : items.filter((it) => norm([it.title, it.brand, it.model, it.symptom, it.cause, it.fix, it.diag].join(' ')).indexOf(q) >= 0);
          }
          if (!items.length && grp === 'fault') return;
          if (!items.length) return;
          const card = h('div', 'hb-sec', null, list);
          const head = h('button', 'cb-head', null, card); head.type = 'button';
          h('span', 'cb-n', sc.name, head);
          h('span', 'cb-s', items.length + ' mục', head);
          const body = h('div', 'hb-body', null, card);
          const wantOpen = !!q || open['f_' + sid] || (focusId && factKb.items && factKb.items[focusId] && factKb.items[focusId].sect === sid);
          body.hidden = !wantOpen;
          h('p', 'hb-note', sc.note, body);
          items.forEach((it) => factRow(it, body, sc));
          const src = h('div', 'hb-src', null, body);
          h('b', null, 'Nguồn:', src);
          (sc.src || []).forEach((u) => { const a = h('a', null, hostOf(u), src); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; });
          head.addEventListener('click', () => { sfx('click'); body.hidden = !body.hidden; open['f_' + sid] = !body.hidden; });
        });
      }
      const secIds = Object.keys(R.CODE_SECT).filter((s) => grp !== 'fault' && (grp === 'all' || R.CODE_SECT[s].grp === grp));
      if (grp === 'fault') { if (!list.children.length) h('p', 'gm-p small', 'Không có mục nào khớp. Thử tên hãng hoặc model.', list); if (focusEl) { const f = focusEl; focusEl = null; focusId = null; setTimeout(() => { f.scrollIntoView({ block: 'center' }); f.classList.add('flash'); }, 60); } return; }
      let shown = 0;
      secIds.forEach((sid) => {
        const sc = R.CODE_SECT[sid];
        let es = R.CODE_ORDER.map((id) => R.CODES[id]).filter((e) => e.sect === sid);
        if (q) {
          const secHit = norm(sc.name).indexOf(q) >= 0;
          es = secHit ? es : es.filter((e) => norm([e.title, e.mean, e.pl, e.tip, (e.by || []).join(' ')].join(' ')).indexOf(q) >= 0);
        }
        if (!es.length) return;
        shown++;
        const card = h('div', 'hb-sec', null, list);
        const head = h('button', 'cb-head', null, card); head.type = 'button';
        h('span', 'cb-n', sc.name, head);
        h('span', 'cb-s', es.length + ' mục', head);
        const body = h('div', 'hb-body', null, card);
        const wantOpen = !!q || open[sid] || (focusId && R.CODES[focusId] && R.CODES[focusId].sect === sid);
        let built = false;
        const build = () => {
          if (built) return; built = true;
          h('p', 'hb-note', sc.note, body);
          es.forEach((e) => entryRow(e, body));
          const src = h('div', 'hb-src', null, body);
          h('b', null, 'Nguồn chính thức:', src);
          sc.src.forEach((u) => { const a = h('a', null, hostOf(u), src); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; });
        };
        body.hidden = !wantOpen;
        if (wantOpen) build();
        head.addEventListener('click', () => { sfx('click'); body.hidden = !body.hidden; open[sid] = !body.hidden; if (!body.hidden) build(); });
      });
      if (!shown) h('p', 'gm-p small', 'Không có mục nào khớp. Thử từ khóa khác.', list);
      if (focusEl) { const f = focusEl; focusEl = null; focusId = null; setTimeout(() => { f.scrollIntoView({ block: 'center' }); f.classList.add('flash'); }, 60); }
    }
    function renderChips() {
      chips.textContent = '';
      [['all', 'Tất cả'], ['fault', 'Lỗi hãng/model']].concat(R.CODE_GRP).forEach((g) => {
        const c = btn(g[1], 'rp-chip' + (g[0] === grp ? ' on' : ''), () => { grp = g[0]; sfx('click'); renderChips(); render(); }, chips);
        c.type = 'button';
      });
    }
    search.addEventListener('input', () => { query = search.value; render(); });
    renderChips(); render();
    btn('Đóng', 'gbtn', () => m.close(), m.foot);
    return m;
  };
})();
