/** Cases 1–41 */
export const CASES_A = [
  {
    id: 'flt_mac_flexgate_16', fam: 'flicker', dev: 'lap', brand: 'Apple', model: 'MacBook Pro 13 2016 A1708 A1706',
    name: 'MacBook Pro 13" 2016: viền sáng stage-light, tắt đèn nền khi mở nắp', tag: 'Flexgate', price: 650000, diff: 1.1,
    say: ['Màn hình MacBook cứ mở rộng là tối đen, đóng lại gần thì có hình!', 'Dưới đáy màn hình có vệt sáng như đèn sân khấu, càng mở nắp càng tối...'],
    find: {
      ask: '!Khách kể: MacBook Pro 13 inch 2016 Touch Bar; khoảng 90° màn hình tắt đèn nền; soi đèn pin vẫn thấy hình mờ.',
      flexgate_angle: '!Mở chậm: dưới 40° đèn nền ổn; quá 40° backlight tắt hẳn — dấu hiệu flexgate.',
      ext_mon: 'Màn hình ngoài USB-C bình thường.',
      hinge: 'Góc nắp quyết định backlight, không phải driver.'
    },
    key: ['ask', 'flexgate_angle', 'ext_mon'],
    cause: 'Cáp flex backlight quá ngắn, gãy mỏi (flexgate) — gắn trong cụm màn', fix: 'replace_display_asm',
    alt: ['replace_lcd_cable', 'replace_panel'],
    why: 'Flexgate trên MBP 13" 2016: cáp backlight bị kéo căng mỗi lần mở nắp, thường gãy trước. Flashlight test còn hình chứng tỏ panel sống, chỉ mất đèn nền. Apple chỉ hỗ trợ một số serial; ngoài chương trình phải thay cụm màn hoặc sửa flex cấp component — không chỉ đổi cáp rời.'
  },
  {
    id: 'flt_mac_flexgate_late', fam: 'flicker', dev: 'lap', brand: 'Apple', model: 'MacBook Pro 15 2017 A1707',
    name: 'MacBook Pro 15" 2017: stage-light, Apple báo thay cả màn $600+', tag: 'Flexgate', price: 720000, diff: 1.2,
    say: ['Apple bảo phải thay nguyên màn hình, giá quá cao!', 'Viền dưới màn hình sáng lạ, mở nắp rộng là đen...'],
    find: {
      ask: '!Khách kể: MBP 15" 2017, Apple Store báo thay display assembly; triệu chứng giống flexgate.',
      flexgate_angle: '!Đèn nền mất khi mở quá khoảng 40°, viền dưới có vệt sáng stage-light.',
      hinge: 'Mở đóng làm thay đổi đèn nền rõ rệt.'
    },
    key: ['ask', 'flexgate_angle', 'hinge'],
    cause: 'Cáp flex backlight Touch Bar era gãy (flexgate, không trong chương trình miễn phí)', fix: 'flexgate_micro',
    alt: ['replace_display_asm', 'replace_panel'],
    why: 'Cùng thiết kế flex ngắn với đời 2016; 15" và 2017 không thuộc chương trình miễn phí. Shop có thể nối dài/replace flex thay vì cả màn. Đừng thay logic board hay pin khi chỉ mất backlight theo góc nắp.'
  },
  {
    id: 'flt_mac_butterfly', fam: 'keyboard', dev: 'lap', brand: 'Apple', model: 'MacBook Pro 13 2018 A1989 butterfly',
    name: 'MacBook butterfly: phím lặp, kẹt, Spacebar chết', tag: 'Bàn phím butterfly', price: 580000, diff: 1.0,
    say: ['Gõ chữ bị lặp lại liên tục, phím Spacebar không ăn!', 'Bàn phím MacBook mỏng, có phím kẹt như dính keo...'],
    find: {
      ask: '!Khách kể: MBP 2018 keyboard butterfly; phím lặp ký tự, Spacebar đôi khi không nhận.',
      butterfly_keytest: '!Sau xịt khí nén tại 75°: vẫn còn phím E lặp và Spacebar chết; bàn phím ngoài USB gõ bình thường.',
      kb_ext: 'Bàn phím USB hoạt động tốt — lỗi phần cứng bàn phím máy.'
    },
    key: ['ask', 'butterfly_keytest', 'kb_ext'],
    cause: 'Cơ chế butterfly kẹt bụi / hỏng (top case trên đời Intel)', fix: 'replace_topcase',
    alt: ['replace_keyboard', 'clean_fan'],
    why: 'Butterfly siêu mỏng dễ kẹt hạt bụi; chương trình miễn phí đã kết thúc. Intel 2016–2019 thường phải thay top case. Vệ sinh khí nén là bước đầu nhưng phím Spacebar không nên bật nắp tự ý. Không phải lỗi macOS.'
  },
  {
    id: 'flt_mac_batt_1pct', fam: 'battery', dev: 'lap', brand: 'Apple', model: 'MacBook Pro 15 2017',
    name: 'MacBook báo 1% pin, Service Recommended, không lên trên 1%', tag: 'Pin Mac', price: 520000, diff: 0.9,
    say: ['MacBook cứ báo 1% pin mãi, không sạc lên được!', 'Battery Health báo Service Recommended dù máy còn mới dùng...'],
    find: {
      ask: '!Khách kể: MBP 2016/2017; pin kẹt 1%, System Information báo Service Recommended.',
      bat_report: '!Dung lượng đầy thấp bất thường; pin không tăng dù cắm sạc cả đêm.',
      charger_try: 'Sạc chính hãng, cổng USB-C khác: vẫn 1%.'
    },
    key: ['ask', 'bat_report', 'charger_try'],
    cause: 'Lỗi pin theo chương trình Apple (cell/PMIC báo Service Recommended)', fix: 'replace_battery',
    alt: ['replace_charger', 'replace_board'],
    why: 'Apple từng có chương trình thay pin miễn phí cho triệu chứng 1% + Service Recommended. Chẩn đoán bằng Battery Health, không phải adapter 5V. Thay pin/top case (Intel) là hướng đúng, không cài lại macOS.'
  },
  {
    id: 'flt_dell_adapter_id', fam: 'battery', dev: 'lap', brand: 'Dell', model: 'Latitude 7480 Inspiron 7569',
    name: 'Dell báo AC adapter cannot be determined, sạc chậm', tag: 'Sạc Dell ID', price: 280000, diff: 0.8,
    say: ['Laptop Dell báo không nhận sạc, máy chạy rất chậm khi cắm điện!', 'Cắm sạc mà BIOS báo Unknown adapter, wiggle đầu sạc thì nhảy wattage...'],
    find: {
      ask: '!Khách kể: sạc Dell 90W; BIOS F2 báo AC Adapter Unknown; CPU bị giới hạn khi cắm sạc.',
      adapter_id_pin: '!Vào BIOS: AC Adapter = Unknown. Lắc đầu jack: trường nhảy Unknown ↔ 90W — chân ID/data lỏng.',
      charger_try: '!Sạc Dell chính hãng khác trên máy: nhận đủ 90W. Sạc khách lên máy khác: cũng Unknown — lỗi sạc hoặc chân tâm.',
      dc_jack: 'Giắc barrel không cháy; nhưng chân tâm data có thể lỏng.'
    },
    key: ['ask', 'adapter_id_pin', 'charger_try'],
    cause: 'Chân ID 1-wire (DS250x) trên adapter hoặc DC jack hỏng/lỏng', fix: 'clone_id_adapter',
    alt: ['replace_dcjack', 'replace_board'],
    why: 'Dell đọc wattage qua chân tâm data, không phải 19,5V. Unknown + throttle là đặc trưng. Cross-test tách adapter vs jack. Thay sạc chính hãng hoặc jack; không bypass được pin ID. Không thay pin laptop.'
  },
  {
    id: 'flt_dell_bios_corrupt', fam: 'nodisp', dev: 'lap', brand: 'Dell', model: 'XPS 15 9570',
    name: 'Dell XPS: cập nhật BIOS xong fan quay, màn đen, nháy LED 3-6', tag: 'BIOS Dell', price: 120000, diff: 0.7,
    say: ['Cập nhật BIOS Dell xong máy không lên hình, fan quay ào ào!', 'Đèn LED nháy 3 lần rồi 6 lần, màn hình đen...'],
    find: {
      ask: '!Khách kể: cập nhật BIOS qua Windows bị mất điện; giờ không POST, LED pattern 3,6.',
      dbg_led: '!LED nháy 3,6 theo Dell: BIOS corrupt.',
      ext_mon: 'Không có hình.',
      bios_recovery_usb: '!Giữ Ctrl+Esc cắm AC: vào BIOS Recovery, chọn Recover từ USB recovery đúng service tag.'
    },
    key: ['ask', 'bios_recovery_usb', 'drain'],
    cause: 'BIOS/UEFI hỏng do cập nhật gián đoạn (cần BIOS Recovery Dell)', fix: 'dell_bios_usb',
    alt: ['recover_bios', 'replace_board'],
    why: 'Dell document BIOS Recovery Ctrl+Esc + USB ≥2GB với file đúng tag. LED 3,6 là corrupt BIOS, không phải RAM. Không thay màn hình hay pin. BitLocker có thể khóa sau recovery — nhắc khách.'
  },
  {
    id: 'flt_xps_swollen_9560', fam: 'battery', dev: 'lap', brand: 'Dell', model: 'XPS 15 9560 6GTPY',
    name: 'XPS 15 9560: trackpad không bấm được, đáy máy cong', tag: 'Pin phồng', price: 480000, diff: 0.9,
    say: ['Trackpad XPS không click được, đáy laptop cong lên!', 'Mình sợ pin cháy, máy vẫn lên nhưng nút chuột cứng...'],
    find: {
      ask: '!Khách kể: XPS 15 9560, trackpad cao, click cứng; dùng 4 năm.',
      swollen_batt_vis: '!Tháo nắp: pack 97Wh phồng, đẩy trackpad lên. Một cell bung rõ.',
      inspect: '!Dell khuyến cáo không dùng pin phồng; không xiên hay uốn pack.',
      bat_report: 'Báo cáo pin vẫn có dung lượng — không tin % khi đã phồng bằng mắt.'
    },
    key: ['ask', 'esd', 'swollen_batt_vis'],
    cause: 'Pin lithium phồng (swollen) đẩy trackpad và vỏ máy', fix: 'replace_battery',
    alt: ['replace_panel', 'replace_board'],
    why: 'Swollen battery XPS 9560 là case kinh điển: trackpad hỏng cơ học do pin, không do trackpad. Xả pin (chạy hết), thay pack chính hãng, không ráp lại pin cũ. Bat report có thể vẫn “Good”.'
  },
  {
    id: 'flt_xps_swollen_13', fam: 'battery', dev: 'lap', brand: 'Dell', model: 'XPS 13 9360',
    name: 'XPS 13: trackpad lệch, vỏ nhô lên do pin phồng', tag: 'Pin phồng', price: 420000, diff: 0.85,
    say: ['XPS 13 của mình trackpad lõm lệch, vỏ nhô nhẹ bên trái!', 'Ấn trackpad không có tiếng click trái...'],
    find: {
      swollen_batt_vis: '!Pin 56Wh phồng nhẹ, ép trackpad. Visual là tiêu chuẩn vàng.',
      bat_report: 'Vẫn báo healthy trong BIOS — mâu thuẫn với phồng vật lý.',
      inspect: 'Không mùi khét nhưng cần thay gấp.'
    },
    key: ['ask', 'swollen_batt_vis', 'bat_report'],
    cause: 'Pin XPS 13 phồng làm biến dạng top case', fix: 'replace_battery',
    alt: ['replace_panel', 'drain_power'],
    why: 'Notebookcheck/Dell: pin phồng đẩy trackpad. Thay pin → trackpad về bình thường. Không thay trackpad riêng trước khi tháo pin.'
  },
  {
    id: 'flt_xps_coil_whine', fam: 'noise', dev: 'lap', brand: 'Dell', model: 'XPS 15 9570',
    name: 'XPS 15 9570: rít cao khi cuộn trang, nhẹ hơn khi rút sạc', tag: 'Coil whine', price: 0, diff: 0.6,
    say: ['Laptop Dell kêu rít cao khi lướt web, rút sạc là hết!', 'Tiếng huýt bên trái bàn phím, khó chịu khi làm việc...'],
    find: {
      coil_whine: '!Tiếng rít đổi theo FPS cuộn Chrome/Word; rút AC gần như hết. BIOS 1.7 có thể tái phát theo Notebookcheck.',
      charger_try: 'Thử adapter khác: vẫn có tiếng trên AC.',
      temps: 'Nhiệt CPU/GPU bình thường, không throttle.'
    },
    key: ['ask', 'coil_whine', 'charger_try'],
    cause: 'Coil whine mạch nguồn/VRM (thiết kế board, BIOS có thể giảm nhẹ)', fix: 'rollback_bios',
    alt: ['replace_board', 'replace_charger'],
    why: 'Dell BIOS 1.3.1 từng mitigate coil whine 9570. Đây không phải quạt hay ổ cứng. Thay board thường không hết hẳn. Hạ/ nâng BIOS theo tài liệu hoặc chấp nhận — không thay GPU.'
  },
  {
    id: 'flt_xps_throttle_9500', fam: 'slow', dev: 'lap', brand: 'Dell', model: 'XPS 15 9500',
    name: 'XPS 15 9500: game được 2 phút rồi tụt FPS sau BIOS mới', tag: 'Throttle BIOS', price: 0, diff: 0.75,
    say: ['Cập nhật BIOS xong game bị giậm FPS sau vài phút chơi!', 'CPU tụt còn 1.8 GHz dù quạt vẫn quay...'],
    find: {
      ask: '!Khách kể: BIOS 1.4.0; sau ~2 phút stress CPU còn ~1.8 GHz.',
      temps: '!Nhiệt chưa tới 100°C nhưng power limit tụt; Ultra Performance đã bật.',
      taskmgr: '!CPU % giảm khi power limit nhả. Cộng đồng báo rollback 1.3.1 giúp.'
    },
    key: ['ask', 'temps', 'taskmgr'],
    cause: 'BIOS 1.4.0 gây giới hạn công suất CPU bất thường (cộng đồng XPS 9500)', fix: 'rollback_bios',
    alt: ['repaste', 'replace_fan'],
    why: 'Đây là giới hạn firmware, không phải keo khô trong 2 phút đầu. So sánh BIOS version và hành vi stress. Rollback hoặc chờ bản fix Dell. Vệ sinh quạt không giải quyết power cap.'
  },
  {
    id: 'flt_dell_dock_wd19', fam: 'usb', dev: 'lap', brand: 'Dell', model: 'Latitude 7420 WD19TB',
    name: 'Dock Dell WD19: màn ngoài mất sau ngủ, USB chập chờn', tag: 'Dock Dell', price: 180000, diff: 0.85,
    say: ['Cắm dock Dell màn ngoài hay mất sau khi máy ngủ!', 'WD19 cứ phải rút cắm lại mới nhận HDMI...'],
    find: {
      ask: '!Khách kể: WD19TB + laptop Dell; sau sleep màn ngoài không lên, rút USB-C là lại được.',
      dock_fw: '!Firmware dock cũ; cập nhật Dell Dock Firmware + driver Thunderbolt: ổn định hơn.',
      drain: 'Rút dock 30s: tạm thời hết lỗi.',
      usb_port: 'Cổng USB-A trên dock đôi khi dropout cùng lúc HDMI.'
    },
    key: ['ask', 'dock_fw', 'usb_port'],
    cause: 'Firmware dock WD19/TB lỗi thời hoặc driver TB chưa đồng bộ', fix: 'update_dock_fw',
    alt: ['reset_net', 'replace_board'],
    why: 'Dell ghi nhận wake-from-sleep với WD19 cần cập nhật firmware dock và driver. Không thay màn laptop. Thử FW trước khi đổi dock/cáp.'
  },
  {
    id: 'flt_lat_dc_charge', fam: 'power', dev: 'lap', brand: 'Dell', model: 'Latitude 7480',
    name: 'Latitude: sạc chỉ vào khi giữ đầu jack', tag: 'DC jack', price: 320000, diff: 0.9,
    say: ['Cắm sạc Latitude phải giữ tay mới sạc, thả ra là mất điện!', 'Jack sạc có vẻ lỏng, đèn nhấp nháy...'],
    find: {
      dc_jack: '!Giắc DC lung lay, chân tâm và barrel có khe. Giữ đầu jack: máy sạc.',
      adapter_id_pin: 'Khi chập tay: BIOS nhận adapter; thả ra Unknown.',
      charger_try: 'Adapter tốt, lỗi tại jack máy.'
    },
    key: ['ask', 'dc_jack', 'charger_try'],
    cause: 'DC-in jack hỏng cơ học / hàn chân ID', fix: 'replace_dcjack',
    alt: ['replace_charger', 'replace_board'],
    why: 'Wiggle test = jack, không phải PSU brick. Dell ID line qua jack — lỏng gây Unknown và không sạc. Hàn/thay jack; adapter vẫn tốt.'
  },
  {
    id: 'flt_optiplex_caps', fam: 'power', dev: 'pc', brand: 'Dell', model: 'OptiPlex GX620 GX745',
    name: 'OptiPlex cũ: tự reset, đồng hồ sai, tụ phồng quanh CPU', tag: 'Tụ phồng', price: 450000, diff: 1.15,
    say: ['Máy Dell cũ cứ bật được một lúc rồi tắt, đồng hồ BIOS về 2007!', 'Trên main có mấy cái tụ nhô lên đỉnh...'],
    find: {
      cap_visual: '!Nhiều tụ điện phồng đỉnh gần khe CPU/RAM.',
      inspect: '!Có mùi khét nhẹ khi chạy lâu.',
      cmos: 'Xóa CMOS chỉ tạm — lại mất ngày giờ.',
      psu_tester: 'Nguồn ripple cao khi tải (tụ lọc kém).'
    },
    key: ['ask', 'inspect', 'esd', 'cap_visual'],
    cause: 'Tụ điện phồng trên mainboard (capacitor plague)', fix: 'replace_caps',
    alt: ['replace_board', 'replace_psu'],
    why: 'OptiPlex đời capacitor plague: tụ phồng → reset và thời gian sai. Thay tụ recap hoặc đổi main. Thay PSU alone không hết nếu tụ VRM main hỏng.'
  },
  {
    id: 'flt_optiplex_psu_bist', fam: 'power', dev: 'pc', brand: 'Dell', model: 'OptiPlex 7080',
    name: 'Dell máy bàn: không lên, test BIST nguồn báo lỗi', tag: 'PSU BIST', price: 380000, diff: 0.85,
    say: ['Máy Dell bàn bấm nút test trên nguồn đèn nháy đỏ!', 'Không lên nguồn, LED nguồn báo lỗi BIST...'],
    find: {
      psu_bist: '!Nhấn BIST trên PSU Dell: LED nhấp nháy, quạt giật rồi dừng — PSU fail self-test.',
      led: '!Không có 5VSB lên main.',
      psu_clip: 'Kẹp giấy cũng không quay quạt đều.'
    },
    key: ['ask', 'psu_bist', 'led'],
    cause: 'PSU Dell hỏng (BIST fail)', fix: 'replace_psu',
    alt: ['reseat_cables', 'replace_board'],
    why: 'Dell BIST là bước chuẩn trước khi đổi main. LED nháy + không 5VSB → thay PSU đúng watt OEM. Không thay RAM.'
  },
  {
    id: 'flt_hp_smartpin', fam: 'battery', dev: 'lap', brand: 'HP', model: 'HP Pavilion 15-da0xxx smart pin',
    name: 'HP báo adapter không hỗ trợ, đầu sạc xanh smart pin', tag: 'HP smart pin', price: 260000, diff: 0.75,
    say: ['Sạc HP mới mua máy không nhận, báo không đúng adapter!', 'Đầu sạc xanh mà laptop HP cứ báo lỗi smart pin...'],
    find: {
      hp_smartpin: '!BIOS/UEFI: adapter unsupported; đầu 4.5 mm smart pin không khớp mã HP.',
      charger_try: '!Sạc HP chính hãng cũ: máy sạc bình thường.',
      ask: 'Khách mua sạc generic 65W không smart pin.'
    },
    key: ['ask', 'hp_smartpin', 'charger_try'],
    cause: 'Adapter không smart pin HP / ID không hợp lệ', fix: 'clone_id_adapter',
    alt: ['replace_dcjack', 'replace_battery'],
    why: 'HP dùng smart pin giao tiếp — generic chỉ có nguồn. Cross-test chứng minh máy OK. Thay sạc HP đúng series; không thay pin.'
  },
  {
    id: 'flt_hp_surestart', fam: 'nodisp', dev: 'lap', brand: 'HP', model: 'HP EliteBook 840 G8',
    name: 'HP EliteBook: cập nhật BIOS lỗi, Caps Lock nháy, Sure Start sửa', tag: 'Sure Start', price: 90000, diff: 0.65,
    say: ['Cập nhật BIOS HP xong màn đen, đèn Caps Lock nháy loạn!', 'Máy EliteBook cứ khởi động lại, không vào Windows...'],
    find: {
      ask: '!Khách kể: BIOS update interrupted; màn đen, Caps Lock blink.',
      bios_recovery_usb: '!HP Sure Start (Automatic): cắm AC chờ 3–6 phút, máy tự flash backup BIOS.',
      drain: 'Ép tắt trong lúc Sure Start chạy: rủi ro gạch main.'
    },
    key: ['ask', 'bios_recovery_usb', 'drain'],
    cause: 'BIOS corrupt — Sure Start đang tự phục hồi từ bản sao cô lập', fix: 'hp_surestart_wait',
    alt: ['surestart_manual', 'replace_board'],
    why: 'HP Sure Start không cho recovery USB thủ công trên nhiều model — phải chờ automatic. Không tháo RAM. Manual recovery chỉ khi policy Manual (8 blink).'
  },
  {
    id: 'flt_hp_spectre_swollen', fam: 'battery', dev: 'lap', brand: 'HP', model: 'HP Spectre x360 15',
    name: 'Spectre x360: đáy cong, không đóng nắp phẳng', tag: 'Pin phồng', price: 500000, diff: 0.95,
    say: ['Laptop HP Spectre không đóng nắp khít, đáy cong!', 'Mình sợ pin cháy, máy nóng ở đáy...'],
    find: {
      swollen_batt_vis: '!Pin 4-cell phồng, đẩy vỏ nhôm.',
      inspect: 'Không rò acid nhưng pack phải thay ngay.',
      bat_report: 'Dung lượng còn 78% — không tin khi đã phồng.'
    },
    key: ['ask', 'swollen_batt_vis'],
    cause: 'Pin Spectre phồng (swollen)', fix: 'replace_battery',
    alt: ['replace_panel', 'repaste'],
    why: 'HP Spectre nhiều model 15" dính swollen. An toàn: ngừng sạc, thay pack. Không ép đóng nắp.'
  },
  {
    id: 'flt_hp_hinge_flicker', fam: 'flicker', dev: 'lap', brand: 'HP', model: 'HP Envy x360 15',
    name: 'Envy x360: màn nhấp nháy khi gập mở', tag: 'Cáp eDP', price: 380000, diff: 1.0,
    say: ['Màn HP cứ gập một tí là nhấp nháy hoặc tối người!', 'Góc màn khoảng 90 độ thì hình ổn định...'],
    find: {
      hinge_stress: '!Nhấp nháy/ blackout đúng góc bản lề, không đổi trên màn hình ngoài.',
      hinge: 'Đúng pattern eDP wear tại hinge.',
      ext_mon: 'HDMI ổn định 100%.'
    },
    key: ['ask', 'hinge_stress', 'ext_mon'],
    cause: 'Cáp eDP mòn tại bản lề (flicker theo góc nắp)', fix: 'replace_lcd_cable',
    alt: ['replace_panel', 'rollback_driver'],
    why: 'HP hinge eDP: external OK + angle-dependent = cáp LCD, không GPU. Thay cáp eDP hoặc panel nếu cáp gắn liền.'
  },
  {
    id: 'flt_hp_elitebook_pwr', fam: 'power', dev: 'lap', brand: 'HP', model: 'HP EliteBook 8470p',
    name: 'EliteBook cũ: không lên, Caps/Scroll Lock nháy', tag: 'Không nguồn', price: 350000, diff: 1.0,
    say: ['EliteBook bấm nguồn không lên, đèn Caps nháy!', 'Nút nguồn đôi khi phải bấm nhiều lần...'],
    find: {
      ask: '!Khách kể: 8470p; không POST; Caps/Scroll blink.',
      dc_jack: 'Jack DC có vết cháy nhẹ.',
      drain: '!Hard reset AC+pin: vẫn không lên.',
      charger_try: 'Sạc OEM OK voltage.'
    },
    key: ['ask', 'charger_try', 'dc_jack'],
    cause: 'Mạch sạc / DC jack / nút nguồn lỗi trên đời EliteBook 84xx', fix: 'replace_dcjack',
    alt: ['replace_power_btn', 'replace_board'],
    why: 'Dòng 8470p nổi tiếng jack và power button. Blink codes khác BIOS corrupt. Đo sạc rồi thay jack/power path trước main.'
  },
  {
    id: 'flt_hp_omen_heat', fam: 'heat', dev: 'lap', brand: 'HP', model: 'HP Omen 16 2023',
    name: 'Omen 16: chơi game quạt gầm, FPS tụt sau 10 phút', tag: 'Quá nhiệt', price: 320000, diff: 0.9,
    say: ['Laptop HP Omen chơi game nóng, quạt om sòm rồi giậm FPS!', 'Mới mua được 6 tháng mà đã throttle...'],
    find: {
      temps: '!HWiNFO: CPU 97°C, GPU hotspot 88°C sau 10 phút; power limit giảm.',
      dust: '!Bụi kín cửa gió và khe tản.',
      fan_rpm: 'RPM max nhưng nhiệt vẫn cao.'
    },
    key: ['ask', 'temps', 'dust'],
    cause: 'Bụi bám + cần vệ sinh và keo lại (thermal paste)', fix: 'repaste',
    alt: ['clean_fan', 'replace_fan'],
    why: 'Omen gaming cần vệ sinh định kỳ. Dust + paste factory → throttle. Repaste+clean trước khi đổi fan. Không đổi GPU.'
  },
  {
    id: 'flt_hp_probook_batt', fam: 'battery', dev: 'lap', brand: 'HP', model: 'HP ProBook 450 G7',
    name: 'ProBook báo No battery is detected', tag: 'Không nhận pin', price: 420000, diff: 0.9,
    say: ['HP ProBook cắm sạc chạy được nhưng báo không có pin!', 'Windows báo No battery is detected dù máy vừa dùng pin hôm qua...'],
    find: {
      bat_report: '!Không thấy pin trong báo cáo; BIOS cũng Not Detected.',
      drain: 'EC reset HP (Win+B drain): không hiện pin.',
      swollen_batt_vis: 'Pin không phồng; connector flex có vết oxy hóa nhẹ.'
    },
    key: ['ask', 'bat_report', 'swollen_batt_vis'],
    cause: 'Pin hỏng BMS hoặc cáp pin đứt (main không nhận pack)', fix: 'replace_battery',
    alt: ['replace_board', 'drain_power'],
    why: 'HP KB: No battery detected = pack missing/dead/connector. AC-only chạy vẫn OK. Thay pin FRU; không cài Windows.'
  },
  {
    id: 'flt_hp_caps_bios', fam: 'nodisp', dev: 'lap', brand: 'HP', model: 'HP Pavilion 15',
    name: 'HP laptop: Caps Lock nháy 2 sau update BIOS (không Sure Start)', price: 350000, diff: 1.0,
    tag: 'BIOS HP',
    say: ['Cập nhật BIOS HP xong đen màn, Caps Lock nháy hai cái!', 'Mất điện giữa chừng khi flash...'],
    find: {
      ask: '!Khách kể: Pavilion không có Sure Start; Caps 2 blink = corrupt BIOS per HP UEFI table.',
      bios_recovery_usb: '!Win+B (USB recovery HP) với file BIOS đúng + AC cắm.',
      ext_mon: 'Không hình.'
    },
    key: ['ask', 'bios_recovery_usb'],
    cause: 'BIOS hỏng do flash dở (recovery thủ công HP)', fix: 'recover_bios',
    alt: ['hp_surestart_wait', 'replace_board'],
    why: 'Khác Sure Start auto — Pavilion cần USB recovery. Caps 2 = corrupt, không phải RAM. recover_bios đúng quy trình HP.'
  },
  {
    id: 'flt_lenovo_tb_fw', fam: 'usb', dev: 'lap', brand: 'Lenovo', model: 'ThinkPad T480 X1 Carbon 6th',
    name: 'ThinkPad: USB-C dock chết, TB lỗi sau vài tháng', tag: 'Thunderbolt', price: 200000, diff: 0.95,
    say: ['ThinkPad không nhận dock, cổng USB-C sạc chập chờn!', 'Bật máy đôi khi kẹt logo Lenovo báo Thunderbolt error...'],
    find: {
      tb_nvm_ver: '!NVM Thunderbolt thấp hơn bảng ht508988 (T480 cần NVM FW 20).',
      ask: 'Triệu chứng khớp advisory Lenovo: dock missing, USB-C không sạc.',
      wifi_dev: 'Device Manager: Thunderbolt controller mất hoặc yellow bang.'
    },
    key: ['ask', 'tb_nvm_ver'],
    cause: 'Firmware/driver Thunderbolt lỗi thời (lỗi đã biết Lenovo)', fix: 'flash_tb_fw',
    alt: ['replace_board', 'reset_net'],
    why: 'Lenovo bắt buộc cài driver TRƯỚC rồi flash NVM đúng version. Không thay dock trước khi flash. Không phải do sleep (advisory không nói sleep).'
  },
  {
    id: 'flt_lenovo_conservation', fam: 'battery', dev: 'lap', brand: 'Lenovo', model: 'IdeaPad 5 14IAL7',
    name: 'IdeaPad chỉ sạc tới 60%, báo plugged in not charging', tag: 'Conservation Mode', price: 80000, diff: 0.5,
    say: ['Laptop Lenovo cắm sạc mãi 60%, không lên 100%!', 'Vantage bật cái gì đó conservation...'],
    find: {
      vantage_batt: '!Conservation Mode đang BẬT: giới hạn ~55–60%.',
      bat_report: 'Pin khỏe 94% design capacity — không chai.',
      charger_try: 'Sạc OK 65W.'
    },
    key: ['ask', 'vantage_batt', 'bat_report'],
    cause: 'Conservation Mode / ngưỡng pin (tính năng, không hỏng pin)', fix: 'disable_conservation',
    alt: ['replace_battery', 'replace_charger'],
    why: 'Lenovo ht103159: 60% + plugged in not charging thường là Conservation. Pin report khỏe → tắt mode, không thay pin.'
  },
  {
    id: 'flt_lenovo_batt_auth', fam: 'battery', dev: 'lap', brand: 'Lenovo', model: 'ThinkPad T450',
    name: 'ThinkPad báo pin không được hỗ trợ, pin zin thay mới', tag: 'Pin không auth', price: 380000, diff: 0.95,
    say: ['Thay pin mới cho ThinkPad mà báo unauthorized battery!', 'Màn hình đen cảnh báo battery not supported...'],
    find: {
      ask: '!Khách mua pin third-party không chip Lenovo; boot warning FRU.',
      bat_report: '!Pin nhận nhưng không sạc; status Not Supported.',
      vantage_batt: 'Không liên quan conservation.'
    },
    key: ['ask', 'bat_report'],
    cause: 'Pin không chính hãng Lenovo (EC từ chối sạc)', fix: 'replace_battery',
    alt: ['replace_board', 'disable_conservation'],
    why: 'T450 HMM: unauthorized pack không sạc. Cần FRU Lenovo hoặc patch EC nâng cao — shop thay pin zin. Không sửa Windows.'
  },
  {
    id: 'flt_lenovo_flex_hinge', fam: 'flicker', dev: 'lap', brand: 'Lenovo', model: 'IdeaPad Flex 5 14',
    name: 'Flex 5: nắp xoay làm sọc màn, bezel nứt', tag: 'Bản lề', price: 450000, diff: 1.05,
    say: ['Laptop 2-in-1 Lenovo xoay màn là bị sọc, bezel bên hỏng!', 'Bản lề kêu cạch khi gập...'],
    find: {
      hinge_stress: '!Sọc/ngắt hình khi xoay 360°, đặc biệt góc tablet.',
      hinge: 'Bản lề lõng, ốc tuột.',
      lcd_flex: 'Cáp qua bản lề có vết gấp.'
    },
    key: ['ask', 'hinge', 'hinge_stress'],
    cause: 'Cáp/bản lề Flex 5 lỏng, kéo cáp eDP', fix: 'replace_hinge_asm',
    alt: ['replace_lcd_cable', 'replace_panel'],
    why: 'IdeaPad Flex hay lỗi mount hinge → eDP. Sửa hinge + cáp trước panel. Không phải driver.'
  },
  {
    id: 'flt_lenovo_fn_lock', fam: 'keyboard', dev: 'lap', brand: 'Lenovo', model: 'IdeaPad 5 Ryzen',
    name: 'IdeaPad phím F không chạy, chỉ volume/brightness', tag: 'Fn Lock', price: 60000, diff: 0.4,
    say: ['Phím F1–F12 không vào game được, cứ tăng âm lượng!', 'Mình tắt hết Fn Lock rồi mà vẫn vậy...'],
    find: {
      ask: '!Khách cần F1-F12 mặc định cho game/dev; Fn+Esc chưa thử.',
      kb_ext: 'Bàn phím ngoài: phím F bình thường.',
      kb_flex: 'Phím vật lý không hỏng.'
    },
    key: ['ask', 'kb_ext'],
    cause: 'Hotkey Mode / Fn Lock đang bật (media keys ưu tiên)', fix: 'fn_hotkey_mode',
    alt: ['replace_keyboard', 'repair_sys'],
    why: 'Lenovo IdeaPad 5: Fn Lock (Fn+Esc) chuyển F1-F12 vs media. Không hỏng phím — cấu hình. Hướng dẫn BIOS/Lenovo Utility hoặc Fn+Esc.'
  },
  {
    id: 'flt_msi_b5m_drain', fam: 'battery', dev: 'lap', brand: 'MSI', model: 'Modern 14 B5M',
    name: 'MSI Modern 14 B5M: tắt máy vẫn tụt pin 3–5%/ngày', tag: 'Tụt pin', price: 150000, diff: 0.85,
    say: ['Modern 14 tắt hẳn mà tuần sau pin gần hết!', 'MSI support bảo reset EC nhưng vẫn tụt...'],
    find: {
      ask: '!Khách: Modern 14 B5M; shutdown đêm tụt ~5%; đã tắt Fast Startup.',
      bat_report: '!38 Wh design; full charge 88%.',
      fastboot_off: 'Fast Startup Windows đã off; Modern Standby vẫn có thể wake radio.',
      vantage_batt: 'Không áp dụng Lenovo; MSI: dùng Hibernate.'
    },
    key: ['ask', 'bat_report', 'fastboot_off'],
    cause: 'Modern Standby / EC chưa reset — pin tụt khi “tắt” (FAQ 4116 + user report)', fix: 'use_hibernate',
    alt: ['ec_reset_msi', 'replace_battery'],
    why: 'MSI FAQ 4116: sleep/connected standby ngốn pin; khuyên Hibernate. User B5M shutdown drain → EC reset + Shift shutdown + tắt USB wake. Chưa chứng minh hỏng pin nếu report còn 88%.'
  },
  {
    id: 'flt_msi_b5m_wifi', fam: 'net', dev: 'lap', brand: 'MSI', model: 'Modern 14 B5M MT7921K',
    name: 'Modern 14 B5M: Wi-Fi mất, phải restart mới thấy mạng', tag: 'Wi-Fi MTK', price: 280000, diff: 0.9,
    say: ['Wi-Fi laptop MSI cứ biến mất, tắt bật không có mạng!', 'Device Manager mất luôn card Wi-Fi...'],
    find: {
      ask: '!Modern 14 B5M MediaTek MT7921K; BT cùng dropout.',
      wifi_reseat: '!Card M.2 lỏng; cắm lại + anten chặt: ổn định 2 ngày test.',
      wifi_dev: 'Trước khi reseat: adapter biến mất, Code 10.'
    },
    key: ['ask', 'esd', 'wifi_reseat', 'wifi_dev'],
    cause: 'Card Wi-Fi M.2 lỏng hoặc MT7921K không ổn (cần reseat hoặc đổi Intel)', fix: 'replace_wifi_intel',
    alt: ['reset_net', 'reseat_m2'],
    why: 'Shop VN/itso khuyên Intel thay MTK nhưng reseat là bước đầu rẻ. Mất adapter = hardware/connector hơn driver. Đổi AX210 nếu reseat không đủ.'
  },
  {
    id: 'flt_msi_usbc_pd', fam: 'battery', dev: 'lap', brand: 'MSI', model: 'MSI Modern 14 H',
    name: 'Modern 14: sạc PD 65W USB-C không vào pin', tag: 'USB-C PD', price: 120000, diff: 0.55,
    say: ['Cắm sạc Type-C 65W không sạc được laptop MSI!', 'Trên web MSI ghi cổng Type-C không hỗ trợ sạc...'],
    find: {
      pd_negotiate: '!PD meter chỉ 5V — cổng Type-C này không PD charge theo spec MSI.',
      ask: 'Khách cắm vào cổng trái; manual yêu cầu 20V 45–100W ở cổng chỉ định.',
      charger_try: 'Sạc barrel OEM: sạc bình thường.'
    },
    key: ['ask', 'pd_negotiate', 'charger_try'],
    cause: 'Cắm sạc PD vào cổng không hỗ trợ charging (nhầm cổng)', fix: 'clean_usbc_port',
    alt: ['replace_charger', 'replace_dcjack'],
    why: 'MSI FAQ: không phải cổng Type-C nào cũng PD. Đọc spec I/O model — đúng cổng + 20V adapter. Không thay pin.'
  },
  {
    id: 'flt_rtx_4090_12vhpwr', fam: 'heat', dev: 'pc', brand: 'NVIDIA', model: 'GeForce RTX 4090 FE',
    name: 'RTX 4090: mùi khét gaming, đầu nối 12VHPWR cháy', tag: '12VHPWR', price: 150000, diff: 1.0,
    say: ['Build mới chơi game mùi nhựa cháy, PC tắt ngay!', 'Đầu cắm 16 pin card NVIDIA nóng và đen...'],
    find: {
      visual_12vhpwr: '!Khe còn gap 1–2 mm, nhựa nâu; cáp gập gắt ngay sau đầu nối.',
      inspect: '!Mùi khét tại đầu 12VHPWR GPU.',
      temps: 'GPU chưa load lâu đã shutdown.',
      psu_load: '+12V OK tại PSU; nóng tại plug.'
    },
    key: ['ask', 'inspect', 'visual_12vhpwr'],
    cause: 'Đầu nối 12VHPWR cắm chưa khớp hết / uốn cáp sai (NVIDIA advisory)', fix: 'reseat_12vhpwr',
    alt: ['replace_psu', 'replace_gpu'],
    why: 'NVIDIA + Gamers Nexus: hầu hết do plug không fully seated + bend stress. Khớp hẳn, 35 mm thẳng trước uốn. Đừng đổi GPU trước khi soi plug. RMA nếu chân header cháy.'
  },
  {
    id: 'flt_ryzen_ddr5_train', fam: 'nodisp', dev: 'pc', brand: 'AMD', model: 'Ryzen 9 7900 AM5 X670E',
    name: 'PC AM5 mới: đen màn 5 phút sau khi bật XMP', tag: 'DDR5 training', price: 0, diff: 0.6,
    say: ['Ráp máy AM5 bật lên đen thui 5–10 phút, tưởng hỏng!', 'Đèn DRAM sáng vàng, quạt quay mà không hình...'],
    find: {
      ddr5_train_wait: '!Chờ 8 phút cắm PSU: POST thành công, Q-code 15 / DRAM LED tắt.',
      dbg_led: '!DRAM LED sáng giai đoạn đầu.',
      ram_swap: 'RAM lắp A2/B2 đúng — không lỗi vật lý.'
    },
    key: ['ask', 'ddr5_train_wait', 'dbg_led'],
    cause: 'DDR5 memory training sau đổi RAM/EXPO (bình thường, cần chờ)', fix: 'wait_it_out',
    alt: ['reseat_ram', 'clear_cmos'],
    why: 'Crucial/ASUS: training 1–15 phút lần đầu sau EXPO. Không cắt nguồn giữa chừng. Nếu >20 phút mới xử lý RAM/BIOS.'
  },
  {
    id: 'flt_intel_vmin_bsod', fam: 'bsod', dev: 'pc', brand: 'Intel', model: 'Core i9-14900K',
    name: 'i9-14900K: game crash dần, BSOD Cinebench', tag: 'Vmin instability', price: 250000, diff: 1.15,
    say: ['CPU Intel mới mà game cứ crash, càng ngày càng tệ!', 'Cinebench được vài lần rồi màn xanh...'],
    find: {
      microcode_check: '!Microcode < 0x12B; BIOS cũ trước Aug 2024 patch.',
      stopcode: '!WHEA / instability under load.',
      oc_off: 'XMP on; Intel Default Settings chưa bật.',
      temps: 'Nhiệt không cao bất thường — lỗi về Vmin shift aging.'
    },
    key: ['ask', 'microcode_check', 'stopcode'],
    cause: 'CPU Intel 13/14 gen lỗi Vmin shift (cần microcode 0x12B+)', fix: 'apply_microcode',
    alt: ['replace_cpu', 'replace_board'],
    why: 'Intel Sep 2024: aging clock tree với voltage cao. Cập nhật BIOS/microcode 0x12B; Intel Default Settings. Không repaste nếu không nóng. CPU degraded có thể cần RMA.'
  },
  {
    id: 'flt_lga1700_frame', fam: 'heat', dev: 'pc', brand: 'Intel', model: 'Core i7-13700K LGA1700',
    name: 'LGA1700: CPU nóng lệch lõi, tản khít vẫn 90°C+', tag: 'Contact frame', price: 350000, diff: 1.0,
    say: ['CPU Intel 13 gen nóng khủng khiếp, lõi một nóng một mát!', 'Dùng tản xịn vẫn throttle...'],
    find: {
      contact_frame: '!Delta core 12°C; IHS cong nhẹ do ILM LGA1700.',
      paste: 'Keo tra lại vẫn nóng lệch.',
      temps: '!Package 92°C game; một vài core 100°C.'
    },
    key: ['ask', 'contact_frame', 'temps'],
    cause: 'ILM LGA1700 cong IHS — cần contact frame BCF', fix: 'install_contact_frame',
    alt: ['repaste', 'replace_cpu'],
    why: 'Tom\'s/Igor: BCF làm phẳng tiếp xúc, giảm delta core. Không phải paste xấu một mình. Lắp frame + repaste đúng torque.'
  },
  {
    id: 'flt_lga_bent_pins', fam: 'nodisp', dev: 'pc', brand: 'ASUS', model: 'Z790-P LGA1700',
    name: 'Lắp CPU Intel xong DRAM LED, mất một khe RAM', tag: 'Chân socket', price: 500000, diff: 1.2,
    say: ['Lắp CPU xong máy không lên, đèn RAM sáng mãi!', 'Có khe RAM không nhận thanh nào...'],
    find: {
      socket: '!Chân socket gần góc RAM bị bẹt/cong.',
      ram_swap: 'Thanh good trên khe A2; khe B1 dead mọi RAM.',
      dbg_led: 'DRAM LED sáng liên tục.'
    },
    key: ['ask', 'esd', 'socket', 'ram_swap'],
    cause: 'Chân LGA1700 cong khi lắp CPU sai lực', fix: 'straighten_pins',
    alt: ['replace_board', 'replace_cpu'],
    why: 'Missing channel / DRAM LED + visual pin damage = socket, không phải RAM. Nắn/warranty socket trước thay RAM.'
  },
  {
    id: 'flt_am4_cpu_pull', fam: 'nodisp', dev: 'pc', brand: 'AMD', model: 'Ryzen 5 5600X AM4 B450',
    name: 'AM4: CPU dính tản, chân cong sau khi tháo keo', tag: 'CPU kéo ra', price: 480000, diff: 1.15,
    say: ['Tháo tản nhiệt mà CPU bật ra theo, chân cong hết!', 'Máy không boot sau khi thay keo...'],
    find: {
      am4_cooler_rule: '!Khách nhấc tản thẳng không xoay — PGA pins bẹt.',
      socket: '!Nhiều chân PGA cong; CPU chưa khóa đúng sau khi lắp lại.',
      dbg_led: 'CPU LED sáng.'
    },
    key: ['ask', 'am4_cooler_rule', 'socket'],
    cause: 'CPU AM4 bị kéo khỏi socket khi tháo tản (chân PGA cong)', fix: 'reseat_cpu_pga',
    alt: ['replace_cpu', 'replace_board'],
    why: 'AM4 adhesive: xoay/làm nóng trước khi nhấc. Chân cong → nắn hoặc thay CPU. Tháo tản đúng quy trình phòng tránh.'
  },
  {
    id: 'flt_samsung_980_fw', fam: 'slow', dev: 'pc', brand: 'Samsung', model: '980 PRO 2TB FW 3B2QGXA7',
    name: '980 PRO báo SMART lỗi, health tụt sau firmware cũ', tag: 'SSD Samsung', price: 220000, diff: 1.0,
    backup: true,
    say: ['SSD Samsung báo Critical warning, sợ mất dữ liệu!', 'CrystalDiskInfo đỏ, firmware 3B2QGXA7...'],
    find: {
      ssd_fw_ver: '!Firmware 3B2QGXA7 — trước bản vá 5B2QGXA7.',
      smart: '!Media errors, Percentage Used tăng nhanh, spare thấp.',
      backup: 'Chưa sao lưu — khách cần gấp.'
    },
    key: ['ask', 'ssd_fw_ver', 'smart', 'backup'],
    cause: 'Firmware 980 Pro 3B2QGXA7 lỗi (cần update 5B2QGXA7+)', fix: 'update_ssd_fw',
    alt: ['replace_ssd', 'recover_clone'],
    why: 'Tom\'s/NAS: 3B2QGXA7 gây SMART 0E. Backup trước flash Magician. Không format nếu cần data.'
  },
  {
    id: 'flt_samsung_990_fw', fam: 'slow', dev: 'pc', brand: 'Samsung', model: '990 PRO 1TB FW 0B2QJXD7',
    name: '990 PRO health tụt 94% chỉ sau vài TB ghi', tag: 'SSD Samsung', price: 180000, diff: 0.85,
    say: ['SSD 990 Pro mới mà health còn 94%!', 'Magician báo % used nhảy bất thường...'],
    find: {
      ssd_fw_ver: '!FW 0B2QJXD7 — cần 1B2QJXD7+.',
      smart: '!Percentage Used không khớp TBW thực tế.',
      taskmgr: 'Máy vẫn nhanh, lo ngại SMART.'
    },
    key: ['ask', 'ssd_fw_ver', 'smart'],
    cause: 'Firmware 990 Pro báo sai health (bug đã có bản vá)', fix: 'update_ssd_fw',
    alt: ['replace_ssd', 'repair_sys'],
    why: 'Samsung Feb 2023: FW fix health anomaly. Update Magician, không thay SSD nếu flash OK.'
  },
  {
    id: 'flt_wd_hmb_bsod', fam: 'bsod', dev: 'pc', brand: 'WD', model: 'WD Black SN770 1TB Win11 24H2',
    name: 'SN770 BSOD KERNEL_DATA_INPAGE sau update Windows 11', tag: 'NVMe HMB', price: 200000, diff: 1.05,
    say: ['Update Windows 11 xong máy màn xanh liên tục!', 'Ổ WD SN770, BSOD khi vào desktop...'],
    find: {
      hmb_disable: '!Driver NVMe + HMB trigger bug trên 24H2 theo WD advisory.',
      stopcode: '!KERNEL_DATA_INPAGE / storage related.',
      smart: 'SMART tạm OK.',
      safe_mode: 'Safe Mode cũng BSOD.'
    },
    key: ['ask', 'stopcode', 'hmb_disable'],
    cause: 'Lỗi HMB driver NVMe WD trên Windows 11 24H2', fix: 'disable_hmb',
    alt: ['replace_ssd', 'rollback_driver'],
    why: 'WD SN770/SN580 family + 24H2: disable HMB hoặc firmware/driver WD đến khi patch. Không memtest đầu tiên.'
  },
  {
    id: 'flt_psu_event41', fam: 'power', dev: 'pc', brand: 'Generic', model: 'Core i7 RTX 3070 650W',
    name: 'Máy tắt ngay khi vào game, Event 41 không mã BSOD', tag: 'PSU yếu', price: 420000, diff: 1.05,
    say: ['Chơi game là PC tắt bụp như cúp điện!', 'Event Viewer báo Kernel-Power 41...'],
    find: {
      event41_log: '!Event 41 BugcheckCode 0 — tắt đột ngột khi GPU load.',
      psu_load: '!+12V tụt 11,2V khi GPU 250W.',
      psu_tester: 'Idle OK, load wall PSU nóng mùi.',
      temps: 'CPU/GPU temp chưa max đã tắt.'
    },
    key: ['ask', 'event41_log', 'psu_load'],
    cause: 'PSU không đủ/ lão hóa, sụt áp khi tải', fix: 'replace_psu',
    alt: ['reseat_cables', 'replace_gpu'],
    why: 'Event 41 + 0 = power loss/PSU. Đo rail under load trước khi đổi GPU. 650W borderline cho 3070 + spikes.'
  }
];