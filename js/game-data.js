/* Kuro PC World - game content (data driven). Edit / extend freely: parts, problems, upgrades, quests, stories, events. */
(function () {
  'use strict';
  const KG = (window.KuroGame = window.KuroGame || {});

  /* ================= PC parts ================= */
  const SLOTS = [
    { id: 'case', name: 'Vỏ case' },
    { id: 'board', name: 'Mainboard' },
    { id: 'cpu', name: 'CPU' },
    { id: 'cooler', name: 'Tản nhiệt' },
    { id: 'ram', name: 'RAM' },
    { id: 'gpu', name: 'Card đồ họa' },
    { id: 'ssd', name: 'SSD' },
    { id: 'psu', name: 'Nguồn' },
    { id: 'rgb', name: 'Đèn RGB' }
  ];
  const SIZE = { ITX: 1, mATX: 2, ATX: 3 };
  /* tier: 1-2 always on sale, 3 needs "Kho linh kiện tầm trung", 4 needs "Kho linh kiện cao cấp" */
  const PARTS = {
    cpu: [
      { id: 'i3-12100f', name: 'Core i3-12100F', socket: 'LGA1700', tdp: 58, perf: 32, price: 2100000, tier: 1 },
      { id: 'r5-5500', name: 'Ryzen 5 5500', socket: 'AM4', tdp: 65, perf: 40, price: 2400000, tier: 1 },
      { id: 'r5-5600', name: 'Ryzen 5 5600', socket: 'AM4', tdp: 65, perf: 48, price: 3200000, tier: 2 },
      { id: 'i5-12400f', name: 'Core i5-12400F', socket: 'LGA1700', tdp: 65, perf: 52, price: 3900000, tier: 2 },
      { id: 'r5-7600', name: 'Ryzen 5 7600', socket: 'AM5', tdp: 65, perf: 62, price: 5600000, tier: 3 },
      { id: 'i5-13600k', name: 'Core i5-13600K', socket: 'LGA1700', tdp: 125, perf: 76, price: 8400000, tier: 3 },
      { id: 'r7-7800x3d', name: 'Ryzen 7 7800X3D', socket: 'AM5', tdp: 120, perf: 90, price: 11800000, tier: 4 },
      { id: 'i7-14700k', name: 'Core i7-14700K', socket: 'LGA1700', tdp: 125, perf: 88, price: 11200000, tier: 4 }
    ],
    board: [
      { id: 'a520m', name: 'A520M', socket: 'AM4', size: 'mATX', ddr: 4, price: 1400000, tier: 1 },
      { id: 'h610m', name: 'H610M', socket: 'LGA1700', size: 'mATX', ddr: 4, price: 1900000, tier: 1 },
      { id: 'b550m', name: 'B550M', socket: 'AM4', size: 'mATX', ddr: 4, price: 2400000, tier: 2 },
      { id: 'b660m', name: 'B660M', socket: 'LGA1700', size: 'mATX', ddr: 4, price: 2900000, tier: 2 },
      { id: 'b550', name: 'B550 ATX', socket: 'AM4', size: 'ATX', ddr: 4, price: 3100000, tier: 2 },
      { id: 'b650m', name: 'B650M', socket: 'AM5', size: 'mATX', ddr: 5, price: 3700000, tier: 3 },
      { id: 'b760i', name: 'B760I (ITX)', socket: 'LGA1700', size: 'ITX', ddr: 4, price: 4600000, tier: 3 },
      { id: 'b650', name: 'B650 ATX', socket: 'AM5', size: 'ATX', ddr: 5, price: 4900000, tier: 3 },
      { id: 'z790', name: 'Z790 ATX', socket: 'LGA1700', size: 'ATX', ddr: 5, price: 6800000, tier: 4 }
    ],
    cooler: [
      { id: 'stock', name: 'Tản stock', type: 'air', rating: 65, rad: 0, price: 200000, tier: 1 },
      { id: 'hyper212', name: 'Hyper 212 (khí)', type: 'air', rating: 150, rad: 0, price: 600000, tier: 1 },
      { id: 'pa120', name: 'PA120 hai tháp', type: 'air', rating: 220, rad: 0, price: 1100000, tier: 2 },
      { id: 'aio240', name: 'AIO 240mm', type: 'aio', rating: 260, rad: 240, price: 2500000, tier: 3 },
      { id: 'aio360', name: 'AIO 360mm ARGB', type: 'aio', rating: 350, rad: 360, price: 3900000, tier: 4 }
    ],
    ram: [
      { id: 'ram8d4', name: '8GB DDR4', ddr: 4, gb: 8, perf: 12, price: 500000, tier: 1 },
      { id: 'ram16d4', name: '16GB DDR4', ddr: 4, gb: 16, perf: 22, price: 950000, tier: 1 },
      { id: 'ram32d4', name: '32GB DDR4', ddr: 4, gb: 32, perf: 36, price: 1800000, tier: 2 },
      { id: 'ram16d5', name: '16GB DDR5', ddr: 5, gb: 16, perf: 28, price: 1700000, tier: 2 },
      { id: 'ram32d5', name: '32GB DDR5', ddr: 5, gb: 32, perf: 42, price: 3100000, tier: 3 },
      { id: 'ram32d5r', name: '32GB DDR5 RGB', ddr: 5, gb: 32, perf: 44, price: 3600000, tier: 3, looks: 1 },
      { id: 'ram64d5', name: '64GB DDR5', ddr: 5, gb: 64, perf: 60, price: 6200000, tier: 4 }
    ],
    gpu: [
      { id: 'igpu', name: 'Đồ họa tích hợp', tdp: 0, len: 0, perf: 6, price: 0, tier: 1 },
      { id: 'gtx1650', name: 'GTX 1650', tdp: 75, len: 200, perf: 28, price: 3400000, tier: 1 },
      { id: 'rtx3050', name: 'RTX 3050', tdp: 130, len: 240, perf: 38, price: 5100000, tier: 2 },
      { id: 'rtx4060', name: 'RTX 4060', tdp: 115, len: 245, perf: 52, price: 8400000, tier: 2 },
      { id: 'rtx4060ti', name: 'RTX 4060 Ti', tdp: 160, len: 270, perf: 60, price: 11600000, tier: 3 },
      { id: 'rtx4070s', name: 'RTX 4070 Super', tdp: 220, len: 300, perf: 74, price: 17400000, tier: 3 },
      { id: 'rtx4080s', name: 'RTX 4080 Super', tdp: 320, len: 335, perf: 90, price: 29500000, tier: 4 },
      { id: 'rtx4090', name: 'RTX 4090', tdp: 450, len: 355, perf: 100, price: 51000000, tier: 4 }
    ],
    ssd: [
      { id: 'ssd256', name: 'SSD 256GB', perf: 12, price: 500000, tier: 1 },
      { id: 'ssd512', name: 'SSD 512GB', perf: 20, price: 800000, tier: 1 },
      { id: 'ssd1t', name: 'SSD 1TB', perf: 30, price: 1500000, tier: 2 },
      { id: 'ssd2t', name: 'SSD 2TB Gen4', perf: 44, price: 3100000, tier: 3 }
    ],
    psu: [
      { id: 'psu450', name: 'Nguồn 450W', watts: 450, price: 750000, tier: 1 },
      { id: 'psu550', name: 'Nguồn 550W', watts: 550, price: 1000000, tier: 1 },
      { id: 'psu650', name: 'Nguồn 650W', watts: 650, price: 1400000, tier: 2 },
      { id: 'psu750', name: 'Nguồn 750W Gold', watts: 750, price: 2100000, tier: 2 },
      { id: 'psu850', name: 'Nguồn 850W Gold', watts: 850, price: 2900000, tier: 3 },
      { id: 'psu1000', name: 'Nguồn 1000W Platinum', watts: 1000, price: 4400000, tier: 4 }
    ],
    case: [
      { id: 'case-office', name: 'Case văn phòng mATX', maxBoard: 'mATX', gpuMax: 250, rad: 0, look: 0, price: 500000, tier: 1 },
      { id: 'case-mid', name: 'Case mid-tower ATX', maxBoard: 'ATX', gpuMax: 320, rad: 240, look: 1, price: 950000, tier: 1 },
      { id: 'case-glass', name: 'Case kính cường lực', maxBoard: 'ATX', gpuMax: 350, rad: 360, look: 2, price: 1600000, tier: 2 },
      { id: 'case-mini', name: 'Case mini ITX', maxBoard: 'ITX', gpuMax: 300, rad: 240, look: 1, price: 1700000, tier: 2 },
      { id: 'case-sakura', name: 'Case Sakura Itasha', maxBoard: 'ATX', gpuMax: 345, rad: 360, look: 3, price: 3400000, tier: 3 }
    ],
    rgb: [
      { id: 'rgb0', name: 'Không RGB', level: 0, price: 0, tier: 1 },
      { id: 'rgb1', name: 'Dây LED strip', level: 1, price: 300000, tier: 1 },
      { id: 'rgb2', name: 'Bộ quạt ARGB', level: 2, price: 900000, tier: 2 },
      { id: 'rgb3', name: 'Full sync + hub', level: 3, price: 1900000, tier: 3 }
    ]
  };

  /* what each use of PC cares about (weights sum to 1) */
  const USES = {
    office: { name: 'văn phòng / học tập', w: { cpu: 0.38, ram: 0.24, ssd: 0.24, gpu: 0.14 }, budget: [7e6, 13e6], looks: 0 },
    gaming: { name: 'chơi game', w: { gpu: 0.5, cpu: 0.28, ram: 0.12, ssd: 0.1 }, budget: [14e6, 45e6], looks: 0 },
    streaming: { name: 'stream / dựng video', w: { cpu: 0.38, gpu: 0.3, ram: 0.2, ssd: 0.12 }, budget: [20e6, 50e6], looks: 0 },
    itasha: { name: 'PC itasha anime', w: { gpu: 0.28, cpu: 0.14, ram: 0.1, looks: 0.48 }, budget: [22e6, 60e6], looks: 1 }
  };

  /* ================= repair ================= */
  const TESTS = [
    { id: 'psu', name: 'Đo điện áp nguồn (PSU)' },
    { id: 'ram', name: 'Tháo cắm lại RAM / MemTest' },
    { id: 'temp', name: 'Xem nhiệt độ CPU/GPU' },
    { id: 'smart', name: 'Kiểm tra ổ cứng (SMART)' },
    { id: 'fan', name: 'Kiểm tra quạt tản nhiệt' },
    { id: 'scan', name: 'Quét virus / phần mềm' }
  ];
  const FIXES = [
    { id: 'replace_psu', name: 'Thay nguồn mới', theme: null },
    { id: 'reseat_ram', name: 'Thay / cắm lại thanh RAM lỗi', theme: null },
    { id: 'repaste', name: 'Tra keo tản nhiệt + vệ sinh', theme: 'paste' },
    { id: 'clean_fan', name: 'Vệ sinh bụi + tra dầu quạt', theme: 'dust' },
    { id: 'replace_ssd', name: 'Thay ổ cứng + khôi phục dữ liệu', theme: null },
    { id: 'remove_virus', name: 'Diệt virus + dọn máy', theme: null },
    { id: 'upgrade_ssd', name: 'Nâng cấp SSD + cài lại Windows', theme: null }
  ];
  const PROBLEMS = [
    {
      id: 'no_power', name: 'Máy không lên nguồn', tag: 'Không lên nguồn', fix: 'replace_psu', price: 450000, diff: 1.0,
      say: ['Máy mình bấm nút nguồn mà không có đèn gì hết!', 'Sáng nay còn chạy, tối bấm nguồn thì im luôn...'],
      clues: { psu: 'Điện áp 12V = 0V. Nguồn không cấp điện!', ram: 'RAM cắm chặt, không thấy bất thường.', temp: 'Không đọc được nhiệt độ (máy chưa khởi động).', smart: 'Ổ cứng tốt, 100%.', fan: 'Quạt sạch, chưa quay vì không có điện.', scan: 'Không thể quét - máy chưa lên.' }
    },
    {
      id: 'blue_screen', name: 'Màn hình xanh liên tục', tag: 'Màn hình xanh', fix: 'reseat_ram', price: 380000, diff: 1.0,
      say: ['Máy hay hiện màn hình xanh rồi tự khởi động lại!', 'Đang làm việc thì xanh lè, mất hết file chưa lưu...'],
      clues: { psu: 'Điện áp ổn định 12V / 5V / 3.3V.', ram: 'MemTest báo lỗi ở thanh RAM số 2!', temp: 'Nhiệt độ bình thường 45°C.', smart: 'Ổ cứng tốt, 98%.', fan: 'Quạt chạy êm.', scan: 'Không có phần mềm độc hại.' }
    },
    {
      id: 'overheat', name: 'Máy nóng, tự tắt khi chơi game', tag: 'Quá nhiệt', fix: 'repaste', price: 420000, diff: 1.1,
      say: ['Chơi game 10 phút là máy nóng ran rồi tắt ngúm!', 'Quạt quay rất mạnh mà máy vẫn nóng, sợ cháy luôn...'],
      clues: { psu: 'Điện áp bình thường.', ram: 'RAM ổn.', temp: 'CPU chạm 96°C! Keo tản nhiệt đã khô cứng.', smart: 'Ổ cứng tốt.', fan: 'Quạt quay tốt, chỉ hơi bụi.', scan: 'Sạch.' }
    },
    {
      id: 'noisy_fan', name: 'Quạt kêu như máy bay', tag: 'Quạt ồn', fix: 'clean_fan', price: 260000, diff: 0.8,
      say: ['Quạt kêu ầm ầm như máy bay cất cánh ấy!', 'Đêm nào máy cũng rít, hàng xóm sang phàn nàn...'],
      clues: { psu: 'Điện áp ổn.', ram: 'RAM ổn.', temp: 'Nhiệt độ hơi cao (78°C) do bụi.', smart: 'Ổ cứng tốt.', fan: 'Bụi dày đặc, bạc đạn quạt khô dầu!', scan: 'Sạch.' }
    },
    {
      id: 'lost_data', name: 'Mất dữ liệu / không nhận ổ', tag: 'Mất dữ liệu', fix: 'replace_ssd', price: 780000, diff: 1.3,
      say: ['Ổ cứng không nhận, trong đó có ảnh cưới của mình!', 'Máy báo "No boot device", cứu dữ liệu giúp mình với!'],
      clues: { psu: 'Điện áp ổn.', ram: 'RAM ổn.', temp: 'Nhiệt độ bình thường.', smart: 'SMART: 87% sector hỏng. Ổ sắp chết!', fan: 'Quạt tốt.', scan: 'Không có virus.' }
    },
    {
      id: 'slow_pc', name: 'Máy chạy chậm như rùa', tag: 'Máy chậm', fix: 'upgrade_ssd', price: 520000, diff: 0.9,
      say: ['Bật máy mất năm phút, mở Chrome thì đứng hình...', 'Máy mình chậm như rùa, mà mình đã dọn rác rồi!'],
      clues: { psu: 'Điện áp ổn.', ram: 'RAM ổn, còn trống nhiều.', temp: 'Nhiệt độ bình thường.', smart: 'Ổ HDD 5400rpm, đọc 38MB/s, sức khỏe 70%.', fan: 'Quạt tốt.', scan: 'Sạch virus, nhưng khởi động có 60 ứng dụng!' }
    },
    {
      id: 'virus', name: 'Máy dính virus quảng cáo', tag: 'Dính virus', fix: 'remove_virus', price: 330000, diff: 0.9,
      say: ['Máy cứ hiện quảng cáo lạ, trình duyệt tự mở trang web!', 'Hình như máy mình bị virus, nó chậm lắm...'],
      clues: { psu: 'Điện áp ổn.', ram: 'RAM ổn.', temp: 'CPU hơi cao (70°C) vì chạy ngầm.', smart: 'Ổ cứng tốt.', fan: 'Quạt tốt.', scan: 'Phát hiện 14 mối đe dọa (adware, miner)!' }
    }
  ];

  /* ================= accessories ================= */
  const ACCESSORIES = [
    { cat: 'mouse', name: 'chuột', items: [{ n: 'Chuột văn phòng', p: 250000 }, { n: 'Chuột gaming RGB', p: 650000 }, { n: 'Chuột không dây siêu nhẹ', p: 1500000 }] },
    { cat: 'keyboard', name: 'bàn phím', items: [{ n: 'Bàn phím giả cơ', p: 400000 }, { n: 'Bàn phím cơ hot-swap', p: 1200000 }, { n: 'Bàn phím cơ custom tai mèo', p: 2800000 }] },
    { cat: 'headset', name: 'tai nghe', items: [{ n: 'Tai nghe có dây', p: 350000 }, { n: 'Tai nghe gaming 7.1', p: 1100000 }, { n: 'Tai nghe Aurora không dây', p: 2600000 }] },
    { cat: 'monitor', name: 'màn hình', items: [{ n: 'Màn hình 24" 75Hz', p: 2300000 }, { n: 'Màn hình 27" 144Hz', p: 4500000 }, { n: 'Màn hình cong 34" 165Hz', p: 9800000 }] },
    { cat: 'webcam', name: 'webcam / mic', items: [{ n: 'Webcam 720p', p: 450000 }, { n: 'Webcam Full HD', p: 950000 }, { n: 'Combo webcam 4K + mic', p: 3200000 }] },
    { cat: 'pad', name: 'bàn di chuột', items: [{ n: 'Bàn di chuột nhỏ', p: 90000 }, { n: 'Bàn di chuột cỡ lớn', p: 250000 }, { n: 'Bàn di chuột Sakura RGB', p: 700000 }] }
  ];
  const ACC_MARGIN = 0.32;

  /* ================= customers ================= */
  /* weights are relative; "req" = unlock condition checked in game-core (KG.unlocked) */
  const REQUESTS = [
    { type: 'repair', w: 46, req: null },
    { type: 'clean', w: 10, req: null },
    { type: 'accessory', w: 24, req: null },
    { type: 'build', w: 18, req: { served: 3 } },
    { type: 'upgrade', w: 10, req: { upg: 'svc_upgrade' } },
    { type: 'build_itasha', w: 9, req: { upg: 'stock1' } },
    { type: 'build_stream', w: 8, req: { upg: 'yuki_mv' } }
  ];
  const TYPE_INFO = {
    repair: { tag: 'SỬA', color: '#ff4da6', name: 'Sửa chữa' },
    clean: { tag: 'VỆ SINH', color: '#3de8ff', name: 'Vệ sinh máy' },
    accessory: { tag: 'MUA PK', color: '#ffd36b', name: 'Phụ kiện' },
    build: { tag: 'RÁP PC', color: '#9d8bff', name: 'Ráp PC' },
    upgrade: { tag: 'NÂNG CẤP', color: '#7dffb0', name: 'Nâng cấp' }
  };
  const PERSONAS = [
    { label: 'học sinh', hair: ['short', 'twin', 'cap'], like: ['accessory', 'repair', 'build:gaming'], money: 0.7 },
    { label: 'sinh viên', hair: ['short', 'long', 'beanie'], like: ['repair', 'build:office', 'accessory'], money: 0.85 },
    { label: 'game thủ', hair: ['short', 'cap', 'catears'], like: ['build:gaming', 'accessory', 'upgrade'], money: 1.2 },
    { label: 'streamer', hair: ['long', 'twin', 'catears'], like: ['build:streaming', 'accessory', 'build:gaming'], money: 1.3 },
    { label: 'dân văn phòng', hair: ['short', 'long', 'bun'], like: ['repair', 'clean', 'build:office'], money: 1.0 },
    { label: 'otaku', hair: ['twin', 'catears', 'beanie'], like: ['build:itasha', 'accessory', 'repair'], money: 1.15 },
    { label: 'cô chủ quán net', hair: ['bun', 'long'], like: ['repair', 'clean', 'upgrade'], money: 1.1 },
    { label: 'bác bảo vệ', hair: ['cap', 'short'], like: ['repair', 'clean'], money: 0.8 }
  ];
  const NAMES = ['Minh', 'Lan', 'Hùng', 'Trang', 'Bảo', 'Thảo', 'Khoa', 'Mai', 'Nam', 'Vy', 'Phúc', 'Hạnh', 'Tuấn', 'Quỳnh', 'Dũng', 'Ngọc', 'Sơn', 'Linh', 'Hải', 'Chi', 'Long', 'Nhi', 'Đạt', 'My'];
  const SKIN = ['#ffd9bf', '#f6c7a0', '#e8b088', '#d39a73', '#fbe0cf'];
  const HAIR = ['#2a1d2e', '#4a2c20', '#8a5a2b', '#d8b45a', '#ff8fb8', '#6ea8ff', '#8b6bd9', '#ece7f2', '#3d3d4e'];
  const SHIRT = ['#ff7aa8', '#5fb4ff', '#ffd36b', '#7dd9a6', '#b69cff', '#ff9a5c', '#f2f2f7', '#47506e', '#e85d75', '#4fc3c8'];
  const PANTS = ['#2d3350', '#3b3f66', '#5a4a3a', '#2c5560', '#6a4a7a', '#44485c'];

  /* ================= economy / progression ================= */
  /* Real Asia/Saigon time. Minutes since midnight; arrive = mean minutes between customers; patience in real minutes. */
  const DAY = {
    open: 8 * 60, close: 21 * 60 + 30, lastSpawn: 21 * 60, leaveAfter: 5, summaryAfter: 10, summaryMax: 60,
    arrive: 6.5, patience: [14, 22],
    rush: [{ from: 8 * 60, to: 9 * 60 + 30, mul: 0.75 }, { from: 11 * 60 + 30, to: 13 * 60 + 30, mul: 1.5 }, { from: 14 * 60, to: 16 * 60, mul: 0.85 }, { from: 18 * 60, to: 20 * 60 + 30, mul: 1.7 }]
  };
  const START = { money: 2000000, rep: 30 };

  /* effect keys: bench(+n), speed(+%, all repair-ish), star(+chance), tier(max part tier), charm(+spawn %), tip(+%), unlock(string), kuroSpeed, yukiBuild, mochi */
  const UPGRADES = [
    { id: 'tools1', cat: 'Dụng cụ', name: 'Bộ tua vít & máy đo xịn', desc: 'Mọi công việc sửa/ráp nhanh hơn 15%.', cost: 3600000, fx: { speed: 0.15 }, icon: 'T' },
    { id: 'tools2', cat: 'Dụng cụ', name: 'Kính hiển vi + máy hàn', desc: 'Nhanh hơn thêm 20%, tăng 5% cơ hội 3 sao.', cost: 9000000, req: ['tools1'], fx: { speed: 0.2, star: 0.05 }, icon: 'T' },
    { id: 'tools3', cat: 'Dụng cụ', name: 'Trạm hàn khí nóng', desc: 'Nhanh hơn thêm 15%, thêm 5% cơ hội 3 sao.', cost: 21000000, req: ['tools2'], fx: { speed: 0.15, star: 0.05 }, icon: 'T' },
    { id: 'bench2', cat: 'Bàn làm việc', name: 'Bàn làm việc thứ 2', desc: 'Làm được 2 việc cùng lúc.', cost: 6600000, fx: { bench: 1 }, icon: 'B' },
    { id: 'bench3', cat: 'Bàn làm việc', name: 'Bàn làm việc thứ 3', desc: 'Làm được 3 việc cùng lúc.', cost: 16500000, req: ['bench2'], fx: { bench: 1 }, icon: 'B' },
    { id: 'stock1', cat: 'Kho linh kiện', name: 'Kho linh kiện tầm trung', desc: 'Mở bán linh kiện bậc 3 (Ryzen 7600, RTX 4060 Ti...) và case Sakura itasha. Có khách ráp PC itasha.', cost: 5400000, fx: { tier: 3 }, icon: 'K' },
    { id: 'stock2', cat: 'Kho linh kiện', name: 'Kho linh kiện cao cấp', desc: 'Mở bán linh kiện bậc 4 (RTX 4080/4090, 7800X3D...).', cost: 13500000, req: ['stock1'], fx: { tier: 4 }, icon: 'K' },
    { id: 'decor_neon', cat: 'Trang trí', name: 'Biển neon "Where the dream come true"', desc: 'Khách đến nhiều hơn 8%, tiền boa tăng.', cost: 2700000, fx: { charm: 0.08, tip: 0.04 }, icon: 'N' },
    { id: 'decor_plants', cat: 'Trang trí', name: 'Cây xanh trong chậu', desc: 'Khách kiên nhẫn hơn 6%.', cost: 1200000, fx: { patience: 0.06 }, icon: 'C' },
    { id: 'decor_posters', cat: 'Trang trí', name: 'Poster anime & MV', desc: 'Khách đến nhiều hơn 5%.', cost: 1800000, fx: { charm: 0.05 }, icon: 'P' },
    { id: 'decor_figures', cat: 'Trang trí', name: 'Tủ figure anime', desc: 'Tiền boa tăng 8%, otaku thích lắm.', cost: 4500000, fx: { tip: 0.08, charm: 0.03 }, icon: 'F' },
    { id: 'decor_cafe', cat: 'Trang trí', name: 'Góc bánh ngọt mở rộng', desc: 'Khách kiên nhẫn hơn 10% khi đang chờ.', cost: 5400000, fx: { patience: 0.1 }, icon: 'G' },
    { id: 'decor_cat', cat: 'Trang trí', name: 'Cây leo mèo + bát cá', desc: 'Mèo vui vẻ - tăng 4% khách, khách thích vuốt mèo.', cost: 2100000, fx: { charm: 0.04, patience: 0.03 }, icon: 'M' },
    { id: 'kuro_tea', cat: 'Nhân sự', name: 'Trà sữa động lực cho Kuro', desc: 'Kuro làm nhanh hơn 10%.', cost: 3000000, fx: { kuroSpeed: 0.1 }, icon: 'K' },
    { id: 'kuro_pro', cat: 'Nhân sự', name: 'Chứng chỉ kỹ thuật viên của Kuro', desc: 'Kuro thêm 10% cơ hội 3 sao khi sửa máy.', cost: 10500000, req: ['tools1'], fx: { kuroStar: 0.1 }, icon: 'K' },
    { id: 'yuki_rgb', cat: 'Nhân sự', name: 'Bộ màu RGB của Yuki', desc: 'Yuki ráp PC đẹp hơn: thêm 10% cơ hội 3 sao, tiền công itasha cao hơn.', cost: 4500000, fx: { yukiStar: 0.1 }, icon: 'Y' },
    { id: 'yuki_mv', cat: 'Kinh doanh', name: 'Studio MV mini + quảng cáo', desc: 'Khách đến nhiều hơn 12%, có khách streamer ráp PC.', cost: 9000000, fx: { charm: 0.12 }, unlock: 'build_stream', icon: 'Y' },
    { id: 'hire_mochi', cat: 'Nhân sự', name: 'Thuê Mochi - nhân viên thu ngân', desc: 'Mochi tự bán phụ kiện ở quầy.', cost: 7500000, fx: { mochi: 1 }, icon: 'M' },
    { id: 'svc_upgrade', cat: 'Kinh doanh', name: 'Dịch vụ nâng cấp tận tâm', desc: 'Mở khách hàng nâng cấp PC (RAM/SSD/card đồ họa).', cost: 3600000, fx: {}, unlock: 'upgrade', icon: 'D' },
    { id: 'ad_fb', cat: 'Kinh doanh', name: 'Chạy quảng cáo mạng xã hội', desc: 'Khách đến nhiều hơn 15%.', cost: 6000000, fx: { charm: 0.15 }, icon: 'A' }
  ];

  /* ================= quests / achievements ================= */
  /* daily quests: counted on events emitted by the game (repair, build, sale, clean, upgrade, served, star3, itasha, self) */
  const DAILY_QUESTS = [
    { id: 'q_repair2', text: 'Sửa 2 máy trong ngày', evt: 'repair', n: 2, reward: 250000 },
    { id: 'q_repair4', text: 'Sửa 4 máy trong ngày', evt: 'repair', n: 4, reward: 500000 },
    { id: 'q_sale3', text: 'Bán 3 phụ kiện', evt: 'sale', n: 3, reward: 220000 },
    { id: 'q_build1', text: 'Ráp 1 bộ PC', evt: 'build', n: 1, reward: 600000 },
    { id: 'q_star3', text: 'Đạt 3 sao 3 lần', evt: 'star3', n: 3, reward: 400000 },
    { id: 'q_served6', text: 'Phục vụ 6 khách', evt: 'served', n: 6, reward: 350000 },
    { id: 'q_self2', text: 'Tự tay Onii-sama làm 2 việc', evt: 'self', n: 2, reward: 450000 },
    { id: 'q_clean1', text: 'Vệ sinh 1 máy', evt: 'clean', n: 1, reward: 200000 }
  ];
  /* achievements read from S.stats[stat] >= n */
  const ACHIEVEMENTS = [
    { id: 'a_repair10', name: 'Sửa 10 máy', stat: 'repairs', n: 10, reward: { money: 500000, rep: 2 } },
    { id: 'a_repair50', name: 'Thợ sửa huyền thoại (50 máy)', stat: 'repairs', n: 50, reward: { money: 2500000, rep: 5 } },
    { id: 'a_build1', name: 'Ráp PC đầu tiên', stat: 'builds', n: 1, reward: { money: 400000, rep: 1 } },
    { id: 'a_itasha1', name: 'Ráp PC itasha đầu tiên', stat: 'itasha', n: 1, reward: { money: 800000, rep: 3 } },
    { id: 'a_build10', name: 'Kiến trúc sư PC (10 bộ)', stat: 'builds', n: 10, reward: { money: 3000000, rep: 4 } },
    { id: 'a_sale20', name: 'Bán 20 phụ kiện', stat: 'sales', n: 20, reward: { money: 600000, rep: 1 } },
    { id: 'a_clean5', name: 'Vệ sinh 5 máy', stat: 'cleans', n: 5, reward: { money: 400000, rep: 1 } },
    { id: 'a_served30', name: 'Khách quen (30 khách)', stat: 'served', n: 30, reward: { money: 1000000, rep: 3 } },
    { id: 'a_served100', name: 'Tiệm đông khách (100 khách)', stat: 'served', n: 100, reward: { money: 4000000, rep: 6 } },
    { id: 'a_star3_10', name: 'Hoàn hảo 10 lần', stat: 'star3', n: 10, reward: { money: 800000, rep: 2 } },
    { id: 'a_day3', name: 'Mở cửa 3 ngày', stat: 'days', n: 3, reward: { money: 500000, rep: 1 } },
    { id: 'a_day10', name: 'Mở cửa 10 ngày', stat: 'days', n: 10, reward: { money: 2500000, rep: 3 } },
    { id: 'a_five3', name: '5 sao 3 ngày liền', stat: 'fiveStreak', n: 3, reward: { money: 3000000, rep: 8 } },
    { id: 'a_earn10', name: 'Kiếm tổng 10 triệu', stat: 'earned', n: 10000000, reward: { money: 1000000, rep: 2 } },
    { id: 'a_earn100', name: 'Triệu phú tiệm PC (100 triệu)', stat: 'earned', n: 100000000, reward: { money: 10000000, rep: 10 } },
    { id: 'a_upg5', name: 'Chủ tiệm chăm chỉ (5 nâng cấp)', stat: 'upgrades', n: 5, reward: { money: 1500000, rep: 3 } },
    { id: 'a_pets10', name: 'Người yêu mèo (vuốt mèo 10 lần)', stat: 'pets', n: 10, reward: { money: 300000, rep: 1 } },
    { id: 'a_self10', name: 'Tự tay Onii-sama (10 việc)', stat: 'selfJobs', n: 10, reward: { money: 1200000, rep: 3 } },
    { id: 'a_vip1', name: 'Phục vụ khách VIP', stat: 'vips', n: 1, reward: { money: 700000, rep: 2 } }
  ];

  /* ================= reviews (cute lines) ================= */
  const REVIEWS = {
    5: ['Kuro và Yuki dễ thương quá, máy chạy ngon lành! 5 sao!', 'Tiệm xịn nhất khu này, sẽ giới thiệu bạn bè!', 'Làm nhanh, nói chuyện vui, còn có mèo nữa. Quá đỉnh!', 'Không ngờ sửa xong còn lau máy sạch bóng. Yêu tiệm này!', 'Đúng là Where the dream come true!'],
    4: ['Máy ổn rồi, nhân viên dễ thương. Chỉ hơi chờ chút thôi.', 'Làm tốt lắm, lần sau mình ghé nữa nhé.', 'Giá hợp lý, bạn tóc đen hơi cọc nhưng dễ thương.', 'Hài lòng. Cho 4 sao vì chưa được uống trà.'],
    3: ['Tạm ổn, mong lần sau nhanh hơn.', 'Máy chạy được rồi. Bình thường thôi.', 'Cũng được, nhưng chưa thật sự ưng ý.'],
    2: ['Hơi thất vọng, lẽ ra làm kỹ hơn.', 'Chờ lâu mà kết quả chưa như mong đợi...', 'Chưa ổn lắm, hy vọng tiệm cải thiện.'],
    1: ['Chờ mãi chẳng ai tới, mình đi đây!', 'Tệ quá! Máy vẫn lỗi, hết kiên nhẫn rồi.', 'Không như quảng cáo. 1 sao.']
  };
  const LEAVE_LINES = ['Chờ lâu quá, mình đi nơi khác!', 'Thôi, mình về vậy...', 'Mãi không ai tiếp, hừ!'];
  const THANKS = ['Cảm ơn nhé!', 'Tuyệt quá!', 'Tiệm xịn thật!', 'Hẹn gặp lại!', 'Dễ thương ghê~'];
  const WORK_LINES = {
    kuro: ['Hừm... lỗi này dễ thôi!', 'Đừng nhìn em chằm chằm, Onii-sama baka!', 'Tìm ra rồi... (thì thầm)', 'Kuro tự xử lý được mà!'],
    yuki: ['Để mình chỉnh lại màu RGB nhé.', 'Dây gọn gàng thì mới đẹp.', 'Ổn rồi, nhẹ nhàng thôi.', 'Ánh sáng này hợp lắm.'],
    mochi: ['Mochi ra quầy ngay ạ!', 'Cảm ơn quý khách!']
  };
  const DONE_LINES = {
    kuro: { 3: ['Xong rồi! Đ-đâu phải làm vì anh đâu nhé!', 'Hoàn hảo~ (tự hào)'], 2: ['Xong... tạm được.', 'Ổn rồi đó, hừ.'], 1: ['H-hỏng chút xíu... Em sẽ làm tốt hơn!'] },
    yuki: { 3: ['Hoàn thành. Đẹp lắm, đúng không?', 'Xong rồi, mình rất hài lòng.'], 2: ['Xong rồi, ổn thôi.', 'Tạm ổn, lần sau mình làm kỹ hơn.'], 1: ['Ưm... chưa được như ý mình.'] },
    mochi: { 3: ['Mochi bán xong rồi ạ!'], 2: ['Xong rồi ạ.'], 1: ['Hu... Mochi xin lỗi.'] }
  };

  /* ================= stories + events (light, wholesome) ================= */
  /* who: 'kuro' | 'yuki' | 'you'. shown at the start of the given day (once) */
  const STORIES = [
    {
      id: 's1', day: 1, title: 'Ngày đầu mở tiệm',
      lines: [
        { who: 'yuki', t: 'Chào mừng Onii-sama đến Kuro PC World. Hôm nay là ngày đầu tiên mình mở cửa.' },
        { who: 'kuro', t: 'H-hừ, đừng tưởng em mong chờ đâu! Em chỉ... sắp xếp dụng cụ cho gọn thôi.' },
        { who: 'yuki', t: 'Khi có khách, hãy chạm vào họ để nhận việc. Giao cho Kuro, cho mình, hoặc tự tay anh làm nhé.' }
      ]
    },
    {
      id: 's3', day: 3, title: 'Yuki và bản MV mới',
      lines: [
        { who: 'yuki', t: 'Onii-sama, mình vừa dựng xong MV đầu tiên của tiệm. Ánh sáng neon đẹp lắm.' },
        { who: 'kuro', t: 'Hừ, nhạc nền là em chọn đó. Đừng khen Yuki mà quên em nhé!' },
        { who: 'you', t: 'Cả hai đều tuyệt vời. Mình sẽ cố gắng nâng cấp tiệm thật xịn!' }
      ]
    },
    {
      id: 's5', day: 5, title: 'Khách quen kéo đến',
      lines: [
        { who: 'kuro', t: 'Onii-sama, hôm nay có nhiều khách quen hỏi thăm tiệm đó. Đừng có đắc ý nha!' },
        { who: 'yuki', t: 'Tiếng lành đồn xa. Mình nghĩ đã đến lúc cân nhắc mở rộng bàn làm việc.' }
      ]
    },
    {
      id: 's8', day: 8, title: 'Đêm mưa của Kuro',
      lines: [
        { who: 'kuro', t: 'Hôm qua mưa to quá... em ở lại sửa máy muộn. K-không phải vì lo cho tiệm đâu!' },
        { who: 'yuki', t: 'Kuro đã ngủ gật trên bàn hàn đấy. Mình đắp cho cậu ấy cái chăn mỏng.' },
        { who: 'kuro', t: 'Yuki! Đ-đừng kể chứ! (đỏ mặt)' }
      ]
    },
    {
      id: 's12', day: 12, title: 'Where the dream come true',
      lines: [
        { who: 'yuki', t: 'Anh còn nhớ khẩu hiệu của tiệm chứ? Where the dream come true.' },
        { who: 'kuro', t: 'Hmph... nhờ Onii-sama mà giấc mơ ngày nào cũng thành thật. Cảm ơn... một chút thôi đó!' }
      ]
    }
  ];
  /* random mid-day events: 1 choice dialog. effect keys: money, rep, xp{kuro,yuki,self}, buff{kind,secs}, vip */
  const EVENTS = [
    {
      id: 'cat_fish', minDay: 1, title: 'Mèo ăn vụng', who: 'kuro',
      text: 'Onii-sama! Con mèo lại lén ăn cá của khách rồi! Phải làm sao đây?',
      choices: [
        { label: 'Bắt mèo, xin lỗi khách', result: 'Kuro vừa chạy vừa cằn nhằn nhưng khách bật cười. +danh tiếng.', effect: { rep: 2, xp: { kuro: 8 } } },
        { label: 'Cho mèo thêm cá', result: 'Mèo kêu meo meo hài lòng, ai nấy đều vui. +tiền boa.', effect: { money: 150000 } }
      ]
    },
    {
      id: 'power_flicker', minDay: 1, title: 'Chập chờn điện', who: 'yuki',
      text: 'Đèn nhấp nháy rồi, Onii-sama. Có lẽ nên tắt bớt thiết bị một lúc để tránh hỏng máy khách.',
      choices: [
        { label: 'Tắt nguồn tạm thời (làm chậm một chút)', result: 'Máy khách an toàn. Mọi người làm chậm lại 5 phút nhưng khách tin tưởng hơn.', effect: { rep: 3, buff: { kind: 'slow', secs: 300 } } },
        { label: 'Cứ làm tiếp (nhanh nhưng rủi ro)', result: 'Tiệm chạy tốt, chỉ hơi hồi hộp. Mọi người làm nhanh hơn 10 phút!', effect: { buff: { kind: 'fast', secs: 600 } } }
      ]
    },
    {
      id: 'milk_tea', minDay: 1, title: 'Trà sữa của Kuro', who: 'kuro',
      text: 'E-em mua dư một ly trà sữa... Onii-sama uống đi. Đ-đừng hiểu lầm, chỉ là dư thôi!',
      choices: [
        { label: 'Cảm ơn Kuro, uống ngay!', result: 'Kuro đỏ mặt quay đi. Cả tiệm tràn đầy năng lượng: làm nhanh hơn 15 phút!', effect: { buff: { kind: 'fast', secs: 900 }, xp: { kuro: 6 } } },
        { label: 'Chia cho Kuro một nửa', result: 'Kuro hoảng hốt rồi bật cười. Tiệm vui vẻ, +danh tiếng nhẹ.', effect: { rep: 1.5, xp: { kuro: 10 } } }
      ]
    },
    {
      id: 'yuki_viral', minDay: 2, title: 'MV bất ngờ nổi tiếng', who: 'yuki',
      text: 'Onii-sama, MV tiệm mình đăng được chia sẻ nhiều lắm. Khách có thể kéo tới ngay bây giờ!',
      choices: [
        { label: 'Tuyệt! Đón khách thôi', result: 'Khách ùa vào tiệm trong 10 phút tới!', effect: { buff: { kind: 'rush', secs: 600 } } },
        { label: 'Nhờ Yuki viết lời cảm ơn fan', result: 'Fan cảm động, tiệm được yêu mến hơn. +danh tiếng.', effect: { rep: 3, xp: { yuki: 10 } } }
      ]
    },
    {
      id: 'supplier', minDay: 1, title: 'Nhà cung cấp giảm giá', who: 'yuki',
      text: 'Nhà cung cấp gọi đến: lô linh kiện này giảm giá nếu mình lấy ngay. Mua 500.000đ nhé?',
      choices: [
        { label: 'Mua (trả 500.000đ)', result: 'Lô hàng về kho - tiền công mọi việc tăng 20% trong 3 giờ tới.', effect: { money: -500000, buff: { kind: 'rich', secs: 10800 } }, needMoney: 500000 },
        { label: 'Từ chối lịch sự', result: 'Yuki gật đầu: "Cũng được, tiết kiệm cũng là cách làm ăn."', effect: { xp: { yuki: 5 } } }
      ]
    },
    {
      id: 'vip_visit', minDay: 2, title: 'Khách VIP ghé thăm', who: 'kuro',
      text: 'Onii-sama! Có một vị khách trông rất sang trọng đang đi tới tiệm mình kìa!',
      choices: [
        { label: 'Mời khách vào!', result: 'Khách VIP bước vào, trả gấp rưỡi nếu hài lòng.', effect: { vip: true } },
        { label: 'Chuẩn bị trà đón tiếp', result: 'Kuro pha trà. Khách VIP đến và kiên nhẫn hơn nhiều.', effect: { vip: true, rep: 1 } }
      ]
    }
  ];
  const TUTORIAL = [
    { who: 'yuki', t: 'Chào Onii-sama! Đây là Kuro PC World, cửa hàng sửa chữa và ráp PC của Kuro và mình. Tiệm chạy theo giờ thật ở Việt Nam: mở cửa 08:00 - 21:30 mỗi ngày, ban đêm đóng cửa cho bọn mình nghỉ.' },
    { who: 'kuro', t: 'Khách bước vào sẽ có bóng thoại yêu cầu. Chạm vào khách để xem việc và chọn người làm: em, Yuki hoặc tự tay anh!' },
    { who: 'yuki', t: 'Việc giao cho bọn mình mất vài phút thật và vẫn chạy cả khi anh đóng trang này. Nếu anh tự làm sẽ có mini-game: chẩn đoán sửa máy, ráp PC, vệ sinh bụi.' },
    { who: 'kuro', t: 'Tiền kiếm được dùng ở nút "Cửa hàng" để nâng cấp: thêm bàn, dụng cụ, linh kiện, trang trí... H-hừ, đừng tiêu hoang đó!' },
    { who: 'yuki', t: 'Trò chơi tự lưu. Anh có thể tạm nghỉ, đổi sang "Trạng thái thật" bất cứ lúc nào. Chúc anh một ngày vui vẻ!' }
  ];

  KG.data = {
    SLOTS, SIZE, PARTS, USES, TESTS, FIXES, PROBLEMS, ACCESSORIES, ACC_MARGIN, REQUESTS, TYPE_INFO, PERSONAS, NAMES, SKIN, HAIR, SHIRT, PANTS,
    DAY, START, UPGRADES, DAILY_QUESTS, ACHIEVEMENTS, REVIEWS, LEAVE_LINES, THANKS, WORK_LINES, DONE_LINES, STORIES, EVENTS, TUTORIAL
  };
})();
