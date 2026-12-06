/* Kuro PC World - orders: generation, PC build evaluation (compatibility + score), auto-builder */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const D = KG.data;
  const { rnd, pick, clamp } = KG;

  const partById = (slot, id) => D.PARTS[slot].find((p) => p.id === id);
  KG.partById = partById;

  /* ---------- build evaluation ---------- */
  function resolve(sel) {
    const o = {};
    D.SLOTS.forEach((s) => { const v = sel[s.id]; o[s.id] = typeof v === 'string' ? partById(s.id, v) : v || null; });
    return o;
  }
  function looksOf(p) { return (p.case ? p.case.look : 0) + (p.rgb ? p.rgb.level : 0) + (p.ram && p.ram.looks ? p.ram.looks : 0); }

  KG.evalBuild = function (order, sel) {
    const p = resolve(sel), use = D.USES[order.use];
    const errors = [], warns = [];
    const complete = D.SLOTS.every((s) => p[s.id]);
    if (p.cpu && p.board && p.cpu.socket !== p.board.socket) errors.push('CPU socket ' + p.cpu.socket + ' không khớp mainboard ' + p.board.socket);
    if (p.board && p.ram && p.board.ddr !== p.ram.ddr) errors.push('Mainboard dùng DDR' + p.board.ddr + ', RAM là DDR' + p.ram.ddr);
    if (p.case && p.board && D.SIZE[p.board.size] > D.SIZE[p.case.maxBoard]) errors.push('Case không chứa vừa mainboard ' + p.board.size);
    if (p.case && p.gpu && p.gpu.len > p.case.gpuMax) errors.push('Card dài ' + p.gpu.len + 'mm, case chỉ chứa ' + p.case.gpuMax + 'mm');
    if (p.case && p.cooler && p.cooler.rad > p.case.rad) errors.push('Case không gắn được tản nước ' + p.cooler.rad + 'mm');
    const watts = (p.cpu ? p.cpu.tdp : 0) + (p.gpu ? p.gpu.tdp : 0) + 110;
    if (p.psu && p.psu.watts < watts) errors.push('Nguồn ' + p.psu.watts + 'W thiếu công suất (cần từ ' + watts + 'W)');
    else if (p.psu && p.psu.watts < watts * 1.25) warns.push('Nguồn gần hết tải, nên dư ~25%');
    let thermal = 1;
    if (p.cooler && p.cpu && p.cooler.rating < p.cpu.tdp * 1.1) { warns.push('Tản nhiệt yếu cho CPU này, máy sẽ nóng'); thermal = 0.86; }
    if (p.ram && p.ram.gb < 16 && (order.use === 'gaming' || order.use === 'streaming' || order.use === 'itasha')) { warns.push('RAM dưới 16GB hơi ít cho nhu cầu này'); thermal *= 0.94; }
    const total = D.SLOTS.reduce((s, sl) => s + (p[sl.id] ? p[sl.id].price : 0), 0);
    const looks = Math.min(100, looksOf(p) / 6 * 100);
    let score = 0;
    Object.keys(use.w).forEach((k) => {
      const v = k === 'looks' ? looks : (p[k] ? p[k].perf : 0);
      score += use.w[k] * v * (k === 'cpu' || k === 'gpu' ? thermal : 1);
    });
    const target = order.target || 50;
    const ratio = score / target;
    const over = order.budget ? total / order.budget : 0;
    let stars = 1;
    if (!errors.length && complete) {
      if (over <= 1.0 && ratio >= 0.97) stars = 3;
      else if (over <= 1.0 && ratio >= 0.8) stars = 2;
      else if (over <= 1.08 && ratio >= 0.9) stars = 2;
    }
    return { parts: p, errors, warns, complete, total, watts, score, ratio, over, stars, looks, thermal, fit: Math.round(Math.min(1.15, ratio) * 100) };
  };

  /* ---------- best build search (also used by auto workers) ---------- */
  function cheapest(list) { return list.slice().sort((a, b) => a.price - b.price); }
  KG.searchBuild = function (order, topN) {
    const locked = order.locked || {};
    const cand = {};
    D.SLOTS.forEach((s) => { cand[s.id] = locked[s.id] ? [partById(s.id, locked[s.id])] : cheapest(KG.partsAvail(s.id)); });
    const results = [];
    const size = D.SIZE;
    const tryAdd = (sel) => {
      const ev = KG.evalBuild(order, sel);
      if (ev.errors.length || !ev.complete) return null;
      return ev;
    };
    cand.gpu.forEach((gpu) => cand.cpu.forEach((cpu) => {
      cand.board.filter((b) => b.socket === cpu.socket).slice(0, 4).forEach((board) => {
        cand.case.filter((c) => size[board.size] <= size[c.maxBoard] && gpu.len <= c.gpuMax).slice(0, 3).forEach((cs) => {
          const cooler = cand.cooler.find((c) => c.rad <= cs.rad && c.rating >= cpu.tdp * 1.1) || cand.cooler.find((c) => c.rad <= cs.rad);
          const ram = cand.ram.find((r) => r.ddr === board.ddr && r.gb >= 16) || cand.ram.find((r) => r.ddr === board.ddr);
          const ssd = cand.ssd.find((s) => s.perf >= 20) || cand.ssd[0];
          const need = cpu.tdp + gpu.tdp + 110;
          const psu = cand.psu.find((p) => p.watts >= need * 1.25) || cand.psu.find((p) => p.watts >= need);
          const rgb = cand.rgb[0];
          if (!cooler || !ram || !ssd || !psu || !rgb) return;
          const sel = { case: cs, board, cpu, cooler, ram, gpu, ssd, psu, rgb };
          let ev = tryAdd(sel);
          if (!ev || ev.total > order.budget) return;
          for (let it = 0; it < 14; it++) {
            let bestMove = null;
            ['ram', 'ssd', 'case', 'rgb', 'cooler', 'psu'].forEach((slot) => {
              cand[slot].forEach((alt) => {
                if (alt.id === sel[slot].id || alt.price <= sel[slot].price - 1) return;
                const s2 = Object.assign({}, sel, { [slot]: alt });
                const e2 = tryAdd(s2);
                if (!e2 || e2.total > order.budget) return;
                const gain = e2.score - ev.score + (e2.warns.length < ev.warns.length ? 1 : 0);
                const cost = Math.max(1, e2.total - ev.total);
                if (gain > 0.02 && (!bestMove || gain / cost > bestMove.r)) bestMove = { s2, e2, r: gain / cost };
              });
            });
            if (!bestMove) break;
            Object.assign(sel, bestMove.s2); ev = bestMove.e2;
          }
          results.push({ sel: Object.assign({}, sel), ev });
        });
      });
    }));
    results.sort((a, b) => b.ev.score - a.ev.score || a.ev.total - b.ev.total);
    return results.slice(0, topN || 6);
  };

  /* ---------- order generation ---------- */
  function personaFor(type, sub) {
    const key = sub ? type + ':' + sub : type;
    const pool = D.PERSONAS.filter((p) => p.like.indexOf(key) >= 0 || p.like.indexOf(type) >= 0);
    return pick(pool.length ? pool : D.PERSONAS);
  }
  const round = (v, step) => Math.round(v / step) * step;

  function genBuild(use, persona) {
    const U = D.USES[use];
    const o = { type: 'build', use, diff: 1 + (U.budget[1] > 40e6 ? 0.4 : 0.15) };
    let best = null;
    for (let tries = 0; tries < 4 && !best; tries++) {
      const hiCap = Math.min(U.budget[1], 12e6 + KG.tierMax() * 9e6 + KG.S.day * 0.8e6);
      o.budget = round(rnd(U.budget[0], Math.max(U.budget[0] + 2e6, hiCap)) * Math.min(1.1, persona.money), 500000);
      o.target = 50;
      const res = KG.searchBuild(o, 6);
      if (res.length) best = res;
    }
    if (!best) { o.budget = U.budget[0] + 4e6; o.target = 40; best = KG.searchBuild(o, 6); }
    o.cands = best || [];
    o.target = best && best.length ? Math.max(20, best[0].ev.score * 0.93) : 40;
    o.cands = o.cands.map((c) => ({ sel: c.sel, ev: KG.evalBuild(o, c.sel) }));
    o.diffLabel = o.budget > 35e6 ? 'khó' : o.budget > 20e6 ? 'vừa' : 'dễ';
    o.title = use === 'itasha' ? 'Ráp PC itasha' : 'Ráp PC ' + D.USES[use].name.split(' /')[0];
    o.say = buildSay(use, o.budget);
    o.tag = 'RÁP PC';
    o.time = Math.round((11 + Math.min(14, o.budget / 3e6)) * 60);
    return o;
  }
  function buildSay(use, budget) {
    const b = KG.fmt(budget);
    const L = {
      office: ['Mình cần PC làm việc văn phòng, ngân sách ' + b + ', đừng quá phô trương nhé.', 'Ráp cho mình bộ máy học online êm ái, tối đa ' + b + '.'],
      gaming: ['Tư vấn bộ PC chơi game mượt, ngân sách ' + b + '!', 'Mình muốn ráp PC chiến game, trần ' + b + ', mạnh nhất có thể!'],
      streaming: ['Mình stream và dựng video, cần CPU khỏe và RAM nhiều, ngân sách ' + b + '.', 'Ráp giúp mình PC stream 1080p ổn định, tối đa ' + b + '.'],
      itasha: ['Ráp PC itasha thật xinh! Case kính, đèn RGB, ngân sách ' + b + '!', 'Mình là otaku, muốn PC itasha đẹp lung linh, trần ' + b + '.']
    };
    return pick(L[use]);
  }

  KG.genOrder = function (persona) {
    const allowed = D.REQUESTS.filter(KG.requestAllowed);
    const rain = KG.S.today && KG.S.today.rain;
    const ws = allowed.map((r) => {
      let w = r.w;
      if (r.type === 'repair' && rain) w *= 1.4;
      const sub = r.type.split('_')[1];
      const base = r.type.split('_')[0];
      if (persona.like.indexOf(sub ? base + ':' + sub : base) >= 0 || persona.like.indexOf(r.type) >= 0) w *= 2.2;
      return w;
    });
    let r = Math.random() * ws.reduce((a, b) => a + b, 0), choice = allowed[0];
    for (let i = 0; i < allowed.length; i++) { r -= ws[i]; if (r <= 0) { choice = allowed[i]; break; } }
    const o = KG.genOrderOf(choice.type, persona);
    if (KG.seasons && KG.seasons.showDecor() && Math.random() < 0.2) {
      const line = KG.seasons.seasonalOrderSay(KG.seasons.current());
      if (line) o.say = line;
    }
    return o;
  };

  const recentCases = [];
  KG.pickCase = function (fam) {
    const all = D.REPAIR.CASES.filter((c) => !fam || c.fam === fam);
    const pool = all.filter((c) => recentCases.indexOf(c.id) < 0);
    const cs = pick(pool.length ? pool : all);
    recentCases.push(cs.id);
    if (recentCases.length > 8) recentCases.shift();
    return cs;
  };

  KG.genOrderOf = function (t, persona) {
    if (t === 'repair') {
      const cs = KG.pickCase();
      return { type: 'repair', caseId: cs.id, problem: cs, dev: cs.dev, title: cs.name, tag: cs.tag, price: round(cs.price * rnd(0.92, 1.18) * 1.35, 10000), diff: cs.diff, say: pick(cs.say), time: Math.round((3 + (cs.diff - 0.6) * 33.75) * rnd(0.9, 1.1) * 60), needsQuote: Math.random() < 0.4 };
    }
    if (t === 'clean') return { type: 'clean', title: 'Vệ sinh máy', tag: 'Vệ sinh', price: round(rnd(220000, 380000), 10000), diff: 0.7, say: pick(['Máy mình nhiều bụi quá, vệ sinh giúp mình nhé!', 'Lâu rồi chưa lau chùi, nhờ tiệm làm sạch + đi lại dây giúp!']), time: 360, needsQuote: Math.random() < 0.35 };
    if (t === 'accessory') {
      const A = pick(D.ACCESSORIES);
      let idx = Math.random() * 1.6 * persona.money;
      idx = idx < 0.55 ? 0 : idx < 1.15 ? 1 : 2;
      const budget = round(A.items[idx].p * rnd(1.02, 1.2), 10000);
      return { type: 'accessory', cat: A.cat, title: 'Mua ' + A.name, tag: 'Mua ' + A.name, A, idx, budget, diff: 0.5, say: 'Mình muốn mua ' + A.name + ', khoảng ' + KG.fmt(budget) + ' thôi!', time: 150 };
    }
    if (t === 'upgrade') return genUpgrade(persona);
    if (t === 'build_itasha') return genBuild('itasha', persona);
    if (t === 'build_stream') return genBuild('streaming', persona);
    const useKey = pick(['office', 'gaming', 'gaming', 'office', 'streaming'].filter((u) => u !== 'streaming' || KG.has('yuki_mv')));
    return genBuild(useKey, persona);
  };

  function genUpgrade(persona) {
    const use = pick(['gaming', 'gaming', 'office', 'streaming']);
    const base = genBuild(use === 'streaming' && !KG.has('yuki_mv') ? 'gaming' : use, persona);
    const bestBase = base.cands[0];
    const b = bestBase ? bestBase.sel : null;
    if (!b) return genBuild('gaming', persona);
    const locked = { case: b.case.id, board: b.board.id, cpu: b.cpu.id, cooler: b.cooler.id, psu: b.psu.id };
    const cur = {
      ram: KG.partsAvail('ram').filter((r) => r.ddr === b.board.ddr).sort((x, y) => x.price - y.price)[0],
      gpu: KG.partsAvail('gpu').filter((g) => g.price <= 3500000 && g.len <= b.case.gpuMax)[0] || partById('gpu', 'igpu'),
      ssd: partById('ssd', 'ssd256'), rgb: partById('rgb', 'rgb0')
    };
    const o = { type: 'upgrade', use: base.use, locked, current: cur, diff: 1.0, title: 'Nâng cấp PC', tag: 'NÂNG CẤP', time: 840 };
    const keep = {};
    ['ram', 'gpu', 'ssd', 'rgb'].forEach((k) => { keep[k] = Object.assign({}, cur[k], { price: 0, keepOf: cur[k].id, id: 'keep_' + k, name: cur[k].name + ' (giữ nguyên)' }); });
    o.keep = keep;
    o.budget = round(rnd(3.5e6, 6e6 + KG.tierMax() * 3e6), 500000);
    o.open = { ram: 1, gpu: 1, ssd: 1, rgb: 1 };
    const fixedCost = D.SLOTS.reduce((s, sl) => s + (locked[sl.id] ? partById(sl.id, locked[sl.id]).price : 0), 0);
    o.fixedCost = fixedCost;
    o.fullBudget = fixedCost + o.budget;
    const o2 = Object.assign({}, o, { budget: o.fullBudget });
    const res2 = KG.searchBuild(o2, 6);
    o.cands = res2;
    o.target = res2.length ? Math.max(15, res2[0].ev.score * 0.93) : 30;
    o.cands = o.cands.map((c) => ({ sel: c.sel, ev: KG.evalOrderBuild(o, c.sel) }));
    o.say = pick(['PC mình hơi giật khi ' + (o.use === 'office' ? 'làm việc' : 'chơi game') + ', nâng cấp RAM/SSD/card trong ' + KG.fmt(o.budget) + ' được không?', 'Nâng cấp giúp mình, tối đa ' + KG.fmt(o.budget) + ' cho phần linh kiện mới nhé!']);
    return o;
  }

  /* upgrade orders are evaluated on the whole machine with budget = fixed + new parts budget */
  KG.evalOrderBuild = function (order, sel) {
    const o = order.type === 'upgrade' ? Object.assign({}, order, { budget: order.fullBudget }) : order;
    const full = Object.assign({}, sel);
    if (order.type === 'upgrade') Object.keys(order.locked).forEach((k) => { full[k] = order.locked[k]; });
    const ev = KG.evalBuild(o, full);
    if (order.type === 'upgrade') ev.spent = ev.total - order.fixedCost;
    return ev;
  };

  /* pick a build result by worker skill (0..1): better workers take the best candidate more often */
  KG.autoBuildResult = function (order, skillLevel, starBonus) {
    const c = order.cands || [];
    if (!c.length) return { stars: 1, ev: null };
    const skill = clamp(0.25 + skillLevel * 0.06 + (starBonus || 0), 0.1, 0.97);
    const idx = Math.min(c.length - 1, Math.floor(Math.random() * (1 - skill) * 5));
    const ev = c[idx].ev;
    return { stars: Math.max(1, Math.min(3, ev.stars)), ev, sel: c[idx].sel };
  };
})();
