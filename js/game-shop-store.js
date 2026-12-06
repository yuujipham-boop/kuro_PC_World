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
      'Laminate, kính trưng bày và máy quẹt thẻ — gọn gàng như tiệm lớn.', 12500000, 0, { patience: 0.04, tip: 0.03 }),
    tierItem('counter_t3', 'Quầy bán hàng', 'counter', 3, 'Quầy flagship đá + POS đôi',
      'Mặt đá bóng, hai màn POS và đèn soi phụ kiện hot.', 28500000, 32, { patience: 0.06, tip: 0.06, charm: 0.04 }),

    tierItem('repair_t2', 'Bàn sửa chữa', 'repair', 2, 'ESD + Quick 936 + pegboard',
      'Thảm chống tĩnh, máy hàn 936, pegboard và đèn bàn kính lúp.', 3500000, 8, { speed: 0.1, repairSpeed: 0.1 }),
    tierItem('repair_t3', 'Bàn sửa chữa', 'repair', 3, 'Hakko + khò 858D + kính hiển vi',
      'Trạm Hakko, khò khí nóng, kính hiển vi và tủ linh kiện có nhãn.', 9800000, 38, { speed: 0.18, star: 0.06, repairSpeed: 0.18 }),

    tierItem('shelf_t2', 'Kệ trưng bày', 'shelf', 2, 'Kệ thép + LED RGB',
      'PC mẫu trên kệ, dải LED và tem giá rõ ràng.', 4800000, 0, { charm: 0.06 }),
    tierItem('shelf_t3', 'Kệ trưng bày', 'shelf', 3, 'Tủ kính showroom',
      'Tủ kính cường lực, bộ demo và màn hình quảng cáo nhỏ.', 18500000, 28, { charm: 0.12, tip: 0.05 }),

    tierItem('tea_t2', 'Góc trà', 'tea', 2, 'Tủ bánh kính + bàn trà',
      'Tủ bánh trong suốt, bình giữ nhiệt và ghế chờ êm.', 6500000, 0, { patience: 0.08 }),
    tierItem('tea_t3', 'Góc trà', 'tea', 3, 'Tea lounge đầy đủ',
      'Quầy pha chế, showcase ba tầng và đèn pendant ấm.', 16200000, 22, { patience: 0.14, tip: 0.04 }),

    tierItem('studio_t2', 'Studio MV', 'studio', 2, 'Softbox + phông quay',
      'Hai đèn softbox, phông pastel và giá treo gọn.', 5500000, 15, { juke: 0.12, charm: 0.06 }),
    tierItem('studio_t3', 'Studio MV', 'studio', 3, 'Studio panel + mic + backdrop',
      'Panel LED, boom mic, backdrop cuộn và thanh trượt nhỏ.', 22500000, 40, { juke: 0.22, charm: 0.1 }),

    tierItem('office_t2', 'Văn phòng', 'office', 2, 'Bàn điều hành + màn UW',
      'Bàn làm việc, màn ultrawide và ghế ergonomic.', 8800000, 0, { haggle: 0.03 }),
    tierItem('office_t3', 'Văn phòng', 'office', 3, 'Văn phòng + CCTV',
      'Tủ hồ sơ, máy in tem và camera nhìn quầy kho.', 14200000, 30, { haggle: 0.06, speed: 0.04 }),

    tierItem('floor_t2', 'Sàn & tường', 'floor', 2, 'Sàn laminate + sơn tường',
      'Sàn gỗ sáng và tường pastel mới toanh.', 9200000, 0, { charm: 0.04 }),
    tierItem('floor_t3', 'Sàn & tường', 'floor', 3, 'Epoxy + wallpaper feature',
      'Sàn epoxy bóng và giấy dán sóng ánh sáng sau kệ.', 24500000, 18, { charm: 0.08, patience: 0.05 }),

    tierItem('lights_t2', 'Đèn & biển hiệu', 'lights', 2, 'Neon + ray LED',
      'Neon slogan và ray LED soi quầy kệ.', 7500000, 10, { charm: 0.07, tip: 0.03 }),
    tierItem('lights_t3', 'Đèn & biển hiệu', 'lights', 3, 'LED chữ chạy + spotlight',
      'Biển chữ chạy RGB, neon phụ và spotlight sản phẩm.', 19800000, 35, { charm: 0.11, tip: 0.06 }),

    tierItem('plants_t2', 'Cây & đồ trang trí', 'plants', 2, 'Cây văn phòng',
      'Vài chậu xanh và đôn gỗ góc tiệm.', 950000, 0, { patience: 0.06 }),
    tierItem('plants_t3', 'Cây & đồ trang trí', 'plants', 3, 'Vườn treo mini',
      'Giá treo tường, thêm chậu và đèn grow nhẹ.', 4200000, 20, { patience: 0.1, charm: 0.04 }),

    tierItem('facade_t2', 'Mặt tiền', 'facade', 2, 'Mái hiên + decal kính',
      'Mái che, decal logo và đèn vỉa hè.', 11200000, 12, { charm: 0.08 }),
    tierItem('facade_t3', 'Mặt tiền', 'facade', 3, 'Biển 3D + máy lạnh',
      'Biển chữ nổi, cửa kính mới và máy lạnh mát cả tiệm.', 36800000, 42, { charm: 0.14, tip: 0.04 }),

    decorItem('decor_poster_mv', 'Cây & đồ trang trí', 'wall_poster', 'Poster MV & anime',
      'Bộ poster treo tường bên trái — đúng gu otaku.', 120000, 0, { charm: 0.03 }),
    decorItem('decor_rug_tea', 'Góc trà', 'rug_tea', 'Thảm tròn sakura',
      'Thảm tròn họa tiết hoa dưới bàn trà.', 450000, 0, { patience: 0.04 }),
    decorItem('decor_figure_shelf', 'Kệ trưng bày', 'figures_counter', 'Tủ acrylic figure',
      'Tủ ba tầng sáng nhẹ ngay trên quầy.', 1850000, 8, { tip: 0.05 }),
    decorItem('decor_aquarium', 'Góc trà', 'aquarium_tea', 'Bể cá mini',
      'Bể kính nhỏ, đèn LED và cá bơi êm bên trà.', 3200000, 12, { patience: 0.05 }),
    decorItem('decor_arcade', 'Mặt tiền', 'arcade_entry', 'Tủ arcade đa trò chơi',
      'Cabinet retro pastel — khách dừng chơi thử ở cửa.', 28500000, 18, { charm: 0.05 }),
    decorItem('decor_cat_bed', 'Cây & đồ trang trí', 'cat_bed', 'Giường + cột cào mèo',
      'Nệm oval và cột cào cho mèo tiệm.', 280000, 0, { charm: 0.03, patience: 0.03 }),
    decorItem('decor_curtains', 'Sàn & tường', 'curtains_front', 'Rèm ren cửa sổ',
      'Rèm ren hai cánh che nắng cửa sổ mặt tiền.', 1100000, 0, { patience: 0.03 }),
    decorItem('decor_wallpaper_rgb', 'Sàn & tường', 'wall_rgb', 'Giấy dán tường RGB wave',
      'Giấy dán sóng ánh sáng phía sau kệ trưng bày.', 2400000, 10, { charm: 0.04 })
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
    if (fx.bench) parts.push('Thêm ' + fx.bench + ' bàn làm việc');
    if (fx.tier) parts.push('Mở linh kiện bậc ' + fx.tier);
    if (fx.mochi) parts.push('Mochi bán phụ kiện tại quầy');
    if (fx.kuroSpeed) parts.push('Kuro nhanh hơn +' + Math.round(fx.kuroSpeed * 100) + '%');
    if (fx.kuroStar) parts.push('Kuro: cơ hội 3 sao +' + Math.round(fx.kuroStar * 100) + '%');
    if (fx.yukiStar) parts.push('Yuki: cơ hội 3 sao +' + Math.round(fx.yukiStar * 100) + '%');
    return parts.join(' · ');
  }

  function legacyEffectLabel(u) {
    let s = effectLabel(u.fx);
    if (u.unlock === 'upgrade') s = joinFx(s, 'Mở khách nâng cấp PC');
    if (u.unlock === 'build_stream') s = joinFx(s, 'Mở khách streamer ráp PC');
    return s;
  }
  function joinFx(a, b) {
    if (a && b) return a + ' · ' + b;
    return a || b || '';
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
    fxSum, effectLabel, legacyEffectLabel, canBuy, buy, toggleDecor, itemsInCat, drawThumb, LEGACY_TIER
  };

  document.addEventListener('DOMContentLoaded', () => { if (typeof KG.on === 'function') KG.on('reset', migrateLegacy); });
})();