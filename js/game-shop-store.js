/* Cửa hàng nâng cấp tiệm — catalog, tiers, decor slots, thumbnails, gameplay fx. */
(function () {
  'use strict';
  const KG = window.KuroGame;

  const TRACKS = ['counter', 'repair', 'shelf', 'tea', 'studio', 'office', 'floor', 'lights', 'plants', 'facade'];
  const CATS = [
    'Quầy bán hàng', 'Bàn sửa chữa', 'Kệ trưng bày', 'Góc trà', 'Studio MV', 'Văn phòng',
    'Sàn & tường', 'Đèn & biển hiệu', 'Cây & đồ trang trí', 'Mặt tiền'
  ];
  const CAT_TRACK = {
    'Quầy bán hàng': 'counter', 'Bàn sửa chữa': 'repair', 'Kệ trưng bày': 'shelf', 'Góc trà': 'tea',
    'Studio MV': 'studio', 'Văn phòng': 'office', 'Sàn & tường': 'floor', 'Đèn & biển hiệu': 'lights',
    'Cây & đồ trang trí': 'plants', 'Mặt tiền': 'facade'
  };

  function tierItem(id, cat, track, tier, name, desc, cost, rep, fx) {
    return { id, cat, track, tier, name, desc, cost, rep: rep || 0, fx: fx || {}, kind: 'tier' };
  }
  function decorItem(id, cat, slot, name, desc, cost, rep, fx) {
    return { id, cat, slot, name, desc, cost, rep: rep || 0, fx: fx || {}, kind: 'decor' };
  }

  const CATALOG = [
    tierItem('counter_t2', 'Quầy bán hàng', 'counter', 2, 'Quầy thu ngân POS',
      'Quầy laminate + mặt kính trưng bày phụ kiện + máy quẹt thẻ. Giá tham chiếu lắp đặt quầy nhỏ HCMC/Biên Hòa.', 12500000, 0, { patience: 0.04, tip: 0.03 }),
    tierItem('counter_t3', 'Quầy bán hàng', 'counter', 3, 'Quầy flagship đá + POS đôi',
      'Mặt đá nhân tạo, POS 2 màn All-in-one, ngăn quà góc quầy, đèn highlight sản phẩm.', 28500000, 32, { patience: 0.06, tip: 0.06, charm: 0.04 }),

    tierItem('repair_t2', 'Bàn sửa chữa', 'repair', 2, 'ESD + Quick 936 + pegboard',
      'Thảm chống tĩnh, máy hàn Quick 936 (clone thương mại VN), giá pegboard + đèn bàn kính lúp.', 3500000, 8, { speed: 0.1, repairSpeed: 0.1 }),
    tierItem('repair_t3', 'Bàn sửa chữa', 'repair', 3, 'Hakko + khò 858D + kính hiển vi',
      'Thêm trạm Hakko FX-888D, khò Nozzle 858D, kính hiển vi stereo USB, tủ ngăn linh kiện có nhãn.', 9800000, 38, { speed: 0.18, star: 0.06, repairSpeed: 0.18 }),

    tierItem('shelf_t2', 'Kệ trưng bày', 'shelf', 2, 'Kệ thép + LED RGB',
      'Kệ trưng bày PC mẫu, strip RGB, tem giá. Khoảng 4–6m kệ trong tiệm ~30m².', 4800000, 0, { charm: 0.06 }),
    tierItem('shelf_t3', 'Kệ trưng bày', 'shelf', 3, 'Tủ kính showroom',
      'Tủ trưng bày kính cường lực, PC demo, màn quảng cáo nhỏ trên kệ.', 18500000, 28, { charm: 0.12, tip: 0.05 }),

    tierItem('tea_t2', 'Góc trà', 'tea', 2, 'Tủ bánh kính + bàn trà',
      'Tủ trưng bày bánh kính 1m, bình giữ nhiệt, ghế chờ bọc nệm.', 6500000, 0, { patience: 0.08 }),
    tierItem('tea_t3', 'Góc trà', 'tea', 3, 'Tea lounge đầy đủ',
      'Quầy pha chế nhỏ, showcase 3 tầng, đèn pendant, thiết bị pha trà cơ bản.', 16200000, 22, { patience: 0.14, tip: 0.04 }),

    tierItem('studio_t2', 'Studio MV', 'studio', 2, 'Softbox + phông quay',
      'Bộ 2 đèn softbox, phông vải pastel, giá treo. Phù hợp MV/short clip tại tiệm.', 5500000, 15, { juke: 0.12, charm: 0.06 }),
    tierItem('studio_t3', 'Studio MV', 'studio', 3, 'Studio panel + mic + backdrop',
      'Đèn LED panel, boom mic entry, backdrop motor, dolly slider nhỏ.', 22500000, 40, { juke: 0.22, charm: 0.1 }),

    tierItem('office_t2', 'Văn phòng', 'office', 2, 'Bàn điều hành + màn UW',
      'Bàn làm việc, màn ultrawide 34", ghế ergonomic, kệ tài liệu kỹ thuật.', 8800000, 0, { haggle: 0.03 }),
    tierItem('office_t3', 'Văn phòng', 'office', 3, 'Văn phòng + CCTV 4 kênh',
      'Tủ hồ sơ, máy in tem mã vạch, bộ 4 camera IP ghi hình quầy/kho.', 14200000, 30, { haggle: 0.06, speed: 0.04 }),

    tierItem('floor_t2', 'Sàn & tường', 'floor', 2, 'Sàn laminate + sơn tường',
      'Lắp sàn gỗ công nghiệp ~35m² + sơn lại tường (giá gộp công thợ Biên Hòa/ngoại HCMC).', 9200000, 0, { charm: 0.04 }),
    tierItem('floor_t3', 'Sàn & tường', 'floor', 3, 'Epoxy + wallpaper feature',
      'Sàn epoxy bóng khu bán (~25m²) + giấy dán tường 3D/wave phía sau kệ.', 24500000, 18, { charm: 0.08, patience: 0.05 }),

    tierItem('lights_t2', 'Đèn & biển hiệu', 'lights', 2, 'Neon + ray LED',
      'Biển neon chữ slogan ~1.2m + ray LED trần khu quầy kệ.', 7500000, 10, { charm: 0.07, tip: 0.03 }),
    tierItem('lights_t3', 'Đèn & biển hiệu', 'lights', 3, 'LED chữ chạy + spotlight',
      'Biển chữ chạy RGB, neon phụ, đèn spotlight sản phẩm trên kệ.', 19800000, 35, { charm: 0.11, tip: 0.06 }),

    tierItem('plants_t2', 'Cây & đồ trang trí', 'plants', 2, 'Cây văn phòng',
      '3 chậu cây (monstera/sen đá) + đôn gỗ. Mức giá mua lẻ Shopee/tiệm cây.', 950000, 0, { patience: 0.06 }),
    tierItem('plants_t3', 'Cây & đồ trang trí', 'plants', 3, 'Vườn treo mini',
      'Giá treo tường, thêm 4 chậu, đèn grow nhẹ, sỏi trang trí.', 4200000, 20, { patience: 0.1, charm: 0.04 }),

    tierItem('facade_t2', 'Mặt tiền', 'facade', 2, 'Mái hiên + decal kính',
      'Mái che cửa, dán decal logo, đèn vỉa hè. Chi phí thi công mặt tiền nhỏ.', 11200000, 12, { charm: 0.08 }),
    tierItem('facade_t3', 'Mặt tiền', 'facade', 3, 'Biển 3D + máy lạnh 1.5HP',
      'Biển chữ nổi, cửa kính chỉnh sửa, lắp máy lạnh inverter 1.5HP + ống gió cơ bản.', 36800000, 42, { charm: 0.14, tip: 0.04 }),

    decorItem('decor_poster_mv', 'Cây & đồ trang trí', 'wall_poster', 'Poster MV & anime',
      'Bộ 6 poster A3 in UV + khung mỏng. Khách +3%.', 120000, 0, { charm: 0.03 }),
    decorItem('decor_rug_tea', 'Góc trà', 'rug_tea', 'Thảm tròn sakura',
      'Thảm tròn Ø1.2m, nhập sỉ TMĐT. Kiên nhẫn +4%.', 450000, 0, { patience: 0.04 }),
    decorItem('decor_figure_shelf', 'Kệ trưng bày', 'figures_counter', 'Tủ acrylic figure',
      'Tủ acrylic 3 tầng LED mờ trên quầy. Boa +5%.', 1850000, 8, { tip: 0.05 }),
    decorItem('decor_aquarium', 'Góc trà', 'aquarium_tea', 'Bể cá mini',
      'Bể kính ~40L, lọc, đèn LED, setup cá cảnh cơ bản.', 3200000, 12, { patience: 0.05 }),
    decorItem('decor_arcade', 'Mặt tiền', 'arcade_entry', 'Tủ arcade đa trò chơi',
      'Cabinet arcade đa game (tham chiếu máy cũ phục chế / nhập).', 28500000, 18, { charm: 0.05 }),
    decorItem('decor_cat_bed', 'Cây & đồ trang trí', 'cat_bed', 'Giường + cột cào mèo',
      'Nệm oval + cột sisal. Khách +3%, kiên nhẫn +3%.', 280000, 0, { charm: 0.03, patience: 0.03 }),
    decorItem('decor_curtains', 'Sàn & tường', 'curtains_front', 'Rèm ren cửa sổ',
      'Rèm 2 cánh cửa sổ mặt tiền (vải + may). Kiên nhẫn +3%.', 1100000, 0, { patience: 0.03 }),
    decorItem('decor_wallpaper_rgb', 'Sàn & tường', 'wall_rgb', 'Giấy dán tường RGB wave',
      'Giấy dán 3D/wave ~12m² khu vực kệ (vật tư + công). Khách +4%.', 2400000, 10, { charm: 0.04 })
  ];

  const LEGACY_TIER = {
    tools1: ['repair', 2], tools2: ['repair', 3], tools3: ['repair', 3],
    decor_neon: ['lights', 2], decor_plants: ['plants', 2], decor_posters: ['plants', 2],
    decor_figures: ['shelf', 2], decor_cafe: ['tea', 2], decor_cat: ['plants', 2]
  };

  function shopState() {
    const S = KG.S;
    S.shop = S.shop || { tiers: {}, decor: {} };
    TRACKS.forEach((t) => { if (!S.shop.tiers[t]) S.shop.tiers[t] = 1; });
    if (!S.shop.decor || typeof S.shop.decor !== 'object') S.shop.decor = {};
    return S.shop;
  }

  function migrateLegacy() {
    const sh = shopState();
    Object.keys(KG.S.upg || {}).forEach((id) => {
      const m = LEGACY_TIER[id];
      if (m) sh.tiers[m[0]] = Math.max(sh.tiers[m[0]] || 1, m[1]);
    });
  }

  function tier(track) {
    migrateLegacy();
    return Math.max(1, Math.min(3, shopState().tiers[track] || 1));
  }

  function decorOn(slot) {
    const sh = shopState();
    const id = sh.decor[slot];
    if (!id) return null;
    if (sh.decor[slot + '_off']) return null;
    return id;
  }

  function ownedDecor(id) {
    return Object.values(shopState().decor).indexOf(id) >= 0;
  }

  function fxSum(key) {
    let s = 0;
    CATALOG.forEach((item) => {
      if (item.kind === 'tier' && item.track && item.tier && tier(item.track) >= item.tier && item.fx && item.fx[key]) {
        s += item.fx[key];
      }
      if (item.kind === 'decor' && item.slot && decorOn(item.slot) === item.id && item.fx && item.fx[key]) {
        s += item.fx[key];
      }
    });
    return s;
  }

  function effectLabel(fx) {
    if (!fx) return '';
    const parts = [];
    if (fx.speed) parts.push('Tốc độ +' + Math.round(fx.speed * 100) + '%');
    if (fx.repairSpeed) parts.push('Sửa chữa +' + Math.round(fx.repairSpeed * 100) + '%');
    if (fx.star) parts.push('Cơ hội 3 sao +' + Math.round(fx.star * 100) + '%');
    if (fx.charm) parts.push('Khách vào +' + Math.round(fx.charm * 100) + '%');
    if (fx.tip) parts.push('Tiền boa +' + Math.round(fx.tip * 100) + '%');
    if (fx.patience) parts.push('Kiên nhẫn khách +' + Math.round(fx.patience * 100) + '%');
    if (fx.haggle) parts.push('Margin mặc cả +' + Math.round(fx.haggle * 100) + '%');
    if (fx.juke) parts.push('Loa jukebox +' + Math.round(fx.juke * 100) + '%');
    return parts.join(' · ');
  }

  function canBuy(item) {
    const S = KG.S;
    shopState();
    if (item.kind === 'tier') {
      if (tier(item.track) >= item.tier) return { ok: false, why: 'Đã có cấp này hoặc cao hơn' };
      if (tier(item.track) !== item.tier - 1) return { ok: false, why: 'Cần mua cấp trước' };
    } else if (ownedDecor(item.id)) return { ok: false, why: 'Đã sở hữu' };
    if (S.rep < (item.rep || 0)) return { ok: false, why: 'Cần danh tiếng ' + Math.round(item.rep) + '+' };
    if (S.money < item.cost) return { ok: false, why: 'Không đủ tiền' };
    return { ok: true };
  }

  function buy(id) {
    const item = CATALOG.find((x) => x.id === id);
    if (!item) return false;
    const chk = canBuy(item);
    if (!chk.ok) return false;
    const S = KG.S;
    const sh = shopState();
    S.money -= item.cost;
    if (item.kind === 'tier') sh.tiers[item.track] = item.tier;
    else {
      sh.decor[item.slot] = item.id;
      delete sh.decor[item.slot + '_off'];
    }
    S.stats.upgrades = (S.stats.upgrades || 0) + 1;
    KG.emit('shop-bought', item);
    KG.emit('money');
    KG.save();
    return true;
  }

  function toggleDecor(slot) {
    const sh = shopState();
    if (!sh.decor[slot]) return;
    const k = slot + '_off';
    if (sh.decor[k]) delete sh.decor[k];
    else sh.decor[k] = 1;
    KG.emit('shop-decor', slot);
    KG.save();
  }

  function itemsInCat(cat) {
    return CATALOG.filter((x) => x.cat === cat);
  }

  /* Thumbnail sketches (@2x style, 72px) */
  function drawThumb(canvas, item) {
    const c = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#1a1240';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.15)';
    c.strokeRect(1, 1, w - 2, h - 2);
    const t = item.track || item.slot || 'decor';
    c.save();
    c.translate(w / 2, h / 2 + 4);
  if (t === 'repair' || item.id.indexOf('repair') === 0) {
      c.fillStyle = '#8da2c2';
      c.fillRect(-22, 8, 44, 10);
      c.fillStyle = '#3fa68a';
      c.fillRect(-18, 4, 36, 6);
      if (item.tier >= 3) {
        c.fillStyle = '#58d0ff';
        c.fillRect(8, -8, 10, 14);
        c.fillStyle = '#ff8a3a';
        c.beginPath();
        c.arc(-10, -4, 4, 0, 7);
        c.fill();
      } else if (item.tier >= 2) {
        c.fillStyle = '#ff3d3d';
        c.fillRect(-14, -6, 6, 8);
      }
    } else if (t === 'counter') {
      c.fillStyle = '#f4effa';
      c.fillRect(-24, 0, 48, 14);
      c.fillStyle = item.tier >= 3 ? '#ff4da6' : '#8b6cff';
      c.fillRect(-20, -10, 40, 8);
    } else if (t === 'lights' || item.id.indexOf('neon') >= 0) {
      c.font = 'bold 8px sans-serif';
      c.fillStyle = '#ff4da6';
      c.fillText('NEON', -14, 2);
      c.fillStyle = '#3de8ff';
      c.fillRect(-20, 8, 40, 3);
    } else {
      c.fillStyle = '#ffd36b';
      c.beginPath();
      c.arc(0, 0, 14, 0, 7);
      c.fill();
    }
    c.restore();
  }

  KG.shop = {
    CATS, TRACKS, CATALOG, CAT_TRACK, shopState, migrateLegacy, tier, decorOn, ownedDecor,
    fxSum, effectLabel, canBuy, buy, toggleDecor, itemsInCat, drawThumb, LEGACY_TIER
  };

  KG.on('reset', migrateLegacy);
})();