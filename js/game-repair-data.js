/* Kuro PC World - repair mini-game data: realistic symptom -> test -> cause -> fix chains.
 *
 * How to add a case: push an object to CASES (see the schema below) and, if it needs a new test or fix,
 * add one line to TESTS / FIXES. No other code has to change.
 *
 *   id        unique id
 *   fam       family id in FAMILIES (decides which tests are offered)
 *   dev       'pc' (máy bàn) | 'lap' (laptop)
 *   name/tag  title shown to the player / short tag on the customer bubble
 *   price     base repair fee (VND), diff 0.6-1.4 (also scales job time and XP)
 *   say[]     what the customer says (symptoms in lay terms)
 *   find{}    case-specific readings per test id. Text starting with "!" is an abnormal finding (highlighted).
 *             Tests not listed fall back to the healthy default text in TESTS.
 *   key[]     the ideal evidence chain (test ids, in the order a good technician would do them)
 *   cause     the real root cause (the player must pick it); other causes are drawn from sibling cases
 *   fix       the correct fix id in FIXES; alt[] extra plausible-but-wrong fix ids
 *   why       "Giải thích của Kuro" - the real reasoning, shown after the job
 *   backup    true when customer data is at risk (a destructive fix without a prior backup is penalised)
 *   clk       true for a physically failing HDD (powering it repeatedly is penalised)
 */
(function () {
  'use strict';
  const KG = (window.KuroGame = window.KuroGame || {});

  /* ---------- test groups ---------- */
  const GROUPS = [
    { id: 'ask', name: 'Hỏi & quan sát' },
    { id: 'ext', name: 'Điện & ngoại vi' },
    { id: 'hw', name: 'Phần cứng (mở máy)' },
    { id: 'sw', name: 'Phần mềm & đo đạc' },
    { id: 'disk', name: 'Ổ đĩa & dữ liệu' },
    { id: 'net', name: 'Kết nối & thiết bị' }
  ];

  /* ---------- tests ----------
     [id, name, group, tier(0 hỏi, 1 đơn giản, 2 phần mềm/đọc, 3 can thiệp sâu), minutes, cost VND, flags, healthy default]
     flags: i = chạm vào linh kiện bên trong (cần an toàn ESD trước), p = cấp điện cho ổ đĩa, s = bước an toàn (không tính thứ tự) */
  const T = [
    ['ask', 'Hỏi khách: triệu chứng, lần cuối chạy tốt, có thay đổi gì?', 'ask', 0, 2, 0, 's', 'Khách kể: máy dùng bình thường, không rơi, không vào nước, không cài thêm gì lạ gần đây.'],
    ['inspect', 'Quan sát bên ngoài: mùi khét, tụ phồng, vết ẩm, vết cháy', 'ask', 1, 2, 0, '', 'Không thấy mùi khét, tụ phồng, vết ẩm hay vết cháy. Ngoại hình bình thường.'],
    ['esd', 'An toàn ESD: tắt máy, rút nguồn/sạc, xả điện, đeo vòng chống tĩnh điện', 'hw', 2, 1, 0, 's', 'Đã tắt máy, rút dây nguồn/sạc, tháo pin (nếu tháo được), nhấn nút nguồn xả điện dư, đeo vòng ESD kẹp vào khung kim loại. Sẵn sàng mở máy.'],
    ['backup', 'Sao lưu dữ liệu của khách (copy/clone sang ổ ngoài)', 'disk', 2, 25, 0, 's', 'Đã sao chép dữ liệu quan trọng của khách sang ổ ngoài và kiểm tra mở thử file: an toàn.'],

    ['outlet', 'Kiểm tra ổ cắm / ổ điện đa năng (cắm thử thiết bị khác)', 'ext', 1, 1, 0, '', 'Ổ cắm có điện: cắm thử thiết bị khác chạy bình thường.'],
    ['psu_sw', 'Kiểm tra công tắc I/O và dây nguồn AC của PSU', 'ext', 1, 1, 0, '', 'Công tắc I/O của nguồn ở vị trí I (bật), dây AC cắm chắc cả hai đầu.'],
    ['led', 'Nhìn đèn LED standby (5VSB) trên mainboard', 'ext', 1, 1, 0, '', 'LED standby trên mainboard sáng: có điện chờ 5VSB.'],
    ['mon_cable', 'Kiểm tra cáp (HDMI/DP) và chọn đúng input màn hình', 'ext', 1, 2, 0, '', 'Cáp cắm chắc, màn hình đúng input; thử cáp và màn hình khác cho kết quả y hệt.'],
    ['charger_try', 'Thử sạc / adapter khác đã biết tốt (known-good)', 'ext', 1, 2, 0, '', 'Sạc khác cho kết quả giống sạc của khách; adapter ra 19,5V ổn định.'],
    ['drain', 'Xả điện dư: rút sạc, tháo pin (nếu được), giữ nút nguồn 30 giây', 'ext', 1, 3, 0, '', 'Rút sạc, tháo pin, giữ nút nguồn 30 giây rồi cắm lại: không có thay đổi.'],
    ['ext_mon', 'Cắm thử màn hình ngoài qua HDMI', 'ext', 1, 2, 0, '', 'Màn hình ngoài cho kết quả giống màn hình laptop.'],
    ['hinge', 'Mở/đóng/xoay nắp laptop và quan sát màn hình', 'ext', 1, 1, 0, '', 'Mở đóng nắp ở mọi góc, hình ảnh không đổi.'],
    ['dc_jack', 'Kiểm tra giắc sạc DC (lỏng, cháy, chân tâm)', 'ext', 2, 3, 0, '', 'Giắc DC chắc chắn, không lung lay, không cháy đen.'],
    ['usb_port', 'Thử thiết bị USB khác / cổng khác / máy khác', 'ext', 1, 2, 0, '', 'Thiết bị USB nhận bình thường ở mọi cổng.'],
    ['kb_ext', 'Cắm bàn phím ngoài để phân biệt phần cứng / phần mềm', 'ext', 1, 2, 0, '', 'Bàn phím ngoài hoạt động bình thường, giống bàn phím laptop.'],
    ['lan', 'Thử cáp LAN khác / cổng khác trên switch', 'ext', 1, 2, 0, '', 'Cáp LAN khác cho kết quả giống cũ.'],
    ['router', 'Khởi động lại modem và thử thiết bị khác cùng mạng', 'net', 1, 3, 0, '', 'Khởi động lại modem không thay đổi; các thiết bị khác vẫn vào mạng bình thường.'],

    ['seat', 'Kiểm tra cáp 24-pin, 8-pin CPU, PCIe, USB header đã cắm chặt chưa', 'hw', 3, 4, 0, 'i', 'Cáp 24-pin, 8-pin CPU, PCIe và USB header đều cắm chặt, bấm hết lẫy.'],
    ['psu_clip', 'Test nguồn bằng kẹp giấy (nối PS_ON với COM)', 'hw', 3, 4, 0, 'i', 'Nối PS_ON (dây xanh lá) với COM (dây đen) bằng kẹp giấy: quạt nguồn quay đều.'],
    ['psu_tester', 'Đo nguồn bằng PSU tester (các đường +12V, +5V, +3,3V, PG)', 'hw', 3, 4, 0, 'i', 'PSU tester: đèn PG xanh; +12V = 12,1V, +5V = 5,03V, +3,3V = 3,31V: bình thường.'],
    ['pwr_pins', 'Chập 2 chân PWR_SW trên mainboard bằng tua vít', 'hw', 3, 3, 0, 'i', 'Chập chân PWR_SW: kết quả giống khi bấm nút nguồn ở case.'],
    ['bench', 'Lắp tối thiểu ngoài case (main + CPU + 1 RAM + PSU) để loại trừ chập', 'hw', 3, 15, 0, 'i', 'Lắp tối thiểu ngoài case: kết quả giống khi để trong case.'],
    ['dbg_led', 'Đọc đèn debug (CPU / DRAM / VGA / BOOT) hoặc mã beep', 'hw', 2, 2, 0, '', 'Các đèn debug không báo lỗi, không có tiếng beep bất thường.'],
    ['ram_swap', 'Thử từng thanh RAM, từng khe; lau chân RAM', 'hw', 3, 8, 0, 'i', 'Thử từng thanh RAM, từng khe: không có thay đổi so với trước.'],
    ['gpu_swap', 'Cắm lại card đồ họa + cáp PCIe nguồn, thử khe khác', 'hw', 3, 6, 0, 'i', 'Cắm lại card đồ họa và cáp PCIe: không có thay đổi.'],
    ['igpu', 'Rút card rời, cắm màn hình vào cổng mainboard (iGPU)', 'hw', 3, 5, 0, 'i', 'Dùng iGPU cho kết quả giống card rời.'],
    ['cmos', 'Xóa CMOS (tháo pin CR2032 30 giây hoặc jumper)', 'hw', 3, 4, 0, 'i', 'Xóa CMOS: không có thay đổi.'],
    ['socket', 'Soi chân socket CPU bằng đèn pin và kính lúp', 'hw', 3, 10, 0, 'i', 'Chân socket thẳng hàng, không cong, không bẩn.'],
    ['bios_ver', 'Kiểm tra phiên bản BIOS với danh sách CPU hỗ trợ của hãng', 'sw', 2, 6, 0, '', 'BIOS đủ mới, hỗ trợ CPU đang lắp theo danh sách của hãng.'],
    ['lcd_flex', 'Mở máy, tháo/cắm lại cáp flex màn hình', 'hw', 3, 12, 0, 'i', 'Cáp flex màn hình nguyên vẹn, cắm lại: không có thay đổi.'],
    ['kb_flex', 'Mở máy, kiểm tra cáp flex và mạch bàn phím', 'hw', 3, 12, 0, 'i', 'Cáp flex và mạch bàn phím sạch, không ăn mòn.'],
    ['fan_id', 'Xác định quạt nào kêu: chặn nhẹ từng quạt bằng tăm nhựa khi máy tắt rồi bật thử', 'hw', 3, 6, 0, 'i', 'Quạt CPU, GPU, case và nguồn đều chạy êm, không có quạt nào gây tiếng lạ.'],
    ['fan_cable', 'Soi dây cáp / vật cản chạm cánh quạt, cánh quạt gãy', 'hw', 3, 3, 0, 'i', 'Dây gọn gàng, không chạm cánh quạt; cánh quạt nguyên vẹn.'],
    ['dust', 'Kiểm tra bụi: lá tản nhiệt, lọc bụi, cửa gió', 'hw', 3, 4, 0, 'i', 'Lá tản nhiệt và lọc bụi sạch, không đóng bụi dày.'],
    ['paste', 'Tháo tản nhiệt kiểm tra keo tản nhiệt', 'hw', 3, 20, 20000, 'i', 'Keo tản nhiệt còn mềm, bám đều, tản tiếp xúc tốt với CPU.'],
    ['pump', 'Kiểm tra bơm AIO: ống nước, tiếng bơm, RPM bơm', 'hw', 3, 5, 0, 'i', 'Bơm AIO (nếu có) chạy êm, ống nước ấm đều, RPM bơm ổn định.'],
    ['airflow', 'Đánh giá luồng gió case: chiều quạt, dây cáp, cửa gió', 'hw', 2, 4, 0, '', 'Luồng gió hợp lý: hút trước, đẩy sau/trên, dây gọn.'],
    ['drive_seat', 'Rút ra cắm lại cáp SATA / khe M.2, thử cáp khác', 'hw', 3, 6, 0, 'i', 'Cáp SATA/khe M.2 tiếp xúc tốt; thử cáp khác không thay đổi.'],

    ['stopcode', 'Đọc Stop code trên màn hình xanh / Event Viewer', 'sw', 1, 2, 0, '', 'Không có màn hình xanh nào được ghi trong Event Viewer gần đây.'],
    ['minidump', 'Phân tích minidump (WhoCrashed / BlueScreenView)', 'sw', 2, 8, 0, '', 'Không có minidump bất thường.'],
    ['memtest', 'Chạy MemTest86 (ít nhất 4 pass)', 'sw', 2, 40, 0, '', 'MemTest86: 4 pass, 0 lỗi.'],
    ['driver_rb', 'Gỡ sạch (DDU) / rollback driver vừa cập nhật', 'sw', 2, 12, 0, '', 'Rollback driver mới cập nhật: không có thay đổi.'],
    ['oc_off', 'Về BIOS mặc định: tắt XMP, ép xung, undervolt', 'sw', 2, 4, 0, '', 'Về mặc định (tắt XMP/ép xung): hành vi giống cũ.'],
    ['sfc', 'Chạy sfc /scannow rồi DISM /Online /Cleanup-Image /RestoreHealth', 'sw', 2, 25, 0, '', 'sfc /scannow: không phát hiện vi phạm toàn vẹn.'],
    ['temps', 'Xem nhiệt độ CPU/GPU khi tải (HWiNFO)', 'sw', 2, 6, 0, '', 'HWiNFO: CPU 62°C, GPU 66°C khi tải; không throttling.'],
    ['fan_rpm', 'Đọc tốc độ quạt (RPM) trong BIOS / HWiNFO', 'sw', 2, 3, 0, '', 'RPM quạt CPU 1500, GPU 1400, case 900; tăng giảm bình thường theo nhiệt độ.'],
    ['taskmgr', 'Mở Task Manager: CPU / RAM / Disk khi nhàn rỗi', 'sw', 1, 2, 0, '', 'Task Manager: CPU 10%, RAM 40%, Disk 3% khi nhàn rỗi.'],
    ['startup', 'Kiểm tra ứng dụng khởi động cùng Windows (Startup / Autoruns)', 'sw', 2, 5, 0, '', 'Khởi động có 9 ứng dụng, đều hợp lý.'],
    ['malware', 'Quét mã độc: Defender offline + Malwarebytes + AdwCleaner', 'sw', 2, 15, 0, '', 'Quét Defender + Malwarebytes: không phát hiện mối đe dọa.'],
    ['smart', 'Đọc SMART bằng CrystalDiskInfo', 'disk', 2, 3, 0, 'p', 'CrystalDiskInfo: Tình trạng Tốt (98%), không có sector hỏng, nhiệt độ 34°C.'],
    ['bat_report', 'Chạy powercfg /batteryreport (độ chai pin)', 'sw', 2, 3, 0, '', 'Dung lượng đầy còn 92% so với thiết kế: pin tốt.'],
    ['safe_mode', 'Khởi động Safe Mode để so sánh hành vi', 'sw', 2, 6, 0, '', 'Safe Mode: triệu chứng giống bình thường.'],
    ['audio_set', 'Kiểm tra Sound Settings: thiết bị phát mặc định, mute', 'sw', 1, 2, 0, '', 'Đúng thiết bị phát, không bị tắt tiếng.'],
    ['audio_drv', 'Kiểm tra driver âm thanh và dịch vụ Windows Audio', 'sw', 2, 5, 0, '', 'Driver Realtek bình thường; dịch vụ Windows Audio đang chạy.'],
    ['ping', 'ipconfig + ping 8.8.8.8 và ping google.com', 'net', 2, 3, 0, '', 'Có IP hợp lệ; ping 8.8.8.8 và ping google.com đều thành công.'],
    ['wifi_dev', 'Device Manager: adapter Wi-Fi, driver, Airplane mode', 'net', 2, 4, 0, '', 'Adapter Wi-Fi hoạt động bình thường, Airplane mode tắt.'],

    ['bios_drive', 'Vào BIOS: ổ SATA/NVMe có được nhận không?', 'disk', 2, 3, 0, 'p', 'BIOS nhận ổ đầy đủ (đúng tên, đúng dung lượng).'],
    ['boot_order', 'Kiểm tra Boot order và chế độ UEFI trong BIOS', 'disk', 2, 3, 0, '', 'Windows Boot Manager đứng đầu danh sách, UEFI bật.'],
    ['startup_repair', 'Chạy Startup Repair từ WinRE / USB cài Windows', 'disk', 2, 15, 0, '', 'Startup Repair chạy xong: không phát hiện vấn đề.'],
    ['bootrec', 'Dùng Command Prompt: bootrec /scanos, /fixmbr, /fixboot, /rebuildbcd; chkdsk', 'disk', 3, 12, 0, '', 'bootrec /scanos tìm thấy Windows; chkdsk không báo lỗi.'],
    ['drive_noise', 'Nghe tiếng ổ cứng khi cấp điện (một lần, ngắt ngay nếu có tiếng click)', 'disk', 1, 2, 0, 'p', 'Ổ quay êm, không có tiếng click hay cọ.'],
    ['other_pc', 'Gắn ổ vào dock USB / máy khác để thử nhận ổ', 'disk', 2, 5, 0, 'p', 'Gắn vào dock USB của máy khác: ổ nhận bình thường.'],
    ['clone_img', 'Clone toàn bộ ổ ra file ảnh (ddrescue / Macrium)', 'disk', 2, 40, 80000, 'p', 'Clone toàn bộ ổ ra file ảnh: hoàn tất, 0 sector đọc lỗi.'],
    ['recov_scan', 'Quét phục hồi dữ liệu bằng phần mềm (Recuva / PhotoRec / TestDisk)', 'disk', 3, 30, 0, 'p', 'Quét phục hồi: tìm thấy các file bình thường.'],
    ['bk_check', 'Kiểm tra bản sao lưu offline của khách (quy tắc 3-2-1)', 'disk', 2, 3, 0, '', 'Khách có bản sao lưu offline gần đây, còn nguyên.'],
    ['isolate', 'Cô lập máy: rút cáp mạng, tắt Wi-Fi ngay', 'net', 1, 1, 0, 's', 'Đã rút cáp mạng và tắt Wi-Fi: máy được cô lập, mã độc không lan thêm.'],
    ['id_ransom', 'Nhận dạng ransomware (ID Ransomware, ghi chú đòi tiền, đuôi file)', 'sw', 2, 6, 0, '', 'Đuôi file và ghi chú không khớp họ ransomware nào.']
  ];

  /* Why a prerequisite matters: shown as a warning in the log when the player skips it. */
  const PRE = {
    recov_scan: { need: ['clone_img'], warn: 'Chạy phần mềm phục hồi trực tiếp trên ổ gốc có thể ghi đè dữ liệu. Phải clone ổ ra bản sao trước!' }
  };

  const TESTS = {};
  T.forEach((a) => {
    TESTS[a[0]] = { id: a[0], name: a[1], g: a[2], t: a[3], m: a[4], c: a[5], i: a[6].indexOf('i') >= 0, p: a[6].indexOf('p') >= 0, s: a[6].indexOf('s') >= 0, ok: a[7] };
    if (PRE[a[0]]) TESTS[a[0]].pre = PRE[a[0]];
  });

  /* ---------- fixes ----------
     kind: 'part' = thay linh kiện (thay nhầm sẽ mất tiền + uy tín), 'svc' = dịch vụ/thao tác
     waste = tiền thiệt hại khi thay thừa; theme = mini-game thao tác sau khi chọn đúng; backup = thao tác phá dữ liệu, cần sao lưu trước */
  const FIXES = {};
  [
    ['replace_psu', 'Thay nguồn (PSU) mới đúng công suất', 'part', 250000],
    ['reseat_cables', 'Cắm chặt lại cáp 24-pin / 8-pin / PCIe', 'svc'],
    ['replace_power_btn', 'Thay nút nguồn / nối lại cáp front-panel', 'part', 30000],
    ['fix_short', 'Tháo main, bỏ ốc đồng (standoff) thừa, lắp lại đúng lỗ', 'svc'],
    ['replace_charger', 'Thay sạc / adapter chính hãng', 'part', 200000],
    ['drain_power', 'Xả điện dư, reset nguồn cứng (hard reset)', 'svc'],
    ['replace_dcjack', 'Hàn lại / thay giắc sạc DC', 'part', 100000],
    ['replace_ram', 'Thay thanh RAM lỗi', 'part', 250000],
    ['reseat_ram', 'Lau chân RAM bằng cồn isopropyl, cắm lại đúng khe', 'svc'],
    ['reseat_gpu', 'Cắm chặt card đồ họa + nối đủ cáp PCIe', 'svc'],
    ['replace_gpu', 'Thay card đồ họa mới', 'part', 600000],
    ['flash_bios', 'Cập nhật BIOS (BIOS Flashback hoặc mượn CPU cũ để flash)', 'svc'],
    ['clear_cmos', 'Xóa CMOS và cài lại BIOS', 'svc'],
    ['replace_board', 'Thay mainboard', 'part', 700000],
    ['straighten_pins', 'Nắn lại chân socket dưới kính lúp (hoặc bảo hành)', 'svc'],
    ['replace_cpu', 'Thay CPU mới', 'part', 800000],
    ['fix_cable_monitor', 'Cắm chặt cáp và chọn đúng input / đổi cáp', 'svc'],
    ['replace_lcd_cable', 'Thay cáp flex màn hình', 'part', 150000],
    ['replace_panel', 'Thay màn hình laptop', 'part', 500000],
    ['rollback_driver', 'Gỡ sạch bằng DDU, cài lại driver ổn định', 'svc'],
    ['reset_oc', 'Tắt XMP / ép xung / undervolt, về cấu hình ổn định', 'svc'],
    ['repair_sys', 'Sửa file hệ thống: sfc /scannow + DISM /RestoreHealth', 'svc'],
    ['replace_ssd', 'Thay SSD mới + khôi phục dữ liệu từ bản sao lưu', 'part', 400000, null, true],
    ['clean_fan', 'Vệ sinh bụi + tra dầu quạt', 'svc', 0, 'dust'],
    ['repaste', 'Vệ sinh sâu + tra lại keo tản nhiệt', 'svc', 0, 'paste'],
    ['replace_fan', 'Thay quạt tản nhiệt mới', 'part', 120000],
    ['replace_aio', 'Thay tản nhiệt nước AIO mới', 'part', 700000],
    ['fan_curve', 'Chỉnh đường cong quạt + sắp xếp luồng gió case', 'svc'],
    ['tie_cable', 'Buộc gọn dây cáp, tránh xa cánh quạt', 'svc'],
    ['replace_gpu_fan', 'Thay quạt / tản nhiệt của card đồ họa', 'part', 200000],
    ['clean_install', 'Cài lại Windows sạch', 'svc', 0, null, true],
    ['upgrade_ssd', 'Nâng cấp SSD, clone / cài lại Windows', 'part', 350000, null, true],
    ['add_ram', 'Nâng cấp thêm RAM (chạy dual channel)', 'part', 250000],
    ['disable_startup', 'Tắt ứng dụng khởi động, gỡ phần mềm rác', 'svc'],
    ['remove_virus', 'Diệt mã độc, gỡ phần mềm rác và dọn máy', 'svc'],
    ['fix_boot_order', 'Đặt lại Boot order, bật UEFI', 'svc'],
    ['rebuild_bcd', 'Sửa bộ nạp khởi động: bootrec /rebuildbcd', 'svc'],
    ['replace_sata', 'Cắm chặt / thay cáp SATA, lắp lại ổ', 'svc'],
    ['recover_clone', 'Clone ổ, quét phục hồi file trên bản clone', 'svc'],
    ['repartition', 'Khôi phục bảng phân vùng bằng TestDisk trên bản clone', 'svc'],
    ['send_lab', 'Ngừng cấp điện, gửi phòng lab cứu dữ liệu (clean room)', 'svc'],
    ['reset_net', 'Cài lại driver Wi-Fi + reset mạng (netsh)', 'svc'],
    ['restart_router', 'Làm mát/khởi động lại modem, đổi kênh Wi-Fi và DNS', 'svc'],
    ['replace_lan', 'Bấm lại đầu RJ45 / thay cáp LAN', 'part', 30000],
    ['fix_audio', 'Chọn lại thiết bị phát mặc định, cài lại driver âm thanh', 'svc'],
    ['fix_usb', 'Cắm lại cáp USB front-panel, cài lại USB controller', 'svc'],
    ['replace_battery', 'Thay pin laptop chính hãng', 'part', 300000],
    ['replace_keyboard', 'Vệ sinh mạch + thay bàn phím laptop', 'part', 200000],
    ['isolate_ransom', 'Cô lập, dọn sạch máy, khôi phục từ bản sao lưu (không trả tiền)', 'svc']
  ].forEach((a) => { FIXES[a[0]] = { id: a[0], name: a[1], kind: a[2], waste: a[3] || 0, theme: a[4] || null, backup: !!a[5] }; });

  /* ---------- families: which tests the player can choose from ---------- */
  const BASE = ['ask', 'inspect', 'esd'];
  const FAMILIES = {
    power: { name: 'Không lên nguồn', pool: BASE.concat(['outlet', 'psu_sw', 'led', 'seat', 'psu_clip', 'psu_tester', 'pwr_pins', 'bench', 'charger_try', 'drain', 'dc_jack', 'ram_swap']) },
    nodisp: { name: 'Bật máy nhưng không lên hình', pool: BASE.concat(['mon_cable', 'led', 'dbg_led', 'igpu', 'gpu_swap', 'ram_swap', 'cmos', 'bios_ver', 'socket', 'seat', 'ext_mon', 'hinge', 'drain', 'lcd_flex', 'charger_try']) },
    bsod: { name: 'Màn hình xanh (BSOD)', pool: BASE.concat(['backup', 'stopcode', 'minidump', 'memtest', 'ram_swap', 'driver_rb', 'oc_off', 'sfc', 'temps', 'smart', 'safe_mode', 'malware']) },
    heat: { name: 'Quá nhiệt / tự tắt', pool: BASE.concat(['temps', 'fan_rpm', 'dust', 'airflow', 'paste', 'pump', 'fan_cable', 'malware', 'taskmgr']) },
    noise: { name: 'Quạt kêu to', pool: BASE.concat(['fan_id', 'fan_cable', 'dust', 'fan_rpm', 'temps', 'drive_noise', 'smart']) },
    slow: { name: 'Máy chậm', pool: BASE.concat(['backup', 'taskmgr', 'smart', 'startup', 'malware', 'temps', 'safe_mode']) },
    noboot: { name: 'Không vào được Windows', pool: BASE.concat(['backup', 'bios_drive', 'boot_order', 'smart', 'startup_repair', 'bootrec', 'other_pc', 'drive_noise', 'drive_seat', 'memtest']) },
    data: { name: 'Mất dữ liệu', pool: ['ask', 'inspect', 'drive_noise', 'smart', 'bios_drive', 'other_pc', 'clone_img', 'recov_scan', 'malware'] },
    net: { name: 'Mạng / Wi-Fi', pool: ['ask', 'inspect', 'router', 'ping', 'wifi_dev', 'lan', 'malware', 'safe_mode'] },
    sound: { name: 'Không có âm thanh', pool: ['ask', 'inspect', 'audio_set', 'audio_drv', 'usb_port', 'safe_mode'] },
    usb: { name: 'USB không nhận', pool: BASE.concat(['usb_port', 'seat', 'safe_mode', 'inspect']) },
    battery: { name: 'Pin laptop', pool: BASE.concat(['outlet', 'charger_try', 'dc_jack', 'bat_report', 'drain', 'temps']) },
    keyboard: { name: 'Bàn phím laptop', pool: BASE.concat(['kb_ext', 'kb_flex', 'safe_mode', 'drain']) },
    flicker: { name: 'Màn hình nhấp nháy', pool: BASE.concat(['mon_cable', 'ext_mon', 'hinge', 'lcd_flex', 'safe_mode', 'driver_rb', 'temps']) },
    virus: { name: 'Virus / mã độc', pool: ['ask', 'inspect', 'isolate', 'taskmgr', 'malware', 'id_ransom', 'bk_check', 'safe_mode', 'startup'] }
  };

  /* ---------- cases ---------- */
  const CASES = [
    /* ===== KHÔNG LÊN NGUỒN ===== */
    {
      id: 'pc_psu_dead', fam: 'power', dev: 'pc', name: 'Máy bàn không lên nguồn, không đèn, không quạt', tag: 'Không lên nguồn', price: 450000, diff: 1.0,
      say: ['Máy mình bấm nguồn mà không có đèn, quạt gì hết!', 'Sáng nay còn chạy, tối bấm nguồn thì im luôn...'],
      find: {
        ask: '!Khách kể: tối qua nghe tiếng "tách" rồi máy tắt phụt, có mùi khét nhẹ; từ đó bấm nguồn không phản ứng.',
        inspect: '!Có mùi khét nhẹ thoát ra từ khe gió của nguồn (PSU).',
        led: '!LED standby trên mainboard KHÔNG sáng: không có điện chờ 5VSB.',
        psu_sw: 'Công tắc ở vị trí I, dây AC cắm chắc. Nhưng quạt trong nguồn không quay.',
        psu_clip: '!Nối PS_ON với COM bằng kẹp giấy: quạt nguồn không quay, hoàn toàn im lặng.',
        psu_tester: '!PSU tester: đèn PG không sáng; +12V = 0V, +5V = 0V, +3,3V = 0V.',
        pwr_pins: '!Chập chân PWR_SW vẫn không phản ứng: mainboard không có điện.'
      },
      key: ['ask', 'outlet', 'psu_sw', 'esd', 'psu_tester'],
      cause: 'Nguồn (PSU) hỏng, không cấp điện', fix: 'replace_psu', alt: ['reseat_cables', 'replace_power_btn'],
      why: 'Kiểm tra theo thứ tự từ đơn giản đến phức tạp: hỏi khách, ổ cắm, công tắc và dây AC của PSU, rồi LED standby trên main. LED 5VSB tắt dù ổ điện tốt là dấu hiệu PSU chết. Muốn chắc phải đo: dùng PSU tester hoặc kẹp giấy (nối PS_ON với COM) - nhưng nhớ rút điện và xả tĩnh điện (ESD) trước khi mở máy. Đo ra 0V ở mọi đường thì thay PSU, không thay main hay nút nguồn khi chưa đo nguồn.'
    },
    {
      id: 'pc_loose_24pin', fam: 'power', dev: 'pc', name: 'Máy bàn không lên sau khi vệ sinh', tag: 'Không lên nguồn', price: 220000, diff: 0.7,
      say: ['Mình mới lau bụi bên trong xong, bấm nguồn không thấy gì!', 'Hôm qua nhờ anh bạn vệ sinh máy, giờ máy không bật nữa...'],
      find: {
        ask: '!Khách kể: máy vừa được tháo ra vệ sinh bụi hôm qua; trước đó chạy hoàn toàn bình thường.',
        seat: '!Cáp 24-pin chưa cắm hết lẫy, nhấc nhẹ là bật ra. Cáp 8-pin CPU cũng hơi lỏng.',
        pwr_pins: 'Chập chân PWR_SW: không phản ứng (mainboard thiếu nguồn).'
      },
      key: ['ask', 'outlet', 'esd', 'seat'],
      cause: 'Cáp nguồn 24-pin / 8-pin cắm lỏng sau khi vệ sinh', fix: 'reseat_cables', alt: ['replace_psu', 'replace_board'],
      why: 'Triệu chứng xuất hiện ngay sau khi có người động vào bên trong thường là do lắp lại sai. Hỏi khách trước giúp bạn bắt được manh mối này. Kiểm tra ổ cắm rồi xả tĩnh điện, mở máy xem cáp 24-pin, 8-pin CPU và PCIe có bấm hết lẫy chưa. Cắm chặt lại là xong, không cần thay PSU: PSU vẫn có điện áp bình thường.'
    },
    {
      id: 'pc_power_btn', fam: 'power', dev: 'pc', name: 'Bấm nút nguồn case không phản ứng', tag: 'Không lên nguồn', price: 150000, diff: 0.8,
      say: ['Bấm nút nguồn mà máy không chạy, nhưng đèn trong case vẫn sáng mờ!', 'Nút nguồn cứ bấm là trơ trơ, hôm trước còn bị kẹt cứng nữa...'],
      find: {
        ask: '!Khách kể: nút nguồn case bị kẹt từ hôm trước, bấm rất nhiều lần mới nhận; hôm nay không còn nhận nữa.',
        led: 'LED standby trên mainboard vẫn sáng: PSU có cấp điện chờ.',
        pwr_pins: '!Chập hai chân PWR_SW bằng tua vít: máy khởi động ngay! Mainboard và PSU đều ổn.',
        psu_tester: 'PSU tester: các đường điện áp ổn định.'
      },
      key: ['ask', 'outlet', 'led', 'esd', 'pwr_pins'],
      cause: 'Nút nguồn / cáp front-panel của case hỏng', fix: 'replace_power_btn', alt: ['replace_psu', 'fix_short'],
      why: 'LED standby sáng cho biết PSU và main đang có điện chờ, nên hướng nghi ngờ chuyển sang đường tín hiệu bật nguồn. Chập hai chân PWR_SW trên main bằng tua vít mô phỏng việc bấm nút: máy lên ngay nghĩa là main và PSU ổn, lỗi nằm ở nút nguồn hoặc dây front-panel. Chỉ cần thay nút/nối lại cáp, rất rẻ - thay PSU hay main ở đây là tốn tiền oan.'
    },
    {
      id: 'pc_short', fam: 'power', dev: 'pc', name: 'Lắp case mới xong máy không lên', tag: 'Không lên nguồn', price: 520000, diff: 1.2,
      say: ['Mình vừa chuyển linh kiện sang case mới, bấm nguồn là máy tắt ngay!', 'Đổi case xong bật lên chớp đèn một cái rồi chết...'],
      find: {
        ask: '!Khách kể: hôm qua chuyển toàn bộ linh kiện sang case mới, tự lắp; từ đó bấm nguồn quạt quay nửa giây rồi tắt.',
        psu_tester: 'PSU tester: các đường điện áp bình thường khi không tải.',
        psu_clip: 'Nối PS_ON với COM: quạt nguồn quay đều, PSU ổn.',
        bench: '!Lắp tối thiểu ngoài case trên hộp carton: máy lên nguồn và vào BIOS bình thường! Vậy lỗi do lắp trong case.',
        pwr_pins: 'Chập chân PWR_SW: máy chớp nguồn rồi tắt, giống khi bấm nút.'
      },
      key: ['ask', 'esd', 'psu_tester', 'bench'],
      cause: 'Mainboard chạm/chập với case do ốc đồng (standoff) thừa', fix: 'fix_short', alt: ['replace_psu', 'replace_board'],
      why: 'PSU đo bình thường, nhưng máy tắt ngay khi lắp trong case: dấu hiệu chập (short). Cách loại trừ chuẩn của thợ là "breadboard test": lắp tối thiểu ngoài case trên hộp carton. Máy chạy tốt ngoài case nghĩa là main và PSU không hỏng, lỗi do main chạm vào ốc đồng thừa (không có lỗ tương ứng) hoặc vách case. Tháo bớt ốc đồng thừa, lắp lại đúng lỗ là xong, không cần thay main.'
    },
    {
      id: 'lap_charger', fam: 'power', dev: 'lap', name: 'Laptop không bật, đèn sạc không sáng', tag: 'Laptop không nguồn', price: 320000, diff: 0.8,
      say: ['Laptop để qua đêm, sáng ra không bật được nữa, đèn sạc cũng tắt!', 'Cắm sạc mà laptop không có tín hiệu gì cả...'],
      find: {
        ask: '!Khách kể: dây sạc hay bị gập mỗi lần xếp vào balo; hôm nay đèn trên adapter không sáng.',
        inspect: '!Dây adapter bị gập, lớp vỏ nứt gần đầu giắc.',
        outlet: 'Ổ cắm có điện, thiết bị khác dùng bình thường.',
        charger_try: '!Dùng sạc khác (known-good) cùng thông số: laptop báo đang sạc và bật lên bình thường!',
        dc_jack: 'Giắc DC trên máy chắc chắn, sạc mới cắm vào ổn định.'
      },
      key: ['ask', 'outlet', 'charger_try'],
      cause: 'Adapter (sạc) hỏng, không ra điện áp', fix: 'replace_charger', alt: ['drain_power', 'replace_dcjack'],
      why: 'Với laptop không bật, bước rẻ nhất và nhanh nhất là thử một bộ sạc đã biết tốt (known-good) cùng điện áp. Bật được nghĩa là máy không sao, chỉ adapter hỏng. Chỉ khi sạc khác cũng không được mới tính đến giắc DC hoặc mainboard. Nhớ thay sạc đúng điện áp/công suất.'
    },
    {
      id: 'lap_residual', fam: 'power', dev: 'lap', name: 'Laptop không phản ứng dù sạc vẫn sáng', tag: 'Laptop không nguồn', price: 180000, diff: 0.7,
      say: ['Sạc vẫn sáng đèn mà bấm nguồn laptop không lên gì hết!', 'Hôm qua đóng nắp ngủ đông, nay mở ra là không bật được...'],
      find: {
        ask: '!Khách kể: máy đang chạy bình thường thì đóng nắp (hibernate); sáng nay bấm nguồn không có phản ứng dù đèn sạc sáng.',
        charger_try: 'Dùng sạc khác cho kết quả giống: adapter tốt, đèn sạc sáng.',
        dc_jack: 'Giắc DC tốt, sạc cắm chắc.',
        drain: '!Rút sạc, tháo pin, giữ nút nguồn 30 giây rồi cắm lại: laptop bật bình thường!'
      },
      key: ['ask', 'charger_try', 'drain'],
      cause: 'Điện dư / treo firmware (EC) khiến laptop không khởi động', fix: 'drain_power', alt: ['replace_charger', 'replace_battery'],
      why: 'Adapter tốt, giắc tốt mà máy không phản ứng thì nghi tình trạng điện dư hoặc bộ điều khiển nhúng (EC) bị treo sau khi ngủ đông. Cách xử lý đơn giản: rút sạc, tháo pin (nếu tháo được), giữ nút nguồn 30 giây để xả hết điện dư rồi cắm lại. Luôn thử cách miễn phí này trước khi thay linh kiện.'
    },
    {
      id: 'lap_dcjack', fam: 'power', dev: 'lap', name: 'Laptop sạc chập chờn, phải xoay dây mới nhận', tag: 'Giắc sạc lỏng', price: 380000, diff: 1.0,
      say: ['Sạc phải xoay đúng góc mới nhận, lúc được lúc không!', 'Cắm sạc mà đèn chớp tắt liên tục, động nhẹ là mất...'],
      find: {
        ask: '!Khách kể: sạc phải kê đúng góc; chạm nhẹ vào dây là máy tắt và báo dùng pin.',
        charger_try: '!Sạc khác (known-good) vẫn chập chờn y hệt: lỗi ở giắc trên máy, không phải adapter.',
        dc_jack: '!Giắc DC lung lay, chân tâm mòn, có vết cháy đen nhỏ.'
      },
      key: ['ask', 'charger_try', 'dc_jack'],
      cause: 'Giắc sạc DC trên máy bị lỏng / mòn chân', fix: 'replace_dcjack', alt: ['replace_charger', 'replace_battery'],
      why: 'Thử sạc khác cho cùng triệu chứng chứng tỏ adapter không có lỗi. Lắc nhẹ giắc thấy lung lay, chân tâm mòn hay cháy đen thì cần hàn lại hoặc thay giắc DC. Để lâu, tiếp xúc kém sinh hồ quang có thể làm hỏng mạch nguồn trên main, nên không nên chần chừ.'
    },

    /* ===== BẬT MÁY NHƯNG KHÔNG LÊN HÌNH ===== */
    {
      id: 'pc_ram_bad', fam: 'nodisp', dev: 'pc', name: 'Quạt quay, đèn sáng nhưng màn hình không hình', tag: 'Không lên hình', price: 420000, diff: 1.0,
      say: ['Bật máy lên quạt chạy mà màn hình không có tín hiệu!', 'Mới thêm một thanh RAM xong là không lên hình nữa...'],
      find: {
        ask: '!Khách kể: hôm qua mới lắp thêm một thanh RAM; từ đó quạt quay, màn hình báo "No Signal".',
        dbg_led: '!Đèn debug DRAM sáng đỏ trên mainboard, không có tiếng beep nào khác.',
        ram_swap: '!Chỉ lắp thanh RAM cũ: lên hình bình thường. Thanh RAM mới gây lỗi ở mọi khe.',
        igpu: 'Dùng iGPU cho kết quả giống: vẫn không hình.'
      },
      key: ['ask', 'mon_cable', 'dbg_led', 'esd', 'ram_swap'],
      cause: 'RAM lỗi hoặc không tương thích', fix: 'replace_ram', alt: ['reseat_gpu', 'clear_cmos'],
      why: 'Triệu chứng "quạt quay mà không hình" có nhiều nguyên nhân, nên đi từ ngoài vào trong: cáp/input màn hình, đèn debug trên main, rồi mới mở máy. Đèn DRAM đỏ chỉ thẳng vào RAM. Thử từng thanh, từng khe (một thanh một lần) để xác định thanh lỗi. Thanh RAM mới lỗi hoặc không tương thích (khác tốc độ/điện áp) thì đổi bảo hành hoặc thay thanh khác.'
    },
    {
      id: 'pc_gpu_seat', fam: 'nodisp', dev: 'pc', name: 'Không lên hình khi cắm vào card đồ họa', tag: 'Không lên hình', price: 300000, diff: 0.9,
      say: ['Mình vừa vệ sinh máy xong, quạt card không quay và không có hình!', 'Cắm màn hình vào card rời không lên hình, mà máy vẫn chạy...'],
      find: {
        ask: '!Khách kể: mới tháo vệ sinh bụi; sau khi lắp lại, quạt card không quay, cắm cáp vào card rời không có hình.',
        dbg_led: '!Đèn debug VGA sáng.',
        igpu: '!Rút card rời, cắm màn hình vào cổng của mainboard (iGPU): lên hình vào Windows bình thường. Vậy máy và RAM tốt, lỗi ở card/cáp PCIe.',
        gpu_swap: '!Card chưa cắm hết khe PCIe, cáp PCIe 8-pin còn rời. Cắm chặt, nối đủ cáp: có hình.'
      },
      key: ['ask', 'mon_cable', 'esd', 'igpu', 'gpu_swap'],
      cause: 'Card đồ họa lỏng khe PCIe / thiếu cáp nguồn PCIe', fix: 'reseat_gpu', alt: ['replace_gpu', 'replace_ram'],
      why: 'Mẹo của thợ: rút card rời và thử cổng hình của mainboard (iGPU). Có hình nghĩa là CPU, RAM, main ổn, vấn đề nằm ở card hoặc đường kết nối. Đèn VGA trên main sáng và quạt card không quay cho thấy card không nhận điện: kiểm tra khe PCIe đã bấm khóa chưa và cáp PCIe 6/8-pin đã nối đủ chưa. Cắm lại đúng cách, không cần thay card.'
    },
    {
      id: 'pc_bios_cpu', fam: 'nodisp', dev: 'pc', name: 'Lắp CPU mới nhưng không lên hình', tag: 'Không lên hình', price: 480000, diff: 1.2,
      say: ['Mình mới nâng CPU lên Ryzen 5 5600, bật lên quạt quay mà không hình!', 'Thay CPU đời mới xong máy câm, main thì dùng từ trước...'],
      find: {
        ask: '!Khách kể: nâng từ Ryzen 3 3100 lên Ryzen 5 5600 trên main A520 cũ, không flash BIOS trước.',
        dbg_led: '!Đèn debug CPU sáng đỏ: main không nhận ra CPU.',
        bios_ver: '!Main A520 đang BIOS 1.20; theo danh sách CPU Support, Ryzen 5000 cần BIOS 2.40 trở lên.',
        socket: 'Chân socket AM4 không có chân cong (chân nằm ở CPU, đã kiểm tra).'
      },
      key: ['ask', 'dbg_led', 'bios_ver'],
      cause: 'BIOS cũ chưa hỗ trợ CPU mới', fix: 'flash_bios', alt: ['replace_cpu', 'replace_board'],
      why: 'Nâng CPU cùng socket nhưng khác thế hệ (ví dụ AM4: Ryzen 3000 lên 5000) luôn phải kiểm tra danh sách CPU hỗ trợ và phiên bản BIOS của main. Đèn CPU đỏ cộng với BIOS cũ là kết luận rõ ràng. Cách xử lý: mượn CPU cũ để flash BIOS, hoặc dùng BIOS Flashback nếu main hỗ trợ. Không cần thay CPU hay main.'
    },
    {
      id: 'pc_bent_pins', fam: 'nodisp', dev: 'pc', name: 'Thay CPU Intel xong không lên hình, đèn lỗi chớp', tag: 'Không lên hình', price: 650000, diff: 1.4,
      say: ['Mình vừa tháo tản thay CPU Intel đời mới, giờ máy không lên hình!', 'Lắp CPU xong đèn trên main chớp CPU rồi DRAM thay phiên nhau...'],
      find: {
        ask: '!Khách kể: tự lắp CPU Intel đời mới vào main LGA1700, hơi cưỡng khi đóng khung giữ CPU.',
        dbg_led: '!Đèn CPU và DRAM thay phiên báo lỗi chập chờn; hay gặp khi một số chân socket không tiếp xúc.',
        ram_swap: 'Thử từng thanh RAM và từng khe: vẫn báo lỗi như cũ.',
        socket: '!Soi socket LGA1700 dưới kính lúp: có vài chân cong nằm sát nhau ở góc khe RAM.',
        bios_ver: 'BIOS đủ mới, hỗ trợ CPU này.'
      },
      key: ['ask', 'dbg_led', 'esd', 'socket'],
      cause: 'Chân socket CPU bị cong', fix: 'straighten_pins', alt: ['replace_cpu', 'replace_ram'],
      why: 'Socket LGA (Intel) có chân nằm trên main nên rất dễ cong khi lắp CPU sai tay. Đèn CPU/DRAM chập chờn kèm lỗi thay đổi theo lần bật là dấu hiệu tiếp xúc chân không ổn định. Soi socket bằng đèn pin và kính lúp rồi nắn lại cẩn thận bằng kim/nhíp (hoặc gửi bảo hành nếu đang trong hạn). Thay CPU hay RAM sẽ không giải quyết được.'
    },
    {
      id: 'pc_monitor_cable', fam: 'nodisp', dev: 'pc', name: 'Màn hình báo "No Signal"', tag: 'Không lên hình', price: 120000, diff: 0.6,
      say: ['Sáng nay bật máy lên màn hình báo No Signal!', 'Máy chạy mà màn hình đen, mình nghĩ hỏng card rồi...'],
      find: {
        ask: 'Khách kể: tối qua dọn bàn, kéo lệch máy; sáng nay màn hình báo "No Signal" dù đèn máy sáng bình thường.',
        mon_cable: '!Cáp HDMI lỏng ở phía màn hình và màn hình đang để input DP. Chọn đúng input và cắm chặt: có hình ngay.',
        dbg_led: 'Đèn debug không báo lỗi, máy khởi động bình thường.'
      },
      key: ['ask', 'mon_cable'],
      cause: 'Cáp tín hiệu lỏng hoặc chọn sai input màn hình', fix: 'fix_cable_monitor', alt: ['replace_gpu', 'clear_cmos'],
      why: 'Luôn kiểm tra thứ rẻ nhất trước: cáp HDMI/DP đã cắm chắc chưa, màn hình có đang để đúng input không, thử cáp và màn hình khác. Nhiều ca "hỏng card" thực ra chỉ là cáp lỏng. Mở máy và thay linh kiện ở đây là làm việc dư thừa và tốn tiền khách.'
    },
    {
      id: 'lap_lcd_cable', fam: 'nodisp', dev: 'lap', name: 'Laptop màn hình đen nhưng máy vẫn chạy', tag: 'Màn hình đen', price: 480000, diff: 1.1,
      say: ['Màn hình laptop đen thui nhưng nghe tiếng Windows khởi động!', 'Máy vẫn chạy, đèn bàn phím sáng mà màn hình không lên...'],
      find: {
        ask: '!Khách kể: laptop vẫn nghe tiếng khởi động Windows, đèn bàn phím sáng; thỉnh thoảng nắp xoay một góc thì hình chớp lên rồi tắt.',
        ext_mon: '!Cắm màn hình ngoài HDMI: hiển thị bình thường. Main, RAM, card đều tốt.',
        hinge: '!Xoay nắp ở một góc nhất định, màn hình chớp sáng lại: nghi cáp flex đứt ngầm.',
        lcd_flex: '!Cáp flex màn hình có vết gãy gần bản lề, chân giắc bị oxy hóa nhẹ.'
      },
      key: ['ask', 'ext_mon', 'hinge', 'esd', 'lcd_flex'],
      cause: 'Cáp flex màn hình đứt / tiếp xúc kém', fix: 'replace_lcd_cable', alt: ['replace_panel', 'reseat_ram'],
      why: 'Cắm màn hình ngoài là phép thử then chốt: ngoài lên hình nghĩa là main và card tốt, lỗi nằm ở màn hình laptop hoặc cáp nối. Hình chớp theo góc mở bản lề chỉ ra cáp flex bị gãy ngầm vì bản lề cọ xát lâu ngày. Thay cáp flex rẻ hơn nhiều so với thay cả tấm màn hình.'
    },
    {
      id: 'lap_ram', fam: 'nodisp', dev: 'lap', name: 'Laptop quạt quay, đèn Caps Lock nhấp nháy, không hình', tag: 'Không lên hình', price: 280000, diff: 0.8,
      say: ['Bật laptop lên quạt quay mà không lên hình, đèn Caps Lock nhấp nháy!', 'Laptop 5 năm chưa mở lần nào, giờ không lên hình...'],
      find: {
        ask: '!Khách kể: laptop 5 năm tuổi chưa vệ sinh; bật lên quạt quay, đèn Caps Lock nhấp nháy 3 lần rồi lặp lại (mã báo lỗi RAM).',
        ext_mon: 'Màn hình ngoài cũng không có tín hiệu: không phải do màn hình laptop.',
        drain: 'Xả điện dư 30 giây: không có thay đổi.',
        ram_swap: '!Chân RAM SODIMM bị oxy hóa xỉn màu, có bụi. Lau chân bằng cồn isopropyl và cắm lại đúng khe: lên hình bình thường.'
      },
      key: ['ask', 'ext_mon', 'drain', 'esd', 'ram_swap'],
      cause: 'RAM laptop tiếp xúc kém (chân bị oxy hóa)', fix: 'reseat_ram', alt: ['replace_ram', 'replace_lcd_cable'],
      why: 'Đèn Caps Lock nhấp nháy theo mã là cách laptop báo lỗi khi không có màn hình, thường là lỗi RAM. Màn hình ngoài cũng đen nên không phải cáp màn hình. Xả điện dư rồi tháo RAM: chân đồng bị oxy hóa/bụi chỉ cần lau bằng cồn isopropyl và cắm lại là xong. Thay RAM là việc thừa nếu chưa thử vệ sinh chân.'
    },

    /* ===== MÀN HÌNH XANH ===== */
    {
      id: 'bsod_ram', fam: 'bsod', dev: 'pc', name: 'Màn hình xanh ngẫu nhiên, mã lỗi thay đổi', tag: 'Màn hình xanh', price: 380000, diff: 1.0,
      say: ['Máy hay hiện màn hình xanh rồi tự khởi động lại!', 'Đang làm việc thì xanh lè, mất hết file chưa lưu...'],
      find: {
        ask: '!Khách kể: máy xanh màn hình ngẫu nhiên, lúc mở nhiều tab hoặc chơi game; mỗi lần mã lỗi một khác.',
        stopcode: '!Stop code: MEMORY_MANAGEMENT (0x0000001A).',
        minidump: '!Nhiều dump với lỗi khác nhau (MEMORY_MANAGEMENT, PAGE_FAULT_IN_NONPAGED_AREA): kiểu lỗi RAM, không trỏ về một driver cụ thể.',
        memtest: '!MemTest86: pass 2 báo 1.247 lỗi ở một thanh RAM.',
        ram_swap: '!Chỉ lắp một thanh RAM tốt: hết xanh màn hình. Thanh còn lại gây lỗi.'
      },
      key: ['ask', 'stopcode', 'memtest'],
      cause: 'Thanh RAM bị lỗi', fix: 'replace_ram', alt: ['rollback_driver', 'clean_install'],
      why: 'Luôn đọc Stop code trước: MEMORY_MANAGEMENT cùng nhiều dump có lỗi khác nhau gợi ý RAM. Xác nhận bằng MemTest86 (chạy tối thiểu 4 pass; lỗi ở bất kỳ pass nào cũng là RAM hỏng) hoặc thử từng thanh. Thay thanh lỗi; cài lại Windows hay đổi driver sẽ không giúp gì. Trước khi tính chuyện cài lại luôn phải sao lưu dữ liệu.'
    },
    {
      id: 'bsod_driver', fam: 'bsod', dev: 'pc', name: 'Xanh màn hình khi chơi game sau khi cập nhật driver', tag: 'Màn hình xanh', price: 320000, diff: 1.0,
      say: ['Mình mới cập nhật driver card đồ họa là vào game bị xanh màn hình!', 'Cập nhật driver mới nhất xong máy xanh liên tục khi chơi game...'],
      find: {
        ask: '!Khách kể: mới cập nhật driver card đồ họa bản mới nhất; từ đó vào game là bị xanh màn hình, trước đó rất ổn định.',
        stopcode: '!Stop code: IRQL_NOT_LESS_OR_EQUAL.',
        minidump: '!BlueScreenView / WhoCrashed: mọi dump đều trỏ về nvlddmkm.sys (driver card NVIDIA).',
        memtest: 'MemTest86: 4 pass, 0 lỗi: RAM tốt.',
        driver_rb: '!Gỡ sạch bằng DDU rồi cài lại driver ổn định cũ: chơi game 2 giờ không còn xanh màn hình.'
      },
      key: ['ask', 'stopcode', 'minidump', 'driver_rb'],
      cause: 'Driver card đồ họa mới bị lỗi', fix: 'rollback_driver', alt: ['replace_ram', 'replace_gpu'],
      why: 'IRQL_NOT_LESS_OR_EQUAL thường do driver (hoặc RAM). Thời điểm lỗi xuất hiện ngay sau khi cập nhật driver cộng với minidump trỏ về nvlddmkm.sys là bằng chứng rất rõ. Gỡ bằng DDU để xoá sạch rồi cài lại bản ổn định. Không cần thay RAM hay card khi chưa có bằng chứng phần cứng.'
    },
    {
      id: 'bsod_oc', fam: 'bsod', dev: 'pc', name: 'Xanh màn hình khi render sau khi ép xung', tag: 'Màn hình xanh', price: 400000, diff: 1.1,
      say: ['Máy xanh màn hình khi dựng video, mình mới bật ép xung theo video YouTube!', 'Từ lúc chỉnh BIOS cho mạnh hơn là máy xanh ngẫu nhiên...'],
      find: {
        ask: '!Khách kể: mới bật XMP và chỉnh Curve Optimizer (undervolt) theo video hướng dẫn; từ đó render là xanh màn hình ngẫu nhiên.',
        stopcode: '!Stop code: WHEA_UNCORRECTABLE_ERROR.',
        temps: 'HWiNFO: CPU 74°C, GPU 68°C khi tải: nhiệt độ bình thường, không throttling.',
        oc_off: '!Về BIOS mặc định (tắt XMP và undervolt): chạy Cinebench + OCCT 3 giờ ổn định, không còn lỗi.'
      },
      key: ['ask', 'stopcode', 'temps', 'oc_off'],
      cause: 'Ép xung / undervolt không ổn định', fix: 'reset_oc', alt: ['replace_ram', 'repair_sys'],
      why: 'WHEA_UNCORRECTABLE_ERROR là lỗi phần cứng báo bởi CPU, thường gặp khi ép xung hoặc undervolt chưa ổn định. Kiểm tra nhiệt độ để loại trừ quá nhiệt, rồi đưa BIOS về mặc định: hết lỗi nghĩa là nguyên nhân là cấu hình. Đặt lại cấu hình ổn định (hoặc nâng điện áp từng bước) thay vì thay linh kiện.'
    },
    {
      id: 'bsod_ssd', fam: 'bsod', dev: 'pc', name: 'Xanh màn hình INACCESSIBLE_BOOT_DEVICE, đôi lúc mất file', tag: 'Màn hình xanh', price: 780000, diff: 1.3, backup: true,
      say: ['Máy hay xanh màn hình, có lần treo rồi mất file luôn!', 'SSD của mình dùng 6 năm rồi, dạo này hay báo lỗi lạ...'],
      find: {
        ask: '!Khách kể: máy 6 năm dùng SSD, dạo này đôi lúc báo xanh màn hình, có lần treo rồi mất vài file; bên trong có tài liệu công việc.',
        stopcode: '!Stop code: INACCESSIBLE_BOOT_DEVICE.',
        smart: '!CrystalDiskInfo: CẢNH BÁO (62%), Reallocated Sectors: 218, Current Pending Sector: 12.',
        sfc: '!sfc báo có file hỏng nhưng không sửa được: file hỏng do ổ lỗi, sẽ lặp lại.',
        memtest: 'MemTest86: 0 lỗi: RAM tốt.'
      },
      key: ['ask', 'stopcode', 'smart', 'backup'],
      cause: 'SSD thoái hóa, xuất hiện nhiều sector hỏng', fix: 'replace_ssd', alt: ['repair_sys', 'clean_install'],
      why: 'INACCESSIBLE_BOOT_DEVICE kết hợp với việc mất file là dấu hiệu ổ lưu trữ có vấn đề. SMART (CrystalDiskInfo) cho thấy sector hỏng (Reallocated, Pending) tăng: ổ đang chết dần. Việc đầu tiên khi thấy ổ yếu là SAO LƯU dữ liệu trước khi làm bất cứ thao tác nặng nào (sfc, cài lại, thay ổ). Sau đó thay SSD mới và khôi phục từ bản sao lưu; cài lại Windows trên ổ hỏng chỉ làm mất thời gian.'
    },
    {
      id: 'bsod_sys', fam: 'bsod', dev: 'pc', name: 'Xanh màn hình CRITICAL_PROCESS_DIED sau khi mất điện', tag: 'Màn hình xanh', price: 360000, diff: 0.9,
      say: ['Hôm qua mất điện đột ngột, nay máy xanh màn hình khi bật!', 'Mất điện xong Windows báo lỗi rồi tự khởi động lại liên tục...'],
      find: {
        ask: '!Khách kể: hôm qua cúp điện đột ngột khi máy đang chạy; sau đó Windows xanh màn hình khi vào đến màn hình đăng nhập.',
        stopcode: '!Stop code: CRITICAL_PROCESS_DIED.',
        smart: 'CrystalDiskInfo: Tình trạng Tốt (97%), không có sector hỏng.',
        minidump: '!Dump trỏ về file hệ thống của Windows bị hỏng sau khi tắt đột ngột.',
        sfc: '!sfc /scannow tìm thấy file hỏng; chạy DISM /RestoreHealth rồi sfc lại: sửa xong, Windows ổn định.',
        memtest: 'MemTest86: 0 lỗi: RAM tốt.'
      },
      key: ['ask', 'stopcode', 'smart', 'sfc'],
      cause: 'File hệ thống Windows bị hỏng', fix: 'repair_sys', alt: ['replace_ssd', 'clean_install'],
      why: 'CRITICAL_PROCESS_DIED xảy ra khi tiến trình hệ thống quan trọng bị lỗi, thường vì file hệ thống hỏng (ở đây do mất điện đột ngột). Trước khi kết luận nặng tay, kiểm tra SMART để chắc ổ khỏe, rồi dùng sfc /scannow và DISM /RestoreHealth để sửa. Cách này giữ nguyên dữ liệu và ứng dụng; cài lại Windows hay thay ổ là quá tay.'
    },

    /* ===== QUÁ NHIỆT ===== */
    {
      id: 'heat_dust', fam: 'heat', dev: 'pc', name: 'Chơi game tự tắt, quạt gào to', tag: 'Quá nhiệt', price: 280000, diff: 0.9,
      say: ['Chơi game 10 phút là quạt gào rồi máy tắt ngúm!', 'Máy 3 năm chưa vệ sinh lần nào, giờ nóng ran...'],
      find: {
        ask: '!Khách kể: máy 3 năm chưa vệ sinh; chơi game khoảng 10 phút quạt gào lên rồi máy tự tắt.',
        temps: '!HWiNFO: CPU 93°C, GPU 84°C khi tải; có thermal throttling.',
        fan_rpm: '!Quạt tản CPU chạy gần tối đa (2.600 RPM) nhưng nhiệt vẫn cao: quạt không có lỗi, có thể gió bị cản.',
        dust: '!Lá tản nhiệt và lọc bụi bị lớp bụi dày bịt kín.',
        paste: 'Keo tản nhiệt còn mềm, bám đều.'
      },
      key: ['ask', 'temps', 'fan_rpm', 'esd', 'dust'],
      cause: 'Bụi bịt kín tản nhiệt, giảm lưu thông gió', fix: 'clean_fan', alt: ['repaste', 'replace_fan'],
      why: 'Xem nhiệt độ (HWiNFO) và RPM quạt trước khi mở máy. Quạt đã chạy tối đa mà nhiệt vẫn cao nghĩa là tản không thải được nhiệt: nguyên nhân phổ biến nhất là bụi. Mở máy (nhớ ESD) kiểm tra bụi rồi vệ sinh, tra dầu quạt nếu cần. Chỉ tra lại keo khi keo thực sự khô - ở đây keo còn tốt nên làm vậy là dư.'
    },
    {
      id: 'heat_paste', fam: 'heat', dev: 'pc', name: 'CPU nóng 98°C dù mới vệ sinh', tag: 'Quá nhiệt', price: 420000, diff: 1.1,
      say: ['Mình mới vệ sinh bụi tháng trước mà chơi game vẫn nóng, tắt máy!', 'Máy cũ 5 năm, CPU nóng như bàn ủi...'],
      find: {
        ask: '!Khách kể: máy 5 năm, bụi đã vệ sinh tháng trước vẫn không khá hơn; chơi game là máy tắt.',
        temps: '!CPU nhảy lên 98°C chỉ sau 20 giây đầu tải, xung nhịp tụt mạnh.',
        fan_rpm: 'Quạt tản chạy đúng theo nhiệt độ, không bất thường.',
        dust: 'Lá tản nhiệt và lọc bụi sạch (mới vệ sinh).',
        paste: '!Tháo tản ra: keo khô cứng, nứt vụn, bám không đều trên CPU.'
      },
      key: ['ask', 'temps', 'esd', 'dust', 'paste'],
      cause: 'Keo tản nhiệt khô, truyền nhiệt kém', fix: 'repaste', alt: ['clean_fan', 'replace_aio'],
      why: 'Quạt và bụi đều ổn mà CPU vẫn tăng vọt trong vài chục giây là dấu hiệu tiếp xúc nhiệt kém giữa CPU và tản: keo tản nhiệt đã khô sau nhiều năm. Tháo tản kiểm tra, lau sạch keo cũ bằng cồn isopropyl và tra lượng keo mới vừa đủ (cỡ hạt đậu). Thay quạt hay AIO không giúp được gì.'
    },
    {
      id: 'heat_aio', fam: 'heat', dev: 'pc', name: 'CPU lên 100°C chỉ sau vài giây', tag: 'Quá nhiệt', price: 700000, diff: 1.3,
      say: ['Vừa vào game vài giây là máy báo nhiệt 100 độ rồi tắt!', 'Máy dùng tản nước, sáng nay nóng bất thường, máy tắt liên tục...'],
      find: {
        ask: '!Khách kể: máy dùng tản nhiệt nước AIO 240mm đã hai năm; hôm nay vừa vào game vài giây là tắt, trước đó không sao.',
        temps: '!CPU tăng vọt lên 100°C chỉ trong 15 giây rồi shutdown bảo vệ.',
        fan_rpm: '!Quạt radiator chạy bình thường nhưng RPM bơm (pump) = 0.',
        pump: '!Ống nước lạnh ngắt, không rung; bơm không chạy dù cáp bơm đã cắm đúng header AIO_PUMP.',
        dust: 'Radiator sạch, không đóng bụi.',
        paste: 'Keo tản nhiệt bình thường, tiếp xúc tốt.'
      },
      key: ['ask', 'temps', 'fan_rpm', 'esd', 'pump'],
      cause: 'Bơm của tản nhiệt nước AIO bị hỏng', fix: 'replace_aio', alt: ['repaste', 'clean_fan'],
      why: 'CPU tăng vọt lên 100°C trong vài giây gần như chắc chắn là không có nước chảy qua block. Đọc RPM bơm trong BIOS/HWiNFO: bằng 0 dù cáp cắm đúng header là bơm hỏng. AIO là thiết bị kín, không sửa được bơm: thay AIO (còn bảo hành thì đổi). Tra keo hay vệ sinh bụi không giải quyết được.'
    },
    {
      id: 'heat_airflow', fam: 'heat', dev: 'pc', name: 'Case mới ráp mà GPU nóng 88°C', tag: 'Quá nhiệt', price: 250000, diff: 0.8,
      say: ['Máy mới ráp mà chơi game card nóng 88 độ, quạt chạy chậm xì!', 'Case kính kín mít, chơi game thấy nóng ran dù linh kiện mới...'],
      find: {
        ask: 'Khách kể: máy mới ráp tháng này, case kính cường lực kín; chơi game là card nóng nhưng không bị tắt.',
        temps: '!HWiNFO: GPU 88°C, CPU 82°C khi tải; chưa tới mức tắt máy nhưng quá nóng.',
        fan_rpm: '!Quạt case chỉ chạy 600 RPM dù nhiệt cao: đường cong quạt mặc định quá êm.',
        airflow: '!Cả quạt trước và quạt sau đều đang hút vào; dây cáp chắn lối gió ra: khí nóng bị kẹt trong case.',
        dust: 'Mới ráp nên không có bụi.',
        paste: 'Keo mới, tiếp xúc tốt.'
      },
      key: ['ask', 'temps', 'fan_rpm', 'airflow'],
      cause: 'Luồng gió case kém và đường cong quạt quá êm', fix: 'fan_curve', alt: ['repaste', 'replace_aio'],
      why: 'Máy mới mà nóng thì không phải do bụi hay keo khô. Xem RPM quạt và luồng gió: quạt chạy chậm và hai quạt cùng chiều hút khiến khí nóng không thoát. Giải pháp rẻ nhất là chỉnh đường cong quạt (fan curve) và sắp xếp lại luồng gió: hút từ trước, đẩy ra sau/trên, gọn dây. Không cần mua thêm linh kiện.'
    },
    {
      id: 'heat_lap', fam: 'heat', dev: 'lap', name: 'Laptop nóng ran, giật lag khi họp online', tag: 'Quá nhiệt', price: 520000, diff: 1.1,
      say: ['Laptop mình họp Zoom hay chơi game là nóng ran, quạt hú và giật lag!', 'Máy 3 năm nay nóng không chịu nổi, để lên đùi bỏng cả chân...'],
      find: {
        ask: '!Khách kể: laptop 3 năm chưa bảo trì; họp Zoom hay chơi game là quạt hú và máy giật lag.',
        temps: '!HWiNFO: CPU 95°C, xung nhịp tụt từ 4,2 GHz xuống 1,2 GHz (thermal throttling).',
        fan_rpm: '!Quạt chạy tối đa nhưng gió thổi ra rất yếu.',
        dust: '!Cửa hút gió và lá tản nhiệt bị bụi nén thành mảng dày, bịt gần kín.',
        paste: '!Tháo tản: keo khô cứng, chip ép không đều.'
      },
      key: ['ask', 'temps', 'fan_rpm', 'esd', 'dust', 'paste'],
      cause: 'Bụi và keo tản nhiệt khô gây thermal throttling', fix: 'repaste', alt: ['clean_fan', 'replace_fan'],
      why: 'Xung nhịp tụt mạnh khi nhiệt cao là thermal throttling: CPU tự giảm tốc để khỏi cháy. Trên laptop, hai thủ phạm chính là bụi bịt khe tản và keo khô. Cần vệ sinh sâu và thay keo mới (nên thay cả miếng đệm nhiệt nếu chai). Chỉ vệ sinh bụi thôi sẽ giảm nhưng không hết nóng.'
    },

    /* ===== QUẠT KÊU ===== */
    {
      id: 'fan_gpu', fam: 'noise', dev: 'pc', name: 'Có tiếng rít khi chơi game từ khu vực card đồ họa', tag: 'Quạt ồn', price: 320000, diff: 1.0,
      say: ['Chơi game thì có tiếng rít "tè tè" phát ra từ chỗ card đồ họa!', 'Lúc máy nhàn rỗi im ru, vào game là quạt card kêu rít lên...'],
      find: {
        ask: '!Khách kể: tiếng rít chỉ xuất hiện khi chơi game, có vẻ phát ra gần card đồ họa; lúc làm việc văn phòng thì im.',
        fan_id: '!Chặn nhẹ quạt GPU bằng tăm nhựa: tiếng rít biến mất. Các quạt còn lại êm.',
        fan_rpm: '!Quạt GPU dao động bất thường quanh 3.100 RPM, không ổn định (bạc đạn mòn).',
        dust: 'Card và lá tản khá sạch, bụi ít.',
        temps: 'Nhiệt độ GPU 72°C khi tải: bình thường.'
      },
      key: ['ask', 'fan_rpm', 'esd', 'fan_id'],
      cause: 'Bạc đạn quạt card đồ họa mòn', fix: 'replace_gpu_fan', alt: ['clean_fan', 'replace_gpu'],
      why: 'Muốn biết quạt nào kêu, tắt máy rồi chặn nhẹ từng quạt bằng vật mềm (tăm nhựa) và bật thử: tiếng biến mất khi chặn quạt nào thì thủ phạm là quạt đó. RPM dao động và tiếng rít khi tải cao là dấu hiệu bạc đạn mòn. Thay quạt (hoặc tản) của card; thay cả card là lãng phí.'
    },
    {
      id: 'fan_dust', fam: 'noise', dev: 'pc', name: 'Quạt tản CPU kêu như máy bay', tag: 'Quạt ồn', price: 260000, diff: 0.8,
      say: ['Quạt kêu ầm ầm như máy bay cất cánh ấy!', 'Đêm nào máy cũng rít, hàng xóm sang phàn nàn...'],
      find: {
        ask: '!Khách kể: tiếng ồn tăng dần theo thời gian, nhất là khi mở nhiều ứng dụng; máy 4 năm chưa vệ sinh.',
        fan_id: '!Chặn nhẹ quạt CPU: tiếng ồn giảm mạnh. Tiếng phát ra từ quạt tản CPU.',
        dust: '!Cánh quạt và lá tản bám bụi dày, cánh quạt mất cân bằng, trục khô dầu.',
        fan_rpm: '!Quạt CPU chạy 2.400 RPM dù CPU chỉ 55°C: quạt phải gồng vì bụi.',
        temps: 'Nhiệt độ hơi cao (78°C) do bụi.'
      },
      key: ['ask', 'esd', 'fan_id', 'dust'],
      cause: 'Bụi bám cánh quạt và lá tản, quạt mất cân bằng', fix: 'clean_fan', alt: ['replace_fan', 'repaste'],
      why: 'Xác định đúng quạt kêu (CPU, GPU, case hay PSU) rồi mới xử lý. Quạt CPU bám bụi dày làm cánh mất cân bằng và khô dầu, gây tiếng ồn. Vệ sinh bụi, lau sạch cánh và tra dầu trục thường là đủ. Thay quạt ngay mà chưa vệ sinh là làm dư.'
    },
    {
      id: 'fan_cable', fam: 'noise', dev: 'pc', name: 'Tiếng lạch cạch, quẹt quẹt trong case', tag: 'Quạt ồn', price: 120000, diff: 0.6,
      say: ['Trong case có tiếng "lạch cạch, quẹt quẹt" lúc nhanh lúc chậm!', 'Nghe như có gì đó chạm vào quạt ấy...'],
      find: {
        ask: 'Khách kể: tiếng lạch cạch xuất hiện sau khi khách tự lắp thêm ổ cứng; tiếng đều theo vòng quay của quạt.',
        fan_id: '!Chặn quạt case phía trước thì tiếng quẹt biến mất.',
        fan_cable: '!Một sợi cáp SATA thòi ra chạm vào cánh quạt trước. Cánh quạt không bị gãy.',
        dust: 'Không có bụi bất thường.',
        fan_rpm: 'RPM quạt ổn định, không bất thường.'
      },
      key: ['ask', 'esd', 'fan_id', 'fan_cable'],
      cause: 'Dây cáp chạm vào cánh quạt', fix: 'tie_cable', alt: ['replace_fan', 'clean_fan'],
      why: 'Tiếng quẹt/lạch cạch theo chu kỳ vòng quay là có vật chạm cánh quạt. Chặn từng quạt để tìm quạt đang bị cản, rồi soi dây cáp và cánh quạt. Buộc gọn cáp bằng dây rút là xong, không cần thay quạt khi cánh vẫn nguyên vẹn.'
    },
    {
      id: 'fan_psu', fam: 'noise', dev: 'pc', name: 'Tiếng rít từ phía sau case, chặn các quạt vẫn kêu', tag: 'Quạt ồn', price: 480000, diff: 1.0,
      say: ['Có tiếng rít "két két" từ phía sau case, nhất là lúc mới bật máy!', 'Mình tắt hết quạt LED rồi mà vẫn nghe tiếng rít...'],
      find: {
        ask: '!Khách kể: tiếng rít từ phía sau case, to nhất khi máy mới bật; máy có nguồn 6 năm tuổi, chưa từng thay.',
        fan_id: '!Chặn quạt CPU, GPU và quạt case: tiếng rít vẫn còn. Tiếng phát ra từ quạt bên trong nguồn (PSU).',
        dust: 'Tản CPU, GPU sạch, không có bụi bất thường.',
        fan_rpm: 'Quạt CPU, GPU và case chạy bình thường.'
      },
      key: ['ask', 'esd', 'fan_id'],
      cause: 'Quạt bên trong nguồn (PSU) hỏng bạc đạn', fix: 'replace_psu', alt: ['clean_fan', 'replace_fan'],
      why: 'Sau khi chặn từng quạt ngoài mà vẫn còn tiếng thì nguồn gốc là quạt trong PSU. Tuyệt đối KHÔNG tự mở vỏ nguồn để thay quạt: tụ điện trong PSU có thể còn tích điện nguy hiểm dù đã rút điện. Với PSU đã cũ, khuyến nghị thay nguồn mới đúng công suất.'
    },

    /* ===== MÁY CHẬM ===== */
    {
      id: 'slow_hdd', fam: 'slow', dev: 'pc', name: 'Máy chậm, ổ đĩa 100% liên tục', tag: 'Máy chậm', price: 520000, diff: 1.0, backup: true,
      say: ['Bật máy mất năm phút, mở Chrome thì đứng hình!', 'Máy mình chậm như rùa, mà mình đã dọn rác rồi!'],
      find: {
        ask: '!Khách kể: Windows cài trên ổ HDD cũ 7 năm; bật máy mất 5 phút, đèn ổ cứng sáng liên tục; có nhiều dữ liệu cá nhân.',
        taskmgr: '!Task Manager: Disk 100% (HDD) dù CPU chỉ 8% và RAM 52%.',
        smart: '!CrystalDiskInfo: CẢNH BÁO (Caution) - Reallocated Sectors: 412, Current Pending Sector: 24.',
        startup: 'Khởi động có 14 ứng dụng, không bất thường.',
        malware: 'Quét Defender + Malwarebytes: sạch.'
      },
      key: ['ask', 'taskmgr', 'smart', 'backup'],
      cause: 'HDD cũ nhiều sector hỏng, nghẽn ổ đĩa', fix: 'upgrade_ssd', alt: ['disable_startup', 'add_ram'],
      why: 'Disk 100% trong khi CPU và RAM thong thả cho thấy ổ đĩa là điểm nghẽn. CrystalDiskInfo (SMART) cho thấy Reallocated Sectors 412 và Pending 24: ổ HDD đang hỏng dần. Việc quan trọng nhất là sao lưu dữ liệu TRƯỚC khi làm gì tiếp. Sau đó nâng cấp lên SSD (clone hoặc cài lại Windows): vừa nhanh vừa tin cậy hơn. Dọn startup chỉ là chữa triệu chứng.'
    },
    {
      id: 'slow_ram', fam: 'slow', dev: 'pc', name: 'Mở vài tab Chrome là máy lag', tag: 'Máy chậm', price: 300000, diff: 0.8,
      say: ['Mở vài tab Chrome với Zalo, Excel là máy đứng hình!', 'Máy văn phòng mà làm gì cũng lag, mở nhiều cửa sổ là đơ...'],
      find: {
        ask: '!Khách kể: máy văn phòng chỉ có 4GB RAM; mở Chrome, Zalo, Excel cùng lúc là đứng hình.',
        taskmgr: '!Task Manager: RAM 96%, Disk 70% vì Windows phải dùng file hoán đổi (pagefile) liên tục.',
        smart: 'CrystalDiskInfo: Tình trạng Tốt (100%), ổ còn khỏe.',
        startup: 'Khởi động có 11 ứng dụng, hợp lý.',
        malware: 'Quét Defender + Malwarebytes: sạch.'
      },
      key: ['ask', 'taskmgr', 'smart'],
      cause: 'Thiếu RAM, hệ thống phải hoán đổi ra ổ đĩa', fix: 'add_ram', alt: ['upgrade_ssd', 'remove_virus'],
      why: 'RAM đầy 96% là thủ phạm: khi hết RAM, Windows đẩy dữ liệu ra ổ đĩa (pagefile) nên Disk cũng tăng cao dù ổ còn tốt. SMART tốt giúp loại trừ lỗi ổ. Nâng cấp thêm RAM (ưu tiên chạy dual channel, đúng loại DDR) là cách hiệu quả và rẻ.'
    },
    {
      id: 'slow_startup', fam: 'slow', dev: 'pc', name: 'Bật máy rất lâu, nhiều phần mềm tự chạy', tag: 'Máy chậm', price: 200000, diff: 0.6,
      say: ['Bật máy mất bốn phút mới dùng được!', 'Máy dùng năm năm rồi, ngày càng chậm dù mình không cài thêm gì...'],
      find: {
        ask: 'Khách kể: máy 5 năm, khởi động ngày càng lâu; chưa từng dọn phần mềm.',
        taskmgr: '!Task Manager: CPU 60% khi nhàn rỗi vì rất nhiều tiến trình nền; RAM 78%.',
        startup: '!Có 58 ứng dụng khởi động cùng Windows (cập nhật tự động, trình hỗ trợ, phần mềm hãng...).',
        smart: 'CrystalDiskInfo: Tình trạng Tốt (96%), ổ khỏe.',
        malware: 'Quét Defender + Malwarebytes: sạch, không có mã độc.'
      },
      key: ['ask', 'taskmgr', 'startup', 'malware'],
      cause: 'Quá nhiều ứng dụng khởi động cùng Windows', fix: 'disable_startup', alt: ['remove_virus', 'upgrade_ssd'],
      why: 'Quét mã độc và SMART đều sạch, trong khi Task Manager cho thấy nhiều tiến trình nền: nguyên nhân là khởi động quá nhiều ứng dụng. Dùng Startup/Autoruns để tắt, gỡ phần mềm không cần thiết. Cách này miễn phí và hiệu quả ngay; nâng cấp phần cứng chỉ cần khi đã dọn mà vẫn chậm.'
    },
    {
      id: 'slow_miner', fam: 'slow', dev: 'pc', name: 'Máy chậm, quạt quay dù không làm gì', tag: 'Máy chậm', price: 360000, diff: 0.9,
      say: ['Máy bỗng chậm, quạt quay mạnh mà mình có làm gì đâu!', 'Từ hôm cài phần mềm crack là máy nóng và lag...'],
      find: {
        ask: '!Khách kể: tuần trước cài phần mềm crack; sau đó máy chậm, quạt quay mạnh kể cả khi không làm gì.',
        taskmgr: '!Task Manager: CPU 95% khi nhàn rỗi với tiến trình lạ "svhost32.exe" (giả mạo svchost).',
        temps: '!CPU 82°C ngay cả khi nhàn rỗi.',
        malware: '!Malwarebytes + AdwCleaner: 14 mối đe dọa (adware, miner tiền ảo, PUP).',
        startup: 'Có vài mục khởi động lạ do mã độc tạo ra.'
      },
      key: ['ask', 'taskmgr', 'malware'],
      cause: 'Mã độc (adware, miner) chạy ngầm', fix: 'remove_virus', alt: ['disable_startup', 'add_ram'],
      why: 'CPU 95% khi nhàn rỗi cùng tiến trình tên lạ (giả svchost) là dấu hiệu mã độc đào tiền ảo. Hỏi khách về phần mềm crack giúp đoán nhanh nguyên nhân. Quét bằng Defender offline kết hợp Malwarebytes/AdwCleaner, gỡ mục khởi động lạ và dọn máy. Cài lại hay nâng cấp phần cứng là không cần thiết.'
    },

    /* ===== KHÔNG VÀO ĐƯỢC WINDOWS ===== */
    {
      id: 'nb_order', fam: 'noboot', dev: 'pc', name: 'Báo "Reboot and Select proper Boot device"', tag: 'Không vào Windows', price: 120000, diff: 0.6,
      say: ['Máy báo Reboot and Select proper Boot device, không vào được Windows!', 'Mình cắm USB cài Windows rồi rút ra, giờ máy không bật được nữa...'],
      find: {
        ask: '!Khách kể: hôm qua cắm USB cài Windows thử rồi rút ra; từ đó máy báo "Reboot and Select proper Boot device".',
        bios_drive: 'BIOS vẫn nhận ổ SSD đầy đủ, đúng dung lượng.',
        boot_order: '!Boot order: USB đứng đầu; mục Windows Boot Manager bị xếp cuối danh sách.',
        smart: 'CrystalDiskInfo: Tình trạng Tốt.'
      },
      key: ['ask', 'bios_drive', 'boot_order'],
      cause: 'Thứ tự khởi động (Boot order) sai', fix: 'fix_boot_order', alt: ['clean_install', 'rebuild_bcd'],
      why: 'BIOS vẫn nhận ổ nghĩa là phần cứng ổn. Báo lỗi ngay sau khi cắm USB cài Windows gợi ý thứ tự khởi động bị đổi. Vào BIOS kiểm tra Boot order và chế độ UEFI, đặt Windows Boot Manager lên đầu. Đừng vội cài lại Windows khi chưa kiểm tra những thứ đơn giản này.'
    },
    {
      id: 'nb_bcd', fam: 'noboot', dev: 'pc', name: 'Báo "Boot configuration data is missing" sau mất điện', tag: 'Không vào Windows', price: 350000, diff: 1.0,
      say: ['Mất điện xong máy báo Boot configuration data is missing!', 'Máy báo lỗi 0xc000000f, không vào Windows được...'],
      find: {
        ask: '!Khách kể: máy đang chạy thì mất điện; bật lại báo "Boot configuration data is missing" (0xc000000f).',
        bios_drive: 'BIOS nhận ổ đầy đủ.',
        boot_order: 'Boot order đúng, Windows Boot Manager đứng đầu.',
        smart: 'CrystalDiskInfo: Tình trạng Tốt (98%).',
        startup_repair: '!Startup Repair: "Không thể sửa chữa máy tính của bạn".',
        bootrec: '!bootrec /scanos tìm thấy Windows; /rebuildbcd tái tạo BCD thành công. Máy vào lại Windows, dữ liệu còn nguyên.'
      },
      key: ['ask', 'bios_drive', 'boot_order', 'startup_repair', 'bootrec'],
      cause: 'Bộ nạp khởi động (BCD) bị hỏng', fix: 'rebuild_bcd', alt: ['clean_install', 'replace_ssd'],
      why: 'Ổ được nhận, boot order đúng, SMART tốt: phần cứng ổn. Thông báo cho thấy BCD hỏng sau lần tắt đột ngột. Thử Startup Repair trước, nếu không được thì dùng Command Prompt trong WinRE: bootrec /scanos, /fixmbr, /fixboot, /rebuildbcd. Cách này giữ nguyên dữ liệu; cài lại Windows hay thay ổ là quá tay.'
    },
    {
      id: 'nb_cable', fam: 'noboot', dev: 'pc', name: 'Báo "No boot device" sau khi di chuyển máy', tag: 'Không vào Windows', price: 200000, diff: 0.8,
      say: ['Máy báo No boot device sau khi mình khiêng nhà!', 'Chuyển nhà xong bật máy không thấy Windows đâu...'],
      find: {
        ask: '!Khách kể: máy vừa được vận chuyển sang nhà mới; bật lên báo "No boot device".',
        bios_drive: '!BIOS không thấy ổ SATA nào (danh sách ổ trống).',
        drive_seat: '!Cáp SATA lỏng ở đầu ổ đĩa. Cắm chặt: BIOS nhận ổ và vào Windows bình thường.',
        boot_order: 'Boot order đúng nhưng không có thiết bị khởi động nào được liệt kê.',
        smart: 'Không đọc được SMART khi BIOS chưa nhận ổ.'
      },
      key: ['ask', 'esd', 'bios_drive', 'drive_seat'],
      cause: 'Cáp SATA/khe M.2 tiếp xúc kém sau khi di chuyển', fix: 'replace_sata', alt: ['replace_ssd', 'fix_boot_order'],
      why: 'Nếu BIOS không thấy ổ thì chưa nên nói chuyện cài lại hay sửa Windows. Máy vừa bị di chuyển thì kiểm tra tiếp xúc đầu tiên: rút cắm lại cáp SATA/NVMe và khe M.2, thử cáp khác (nhớ ESD). BIOS nhận ổ lại là xong, không phải thay ổ.'
    },
    {
      id: 'nb_windows', fam: 'noboot', dev: 'pc', name: 'Windows treo logo, tự sửa lỗi mãi không xong', tag: 'Không vào Windows', price: 600000, diff: 1.2, backup: true,
      say: ['Windows treo logo xoay vòng, tự sửa lỗi mãi không xong!', 'Sau khi cập nhật, máy chỉ thấy vòng tròn quay, trong máy có file công việc!'],
      find: {
        ask: '!Khách kể: sau khi cập nhật Windows, máy treo ở logo và vòng lặp "Preparing Automatic Repair"; trong máy có nhiều file công việc chưa sao lưu.',
        bios_drive: 'BIOS nhận ổ đầy đủ.',
        smart: 'CrystalDiskInfo: Tình trạng Tốt (97%): ổ không hỏng, lỗi nằm ở hệ điều hành.',
        startup_repair: '!Startup Repair thất bại, rơi vào vòng lặp tự sửa.',
        bootrec: '!bootrec chạy xong nhưng Windows vẫn không vào được: hệ thống đã hỏng nặng sau bản cập nhật lỗi.',
        backup: '!Đã chép toàn bộ dữ liệu của khách qua môi trường WinPE/USB sang ổ ngoài: dữ liệu an toàn.'
      },
      key: ['ask', 'bios_drive', 'smart', 'startup_repair', 'bootrec', 'backup'],
      cause: 'Windows hỏng nặng, cần cài lại', fix: 'clean_install', alt: ['replace_ssd', 'rebuild_bcd'],
      why: 'Đi từ dễ đến khó: BIOS và SMART xác nhận phần cứng ổn, Startup Repair và bootrec đã thử mà không cứu được. Chỉ khi đó mới cài lại Windows. Nhưng nguyên tắc vàng: SAO LƯU DỮ LIỆU của khách (qua WinPE/USB hoặc tháo ổ copy) TRƯỚC khi cài lại, vì cài sạch sẽ xoá phân vùng. Cài lại mà chưa sao lưu là mất dữ liệu khách.'
    },

    /* ===== MẤT DỮ LIỆU ===== */
    {
      id: 'data_deleted', fam: 'data', dev: 'pc', name: 'Lỡ xóa nhầm thư mục ảnh (Shift+Delete)', tag: 'Mất dữ liệu', price: 480000, diff: 1.0,
      say: ['Mình lỡ Shift+Delete thư mục ảnh du lịch rồi, cứu giúp mình với!', 'Xóa nhầm cả thư mục ảnh, thùng rác cũng không có...'],
      find: {
        ask: '!Khách kể: lỡ xóa thư mục ảnh bằng Shift+Delete; sau đó vẫn dùng máy bình thường, còn tải thêm phim vào ổ. (Khuyên: ngừng ghi dữ liệu mới lên ổ này ngay.)',
        smart: 'CrystalDiskInfo: Tình trạng Tốt, ổ khỏe, không có sector hỏng.',
        clone_img: '!Đã clone toàn bộ ổ ra file ảnh trên ổ khác: hoàn tất, 0 lỗi đọc. Từ giờ thao tác trên bản clone.',
        recov_scan: '!Quét phục hồi trên bản clone: tìm lại được phần lớn ảnh (mất tên file gốc, một số bị ghi đè do khách tải thêm phim).',
        drive_noise: 'Ổ quay êm, không có tiếng click hay cọ.'
      },
      key: ['ask', 'smart', 'clone_img', 'recov_scan'],
      cause: 'Xóa logic: dữ liệu còn trên ổ nhưng bị đánh dấu trống', fix: 'recover_clone', alt: ['send_lab', 'replace_ssd'],
      why: 'Xóa nhầm file (kể cả Shift+Delete) là mất dữ liệu logic: nội dung còn nằm trên ổ đến khi bị ghi đè. Việc đầu tiên là DỪNG GHI dữ liệu mới lên ổ đó. Nếu ổ khỏe thì clone ổ ra file ảnh và chạy phần mềm phục hồi trên bản clone, không chạy trực tiếp trên ổ gốc. Không cần gửi lab hay thay ổ.'
    },
    {
      id: 'data_clicking', fam: 'data', dev: 'pc', name: 'HDD kêu "tách tách", không nhận ổ', tag: 'Mất dữ liệu', price: 780000, diff: 1.4, clk: true,
      say: ['Ổ cứng kêu tách tách rồi không nhận, trong đó có ảnh cưới của mình!', 'Ổ cứng ngoài kêu lạch cạch, cắm vào máy không thấy gì...'],
      find: {
        ask: '!Khách kể: HDD ngoài kêu "tách tách" đều đều rồi không nhận; khách đã cắm thử nhiều lần với nhiều máy khác nhau; bên trong có ảnh cưới.',
        drive_noise: '!Ổ phát tiếng click đều (đầu đọc không đọc được dữ liệu). Cần NGẮT ĐIỆN NGAY, không cắm thêm.',
        smart: '!Không đọc được SMART: ổ không phản hồi.',
        bios_drive: '!BIOS không nhận ổ / nhận sai dung lượng (0 GB).',
        other_pc: '!Gắn vào dock/máy khác: vẫn không nhận, tiếng click tiếp tục.',
        clone_img: '!Không clone được: ổ không phản hồi, càng chạy càng gây hại.',
        recov_scan: '!Không quét được: ổ không phản hồi.'
      },
      key: ['ask', 'drive_noise'],
      cause: 'Hỏng cơ học đầu đọc của HDD', fix: 'send_lab', alt: ['recover_clone', 'replace_ssd'],
      why: 'Tiếng click đều ("click of death") là đầu đọc HDD hỏng cơ học, không phải lỗi phần mềm. Mỗi lần cấp điện có thể làm xước đĩa từ và mất vĩnh viễn dữ liệu. Chuẩn xử lý: nghe một lần để xác định, ngắt điện, KHÔNG cắm thử nhiều lần, không chạy phần mềm phục hồi; gửi phòng lab cứu dữ liệu có clean room. Phần mềm chỉ dùng cho lỗi logic.'
    },
    {
      id: 'data_raw', fam: 'data', dev: 'pc', name: 'Ổ D báo "You need to format the disk" (RAW)', tag: 'Mất dữ liệu', price: 520000, diff: 1.1,
      say: ['Ổ D của mình báo phải format mới dùng được, trong đó có bao nhiêu là dữ liệu!', 'Ổ D tự dưng thành RAW, mở không được...'],
      find: {
        ask: '!Khách kể: ổ D chứa dữ liệu học tập; hôm nay Windows báo "You need to format the disk" và Disk Management thấy phân vùng RAW. Khách chưa format.',
        smart: 'CrystalDiskInfo: Tình trạng Tốt (99%): ổ khỏe, đây là lỗi logic.',
        bios_drive: 'BIOS/Windows nhận ổ đầy đủ, đúng dung lượng.',
        clone_img: '!Đã clone toàn bộ ổ ra file ảnh: hoàn tất, 0 lỗi đọc. Thao tác trên bản clone.',
        recov_scan: '!TestDisk (chạy trên bản clone): tìm thấy phân vùng NTFS cũ và cấu trúc thư mục còn nguyên.'
      },
      key: ['ask', 'smart', 'clone_img', 'recov_scan'],
      cause: 'Mất bảng phân vùng / hỏng hệ thống tệp (lỗi logic)', fix: 'repartition', alt: ['recover_clone', 'send_lab'],
      why: 'Ổ khỏe (SMART tốt) mà báo RAW là hỏng bảng phân vùng/hệ thống tệp: lỗi logic. Tuyệt đối đừng format. Clone ổ trước, rồi dùng TestDisk trên bản clone để khôi phục bảng phân vùng: giữ nguyên tên file và cấu trúc thư mục, tốt hơn việc quét file thô (mất tên file). Không cần gửi lab.'
    },

    /* ===== MẠNG ===== */
    {
      id: 'net_driver', fam: 'net', dev: 'lap', name: 'Laptop mất Wi-Fi sau khi cập nhật Windows', tag: 'Mất Wi-Fi', price: 200000, diff: 0.7,
      say: ['Wi-Fi laptop biến mất sau khi Windows cập nhật!', 'Máy không thấy Wi-Fi nào cả, điện thoại thì vẫn vào được...'],
      find: {
        ask: '!Khách kể: sau khi Windows cập nhật hôm qua, biểu tượng Wi-Fi biến mất; điện thoại cùng nhà vẫn vào mạng bình thường.',
        router: 'Khởi động lại modem không thay đổi; điện thoại và thiết bị khác vẫn vào mạng bình thường: modem tốt.',
        wifi_dev: '!Device Manager: adapter Wi-Fi có dấu chấm than (Code 10), driver bị lỗi sau cập nhật.',
        ping: '!Không có IP hợp lệ (169.254.x.x), không ping ra ngoài được.'
      },
      key: ['ask', 'router', 'wifi_dev'],
      cause: 'Driver card Wi-Fi lỗi sau cập nhật', fix: 'reset_net', alt: ['restart_router', 'replace_lan'],
      why: 'Thiết bị khác cùng mạng vẫn vào được nghĩa là modem và đường truyền tốt: lỗi nằm ở máy. Device Manager hiện adapter Wi-Fi lỗi (Code 10) ngay sau cập nhật chỉ ra driver. Cài lại driver Wi-Fi bản phù hợp và reset ngăn xếp mạng (netsh winsock reset). Đổi modem hay cáp là không liên quan.'
    },
    {
      id: 'net_router', fam: 'net', dev: 'pc', name: 'Wi-Fi nhà rớt mạng mỗi vài phút, thiết bị nào cũng bị', tag: 'Rớt mạng', price: 250000, diff: 0.8,
      say: ['Wi-Fi nhà mình rớt mạng mỗi vài phút, ai cũng bị!', 'Điện thoại, laptop đều rớt mạng cùng lúc, mình tưởng máy tính hỏng...'],
      find: {
        ask: '!Khách kể: nhà dùng modem nhà mạng 6 năm; mọi thiết bị rớt mạng cùng lúc, thường vào buổi tối.',
        router: '!Thiết bị khác cũng rớt cùng lúc; modem rất nóng, đèn Internet chớp đỏ mỗi lần rớt.',
        ping: '!Khi rớt, ping 8.8.8.8 timeout trên mọi thiết bị: vấn đề ở modem/đường truyền chứ không ở máy tính.',
        wifi_dev: 'Adapter Wi-Fi của máy hoạt động bình thường.'
      },
      key: ['ask', 'router', 'ping'],
      cause: 'Modem/router quá nóng, nghẽn kênh Wi-Fi', fix: 'restart_router', alt: ['reset_net', 'replace_lan'],
      why: 'Khi mọi thiết bị đều rớt mạng cùng lúc, đừng sửa máy tính: lỗi ở modem hoặc đường truyền. Modem cũ nóng, đèn Internet chớp đỏ khi rớt cho thấy thiết bị quá tải/quá nhiệt. Đặt nơi thoáng mát, khởi động lại, đổi kênh Wi-Fi/DNS và cập nhật firmware; nếu vẫn lỗi thì liên hệ nhà mạng. Cài lại driver máy tính là việc thừa.'
    },
    {
      id: 'net_lan', fam: 'net', dev: 'pc', name: 'Máy bàn báo "Network cable unplugged" lúc có lúc không', tag: 'Rớt mạng LAN', price: 100000, diff: 0.6,
      say: ['Máy bàn cắm dây mạng mà báo cáp chưa cắm, lúc có lúc không!', 'Mạng dây rớt chập chờn, động vào dây là mất...'],
      find: {
        ask: 'Khách kể: dây LAN bị ghế đè lên nhiều lần; mạng rớt chập chờn, động vào dây là mất.',
        lan: '!Thử cáp LAN khác: ổn định. Đầu RJ45 của cáp cũ gãy lẫy, dây bị gập.',
        ping: 'Khi cáp tốt, có IP hợp lệ và ping bình thường.',
        router: 'Modem tốt, thiết bị khác vẫn vào mạng bình thường.'
      },
      key: ['ask', 'lan'],
      cause: 'Cáp LAN / đầu RJ45 hỏng', fix: 'replace_lan', alt: ['reset_net', 'restart_router'],
      why: 'Thử cáp LAN khác là phép thử rẻ nhất. Cáp mới ổn định nghĩa là cáp cũ hỏng (đầu RJ45 gãy lẫy, dây bị gập). Bấm lại đầu RJ45 hoặc thay cáp. Không cần cài lại driver hay động đến modem.'
    },

    /* ===== ÂM THANH / USB ===== */
    {
      id: 'sound_none', fam: 'sound', dev: 'pc', name: 'Máy bỗng không có tiếng', tag: 'Không có tiếng', price: 100000, diff: 0.6,
      say: ['Máy mình bỗng không có tiếng, loa vẫn bật mà!', 'Cắm tai nghe cũng im, mình tưởng hỏng loa rồi...'],
      find: {
        ask: 'Khách kể: sáng nay cắm lại màn hình xong là mất tiếng; loa và tai nghe không có tiếng.',
        audio_set: '!Sound Settings: thiết bị phát mặc định bị chuyển sang HDMI (màn hình); loa và tai nghe không được chọn.',
        audio_drv: 'Driver Realtek bình thường; dịch vụ Windows Audio đang chạy.',
        usb_port: 'Cổng USB hoạt động bình thường.'
      },
      key: ['ask', 'audio_set'],
      cause: 'Sai thiết bị phát mặc định', fix: 'fix_audio', alt: ['replace_board', 'reset_net'],
      why: 'Không có tiếng thường không phải do phần cứng hỏng. Mở Sound Settings xem thiết bị phát mặc định có đúng không: sau khi cắm lại màn hình, Windows có thể chuyển sang HDMI. Chọn lại loa/tai nghe là xong. Chỉ cài lại driver khi thiết bị không hiện hoặc có lỗi.'
    },
    {
      id: 'usb_front', fam: 'usb', dev: 'pc', name: 'Cổng USB mặt trước không nhận gì', tag: 'USB không nhận', price: 150000, diff: 0.7,
      say: ['Cổng USB mặt trước case không nhận gì, cổng sau thì bình thường!', 'Mình cắm chuột phím vào phía trước đều không sáng đèn...'],
      find: {
        ask: 'Khách kể: máy mới được vệ sinh tuần trước; từ đó cổng USB phía trước không nhận, cổng phía sau vẫn bình thường.',
        usb_port: '!Thiết bị nhận bình thường ở cổng sau, không nhận ở các cổng trước.',
        seat: '!Cáp USB header của case bị rút khỏi mainboard khi vệ sinh. Cắm lại đúng vị trí: cổng trước hoạt động.'
      },
      key: ['ask', 'usb_port', 'esd', 'seat'],
      cause: 'Cáp USB front-panel bị rút / lỏng khỏi mainboard', fix: 'fix_usb', alt: ['replace_board', 'reset_net'],
      why: 'Cổng sau (gắn thẳng vào main) tốt còn cổng trước không là dấu hiệu lỗi ở đường dây nối từ case. Vì máy vừa được vệ sinh, nghĩ ngay đến cáp USB header bị rút. Nhớ ESD khi mở máy. Cắm lại đúng header (có chốt định vị) là xong; thay main là lãng phí.'
    },

    /* ===== PIN, BÀN PHÍM, MÀN HÌNH ===== */
    {
      id: 'lap_battery', fam: 'battery', dev: 'lap', name: 'Laptop rút sạc là tắt, báo "plugged in, not charging"', tag: 'Pin chai', price: 450000, diff: 0.9,
      say: ['Laptop rút sạc là tắt trong vòng 20 phút!', 'Thỉnh thoảng báo "plugged in, not charging", pin tụt rất nhanh...'],
      find: {
        ask: '!Khách kể: laptop 4 năm tuổi, dùng pin chỉ được khoảng 20 phút; thỉnh thoảng báo "plugged in, not charging".',
        charger_try: 'Sạc khác cho kết quả giống: adapter tốt, máy nhận sạc.',
        dc_jack: 'Giắc DC tốt, sạc cắm chắc.',
        bat_report: '!powercfg /batteryreport: Design Capacity 50.000 mWh, Full Charge Capacity 17.900 mWh (còn 36%), Cycle Count 880.',
        temps: 'Nhiệt độ bình thường.'
      },
      key: ['ask', 'charger_try', 'bat_report'],
      cause: 'Pin laptop đã chai (hao mòn)', fix: 'replace_battery', alt: ['replace_charger', 'drain_power'],
      why: 'Thử sạc khác để loại trừ adapter, rồi chạy powercfg /batteryreport để xem độ chai thật sự: so Full Charge Capacity với Design Capacity (ở đây còn 36% sau 880 chu kỳ). Pin chai thì thay pin chính hãng. Đổi sạc hay xả điện không giúp được vì pin đã hết dung lượng.'
    },
    {
      id: 'lap_kb', fam: 'keyboard', dev: 'lap', name: 'Vài phím laptop không gõ được sau khi đổ nước', tag: 'Bàn phím hỏng', price: 420000, diff: 1.0,
      say: ['Mình lỡ đổ nước trà lên laptop, giờ vài phím không gõ được!', 'Đổ nước lên bàn phím xong một số phím liệt hẳn...'],
      find: {
        ask: '!Khách kể: đổ nước trà lên bàn phím cách đây hai ngày; vài phím liệt. (Nếu máy từng bị vào nước: tắt ngay, đừng bật lại.)',
        inspect: '!Vết ố nâu dưới các phím hỏng; còn hơi ẩm ở khe phím.',
        kb_ext: '!Bàn phím ngoài hoạt động tốt: lỗi nằm ở bàn phím laptop chứ không phải Windows.',
        kb_flex: '!Cáp flex bàn phím bị oxy hóa ở chân; mạch phím bị ăn mòn do nước trà.',
        safe_mode: 'Safe Mode: các phím liệt vẫn liệt, không phải do phần mềm.'
      },
      key: ['ask', 'inspect', 'kb_ext', 'esd', 'kb_flex'],
      cause: 'Mạch/cáp flex bàn phím bị ăn mòn do chất lỏng', fix: 'replace_keyboard', alt: ['reset_net', 'rollback_driver'],
      why: 'Khi laptop bị đổ nước: tắt máy và tháo pin ngay, không bật lại. Bàn phím ngoài chạy tốt chứng tỏ không phải lỗi phần mềm. Mở máy (ESD!), kiểm tra cáp flex và mạch bàn phím thấy ăn mòn: vệ sinh mạch và thay bàn phím. Đừng cài lại driver hay Windows vì lỗi là phần cứng.'
    },
    {
      id: 'flick_driver', fam: 'flicker', dev: 'pc', name: 'Màn hình nhấp nháy sau khi cập nhật driver card', tag: 'Màn hình nhấp nháy', price: 220000, diff: 0.8,
      say: ['Màn hình nhấp nháy từ sau khi mình cập nhật driver card đồ họa!', 'Màn hình cứ chớp chớp mà vào BIOS thì bình thường...'],
      find: {
        ask: '!Khách kể: màn hình bắt đầu nhấp nháy ngay sau khi cập nhật driver card đồ họa; vào BIOS thì hình ảnh bình thường.',
        mon_cable: 'Đổi cáp và đổi màn hình khác: vẫn nhấp nháy y hệt, vậy không phải cáp hay màn hình.',
        safe_mode: '!Vào Safe Mode (driver cơ bản của Windows): không còn nhấp nháy: lỗi driver đồ họa.',
        driver_rb: '!Gỡ sạch bằng DDU và cài driver ổn định: hết nhấp nháy.'
      },
      key: ['ask', 'mon_cable', 'safe_mode', 'driver_rb'],
      cause: 'Driver đồ họa lỗi', fix: 'rollback_driver', alt: ['replace_gpu', 'fix_cable_monitor'],
      why: 'Hình bình thường trong BIOS và Safe Mode nhưng nhấp nháy khi dùng driver đầy đủ là dấu hiệu rõ của driver. Đổi cáp/màn hình khác đã loại trừ phần cứng ngoại vi. Gỡ sạch bằng DDU rồi cài bản driver ổn định. Thay card đồ họa là quá sớm.'
    },
    {
      id: 'flick_hinge', fam: 'flicker', dev: 'lap', name: 'Màn hình laptop nhấp nháy khi xoay nắp', tag: 'Màn hình nhấp nháy', price: 480000, diff: 1.1,
      say: ['Màn hình laptop chớp chớp, nghiêng nắp một chút là hết hoặc nặng thêm!', 'Mở nắp rộng thì màn hình nhấp nháy, gập lại thì ổn...'],
      find: {
        ask: '!Khách kể: màn hình nhấp nháy tuỳ góc mở nắp; máy hay phải mở đóng nắp nhiều lần mỗi ngày.',
        ext_mon: '!Màn hình ngoài hiển thị hoàn toàn bình thường: card đồ họa và driver tốt.',
        hinge: '!Xoay nắp: hình nhấp nháy theo góc mở; ở một góc nhất định hình ổn định lại.',
        safe_mode: 'Safe Mode vẫn nhấp nháy giống thường: không phải lỗi driver.',
        lcd_flex: '!Cáp flex màn hình bị mòn lớp vỏ ngay vị trí bản lề, chân đồng lộ ra.'
      },
      key: ['ask', 'ext_mon', 'hinge', 'esd', 'lcd_flex'],
      cause: 'Cáp flex màn hình mòn tại bản lề', fix: 'replace_lcd_cable', alt: ['rollback_driver', 'replace_panel'],
      why: 'Nhấp nháy thay đổi theo góc mở nắp là bằng chứng của cáp flex bị mòn ở bản lề. Màn hình ngoài bình thường loại trừ card/driver; Safe Mode vẫn lỗi loại trừ phần mềm. Thay cáp flex màn hình rẻ hơn thay nguyên tấm màn hình.'
    },

    /* ===== VIRUS ===== */
    {
      id: 'virus_ads', fam: 'virus', dev: 'pc', name: 'Trình duyệt tự mở trang quảng cáo', tag: 'Dính virus', price: 330000, diff: 0.9,
      say: ['Máy cứ hiện quảng cáo lạ, trình duyệt tự mở trang web!', 'Hình như máy mình bị virus, trang chủ bị đổi mất tiêu...'],
      find: {
        ask: '!Khách kể: trang chủ trình duyệt bị đổi, tự mở trang casino/quảng cáo; mới cài vài phần mềm miễn phí gần đây.',
        taskmgr: 'Task Manager: CPU 35% khi nhàn rỗi, vài tiến trình trình duyệt chạy ngầm.',
        malware: '!AdwCleaner + Malwarebytes: 14 mối đe dọa (adware, PUP, extension độc hại).',
        startup: 'Có mục khởi động lạ do phần mềm miễn phí cài kèm.'
      },
      key: ['ask', 'taskmgr', 'malware'],
      cause: 'Adware / phần mềm không mong muốn (PUP)', fix: 'remove_virus', alt: ['clean_install', 'disable_startup'],
      why: 'Quảng cáo và trang chủ bị đổi thường do adware/PUP cài kèm phần mềm miễn phí. Quét bằng AdwCleaner và Malwarebytes, gỡ extension lạ, dọn mục khởi động. Không cần cài lại Windows (xoá sạch dữ liệu) khi quét dọn là đủ.'
    },
    {
      id: 'virus_ransom', fam: 'virus', dev: 'pc', name: 'File bị khóa đuôi lạ, có file đòi tiền chuộc', tag: 'Ransomware', price: 900000, diff: 1.4, backup: true,
      say: ['File ảnh và tài liệu của mình đổi đuôi lạ, có file đòi tiền Bitcoin!', 'Máy hiện thông báo đòi tiền chuộc, mở file nào cũng không được...'],
      find: {
        ask: '!Khách kể: file ảnh, tài liệu đổi đuôi ".locked", xuất hiện file "HOW_TO_DECRYPT.txt" đòi tiền Bitcoin; máy đang nối Wi-Fi nhà.',
        isolate: '!Đã rút cáp mạng và tắt Wi-Fi: máy được cô lập, ransomware không lan sang NAS/máy khác trong nhà.',
        id_ransom: '!ID Ransomware nhận dạng một họ ransomware cũ; chưa có công cụ giải mã công khai trên nomoreransom.org.',
        bk_check: '!Khách có bản sao lưu offline trên ổ ngoài (đã rút ra khỏi máy từ tuần trước), còn nguyên vẹn.',
        malware: 'Quét malware: phát hiện và cách ly tiến trình mã hóa, nhưng file đã bị khoá không giải được.',
        taskmgr: 'Có tiến trình lạ chạy nặng ổ đĩa (đang mã hoá).'
      },
      key: ['ask', 'isolate', 'id_ransom', 'bk_check'],
      cause: 'Nhiễm ransomware mã hóa dữ liệu', fix: 'isolate_ransom', alt: ['remove_virus', 'clean_install'],
      why: 'Khi nghi ransomware: CÔ LẬP NGAY (rút mạng, tắt Wi-Fi) để nó không lan, rồi nhận dạng họ mã độc (ID Ransomware, nomoreransom.org) xem có công cụ giải mã không. Không khuyên khách trả tiền vì không đảm bảo lấy lại dữ liệu. Cách an toàn là dọn sạch máy rồi khôi phục từ bản sao lưu offline (quy tắc 3-2-1). Quét virus hay cài lại ngay mà không cô lập, không kiểm tra bản sao lưu có thể làm mất dữ liệu cuối cùng.'
    }
  ];

  const byId = {};
  CASES.forEach((c) => { byId[c.id] = c; });

  /* sanity check (console only) so a typo in new content is visible while authoring */
  CASES.forEach((c) => {
    const fam = FAMILIES[c.fam];
    if (!fam) console.warn('repair case', c.id, 'unknown family', c.fam);
    if (!FIXES[c.fix]) console.warn('repair case', c.id, 'unknown fix', c.fix);
    (c.alt || []).forEach((a) => { if (!FIXES[a]) console.warn('repair case', c.id, 'unknown alt fix', a); });
    (c.key || []).forEach((k) => { if (!TESTS[k]) console.warn('repair case', c.id, 'unknown key test', k); else if (fam && fam.pool.indexOf(k) < 0) console.warn('repair case', c.id, 'key test not in pool', k); });
    Object.keys(c.find || {}).forEach((k) => { if (!TESTS[k]) console.warn('repair case', c.id, 'unknown find test', k); });
  });

  KG.data = KG.data || {};
  KG.data.REPAIR = { GROUPS, TESTS, FIXES, FAMILIES, CASES, byId, get: (id) => byId[id] };
})();
