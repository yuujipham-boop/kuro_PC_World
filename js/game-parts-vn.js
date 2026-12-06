/* Bảng giá linh kiện tham khảo (VNĐ, thị trường VN) — cập nhật thủ công, không gọi mạng. */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const { clamp } = KG;

  const CATALOG = {
    lastUpdated: '2026-12-06',
    currency: 'VND',
    sources: [
      'Tham khảo giá lẻ các sàn VN (Dec 2026), làm tròn cho game.',
      'Xu hướng: DRAM tăng nhẹ; NAND/SSD mềm; GPU tùy hãng.'
    ],
    trendNotes: { dram: 'rising', nand: 'softening', gpu: 'mixed' },
    parts: [
      { id: 'ram_ddr4_8', cat: 'ram', label: 'RAM DDR4 8GB', min: 380000, max: 550000 },
      { id: 'ram_ddr4_16', cat: 'ram', label: 'RAM DDR4 16GB', min: 650000, max: 950000 },
      { id: 'ram_ddr5_16', cat: 'ram', label: 'RAM DDR5 16GB', min: 1100000, max: 1650000 },
      { id: 'ram_ddr5_32', cat: 'ram', label: 'RAM DDR5 32GB', min: 2100000, max: 3200000 },
      { id: 'ssd_sata_512', cat: 'ssd', label: 'SSD SATA 512GB', min: 750000, max: 1100000 },
      { id: 'ssd_nvme_1t', cat: 'ssd', label: 'NVMe Gen4 1TB', min: 1200000, max: 1850000 },
      { id: 'hdd_1t', cat: 'hdd', label: 'HDD 1TB', min: 650000, max: 950000 },
      { id: 'psu_550', cat: 'psu', label: 'PSU 550W (tier tầm trung)', min: 850000, max: 1400000 },
      { id: 'psu_750', cat: 'psu', label: 'PSU 750W 80+ Gold', min: 1500000, max: 2600000 },
      { id: 'gpu_entry', cat: 'gpu', label: 'GPU tầm trung (RX 6600 / RTX 3060 class)', min: 5500000, max: 8500000 },
      { id: 'gpu_mid', cat: 'gpu', label: 'GPU khá (RTX 4070 / RX 7800 class)', min: 14500000, max: 22000000 },
      { id: 'gpu_high', cat: 'gpu', label: 'GPU cao (RTX 4080+ / 7900 XTX)', min: 28000000, max: 42000000 },
      { id: 'lap_battery', cat: 'lap', label: 'Pin laptop OEM/tương thích', min: 750000, max: 2200000 },
      { id: 'lap_screen_15', cat: 'lap', label: 'Màn laptop 15.6" FHD', min: 1800000, max: 3500000 },
      { id: 'lap_kb', cat: 'lap', label: 'Bàn phím laptop', min: 450000, max: 1200000 },
      { id: 'lap_hinge', cat: 'lap', label: 'Bản lề + sửa vỏ', min: 350000, max: 950000 },
      { id: 'paste', cat: 'misc', label: 'Keo tản nhiệt + miếng lót', min: 80000, max: 350000 },
      { id: 'fan_set', cat: 'misc', label: 'Quạt case / tản CPU budget', min: 120000, max: 650000 },
      { id: 'wifi_mod', cat: 'misc', label: 'Card Wi-Fi BT M.2', min: 180000, max: 450000 },
      { id: 'cable_12v', cat: 'misc', label: 'Cáp nguồn GPU 12VHPWR / adapter', min: 250000, max: 900000 }
    ],
    labor: {
      clean: { min: 120000, max: 280000, label: 'Vệ sinh + đi dây' },
      repair: { minPerDiff: 180000, maxPerDiff: 420000, base: 150000 },
      diag: { min: 0, max: 200000 }
    }
  };

  const FAM_PARTS = {
    power: ['psu_550', 'psu_750'],
    heat: ['paste', 'fan_set'],
    disk: ['ssd_nvme_1t', 'hdd_1t'],
    lap_pwr: ['lap_battery'],
    lap_scr: ['lap_screen_15'],
    lap_kb: ['lap_kb'],
    lap_hinge: ['lap_hinge'],
    gpu: ['cable_12v', 'gpu_entry'],
    net: ['wifi_mod'],
    ram: ['ram_ddr4_8', 'ram_ddr4_16'],
    default: ['paste']
  };

  function part(id) { return CATALOG.parts.find((p) => p.id === id); }

  function partsRange(ids) {
    let min = 0, max = 0;
    ids.forEach((id) => {
      const p = part(id);
      if (p) { min += p.min; max += p.max; }
    });
    return { min, max, ids };
  }

  function estimateRepair(cs) {
    const fam = cs && cs.fam ? cs.fam : 'default';
    let ids = FAM_PARTS[fam] || FAM_PARTS.default;
    if (cs && cs.dev === 'lap' && fam === 'heat') ids = ['paste', 'lap_hinge'];
    if (cs && cs.diff >= 1.2) ids = ids.concat(['diag']);
    const pr = partsRange(ids);
    const L = CATALOG.labor.repair;
    const d = cs && cs.diff ? cs.diff : 1;
    const laborMin = Math.round((L.base + L.minPerDiff * d) / 1000) * 1000;
    const laborMax = Math.round((L.base + L.maxPerDiff * d) / 1000) * 1000;
    return {
      partsMin: pr.min, partsMax: pr.max, partIds: pr.ids,
      laborMin, laborMax,
      fairMin: pr.min + laborMin,
      fairMax: pr.max + laborMax,
      marketList: pr.ids.map((id) => part(id)).filter(Boolean)
    };
  }

  function estimateClean() {
    const L = CATALOG.labor.clean;
    const pr = partsRange(['paste']);
    return { partsMin: pr.min, partsMax: pr.max, laborMin: L.min, laborMax: L.max, fairMin: pr.min + L.min, fairMax: pr.max + L.max };
  }

  function judgeQuote(total, fair) {
    const t = total, f0 = fair.fairMin, f1 = fair.fairMax;
    const mid = (f0 + f1) / 2;
    if (t < f0 * 0.88) return { ok: true, mood: 'happy', stars: 3, msg: 'Rẻ quá — khách vui, bạn bớt lời!' };
    if (t <= f1 * 1.05) return { ok: true, mood: 'ok', stars: 2, msg: 'Giá hợp lý, khách đồng ý làm.' };
    if (t <= f1 * 1.18) return { ok: Math.random() < 0.55, mood: 'haggle', stars: 2, msg: 'Hơi cao — khách mặc cả...' };
    return { ok: false, mood: 'angry', stars: 1, msg: 'Giá “chém” — khách bỏ đi!' };
  }

  KG.partsVn = { CATALOG, estimateRepair, estimateClean, judgeQuote, part, partsRange };
})();