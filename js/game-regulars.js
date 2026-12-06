/* Kuro PC World - khách quen, bảo hành, mặc cả, sự kiện tuần/theo mùa (local save). */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const D = KG.data;
  const R = () => D.REPAIR;
  const { pick, clamp } = KG;

  const DEFS = [
    { id: 'tuan', name: 'Tuấn', machine: 'Dell XPS 15', brand: 'Dell', difficult: false, haggle: 0.08, say: ['Lần trước tiệm sửa ổn, giờ pin lại phồng...', 'Giá hợp lý nhé, mình quen rồi!'] },
    { id: 'linh', name: 'Linh', machine: 'MSI Modern 14 B5M', brand: 'MSI', difficult: false, haggle: 0.05, say: ['Modern 14 của mình Wi-Fi lại chập chờn.', 'Chị tin Kuro, nhưng đừng làm lâu quá!'] },
    { id: 'minh', name: 'Bác Minh', machine: 'PC RTX 4070', brand: 'NVIDIA', difficult: true, haggle: 0.15, say: ['Card nóng quá, có phải cáp nguồn lỏng không?', 'Bác biết giá linh kiện đấy, đừng chém!'] },
    { id: 'vy', name: 'Vy', machine: 'Acer Nitro 5', brand: 'Acer', difficult: true, haggle: 0.12, say: ['Học kỳ này laptop em lại lỗi, hic...', 'Sinh viên nghèo, giảm giúp em với~'] }
  ];

  const WEEKLY = [
    { key: 'school', months: [8, 9], title: 'Mùa tựu trường', blurb: 'Nhiều laptop cần sửa màn/ bàn phím / vệ sinh.', spawnMul: 1.25, tags: ['lap', 'keyboard', 'clean'] },
    { key: 'exam', months: [4, 5], title: 'Mùa thi cử', blurb: 'Khách vội, kiên nhẫn thấp; ưu tiên sửa nhanh.', spawnMul: 1.15, patienceMul: 0.82 },
    { key: 'game', months: [11, 12], title: 'Mùa game mới', blurb: 'Nhu cầu nâng GPU / ráp PC tăng.', spawnMul: 1.2, buildBias: true }
  ];

  function st() {
    const S = KG.S;
    if (!S.regulars) S.regulars = { byId: {}, weeklyKey: '', flags: {} };
    return S.regulars;
  }

  function recOf(id) {
    const s = st();
    if (!s.byId[id]) s.byId[id] = { visits: 0, lastStars: 0, lastCaseId: '', warrantyDay: 0, owed: false };
    return s.byId[id];
  }

  function casesFor(def, relapse) {
    const pool = R().CASES.filter((c) => {
      const b = (c.brand || '').toLowerCase();
      if (def.brand && b.indexOf(def.brand.toLowerCase()) >= 0) return true;
      if (def.id === 'minh' && (c.fam === 'heat' || c.tag && /gpu|4090|12v/i.test(c.tag))) return true;
      return false;
    });
    if (!pool.length) return KG.pickCase();
    if (relapse && relapse.lastCaseId) {
      const again = pool.find((c) => c.id === relapse.lastCaseId);
      if (again && Math.random() < 0.45) return again;
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function buildOrder(def, rec, opts) {
    const cs = casesFor(def, rec);
    const say = opts.warranty ? pick(['Máy vẫn lỗi, tiệm bảo hành mà!', 'Lần trước sửa chưa ổn, quay lại đây.']) : pick(def.say);
    let price = Math.round(cs.price * (opts.warranty ? 0.35 : 1) / 1000) * 1000;
    if (!opts.warranty) price = adjustQuote({ haggle: def.haggle, difficult: def.difficult }, price);
    return {
      type: 'repair', caseId: cs.id, problem: cs, dev: cs.dev, title: def.machine + ': ' + cs.name,
      tag: opts.warranty ? 'Bảo hành' : (cs.tag || 'Khách quen'), price, diff: cs.diff,
      say: '"' + say + '" · ' + def.machine, time: Math.round((4 + cs.diff * 8) * 60),
      regularId: def.id, warranty: !!opts.warranty, haggle: def.haggle, difficult: def.difficult,
      needsQuote: !opts.warranty && Math.random() < 0.5
    };
  }

  function rollSpawn() {
    const S = KG.S;
    if (S.day < 3 || Math.random() > 0.22) return null;
    const def = pick(DEFS);
    const rec = recOf(def.id);
    let warranty = false;
    if (rec.owed && rec.warrantyDay >= S.day - 5 && rec.lastStars <= 2) warranty = true;
    const persona = pick(D.PERSONAS);
    const order = buildOrder(def, rec, { warranty });
    const patMul = (order.difficult ? 0.75 : 1) * (st().flags.patienceMul || 1);
    return {
      persona, order, vip: rec.visits >= 4 && Math.random() < 0.2,
      regularId: def.id, gname: (warranty ? 'Bảo hành · ' : 'Khách quen · ') + def.name,
      name: def.name, patienceMul: patMul
    };
  }

  function wrapSpawn(opts) {
    opts = opts || {};
    if (!opts.order && !opts.persona) {
      const reg = rollSpawn();
      if (reg) opts = Object.assign(opts, reg);
    }
    return opts;
  }

  function applyWeekly(sg, sched) {
    const hit = WEEKLY.find((w) => w.months.indexOf(sg.mo) >= 0);
    const s = st();
    s.weeklyKey = hit ? hit.key : '';
    s.flags = hit ? { spawnMul: hit.spawnMul, patienceMul: hit.patienceMul || 1, buildBias: !!hit.buildBias } : {};
    if (hit && sched) sched.weekly = hit.title;
    return hit;
  }

  function onJobDone(cust, stars) {
    if (!cust || !cust.order || !cust.order.regularId) return;
    const rec = recOf(cust.order.regularId);
    rec.visits++;
    rec.lastStars = stars;
    rec.lastCaseId = cust.order.caseId || (cust.order.problem && cust.order.problem.id) || '';
    const S = KG.S;
    if (cust.order.warranty) {
      if (stars >= 2) { rec.owed = false; KG.addRep(1.5); KG.flow && UI_toast_good('Bảo hành xử lý ổn — danh tiếng +'); }
      else { KG.addRep(-4); KG.addMoney(-Math.round(cust.order.price * 0.5)); KG.ui && KG.ui.toast('Sửa bảo hành chưa đạt — hoàn tiền & trừ uy tín', 'bad'); }
    } else if (stars <= 2) {
      rec.owed = true;
      rec.warrantyDay = S.day;
    } else rec.owed = false;
    KG.save();
  }

  function UI_toast_good(msg) { if (KG.ui) KG.ui.toast(msg, 'good'); }

  function adjustQuote(order, price) {
    if (!order.haggle) return price;
    const cut = 1 - clamp(order.haggle + (order.difficult ? 0.05 : 0) - (KG.fx('haggle') || 0), 0, 0.22);
    return Math.round(price * cut / 1000) * 1000;
  }

  function haggleLine(order) {
    if (!order.haggle) return '';
    return order.difficult ? 'Khách mặc cả cứng — giá công đã giảm nhẹ trong báo giá.' : 'Khách quen được giảm giá công.';
  }

  KG.regulars = {
    DEFS, WEEKLY, st, rollSpawn, wrapSpawn, applyWeekly, onJobDone, adjustQuote, haggleLine, recOf
  };

  KG.on('job-done', (p) => { if (p && p.cust) onJobDone(p.cust, p.stars); });
})();