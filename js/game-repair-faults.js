/* Kuro PC World - verified OEM / component faults (research-backed).
 * Loaded after game-repair-codes.js. Extends window.KuroGame.data.REPAIR with cases, tests, fixes, FACT_KB.
 * Sources: block comments in gen-repair-faults-cases.mjs / handbook entries src[].
 */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const R = KG.data.REPAIR;

  const addTest = (id, name, g, t, m, c, flags, ok) => {
    R.TESTS[id] = { id, name, g, t, m, c, i: flags.indexOf('i') >= 0, p: flags.indexOf('p') >= 0, s: flags.indexOf('s') >= 0, ok };
  };

  addTest("adapter_id_pin", "Vào BIOS / Preboot Diagnostics: trường AC Adapter, thử wiggle giắc Dell", "sw", 2, 3, 0, "", "BIOS ghi AC Adapter đúng wattage; giắc cắm chặt thì trường cập nhật ngay.");
  addTest("vantage_batt", "Lenovo Vantage / My Device Settings: Conservation Mode và ngưỡng pin tùy chỉnh", "sw", 2, 4, 0, "", "Conservation Mode tắt; không có ngưỡng sạc bất thường.");
  addTest("ddr5_train_wait", "Cắm sạc/PSU, chờ POST sau đổi RAM/BIOS/CMOS — không ép tắt (DDR5 training)", "ext", 1, 12, 0, "", "Khởi động bình thường, không chờ training lâu.");
  addTest("microcode_check", "Đối chiếu phiên bản microcode CPU với bản vá Intel/AMD khuyến nghị", "sw", 2, 5, 0, "", "Microcode đủ mới theo hướng dẫn hãng CPU.");
  addTest("ssd_fw_ver", "Đọc firmware SSD (Samsung Magician / CrystalDiskInfo) và đối chiếu bản vá", "disk", 2, 4, 0, "p", "Firmware SSD là bản ổn định mới nhất theo nhà sản xuất.");
  addTest("visual_12vhpwr", "Soi khe cắm 12VHPWR/12V-2x6: gap, cháy, uốn gấp gần đầu nối", "hw", 2, 3, 0, "i", "Đầu nối vào hết khớp, không gap, không vết cháy, dây thẳng ≥35 mm sau đầu nối.");
  addTest("bitlocker_key", "Kiểm tra BitLocker (manage-bde -status) và màn hình khôi phục khóa", "sw", 2, 5, 0, "", "BitLocker bảo vệ bình thường, không yêu cầu khóa khôi phục.");
  addTest("event41_log", "Event Viewer: System — Kernel-Power Event ID 41, BugcheckCode", "sw", 2, 4, 0, "", "Không có Event 41 bất thường gần đây.");
  addTest("tb_nvm_ver", "Đọc phiên bản NVM Thunderbolt (Intel TB software / Lenovo table)", "sw", 2, 6, 0, "", "Driver và firmware Thunderbolt khớp bảng tối thiểu của Lenovo cho model.");
  addTest("hp_smartpin", "Kiểm tra smart pin HP (đầu xanh 4,5 mm) và BIOS nhận adapter", "sw", 2, 3, 0, "", "Adapter HP chính hãng được nhận, smart pin tiếp xúc tốt.");
  addTest("contact_frame", "So sánh nhiệt CPU core-to-core và độ cong IHS (LGA1700) / khung contact frame", "hw", 3, 8, 0, "i", "Nhiệt đồng đều, IHS không cong rõ; keo tản phủ đều.");
  addTest("am4_cooler_rule", "Kiểm tra quy trình tháo tản AM4: xoay trước khi nhấc, CPU khóa socket", "ask", 1, 2, 0, "", "Khách tháo tản đúng cách, CPU luôn khóa trong socket.");
  addTest("hmb_disable", "Kiểm tra driver NVMe / HMB (Host Memory Buffer) trên Windows 11", "sw", 2, 5, 0, "", "Ổ NVMe hoạt động ổn định, không lỗi HMB.");
  addTest("fastboot_off", "BIOS: Fast Boot / Windows Fast Startup — so sánh nhận ổ sau restart", "disk", 2, 4, 0, "", "Fast Boot/ Fast Startup tắt; ổ nhận ổn định mọi lần khởi động.");
  addTest("sata_ahci", "BIOS: chế độ SATA/NVMe (AHCI vs RAID/VMD) khớp lúc cài Windows", "disk", 2, 4, 0, "", "Chế độ storage khớp với lúc cài đặt (AHCI/RAID đúng).");
  addTest("thermal_vram", "Đo nhiệt junction VRAM (HWiNFO) khi chơi game / render", "sw", 2, 6, 0, "", "VRAM junction dưới ngưỡng throttle, không artifact.");
  addTest("bios_recovery_usb", "Khôi phục BIOS bằng USB recovery (Dell Ctrl+Esc / HP Win+B / Acer Fn+Esc)", "disk", 2, 20, 0, "", "Không cần khôi phục BIOS; máy POST bình thường.");
  addTest("swollen_batt_vis", "Mở nắp đáy: quan sát pin phồng, trackpad lồi, case cong", "hw", 3, 8, 0, "i", "Pin phẳng, không phồng; trackpad và vỏ máy bình thường.");
  addTest("flexgate_angle", "Mở nắp laptop chậm, quan sát backlight theo góc (flexgate)", "ext", 1, 3, 0, "", "Backlight ổn định ở mọi góc nắp.");
  addTest("butterfly_keytest", "Thử từng phím / online keyboard test sau vệ sinh khí nén", "ext", 1, 4, 0, "", "Mọi phím gõ nhất quán, không kẹt hay lặp ký tự.");
  addTest("dock_fw", "Cập nhật firmware dock Dell WD19/TB16 và thử cổng lỗi", "net", 2, 8, 0, "", "Dock nhận đủ cổng; firmware dock mới nhất.");
  addTest("manage_bde", "manage-bde -status / -protectors cho ổ C:", "sw", 2, 4, 0, "", "BitLocker On, không kẹt trạng thái chờ khóa.");
  addTest("winre_size", "reagentc /info và kích thước phân vùng Recovery (WinRE)", "sw", 2, 5, 0, "", "Phân vùng WinRE đủ dung lượng trống (≥250 MB).");
  addTest("pd_negotiate", "USB-C PD meter: đàm phán 20V trên cổng hỗ trợ sạc", "ext", 2, 4, 0, "", "PD đàm phán đúng wattage; cổng hỗ trợ sạc theo spec model.");
  addTest("wifi_reseat", "Mở máy: cắm lại card Wi-Fi M.2, kiểm tra anten", "hw", 3, 12, 0, "i", "Card Wi-Fi chặt, hai anten gắn đúng.");
  addTest("cap_visual", "Soi tụ điện phồng/rỉ trên mainboard / card đồ họa", "hw", 3, 6, 0, "i", "Tụ phẳng đỉnh, không rỉ hoặc nứt vỏ.");
  addTest("coil_whine", "Nghe coil whine khi cuộn trang / tải GPU trên AC vs pin", "ask", 1, 3, 0, "", "Không có tiếng rít cao tần đáng chú ý.");
  addTest("hinge_stress", "Mở đóng nắp và quan sát đường eDP qua góc bản lề", "ext", 1, 3, 0, "", "Hình ảnh ổn định, không nhấp nháy theo góc nắp.");
  addTest("uninstall_kb", "WinRE: gỡ bản cập nhật chất lượng gần nhất nếu boot loop sau update", "disk", 3, 15, 0, "", "Không cần gỡ KB; hệ thống ổn định.");
  addTest("psu_load", "Đo +12V dưới tải game (multimeter / HWiNFO rails)", "hw", 3, 6, 0, "i", "+12V giữ 11,9–12,2 V khi tải nặng.");

  R.FIXES["flash_tb_fw"] = { id: "flash_tb_fw", name: "Cài driver Thunderbolt rồi flash firmware NVM theo bảng Lenovo", kind: "svc", waste: 0, theme: null };
  R.FIXES["disable_conservation"] = { id: "disable_conservation", name: "Tắt Conservation Mode / ngưỡng pin tùy chỉnh trong Lenovo Vantage", kind: "svc", waste: 0, theme: null };
  R.FIXES["disable_fast_startup"] = { id: "disable_fast_startup", name: "Tắt Windows Fast Startup và BIOS Fast Boot", kind: "svc", waste: 0, theme: null };
  R.FIXES["enable_storage_mode"] = { id: "enable_storage_mode", name: "Đặt lại chế độ SATA/NVMe trong BIOS khớp lúc cài Windows", kind: "svc", waste: 0, theme: null };
  R.FIXES["disable_hmb"] = { id: "disable_hmb", name: "Gỡ/cài lại driver NVMe hoặc tắt HMB theo hướng dẫn WD/SanDisk", kind: "svc", waste: 0, theme: null };
  R.FIXES["update_ssd_fw"] = { id: "update_ssd_fw", name: "Cập nhật firmware SSD (Samsung Magician / toolbox hãng)", kind: "svc", waste: 0, theme: null };
  R.FIXES["apply_microcode"] = { id: "apply_microcode", name: "Cập nhật BIOS/microcode Intel 0x12B hoặc AGESA AMD mới", kind: "svc", waste: 0, theme: null };
  R.FIXES["reseat_12vhpwr"] = { id: "reseat_12vhpwr", name: "Rút và cắm lại 12VHPWR cho khớp hẳn, chỉnh uốn dây thẳng", kind: "svc", waste: 0, theme: null };
  R.FIXES["install_contact_frame"] = { id: "install_contact_frame", name: "Lắp khung contact frame LGA1700 (BCF) và tra lại keo CPU", kind: "part", waste: 120000, theme: null };
  R.FIXES["reseat_cpu_pga"] = { id: "reseat_cpu_pga", name: "Đặt lại CPU PGA AM4 đúng chiều, nắn chân nhẹ nếu lệch", kind: "svc", waste: 0, theme: null };
  R.FIXES["replace_display_asm"] = { id: "replace_display_asm", name: "Thay cụm màn hình / sửa flex flexgate (linh kiện cấp shop)", kind: "part", waste: 650000, theme: null };
  R.FIXES["replace_topcase"] = { id: "replace_topcase", name: "Thay top case kèm bàn phím butterfly (Intel MacBook)", kind: "part", waste: 550000, theme: null };
  R.FIXES["dell_bios_usb"] = { id: "dell_bios_usb", name: "Khôi phục BIOS Dell bằng Ctrl+Esc và file recovery USB", kind: "svc", waste: 0, theme: null };
  R.FIXES["hp_surestart_wait"] = { id: "hp_surestart_wait", name: "Cắm AC, chờ Sure Start tự sửa BIOS (không ép tắt)", kind: "svc", waste: 0, theme: null };
  R.FIXES["extend_winre"] = { id: "extend_winre", name: "Mở rộng phân vùng WinRE (script Microsoft) rồi cài KB", kind: "svc", waste: 0, theme: null };
  R.FIXES["bitlocker_suspend"] = { id: "bitlocker_suspend", name: "Suspend-BitLocker trước cập nhật firmware, Resume sau", kind: "svc", waste: 0, theme: null };
  R.FIXES["bitlocker_recover"] = { id: "bitlocker_recover", name: "Nhập khóa khôi phục BitLocker 48 số từ tài khoản Microsoft", kind: "svc", waste: 0, theme: null };
  R.FIXES["replace_wifi_intel"] = { id: "replace_wifi_intel", name: "Thay card Wi-Fi Intel AX200/AX210 tương thích", kind: "part", waste: 180000, theme: null };
  R.FIXES["replace_caps"] = { id: "replace_caps", name: "Thay tụ lọc phồng trên mainboard (micro-solder)", kind: "part", waste: 200000, theme: null };
  R.FIXES["repad_gpu"] = { id: "repad_gpu", name: "Thay thermal pad VRAM / die GPU đúng chỗ", kind: "svc", waste: 0, theme: "paste" };
  R.FIXES["uninstall_quality_update"] = { id: "uninstall_quality_update", name: "Gỡ bản cập nhật Windows gây boot loop từ WinRE", kind: "svc", waste: 0, theme: null };
  R.FIXES["rollback_bios"] = { id: "rollback_bios", name: "Hạ BIOS về bản ổn định (XPS throttle / coil whine)", kind: "svc", waste: 0, theme: null };
  R.FIXES["replace_hinge_asm"] = { id: "replace_hinge_asm", name: "Thay cụm bản lề / khung màn hình", kind: "part", waste: 350000, theme: null };
  R.FIXES["ec_reset_msi"] = { id: "ec_reset_msi", name: "Reset EC MSI: rút AC, giữ nguồn 30–60 giây", kind: "svc", waste: 0, theme: null };
  R.FIXES["use_hibernate"] = { id: "use_hibernate", name: "Hướng dẫn dùng Hibernate thay Sleep / Shift+Shutdown", kind: "svc", waste: 0, theme: null };
  R.FIXES["clean_usbc_port"] = { id: "clean_usbc_port", name: "Vệ sinh cổng USB-C, thử cáp PD chứng nhận", kind: "svc", waste: 0, theme: null };
  R.FIXES["clone_id_adapter"] = { id: "clone_id_adapter", name: "Thay adapter Dell/HP chính hãng (ID chip/smart pin)", kind: "part", waste: 220000, theme: null };
  R.FIXES["flexgate_micro"] = { id: "flexgate_micro", name: "Sửa flex backlight cấp component (thay vì cả màn)", kind: "part", waste: 400000, theme: null };
  R.FIXES["surestart_manual"] = { id: "surestart_manual", name: "Khôi phục BIOS HP thủ công Win+B khi Sure Start báo Manual", kind: "svc", waste: 0, theme: null };
  R.FIXES["disable_rebar"] = { id: "disable_rebar", name: "Tắt Resizable BAR trong BIOS, cập nhật driver GPU", kind: "svc", waste: 0, theme: null };
  R.FIXES["update_dock_fw"] = { id: "update_dock_fw", name: "Cập nhật firmware và driver dock Dell WD19/TB16", kind: "svc", waste: 0, theme: null };
  R.FIXES["fn_hotkey_mode"] = { id: "fn_hotkey_mode", name: "Chỉnh Hotkey Mode / Fn Lock (Fn+Esc hoặc BIOS)", kind: "svc", waste: 0, theme: null };

  ["vantage_batt", "swollen_batt_vis", "pd_negotiate", "adapter_id_pin", "hp_smartpin", "fastboot_off"].forEach((id) => { if (R.FAMILIES["battery"] && R.FAMILIES["battery"].pool.indexOf(id) < 0) R.FAMILIES["battery"].pool.push(id); });
  ["adapter_id_pin", "hp_smartpin", "psu_load", "event41_log", "cap_visual", "psu_bist", "temps", "pd_negotiate"].forEach((id) => { if (R.FAMILIES["power"] && R.FAMILIES["power"].pool.indexOf(id) < 0) R.FAMILIES["power"].pool.push(id); });
  ["ddr5_train_wait", "bios_recovery_usb", "contact_frame", "am4_cooler_rule", "oc_off", "fan_rpm", "fan_cable", "cmos", "seat"].forEach((id) => { if (R.FAMILIES["nodisp"] && R.FAMILIES["nodisp"].pool.indexOf(id) < 0) R.FAMILIES["nodisp"].pool.push(id); });
  ["microcode_check", "hmb_disable", "sata_ahci", "thermal_vram", "event41_log"].forEach((id) => { if (R.FAMILIES["bsod"] && R.FAMILIES["bsod"].pool.indexOf(id) < 0) R.FAMILIES["bsod"].pool.push(id); });
  ["contact_frame", "thermal_vram", "cap_visual", "visual_12vhpwr"].forEach((id) => { if (R.FAMILIES["heat"] && R.FAMILIES["heat"].pool.indexOf(id) < 0) R.FAMILIES["heat"].pool.push(id); });
  ["coil_whine", "charger_try"].forEach((id) => { if (R.FAMILIES["noise"] && R.FAMILIES["noise"].pool.indexOf(id) < 0) R.FAMILIES["noise"].pool.push(id); });
  ["fastboot_off", "bitlocker_key", "manage_bde", "bios_recovery_usb", "sata_ahci", "uninstall_kb", "cmos", "stopcode", "winre_size", "seat", "startup_repair", "bootrec"].forEach((id) => { if (R.FAMILIES["noboot"] && R.FAMILIES["noboot"].pool.indexOf(id) < 0) R.FAMILIES["noboot"].pool.push(id); });
  ["butterfly_keytest"].forEach((id) => { if (R.FAMILIES["keyboard"] && R.FAMILIES["keyboard"].pool.indexOf(id) < 0) R.FAMILIES["keyboard"].pool.push(id); });
  ["flexgate_angle", "hinge_stress"].forEach((id) => { if (R.FAMILIES["flicker"] && R.FAMILIES["flicker"].pool.indexOf(id) < 0) R.FAMILIES["flicker"].pool.push(id); });
  ["pd_negotiate", "dock_fw", "tb_nvm_ver"].forEach((id) => { if (R.FAMILIES["usb"] && R.FAMILIES["usb"].pool.indexOf(id) < 0) R.FAMILIES["usb"].pool.push(id); });
  ["tb_nvm_ver", "dock_fw", "wifi_reseat", "esd", "read_ind"].forEach((id) => { if (R.FAMILIES["net"] && R.FAMILIES["net"].pool.indexOf(id) < 0) R.FAMILIES["net"].pool.push(id); });
  ["ssd_fw_ver", "hmb_disable", "cap_visual", "oc_off", "microcode_check"].forEach((id) => { if (R.FAMILIES["slow"] && R.FAMILIES["slow"].pool.indexOf(id) < 0) R.FAMILIES["slow"].pool.push(id); });
  ["backup"].forEach((id) => { if (R.FAMILIES["data"] && R.FAMILIES["data"].pool.indexOf(id) < 0) R.FAMILIES["data"].pool.push(id); });

  R.FACT_KB = {
  "sect": {
    "apple_flex": {
      "name": "Apple — Flexgate / butterfly",
      "note": "MacBook Pro Touch Bar era: flex backlight và bàn phím butterfly.",
      "src": [
        "https://www.ifixit.com/News/12903/flexgate",
        "https://www.ifixit.com/News/10229/macbook-pro-keyboard"
      ]
    },
    "dell_power": {
      "name": "Dell — sạc ID / pin phồng / BIOS",
      "note": "Adapter 1-wire, XPS swollen battery, BIOS Recovery Ctrl+Esc.",
      "src": [
        "https://www.dell.com/support/kbdoc/en-us/000125337/identify-ac-adapter-damage-on-dell-systems",
        "https://www.ifixit.com/Guide/Dell+XPS+15+9560+Battery++Replacement/145729",
        "https://www.dell.com/support/kbdoc/en-us/000132453/how-to-recover-the-bios-on-a-dell-computer-or-tablet"
      ]
    },
    "hp_bios": {
      "name": "HP — smart pin / Sure Start",
      "note": "Adapter smart pin và Sure Start BIOS recovery.",
      "src": [
        "https://support.hp.com/us-en/document/ish_1997719-1528356-16"
      ]
    },
    "lenovo_tb": {
      "name": "Lenovo — Thunderbolt / pin",
      "note": "TB NVM updates và Conservation Mode.",
      "src": [
        "https://pcsupport.lenovo.com/us/en/solutions/ht508988-critical-intel-thunderbolt-software-and-firmware-updates-thinkpad",
        "https://support.lenovo.com/us/en/solutions/ht103159"
      ]
    },
    "msi_modern": {
      "name": "MSI — Modern 14 B5M",
      "note": "Pin drain và Wi-Fi MT7921K field reports.",
      "src": [
        "https://uk.msi.com/faq/faq-4116",
        "https://us.msi.com/support/technical_details/NB_TypeC_TB_Charging"
      ]
    },
    "desktop_gpu": {
      "name": "Desktop — GPU nguồn / nhiệt",
      "note": "RTX 4090 12VHPWR, VRAM thermal pads.",
      "src": [
        "https://nvidia.custhelp.com/app/answers/detail/a_id/5413/~/power-connector-update-%E2%80%93-geforce-rtx-4090",
        "https://www.tomshardware.com/pc-components/gpus/rtx-3080-founders-edition-thermal-pads"
      ]
    },
    "desktop_cpu": {
      "name": "Desktop — CPU / socket",
      "note": "Intel Vmin, LGA1700 BCF, AM4 CPU pull, Ryzen training.",
      "src": [
        "https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/bug-check-0xc000021a--winlogin-fatal-error",
        "https://www.crucial.com/support/articles-faq-memory/ddr5-memory-training"
      ]
    },
    "storage": {
      "name": "Desktop — SSD / boot",
      "note": "Samsung 980/990 FW, WD HMB, BitLocker, WinRE.",
      "src": [
        "https://www.tomshardware.com/news/samsung-980-pro-ssd-failures-firmware-update",
        "https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/recovery-overview"
      ]
    }
  },
  "order": [
    "apple_flex",
    "dell_power",
    "hp_bios",
    "lenovo_tb",
    "msi_modern",
    "desktop_gpu",
    "desktop_cpu",
    "storage"
  ],
  "items": {
    "kb_flexgate": {
      "id": "kb_flexgate",
      "sect": "apple_flex",
      "title": "Flexgate MBP 13\" 2016",
      "brand": "Apple",
      "model": "MacBook Pro 13 2016 A1708",
      "symptom": "Stage-light, backlight tắt >40°",
      "cause": "Cáp flex backlight quá ngắn gãy",
      "fix": "Thay display / sửa flex",
      "diag": "flexgate_angle, ext_mon",
      "src": [
        "https://www.ifixit.com/News/12903/flexgate"
      ]
    },
    "kb_butterfly": {
      "id": "kb_butterfly",
      "sect": "apple_flex",
      "title": "Bàn phím butterfly",
      "brand": "Apple",
      "model": "MacBook Pro 2018",
      "symptom": "Phím lặp, kẹt",
      "cause": "Butterfly kẹt bụi/hỏng",
      "fix": "Thay top case/keyboard",
      "diag": "butterfly_keytest",
      "src": [
        "https://www.ifixit.com/News/10229/macbook-pro-keyboard"
      ]
    },
    "kb_dell_adapter": {
      "id": "kb_dell_adapter",
      "sect": "dell_power",
      "title": "Dell adapter Unknown",
      "brand": "Dell",
      "model": "Latitude 7480",
      "symptom": "Plugged in not charging, chậm",
      "cause": "Chân ID adapter/jack hỏng",
      "fix": "Thay sạc Dell zin / jack",
      "diag": "adapter_id_pin",
      "src": [
        "https://www.dell.com/support/kbdoc/en-us/000125337/identify-ac-adapter-damage-on-dell-systems"
      ]
    },
    "kb_xps_swollen": {
      "id": "kb_xps_swollen",
      "sect": "dell_power",
      "title": "XPS pin phồng",
      "brand": "Dell",
      "model": "XPS 15 9560",
      "symptom": "Trackpad không click",
      "cause": "Pin phồng",
      "fix": "Thay pin",
      "diag": "swollen_batt_vis",
      "src": [
        "https://www.ifixit.com/Guide/Dell+XPS+15+9560+Battery++Replacement/145729"
      ]
    },
    "kb_dell_bios_rec": {
      "id": "kb_dell_bios_rec",
      "sect": "dell_power",
      "title": "Dell BIOS Recovery",
      "brand": "Dell",
      "model": "XPS Latitude",
      "symptom": "Fan spin no POST",
      "cause": "BIOS corrupt",
      "fix": "Ctrl+Esc USB recovery",
      "diag": "bios_recovery_usb",
      "src": [
        "https://www.dell.com/support/kbdoc/en-us/000132453/how-to-recover-the-bios-on-a-dell-computer-or-tablet"
      ]
    },
    "kb_hp_smartpin": {
      "id": "kb_hp_smartpin",
      "sect": "hp_bios",
      "title": "HP smart pin",
      "brand": "HP",
      "model": "Pavilion 15",
      "symptom": "Unsupported adapter",
      "cause": "Sạc không smart pin",
      "fix": "Sạc HP zin",
      "diag": "hp_smartpin",
      "src": [
        "https://laptopgate.com/what-is-an-ac-smart-pin-in-an-hp-laptop/"
      ]
    },
    "kb_hp_surestart": {
      "id": "kb_hp_surestart",
      "sect": "hp_bios",
      "title": "HP Sure Start",
      "brand": "HP",
      "model": "EliteBook",
      "symptom": "Caps blink sau BIOS update",
      "cause": "BIOS corrupt",
      "fix": "Chờ Sure Start auto",
      "diag": "bios_recovery_usb",
      "src": [
        "https://support.hp.com/us-en/document/ish_1997719-1528356-16"
      ]
    },
    "kb_lenovo_tb": {
      "id": "kb_lenovo_tb",
      "sect": "lenovo_tb",
      "title": "ThinkPad Thunderbolt",
      "brand": "Lenovo",
      "model": "ThinkPad T480",
      "symptom": "Dock dead",
      "cause": "TB NVM cũ",
      "fix": "Flash TB driver+NVM",
      "diag": "tb_nvm_ver",
      "src": [
        "https://pcsupport.lenovo.com/us/en/solutions/ht508988-critical-intel-thunderbolt-software-and-firmware-updates-thinkpad"
      ]
    },
    "kb_conservation": {
      "id": "kb_conservation",
      "sect": "lenovo_tb",
      "title": "Conservation Mode 60%",
      "brand": "Lenovo",
      "model": "IdeaPad 5",
      "symptom": "Không sạc full",
      "cause": "Tính năng Vantage",
      "fix": "Tắt Conservation",
      "diag": "vantage_batt",
      "src": [
        "https://support.lenovo.com/us/en/solutions/ht103159"
      ]
    },
    "kb_msi_b5m_drain": {
      "id": "kb_msi_b5m_drain",
      "sect": "msi_modern",
      "title": "Modern 14 shutdown drain",
      "brand": "MSI",
      "model": "Modern 14 B5M",
      "symptom": "Pin tụt khi tắt",
      "cause": "Standby/EC",
      "fix": "Hibernate + EC reset",
      "diag": "bat_report",
      "src": [
        "https://uk.msi.com/faq/faq-4116"
      ]
    },
    "kb_msi_b5m_wifi": {
      "id": "kb_msi_b5m_wifi",
      "sect": "msi_modern",
      "title": "B5M Wi-Fi MT7921K",
      "brand": "MSI",
      "model": "Modern 14 B5M",
      "symptom": "Wi-Fi biến mất",
      "cause": "Card lỏng/MTK",
      "fix": "Reseat hoặc Intel AX",
      "diag": "wifi_reseat",
      "src": [
        "https://www.reddit.com/r/MSILaptops/comments/14ol0uv/wifi_issue_modern_14/"
      ]
    },
    "kb_msi_pd": {
      "id": "kb_msi_pd",
      "sect": "msi_modern",
      "title": "MSI USB-C PD",
      "brand": "MSI",
      "model": "Modern 14 H",
      "symptom": "PD không sạc",
      "cause": "Nhầm cổng",
      "fix": "Đúng cổng PD 20V",
      "diag": "pd_negotiate",
      "src": [
        "https://us.msi.com/support/technical_details/NB_TypeC_TB_Charging"
      ]
    },
    "kb_12vhpwr": {
      "id": "kb_12vhpwr",
      "sect": "desktop_gpu",
      "title": "RTX 4090 12VHPWR",
      "brand": "NVIDIA",
      "model": "RTX 4090 FE",
      "symptom": "Mùi cháy plug",
      "cause": "Plug chưa khớp",
      "fix": "Cắm lại + uốn dây",
      "diag": "visual_12vhpwr",
      "src": [
        "https://nvidia.custhelp.com/app/answers/detail/a_id/5413/~/power-connector-update-%E2%80%93-geforce-rtx-4090"
      ]
    },
    "kb_vram_pad": {
      "id": "kb_vram_pad",
      "sect": "desktop_gpu",
      "title": "GDDR6X VRAM nóng",
      "brand": "NVIDIA",
      "model": "RTX 3080",
      "symptom": "Artifact game",
      "cause": "Pad VRAM khô",
      "fix": "Thay thermal pad",
      "diag": "thermal_vram",
      "src": [
        "https://www.tomshardware.com/pc-components/gpus/rtx-3080-founders-edition-thermal-pads"
      ]
    },
    "kb_intel_vmin": {
      "id": "kb_intel_vmin",
      "sect": "desktop_cpu",
      "title": "Intel Vmin 13/14 gen",
      "brand": "Intel",
      "model": "i9-14900K",
      "symptom": "Crash tăng dần",
      "cause": "Vmin shift",
      "fix": "BIOS microcode 0x12B",
      "diag": "microcode_check",
      "src": [
        "https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/bug-check-0xc000021a--winlogin-fatal-error"
      ]
    },
    "kb_lga_bcf": {
      "id": "kb_lga_bcf",
      "sect": "desktop_cpu",
      "title": "LGA1700 contact frame",
      "brand": "Intel",
      "model": "i7-13700K",
      "symptom": "Core delta nóng",
      "cause": "ILM cong IHS",
      "fix": "BCF + repaste",
      "diag": "contact_frame",
      "src": [
        "https://www.tomshardware.com/reviews/thermalright-lga1700-bcf-contact-frame"
      ]
    },
    "kb_am4_pull": {
      "id": "kb_am4_pull",
      "sect": "desktop_cpu",
      "title": "AM4 CPU dính tản",
      "brand": "AMD",
      "model": "Ryzen 5600X",
      "symptom": "Chân cong",
      "cause": "Kéo CPU khi tháo tản",
      "fix": "Nắn/chân CPU",
      "diag": "am4_cooler_rule",
      "src": [
        "https://www.amd.com/en/support/kb/faq/cpu-pga-installation"
      ]
    },
    "kb_ddr5_train": {
      "id": "kb_ddr5_train",
      "sect": "desktop_cpu",
      "title": "DDR5 training AM5",
      "brand": "AMD",
      "model": "Ryzen 7900",
      "symptom": "Đen màn vài phút",
      "cause": "Training DDR5",
      "fix": "Chờ, không tắt",
      "diag": "ddr5_train_wait",
      "src": [
        "https://www.crucial.com/support/articles-faq-memory/ddr5-memory-training"
      ]
    },
    "kb_980_fw": {
      "id": "kb_980_fw",
      "sect": "storage",
      "title": "Samsung 980 Pro FW",
      "brand": "Samsung",
      "model": "980 PRO",
      "symptom": "SMART 0E",
      "cause": "FW 3B2QGXA7",
      "fix": "Update 5B2QGXA7+",
      "diag": "ssd_fw_ver",
      "src": [
        "https://www.tomshardware.com/news/samsung-980-pro-ssd-failures-firmware-update"
      ]
    },
    "kb_990_fw": {
      "id": "kb_990_fw",
      "sect": "storage",
      "title": "Samsung 990 Pro health",
      "brand": "Samsung",
      "model": "990 PRO",
      "symptom": "Health tụt nhanh",
      "cause": "FW bug",
      "fix": "Update 1B2QJXD7+",
      "diag": "ssd_fw_ver",
      "src": [
        "https://www.tomshardware.com/news/samsung-990-pro-firmware-update-released-ssd-health"
      ]
    },
    "kb_wd_hmb": {
      "id": "kb_wd_hmb",
      "sect": "storage",
      "title": "WD SN770 HMB 24H2",
      "brand": "WD",
      "model": "SN770",
      "symptom": "BSOD storage",
      "cause": "HMB bug",
      "fix": "Disable HMB/driver",
      "diag": "hmb_disable",
      "src": [
        "https://support-en.wd.com/app/answers/detail/a_id/36458"
      ]
    },
    "kb_bitlocker": {
      "id": "kb_bitlocker",
      "sect": "storage",
      "title": "BitLocker sau BIOS",
      "brand": "Microsoft",
      "model": "BitLocker TPM",
      "symptom": "Recovery key screen",
      "cause": "PCR change",
      "fix": "Nhập key / suspend trước flash",
      "diag": "bitlocker_key",
      "src": [
        "https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/recovery-overview"
      ]
    },
    "kb_winre": {
      "id": "kb_winre",
      "sect": "storage",
      "title": "WinRE 0x80070643",
      "brand": "Microsoft",
      "model": "Windows 10 22H2",
      "symptom": "Update fail",
      "cause": "WinRE nhỏ",
      "fix": "Extend partition",
      "diag": "winre_size",
      "src": [
        "https://support.microsoft.com/en-us/servicing/os/windows/2024/02/kb5035679-instructions-to-run-a-script-to-resize-the-recovery-partition-to-install-a-winre-update"
      ]
    },
    "kb_boot_7b": {
      "id": "kb_boot_7b",
      "sect": "storage",
      "title": "INACCESSIBLE_BOOT 0x7B",
      "brand": "Microsoft",
      "model": "Windows",
      "symptom": "BSOD sau đổi RAID",
      "cause": "Storage mode mismatch",
      "fix": "Revert AHCI/RAID",
      "diag": "sata_ahci",
      "src": [
        "https://learn.microsoft.com/en-us/troubleshoot/windows-client/performance/stop-error-7b"
      ]
    },
    "kb_event41": {
      "id": "kb_event41",
      "sect": "desktop_gpu",
      "title": "Event 41 no bugcheck",
      "brand": "Generic",
      "model": "Gaming PC",
      "symptom": "Tắt khi game",
      "cause": "PSU sag",
      "fix": "Thay PSU",
      "diag": "event41_log",
      "src": [
        "https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/bug-check-0x124-whea-uncorrectable-error"
      ]
    },
    "kb_cmos": {
      "id": "kb_cmos",
      "sect": "desktop_cpu",
      "title": "Pin CMOS CR2032",
      "brand": "Generic",
      "model": "Desktop",
      "symptom": "Mất giờ",
      "cause": "Pin cạn",
      "fix": "Thay CR2032",
      "diag": "cmos",
      "src": []
    },
    "kb_caps_plague": {
      "id": "kb_caps_plague",
      "sect": "dell_power",
      "title": "Tụ phồng OptiPlex",
      "brand": "Dell",
      "model": "OptiPlex GX620",
      "symptom": "Reset random",
      "cause": "Capacitor plague",
      "fix": "Recap main",
      "diag": "cap_visual",
      "src": []
    },
    "kb_flex_hp": {
      "id": "kb_flex_hp",
      "sect": "hp_bios",
      "title": "HP eDP hinge flicker",
      "brand": "HP",
      "model": "Envy x360",
      "symptom": "Nhấp nháy theo góc",
      "cause": "Cáp eDP mòn",
      "fix": "Thay cáp LCD",
      "diag": "hinge_stress",
      "src": []
    },
    "kb_legion_hinge": {
      "id": "kb_legion_hinge",
      "sect": "lenovo_tb",
      "title": "Legion 7i hinge",
      "brand": "Lenovo",
      "model": "Legion 7i 2020",
      "symptom": "Sọc màn",
      "cause": "Hinge mount gãy",
      "fix": "Thay bản lề",
      "diag": "hinge",
      "src": []
    },
    "kb_asus_fan_err": {
      "id": "kb_asus_fan_err",
      "sect": "desktop_cpu",
      "title": "ASUS CPU Fan Error",
      "brand": "ASUS",
      "model": "PRIME B560",
      "symptom": "F1 loop",
      "cause": "Cắm sai header",
      "fix": "Cắm CPU_FAN",
      "diag": "fan_rpm",
      "src": [
        "https://www.asus.com/support/faq/1042678/"
      ]
    },
    "kb_asus_rog_lm": {
      "id": "kb_asus_rog_lm",
      "sect": "msi_modern",
      "title": "ROG liquid metal",
      "brand": "ASUS",
      "model": "ROG Strix",
      "symptom": "CPU nóng",
      "cause": "LM pump-out",
      "fix": "Repaste",
      "diag": "paste",
      "src": []
    },
    "kb_acer_crisis": {
      "id": "kb_acer_crisis",
      "sect": "hp_bios",
      "title": "Acer Crisis Recovery",
      "brand": "Acer",
      "model": "Nitro 5",
      "symptom": "Sau flash BIOS",
      "cause": "BIOS corrupt",
      "fix": "Fn+Esc USB",
      "diag": "bios_recovery_usb",
      "src": [
        "https://community.acer.com/en/en/kb/articles/17104-notebook-powers-on-with-no-image-on-the-display"
      ]
    },
    "kb_dock_wd19": {
      "id": "kb_dock_wd19",
      "sect": "dell_power",
      "title": "Dell WD19 firmware",
      "brand": "Dell",
      "model": "WD19TB",
      "symptom": "Dock sau sleep",
      "cause": "FW cũ",
      "fix": "Update dock FW",
      "diag": "dock_fw",
      "src": []
    },
    "kb_x3d_burn": {
      "id": "kb_x3d_burn",
      "sect": "desktop_cpu",
      "title": "Ryzen 7000X3D burn",
      "brand": "AMD",
      "model": "7800X3D",
      "symptom": "Cháy socket",
      "cause": "SoC high pre-AGESA",
      "fix": "Flash BIOS AGESA 1.0.0.7+",
      "diag": "bios_ver",
      "src": [
        "https://www.amd.com/en/support/kb/faq/am5-ryzen-7000-series-cpu-pc-bios-update"
      ]
    },
    "kb_tdr_nvidia": {
      "id": "kb_tdr_nvidia",
      "sect": "desktop_gpu",
      "title": "NVIDIA TDR",
      "brand": "NVIDIA",
      "model": "RTX 4070",
      "symptom": "Màn đen game",
      "cause": "Driver TDR",
      "fix": "Rollback driver",
      "diag": "driver_rb",
      "src": []
    },
    "kb_aio_pump": {
      "id": "kb_aio_pump",
      "sect": "desktop_cpu",
      "title": "AIO pump dead",
      "brand": "Corsair",
      "model": "H100i",
      "symptom": "CPU 100C",
      "cause": "Bơm hỏng",
      "fix": "Thay AIO",
      "diag": "pump",
      "src": []
    },
    "kb_fastboot_nvme": {
      "id": "kb_fastboot_nvme",
      "sect": "storage",
      "title": "Fast Boot miss NVMe",
      "brand": "Generic",
      "model": "NVMe desktop",
      "symptom": "Boot device not found",
      "cause": "Fast Startup",
      "fix": "Tắt fast boot",
      "diag": "fastboot_off",
      "src": []
    },
    "kb_seagate_bsy": {
      "id": "kb_seagate_bsy",
      "sect": "storage",
      "title": "Seagate BSY 3TB",
      "brand": "Seagate",
      "model": "ST3000DM001",
      "symptom": "0 LBA",
      "cause": "Firmware lock",
      "fix": "Lab recovery",
      "diag": "drive_noise",
      "src": []
    },
    "kb_realtek_8125": {
      "id": "kb_realtek_8125",
      "sect": "lenovo_tb",
      "title": "RTL8125 drop",
      "brand": "Realtek",
      "model": "RTL8125",
      "symptom": "LAN flap",
      "cause": "Driver/Green Ethernet",
      "fix": "Reset driver",
      "diag": "lan",
      "src": []
    },
    "kb_c000021a": {
      "id": "kb_c000021a",
      "sect": "storage",
      "title": "Boot loop 0xC000021A",
      "brand": "Microsoft",
      "model": "Windows 11",
      "symptom": "Restart loop",
      "cause": "Corrupt winlogon",
      "fix": "Uninstall KB / DISM",
      "diag": "stopcode",
      "src": [
        "https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/bug-check-0xc000021a--winlogin-fatal-error"
      ]
    },
    "kb_sn550": {
      "id": "kb_sn550",
      "sect": "storage",
      "title": "WD SN550 slow write",
      "brand": "WD",
      "model": "SN550",
      "symptom": "Copy chậm",
      "cause": "Silent NAND",
      "fix": "Nâng SSD",
      "diag": "smart",
      "src": []
    }
  }
};

  const NEW = [
    {
      id: "flt_mac_flexgate_16", fam: "flicker", dev: "lap",
      brand: "Apple", model: "MacBook Pro 13 2016 A1708 A1706",
      name: "MacBook Pro 13\" 2016: viền sáng stage-light, tắt đèn nền khi mở nắp", tag: "Flexgate", price: 650000, diff: 1.1,
      say: [
              "Màn hình MacBook cứ mở rộng là tối đen, đóng lại gần thì có hình!",
              "Dưới đáy màn hình có vệt sáng như đèn sân khấu, càng mở nắp càng tối..."
      ],
      find: {
        ask: "!Khách kể: MacBook Pro 13 inch 2016 Touch Bar; khoảng 90° màn hình tắt đèn nền; soi đèn pin vẫn thấy hình mờ.",
        flexgate_angle: "!Mở chậm: dưới 40° đèn nền ổn; quá 40° backlight tắt hẳn — dấu hiệu flexgate.",
        ext_mon: "Màn hình ngoài USB-C bình thường.",
        hinge: "Góc nắp quyết định backlight, không phải driver.",
      },
      key: ["ask","flexgate_angle","ext_mon"],
      cause: "Cáp flex backlight quá ngắn, gãy mỏi (flexgate) — gắn trong cụm màn", fix: "replace_display_asm", alt: ["replace_lcd_cable","replace_panel"],
      why: "Flexgate trên MBP 13\" 2016: cáp backlight bị kéo căng mỗi lần mở nắp, thường gãy trước. Flashlight test còn hình chứng tỏ panel sống, chỉ mất đèn nền. Apple chỉ hỗ trợ một số serial; ngoài chương trình phải thay cụm màn hoặc sửa flex cấp component — không chỉ đổi cáp rời."
    },
    {
      id: "flt_mac_flexgate_late", fam: "flicker", dev: "lap",
      brand: "Apple", model: "MacBook Pro 15 2017 A1707",
      name: "MacBook Pro 15\" 2017: stage-light, Apple báo thay cả màn $600+", tag: "Flexgate", price: 720000, diff: 1.2,
      say: [
              "Apple bảo phải thay nguyên màn hình, giá quá cao!",
              "Viền dưới màn hình sáng lạ, mở nắp rộng là đen..."
      ],
      find: {
        ask: "!Khách kể: MBP 15\" 2017, Apple Store báo thay display assembly; triệu chứng giống flexgate.",
        flexgate_angle: "!Đèn nền mất khi mở quá khoảng 40°, viền dưới có vệt sáng stage-light.",
        hinge: "Mở đóng làm thay đổi đèn nền rõ rệt.",
      },
      key: ["ask","flexgate_angle","hinge"],
      cause: "Cáp flex backlight Touch Bar era gãy (flexgate, không trong chương trình miễn phí)", fix: "flexgate_micro", alt: ["replace_display_asm","replace_panel"],
      why: "Cùng thiết kế flex ngắn với đời 2016; 15\" và 2017 không thuộc chương trình miễn phí. Shop có thể nối dài/replace flex thay vì cả màn. Đừng thay logic board hay pin khi chỉ mất backlight theo góc nắp."
    },
    {
      id: "flt_mac_butterfly", fam: "keyboard", dev: "lap",
      brand: "Apple", model: "MacBook Pro 13 2018 A1989 butterfly",
      name: "MacBook butterfly: phím lặp, kẹt, Spacebar chết", tag: "Bàn phím butterfly", price: 580000, diff: 1,
      say: [
              "Gõ chữ bị lặp lại liên tục, phím Spacebar không ăn!",
              "Bàn phím MacBook mỏng, có phím kẹt như dính keo..."
      ],
      find: {
        ask: "!Khách kể: MBP 2018 keyboard butterfly; phím lặp ký tự, Spacebar đôi khi không nhận.",
        butterfly_keytest: "!Sau xịt khí nén tại 75°: vẫn còn phím E lặp và Spacebar chết; bàn phím ngoài USB gõ bình thường.",
        kb_ext: "Bàn phím USB hoạt động tốt — lỗi phần cứng bàn phím máy.",
      },
      key: ["ask","butterfly_keytest","kb_ext"],
      cause: "Cơ chế butterfly kẹt bụi / hỏng (top case trên đời Intel)", fix: "replace_topcase", alt: ["replace_keyboard","clean_fan"],
      why: "Butterfly siêu mỏng dễ kẹt hạt bụi; chương trình miễn phí đã kết thúc. Intel 2016–2019 thường phải thay top case. Vệ sinh khí nén là bước đầu nhưng phím Spacebar không nên bật nắp tự ý. Không phải lỗi macOS."
    },
    {
      id: "flt_mac_batt_1pct", fam: "battery", dev: "lap",
      brand: "Apple", model: "MacBook Pro 15 2017",
      name: "MacBook báo 1% pin, Service Recommended, không lên trên 1%", tag: "Pin Mac", price: 520000, diff: 0.9,
      say: [
              "MacBook cứ báo 1% pin mãi, không sạc lên được!",
              "Battery Health báo Service Recommended dù máy còn mới dùng..."
      ],
      find: {
        ask: "!Khách kể: MBP 2016/2017; pin kẹt 1%, System Information báo Service Recommended.",
        bat_report: "!Dung lượng đầy thấp bất thường; pin không tăng dù cắm sạc cả đêm.",
        charger_try: "Sạc chính hãng, cổng USB-C khác: vẫn 1%.",
      },
      key: ["ask","bat_report","charger_try"],
      cause: "Lỗi pin theo chương trình Apple (cell/PMIC báo Service Recommended)", fix: "replace_battery", alt: ["replace_charger","replace_board"],
      why: "Apple từng có chương trình thay pin miễn phí cho triệu chứng 1% + Service Recommended. Chẩn đoán bằng Battery Health, không phải adapter 5V. Thay pin/top case (Intel) là hướng đúng, không cài lại macOS."
    },
    {
      id: "flt_dell_adapter_id", fam: "battery", dev: "lap",
      brand: "Dell", model: "Latitude 7480 Inspiron 7569",
      name: "Dell báo AC adapter cannot be determined, sạc chậm", tag: "Sạc Dell ID", price: 280000, diff: 0.8,
      say: [
              "Laptop Dell báo không nhận sạc, máy chạy rất chậm khi cắm điện!",
              "Cắm sạc mà BIOS báo Unknown adapter, wiggle đầu sạc thì nhảy wattage..."
      ],
      find: {
        ask: "!Khách kể: sạc Dell 90W; BIOS F2 báo AC Adapter Unknown; CPU bị giới hạn khi cắm sạc.",
        adapter_id_pin: "!Vào BIOS: AC Adapter = Unknown. Lắc đầu jack: trường nhảy Unknown ↔ 90W — chân ID/data lỏng.",
        charger_try: "!Sạc Dell chính hãng khác trên máy: nhận đủ 90W. Sạc khách lên máy khác: cũng Unknown — lỗi sạc hoặc chân tâm.",
        dc_jack: "Giắc barrel không cháy; nhưng chân tâm data có thể lỏng.",
      },
      key: ["ask","adapter_id_pin","charger_try"],
      cause: "Chân ID 1-wire (DS250x) trên adapter hoặc DC jack hỏng/lỏng", fix: "clone_id_adapter", alt: ["replace_dcjack","replace_board"],
      why: "Dell đọc wattage qua chân tâm data, không phải 19,5V. Unknown + throttle là đặc trưng. Cross-test tách adapter vs jack. Thay sạc chính hãng hoặc jack; không bypass được pin ID. Không thay pin laptop."
    },
    {
      id: "flt_dell_bios_corrupt", fam: "nodisp", dev: "lap",
      brand: "Dell", model: "XPS 15 9570",
      name: "Dell XPS: cập nhật BIOS xong fan quay, màn đen, nháy LED 3-6", tag: "BIOS Dell", price: 120000, diff: 0.7,
      say: [
              "Cập nhật BIOS Dell xong máy không lên hình, fan quay ào ào!",
              "Đèn LED nháy 3 lần rồi 6 lần, màn hình đen..."
      ],
      find: {
        ask: "!Khách kể: cập nhật BIOS qua Windows bị mất điện; giờ không POST, LED pattern 3,6.",
        dbg_led: "!LED nháy 3,6 theo Dell: BIOS corrupt.",
        ext_mon: "Không có hình.",
        bios_recovery_usb: "!Giữ Ctrl+Esc cắm AC: vào BIOS Recovery, chọn Recover từ USB recovery đúng service tag.",
      },
      key: ["ask","bios_recovery_usb","drain"],
      cause: "BIOS/UEFI hỏng do cập nhật gián đoạn (cần BIOS Recovery Dell)", fix: "dell_bios_usb", alt: ["recover_bios","replace_board"],
      why: "Dell document BIOS Recovery Ctrl+Esc + USB ≥2GB với file đúng tag. LED 3,6 là corrupt BIOS, không phải RAM. Không thay màn hình hay pin. BitLocker có thể khóa sau recovery — nhắc khách."
    },
    {
      id: "flt_xps_swollen_9560", fam: "battery", dev: "lap",
      brand: "Dell", model: "XPS 15 9560 6GTPY",
      name: "XPS 15 9560: trackpad không bấm được, đáy máy cong", tag: "Pin phồng", price: 480000, diff: 0.9,
      say: [
              "Trackpad XPS không click được, đáy laptop cong lên!",
              "Mình sợ pin cháy, máy vẫn lên nhưng nút chuột cứng..."
      ],
      find: {
        ask: "!Khách kể: XPS 15 9560, trackpad cao, click cứng; dùng 4 năm.",
        swollen_batt_vis: "!Tháo nắp: pack 97Wh phồng, đẩy trackpad lên. Một cell bung rõ.",
        inspect: "!Dell khuyến cáo không dùng pin phồng; không xiên hay uốn pack.",
        bat_report: "Báo cáo pin vẫn có dung lượng — không tin % khi đã phồng bằng mắt.",
      },
      key: ["ask","esd","swollen_batt_vis"],
      cause: "Pin lithium phồng (swollen) đẩy trackpad và vỏ máy", fix: "replace_battery", alt: ["replace_panel","replace_board"],
      why: "Swollen battery XPS 9560 là case kinh điển: trackpad hỏng cơ học do pin, không do trackpad. Xả pin (chạy hết), thay pack chính hãng, không ráp lại pin cũ. Bat report có thể vẫn “Good”."
    },
    {
      id: "flt_xps_swollen_13", fam: "battery", dev: "lap",
      brand: "Dell", model: "XPS 13 9360",
      name: "XPS 13: trackpad lệch, vỏ nhô lên do pin phồng", tag: "Pin phồng", price: 420000, diff: 0.85,
      say: [
              "XPS 13 của mình trackpad lõm lệch, vỏ nhô nhẹ bên trái!",
              "Ấn trackpad không có tiếng click trái..."
      ],
      find: {
        swollen_batt_vis: "!Pin 56Wh phồng nhẹ, ép trackpad. Visual là tiêu chuẩn vàng.",
        bat_report: "Vẫn báo healthy trong BIOS — mâu thuẫn với phồng vật lý.",
        inspect: "Không mùi khét nhưng cần thay gấp.",
      },
      key: ["ask","swollen_batt_vis","bat_report"],
      cause: "Pin XPS 13 phồng làm biến dạng top case", fix: "replace_battery", alt: ["replace_panel","drain_power"],
      why: "Notebookcheck/Dell: pin phồng đẩy trackpad. Thay pin → trackpad về bình thường. Không thay trackpad riêng trước khi tháo pin."
    },
    {
      id: "flt_xps_coil_whine", fam: "noise", dev: "lap",
      brand: "Dell", model: "XPS 15 9570",
      name: "XPS 15 9570: rít cao khi cuộn trang, nhẹ hơn khi rút sạc", tag: "Coil whine", price: 0, diff: 0.6,
      say: [
              "Laptop Dell kêu rít cao khi lướt web, rút sạc là hết!",
              "Tiếng huýt bên trái bàn phím, khó chịu khi làm việc..."
      ],
      find: {
        coil_whine: "!Tiếng rít đổi theo FPS cuộn Chrome/Word; rút AC gần như hết. BIOS 1.7 có thể tái phát theo Notebookcheck.",
        charger_try: "Thử adapter khác: vẫn có tiếng trên AC.",
        temps: "Nhiệt CPU/GPU bình thường, không throttle.",
      },
      key: ["ask","coil_whine","charger_try"],
      cause: "Coil whine mạch nguồn/VRM (thiết kế board, BIOS có thể giảm nhẹ)", fix: "rollback_bios", alt: ["replace_board","replace_charger"],
      why: "Dell BIOS 1.3.1 từng mitigate coil whine 9570. Đây không phải quạt hay ổ cứng. Thay board thường không hết hẳn. Hạ/ nâng BIOS theo tài liệu hoặc chấp nhận — không thay GPU."
    },
    {
      id: "flt_xps_throttle_9500", fam: "slow", dev: "lap",
      brand: "Dell", model: "XPS 15 9500",
      name: "XPS 15 9500: game được 2 phút rồi tụt FPS sau BIOS mới", tag: "Throttle BIOS", price: 0, diff: 0.75,
      say: [
              "Cập nhật BIOS xong game bị giậm FPS sau vài phút chơi!",
              "CPU tụt còn 1.8 GHz dù quạt vẫn quay..."
      ],
      find: {
        ask: "!Khách kể: BIOS 1.4.0; sau ~2 phút stress CPU còn ~1.8 GHz.",
        temps: "!Nhiệt chưa tới 100°C nhưng power limit tụt; Ultra Performance đã bật.",
        taskmgr: "!CPU % giảm khi power limit nhả. Cộng đồng báo rollback 1.3.1 giúp.",
      },
      key: ["ask","temps","taskmgr"],
      cause: "BIOS 1.4.0 gây giới hạn công suất CPU bất thường (cộng đồng XPS 9500)", fix: "rollback_bios", alt: ["repaste","replace_fan"],
      why: "Đây là giới hạn firmware, không phải keo khô trong 2 phút đầu. So sánh BIOS version và hành vi stress. Rollback hoặc chờ bản fix Dell. Vệ sinh quạt không giải quyết power cap."
    },
    {
      id: "flt_dell_dock_wd19", fam: "usb", dev: "lap",
      brand: "Dell", model: "Latitude 7420 WD19TB",
      name: "Dock Dell WD19: màn ngoài mất sau ngủ, USB chập chờn", tag: "Dock Dell", price: 180000, diff: 0.85,
      say: [
              "Cắm dock Dell màn ngoài hay mất sau khi máy ngủ!",
              "WD19 cứ phải rút cắm lại mới nhận HDMI..."
      ],
      find: {
        ask: "!Khách kể: WD19TB + laptop Dell; sau sleep màn ngoài không lên, rút USB-C là lại được.",
        dock_fw: "!Firmware dock cũ; cập nhật Dell Dock Firmware + driver Thunderbolt: ổn định hơn.",
        drain: "Rút dock 30s: tạm thời hết lỗi.",
        usb_port: "Cổng USB-A trên dock đôi khi dropout cùng lúc HDMI.",
      },
      key: ["ask","dock_fw","usb_port"],
      cause: "Firmware dock WD19/TB lỗi thời hoặc driver TB chưa đồng bộ", fix: "update_dock_fw", alt: ["reset_net","replace_board"],
      why: "Dell ghi nhận wake-from-sleep với WD19 cần cập nhật firmware dock và driver. Không thay màn laptop. Thử FW trước khi đổi dock/cáp."
    },
    {
      id: "flt_lat_dc_charge", fam: "power", dev: "lap",
      brand: "Dell", model: "Latitude 7480",
      name: "Latitude: sạc chỉ vào khi giữ đầu jack", tag: "DC jack", price: 320000, diff: 0.9,
      say: [
              "Cắm sạc Latitude phải giữ tay mới sạc, thả ra là mất điện!",
              "Jack sạc có vẻ lỏng, đèn nhấp nháy..."
      ],
      find: {
        dc_jack: "!Giắc DC lung lay, chân tâm và barrel có khe. Giữ đầu jack: máy sạc.",
        adapter_id_pin: "Khi chập tay: BIOS nhận adapter; thả ra Unknown.",
        charger_try: "Adapter tốt, lỗi tại jack máy.",
      },
      key: ["ask","dc_jack","charger_try"],
      cause: "DC-in jack hỏng cơ học / hàn chân ID", fix: "replace_dcjack", alt: ["replace_charger","replace_board"],
      why: "Wiggle test = jack, không phải PSU brick. Dell ID line qua jack — lỏng gây Unknown và không sạc. Hàn/thay jack; adapter vẫn tốt."
    },
    {
      id: "flt_optiplex_caps", fam: "power", dev: "pc",
      brand: "Dell", model: "OptiPlex GX620 GX745",
      name: "OptiPlex cũ: tự reset, đồng hồ sai, tụ phồng quanh CPU", tag: "Tụ phồng", price: 450000, diff: 1.15,
      say: [
              "Máy Dell cũ cứ bật được một lúc rồi tắt, đồng hồ BIOS về 2007!",
              "Trên main có mấy cái tụ nhô lên đỉnh..."
      ],
      find: {
        cap_visual: "!Nhiều tụ điện phồng đỉnh gần khe CPU/RAM.",
        inspect: "!Có mùi khét nhẹ khi chạy lâu.",
        cmos: "Xóa CMOS chỉ tạm — lại mất ngày giờ.",
        psu_tester: "Nguồn ripple cao khi tải (tụ lọc kém).",
      },
      key: ["ask","inspect","esd","cap_visual"],
      cause: "Tụ điện phồng trên mainboard (capacitor plague)", fix: "replace_caps", alt: ["replace_board","replace_psu"],
      why: "OptiPlex đời capacitor plague: tụ phồng → reset và thời gian sai. Thay tụ recap hoặc đổi main. Thay PSU alone không hết nếu tụ VRM main hỏng."
    },
    {
      id: "flt_optiplex_psu_bist", fam: "power", dev: "pc",
      brand: "Dell", model: "OptiPlex 7080",
      name: "Dell máy bàn: không lên, test BIST nguồn báo lỗi", tag: "PSU BIST", price: 380000, diff: 0.85,
      say: [
              "Máy Dell bàn bấm nút test trên nguồn đèn nháy đỏ!",
              "Không lên nguồn, LED nguồn báo lỗi BIST..."
      ],
      find: {
        psu_bist: "!Nhấn BIST trên PSU Dell: LED nhấp nháy, quạt giật rồi dừng — PSU fail self-test.",
        led: "!Không có 5VSB lên main.",
        psu_clip: "Kẹp giấy cũng không quay quạt đều.",
      },
      key: ["ask","psu_bist","led"],
      cause: "PSU Dell hỏng (BIST fail)", fix: "replace_psu", alt: ["reseat_cables","replace_board"],
      why: "Dell BIST là bước chuẩn trước khi đổi main. LED nháy + không 5VSB → thay PSU đúng watt OEM. Không thay RAM."
    },
    {
      id: "flt_hp_smartpin", fam: "battery", dev: "lap",
      brand: "HP", model: "HP Pavilion 15-da0xxx smart pin",
      name: "HP báo adapter không hỗ trợ, đầu sạc xanh smart pin", tag: "HP smart pin", price: 260000, diff: 0.75,
      say: [
              "Sạc HP mới mua máy không nhận, báo không đúng adapter!",
              "Đầu sạc xanh mà laptop HP cứ báo lỗi smart pin..."
      ],
      find: {
        hp_smartpin: "!BIOS/UEFI: adapter unsupported; đầu 4.5 mm smart pin không khớp mã HP.",
        charger_try: "!Sạc HP chính hãng cũ: máy sạc bình thường.",
        ask: "Khách mua sạc generic 65W không smart pin.",
      },
      key: ["ask","hp_smartpin","charger_try"],
      cause: "Adapter không smart pin HP / ID không hợp lệ", fix: "clone_id_adapter", alt: ["replace_dcjack","replace_battery"],
      why: "HP dùng smart pin giao tiếp — generic chỉ có nguồn. Cross-test chứng minh máy OK. Thay sạc HP đúng series; không thay pin."
    },
    {
      id: "flt_hp_surestart", fam: "nodisp", dev: "lap",
      brand: "HP", model: "HP EliteBook 840 G8",
      name: "HP EliteBook: cập nhật BIOS lỗi, Caps Lock nháy, Sure Start sửa", tag: "Sure Start", price: 90000, diff: 0.65,
      say: [
              "Cập nhật BIOS HP xong màn đen, đèn Caps Lock nháy loạn!",
              "Máy EliteBook cứ khởi động lại, không vào Windows..."
      ],
      find: {
        ask: "!Khách kể: BIOS update interrupted; màn đen, Caps Lock blink.",
        bios_recovery_usb: "!HP Sure Start (Automatic): cắm AC chờ 3–6 phút, máy tự flash backup BIOS.",
        drain: "Ép tắt trong lúc Sure Start chạy: rủi ro gạch main.",
      },
      key: ["ask","bios_recovery_usb","drain"],
      cause: "BIOS corrupt — Sure Start đang tự phục hồi từ bản sao cô lập", fix: "hp_surestart_wait", alt: ["surestart_manual","replace_board"],
      why: "HP Sure Start không cho recovery USB thủ công trên nhiều model — phải chờ automatic. Không tháo RAM. Manual recovery chỉ khi policy Manual (8 blink)."
    },
    {
      id: "flt_hp_spectre_swollen", fam: "battery", dev: "lap",
      brand: "HP", model: "HP Spectre x360 15",
      name: "Spectre x360: đáy cong, không đóng nắp phẳng", tag: "Pin phồng", price: 500000, diff: 0.95,
      say: [
              "Laptop HP Spectre không đóng nắp khít, đáy cong!",
              "Mình sợ pin cháy, máy nóng ở đáy..."
      ],
      find: {
        swollen_batt_vis: "!Pin 4-cell phồng, đẩy vỏ nhôm.",
        inspect: "Không rò acid nhưng pack phải thay ngay.",
        bat_report: "Dung lượng còn 78% — không tin khi đã phồng.",
      },
      key: ["ask","swollen_batt_vis"],
      cause: "Pin Spectre phồng (swollen)", fix: "replace_battery", alt: ["replace_panel","repaste"],
      why: "HP Spectre nhiều model 15\" dính swollen. An toàn: ngừng sạc, thay pack. Không ép đóng nắp."
    },
    {
      id: "flt_hp_hinge_flicker", fam: "flicker", dev: "lap",
      brand: "HP", model: "HP Envy x360 15",
      name: "Envy x360: màn nhấp nháy khi gập mở", tag: "Cáp eDP", price: 380000, diff: 1,
      say: [
              "Màn HP cứ gập một tí là nhấp nháy hoặc tối người!",
              "Góc màn khoảng 90 độ thì hình ổn định..."
      ],
      find: {
        hinge_stress: "!Nhấp nháy/ blackout đúng góc bản lề, không đổi trên màn hình ngoài.",
        hinge: "Đúng pattern eDP wear tại hinge.",
        ext_mon: "HDMI ổn định 100%.",
      },
      key: ["ask","hinge_stress","ext_mon"],
      cause: "Cáp eDP mòn tại bản lề (flicker theo góc nắp)", fix: "replace_lcd_cable", alt: ["replace_panel","rollback_driver"],
      why: "HP hinge eDP: external OK + angle-dependent = cáp LCD, không GPU. Thay cáp eDP hoặc panel nếu cáp gắn liền."
    },
    {
      id: "flt_hp_elitebook_pwr", fam: "power", dev: "lap",
      brand: "HP", model: "HP EliteBook 8470p",
      name: "EliteBook cũ: không lên, Caps/Scroll Lock nháy", tag: "Không nguồn", price: 350000, diff: 1,
      say: [
              "EliteBook bấm nguồn không lên, đèn Caps nháy!",
              "Nút nguồn đôi khi phải bấm nhiều lần..."
      ],
      find: {
        ask: "!Khách kể: 8470p; không POST; Caps/Scroll blink.",
        dc_jack: "Jack DC có vết cháy nhẹ.",
        drain: "!Hard reset AC+pin: vẫn không lên.",
        charger_try: "Sạc OEM OK voltage.",
      },
      key: ["ask","charger_try","dc_jack"],
      cause: "Mạch sạc / DC jack / nút nguồn lỗi trên đời EliteBook 84xx", fix: "replace_dcjack", alt: ["replace_power_btn","replace_board"],
      why: "Dòng 8470p nổi tiếng jack và power button. Blink codes khác BIOS corrupt. Đo sạc rồi thay jack/power path trước main."
    },
    {
      id: "flt_hp_omen_heat", fam: "heat", dev: "lap",
      brand: "HP", model: "HP Omen 16 2023",
      name: "Omen 16: chơi game quạt gầm, FPS tụt sau 10 phút", tag: "Quá nhiệt", price: 320000, diff: 0.9,
      say: [
              "Laptop HP Omen chơi game nóng, quạt om sòm rồi giậm FPS!",
              "Mới mua được 6 tháng mà đã throttle..."
      ],
      find: {
        temps: "!HWiNFO: CPU 97°C, GPU hotspot 88°C sau 10 phút; power limit giảm.",
        dust: "!Bụi kín cửa gió và khe tản.",
        fan_rpm: "RPM max nhưng nhiệt vẫn cao.",
      },
      key: ["ask","temps","dust"],
      cause: "Bụi bám + cần vệ sinh và keo lại (thermal paste)", fix: "repaste", alt: ["clean_fan","replace_fan"],
      why: "Omen gaming cần vệ sinh định kỳ. Dust + paste factory → throttle. Repaste+clean trước khi đổi fan. Không đổi GPU."
    },
    {
      id: "flt_hp_probook_batt", fam: "battery", dev: "lap",
      brand: "HP", model: "HP ProBook 450 G7",
      name: "ProBook báo No battery is detected", tag: "Không nhận pin", price: 420000, diff: 0.9,
      say: [
              "HP ProBook cắm sạc chạy được nhưng báo không có pin!",
              "Windows báo No battery is detected dù máy vừa dùng pin hôm qua..."
      ],
      find: {
        bat_report: "!Không thấy pin trong báo cáo; BIOS cũng Not Detected.",
        drain: "EC reset HP (Win+B drain): không hiện pin.",
        swollen_batt_vis: "Pin không phồng; connector flex có vết oxy hóa nhẹ.",
      },
      key: ["ask","bat_report","swollen_batt_vis"],
      cause: "Pin hỏng BMS hoặc cáp pin đứt (main không nhận pack)", fix: "replace_battery", alt: ["replace_board","drain_power"],
      why: "HP KB: No battery detected = pack missing/dead/connector. AC-only chạy vẫn OK. Thay pin FRU; không cài Windows."
    },
    {
      id: "flt_hp_caps_bios", fam: "nodisp", dev: "lap",
      brand: "HP", model: "HP Pavilion 15",
      name: "HP laptop: Caps Lock nháy 2 sau update BIOS (không Sure Start)", tag: "BIOS HP", price: 350000, diff: 1,
      say: [
              "Cập nhật BIOS HP xong đen màn, Caps Lock nháy hai cái!",
              "Mất điện giữa chừng khi flash..."
      ],
      find: {
        ask: "!Khách kể: Pavilion không có Sure Start; Caps 2 blink = corrupt BIOS per HP UEFI table.",
        bios_recovery_usb: "!Win+B (USB recovery HP) với file BIOS đúng + AC cắm.",
        ext_mon: "Không hình.",
      },
      key: ["ask","bios_recovery_usb"],
      cause: "BIOS hỏng do flash dở (recovery thủ công HP)", fix: "recover_bios", alt: ["hp_surestart_wait","replace_board"],
      why: "Khác Sure Start auto — Pavilion cần USB recovery. Caps 2 = corrupt, không phải RAM. recover_bios đúng quy trình HP."
    },
    {
      id: "flt_lenovo_tb_fw", fam: "usb", dev: "lap",
      brand: "Lenovo", model: "ThinkPad T480 X1 Carbon 6th",
      name: "ThinkPad: USB-C dock chết, TB lỗi sau vài tháng", tag: "Thunderbolt", price: 200000, diff: 0.95,
      say: [
              "ThinkPad không nhận dock, cổng USB-C sạc chập chờn!",
              "Bật máy đôi khi kẹt logo Lenovo báo Thunderbolt error..."
      ],
      find: {
        tb_nvm_ver: "!NVM Thunderbolt thấp hơn bảng ht508988 (T480 cần NVM FW 20).",
        ask: "Triệu chứng khớp advisory Lenovo: dock missing, USB-C không sạc.",
        wifi_dev: "Device Manager: Thunderbolt controller mất hoặc yellow bang.",
      },
      key: ["ask","tb_nvm_ver"],
      cause: "Firmware/driver Thunderbolt lỗi thời (lỗi đã biết Lenovo)", fix: "flash_tb_fw", alt: ["replace_board","reset_net"],
      why: "Lenovo bắt buộc cài driver TRƯỚC rồi flash NVM đúng version. Không thay dock trước khi flash. Không phải do sleep (advisory không nói sleep)."
    },
    {
      id: "flt_lenovo_conservation", fam: "battery", dev: "lap",
      brand: "Lenovo", model: "IdeaPad 5 14IAL7",
      name: "IdeaPad chỉ sạc tới 60%, báo plugged in not charging", tag: "Conservation Mode", price: 80000, diff: 0.5,
      say: [
              "Laptop Lenovo cắm sạc mãi 60%, không lên 100%!",
              "Vantage bật cái gì đó conservation..."
      ],
      find: {
        vantage_batt: "!Conservation Mode đang BẬT: giới hạn ~55–60%.",
        bat_report: "Pin khỏe 94% design capacity — không chai.",
        charger_try: "Sạc OK 65W.",
      },
      key: ["ask","vantage_batt","bat_report"],
      cause: "Conservation Mode / ngưỡng pin (tính năng, không hỏng pin)", fix: "disable_conservation", alt: ["replace_battery","replace_charger"],
      why: "Lenovo ht103159: 60% + plugged in not charging thường là Conservation. Pin report khỏe → tắt mode, không thay pin."
    },
    {
      id: "flt_lenovo_batt_auth", fam: "battery", dev: "lap",
      brand: "Lenovo", model: "ThinkPad T450",
      name: "ThinkPad báo pin không được hỗ trợ, pin zin thay mới", tag: "Pin không auth", price: 380000, diff: 0.95,
      say: [
              "Thay pin mới cho ThinkPad mà báo unauthorized battery!",
              "Màn hình đen cảnh báo battery not supported..."
      ],
      find: {
        ask: "!Khách mua pin third-party không chip Lenovo; boot warning FRU.",
        bat_report: "!Pin nhận nhưng không sạc; status Not Supported.",
        vantage_batt: "Không liên quan conservation.",
      },
      key: ["ask","bat_report"],
      cause: "Pin không chính hãng Lenovo (EC từ chối sạc)", fix: "replace_battery", alt: ["replace_board","disable_conservation"],
      why: "T450 HMM: unauthorized pack không sạc. Cần FRU Lenovo hoặc patch EC nâng cao — shop thay pin zin. Không sửa Windows."
    },
    {
      id: "flt_lenovo_flex_hinge", fam: "flicker", dev: "lap",
      brand: "Lenovo", model: "IdeaPad Flex 5 14",
      name: "Flex 5: nắp xoay làm sọc màn, bezel nứt", tag: "Bản lề", price: 450000, diff: 1.05,
      say: [
              "Laptop 2-in-1 Lenovo xoay màn là bị sọc, bezel bên hỏng!",
              "Bản lề kêu cạch khi gập..."
      ],
      find: {
        hinge_stress: "!Sọc/ngắt hình khi xoay 360°, đặc biệt góc tablet.",
        hinge: "Bản lề lõng, ốc tuột.",
        lcd_flex: "Cáp qua bản lề có vết gấp.",
      },
      key: ["ask","hinge","hinge_stress"],
      cause: "Cáp/bản lề Flex 5 lỏng, kéo cáp eDP", fix: "replace_hinge_asm", alt: ["replace_lcd_cable","replace_panel"],
      why: "IdeaPad Flex hay lỗi mount hinge → eDP. Sửa hinge + cáp trước panel. Không phải driver."
    },
    {
      id: "flt_lenovo_fn_lock", fam: "keyboard", dev: "lap",
      brand: "Lenovo", model: "IdeaPad 5 Ryzen",
      name: "IdeaPad phím F không chạy, chỉ volume/brightness", tag: "Fn Lock", price: 60000, diff: 0.4,
      say: [
              "Phím F1–F12 không vào game được, cứ tăng âm lượng!",
              "Mình tắt hết Fn Lock rồi mà vẫn vậy..."
      ],
      find: {
        ask: "!Khách cần F1-F12 mặc định cho game/dev; Fn+Esc chưa thử.",
        kb_ext: "Bàn phím ngoài: phím F bình thường.",
        kb_flex: "Phím vật lý không hỏng.",
      },
      key: ["ask","kb_ext"],
      cause: "Hotkey Mode / Fn Lock đang bật (media keys ưu tiên)", fix: "fn_hotkey_mode", alt: ["replace_keyboard","repair_sys"],
      why: "Lenovo IdeaPad 5: Fn Lock (Fn+Esc) chuyển F1-F12 vs media. Không hỏng phím — cấu hình. Hướng dẫn BIOS/Lenovo Utility hoặc Fn+Esc."
    },
    {
      id: "flt_msi_b5m_drain", fam: "battery", dev: "lap",
      brand: "MSI", model: "Modern 14 B5M",
      name: "MSI Modern 14 B5M: tắt máy vẫn tụt pin 3–5%/ngày", tag: "Tụt pin", price: 150000, diff: 0.85,
      say: [
              "Modern 14 tắt hẳn mà tuần sau pin gần hết!",
              "MSI support bảo reset EC nhưng vẫn tụt..."
      ],
      find: {
        ask: "!Khách: Modern 14 B5M; shutdown đêm tụt ~5%; đã tắt Fast Startup.",
        bat_report: "!38 Wh design; full charge 88%.",
        fastboot_off: "Fast Startup Windows đã off; Modern Standby vẫn có thể wake radio.",
        vantage_batt: "Không áp dụng Lenovo; MSI: dùng Hibernate.",
      },
      key: ["ask","bat_report","fastboot_off"],
      cause: "Modern Standby / EC chưa reset — pin tụt khi “tắt” (FAQ 4116 + user report)", fix: "use_hibernate", alt: ["ec_reset_msi","replace_battery"],
      why: "MSI FAQ 4116: sleep/connected standby ngốn pin; khuyên Hibernate. User B5M shutdown drain → EC reset + Shift shutdown + tắt USB wake. Chưa chứng minh hỏng pin nếu report còn 88%."
    },
    {
      id: "flt_msi_b5m_wifi", fam: "net", dev: "lap",
      brand: "MSI", model: "Modern 14 B5M MT7921K",
      name: "Modern 14 B5M: Wi-Fi mất, phải restart mới thấy mạng", tag: "Wi-Fi MTK", price: 280000, diff: 0.9,
      say: [
              "Wi-Fi laptop MSI cứ biến mất, tắt bật không có mạng!",
              "Device Manager mất luôn card Wi-Fi..."
      ],
      find: {
        ask: "!Modern 14 B5M MediaTek MT7921K; BT cùng dropout.",
        wifi_reseat: "!Card M.2 lỏng; cắm lại + anten chặt: ổn định 2 ngày test.",
        wifi_dev: "Trước khi reseat: adapter biến mất, Code 10.",
      },
      key: ["ask","esd","wifi_reseat","wifi_dev"],
      cause: "Card Wi-Fi M.2 lỏng hoặc MT7921K không ổn (cần reseat hoặc đổi Intel)", fix: "replace_wifi_intel", alt: ["reset_net","reseat_m2"],
      why: "Shop VN/itso khuyên Intel thay MTK nhưng reseat là bước đầu rẻ. Mất adapter = hardware/connector hơn driver. Đổi AX210 nếu reseat không đủ."
    },
    {
      id: "flt_msi_usbc_pd", fam: "battery", dev: "lap",
      brand: "MSI", model: "MSI Modern 14 H",
      name: "Modern 14: sạc PD 65W USB-C không vào pin", tag: "USB-C PD", price: 120000, diff: 0.55,
      say: [
              "Cắm sạc Type-C 65W không sạc được laptop MSI!",
              "Trên web MSI ghi cổng Type-C không hỗ trợ sạc..."
      ],
      find: {
        pd_negotiate: "!PD meter chỉ 5V — cổng Type-C này không PD charge theo spec MSI.",
        ask: "Khách cắm vào cổng trái; manual yêu cầu 20V 45–100W ở cổng chỉ định.",
        charger_try: "Sạc barrel OEM: sạc bình thường.",
      },
      key: ["ask","pd_negotiate","charger_try"],
      cause: "Cắm sạc PD vào cổng không hỗ trợ charging (nhầm cổng)", fix: "clean_usbc_port", alt: ["replace_charger","replace_dcjack"],
      why: "MSI FAQ: không phải cổng Type-C nào cũng PD. Đọc spec I/O model — đúng cổng + 20V adapter. Không thay pin."
    },
    {
      id: "flt_rtx_4090_12vhpwr", fam: "heat", dev: "pc",
      brand: "NVIDIA", model: "GeForce RTX 4090 FE",
      name: "RTX 4090: mùi khét gaming, đầu nối 12VHPWR cháy", tag: "12VHPWR", price: 150000, diff: 1,
      say: [
              "Build mới chơi game mùi nhựa cháy, PC tắt ngay!",
              "Đầu cắm 16 pin card NVIDIA nóng và đen..."
      ],
      find: {
        visual_12vhpwr: "!Khe còn gap 1–2 mm, nhựa nâu; cáp gập gắt ngay sau đầu nối.",
        inspect: "!Mùi khét tại đầu 12VHPWR GPU.",
        temps: "GPU chưa load lâu đã shutdown.",
        psu_load: "+12V OK tại PSU; nóng tại plug.",
      },
      key: ["ask","inspect","visual_12vhpwr"],
      cause: "Đầu nối 12VHPWR cắm chưa khớp hết / uốn cáp sai (NVIDIA advisory)", fix: "reseat_12vhpwr", alt: ["replace_psu","replace_gpu"],
      why: "NVIDIA + Gamers Nexus: hầu hết do plug không fully seated + bend stress. Khớp hẳn, 35 mm thẳng trước uốn. Đừng đổi GPU trước khi soi plug. RMA nếu chân header cháy."
    },
    {
      id: "flt_ryzen_ddr5_train", fam: "nodisp", dev: "pc",
      brand: "AMD", model: "Ryzen 9 7900 AM5 X670E",
      name: "PC AM5 mới: đen màn 5 phút sau khi bật XMP", tag: "DDR5 training", price: 0, diff: 0.6,
      say: [
              "Ráp máy AM5 bật lên đen thui 5–10 phút, tưởng hỏng!",
              "Đèn DRAM sáng vàng, quạt quay mà không hình..."
      ],
      find: {
        ddr5_train_wait: "!Chờ 8 phút cắm PSU: POST thành công, Q-code 15 / DRAM LED tắt.",
        dbg_led: "!DRAM LED sáng giai đoạn đầu.",
        ram_swap: "RAM lắp A2/B2 đúng — không lỗi vật lý.",
      },
      key: ["ask","ddr5_train_wait","dbg_led"],
      cause: "DDR5 memory training sau đổi RAM/EXPO (bình thường, cần chờ)", fix: "wait_it_out", alt: ["reseat_ram","clear_cmos"],
      why: "Crucial/ASUS: training 1–15 phút lần đầu sau EXPO. Không cắt nguồn giữa chừng. Nếu >20 phút mới xử lý RAM/BIOS."
    },
    {
      id: "flt_intel_vmin_bsod", fam: "bsod", dev: "pc",
      brand: "Intel", model: "Core i9-14900K",
      name: "i9-14900K: game crash dần, BSOD Cinebench", tag: "Vmin instability", price: 250000, diff: 1.15,
      say: [
              "CPU Intel mới mà game cứ crash, càng ngày càng tệ!",
              "Cinebench được vài lần rồi màn xanh..."
      ],
      find: {
        microcode_check: "!Microcode < 0x12B; BIOS cũ trước Aug 2024 patch.",
        stopcode: "!WHEA / instability under load.",
        oc_off: "XMP on; Intel Default Settings chưa bật.",
        temps: "Nhiệt không cao bất thường — lỗi về Vmin shift aging.",
      },
      key: ["ask","microcode_check","stopcode"],
      cause: "CPU Intel 13/14 gen lỗi Vmin shift (cần microcode 0x12B+)", fix: "apply_microcode", alt: ["replace_cpu","replace_board"],
      why: "Intel Sep 2024: aging clock tree với voltage cao. Cập nhật BIOS/microcode 0x12B; Intel Default Settings. Không repaste nếu không nóng. CPU degraded có thể cần RMA."
    },
    {
      id: "flt_lga1700_frame", fam: "heat", dev: "pc",
      brand: "Intel", model: "Core i7-13700K LGA1700",
      name: "LGA1700: CPU nóng lệch lõi, tản khít vẫn 90°C+", tag: "Contact frame", price: 350000, diff: 1,
      say: [
              "CPU Intel 13 gen nóng khủng khiếp, lõi một nóng một mát!",
              "Dùng tản xịn vẫn throttle..."
      ],
      find: {
        contact_frame: "!Delta core 12°C; IHS cong nhẹ do ILM LGA1700.",
        paste: "Keo tra lại vẫn nóng lệch.",
        temps: "!Package 92°C game; một vài core 100°C.",
      },
      key: ["ask","contact_frame","temps"],
      cause: "ILM LGA1700 cong IHS — cần contact frame BCF", fix: "install_contact_frame", alt: ["repaste","replace_cpu"],
      why: "Tom's/Igor: BCF làm phẳng tiếp xúc, giảm delta core. Không phải paste xấu một mình. Lắp frame + repaste đúng torque."
    },
    {
      id: "flt_lga_bent_pins", fam: "nodisp", dev: "pc",
      brand: "ASUS", model: "Z790-P LGA1700",
      name: "Lắp CPU Intel xong DRAM LED, mất một khe RAM", tag: "Chân socket", price: 500000, diff: 1.2,
      say: [
              "Lắp CPU xong máy không lên, đèn RAM sáng mãi!",
              "Có khe RAM không nhận thanh nào..."
      ],
      find: {
        socket: "!Chân socket gần góc RAM bị bẹt/cong.",
        ram_swap: "Thanh good trên khe A2; khe B1 dead mọi RAM.",
        dbg_led: "DRAM LED sáng liên tục.",
      },
      key: ["ask","esd","socket","ram_swap"],
      cause: "Chân LGA1700 cong khi lắp CPU sai lực", fix: "straighten_pins", alt: ["replace_board","replace_cpu"],
      why: "Missing channel / DRAM LED + visual pin damage = socket, không phải RAM. Nắn/warranty socket trước thay RAM."
    },
    {
      id: "flt_am4_cpu_pull", fam: "nodisp", dev: "pc",
      brand: "AMD", model: "Ryzen 5 5600X AM4 B450",
      name: "AM4: CPU dính tản, chân cong sau khi tháo keo", tag: "CPU kéo ra", price: 480000, diff: 1.15,
      say: [
              "Tháo tản nhiệt mà CPU bật ra theo, chân cong hết!",
              "Máy không boot sau khi thay keo..."
      ],
      find: {
        am4_cooler_rule: "!Khách nhấc tản thẳng không xoay — PGA pins bẹt.",
        socket: "!Nhiều chân PGA cong; CPU chưa khóa đúng sau khi lắp lại.",
        dbg_led: "CPU LED sáng.",
      },
      key: ["ask","am4_cooler_rule","socket"],
      cause: "CPU AM4 bị kéo khỏi socket khi tháo tản (chân PGA cong)", fix: "reseat_cpu_pga", alt: ["replace_cpu","replace_board"],
      why: "AM4 adhesive: xoay/làm nóng trước khi nhấc. Chân cong → nắn hoặc thay CPU. Tháo tản đúng quy trình phòng tránh."
    },
    {
      id: "flt_samsung_980_fw", fam: "slow", dev: "pc",
      brand: "Samsung", model: "980 PRO 2TB FW 3B2QGXA7",
      backup: true,
      name: "980 PRO báo SMART lỗi, health tụt sau firmware cũ", tag: "SSD Samsung", price: 220000, diff: 1,
      say: [
              "SSD Samsung báo Critical warning, sợ mất dữ liệu!",
              "CrystalDiskInfo đỏ, firmware 3B2QGXA7..."
      ],
      find: {
        ssd_fw_ver: "!Firmware 3B2QGXA7 — trước bản vá 5B2QGXA7.",
        smart: "!Media errors, Percentage Used tăng nhanh, spare thấp.",
        backup: "Chưa sao lưu — khách cần gấp.",
      },
      key: ["ask","ssd_fw_ver","smart","backup"],
      cause: "Firmware 980 Pro 3B2QGXA7 lỗi (cần update 5B2QGXA7+)", fix: "update_ssd_fw", alt: ["replace_ssd","recover_clone"],
      why: "Tom's/NAS: 3B2QGXA7 gây SMART 0E. Backup trước flash Magician. Không format nếu cần data."
    },
    {
      id: "flt_samsung_990_fw", fam: "slow", dev: "pc",
      brand: "Samsung", model: "990 PRO 1TB FW 0B2QJXD7",
      name: "990 PRO health tụt 94% chỉ sau vài TB ghi", tag: "SSD Samsung", price: 180000, diff: 0.85,
      say: [
              "SSD 990 Pro mới mà health còn 94%!",
              "Magician báo % used nhảy bất thường..."
      ],
      find: {
        ssd_fw_ver: "!FW 0B2QJXD7 — cần 1B2QJXD7+.",
        smart: "!Percentage Used không khớp TBW thực tế.",
        taskmgr: "Máy vẫn nhanh, lo ngại SMART.",
      },
      key: ["ask","ssd_fw_ver","smart"],
      cause: "Firmware 990 Pro báo sai health (bug đã có bản vá)", fix: "update_ssd_fw", alt: ["replace_ssd","repair_sys"],
      why: "Samsung Feb 2023: FW fix health anomaly. Update Magician, không thay SSD nếu flash OK."
    },
    {
      id: "flt_wd_hmb_bsod", fam: "bsod", dev: "pc",
      brand: "WD", model: "WD Black SN770 1TB Win11 24H2",
      name: "SN770 BSOD KERNEL_DATA_INPAGE sau update Windows 11", tag: "NVMe HMB", price: 200000, diff: 1.05,
      say: [
              "Update Windows 11 xong máy màn xanh liên tục!",
              "Ổ WD SN770, BSOD khi vào desktop..."
      ],
      find: {
        hmb_disable: "!Driver NVMe + HMB trigger bug trên 24H2 theo WD advisory.",
        stopcode: "!KERNEL_DATA_INPAGE / storage related.",
        smart: "SMART tạm OK.",
        safe_mode: "Safe Mode cũng BSOD.",
      },
      key: ["ask","stopcode","hmb_disable"],
      cause: "Lỗi HMB driver NVMe WD trên Windows 11 24H2", fix: "disable_hmb", alt: ["replace_ssd","rollback_driver"],
      why: "WD SN770/SN580 family + 24H2: disable HMB hoặc firmware/driver WD đến khi patch. Không memtest đầu tiên."
    },
    {
      id: "flt_psu_event41", fam: "power", dev: "pc",
      brand: "Generic", model: "Core i7 RTX 3070 650W",
      name: "Máy tắt ngay khi vào game, Event 41 không mã BSOD", tag: "PSU yếu", price: 420000, diff: 1.05,
      say: [
              "Chơi game là PC tắt bụp như cúp điện!",
              "Event Viewer báo Kernel-Power 41..."
      ],
      find: {
        event41_log: "!Event 41 BugcheckCode 0 — tắt đột ngột khi GPU load.",
        psu_load: "!+12V tụt 11,2V khi GPU 250W.",
        psu_tester: "Idle OK, load wall PSU nóng mùi.",
        temps: "CPU/GPU temp chưa max đã tắt.",
      },
      key: ["ask","event41_log","psu_load"],
      cause: "PSU không đủ/ lão hóa, sụt áp khi tải", fix: "replace_psu", alt: ["reseat_cables","replace_gpu"],
      why: "Event 41 + 0 = power loss/PSU. Đo rail under load trước khi đổi GPU. 650W borderline cho 3070 + spikes."
    },
    {
      id: "flt_cmos_dead", fam: "noboot", dev: "pc",
      brand: "Generic", model: "Desktop CR2032",
      name: "Máy bàn: mất ngày giờ, CMOS checksum error", tag: "Pin CMOS", price: 80000, diff: 0.5,
      say: [
              "Máy bàn cứ mất giờ, vào BIOS báo checksum error!",
              "Để vài ngày không cắm điện là hết giờ..."
      ],
      find: {
        ask: "!Khách: PC để ổn định; mỗi lần bật lại clock về 2000.",
        cmos: "!Xóa CMOS không cứu — lại mất sau vài ngày.",
        inspect: "Không tụ phồng main.",
      },
      key: ["ask","cmos"],
      cause: "Pin CMOS CR2032 cạn (<2V)", fix: "replace_cmos_battery", alt: ["clear_cmos","replace_board"],
      why: "Checksum + mất giờ = pin 3V. Thay CR2032 rẻ; không thay main. rtc_bat on laptops same."
    },
    {
      id: "flt_bitlocker_bios", fam: "noboot", dev: "pc",
      brand: "Dell", model: "Latitude 5430 BitLocker",
      name: "Sau cập nhật BIOS: màn xanh BitLocker recovery key", tag: "BitLocker", price: 120000, diff: 0.85,
      say: [
              "Cập nhật BIOS xong máy đòi khóa dài BitLocker!",
              "Mấy chục số, không vào Windows được..."
      ],
      find: {
        bitlocker_key: "!Màn hình recovery key xanh; khách chưa suspend trước flash.",
        manage_bde: "!manage-bde: protector PCR thay đổi sau firmware.",
        bios_recovery_usb: "BIOS đã flash thành công.",
      },
      key: ["ask","bitlocker_key","manage_bde"],
      cause: "BitLocker kích hoạt recovery sau cập nhật BIOS/TPM PCR change", fix: "bitlocker_recover", alt: ["bitlocker_suspend","clean_install"],
      why: "Microsoft: suspend BitLocker trước firmware vendor. Nhập key 48 số từ account; sau đó suspend/resume để reseal. Không format."
    },
    {
      id: "flt_boot_c000021a", fam: "noboot", dev: "pc",
      brand: "Microsoft", model: "Windows 11 23H2",
      name: "Windows boot loop 0xC000021A sau update", tag: "Boot loop", price: 280000, diff: 1.1,
      say: [
              "Update Windows xong cứ khởi động lại hoài!",
              "Mã lỗi 0xC000021A, Automatic Repair fail..."
      ],
      find: {
        stopcode: "!0xC000021A WINLOGON_FATAL_ERROR.",
        ask: "!Sau cumulative update; winlogon/csrss crash.",
        sfc: "!WinRE sfc/DISM: file system corrupted.",
        uninstall_kb: "Gỡ KB gần nhất từ WinRE: boot lại OK.",
      },
      key: ["ask","stopcode","uninstall_kb"],
      cause: "File hệ thống hỏng sau update (winlogon/csrss)", fix: "uninstall_quality_update", alt: ["repair_sys","clean_install"],
      why: "MS Learn: 0xC000021A = critical process died. Uninstall bad KB hoặc offline DISM/sfc. clean_install mất app."
    },
    {
      id: "flt_fastboot_missing", fam: "noboot", dev: "pc",
      brand: "Lenovo", model: "Legion Tower",
      name: "Boot device not found sau restart (Fast Startup)", tag: "Fast Boot", price: 100000, diff: 0.65,
      say: [
              "Shut down Windows rồi bật báo không thấy ổ boot!",
              "Restart thì vào bình thường..."
      ],
      find: {
        fastboot_off: "!BIOS Fast Boot + Windows Fast Startup on: cold boot miss NVMe.",
        bios_drive: "!Cold boot: BIOS không liệt kê NVMe; warm restart OK.",
        boot_order: "Order đúng khi warm.",
      },
      key: ["ask","fastboot_off","bios_drive"],
      cause: "Fast Startup / Fast Boot khiến cold boot không init NVMe kịp", fix: "disable_fast_startup", alt: ["fix_boot_order","reseat_m2"],
      why: "Desktop entry 32: mismatch fast boot vs NVMe. Tắt cả hai; không thay SSD nếu warm boot OK."
    },
    {
      id: "flt_inaccessible_7b", fam: "bsod", dev: "pc",
      brand: "Dell", model: "Inspiron desktop RAID",
      name: "BSOD INACCESSIBLE_BOOT_DEVICE sau đổi AHCI/RAID BIOS", tag: "0x7B", price: 180000, diff: 0.95,
      say: [
              "Đổi setting BIOS xong Windows xanh mã INACCESSIBLE BOOT!",
              "Trước đó RAID On, giờ AHCI..."
      ],
      find: {
        sata_ahci: "!BIOS đổi RAID→AHCI nhưng Windows cài dưới RST.",
        stopcode: "!0x7B boot driver mismatch.",
        bios_drive: "Ổ vẫn nhận BIOS.",
      },
      key: ["ask","sata_ahci","stopcode"],
      cause: "Chế độ storage BIOS không khớp lúc cài Windows", fix: "enable_storage_mode", alt: ["repair_sys","clean_install"],
      why: "MS/Dell: 0x7B after mode change. Đặt lại RAID hoặc boot-safe registry tweak cho AHCI — hoặc đơn giản revert BIOS mode."
    },
    {
      id: "flt_nvidia_tdr", fam: "bsod", dev: "pc",
      brand: "NVIDIA", model: "RTX 4070",
      name: "Màn đen game, Event Display 4101 nvlddmkm", tag: "TDR", price: 220000, diff: 0.95,
      say: [
              "Chơi game màn tối vài giây rồi hồi!",
              "Event Viewer báo display driver crash..."
      ],
      find: {
        stopcode: "Không luôn BSOD — TDR reset.",
        minidump: "!nvlddmkm TDR delay.",
        driver_rb: "!Driver mới WHQL vừa cài.",
        temps: "GPU 78°C — chưa throttle.",
      },
      key: ["ask","driver_rb","temps"],
      cause: "Driver GPU mới lỗi / TDR timeout", fix: "rollback_driver", alt: ["reset_oc","replace_gpu"],
      why: "Event 4101 + nvlddmkm = driver/power. DDU rollback trước thay card. OC cũng gây TDR."
    },
    {
      id: "flt_aio_pump_dead", fam: "heat", dev: "pc",
      brand: "Corsair", model: "H100i RGB",
      name: "AIO Corsair: CPU 100°C ngay, pump not detected", tag: "AIO hỏng", price: 650000, diff: 1.05,
      say: [
              "Nước tản CPU tưởng chạy mà CPU 100 độ ngay!",
              "BIOS báo CPU fan error dù là AIO..."
      ],
      find: {
        pump: "!Ống AIO một bên nguội; không nghe bơm; RPM 0 trên header.",
        fan_rpm: "Quạt rad quay; pump header 0.",
        temps: "!Idle 85°C+. ",
      },
      key: ["ask","pump","temps"],
      cause: "Bơm AIO không chạy (tản nước hỏng)", fix: "replace_aio", alt: ["repaste","replace_fan"],
      why: "Corsair H100i: pump dead = nước không tuần hoàn. Không repaste nếu ống lệch nhiệt. Thay AIO."
    },
    {
      id: "flt_ddr5_4dimm", fam: "nodisp", dev: "pc",
      brand: "Gigabyte", model: "Z790 4x32GB DDR5",
      name: "4 thanh DDR5 không boot ở EXPO", tag: "DDR5 4 DIMM", price: 0, diff: 0.9,
      say: [
              "Cắm đủ 4 thanh 32GB là đen màn!",
              "2 thanh thì chạy EXPO, 4 thanh fail..."
      ],
      find: {
        ram_swap: "!2 DIMM OK EXPO; 4 DIMM DRAM LED.",
        oc_off: "!Tắt EXPO 4 DIMM: boot OK JEDEC.",
        ddr5_train_wait: "Chờ 15 phút EXPO 4 DIMM vẫn fail.",
      },
      key: ["ask","ram_swap","oc_off"],
      cause: "Board/CPU không ổn định EXPO với 4 DIMM đầy (giới hạn IMC)", fix: "reset_oc", alt: ["remove_extra_ram","flash_bios"],
      why: "Entry 29 desktop: 4 DIMM DDR5 thường chạy JEDEC hoặc EXPO thấp. Không defective từng thanh nếu 2 OK."
    },
    {
      id: "flt_usb_header_wrong", fam: "usb", dev: "pc",
      brand: "Generic", model: "Custom ATX",
      name: "USB mặt trước case chết, case mới", tag: "USB header", price: 120000, diff: 0.75,
      say: [
              "Lắp case mới xong USB trước không nhận gì!",
              "USB sau main vẫn chạy..."
      ],
      find: {
        seat: "!Header USB3 cắm lệch 19-pin thiếu chân VCC.",
        usb_port: "USB rear OK; front dead.",
        inspect: "Không cháy nhẹ may mắn.",
      },
      key: ["ask","esd","seat","usb_port"],
      cause: "Cắm nhầm/lệch USB 3.0 front header", fix: "fix_usb", alt: ["replace_board","reseat_cables"],
      why: "Entry 30: misaligned 19-pin kills front USB. Kiểm tra key pin; không thay chip USB."
    },
    {
      id: "flt_pcie_riser", fam: "nodisp", dev: "pc",
      brand: "Generic", model: "RTX 4080 vertical riser",
      name: "Card đứng riser Gen3: artefact / không POST", tag: "Riser PCIe", price: 350000, diff: 1,
      say: [
              "Lắp card đứng bằng dây riser là không lên hình!",
              "Card cắm ngang thì bình thường..."
      ],
      find: {
        gpu_swap: "!Riser Gen3 trên slot Gen5: errors.",
        mon_cable: "Cáp tốt.",
        igpu: "iGPU OK.",
      },
      key: ["ask","gpu_swap","igpu"],
      cause: "Riser PCIe Gen3 không đủ băng thông / lỗi cho GPU Gen4+", fix: "reseat_gpu", alt: ["replace_gpu","use_other_slot"],
      why: "Entry 31: Gen3 riser + high-end GPU = instability. Riser Gen4 rated hoặc cắm ngang."
    },
    {
      id: "flt_rebar_black", fam: "nodisp", dev: "pc",
      brand: "ASUS", model: "B550 + RTX 3060",
      name: "Bật Re-Size BAR xong đen màn", tag: "ReBAR", price: 100000, diff: 0.7,
      say: [
              "Bật Resizable BAR trong BIOS xong không có hình!",
              "Tắt trong BIOS khó vì không thấy..."
      ],
      find: {
        cmos: "!Clear CMOS: lên hình; ReBAR was on.",
        gpu_swap: "Card seated fine.",
        bios_ver: "BIOS cũ trước ReBAR support.",
      },
      key: ["ask","cmos","gpu_swap"],
      cause: "Resizable BAR không tương thích combo BIOS + GPU + driver", fix: "disable_rebar", alt: ["rollback_driver","flash_bios"],
      why: "Entry 33: black screen after ReBAR. Update BIOS+driver together or keep off. clear_cmos unbrick."
    },
    {
      id: "flt_hdd_click", fam: "data", dev: "pc",
      brand: "WD", model: "WD Blue 1TB HDD",
      backup: true,
      clk: true,
      name: "Ổ cứng kêu click, không boot", tag: "Ổ click", price: 750000, diff: 1.2,
      say: [
              "Máy kêu tách tách khi bật, không vào Windows!",
              "Ổ cứng nghe như gõ kim loại..."
      ],
      find: {
        drive_noise: "!Click-click rồi im hoặc spin down.",
        smart: "!Reallocated sectors cao.",
        bios_drive: "BIOS đôi khi không thấy ổ.",
      },
      key: ["ask","drive_noise","smart","backup"],
      cause: "HDD cơ học hỏng (click of death)", fix: "replace_ssd", alt: ["send_lab","recover_clone"],
      why: "Entry 34: click = mechanical fail. Backup once if spins; không power cycle lặp. Thay SSD + clone nếu kịp."
    },
    {
      id: "flt_seagate_bsy", fam: "data", dev: "pc",
      brand: "Seagate", model: "Barracuda ST3000DM001",
      backup: true,
      clk: true,
      name: "Seagate 3TB 0 LBA / BSY không nhận", tag: "Seagate firmware", price: 900000, diff: 1.3,
      say: [
              "Ổ Seagate 3TB biến mất, BIOS 0 MB!",
              "Nghe quay nhưng không nhận dung lượng..."
      ],
      find: {
        smart: "!SMART không đọc được.",
        other_pc: "0 LBA trên máy khác.",
        drive_noise: "Motor quay, không click.",
      },
      key: ["ask","drive_noise","smart","other_pc"],
      cause: "Firmware lock Seagate 7200.14 (BSY/0 LBA)", fix: "send_lab", alt: ["replace_ssd","recover_clone"],
      why: "Entry 36: ST3000DM001 known firmware bug — lab PCB swap/serial terminal. Không DIY format."
    },
    {
      id: "flt_realtek_lan", fam: "net", dev: "pc",
      brand: "Realtek", model: "RTL8125 2.5GbE",
      name: "LAN 2.5G cứ rớt link vài giây", tag: "LAN Realtek", price: 150000, diff: 0.8,
      say: [
              "Cáp mạng cứ đứt vài giây rồi lại!",
              "Router ổn, máy khác không sao..."
      ],
      find: {
        lan: "Cáp mới vẫn drop.",
        ping: "Mất gói khi link flaps.",
        wifi_dev: "Wi-Fi OK — chỉ LAN onboard.",
      },
      key: ["ask","lan","ping"],
      cause: "Driver Realtek 8125 lỗi / Green Ethernet", fix: "reset_net", alt: ["replace_board","replace_lan"],
      why: "Entry 20 desktop: RTL8125 drops — driver OEM hoặc tắt EEE/Green. Không thay router."
    },
    {
      id: "flt_realtek_audio", fam: "sound", dev: "pc",
      brand: "Realtek", model: "ALC1220 Windows 11",
      name: "Loa rè crackling sau update Windows 11", tag: "Âm thanh rè", price: 120000, diff: 0.7,
      say: [
              "Loa máy tính cứ rè rè như loa hỏng!",
              "Mới update Windows 11 tuần trước..."
      ],
      find: {
        audio_drv: "!Driver Realtek .Dolby enhancement on causes crackle.",
        audio_set: "Default device đúng.",
        safe_mode: "Safe mode audio clean.",
      },
      key: ["ask","audio_drv","audio_set"],
      cause: "Driver/enhancement Realtek không tương thích Win11", fix: "fix_audio", alt: ["rollback_driver","repair_sys"],
      why: "MS support article: tắt enhancement, update driver hoặc generic HD Audio test."
    },
    {
      id: "flt_winre_kb_fail", fam: "noboot", dev: "pc",
      brand: "Microsoft", model: "Windows 10 22H2 KB5034441",
      name: "Windows Update 0x80070643 WinRE partition", tag: "WinRE", price: 160000, diff: 0.9,
      say: [
              "Update Windows fail 0x80070643 mãi không cài được!",
              "Báo lỗi partition recovery..."
      ],
      find: {
        winre_size: "!Recovery partition ~450MB, <250MB free for KB.",
        ask: "KB5034441 January 2024 pattern.",
        smart: "OS drive OK.",
      },
      key: ["ask","winre_size"],
      cause: "Phân vùng WinRE quá nhỏ cho bản vá recovery", fix: "extend_winre", alt: ["repair_sys","clean_install"],
      why: "MS KB5035679: extend WinRE to ~750MB script. Không ignore security KB."
    },
    {
      id: "flt_rtx_vram_thermal", fam: "heat", dev: "pc",
      brand: "NVIDIA", model: "RTX 3080 FE GDDR6X",
      name: "RTX 3080 artifact game, VRAM junction 110°C", tag: "VRAM nóng", price: 380000, diff: 1.1,
      say: [
              "Chơi game hình lỗi sọc, card cực nóng!",
              "Fan 100% mà vẫn artifact..."
      ],
      find: {
        thermal_vram: "!VRAM junction 108–112°C; hotspot high.",
        temps: "GPU core throttle after 5 min.",
        dust: "Pad factory stiff.",
      },
      key: ["ask","thermal_vram","temps"],
      cause: "Thermal pad VRAM GDDR6X khô/lệch", fix: "repad_gpu", alt: ["replace_gpu_fan","replace_gpu"],
      why: "Entry 27: 3080/3090 junction limits. Repad proper thickness; không chỉ clean fan."
    },
    {
      id: "flt_intel_oob_games", fam: "bsod", dev: "pc",
      brand: "Intel", model: "Core i9-13900K UE5",
      name: "Game UE5 báo Out of video memory (Intel Raptor)", tag: "Ooodle crash", price: 200000, diff: 0.95,
      say: [
              "Game Unreal mới báo hết VRAM dù card 16GB!",
              "Chỉ game UE, game khác OK..."
      ],
      find: {
        microcode_check: "Microcode patched but OODLE compression issue.",
        driver_rb: "GPU driver latest.",
        stopcode: "Không BSOD — crash to desktop OOM message.",
      },
      key: ["ask","microcode_check","driver_rb"],
      cause: "Lỗi Oodle/decompression UE + driver Intel/ NVIDIA combo (đã có patch game/BIOS)", fix: "apply_microcode", alt: ["rollback_driver","reset_oc"],
      why: "Entry 6: UE OOM on Raptor — update BIOS/microcode + game patch. Không thay GPU đầu tiên."
    },
    {
      id: "flt_wd_sn550_silent", fam: "slow", dev: "pc",
      brand: "WD", model: "WD Blue SN550 1TB",
      name: "SN550 copy file lớn tụt 40MB/s", tag: "SN550 NAND", price: 350000, diff: 0.85,
      say: [
              "SSD WD copy folder lớn chậm như HDD!",
              "CrystalDiskMark sequential drop..."
      ],
      find: {
        smart: "SMART Good — không bad sector.",
        taskmgr: "Disk 100% sustained write slow.",
        ssd_fw_ver: "Firmware label không phải V2 — NAND die đổi 2021.",
      },
      key: ["ask","smart","taskmgr"],
      cause: "SN550 đổi NAND không DRAM (sustained write chậm)", fix: "upgrade_ssd", alt: ["replace_ssd","disable_startup"],
      why: "Entry 14: silent NAND change — không lỗi SMART mà spec downgrade. Nâng SSD DRAM nếu cần performance."
    },
    {
      id: "flt_asus_zen_swollen", fam: "battery", dev: "lap",
      brand: "ASUS", model: "ZenBook UX310",
      name: "ZenBook trackpad cao, pin phồng", tag: "Pin phồng", price: 400000, diff: 0.9,
      say: [
              "ZenBook trackpad lồi, không nhấn được!",
              "Đáy laptop cong..."
      ],
      find: {
        swollen_batt_vis: "!Pin phồng đẩy trackpad UX310.",
        bat_report: "78% capacity.",
      },
      key: ["ask","swollen_batt_vis"],
      cause: "Pin ZenBook phồng (A2)", fix: "replace_battery", alt: ["replace_panel","drain_power"],
      why: "ASUS A2 documented swollen UX310. Thay pin, không thay trackpad."
    },
    {
      id: "flt_asus_rog_lm", fam: "heat", dev: "lap",
      brand: "ASUS", model: "ROG Strix G15",
      name: "ROG Strix nóng CPU, liquid metal không đều", tag: "Liquid metal", price: 450000, diff: 1.1,
      say: [
              "Laptop ROG mới mà CPU 95 độ khi chơi!",
              "Mới 8 tháng đã throttle..."
      ],
      find: {
        paste: "!Mở tản: liquid metal tràn lệch, hotspot core.",
        temps: "!Core delta 18°C gaming.",
        dust: "Bụi ít — factory LM issue.",
      },
      key: ["ask","esd","paste","temps"],
      cause: "Liquid metal factory pump-out / spread kém", fix: "repaste", alt: ["clean_fan","replace_fan"],
      why: "ASUS A1: ROG LM pump-out. Clean + reapply (LM hoặc paste quality) trước đổi máy."
    },
    {
      id: "flt_asus_cpu_fan_err", fam: "nodisp", dev: "pc",
      brand: "ASUS", model: "PRIME B560M",
      name: "ASUS báo CPU Fan Error, vòng lặp F1", tag: "CPU fan error", price: 130000, diff: 0.75,
      say: [
              "Máy bàn ASUS cứ báo CPU Fan Error phải F1!",
              "Quạt CPU quay mà vẫn báo..."
      ],
      find: {
        fan_rpm: "!Header CPU_FAN 0 RPM dù quạt quay — cắm vào CHA_FAN.",
        fan_cable: "Cắm nhầm header không CPU_FAN.",
        pump: "AIO pump vào CPU_FAN cần PWM tach.",
      },
      key: ["ask","fan_rpm","fan_cable"],
      cause: "Cáp quạt CPU cắm sai header (không RPM monitor)", fix: "tie_cable", alt: ["replace_fan","flash_bios"],
      why: "ASUS A6: Fan error loop = cable on wrong header or AIO pump not on CPU_FAN. Di chuyển cắm."
    },
    {
      id: "flt_asus_am5_burn", fam: "nodisp", dev: "pc",
      brand: "ASUS", model: "X670E + 7800X3D",
      name: "7800X3D chết socket sau bật EXPO", tag: "X3D burn", price: 1200000, diff: 1.3,
      say: [
              "Bật EXPO xong máy chết hẳn, mùi khét!",
              "CPU và socket đều có vết cháy..."
      ],
      find: {
        socket: "!Pad CPU đen cháy góc; socket pin melt.",
        oc_off: "EXPO caused high SoC pre-AGESA fix.",
        bios_ver: "BIOS trước AGESA 1.0.0.7.",
      },
      key: ["ask","inspect","socket","bios_ver"],
      cause: "SoC voltage quá cao khi EXPO (Ryzen 7000X3D burnout đời BIOS cũ)", fix: "apply_microcode", alt: ["replace_cpu","replace_board"],
      why: "AMD Apr 2023 AGESA cap SoC 1.3V. Burnt = RMA CPU/board. Preventive flash BIOS mới trước EXPO."
    },
    {
      id: "flt_acer_crisis", fam: "nodisp", dev: "lap",
      brand: "Acer", model: "Acer Nitro 5",
      name: "Acer đen màn sau flash BIOS lỗi", tag: "Crisis recovery", price: 140000, diff: 0.8,
      say: [
              "Update BIOS Acer xong không lên nguồn!",
              "Đèn nguồn sáng mà màn đen..."
      ],
      find: {
        bios_recovery_usb: "!Fn+Esc + USB FAT32 đúng tên .ROM: LED blink 3 min recovery.",
        drain: "Pin 25%+ AC cắm.",
        ext_mon: "No image until recovery done.",
      },
      key: ["ask","bios_recovery_usb","drain"],
      cause: "BIOS corrupt — cần Acer Crisis Recovery USB", fix: "recover_bios", alt: ["wait_it_out","replace_board"],
      why: "Acer crisis procedure official. Exact ROM name. Không tháo RAM trong recovery."
    },
    {
      id: "flt_asus_b450_5000", fam: "nodisp", dev: "pc",
      brand: "ASUS", model: "TUF B450-PLUS II",
      name: "Ryzen 5600 trên B450 không POST", tag: "BIOS cũ", price: 180000, diff: 0.85,
      say: [
              "Nâng CPU Ryzen 5000 mà máy không lên!",
              "Fan quay không hình, BIOS cũ..."
      ],
      find: {
        bios_ver: "!BIOS không support Zen3 — cần flash 5600 support.",
        ram_swap: "RAM OK.",
        bench: "Không POST để bench.",
      },
      key: ["ask","bios_ver","esd"],
      cause: "BIOS B450 quá cũ không hỗ trợ Ryzen 5000", fix: "flash_bios", alt: ["replace_cpu","replace_board"],
      why: "ASUS A5: B450 needs BIOS update (maybe loan old CPU). flash_bios/Flashback."
    },
    {
      id: "flt_msi_gaming_batt", fam: "battery", dev: "lap",
      brand: "MSI", model: "MSI GF63 Thin",
      name: "MSI gaming pin 0%, chỉ chạy sạc", tag: "Pin MSI", price: 400000, diff: 0.9,
      say: [
              "Pin laptop MSI báo 0% nhưng cắm sạc vẫn dùng được!",
              "Rút sạc là tắt ngay..."
      ],
      find: {
        bat_report: "!0% worn; design vs full 22%.",
        charger_try: "Adapter OK.",
        read_ind: "Đèn pin nháy liên tục theo MSI manual.",
      },
      key: ["ask","bat_report","charger_try"],
      cause: "Pin laptop chai nặng (0% / báo lỗi pin)", fix: "replace_battery", alt: ["ec_reset_msi","replace_charger"],
      why: "Như sig_msi_batt — nháy + 0% = replace pack. EC reset trước nếu báo cáo sai."
    },
    {
      id: "flt_msi_flash_btn", fam: "nodisp", dev: "pc",
      brand: "MSI", model: "MSI B550M PRO",
      name: "MSI board không POST sau đổi CPU, cần Flash BIOS", tag: "Flash BIOS", price: 150000, diff: 0.9,
      say: [
              "Đổi CPU mới main MSI đen màn!",
              "Không khe RAM cũng không POST..."
      ],
      find: {
        bios_ver: "!CPU mới không trong CPU support list BIOS hiện tại.",
        dbg_led: "CPU LED.",
        cmos: "Clear CMOS không đủ.",
      },
      key: ["ask","bios_ver","dbg_led"],
      cause: "BIOS không nhận CPU mới (cần Flash BIOS Button USB)", fix: "flash_bios", alt: ["replace_cpu","replace_board"],
      why: "MSI M4: flash without CPU. USB FAT32 + nút Flash. Không thay main ngay."
    },
    {
      id: "flt_lenovo_legion_hinge", fam: "flicker", dev: "lap",
      brand: "Lenovo", model: "Legion 7i 2020",
      name: "Legion 7i: màn sọc khi mở nắp, bản lề gãy", tag: "Bản lề Legion", price: 520000, diff: 1.1,
      say: [
              "Legion gaming gập màn là sọc hình!",
              "Bản lề hai bên lỏng lắc..."
      ],
      find: {
        hinge_stress: "!Sọc theo góc nắp Legion 7i.",
        hinge: "Mount hinge gãy theo L6 research.",
        lcd_flex: "Cáp eDP stress.",
      },
      key: ["ask","hinge","hinge_stress"],
      cause: "Cụm bản lề Legion 7i gãy mount, kéo cáp màn", fix: "replace_hinge_asm", alt: ["replace_lcd_cable","replace_panel"],
      why: "L6 documented hinge failure 7i 2020. Không nhầm GPU."
    },
    {
      id: "flt_lenovo_x1_screw", fam: "battery", dev: "lap",
      brand: "Lenovo", model: "ThinkPad X1 Carbon 5th",
      name: "X1 Carbon nóng đáy, pin sạc lạ (recall screw)", tag: "Recall screw", price: 0, diff: 0.7,
      say: [
              "X1 Carbon 5 đời 2017 đáy nóng, pin báo lỗi!",
              "Nghe Lenovo có recall ốc..."
      ],
      find: {
        ask: "!Khách nhận thư recall X1C5 unfastened screw.",
        swollen_batt_vis: "Chưa phồng; nóng vùng pin.",
        inspect: "!Ốc không siết đủ có thể chạm cell.",
      },
      key: ["ask","inspect","swollen_batt_vis"],
      cause: "Ốc pin chưa siết (chương trình recall Lenovo X1C5)", fix: "replace_battery", alt: ["replace_board","drain_power"],
      why: "L4: recall screw puncture risk — Lenovo service inspection. Có thể thay pin FRU preventive."
    },
    {
      id: "flt_startup_repair_loop", fam: "noboot", dev: "pc",
      brand: "Microsoft", model: "Windows 11",
      name: "Automatic Repair loop không vào Windows", tag: "Startup Repair", price: 220000, diff: 1,
      say: [
              "Máy cứ vào Automatic Repair rồi fail!",
              "Startup Repair completed unsuccessfully..."
      ],
      find: {
        startup_repair: "!Startup Repair không sửa được.",
        bootrec: "!bootrec /rebuildbcd fixed bootmgr.",
        smart: "SSD SMART OK.",
        bitlocker_key: "Không BitLocker.",
      },
      key: ["ask","startup_repair","bootrec"],
      cause: "BCD/bootmgr hỏng (Startup Repair fail, bootrec fix)", fix: "rebuild_bcd", alt: ["repair_sys","clean_install"],
      why: "Noboot chain: repair fail → bootrec scan/rebuildBCD. Không thay SSD nếu SMART good."
    },
    {
      id: "flt_caps_gpu", fam: "power", dev: "pc",
      brand: "Generic", model: "GTX 1060 aftermarket",
      name: "Card đồ họa tự tắt, tụ phồng trên VRM GPU", tag: "Tụ GPU", price: 550000, diff: 1.15,
      say: [
              "Card rời chơi game là tắt, có mùi khét!",
              "Nhìn card có mấy tụ nhô cao..."
      ],
      find: {
        cap_visual: "!Tụ VRM GPU phồng.",
        temps: "VRM hot before shutdown.",
        psu_tester: "PSU OK.",
      },
      key: ["ask","cap_visual","temps"],
      cause: "Tụ điện phồng trên card đồ họa", fix: "replace_caps", alt: ["replace_gpu","replace_psu"],
      why: "Entry 15 caps on GPU. Recap or replace card. PSU OK — đừng chỉ đổi nguồn."
    },
    {
      id: "flt_mbp_usbc_charge", fam: "power", dev: "lap",
      brand: "Apple", model: "MacBook Pro 2018 A1990",
      name: "MacBook USB-C chỉ 5V không sạc 20V", tag: "USB-C PD Mac", price: 550000, diff: 1.2,
      say: [
              "MacBook cắm sạc chỉ 5V, không lên 20V!",
              "Một cổng USB-C còn chạy, cổng kia chết..."
      ],
      find: {
        pd_negotiate: "!Meter 5V 0.4A — không negotiate 20V (CD3215 class issue).",
        charger_try: "Sạc Apple good; cổng trái OK phải fail.",
        ask: "Liquid spill history near USB-C.",
      },
      key: ["ask","pd_negotiate","charger_try"],
      cause: "Controller USB-C / liquid damage giữ bus ở 5V (board-level)", fix: "replace_board", alt: ["replace_charger","clean_usbc_port"],
      why: "Apple entry 5: 5V stuck = CD3215/TI path. Shop microsolder hoặc board swap; không thay pin."
    },
    {
      id: "flt_dell_bitlocker_bio", fam: "noboot", dev: "lap",
      brand: "Dell", model: "Latitude 7330",
      name: "Dell BIOS recovery xong hỏi BitLocker", tag: "BitLocker", price: 100000, diff: 0.75,
      say: [
              "Recover BIOS Dell xong Windows đòi BitLocker!",
              "Dell KB nói phải có key..."
      ],
      find: {
        bitlocker_key: "!Recovery screen sau Dell BIOS recovery.",
        manage_bde: "Protection on.",
        bios_recovery_usb: "Recovery thành công.",
      },
      key: ["ask","bitlocker_key","manage_bde"],
      cause: "PCR thay đổi sau BIOS recovery kích hoạt BitLocker recovery", fix: "bitlocker_recover", alt: ["bitlocker_suspend","clean_install"],
      why: "Dell recovery + BitLocker: plan suspend before recovery nếu có thể. Nhập key sau recovery."
    },
    {
      id: "flt_thinkpad_conservation_ec", fam: "battery", dev: "lap",
      brand: "Lenovo", model: "ThinkPad T14 Gen2",
      name: "ThinkPad không sạc quá 80% dù tắt Conservation", tag: "Ngưỡng pin", price: 100000, diff: 0.6,
      say: [
              "ThinkPad cắm sạc mãi 80%, không full!",
              "Vantage threshold đã off vẫn vậy..."
      ],
      find: {
        vantage_batt: "Custom threshold start 55 stop 80 was on — reset off.",
        drain: "!EC reset 30s AC removed per Lenovo: charges to 100%.",
        bat_report: "Battery healthy.",
      },
      key: ["ask","vantage_batt","drain"],
      cause: "Ngưỡng pin ThinkPad + cần EC power drain sau khi tắt threshold", fix: "disable_conservation", alt: ["replace_battery","replace_charger"],
      why: "L2: Think threshold 55/80. Tắt + EC reset per ht103159. Không thay pin."
    },
    {
      id: "flt_wd19tb_net", fam: "net", dev: "lap",
      brand: "Dell", model: "WD19TB dock ethernet",
      name: "Dock WD19 Ethernet drop sau resume", tag: "Dock LAN", price: 160000, diff: 0.8,
      say: [
              "Mạng dây qua dock Dell hay đứt sau khi ngủ!",
              "Wi-Fi laptop vẫn ổn..."
      ],
      find: {
        dock_fw: "Firmware dock outdated.",
        lan: "Dock RJ45 flap; direct laptop USB-C LAN OK with dongle.",
        ping: "Loss when dock wake.",
      },
      key: ["ask","dock_fw","lan"],
      cause: "Firmware dock WD19 Ethernet bug sau sleep", fix: "update_dock_fw", alt: ["reset_net","replace_lan"],
      why: "D12 Dell dock FW for wake issues. Update dock FW first."
    },
    {
      id: "flt_hp_me_update", fam: "noboot", dev: "lap",
      brand: "HP", model: "HP EliteBook 840 G9",
      name: "HP EliteBook treo sau Intel ME update", tag: "ME firmware", price: 280000, diff: 1.05,
      say: [
              "Update firmware HP xong máy treo logo!",
              "HP advisory ME update..."
      ],
      find: {
        ask: "HPSB advisory ME update interrupted.",
        bios_recovery_usb: "Sure Start or Win+B recovery available.",
        drain: "Hard reset no help alone.",
      },
      key: ["ask","bios_recovery_usb"],
      cause: "ME/BIOS update lỗi (cần recovery HP)", fix: "recover_bios", alt: ["hp_surestart_wait","replace_board"],
      why: "H10 HP ME security advisories — recovery path. Không thay SSD."
    },
    {
      id: "flt_legion_y540_not", fam: "flicker", dev: "lap",
      brand: "Lenovo", model: "Legion Y540",
      name: "Legion Y540: màn nhấp nháy — không phải recall bản lề 7i", tag: "Cáp LCD", price: 320000, diff: 0.9,
      say: [
              "Legion Y540 màn nhấp nháy khi chạm nắp!",
              "Tưởng recall bản lề..."
      ],
      find: {
        hinge_stress: "Flicker on Y540 — hinge less common than 7i.",
        lcd_flex: "!Cáp LCD loose at hinge.",
        ext_mon: "OK.",
      },
      key: ["ask","lcd_flex","ext_mon"],
      cause: "Cáp flex màn hình lỏng (Y540 không phải lỗi bản lề 7i)", fix: "replace_lcd_cable", alt: ["replace_hinge_asm","replace_panel"],
      why: "L6 clarifies 7i hinge — Y540 different. Flex cable first."
    },
    {
      id: "flt_mac_t2_bridge", fam: "usb", dev: "lap",
      brand: "Apple", model: "MacBook Pro 2019 T2",
      name: "MacBook T2: USB-A chết sau liquid", tag: "T2 USB", price: 480000, diff: 1.1,
      say: [
              "Đổ trà vào MacBook, USB-A chết hết!",
              "USB-C vẫn sạc được..."
      ],
      find: {
        usb_port: "!USB-A dead; USB-C power OK.",
        inspect: "!Corrosion near T2 area.",
        kb_ext: "USB keyboard on C-hub works.",
      },
      key: ["ask","inspect","usb_port"],
      cause: "Liquid damage bridge T2 / USB controller", fix: "replace_board", alt: ["fix_usb","replace_keyboard"],
      why: "Liquid on T2 Macs often board-level. Không chỉ cài lại macOS."
    },
    {
      id: "flt_surface_like_sleep", fam: "battery", dev: "lap",
      brand: "MSI", model: "MSI Prestige 14",
      name: "MSI Prestige pin tụt khi sleep cả tuần", tag: "Modern Standby", price: 90000, diff: 0.55,
      say: [
              "Đóng nắp ngủ mà pin tụt cả tuần!",
              "Khách hay để sleep thay shutdown..."
      ],
      find: {
        ask: "Sleep not hibernate overnight trips.",
        bat_report: "Battery good.",
        fastboot_off: "Connected Standby enabled.",
      },
      key: ["ask","bat_report"],
      cause: "Modern Standby / sleep networking drain pin", fix: "use_hibernate", alt: ["disable_fast_startup","ec_reset_msi"],
      why: "MSI M1 FAQ pattern on Prestige — hibernate for long idle."
    },
    {
      id: "flt_intel_default_power", fam: "slow", dev: "pc",
      brand: "Intel", model: "i7-14700K Z790",
      name: "Intel 14 gen chậm dù XMP on (cần Default Settings)", tag: "Intel power", price: 0, diff: 0.7,
      say: [
              "CPU Intel mới benchmark thấp hơn review!",
              "Mainboard để performance nhưng power thấp..."
      ],
      find: {
        microcode_check: "Microcode OK post patch.",
        oc_off: "!Intel Default Settings off — power unlimited unstable; on fixes sustained.",
        temps: "Temps OK at Intel defaults.",
        taskmgr: "Power limit 253W vs 200W cap wrong profile.",
      },
      key: ["ask","oc_off","taskmgr"],
      cause: "BIOS power profile không đúng Intel Default Settings (sau Vmin fix)", fix: "apply_microcode", alt: ["reset_oc","replace_board"],
      why: "Intel May 2024 Default Settings for stability post Vmin. Enable in BIOS for rated performance safely."
    },
    {
      id: "flt_amd_gpu_ddg", fam: "bsod", dev: "pc",
      brand: "AMD", model: "RX 7900 XTX",
      name: "RX 7900 XTX driver crash khi driver mới", tag: "AMD driver", price: 180000, diff: 0.85,
      say: [
              "Card AMD mới cập nhật driver là crash!",
              "Màn xanh VIDEO_TDR..."
      ],
      find: {
        driver_rb: "!AMD driver WHQL mới.",
        stopcode: "VIDEO_TDR_FAILURE.",
        temps: "Hotspot 110 junction — check.",
      },
      key: ["ask","driver_rb","stopcode"],
      cause: "Driver AMD/adrenalin mới gây TDR", fix: "rollback_driver", alt: ["replace_gpu","reset_oc"],
      why: "TDR pattern — rollback Adrenalin stable. Check junction if hardware."
    },
    {
      id: "flt_chassis_intrusion", fam: "noboot", dev: "pc",
      brand: "Dell", model: "OptiPlex 7090",
      name: "OptiPlex báo chassis intrusion, không boot", tag: "Chassis intrusion", price: 60000, diff: 0.5,
      say: [
              "Mở case xem RAM xong máy không boot!",
              "Báo chassis intrusion trong BIOS..."
      ],
      find: {
        ask: "!Vừa mở case; intrusion switch triggered.",
        cmos: "Clear intrusion flag in BIOS.",
        seat: "RAM reseated OK.",
      },
      key: ["ask","seat","cmos"],
      cause: "Cảnh báo chassis intrusion sau mở case (cần clear trong BIOS)", fix: "clear_cmos", alt: ["fix_boot_order","replace_board"],
      why: "Dell OptiPlex intrusion pause — acknowledge in BIOS, không thay RAM."
    }
  ];

  NEW.forEach((c) => { R.CASES.push(c); R.byId[c.id] = c; });

  NEW.forEach((c) => {
    const fam = R.FAMILIES[c.fam];
    if (!fam) console.warn('repair case', c.id, 'unknown family', c.fam);
    if (!R.FIXES[c.fix]) console.warn('repair case', c.id, 'unknown fix', c.fix);
    (c.alt || []).forEach((a) => { if (!R.FIXES[a]) console.warn('repair case', c.id, 'unknown alt fix', a); });
    (c.key || []).forEach((k) => {
      if (!R.TESTS[k]) console.warn('repair case', c.id, 'unknown key test', k);
      else if (fam && fam.pool.indexOf(k) < 0) console.warn('repair case', c.id, 'key test not in pool', k);
    });
    Object.keys(c.find || {}).forEach((k) => { if (!R.TESTS[k]) console.warn('repair case', c.id, 'unknown find test', k); });
  });
})();
