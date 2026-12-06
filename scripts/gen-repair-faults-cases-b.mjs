/** Cases 41–82 + FACT_KB */
export const CASES_B = [
  {
    id: 'flt_cmos_dead', fam: 'noboot', dev: 'pc', brand: 'Generic', model: 'Desktop CR2032',
    name: 'Máy bàn: mất ngày giờ, CMOS checksum error', tag: 'Pin CMOS', price: 80000, diff: 0.5,
    say: ['Máy bàn cứ mất giờ, vào BIOS báo checksum error!', 'Để vài ngày không cắm điện là hết giờ...'],
    find: {
      ask: '!Khách: PC để ổn định; mỗi lần bật lại clock về 2000.',
      cmos: '!Xóa CMOS không cứu — lại mất sau vài ngày.',
      inspect: 'Không tụ phồng main.'
    },
    key: ['ask', 'cmos'],
    cause: 'Pin CMOS CR2032 cạn (<2V)', fix: 'replace_cmos_battery',
    alt: ['clear_cmos', 'replace_board'],
    why: 'Checksum + mất giờ = pin 3V. Thay CR2032 rẻ; không thay main. rtc_bat on laptops same.'
  },
  {
    id: 'flt_bitlocker_bios', fam: 'noboot', dev: 'pc', brand: 'Dell', model: 'Latitude 5430 BitLocker',
    name: 'Sau cập nhật BIOS: màn xanh BitLocker recovery key', tag: 'BitLocker', price: 120000, diff: 0.85,
    say: ['Cập nhật BIOS xong máy đòi khóa dài BitLocker!', 'Mấy chục số, không vào Windows được...'],
    find: {
      bitlocker_key: '!Màn hình recovery key xanh; khách chưa suspend trước flash.',
      manage_bde: '!manage-bde: protector PCR thay đổi sau firmware.',
      bios_recovery_usb: 'BIOS đã flash thành công.'
    },
    key: ['ask', 'bitlocker_key', 'manage_bde'],
    cause: 'BitLocker kích hoạt recovery sau cập nhật BIOS/TPM PCR change', fix: 'bitlocker_recover',
    alt: ['bitlocker_suspend', 'clean_install'],
    why: 'Microsoft: suspend BitLocker trước firmware vendor. Nhập key 48 số từ account; sau đó suspend/resume để reseal. Không format.'
  },
  {
    id: 'flt_boot_c000021a', fam: 'noboot', dev: 'pc', brand: 'Microsoft', model: 'Windows 11 23H2',
    name: 'Windows boot loop 0xC000021A sau update', tag: 'Boot loop', price: 280000, diff: 1.1,
    say: ['Update Windows xong cứ khởi động lại hoài!', 'Mã lỗi 0xC000021A, Automatic Repair fail...'],
    find: {
      stopcode: '!0xC000021A WINLOGON_FATAL_ERROR.',
      ask: '!Sau cumulative update; winlogon/csrss crash.',
      sfc: '!WinRE sfc/DISM: file system corrupted.',
      uninstall_kb: 'Gỡ KB gần nhất từ WinRE: boot lại OK.'
    },
    key: ['ask', 'stopcode', 'uninstall_kb'],
    cause: 'File hệ thống hỏng sau update (winlogon/csrss)', fix: 'uninstall_quality_update',
    alt: ['repair_sys', 'clean_install'],
    why: 'MS Learn: 0xC000021A = critical process died. Uninstall bad KB hoặc offline DISM/sfc. clean_install mất app.'
  },
  {
    id: 'flt_fastboot_missing', fam: 'noboot', dev: 'pc', brand: 'Lenovo', model: 'Legion Tower',
    name: 'Boot device not found sau restart (Fast Startup)', tag: 'Fast Boot', price: 100000, diff: 0.65,
    say: ['Shut down Windows rồi bật báo không thấy ổ boot!', 'Restart thì vào bình thường...'],
    find: {
      fastboot_off: '!BIOS Fast Boot + Windows Fast Startup on: cold boot miss NVMe.',
      bios_drive: '!Cold boot: BIOS không liệt kê NVMe; warm restart OK.',
      boot_order: 'Order đúng khi warm.'
    },
    key: ['ask', 'fastboot_off', 'bios_drive'],
    cause: 'Fast Startup / Fast Boot khiến cold boot không init NVMe kịp', fix: 'disable_fast_startup',
    alt: ['fix_boot_order', 'reseat_m2'],
    why: 'Desktop entry 32: mismatch fast boot vs NVMe. Tắt cả hai; không thay SSD nếu warm boot OK.'
  },
  {
    id: 'flt_inaccessible_7b', fam: 'bsod', dev: 'pc', brand: 'Dell', model: 'Inspiron desktop RAID',
    name: 'BSOD INACCESSIBLE_BOOT_DEVICE sau đổi AHCI/RAID BIOS', tag: '0x7B', price: 180000, diff: 0.95,
    say: ['Đổi setting BIOS xong Windows xanh mã INACCESSIBLE BOOT!', 'Trước đó RAID On, giờ AHCI...'],
    find: {
      sata_ahci: '!BIOS đổi RAID→AHCI nhưng Windows cài dưới RST.',
      stopcode: '!0x7B boot driver mismatch.',
      bios_drive: 'Ổ vẫn nhận BIOS.'
    },
    key: ['ask', 'sata_ahci', 'stopcode'],
    cause: 'Chế độ storage BIOS không khớp lúc cài Windows', fix: 'enable_storage_mode',
    alt: ['repair_sys', 'clean_install'],
    why: 'MS/Dell: 0x7B after mode change. Đặt lại RAID hoặc boot-safe registry tweak cho AHCI — hoặc đơn giản revert BIOS mode.'
  },
  {
    id: 'flt_nvidia_tdr', fam: 'bsod', dev: 'pc', brand: 'NVIDIA', model: 'RTX 4070',
    name: 'Màn đen game, Event Display 4101 nvlddmkm', tag: 'TDR', price: 220000, diff: 0.95,
    say: ['Chơi game màn tối vài giây rồi hồi!', 'Event Viewer báo display driver crash...'],
    find: {
      stopcode: 'Không luôn BSOD — TDR reset.',
      minidump: '!nvlddmkm TDR delay.',
      driver_rb: '!Driver mới WHQL vừa cài.',
      temps: 'GPU 78°C — chưa throttle.'
    },
    key: ['ask', 'driver_rb', 'temps'],
    cause: 'Driver GPU mới lỗi / TDR timeout', fix: 'rollback_driver',
    alt: ['reset_oc', 'replace_gpu'],
    why: 'Event 4101 + nvlddmkm = driver/power. DDU rollback trước thay card. OC cũng gây TDR.'
  },
  {
    id: 'flt_aio_pump_dead', fam: 'heat', dev: 'pc', brand: 'Corsair', model: 'H100i RGB',
    name: 'AIO Corsair: CPU 100°C ngay, pump not detected', tag: 'AIO hỏng', price: 650000, diff: 1.05,
    say: ['Nước tản CPU tưởng chạy mà CPU 100 độ ngay!', 'BIOS báo CPU fan error dù là AIO...'],
    find: {
      pump: '!Ống AIO một bên nguội; không nghe bơm; RPM 0 trên header.',
      fan_rpm: 'Quạt rad quay; pump header 0.',
      temps: '!Idle 85°C+. '
    },
    key: ['ask', 'pump', 'temps'],
    cause: 'Bơm AIO không chạy (tản nước hỏng)', fix: 'replace_aio',
    alt: ['repaste', 'replace_fan'],
    why: 'Corsair H100i: pump dead = nước không tuần hoàn. Không repaste nếu ống lệch nhiệt. Thay AIO.'
  },
  {
    id: 'flt_ddr5_4dimm', fam: 'nodisp', dev: 'pc', brand: 'Gigabyte', model: 'Z790 4x32GB DDR5',
    name: '4 thanh DDR5 không boot ở EXPO', tag: 'DDR5 4 DIMM', price: 0, diff: 0.9,
    say: ['Cắm đủ 4 thanh 32GB là đen màn!', '2 thanh thì chạy EXPO, 4 thanh fail...'],
    find: {
      ram_swap: '!2 DIMM OK EXPO; 4 DIMM DRAM LED.',
      oc_off: '!Tắt EXPO 4 DIMM: boot OK JEDEC.',
      ddr5_train_wait: 'Chờ 15 phút EXPO 4 DIMM vẫn fail.'
    },
    key: ['ask', 'ram_swap', 'oc_off'],
    cause: 'Board/CPU không ổn định EXPO với 4 DIMM đầy (giới hạn IMC)', fix: 'reset_oc',
    alt: ['remove_extra_ram', 'flash_bios'],
    why: 'Entry 29 desktop: 4 DIMM DDR5 thường chạy JEDEC hoặc EXPO thấp. Không defective từng thanh nếu 2 OK.'
  },
  {
    id: 'flt_usb_header_wrong', fam: 'usb', dev: 'pc', brand: 'Generic', model: 'Custom ATX',
    name: 'USB mặt trước case chết, case mới', tag: 'USB header', price: 120000, diff: 0.75,
    say: ['Lắp case mới xong USB trước không nhận gì!', 'USB sau main vẫn chạy...'],
    find: {
      seat: '!Header USB3 cắm lệch 19-pin thiếu chân VCC.',
      usb_port: 'USB rear OK; front dead.',
      inspect: 'Không cháy nhẹ may mắn.'
    },
    key: ['ask', 'esd', 'seat', 'usb_port'],
    cause: 'Cắm nhầm/lệch USB 3.0 front header', fix: 'fix_usb',
    alt: ['replace_board', 'reseat_cables'],
    why: 'Entry 30: misaligned 19-pin kills front USB. Kiểm tra key pin; không thay chip USB.'
  },
  {
    id: 'flt_pcie_riser', fam: 'nodisp', dev: 'pc', brand: 'Generic', model: 'RTX 4080 vertical riser',
    name: 'Card đứng riser Gen3: artefact / không POST', tag: 'Riser PCIe', price: 350000, diff: 1.0,
    say: ['Lắp card đứng bằng dây riser là không lên hình!', 'Card cắm ngang thì bình thường...'],
    find: {
      gpu_swap: '!Riser Gen3 trên slot Gen5: errors.',
      mon_cable: 'Cáp tốt.',
      igpu: 'iGPU OK.'
    },
    key: ['ask', 'gpu_swap', 'igpu'],
    cause: 'Riser PCIe Gen3 không đủ băng thông / lỗi cho GPU Gen4+', fix: 'reseat_gpu',
    alt: ['replace_gpu', 'use_other_slot'],
    why: 'Entry 31: Gen3 riser + high-end GPU = instability. Riser Gen4 rated hoặc cắm ngang.'
  },
  {
    id: 'flt_rebar_black', fam: 'nodisp', dev: 'pc', brand: 'ASUS', model: 'B550 + RTX 3060',
    name: 'Bật Re-Size BAR xong đen màn', tag: 'ReBAR', price: 100000, diff: 0.7,
    say: ['Bật Resizable BAR trong BIOS xong không có hình!', 'Tắt trong BIOS khó vì không thấy...'],
    find: {
      cmos: '!Clear CMOS: lên hình; ReBAR was on.',
      gpu_swap: 'Card seated fine.',
      bios_ver: 'BIOS cũ trước ReBAR support.'
    },
    key: ['ask', 'cmos', 'gpu_swap'],
    cause: 'Resizable BAR không tương thích combo BIOS + GPU + driver', fix: 'disable_rebar',
    alt: ['rollback_driver', 'flash_bios'],
    why: 'Entry 33: black screen after ReBAR. Update BIOS+driver together or keep off. clear_cmos unbrick.'
  },
  {
    id: 'flt_hdd_click', fam: 'data', dev: 'pc', brand: 'WD', model: 'WD Blue 1TB HDD',
    name: 'Ổ cứng kêu click, không boot', tag: 'Ổ click', price: 750000, diff: 1.2,
    backup: true, clk: true,
    say: ['Máy kêu tách tách khi bật, không vào Windows!', 'Ổ cứng nghe như gõ kim loại...'],
    find: {
      drive_noise: '!Click-click rồi im hoặc spin down.',
      smart: '!Reallocated sectors cao.',
      bios_drive: 'BIOS đôi khi không thấy ổ.'
    },
    key: ['ask', 'drive_noise', 'smart', 'backup'],
    cause: 'HDD cơ học hỏng (click of death)', fix: 'replace_ssd',
    alt: ['send_lab', 'recover_clone'],
    why: 'Entry 34: click = mechanical fail. Backup once if spins; không power cycle lặp. Thay SSD + clone nếu kịp.'
  },
  {
    id: 'flt_seagate_bsy', fam: 'data', dev: 'pc', brand: 'Seagate', model: 'Barracuda ST3000DM001',
    name: 'Seagate 3TB 0 LBA / BSY không nhận', tag: 'Seagate firmware', price: 900000, diff: 1.3,
    backup: true, clk: true,
    say: ['Ổ Seagate 3TB biến mất, BIOS 0 MB!', 'Nghe quay nhưng không nhận dung lượng...'],
    find: {
      smart: '!SMART không đọc được.',
      other_pc: '0 LBA trên máy khác.',
      drive_noise: 'Motor quay, không click.'
    },
    key: ['ask', 'drive_noise', 'smart', 'other_pc'],
    cause: 'Firmware lock Seagate 7200.14 (BSY/0 LBA)', fix: 'send_lab',
    alt: ['replace_ssd', 'recover_clone'],
    why: 'Entry 36: ST3000DM001 known firmware bug — lab PCB swap/serial terminal. Không DIY format.'
  },
  {
    id: 'flt_realtek_lan', fam: 'net', dev: 'pc', brand: 'Realtek', model: 'RTL8125 2.5GbE',
    name: 'LAN 2.5G cứ rớt link vài giây', tag: 'LAN Realtek', price: 150000, diff: 0.8,
    say: ['Cáp mạng cứ đứt vài giây rồi lại!', 'Router ổn, máy khác không sao...'],
    find: {
      lan: 'Cáp mới vẫn drop.',
      ping: 'Mất gói khi link flaps.',
      wifi_dev: 'Wi-Fi OK — chỉ LAN onboard.'
    },
    key: ['ask', 'lan', 'ping'],
    cause: 'Driver Realtek 8125 lỗi / Green Ethernet', fix: 'reset_net',
    alt: ['replace_board', 'replace_lan'],
    why: 'Entry 20 desktop: RTL8125 drops — driver OEM hoặc tắt EEE/Green. Không thay router.'
  },
  {
    id: 'flt_realtek_audio', fam: 'sound', dev: 'pc', brand: 'Realtek', model: 'ALC1220 Windows 11',
    name: 'Loa rè crackling sau update Windows 11', tag: 'Âm thanh rè', price: 120000, diff: 0.7,
    say: ['Loa máy tính cứ rè rè như loa hỏng!', 'Mới update Windows 11 tuần trước...'],
    find: {
      audio_drv: '!Driver Realtek .Dolby enhancement on causes crackle.',
      audio_set: 'Default device đúng.',
      safe_mode: 'Safe mode audio clean.'
    },
    key: ['ask', 'audio_drv', 'audio_set'],
    cause: 'Driver/enhancement Realtek không tương thích Win11', fix: 'fix_audio',
    alt: ['rollback_driver', 'repair_sys'],
    why: 'MS support article: tắt enhancement, update driver hoặc generic HD Audio test.'
  },
  {
    id: 'flt_winre_kb_fail', fam: 'noboot', dev: 'pc', brand: 'Microsoft', model: 'Windows 10 22H2 KB5034441',
    name: 'Windows Update 0x80070643 WinRE partition', tag: 'WinRE', price: 160000, diff: 0.9,
    say: ['Update Windows fail 0x80070643 mãi không cài được!', 'Báo lỗi partition recovery...'],
    find: {
      winre_size: '!Recovery partition ~450MB, <250MB free for KB.',
      ask: 'KB5034441 January 2024 pattern.',
      smart: 'OS drive OK.'
    },
    key: ['ask', 'winre_size'],
    cause: 'Phân vùng WinRE quá nhỏ cho bản vá recovery', fix: 'extend_winre',
    alt: ['repair_sys', 'clean_install'],
    why: 'MS KB5035679: extend WinRE to ~750MB script. Không ignore security KB.'
  },
  {
    id: 'flt_rtx_vram_thermal', fam: 'heat', dev: 'pc', brand: 'NVIDIA', model: 'RTX 3080 FE GDDR6X',
    name: 'RTX 3080 artifact game, VRAM junction 110°C', tag: 'VRAM nóng', price: 380000, diff: 1.1,
    say: ['Chơi game hình lỗi sọc, card cực nóng!', 'Fan 100% mà vẫn artifact...'],
    find: {
      thermal_vram: '!VRAM junction 108–112°C; hotspot high.',
      temps: 'GPU core throttle after 5 min.',
      dust: 'Pad factory stiff.'
    },
    key: ['ask', 'thermal_vram', 'temps'],
    cause: 'Thermal pad VRAM GDDR6X khô/lệch', fix: 'repad_gpu',
    alt: ['replace_gpu_fan', 'replace_gpu'],
    why: 'Entry 27: 3080/3090 junction limits. Repad proper thickness; không chỉ clean fan.'
  },
  {
    id: 'flt_intel_oob_games', fam: 'bsod', dev: 'pc', brand: 'Intel', model: 'Core i9-13900K UE5',
    name: 'Game UE5 báo Out of video memory (Intel Raptor)', tag: 'Ooodle crash', price: 200000, diff: 0.95,
    say: ['Game Unreal mới báo hết VRAM dù card 16GB!', 'Chỉ game UE, game khác OK...'],
    find: {
      microcode_check: 'Microcode patched but OODLE compression issue.',
      driver_rb: 'GPU driver latest.',
      stopcode: 'Không BSOD — crash to desktop OOM message.'
    },
    key: ['ask', 'microcode_check', 'driver_rb'],
    cause: 'Lỗi Oodle/decompression UE + driver Intel/ NVIDIA combo (đã có patch game/BIOS)', fix: 'apply_microcode',
    alt: ['rollback_driver', 'reset_oc'],
    why: 'Entry 6: UE OOM on Raptor — update BIOS/microcode + game patch. Không thay GPU đầu tiên.'
  },
  {
    id: 'flt_wd_sn550_silent', fam: 'slow', dev: 'pc', brand: 'WD', model: 'WD Blue SN550 1TB',
    name: 'SN550 copy file lớn tụt 40MB/s', tag: 'SN550 NAND', price: 350000, diff: 0.85,
    say: ['SSD WD copy folder lớn chậm như HDD!', 'CrystalDiskMark sequential drop...'],
    find: {
      smart: 'SMART Good — không bad sector.',
      taskmgr: 'Disk 100% sustained write slow.',
      ssd_fw_ver: 'Firmware label không phải V2 — NAND die đổi 2021.'
    },
    key: ['ask', 'smart', 'taskmgr'],
    cause: 'SN550 đổi NAND không DRAM (sustained write chậm)', fix: 'upgrade_ssd',
    alt: ['replace_ssd', 'disable_startup'],
    why: 'Entry 14: silent NAND change — không lỗi SMART mà spec downgrade. Nâng SSD DRAM nếu cần performance.'
  },
  {
    id: 'flt_asus_zen_swollen', fam: 'battery', dev: 'lap', brand: 'ASUS', model: 'ZenBook UX310',
    name: 'ZenBook trackpad cao, pin phồng', tag: 'Pin phồng', price: 400000, diff: 0.9,
    say: ['ZenBook trackpad lồi, không nhấn được!', 'Đáy laptop cong...'],
    find: {
      swollen_batt_vis: '!Pin phồng đẩy trackpad UX310.',
      bat_report: '78% capacity.'
    },
    key: ['ask', 'swollen_batt_vis'],
    cause: 'Pin ZenBook phồng (A2)', fix: 'replace_battery',
    alt: ['replace_panel', 'drain_power'],
    why: 'ASUS A2 documented swollen UX310. Thay pin, không thay trackpad.'
  },
  {
    id: 'flt_asus_rog_lm', fam: 'heat', dev: 'lap', brand: 'ASUS', model: 'ROG Strix G15',
    name: 'ROG Strix nóng CPU, liquid metal không đều', tag: 'Liquid metal', price: 450000, diff: 1.1,
    say: ['Laptop ROG mới mà CPU 95 độ khi chơi!', 'Mới 8 tháng đã throttle...'],
    find: {
      paste: '!Mở tản: liquid metal tràn lệch, hotspot core.',
      temps: '!Core delta 18°C gaming.',
      dust: 'Bụi ít — factory LM issue.'
    },
    key: ['ask', 'esd', 'paste', 'temps'],
    cause: 'Liquid metal factory pump-out / spread kém', fix: 'repaste',
    alt: ['clean_fan', 'replace_fan'],
    why: 'ASUS A1: ROG LM pump-out. Clean + reapply (LM hoặc paste quality) trước đổi máy.'
  },
  {
    id: 'flt_asus_cpu_fan_err', fam: 'nodisp', dev: 'pc', brand: 'ASUS', model: 'PRIME B560M',
    name: 'ASUS báo CPU Fan Error, vòng lặp F1', tag: 'CPU fan error', price: 130000, diff: 0.75,
    say: ['Máy bàn ASUS cứ báo CPU Fan Error phải F1!', 'Quạt CPU quay mà vẫn báo...'],
    find: {
      fan_rpm: '!Header CPU_FAN 0 RPM dù quạt quay — cắm vào CHA_FAN.',
      fan_cable: 'Cắm nhầm header không CPU_FAN.',
      pump: 'AIO pump vào CPU_FAN cần PWM tach.'
    },
    key: ['ask', 'fan_rpm', 'fan_cable'],
    cause: 'Cáp quạt CPU cắm sai header (không RPM monitor)', fix: 'tie_cable',
    alt: ['replace_fan', 'flash_bios'],
    why: 'ASUS A6: Fan error loop = cable on wrong header or AIO pump not on CPU_FAN. Di chuyển cắm.'
  },
  {
    id: 'flt_asus_am5_burn', fam: 'nodisp', dev: 'pc', brand: 'ASUS', model: 'X670E + 7800X3D',
    name: '7800X3D chết socket sau bật EXPO', tag: 'X3D burn', price: 1200000, diff: 1.3,
    say: ['Bật EXPO xong máy chết hẳn, mùi khét!', 'CPU và socket đều có vết cháy...'],
    find: {
      socket: '!Pad CPU đen cháy góc; socket pin melt.',
      oc_off: 'EXPO caused high SoC pre-AGESA fix.',
      bios_ver: 'BIOS trước AGESA 1.0.0.7.'
    },
    key: ['ask', 'inspect', 'socket', 'bios_ver'],
    cause: 'SoC voltage quá cao khi EXPO (Ryzen 7000X3D burnout đời BIOS cũ)', fix: 'apply_microcode',
    alt: ['replace_cpu', 'replace_board'],
    why: 'AMD Apr 2023 AGESA cap SoC 1.3V. Burnt = RMA CPU/board. Preventive flash BIOS mới trước EXPO.'
  },
  {
    id: 'flt_acer_crisis', fam: 'nodisp', dev: 'lap', brand: 'Acer', model: 'Acer Nitro 5',
    name: 'Acer đen màn sau flash BIOS lỗi', tag: 'Crisis recovery', price: 140000, diff: 0.8,
    say: ['Update BIOS Acer xong không lên nguồn!', 'Đèn nguồn sáng mà màn đen...'],
    find: {
      bios_recovery_usb: '!Fn+Esc + USB FAT32 đúng tên .ROM: LED blink 3 min recovery.',
      drain: 'Pin 25%+ AC cắm.',
      ext_mon: 'No image until recovery done.'
    },
    key: ['ask', 'bios_recovery_usb', 'drain'],
    cause: 'BIOS corrupt — cần Acer Crisis Recovery USB', fix: 'recover_bios',
    alt: ['wait_it_out', 'replace_board'],
    why: 'Acer crisis procedure official. Exact ROM name. Không tháo RAM trong recovery.'
  },
  {
    id: 'flt_asus_b450_5000', fam: 'nodisp', dev: 'pc', brand: 'ASUS', model: 'TUF B450-PLUS II',
    name: 'Ryzen 5600 trên B450 không POST', tag: 'BIOS cũ', price: 180000, diff: 0.85,
    say: ['Nâng CPU Ryzen 5000 mà máy không lên!', 'Fan quay không hình, BIOS cũ...'],
    find: {
      bios_ver: '!BIOS không support Zen3 — cần flash 5600 support.',
      ram_swap: 'RAM OK.',
      bench: 'Không POST để bench.'
    },
    key: ['ask', 'bios_ver', 'esd'],
    cause: 'BIOS B450 quá cũ không hỗ trợ Ryzen 5000', fix: 'flash_bios',
    alt: ['replace_cpu', 'replace_board'],
    why: 'ASUS A5: B450 needs BIOS update (maybe loan old CPU). flash_bios/Flashback.'
  },
  {
    id: 'flt_msi_gaming_batt', fam: 'battery', dev: 'lap', brand: 'MSI', model: 'MSI GF63 Thin',
    name: 'MSI gaming pin 0%, chỉ chạy sạc', tag: 'Pin MSI', price: 400000, diff: 0.9,
    say: ['Pin laptop MSI báo 0% nhưng cắm sạc vẫn dùng được!', 'Rút sạc là tắt ngay...'],
    find: {
      bat_report: '!0% worn; design vs full 22%.',
      charger_try: 'Adapter OK.',
      read_ind: 'Đèn pin nháy liên tục theo MSI manual.'
    },
    key: ['ask', 'bat_report', 'charger_try'],
    cause: 'Pin laptop chai nặng (0% / báo lỗi pin)', fix: 'replace_battery',
    alt: ['ec_reset_msi', 'replace_charger'],
    why: 'Như sig_msi_batt — nháy + 0% = replace pack. EC reset trước nếu báo cáo sai.'
  },
  {
    id: 'flt_msi_flash_btn', fam: 'nodisp', dev: 'pc', brand: 'MSI', model: 'MSI B550M PRO',
    name: 'MSI board không POST sau đổi CPU, cần Flash BIOS', tag: 'Flash BIOS', price: 150000, diff: 0.9,
    say: ['Đổi CPU mới main MSI đen màn!', 'Không khe RAM cũng không POST...'],
    find: {
      bios_ver: '!CPU mới không trong CPU support list BIOS hiện tại.',
      dbg_led: 'CPU LED.',
      cmos: 'Clear CMOS không đủ.'
    },
    key: ['ask', 'bios_ver', 'dbg_led'],
    cause: 'BIOS không nhận CPU mới (cần Flash BIOS Button USB)', fix: 'flash_bios',
    alt: ['replace_cpu', 'replace_board'],
    why: 'MSI M4: flash without CPU. USB FAT32 + nút Flash. Không thay main ngay.'
  },
  {
    id: 'flt_lenovo_legion_hinge', fam: 'flicker', dev: 'lap', brand: 'Lenovo', model: 'Legion 7i 2020',
    name: 'Legion 7i: màn sọc khi mở nắp, bản lề gãy', tag: 'Bản lề Legion', price: 520000, diff: 1.1,
    say: ['Legion gaming gập màn là sọc hình!', 'Bản lề hai bên lỏng lắc...'],
    find: {
      hinge_stress: '!Sọc theo góc nắp Legion 7i.',
      hinge: 'Mount hinge gãy theo L6 research.',
      lcd_flex: 'Cáp eDP stress.'
    },
    key: ['ask', 'hinge', 'hinge_stress'],
    cause: 'Cụm bản lề Legion 7i gãy mount, kéo cáp màn', fix: 'replace_hinge_asm',
    alt: ['replace_lcd_cable', 'replace_panel'],
    why: 'L6 documented hinge failure 7i 2020. Không nhầm GPU.'
  },
  {
    id: 'flt_lenovo_x1_screw', fam: 'battery', dev: 'lap', brand: 'Lenovo', model: 'ThinkPad X1 Carbon 5th',
    name: 'X1 Carbon nóng đáy, pin sạc lạ (recall screw)', tag: 'Recall screw', price: 0, diff: 0.7,
    say: ['X1 Carbon 5 đời 2017 đáy nóng, pin báo lỗi!', 'Nghe Lenovo có recall ốc...'],
    find: {
      ask: '!Khách nhận thư recall X1C5 unfastened screw.',
      swollen_batt_vis: 'Chưa phồng; nóng vùng pin.',
      inspect: '!Ốc không siết đủ có thể chạm cell.'
    },
    key: ['ask', 'inspect', 'swollen_batt_vis'],
    cause: 'Ốc pin chưa siết (chương trình recall Lenovo X1C5)', fix: 'replace_battery',
    alt: ['replace_board', 'drain_power'],
    why: 'L4: recall screw puncture risk — Lenovo service inspection. Có thể thay pin FRU preventive.'
  },
  {
    id: 'flt_startup_repair_loop', fam: 'noboot', dev: 'pc', brand: 'Microsoft', model: 'Windows 11',
    name: 'Automatic Repair loop không vào Windows', tag: 'Startup Repair', price: 220000, diff: 1.0,
    say: ['Máy cứ vào Automatic Repair rồi fail!', 'Startup Repair completed unsuccessfully...'],
    find: {
      startup_repair: '!Startup Repair không sửa được.',
      bootrec: '!bootrec /rebuildbcd fixed bootmgr.',
      smart: 'SSD SMART OK.',
      bitlocker_key: 'Không BitLocker.'
    },
    key: ['ask', 'startup_repair', 'bootrec'],
    cause: 'BCD/bootmgr hỏng (Startup Repair fail, bootrec fix)', fix: 'rebuild_bcd',
    alt: ['repair_sys', 'clean_install'],
    why: 'Noboot chain: repair fail → bootrec scan/rebuildBCD. Không thay SSD nếu SMART good.'
  },
  {
    id: 'flt_caps_gpu', fam: 'power', dev: 'pc', brand: 'Generic', model: 'GTX 1060 aftermarket',
    name: 'Card đồ họa tự tắt, tụ phồng trên VRM GPU', tag: 'Tụ GPU', price: 550000, diff: 1.15,
    say: ['Card rời chơi game là tắt, có mùi khét!', 'Nhìn card có mấy tụ nhô cao...'],
    find: {
      cap_visual: '!Tụ VRM GPU phồng.',
      temps: 'VRM hot before shutdown.',
      psu_tester: 'PSU OK.'
    },
    key: ['ask', 'cap_visual', 'temps'],
    cause: 'Tụ điện phồng trên card đồ họa', fix: 'replace_caps',
    alt: ['replace_gpu', 'replace_psu'],
    why: 'Entry 15 caps on GPU. Recap or replace card. PSU OK — đừng chỉ đổi nguồn.'
  },
  {
    id: 'flt_mbp_usbc_charge', fam: 'power', dev: 'lap', brand: 'Apple', model: 'MacBook Pro 2018 A1990',
    name: 'MacBook USB-C chỉ 5V không sạc 20V', tag: 'USB-C PD Mac', price: 550000, diff: 1.2,
    say: ['MacBook cắm sạc chỉ 5V, không lên 20V!', 'Một cổng USB-C còn chạy, cổng kia chết...'],
    find: {
      pd_negotiate: '!Meter 5V 0.4A — không negotiate 20V (CD3215 class issue).',
      charger_try: 'Sạc Apple good; cổng trái OK phải fail.',
      ask: 'Liquid spill history near USB-C.'
    },
    key: ['ask', 'pd_negotiate', 'charger_try'],
    cause: 'Controller USB-C / liquid damage giữ bus ở 5V (board-level)', fix: 'replace_board',
    alt: ['replace_charger', 'clean_usbc_port'],
    why: 'Apple entry 5: 5V stuck = CD3215/TI path. Shop microsolder hoặc board swap; không thay pin.'
  },
  {
    id: 'flt_dell_bitlocker_bio', fam: 'noboot', dev: 'lap', brand: 'Dell', model: 'Latitude 7330',
    name: 'Dell BIOS recovery xong hỏi BitLocker', tag: 'BitLocker', price: 100000, diff: 0.75,
    say: ['Recover BIOS Dell xong Windows đòi BitLocker!', 'Dell KB nói phải có key...'],
    find: {
      bitlocker_key: '!Recovery screen sau Dell BIOS recovery.',
      manage_bde: 'Protection on.',
      bios_recovery_usb: 'Recovery thành công.'
    },
    key: ['ask', 'bitlocker_key', 'manage_bde'],
    cause: 'PCR thay đổi sau BIOS recovery kích hoạt BitLocker recovery', fix: 'bitlocker_recover',
    alt: ['bitlocker_suspend', 'clean_install'],
    why: 'Dell recovery + BitLocker: plan suspend before recovery nếu có thể. Nhập key sau recovery.'
  },
  {
    id: 'flt_thinkpad_conservation_ec', fam: 'battery', dev: 'lap', brand: 'Lenovo', model: 'ThinkPad T14 Gen2',
    name: 'ThinkPad không sạc quá 80% dù tắt Conservation', tag: 'Ngưỡng pin', price: 100000, diff: 0.6,
    say: ['ThinkPad cắm sạc mãi 80%, không full!', 'Vantage threshold đã off vẫn vậy...'],
    find: {
      vantage_batt: 'Custom threshold start 55 stop 80 was on — reset off.',
      drain: '!EC reset 30s AC removed per Lenovo: charges to 100%.',
      bat_report: 'Battery healthy.'
    },
    key: ['ask', 'vantage_batt', 'drain'],
    cause: 'Ngưỡng pin ThinkPad + cần EC power drain sau khi tắt threshold', fix: 'disable_conservation',
    alt: ['replace_battery', 'replace_charger'],
    why: 'L2: Think threshold 55/80. Tắt + EC reset per ht103159. Không thay pin.'
  },
  {
    id: 'flt_wd19tb_net', fam: 'net', dev: 'lap', brand: 'Dell', model: 'WD19TB dock ethernet',
    name: 'Dock WD19 Ethernet drop sau resume', tag: 'Dock LAN', price: 160000, diff: 0.8,
    say: ['Mạng dây qua dock Dell hay đứt sau khi ngủ!', 'Wi-Fi laptop vẫn ổn...'],
    find: {
      dock_fw: 'Firmware dock outdated.',
      lan: 'Dock RJ45 flap; direct laptop USB-C LAN OK with dongle.',
      ping: 'Loss when dock wake.'
    },
    key: ['ask', 'dock_fw', 'lan'],
    cause: 'Firmware dock WD19 Ethernet bug sau sleep', fix: 'update_dock_fw',
    alt: ['reset_net', 'replace_lan'],
    why: 'D12 Dell dock FW for wake issues. Update dock FW first.'
  },
  {
    id: 'flt_hp_me_update', fam: 'noboot', dev: 'lap', brand: 'HP', model: 'HP EliteBook 840 G9',
    name: 'HP EliteBook treo sau Intel ME update', tag: 'ME firmware', price: 280000, diff: 1.05,
    say: ['Update firmware HP xong máy treo logo!', 'HP advisory ME update...'],
    find: {
      ask: 'HPSB advisory ME update interrupted.',
      bios_recovery_usb: 'Sure Start or Win+B recovery available.',
      drain: 'Hard reset no help alone.'
    },
    key: ['ask', 'bios_recovery_usb'],
    cause: 'ME/BIOS update lỗi (cần recovery HP)', fix: 'recover_bios',
    alt: ['hp_surestart_wait', 'replace_board'],
    why: 'H10 HP ME security advisories — recovery path. Không thay SSD.'
  },
  {
    id: 'flt_legion_y540_not', fam: 'flicker', dev: 'lap', brand: 'Lenovo', model: 'Legion Y540',
    name: 'Legion Y540: màn nhấp nháy — không phải recall bản lề 7i', tag: 'Cáp LCD', price: 320000, diff: 0.9,
    say: ['Legion Y540 màn nhấp nháy khi chạm nắp!', 'Tưởng recall bản lề...'],
    find: {
      hinge_stress: 'Flicker on Y540 — hinge less common than 7i.',
      lcd_flex: '!Cáp LCD loose at hinge.',
      ext_mon: 'OK.'
    },
    key: ['ask', 'lcd_flex', 'ext_mon'],
    cause: 'Cáp flex màn hình lỏng (Y540 không phải lỗi bản lề 7i)', fix: 'replace_lcd_cable',
    alt: ['replace_hinge_asm', 'replace_panel'],
    why: 'L6 clarifies 7i hinge — Y540 different. Flex cable first.'
  },
  {
    id: 'flt_mac_t2_bridge', fam: 'usb', dev: 'lap', brand: 'Apple', model: 'MacBook Pro 2019 T2',
    name: 'MacBook T2: USB-A chết sau liquid', tag: 'T2 USB', price: 480000, diff: 1.1,
    say: ['Đổ trà vào MacBook, USB-A chết hết!', 'USB-C vẫn sạc được...'],
    find: {
      usb_port: '!USB-A dead; USB-C power OK.',
      inspect: '!Corrosion near T2 area.',
      kb_ext: 'USB keyboard on C-hub works.'
    },
    key: ['ask', 'inspect', 'usb_port'],
    cause: 'Liquid damage bridge T2 / USB controller', fix: 'replace_board',
    alt: ['fix_usb', 'replace_keyboard'],
    why: 'Liquid on T2 Macs often board-level. Không chỉ cài lại macOS.'
  },
  {
    id: 'flt_surface_like_sleep', fam: 'battery', dev: 'lap', brand: 'MSI', model: 'MSI Prestige 14',
    name: 'MSI Prestige pin tụt khi sleep cả tuần', tag: 'Modern Standby', price: 90000, diff: 0.55,
    say: ['Đóng nắp ngủ mà pin tụt cả tuần!', 'Khách hay để sleep thay shutdown...'],
    find: {
      ask: 'Sleep not hibernate overnight trips.',
      bat_report: 'Battery good.',
      fastboot_off: 'Connected Standby enabled.'
    },
    key: ['ask', 'bat_report'],
    cause: 'Modern Standby / sleep networking drain pin', fix: 'use_hibernate',
    alt: ['disable_fast_startup', 'ec_reset_msi'],
    why: 'MSI M1 FAQ pattern on Prestige — hibernate for long idle.'
  },
  {
    id: 'flt_intel_default_power', fam: 'slow', dev: 'pc', brand: 'Intel', model: 'i7-14700K Z790',
    name: 'Intel 14 gen chậm dù XMP on (cần Default Settings)', tag: 'Intel power', price: 0, diff: 0.7,
    say: ['CPU Intel mới benchmark thấp hơn review!', 'Mainboard để performance nhưng power thấp...'],
    find: {
      microcode_check: 'Microcode OK post patch.',
      oc_off: '!Intel Default Settings off — power unlimited unstable; on fixes sustained.',
      temps: 'Temps OK at Intel defaults.',
      taskmgr: 'Power limit 253W vs 200W cap wrong profile.'
    },
    key: ['ask', 'oc_off', 'taskmgr'],
    cause: 'BIOS power profile không đúng Intel Default Settings (sau Vmin fix)', fix: 'apply_microcode',
    alt: ['reset_oc', 'replace_board'],
    why: 'Intel May 2024 Default Settings for stability post Vmin. Enable in BIOS for rated performance safely.'
  },
  {
    id: 'flt_amd_gpu_ddg', fam: 'bsod', dev: 'pc', brand: 'AMD', model: 'RX 7900 XTX',
    name: 'RX 7900 XTX driver crash khi driver mới', tag: 'AMD driver', price: 180000, diff: 0.85,
    say: ['Card AMD mới cập nhật driver là crash!', 'Màn xanh VIDEO_TDR...'],
    find: {
      driver_rb: '!AMD driver WHQL mới.',
      stopcode: 'VIDEO_TDR_FAILURE.',
      temps: 'Hotspot 110 junction — check.'
    },
    key: ['ask', 'driver_rb', 'stopcode'],
    cause: 'Driver AMD/adrenalin mới gây TDR', fix: 'rollback_driver',
    alt: ['replace_gpu', 'reset_oc'],
    why: 'TDR pattern — rollback Adrenalin stable. Check junction if hardware.'
  },
  {
    id: 'flt_chassis_intrusion', fam: 'noboot', dev: 'pc', brand: 'Dell', model: 'OptiPlex 7090',
    name: 'OptiPlex báo chassis intrusion, không boot', tag: 'Chassis intrusion', price: 60000, diff: 0.5,
    say: ['Mở case xem RAM xong máy không boot!', 'Báo chassis intrusion trong BIOS...'],
    find: {
      ask: '!Vừa mở case; intrusion switch triggered.',
      cmos: 'Clear intrusion flag in BIOS.',
      seat: 'RAM reseated OK.'
    },
    key: ['ask', 'seat', 'cmos'],
    cause: 'Cảnh báo chassis intrusion sau mở case (cần clear trong BIOS)', fix: 'clear_cmos',
    alt: ['fix_boot_order', 'replace_board'],
    why: 'Dell OptiPlex intrusion pause — acknowledge in BIOS, không thay RAM.'
  }
];

export const FACT_KB = {
  sect: {
    apple_flex: {
      name: 'Apple — Flexgate / butterfly',
      note: 'MacBook Pro Touch Bar era: flex backlight và bàn phím butterfly.',
      src: ['https://www.ifixit.com/News/12903/flexgate', 'https://www.ifixit.com/News/10229/macbook-pro-keyboard']
    },
    dell_power: {
      name: 'Dell — sạc ID / pin phồng / BIOS',
      note: 'Adapter 1-wire, XPS swollen battery, BIOS Recovery Ctrl+Esc.',
      src: ['https://www.dell.com/support/kbdoc/en-us/000125337/identify-ac-adapter-damage-on-dell-systems', 'https://www.ifixit.com/Guide/Dell+XPS+15+9560+Battery++Replacement/145729', 'https://www.dell.com/support/kbdoc/en-us/000132453/how-to-recover-the-bios-on-a-dell-computer-or-tablet']
    },
    hp_bios: {
      name: 'HP — smart pin / Sure Start',
      note: 'Adapter smart pin và Sure Start BIOS recovery.',
      src: ['https://support.hp.com/us-en/document/ish_1997719-1528356-16']
    },
    lenovo_tb: {
      name: 'Lenovo — Thunderbolt / pin',
      note: 'TB NVM updates và Conservation Mode.',
      src: ['https://pcsupport.lenovo.com/us/en/solutions/ht508988-critical-intel-thunderbolt-software-and-firmware-updates-thinkpad', 'https://support.lenovo.com/us/en/solutions/ht103159']
    },
    msi_modern: {
      name: 'MSI — Modern 14 B5M',
      note: 'Pin drain và Wi-Fi MT7921K field reports.',
      src: ['https://uk.msi.com/faq/faq-4116', 'https://us.msi.com/support/technical_details/NB_TypeC_TB_Charging']
    },
    desktop_gpu: {
      name: 'Desktop — GPU nguồn / nhiệt',
      note: 'RTX 4090 12VHPWR, VRAM thermal pads.',
      src: ['https://nvidia.custhelp.com/app/answers/detail/a_id/5413/~/power-connector-update-%E2%80%93-geforce-rtx-4090', 'https://www.tomshardware.com/pc-components/gpus/rtx-3080-founders-edition-thermal-pads']
    },
    desktop_cpu: {
      name: 'Desktop — CPU / socket',
      note: 'Intel Vmin, LGA1700 BCF, AM4 CPU pull, Ryzen training.',
      src: ['https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/bug-check-0xc000021a--winlogin-fatal-error', 'https://www.crucial.com/support/articles-faq-memory/ddr5-memory-training']
    },
    storage: {
      name: 'Desktop — SSD / boot',
      note: 'Samsung 980/990 FW, WD HMB, BitLocker, WinRE.',
      src: ['https://www.tomshardware.com/news/samsung-980-pro-ssd-failures-firmware-update', 'https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/recovery-overview']
    }
  },
  order: ['apple_flex', 'dell_power', 'hp_bios', 'lenovo_tb', 'msi_modern', 'desktop_gpu', 'desktop_cpu', 'storage'],
  items: {}
};

const kbItems = [
  ['kb_flexgate', 'apple_flex', 'Flexgate MBP 13" 2016', 'Apple', 'MacBook Pro 13 2016 A1708', 'Stage-light, backlight tắt >40°', 'Cáp flex backlight quá ngắn gãy', 'Thay display / sửa flex', 'flexgate_angle, ext_mon', ['https://www.ifixit.com/News/12903/flexgate']],
  ['kb_butterfly', 'apple_flex', 'Bàn phím butterfly', 'Apple', 'MacBook Pro 2018', 'Phím lặp, kẹt', 'Butterfly kẹt bụi/hỏng', 'Thay top case/keyboard', 'butterfly_keytest', ['https://www.ifixit.com/News/10229/macbook-pro-keyboard']],
  ['kb_dell_adapter', 'dell_power', 'Dell adapter Unknown', 'Dell', 'Latitude 7480', 'Plugged in not charging, chậm', 'Chân ID adapter/jack hỏng', 'Thay sạc Dell zin / jack', 'adapter_id_pin', ['https://www.dell.com/support/kbdoc/en-us/000125337/identify-ac-adapter-damage-on-dell-systems']],
  ['kb_xps_swollen', 'dell_power', 'XPS pin phồng', 'Dell', 'XPS 15 9560', 'Trackpad không click', 'Pin phồng', 'Thay pin', 'swollen_batt_vis', ['https://www.ifixit.com/Guide/Dell+XPS+15+9560+Battery++Replacement/145729']],
  ['kb_dell_bios_rec', 'dell_power', 'Dell BIOS Recovery', 'Dell', 'XPS Latitude', 'Fan spin no POST', 'BIOS corrupt', 'Ctrl+Esc USB recovery', 'bios_recovery_usb', ['https://www.dell.com/support/kbdoc/en-us/000132453/how-to-recover-the-bios-on-a-dell-computer-or-tablet']],
  ['kb_hp_smartpin', 'hp_bios', 'HP smart pin', 'HP', 'Pavilion 15', 'Unsupported adapter', 'Sạc không smart pin', 'Sạc HP zin', 'hp_smartpin', ['https://laptopgate.com/what-is-an-ac-smart-pin-in-an-hp-laptop/']],
  ['kb_hp_surestart', 'hp_bios', 'HP Sure Start', 'HP', 'EliteBook', 'Caps blink sau BIOS update', 'BIOS corrupt', 'Chờ Sure Start auto', 'bios_recovery_usb', ['https://support.hp.com/us-en/document/ish_1997719-1528356-16']],
  ['kb_lenovo_tb', 'lenovo_tb', 'ThinkPad Thunderbolt', 'Lenovo', 'ThinkPad T480', 'Dock dead', 'TB NVM cũ', 'Flash TB driver+NVM', 'tb_nvm_ver', ['https://pcsupport.lenovo.com/us/en/solutions/ht508988-critical-intel-thunderbolt-software-and-firmware-updates-thinkpad']],
  ['kb_conservation', 'lenovo_tb', 'Conservation Mode 60%', 'Lenovo', 'IdeaPad 5', 'Không sạc full', 'Tính năng Vantage', 'Tắt Conservation', 'vantage_batt', ['https://support.lenovo.com/us/en/solutions/ht103159']],
  ['kb_msi_b5m_drain', 'msi_modern', 'Modern 14 shutdown drain', 'MSI', 'Modern 14 B5M', 'Pin tụt khi tắt', 'Standby/EC', 'Hibernate + EC reset', 'bat_report', ['https://uk.msi.com/faq/faq-4116']],
  ['kb_msi_b5m_wifi', 'msi_modern', 'B5M Wi-Fi MT7921K', 'MSI', 'Modern 14 B5M', 'Wi-Fi biến mất', 'Card lỏng/MTK', 'Reseat hoặc Intel AX', 'wifi_reseat', ['https://www.reddit.com/r/MSILaptops/comments/14ol0uv/wifi_issue_modern_14/']],
  ['kb_msi_pd', 'msi_modern', 'MSI USB-C PD', 'MSI', 'Modern 14 H', 'PD không sạc', 'Nhầm cổng', 'Đúng cổng PD 20V', 'pd_negotiate', ['https://us.msi.com/support/technical_details/NB_TypeC_TB_Charging']],
  ['kb_12vhpwr', 'desktop_gpu', 'RTX 4090 12VHPWR', 'NVIDIA', 'RTX 4090 FE', 'Mùi cháy plug', 'Plug chưa khớp', 'Cắm lại + uốn dây', 'visual_12vhpwr', ['https://nvidia.custhelp.com/app/answers/detail/a_id/5413/~/power-connector-update-%E2%80%93-geforce-rtx-4090']],
  ['kb_vram_pad', 'desktop_gpu', 'GDDR6X VRAM nóng', 'NVIDIA', 'RTX 3080', 'Artifact game', 'Pad VRAM khô', 'Thay thermal pad', 'thermal_vram', ['https://www.tomshardware.com/pc-components/gpus/rtx-3080-founders-edition-thermal-pads']],
  ['kb_intel_vmin', 'desktop_cpu', 'Intel Vmin 13/14 gen', 'Intel', 'i9-14900K', 'Crash tăng dần', 'Vmin shift', 'BIOS microcode 0x12B', 'microcode_check', ['https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/bug-check-0xc000021a--winlogin-fatal-error']],
  ['kb_lga_bcf', 'desktop_cpu', 'LGA1700 contact frame', 'Intel', 'i7-13700K', 'Core delta nóng', 'ILM cong IHS', 'BCF + repaste', 'contact_frame', ['https://www.tomshardware.com/reviews/thermalright-lga1700-bcf-contact-frame']],
  ['kb_am4_pull', 'desktop_cpu', 'AM4 CPU dính tản', 'AMD', 'Ryzen 5600X', 'Chân cong', 'Kéo CPU khi tháo tản', 'Nắn/chân CPU', 'am4_cooler_rule', ['https://www.amd.com/en/support/kb/faq/cpu-pga-installation']],
  ['kb_ddr5_train', 'desktop_cpu', 'DDR5 training AM5', 'AMD', 'Ryzen 7900', 'Đen màn vài phút', 'Training DDR5', 'Chờ, không tắt', 'ddr5_train_wait', ['https://www.crucial.com/support/articles-faq-memory/ddr5-memory-training']],
  ['kb_980_fw', 'storage', 'Samsung 980 Pro FW', 'Samsung', '980 PRO', 'SMART 0E', 'FW 3B2QGXA7', 'Update 5B2QGXA7+', 'ssd_fw_ver', ['https://www.tomshardware.com/news/samsung-980-pro-ssd-failures-firmware-update']],
  ['kb_990_fw', 'storage', 'Samsung 990 Pro health', 'Samsung', '990 PRO', 'Health tụt nhanh', 'FW bug', 'Update 1B2QJXD7+', 'ssd_fw_ver', ['https://www.tomshardware.com/news/samsung-990-pro-firmware-update-released-ssd-health']],
  ['kb_wd_hmb', 'storage', 'WD SN770 HMB 24H2', 'WD', 'SN770', 'BSOD storage', 'HMB bug', 'Disable HMB/driver', 'hmb_disable', ['https://support-en.wd.com/app/answers/detail/a_id/36458']],
  ['kb_bitlocker', 'storage', 'BitLocker sau BIOS', 'Microsoft', 'BitLocker TPM', 'Recovery key screen', 'PCR change', 'Nhập key / suspend trước flash', 'bitlocker_key', ['https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/recovery-overview']],
  ['kb_winre', 'storage', 'WinRE 0x80070643', 'Microsoft', 'Windows 10 22H2', 'Update fail', 'WinRE nhỏ', 'Extend partition', 'winre_size', ['https://support.microsoft.com/en-us/servicing/os/windows/2024/02/kb5035679-instructions-to-run-a-script-to-resize-the-recovery-partition-to-install-a-winre-update']],
  ['kb_boot_7b', 'storage', 'INACCESSIBLE_BOOT 0x7B', 'Microsoft', 'Windows', 'BSOD sau đổi RAID', 'Storage mode mismatch', 'Revert AHCI/RAID', 'sata_ahci', ['https://learn.microsoft.com/en-us/troubleshoot/windows-client/performance/stop-error-7b']],
  ['kb_event41', 'desktop_gpu', 'Event 41 no bugcheck', 'Generic', 'Gaming PC', 'Tắt khi game', 'PSU sag', 'Thay PSU', 'event41_log', ['https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/bug-check-0x124-whea-uncorrectable-error']],
  ['kb_cmos', 'desktop_cpu', 'Pin CMOS CR2032', 'Generic', 'Desktop', 'Mất giờ', 'Pin cạn', 'Thay CR2032', 'cmos', []],
  ['kb_caps_plague', 'dell_power', 'Tụ phồng OptiPlex', 'Dell', 'OptiPlex GX620', 'Reset random', 'Capacitor plague', 'Recap main', 'cap_visual', []],
  ['kb_flex_hp', 'hp_bios', 'HP eDP hinge flicker', 'HP', 'Envy x360', 'Nhấp nháy theo góc', 'Cáp eDP mòn', 'Thay cáp LCD', 'hinge_stress', []],
  ['kb_legion_hinge', 'lenovo_tb', 'Legion 7i hinge', 'Lenovo', 'Legion 7i 2020', 'Sọc màn', 'Hinge mount gãy', 'Thay bản lề', 'hinge', []],
  ['kb_asus_fan_err', 'desktop_cpu', 'ASUS CPU Fan Error', 'ASUS', 'PRIME B560', 'F1 loop', 'Cắm sai header', 'Cắm CPU_FAN', 'fan_rpm', ['https://www.asus.com/support/faq/1042678/']],
  ['kb_asus_rog_lm', 'msi_modern', 'ROG liquid metal', 'ASUS', 'ROG Strix', 'CPU nóng', 'LM pump-out', 'Repaste', 'paste', []],
  ['kb_acer_crisis', 'hp_bios', 'Acer Crisis Recovery', 'Acer', 'Nitro 5', 'Sau flash BIOS', 'BIOS corrupt', 'Fn+Esc USB', 'bios_recovery_usb', ['https://community.acer.com/en/en/kb/articles/17104-notebook-powers-on-with-no-image-on-the-display']],
  ['kb_dock_wd19', 'dell_power', 'Dell WD19 firmware', 'Dell', 'WD19TB', 'Dock sau sleep', 'FW cũ', 'Update dock FW', 'dock_fw', []],
  ['kb_x3d_burn', 'desktop_cpu', 'Ryzen 7000X3D burn', 'AMD', '7800X3D', 'Cháy socket', 'SoC high pre-AGESA', 'Flash BIOS AGESA 1.0.0.7+', 'bios_ver', ['https://www.amd.com/en/support/kb/faq/am5-ryzen-7000-series-cpu-pc-bios-update']],
  ['kb_tdr_nvidia', 'desktop_gpu', 'NVIDIA TDR', 'NVIDIA', 'RTX 4070', 'Màn đen game', 'Driver TDR', 'Rollback driver', 'driver_rb', []],
  ['kb_aio_pump', 'desktop_cpu', 'AIO pump dead', 'Corsair', 'H100i', 'CPU 100C', 'Bơm hỏng', 'Thay AIO', 'pump', []],
  ['kb_fastboot_nvme', 'storage', 'Fast Boot miss NVMe', 'Generic', 'NVMe desktop', 'Boot device not found', 'Fast Startup', 'Tắt fast boot', 'fastboot_off', []],
  ['kb_seagate_bsy', 'storage', 'Seagate BSY 3TB', 'Seagate', 'ST3000DM001', '0 LBA', 'Firmware lock', 'Lab recovery', 'drive_noise', []],
  ['kb_realtek_8125', 'lenovo_tb', 'RTL8125 drop', 'Realtek', 'RTL8125', 'LAN flap', 'Driver/Green Ethernet', 'Reset driver', 'lan', []],
  ['kb_c000021a', 'storage', 'Boot loop 0xC000021A', 'Microsoft', 'Windows 11', 'Restart loop', 'Corrupt winlogon', 'Uninstall KB / DISM', 'stopcode', ['https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/bug-check-0xc000021a--winlogin-fatal-error']],
  ['kb_sn550', 'storage', 'WD SN550 slow write', 'WD', 'SN550', 'Copy chậm', 'Silent NAND', 'Nâng SSD', 'smart', []]
];

kbItems.forEach((row) => {
  const [id, sect, title, brand, model, symptom, cause, fix, diag, src] = row;
  FACT_KB.items[id] = { id, sect, title, brand, model, symptom, cause, fix, diag, src };
});