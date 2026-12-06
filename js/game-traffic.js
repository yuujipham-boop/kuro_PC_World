/* Biên Hòa walk-in arrival model (hourly + calendar). Research: scripts/RESEARCH.md — not shown in UI. */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const D = KG.data;
  const { rnd } = KG;

  /** Tết mùng 1 (dương) — đồng bộ game-seasons.js */
  const TET_START = { 2024: [2, 10], 2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3] };

  /** Khoảng mở cửa: hệ số nhịp khách (cao = đông hơn). Có trưa chậm, tối đỉnh. */
  const HOURLY = [
    { from: 8 * 60, to: 10 * 60, mul: 0.88 },
    { from: 10 * 60, to: 11 * 60 + 30, mul: 1.06 },
    { from: 11 * 60 + 30, to: 13 * 60, mul: 0.68 },
    { from: 13 * 60, to: 14 * 60 + 30, mul: 1.04 },
    { from: 14 * 60 + 30, to: 17 * 60, mul: 0.9 },
    { from: 17 * 60, to: 20 * 60 + 30, mul: 1.72 },
    { from: 20 * 60 + 30, to: 21 * 60, mul: 1.14 }
  ];

  /** Trung bình ~52 phút giữa hai lượt (rep 30, không charm) → ~13–15 khách/ngày trước nhịp giờ. */
  const BASE_GAP_SEC = 52 * 60;

  const HEAVY_RAIN_CODES = [63, 65, 66, 67, 82, 95, 96, 99];

  function hourlyMul(min) {
    if (min < D.DAY.open || min >= D.DAY.lastSpawn) return 0;
    for (let i = 0; i < HOURLY.length; i++) {
      const h = HOURLY[i];
      if (min >= h.from && min < h.to) return h.mul;
    }
    return 0.85;
  }

  function tetOffsetDays(sg) {
    const tet = TET_START[sg.y];
    if (!tet) return null;
    const t = Date.UTC(sg.y, sg.mo - 1, sg.d);
    const t0 = Date.UTC(sg.y, tet[0] - 1, tet[1]);
    return Math.round((t - t0) / 86400000);
  }

  function calendarMul(sg) {
    let m = 1;
    const off = tetOffsetDays(sg);
    if (off != null) {
      if (off >= -16 && off <= -2) m *= 1.34;
      else if (off >= 0 && off < 6) m *= 0.55;
      else if (off >= 6 && off <= 20) m *= 0.76;
    }
    if (sg.mo === 8 || sg.mo === 9) m *= 1.26;
    if (sg.mo >= 5 && sg.mo <= 10) m *= 0.97;
    if (sg.dow === 0 || sg.dow === 6) m *= 1.2;
    return m;
  }

  function weeklyMul() {
    const flags = KG.regulars && KG.regulars.st().flags;
    return (flags && flags.spawnMul) || 1;
  }

  function upgradeMul() {
    const S = KG.S;
    const rep = 0.84 + (S.rep / 100) * 0.36;
    const charm = 1 + KG.charm();
    return rep * charm;
  }

  function rainMul() {
    const F = KG.flow;
    const wx = KG.S.weather;
    const simRain = F && F.rainOn;
    const liveRain = wx && wx.rain === true && wx.at && Date.now() - wx.at < 55 * 60 * 1000;
    if (!simRain && !liveRain) return 1;
    if (wx && HEAVY_RAIN_CODES.indexOf(wx.code) >= 0) return 0.74;
    return 0.87;
  }

  function rateMul(clockMin, sg) {
    const h = hourlyMul(clockMin);
    if (h <= 0) return 0;
    const sale = (window.KuroSale && KuroSale.trafficMul) ? KuroSale.trafficMul() : 1;
    const beauty = (KG.city && KG.city.trafficMul) ? KG.city.trafficMul() : 1;
    return h * calendarMul(sg) * weeklyMul() * upgradeMul() * rainMul() * sale * beauty;
  }

  function nextGapSec(clockMin, sg) {
    sg = sg || KG.saigon();
    const rate = rateMul(clockMin, sg);
    if (rate <= 0) return 3600;
    return (BASE_GAP_SEC * rnd(0.72, 1.38)) / rate;
  }

  function expectedDaily(sg) {
    sg = sg || KG.saigon();
    let n = 0;
    const step = 5;
    for (let m = D.DAY.open; m < D.DAY.lastSpawn; m += step) {
      const r = rateMul(m + step * 0.5, sg);
      if (r > 0) n += (step * 60) / (BASE_GAP_SEC / r);
    }
    return Math.round(n);
  }

  KG.traffic = { hourlyMul, calendarMul, rainMul, upgradeMul, rateMul, nextGapSec, expectedDaily };
})();