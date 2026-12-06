/* Kuro PC World - diagnostic indicator codes (LED / beep / POST code) and the cases that use them.
 *
 * Everything below was checked against vendor documentation. Rule used while writing it: if a code or meaning could not be
 * confirmed on an official vendor page / manual, it was LEFT OUT instead of guessed. Each section lists its sources in the
 * comment above it (the same URLs are shown in the in-game "So tay ky thuat").
 *
 * Left out on purpose (no official public table found, or only third-party sources):
 *  - Acer: no official blink-code table (only procedures: Fn+F5, power drain, Fn+Esc crisis recovery) -> text entries only.
 *  - ASUS / MSI laptops: no public LED code table (only the documented power / battery LED behaviour and recovery waits).
 *  - Lenovo ThinkPad: the amber/white blink count -> error-code map is shown only for the example Lenovo prints (amber 1 +
 *    white 2 = 0001); the beep-melody codes come from Lenovo's own "Beep errors" table.
 *  - IBM-era ThinkPad beep list, the classic AMI "2-11 short beeps" list, and Phoenix/Award lists beyond the cited manuals.
 *  - Intel NUC "one blink every five seconds" (meaning not clearly stated in the pages read).
 *  - Dell "SPI Volume error" style rows whose English wording was unclear on the Dell page.
 *  Beep lengths / blink timing in the animations are illustrative unless the vendor gives numbers (ASUS Q-LED Core cycle
 *  times, Dell group pauses, HP desktop timings and Intel NUC timings are the vendors' numbers).
 *
 * Entry: { id, sect, title, pl (pattern label), pat (animation), mean, tip, obs?, by? }
 *   pat.k: 'led' (named LEDs lit) | 'blink' (coloured LED groups) | 'beep' (speaker / chime) | 'pcode' (2-char display)
 *          | 'solid' | 'dark'
 * A case references an entry with  ind: '<entry id>'  and needs the "read_ind" test (see game-repair-data.js TESTS).
 */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const R = KG.data.REPAIR;

  /* ---------- sections (handbook groups) and their official sources ---------- */
  const SECT = {
    /* ASUS Q-LED: https://www.asus.com/support/faq/1042678/
       ASUS board manual (Q LEDs and Q-Code table): https://dlcdnets.asus.com/pub/ASUS/mb/SocketAM4/CROSSHAIR-VI-HERO/E12601_CROSSHAIR_VI_HERO_UM_V3_WEB.pdf */
    asus_qled: { grp: 'mb', name: 'ASUS - Q-LED (CPU / DRAM / VGA / BOOT)', note: 'Q-LED kiểm tra tuần tự CPU, RAM, card đồ họa và thiết bị khởi động khi bật máy. Nếu gặp lỗi, đèn tương ứng sáng cho tới khi lỗi được khắc phục.', src: ['https://www.asus.com/support/faq/1042678/', 'https://dlcdnets.asus.com/pub/ASUS/mb/SocketAM4/CROSSHAIR-VI-HERO/E12601_CROSSHAIR_VI_HERO_UM_V3_WEB.pdf'] },
    /* ASUS Q-LED Core: https://www.asus.com/support/faq/1047023/ */
    asus_core: { grp: 'mb', name: 'ASUS - Q-LED Core (đèn nguồn nhấp nháy)', note: 'Trên một số bo ASUS, chính đèn nguồn nháy theo 4 nhịp khác nhau trong lúc POST. Bo Intel và bo AMD báo khác nhau ở nhịp nhanh nhất.', src: ['https://www.asus.com/support/faq/1047023/'] },
    /* ASUS buzzer: https://www.asus.com/uk/support/faq/1029959/ */
    asus_buzzer: { grp: 'mb', name: 'ASUS - tiếng buzzer trên mainboard', note: 'Cần gắn loa buzzer vào header SPEAKER của main (xem sách hướng dẫn).', src: ['https://www.asus.com/uk/support/faq/1029959/'] },
    /* MSI EZ Debug LED: https://us.msi.com/support/technical_details/MB_Boot_No_Display
       https://www.msi.com/faq/2504 , https://www.msi.com/faq/faq-11230 , manual https://download-2.msi.com/archive/mnu_exe/mb/PROB760M-EDDR4.pdf */
    msi_ez: { grp: 'mb', name: 'MSI - EZ Debug LED (CPU / DRAM / VGA / BOOT)', note: 'Bốn đèn nằm cạnh đầu cắm 24-pin, sáng cho tới khi sự cố được xử lý.', src: ['https://us.msi.com/support/technical_details/MB_Boot_No_Display', 'https://www.msi.com/faq/2504', 'https://www.msi.com/faq/faq-11230', 'https://download-2.msi.com/archive/mnu_exe/mb/PROB760M-EDDR4.pdf'] },
    /* Gigabyte status LEDs: https://download.gigabyte.com/FileList/Manual/mb_manual_b760m-aorus-elite_1304_e.pdf
       https://download.gigabyte.com/FileList/Manual/mb_manual_z890-aorus-pro-ice_1004_e.pdf
       https://download1.gigabyte.com/Files/Manual/mb_manual_ga-gaming-b8_e.pdf */
    gigabyte: { grp: 'mb', name: 'Gigabyte - đèn trạng thái CPU / DRAM / VGA / BOOT', note: 'Đèn CPU, DRAM, VGA sáng nghĩa là thiết bị đó hoạt động chưa bình thường. Đèn BOOT sáng nghĩa là bo chưa vào được hệ điều hành.', src: ['https://download.gigabyte.com/FileList/Manual/mb_manual_b760m-aorus-elite_1304_e.pdf', 'https://download.gigabyte.com/FileList/Manual/mb_manual_z890-aorus-pro-ice_1004_e.pdf', 'https://download1.gigabyte.com/Files/Manual/mb_manual_ga-gaming-b8_e.pdf'] },
    /* POST / debug codes (AMI Aptio based):
       ASUS Q-Code table: https://dlcdnets.asus.com/pub/ASUS/mb/SocketAM4/CROSSHAIR-VI-HERO/E12601_CROSSHAIR_VI_HERO_UM_V3_WEB.pdf
                          https://dlcdnet.asus.com/pub/ASUS/mb/socket1150/Z97-WS/Manual&QVL/Z97-WS_Q-Code.pdf
       Gigabyte Debug LED codes: https://download.gigabyte.com/FileList/Manual/mb_manual_z890-aorus-pro-ice_1004_e.pdf
       ASRock Dr. Debug: https://tw.asrock.com/support/index.asp?cat=Debug , https://tw.asrock.com/support/faq.asp?id=334 , https://www.asrock.com/support/qa/TSDQA-102.pdf
       AMI Aptio 4.x Status Codes: https://f.hubspotusercontent10.net/hubfs/9443417/Support/BIOS_Checkpoint_and_Beep_Codes/Aptio_4_Checkpoint_and_Beep_Codes_PUB.pdf */
    post: { grp: 'mb', name: 'Mã POST 2 ký tự (Q-Code / Debug LED / Dr. Debug)', note: 'Mã hiện trên màn hình LED 2 ký tự của bo mạch, cho biết bước POST đang chạy. Nếu máy đứng im ở một mã, đó là chỗ nghi ngờ. Ý nghĩa có thể khác chút giữa hãng và đời bo: luôn đối chiếu sách hướng dẫn của đúng model. Nhãn ASUS / GIGABYTE / ASRock cho biết hãng nào có liệt kê mã đó trong tài liệu.', src: ['https://dlcdnets.asus.com/pub/ASUS/mb/SocketAM4/CROSSHAIR-VI-HERO/E12601_CROSSHAIR_VI_HERO_UM_V3_WEB.pdf', 'https://dlcdnet.asus.com/pub/ASUS/mb/socket1150/Z97-WS/Manual&QVL/Z97-WS_Q-Code.pdf', 'https://download.gigabyte.com/FileList/Manual/mb_manual_z890-aorus-pro-ice_1004_e.pdf', 'https://tw.asrock.com/support/index.asp?cat=Debug', 'https://tw.asrock.com/support/faq.asp?id=334', 'https://www.asrock.com/support/qa/TSDQA-102.pdf', 'https://f.hubspotusercontent10.net/hubfs/9443417/Support/BIOS_Checkpoint_and_Beep_Codes/Aptio_4_Checkpoint_and_Beep_Codes_PUB.pdf'] },
    /* AMIBIOS8: https://www.ami.com/resources/amibios8-checkpoint-and-beep-codes/
       https://f.hubspotusercontent10.net/hubfs/9443417/Support/BIOS_Checkpoint_and_Beep_Codes/AMIBIOS8_Checkpoint_and_Beep_Codes_PUB.pdf */
    ami: { grp: 'beep', name: 'BIOS AMI (AMIBIOS8) - tiếng bíp', note: 'Danh sách do AMI công bố: bíp chỉ dùng khi lỗi xảy ra trước khi card hiển thị khởi tạo xong. Chỉ liệt kê các mã có trong tài liệu AMI.', src: ['https://www.ami.com/resources/amibios8-checkpoint-and-beep-codes/', 'https://f.hubspotusercontent10.net/hubfs/9443417/Support/BIOS_Checkpoint_and_Beep_Codes/AMIBIOS8_Checkpoint_and_Beep_Codes_PUB.pdf'] },
    /* AMI Aptio 4.x: https://f.hubspotusercontent10.net/hubfs/9443417/Support/BIOS_Checkpoint_and_Beep_Codes/Aptio_4_Checkpoint_and_Beep_Codes_PUB.pdf */
    aptio: { grp: 'beep', name: 'BIOS AMI Aptio 4.x - tiếng bíp (UEFI)', note: 'Bảng PEI / DXE trong tài liệu "Aptio 4.x Status Codes" của AMI. Một số hãng bo tùy biến lại.', src: ['https://f.hubspotusercontent10.net/hubfs/9443417/Support/BIOS_Checkpoint_and_Beep_Codes/Aptio_4_Checkpoint_and_Beep_Codes_PUB.pdf'] },
    /* Award beep codes as printed in Gigabyte motherboard manuals (BIOS Award), troubleshooting section:
       https://www.manualowl.com/m/Gigabyte/GA-965P-DS3/Manual/207906?page=82 (GA-965P-DS3, Q5 of the Troubleshooting chapter)
       https://manualsdump.com/en/manuals/gigabyte-ga-7vt600/122784/95 (GA-7VT600) */
    award: { grp: 'beep', name: 'BIOS Award - tiếng bíp (theo sách hướng dẫn Gigabyte)', note: 'Bảng in trong sách hướng dẫn của Gigabyte cho bo dùng BIOS Award; Gigabyte ghi chú chỉ để tham khảo, tình huống có thể khác nhau.', src: ['https://www.manualowl.com/m/Gigabyte/GA-965P-DS3/Manual/207906?page=82', 'https://manualsdump.com/en/manuals/gigabyte-ga-7vt600/122784/95'] },
    /* PhoenixBIOS 4.0 Release 6 user's manual: https://bitsavers.org/pdf/phoenix/PhoenixBIOS_4.0_Users_Manual_2000.pdf */
    phoenix: { grp: 'beep', name: 'BIOS Phoenix 4.0 - tiếng bíp 4 nhóm', note: 'Mã bíp suy ra từ test point: tách 8 bit thành 4 nhóm 2 bit, mỗi nhóm cộng 1, rồi bíp ngắn bấy nhiêu lần (ví dụ 16h = 1-2-2-3). Nhóm cách nhau một nhịp nghỉ.', src: ['https://bitsavers.org/pdf/phoenix/PhoenixBIOS_4.0_Users_Manual_2000.pdf'] },
    /* Dell laptop LEDs: https://www.dell.com/support/kbdoc/en-us/000131044/diagnostic-and-battery-indicators-for-dell-latitude-laptops-and-tablets
       https://www.dell.com/support/kbdoc/en-us/000141346/ , https://www.dell.com/support/kbdoc/en-us/000135030/
       https://www.dell.com/support/kbdoc/en-us/000141206/ , https://www.dell.com/support/kbdoc/en-us/000140521/ */
    dell_lap: { grp: 'dell', name: 'Dell laptop - đèn pin / đèn nguồn (hổ phách rồi trắng)', note: 'Số nháy đầu = số lần hổ phách, số thứ hai = số lần trắng. Nghỉ khoảng 1,5 giây giữa hai nhóm và khoảng 3 giây trước khi lặp lại. Bảng dưới theo Latitude; Inspiron / XPS / Vostro có bảng riêng, nhiều mã trùng.', src: ['https://www.dell.com/support/kbdoc/en-us/000131044/diagnostic-and-battery-indicators-for-dell-latitude-laptops-and-tablets', 'https://www.dell.com/support/kbdoc/en-us/000141346/', 'https://www.dell.com/support/kbdoc/en-us/000135030/', 'https://www.dell.com/support/kbdoc/en-us/000141206/', 'https://www.dell.com/support/kbdoc/en-us/000140521/'] },
    /* Dell ePSA: https://www.dell.com/support/kbdoc/en-us/000181167/reference-table-of-epsa-psa-error-codes-and-troubleshooting-steps-2000-0nnn-series */
    dell_epsa: { grp: 'dell', name: 'Dell ePSA / SupportAssist - mã lỗi 2000-0NNN', note: 'Khi máy không hiển thị được thông báo, ba số cuối của mã (NNN) là "mã bíp / đèn": ví dụ 2000-0142 = 1 nháy, nghỉ, 4 nháy, nghỉ, 2 nháy. Dell khuyên cập nhật BIOS trước khi chạy lại chẩn đoán.', src: ['https://www.dell.com/support/kbdoc/en-us/000181167/reference-table-of-epsa-psa-error-codes-and-troubleshooting-steps-2000-0nnn-series'] },
    /* Dell OptiPlex: https://www.dell.com/support/kbdoc/en-us/000126021/a-reference-guide-to-the-dell-optiplex-diagnostic-indicators */
    dell_opti: { grp: 'dell', name: 'Dell OptiPlex (2020-2025) - đèn nút nguồn', note: 'Đèn nút nguồn nháy hổ phách theo cặp số: nháy N lần, nghỉ ngắn, nháy M lần, nghỉ dài rồi lặp. Đèn chỉ cho biết POST đã đi tới đâu, không nhất thiết là nguyên nhân gây dừng.', src: ['https://www.dell.com/support/kbdoc/en-us/000126021/a-reference-guide-to-the-dell-optiplex-diagnostic-indicators'] },
    /* Dell PSU BIST: https://www.dell.com/support/kbdoc/en-us/000125179/how-to-run-a-power-supply-unit-self-test-on-a-dell-desktop-or-all-in-one-computer */
    dell_psu: { grp: 'dell', name: 'Dell máy bàn - tự kiểm tra nguồn (PSU BIST)', note: 'Không phải máy nào cũng có nút BIST; một số đời cũ test bằng cách rút/cắm lại dây nguồn và xem đèn.', src: ['https://www.dell.com/support/kbdoc/en-us/000125179/how-to-run-a-power-supply-unit-self-test-on-a-dell-desktop-or-all-in-one-computer'] },
    /* Dell beep: https://www.dell.com/support/kbdoc/en-us/000132041/understanding-beep-codes-on-a-dell-notebook-pc , https://www.dell.com/support/kbdoc/en-us/000124349/understanding-beep-codes-on-a-dell-desktop-pc */
    dell_beep: { grp: 'dell', name: 'Dell - tiếng bíp POST (laptop / máy bàn)', note: 'Bíp 300 ms, khoảng cách 300 ms, 3 giây giữa các chuỗi; lặp đến khi bấm nguồn. Tần số không được Dell công bố.', src: ['https://www.dell.com/support/kbdoc/en-us/000132041/understanding-beep-codes-on-a-dell-notebook-pc', 'https://www.dell.com/support/kbdoc/en-us/000124349/understanding-beep-codes-on-a-dell-desktop-pc'] },
    /* HP desktops: https://support.hp.com/us-en/document/ish_1997210-1528385-16 */
    hp_desk: { grp: 'hp', name: 'HP máy bàn - đèn nút nguồn đỏ (dài) rồi trắng (ngắn)', note: 'Đèn đỏ nháy = nhóm lỗi chính, nháy dài; đèn trắng nháy = nhóm phụ, nháy ngắn. Nghỉ 1 giây sau nhóm đỏ, 2 giây sau nhóm trắng rồi lặp. Không phải model nào cũng có.', src: ['https://support.hp.com/us-en/document/ish_1997210-1528385-16'] },
    /* HP notebooks: https://support.hp.com/us-en/document/ish_1997719-1528356-16
       https://support.hp.com/br-pt/document/c05193932 , https://support.hp.com/tw-zh/document/c02530895 */
    hp_nb: { grp: 'hp', name: 'HP laptop - đèn Caps Lock / Num Lock', note: 'Hai kiểu: (1) máy đời UEFI cũ nháy đèn Caps Lock + Num Lock 1 đến 6 lần, lặp 3 nhóm; (2) máy đời mới nháy Caps Lock đỏ (nhóm chính, dài) rồi trắng (nhóm phụ, ngắn). Không phải model nào cũng có.', src: ['https://support.hp.com/us-en/document/ish_1997719-1528356-16', 'https://support.hp.com/br-pt/document/c05193932', 'https://support.hp.com/tw-zh/document/c02530895'] },
    /* Lenovo ThinkPad beep errors: https://download.lenovo.com/pccbbs/pubs/t480/html_en/html/Beep_errors_%28topic%29_T0000574776.html
       Battery-charge LED indicator diagnosis: https://download.lenovo.com/manual/thinkpad_t14g5_t16g3_p14sg5/ug/html_en/en/Battery-charge_LED_indicator_diagnosis.html
       SmartBeep: https://support.lenovo.com/us/en/solutions/ht503578-information-on-new-thinkpad-smartbeep-technology-thinkpad */
    lenovo_tp: { grp: 'lenovo', name: 'Lenovo ThinkPad - SmartBeep và đèn sạc', note: 'Khi màn hình đen kèm tiếng kêu, ThinkPad phát một chuỗi giai điệu mã hóa lỗi (SmartBeep). Mở app Lenovo PC Diagnostics gần máy rồi nhấn Fn để phát lại: app giải mã ra mã 4 số. Đèn sạc/pin cũng nháy hổ phách rồi trắng theo mã. Lenovo khuyên liên hệ hỗ trợ trước khi tự sửa.', src: ['https://download.lenovo.com/pccbbs/pubs/t480/html_en/html/Beep_errors_%28topic%29_T0000574776.html', 'https://download.lenovo.com/manual/thinkpad_t14g5_t16g3_p14sg5/ug/html_en/en/Battery-charge_LED_indicator_diagnosis.html', 'https://support.lenovo.com/us/en/solutions/ht503578-information-on-new-thinkpad-smartbeep-technology-thinkpad'] },
    /* ThinkCentre: https://support.lenovo.com/cw/en/solutions/ht505216-post-beep-symptoms-thinkcentre */
    lenovo_tc: { grp: 'lenovo', name: 'Lenovo ThinkCentre - tiếng bíp POST', note: 'Bíp ngắn / dài do Lenovo công bố cho ThinkCentre. Model cụ thể có thể có thêm mã trong Hardware Maintenance Manual.', src: ['https://support.lenovo.com/cw/en/solutions/ht505216-post-beep-symptoms-thinkcentre'] },
    /* Apple: https://support.apple.com/en-us/102210 , https://support.apple.com/en-us/108900 */
    apple: { grp: 'apple', name: 'Apple Mac - tiếng bíp khi khởi động và DFU', note: 'Các tiếng bíp này khác với tiếng chuông khởi động bình thường. Mac Apple silicon và Mac có chip T2 dùng DFU để Revive / Restore firmware từ một Mac khác.', src: ['https://support.apple.com/en-us/102210', 'https://support.apple.com/en-us/108900'] },
    /* Intel NUC: https://www.intel.com/content/dam/support/us/en/documents/mini-pcs/NUC8CHX_TechProdSpec.pdf (5.1 Front-panel Power LED Blink Codes)
       https://www.intel.com/content/dam/support/us/en/documents/mini-pcs/NUC8i3BE_NUC8i5BE_NUC8i7BE_TechProdSpec.pdf (4.1)
       https://www.intel.com/content/www/us/en/support/topics/wizard-nuc.html */
    nuc: { grp: 'nuc', name: 'Intel NUC - đèn nút nguồn phía trước', note: 'Màu chính thường là xanh dương, màu phụ là hổ phách (theo tài liệu NUC8). Người dùng có thể đổi hành vi đèn trong BIOS.', src: ['https://www.intel.com/content/dam/support/us/en/documents/mini-pcs/NUC8CHX_TechProdSpec.pdf', 'https://www.intel.com/content/dam/support/us/en/documents/mini-pcs/NUC8i3BE_NUC8i5BE_NUC8i7BE_TechProdSpec.pdf', 'https://www.intel.com/content/www/us/en/support/topics/wizard-nuc.html'] },
    /* ASUS notebooks: https://www.asus.com/global/support/faq/1014276/ , https://www.asus.com/support/faq/1050298/ , https://www.asus.com/support/faq/1050239/ */
    asus_nb: { grp: 'oem', name: 'ASUS laptop - đèn nguồn / đèn sạc và màn hình đen', note: 'ASUS không công bố bảng mã nhấp nháy cho laptop; chỉ có các hướng dẫn xử lý khi màn hình đen.', src: ['https://www.asus.com/global/support/faq/1014276/', 'https://www.asus.com/support/faq/1050298/', 'https://www.asus.com/support/faq/1050239/'] },
    /* MSI notebooks: https://download-2.msi.com/archive/mnu_exe/nb/MS-1822_MS-1823_v1.1_English.pdf , https://www.msi.com/support/technical_details/NB_Battery_Blink */
    msi_nb: { grp: 'oem', name: 'MSI laptop - đèn nguồn và đèn pin', note: 'Theo sách hướng dẫn MSI. MSI không công bố bảng mã nhấp nháy khởi động cho laptop.', src: ['https://download-2.msi.com/archive/mnu_exe/nb/MS-1822_MS-1823_v1.1_English.pdf', 'https://www.msi.com/support/technical_details/NB_Battery_Blink'] },
    /* Acer: https://community.acer.com/en/en/kb/articles/17104-notebook-powers-on-with-no-image-on-the-display
       https://global-download.acer.com/GDFiles/Document/Lifecycle%20Ext.%20Guide/Lifecycle%20Ext.%20Guide_Acer_1.0_A_A.pdf */
    acer: { grp: 'oem', name: 'Acer laptop - không có bảng mã đèn công khai', note: 'Acer không công bố bảng mã nhấp nháy; chỉ có quy trình xử lý khi bật máy không lên hình và khôi phục BIOS (Crisis Recovery).', src: ['https://community.acer.com/en/en/kb/articles/17104-notebook-powers-on-with-no-image-on-the-display', 'https://global-download.acer.com/GDFiles/Document/Lifecycle%20Ext.%20Guide/Lifecycle%20Ext.%20Guide_Acer_1.0_A_A.pdf'] }
  };
  const GRP = [
    ['mb', 'Mainboard'], ['beep', 'Beep BIOS'], ['dell', 'Dell'], ['hp', 'HP'], ['lenovo', 'Lenovo'], ['apple', 'Apple Mac'], ['nuc', 'Intel NUC'], ['oem', 'ASUS / MSI / Acer laptop']
  ];

  /* ---------- pattern builders ---------- */
  const LED = (on) => ({ k: 'led', all: ['CPU', 'DRAM', 'VGA', 'BOOT'], on });
  const BL = (g, o) => Object.assign({ k: 'blink', g, on: 300, off: 300, gap: 1200, loop: 2600, led: 'Đèn báo', timing: 'approx' }, o || {});
  const BP = (s, o) => Object.assign({ k: 'beep', s, loop: 2200, tone: 'pc', profile: 'approx', timing: 'approx' }, o || {});
  const BE = (s, o) => BP(s, Object.assign({ profile: 'dell', timing: 'exact' }, o || {}));
  const PCODE = (code) => ({ k: 'pcode', code });
  const SOLID = (c, led) => ({ k: 'solid', c, led });
  const DARK = { k: 'dark' };
  const CVI = { amber: 'hổ phách', white: 'trắng', red: 'đỏ', blue: 'xanh dương' };

  function autoLabel(p) {
    if (p.k === 'blink') {
      const same = p.g.every((x) => x[0] === p.g[0][0]);
      if (same && p.g.length > 1) return p.g.map((x) => x[1]).join('-') + ' lần ' + CVI[p.g[0][0]] + ' (nghỉ giữa các nhóm)';
      return p.g.map((x) => x[1] + ' lần ' + CVI[x[0]]).join(' rồi ');
    }
    if (p.k === 'beep') {
      if (p.notes) return 'một chuỗi giai điệu';
      const groups = p.s.split(' ');
      if (groups.length > 1) return groups.map((g) => g.length).join('-') + ' tiếng bíp ngắn (nhóm cách nhau nhịp nghỉ)';
      const runs = [];
      p.s.replace(/s+|l+/g, (m) => runs.push(m.length + ' ' + (m[0] === 'l' ? 'dài' : 'ngắn')));
      return runs.join(' + ');
    }
    if (p.k === 'led') return 'đèn ' + p.on.join(', ') + ' sáng';
    if (p.k === 'pcode') return 'mã ' + p.code;
    if (p.k === 'solid') return 'sáng đều';
    return 'màn hình tối';
  }
  function autoObs(p, pl) {
    if (p.k === 'led') return 'Trên mainboard, đèn "' + p.on.join('", "') + '" sáng liên tục sau khi bật máy.';
    if (p.k === 'blink') return p.led + ' nhấp nháy theo mẫu: ' + pl + '.';
    if (p.k === 'beep') return 'Máy phát ra tiếng bíp: ' + pl + '.';
    if (p.k === 'pcode') return 'Màn hình LED 2 ký tự trên mainboard đứng im ở mã "' + p.code + '".';
    if (p.k === 'solid') return (p.led || 'Đèn nguồn') + ' sáng đều, không nhấp nháy.';
    return 'Màn hình hoàn toàn tối.';
  }

  const CODES = {};
  const ORDER = [];
  /* row: [id, title, pat, mean, tip, pl?, obs?, by?] */
  function sect(s, rows) {
    rows.forEach((r) => {
      const pl = r[5] || autoLabel(r[2]);
      const e = { id: r[0], sect: s, title: r[1], pat: r[2], pl, mean: r[3], tip: r[4], obs: r[6] || autoObs(r[2], pl), by: r[7] || null };
      CODES[e.id] = e; ORDER.push(e.id);
    });
  }

  /* ----- ASUS Q-LED ----- */
  sect('asus_qled', [
    ['asus_q_cpu', 'ASUS Q-LED · CPU', LED(['CPU']), 'Đèn CPU sáng: CPU không được nhận hoặc bị lỗi', 'Cắm lại CPU, vệ sinh chân tiếp xúc, kiểm tra chân cong/gãy; nếu vẫn lỗi thì thử CPU khác.'],
    ['asus_q_dram', 'ASUS Q-LED · DRAM', LED(['DRAM']), 'Đèn DRAM sáng: RAM chưa lắp, lắp chưa đúng hoặc bị lỗi', 'Cắm lại RAM chắc chắn, lau chân RAM / khe, thử từng thanh một, ưu tiên RAM trong danh sách QVL của hãng.'],
    ['asus_q_vga', 'ASUS Q-LED · VGA', LED(['VGA']), 'Đèn VGA sáng: card đồ họa không được nhận hoặc bị lỗi', 'Cắm lại card đồ họa, làm sạch chân PCIe; nếu vẫn lỗi thì thử card khác.'],
    ['asus_q_boot', 'ASUS Q-LED · BOOT', LED(['BOOT']), 'Đèn BOOT sáng: không có thiết bị khởi động hoặc thiết bị khởi động lỗi', 'Cắm lại cáp SATA / SSD M.2 (vặn chặt ốc M.2), thử cáp, cổng hoặc ổ khác.']
  ]);
  /* ----- ASUS Q-LED Core ----- */
  sect('asus_core', [
    ['asus_c_fast_intel', 'ASUS Q-LED Core · nháy rất nhanh (bo Intel)', BL([['white', 1, 125, 125]], { gap: 0, loop: 0, led: 'Đèn nguồn trên mainboard', timing: 'exact' }), 'Nháy rất nhanh (chu kỳ 0,25 giây, 4 lần/giây) trên bo Intel: không nhận RAM (DRAM)', 'Cắm lại RAM chắc khớp, lau chân, dùng RAM trong QVL, thử từng thanh; nếu không được thì thay RAM. Lỗi ép xung thủ công cũng gây ra nhịp này.', 'chu kỳ 0,25 giây (4 lần mỗi giây), liên tục'],
    ['asus_c_fast_amd', 'ASUS Q-LED Core · nháy rất nhanh (bo AMD)', BL([['white', 1, 125, 125]], { gap: 0, loop: 0, led: 'Đèn nguồn trên mainboard' }), 'Nháy rất nhanh (chu kỳ 0,25 giây) trên bo AMD: không nhận CPU', 'Lắp lại CPU, kiểm tra bụi bẩn ở chân socket / chân CPU và chân gãy; không được thì thử CPU khác.', 'chu kỳ 0,25 giây (4 lần mỗi giây), liên tục'],
    ['asus_c_slow', 'ASUS Q-LED Core · nháy chậm', BL([['white', 1, 1000, 1000]], { gap: 0, loop: 0, led: 'Đèn nguồn trên mainboard' }), 'Nháy chậm (chu kỳ 2 giây): không nhận VGA (card đồ họa / đầu ra hình)', 'Cắm lại card rời, vệ sinh chân PCIe; nếu dùng đồ họa tích hợp hãy kiểm tra CPU có iGPU không; kiểm tra màn hình và cáp.', 'chu kỳ 2 giây (sáng 1 giây, tắt 1 giây), liên tục'],
    ['asus_c_vslow', 'ASUS Q-LED Core · nháy rất chậm', BL([['white', 1, 4000, 4000]], { gap: 0, loop: 0, led: 'Đèn nguồn trên mainboard' }), 'Nháy rất chậm (chu kỳ 8 giây: sáng 4 giây, tắt 4 giây): không nhận thiết bị khởi động', 'Cắm lại cáp SATA hoặc SSD M.2 (vặn chặt ốc M.2), lau chân vàng; thử cáp, cổng hoặc ổ khác.', 'chu kỳ 8 giây (sáng 4 giây, tắt 4 giây), liên tục'],
    ['asus_c_solid', 'ASUS Q-LED Core · sáng liên tục', SOLID('white', 'Đèn nguồn trên mainboard'), 'Đèn nguồn cuối cùng sáng liên tục: khởi động bình thường', 'Không có lỗi ở bước POST.']
  ]);
  /* ----- ASUS buzzer ----- */
  sect('asus_buzzer', [
    ['asus_b_ok', 'ASUS buzzer · 1 tiếng ngắn', BP('s'), 'Một tiếng ngắn: khởi động bình thường', 'Nếu vẫn không có hình, hãy kiểm tra màn hình và cáp tín hiệu.', null, 'Loa buzzer kêu một tiếng ngắn.'],
    ['asus_b_mem', 'ASUS buzzer · 1 dài 2 ngắn', BP('lss'), 'Một dài hai ngắn: phát hiện bất thường ở bộ nhớ (RAM)', 'Kiểm tra RAM đã lắp đúng chưa (theo sách hướng dẫn của bo).'],
    ['asus_b_gpu', 'ASUS buzzer · 1 dài 3 ngắn', BP('lsss'), 'Một dài ba ngắn: bất thường ở card đồ họa', 'Nếu card cần nguồn phụ, đảm bảo nguồn (PSU) đủ công suất.'],
    ['asus_b_cpu', 'ASUS buzzer · 1 dài 4 ngắn', BP('lssss'), 'Một dài bốn ngắn: lỗi quạt CPU, quá nhiệt CPU hoặc quá áp CPU', 'Kiểm tra CPU và quạt CPU đã lắp đúng; nếu vẫn lỗi, nạp BIOS mặc định hoặc xóa CMOS.']
  ]);
  /* ----- MSI EZ Debug LED ----- */
  sect('msi_ez', [
    ['msi_ez_cpu', 'MSI EZ Debug · CPU', LED(['CPU']), 'Đèn CPU sáng: CPU không được nhận hoặc bị lỗi', 'Lắp lại CPU và kiểm tra chân socket có bị cong không.'],
    ['msi_ez_dram', 'MSI EZ Debug · DRAM', LED(['DRAM']), 'Đèn DRAM sáng: RAM không được nhận, bị lỗi hoặc không tương thích với bo', 'Thử từng thanh một, xóa CMOS (jumper JBAT1), kiểm tra chân CPU, cập nhật BIOS nếu cần.'],
    ['msi_ez_vga', 'MSI EZ Debug · VGA', LED(['VGA']), 'Đèn VGA sáng: card đồ họa (hoặc iGPU) không được nhận hoặc bị lỗi', 'Cắm lại card đồ họa, thử cáp / cổng khác.'],
    ['msi_ez_boot', 'MSI EZ Debug · BOOT', LED(['BOOT']), 'Đèn BOOT sáng: thiết bị khởi động không được nhận hoặc bị lỗi', 'Kiểm tra cáp / khe của ổ khởi động và thử ổ khác.']
  ]);
  /* ----- Gigabyte ----- */
  sect('gigabyte', [
    ['gb_cpu', 'Gigabyte · đèn CPU', LED(['CPU']), 'Đèn CPU sáng: CPU hoạt động chưa bình thường', 'Kiểm tra CPU và socket.'],
    ['gb_dram', 'Gigabyte · đèn DRAM', LED(['DRAM']), 'Đèn DRAM sáng: bộ nhớ hoạt động chưa bình thường', 'Cắm lại RAM, thử từng thanh.'],
    ['gb_vga', 'Gigabyte · đèn VGA', LED(['VGA']), 'Đèn VGA sáng: card đồ họa hoạt động chưa bình thường', 'Cắm lại card, kiểm tra cáp nguồn PCIe.'],
    ['gb_boot', 'Gigabyte · đèn BOOT', LED(['BOOT']), 'Đèn BOOT sáng: bo chưa vào được hệ điều hành', 'Kiểm tra ổ khởi động và thứ tự boot.']
  ]);

  /* ----- POST codes (code, meaning, tip, by[], progress?) ----- */
  const A = 'asus', G = 'gigabyte', S = 'asrock';
  const PROG = 'Đây là mã tiến trình, không phải lỗi. Chỉ đáng lo khi máy đứng im ở mã này: khi đó thử cấu hình tối thiểu và xóa CMOS.';
  [
    ['00', 'Theo ASRock, nhóm 00-19 (cùng FF, D0-D3) liên quan khởi tạo CPU. ASUS ghi mã 00 là "không dùng"', 'Theo ASRock: kiểm tra CPU đã lắp đúng, xóa CMOS.', [S]],
    ['10', 'PEI Core bắt đầu chạy (Gigabyte)', PROG, [G], 1],
    ['31', 'Đã nhận bộ nhớ (Memory installed)', 'Bình thường: RAM đã được nhận.', [A, G], 1],
    ['50', 'Lỗi khởi tạo RAM: loại RAM không hợp lệ hoặc tốc độ không tương thích (ASUS ghi chung 50-53 là lỗi khởi tạo bộ nhớ)', 'Kiểm tra RAM có hợp với bo / CPU không (loại, tốc độ), thử RAM trong QVL, tắt XMP.', [A, S]],
    ['51', 'Lỗi khởi tạo RAM: không đọc được SPD (theo ASRock)', 'Cắm lại RAM, thử từng thanh một.', [S]],
    ['52', 'Lỗi khởi tạo RAM: kích thước không hợp lệ hoặc các thanh RAM không khớp nhau (theo ASRock)', 'Dùng các thanh cùng loại / cùng kit; thử từng thanh.', [S]],
    ['53', 'Lỗi khởi tạo RAM: không có RAM dùng được (theo ASRock)', 'Cắm lại RAM, thử khe khác và thanh khác.', [S]],
    ['54', 'Lỗi khởi tạo RAM không xác định', 'Xóa CMOS, thử từng thanh một.', [A, G, S]],
    ['55', 'Chưa nhận RAM (Memory not installed)', 'Cắm lại RAM chắc khớp, thử từng thanh / từng khe, dùng RAM trong QVL; theo ASRock: xóa CMOS.', [A, G, S]],
    ['56', 'Loại CPU hoặc tốc độ CPU không hợp lệ', 'Kiểm tra danh sách CPU hỗ trợ và phiên bản BIOS của bo.', [A, G, S]],
    ['57', 'CPU không khớp (CPU mismatch)', 'Kiểm tra CPU có hợp với bo / BIOS không.', [A, G, S]],
    ['58', 'CPU tự kiểm tra thất bại hoặc có thể lỗi cache CPU', 'Thử CPU khác / xóa CMOS; cân nhắc CPU lỗi.', [A, G, S]],
    ['59', 'Không tìm thấy microcode CPU hoặc cập nhật microcode thất bại', 'Cập nhật BIOS lên bản hỗ trợ CPU.', [A, G, S]],
    ['5A', 'Lỗi nội bộ CPU', 'Thử CPU khác để loại trừ.', [A, G, S]],
    ['99', 'Đang khởi tạo Super I/O (mã tiến trình)', PROG, [A, G, S], 1],
    ['9A', 'Bắt đầu khởi tạo USB (nhóm 9A-9D là các bước USB)', PROG + ' Nghi ngờ thiết bị USB: rút bớt thiết bị.', [A, G, S], 1],
    ['A0', 'Bắt đầu khởi tạo IDE / ổ lưu trữ', PROG, [A, G, S], 1],
    ['A2', 'Dò và cài đặt các thiết bị lưu trữ (IDE) đang kết nối', PROG + ' Nếu đứng ở A2: rút từng ổ để tìm ổ gây treo.', [A, G, S], 1],
    ['A9', 'Bắt đầu vào BIOS Setup', 'Bình thường: máy đang vào BIOS Setup.', [A, G, S], 1],
    ['AB', 'Chờ lệnh người dùng trong BIOS Setup', 'Bình thường: máy đang ở màn hình BIOS Setup.', [A, G, S], 1],
    ['AA', 'Theo ASRock: đang vào hệ điều hành (ASUS / Gigabyte ghi mã này là "dành riêng")', 'Bình thường theo ASRock: sắp vào hệ điều hành.', [S], 1],
    ['D0', 'Lỗi khởi tạo CPU', 'Kiểm tra CPU đã lắp đúng, xóa CMOS.', [A, G, S]],
    ['D1', 'Lỗi khởi tạo IOH (cầu Bắc / System Agent)', 'Xóa CMOS, cập nhật BIOS; có thể lỗi bo mạch.', [A, G, S]],
    ['D2', 'Lỗi khởi tạo PCH / cầu Nam', 'Xóa CMOS, cập nhật BIOS; có thể lỗi bo mạch.', [A, G, S]],
    ['D4', 'Lỗi cấp phát tài nguyên PCI (hết tài nguyên)', 'Rút bớt card PCIe / thiết bị M.2 rồi thử lại.', [A, G, S]],
    ['D5', 'Không đủ chỗ cho Option ROM kiểu Legacy', 'Rút bớt card có Option ROM hoặc bật UEFI.', [A, G]],
    ['D6', 'Không tìm thấy thiết bị xuất hình (No Console Output Devices)', 'Theo ASRock: xóa CMOS, cắm lại card, thử khe PCIe hoặc card khác.', [A, G, S]],
    ['D7', 'Không tìm thấy thiết bị nhập (No Console Input Devices: bàn phím / chuột)', 'Kiểm tra bàn phím / chuột, thử cổng USB khác.', [A, G, S]],
    ['D8', 'Mật khẩu BIOS không hợp lệ', 'Nhập đúng mật khẩu, hoặc xóa CMOS nếu được phép.', [A, G, S]],
    ['E8', 'Phục hồi từ chế độ ngủ S3 thất bại', 'Tắt hẳn rồi bật lại, xóa CMOS nếu lặp lại.', [G, S]],
    ['F0', 'Chế độ khôi phục BIOS được kích hoạt do vùng firmware không hợp lệ', 'Dùng BIOS dự phòng / flash lại BIOS theo hãng.', [G]],
    ['F9', 'Không tìm thấy capsule khôi phục (recovery)', 'Chuẩn bị đúng file BIOS khôi phục của hãng.', [G]]
  ].forEach((c) => {
    const code = c[0];
    const e = { id: 'post_' + code, sect: 'post', title: 'Mã POST ' + code, pat: PCODE(code), pl: 'mã ' + code, mean: c[1], tip: c[2], obs: 'Màn hình LED 2 ký tự trên mainboard đứng im ở mã "' + code + '".', by: c[3], prog: !!c[4] };
    CODES[e.id] = e; ORDER.push(e.id);
  });

  /* ----- AMIBIOS8 beeps ----- */
  sect('ami', [
    ['ami8_1', 'AMI · 1 bíp', BP('s'), '1 bíp: lỗi bộ đếm làm tươi bộ nhớ (memory refresh timer)', 'AMI khuyên: cắm lại RAM hoặc thay bằng RAM tốt đã biết.'],
    ['ami8_3', 'AMI · 3 bíp', BP('sss'), '3 bíp: lỗi kiểm tra đọc/ghi bộ nhớ nền (base memory)', 'AMI khuyên: cắm lại RAM hoặc thay bằng RAM tốt đã biết.'],
    ['ami8_6', 'AMI · 6 bíp', BP('ssssss'), '6 bíp: lệnh BAT của bộ điều khiển bàn phím thất bại', 'Lỗi nghiêm trọng của bo; rút bớt card mở rộng không cần thiết để loại trừ card gây nhiễu rồi thử lại.'],
    ['ami8_7', 'AMI · 7 bíp', BP('sssssss'), '7 bíp: lỗi ngoại lệ chung (processor exception interrupt)', 'Lỗi nghiêm trọng của bo; rút bớt card mở rộng không cần thiết để loại trừ card gây nhiễu rồi thử lại.'],
    ['ami8_8', 'AMI · 8 bíp', BP('ssssssss'), '8 bíp: lỗi bộ nhớ hiển thị (card đồ họa hệ thống)', 'Nếu là card rời: cắm lại hoặc thay card đồ họa.']
  ]);
  /* ----- AMI Aptio beeps ----- */
  sect('aptio', [
    ['aptio_pei1', 'Aptio PEI · 1 bíp', BP('s'), '1 bíp (giai đoạn PEI): chưa cài / chưa nhận RAM (Memory not installed)', 'Cắm lại RAM, thử từng thanh / từng khe.'],
    ['aptio_pei2', 'Aptio PEI · 2 bíp', BP('ss'), '2 bíp (giai đoạn PEI): bắt đầu khôi phục BIOS (Recovery started)', 'Để máy chạy hết quy trình khôi phục.'],
    ['aptio_pei4', 'Aptio PEI · 4 bíp', BP('ssss'), '4 bíp (giai đoạn PEI): khôi phục thất bại hoặc phục hồi từ S3 thất bại', 'Thử lại với file / bản BIOS khôi phục đúng.'],
    ['aptio_dxe5', 'Aptio DXE · 5 bíp', BP('sssss'), '5 bíp (giai đoạn DXE): không tìm thấy thiết bị xuất hình hoặc thiết bị nhập', 'Kiểm tra card hình / màn hình và bàn phím.'],
    ['aptio_dxe6', 'Aptio DXE · 6 bíp', BP('ssssss'), '6 bíp (giai đoạn DXE): cập nhật flash BIOS thất bại', 'Làm lại cập nhật / khôi phục BIOS đúng cách.'],
    ['aptio_dxe8', 'Aptio DXE · 8 bíp', BP('ssssssss'), '8 bíp (giai đoạn DXE): không đáp ứng được yêu cầu tài nguyên PCI của nền tảng', 'Rút bớt card PCIe.']
  ]);
  /* ----- Award beeps (Gigabyte manuals) ----- */
  sect('award', [
    ['award_ok', 'Award · 1 bíp ngắn', BP('s'), '1 bíp ngắn: hệ thống khởi động thành công', 'Bình thường.'],
    ['award_cmos', 'Award · 2 bíp ngắn', BP('ss'), '2 bíp ngắn: lỗi cài đặt CMOS', 'Vào BIOS kiểm tra / nạp lại mặc định, thay pin CMOS nếu mất cài đặt.'],
    ['award_dram', 'Award · 1 dài 1 ngắn', BP('ls'), '1 dài 1 ngắn: lỗi RAM hoặc lỗi mainboard', 'Cắm lại RAM, thử từng thanh.'],
    ['award_vga', 'Award · 1 dài 2 ngắn', BP('lss'), '1 dài 2 ngắn: lỗi màn hình hoặc card đồ họa', 'Cắm lại card, kiểm tra cáp và màn hình.'],
    ['award_kb', 'Award · 1 dài 3 ngắn', BP('lsss'), '1 dài 3 ngắn: lỗi bàn phím', 'Kiểm tra / thử bàn phím khác.'],
    ['award_rom', 'Award · 1 dài 9 ngắn', BP('lsssssssss'), '1 dài 9 ngắn: lỗi BIOS ROM', 'Khôi phục / flash lại BIOS theo hãng.'],
    ['award_dram_c', 'Award · bíp dài liên tục', BP('llll', { loop: 0 }), 'Bíp dài liên tục: lỗi RAM', 'Cắm lại RAM, thử từng thanh.', 'bíp dài liên tục'],
    ['award_pwr', 'Award · bíp ngắn liên tục', BP('ssssssss', { loop: 0 }), 'Bíp ngắn liên tục: lỗi nguồn điện', 'Kiểm tra nguồn (PSU), thử nguồn khác.', 'bíp ngắn liên tục']
  ]);
  /* ----- Phoenix beeps ----- */
  sect('phoenix', [
    ['ph_1223', 'Phoenix · 1-2-2-3', BP('s ss ss sss'), '1-2-2-3 (test point 16h): lỗi checksum BIOS ROM', 'Khôi phục / nạp lại BIOS.'],
    ['ph_1311', 'Phoenix · 1-3-1-1', BP('s sss s s'), '1-3-1-1 (test point 20h): kiểm tra làm tươi DRAM thất bại', 'Cắm lại / thử RAM khác.'],
    ['ph_1313', 'Phoenix · 1-3-1-3', BP('s sss s sss'), '1-3-1-3 (test point 22h): kiểm tra bộ điều khiển bàn phím 8742 thất bại', 'Kiểm tra bàn phím và bo mạch.'],
    ['ph_1341', 'Phoenix · 1-3-4-1', BP('s sss ssss s'), '1-3-4-1 (test point 2Ch): lỗi RAM trên đường địa chỉ', 'Thử / thay RAM.'],
    ['ph_1343', 'Phoenix · 1-3-4-3', BP('s sss ssss sss'), '1-3-4-3 (test point 2Eh): lỗi RAM trên bit dữ liệu của byte thấp', 'Thử / thay RAM.'],
    ['ph_vid', 'Phoenix · 1 dài 2 ngắn', BP('lss'), '1 dài 2 ngắn: cấu hình video thất bại (không có card hoặc card lỗi) hoặc ROM ngoài sai checksum', 'Kiểm tra / cắm lại card hình.']
  ]);

  /* ----- Dell laptop (Latitude table) ----- */
  const dellL = (a, b, text, tip, id) => ['dell_l_' + id, 'Dell laptop · ' + a + ',' + b, BL([['amber', a, 500, 500], ['white', b, 500, 500]], { gap: 1500, loop: 4500, led: 'Đèn pin / đèn nguồn', timing: 'exact' }), a + ',' + b + ': ' + text, tip];
  sect('dell_lap', [
    dellL(2, 1, 'lỗi CPU', 'Cập nhật BIOS, chạy chẩn đoán ePSA; nếu còn báo, CPU / mainboard cần xử lý.', '21'),
    dellL(2, 2, 'lỗi BIOS / ROM trên mainboard', 'Thử khôi phục BIOS; nếu còn báo, mainboard cần xử lý.', '22'),
    dellL(2, 3, 'không phát hiện RAM', 'Cắm lại RAM, thử RAM khác đã biết tốt.', '23'),
    dellL(2, 4, 'RAM bị lỗi', 'Thử từng thanh, thay RAM lỗi.', '24'),
    dellL(2, 5, 'lắp RAM không hợp lệ', 'Dùng đúng loại RAM mà máy hỗ trợ.', '25'),
    dellL(2, 6, 'lỗi mainboard hoặc chipset', 'Cập nhật BIOS; nếu còn báo, mainboard cần xử lý.', '26'),
    dellL(2, 7, 'lỗi màn hình LCD', 'Kiểm tra cáp màn hình, thử màn hình ngoài.', '27'),
    dellL(3, 1, 'lỗi nguồn RTC (pin CMOS)', 'Thay pin CMOS mới.', '31'),
    dellL(3, 2, 'lỗi PCI / card hoặc chip đồ họa', 'Kiểm tra đồ họa, liên hệ hỗ trợ nếu còn báo.', '32'),
    dellL(3, 3, 'không tìm thấy ảnh khôi phục BIOS', 'Nạp lại BIOS từ USB theo hướng dẫn của Dell.', '33'),
    dellL(3, 4, 'tìm thấy ảnh khôi phục BIOS nhưng ảnh không hợp lệ', 'Chuẩn bị đúng bản BIOS rồi khôi phục lại.', '34'),
    ['dell_l_adapter', 'Dell laptop · hổ phách / trắng xen kẽ', BL([['amber', 1, 500, 0], ['white', 1, 500, 0]], { gap: 0, loop: 0, led: 'Đèn pin' }), 'Hổ phách và trắng nhấp nháy xen kẽ: adapter không được hỗ trợ hoặc không phải của Dell', 'Dùng adapter Dell chính hãng đúng công suất.', 'hổ phách và trắng xen kẽ liên tục'],
    ['dell_l_batfail', 'Dell laptop · hổ phách nháy, trắng sáng đều', SOLID('white', 'Đèn pin'), 'Đèn hổ phách nháy xen kẽ với đèn trắng sáng đều (khi cắm sạc): pin tạm thời hỏng', 'Thử pin khác đã biết tốt; thay pin nếu lặp lại.', 'hổ phách nháy xen kẽ với trắng sáng đều']
  ]);
  sect('dell_beep', [
    ['dell_b_2', 'Dell · 2 bíp', BE('ss'), '2 bíp: không phát hiện RAM', 'Cắm lại RAM, thử từng thanh đã biết tốt.'],
    ['dell_b_3', 'Dell · 3 bíp', BE('sss'), '3 bíp: lỗi chipset / mainboard', 'Cập nhật BIOS; nếu còn báo, mainboard cần xử lý.'],
    ['dell_b_4', 'Dell · 4 bíp', BE('ssss'), '4 bíp: lỗi đọc/ghi RAM', 'Thử RAM khác, cắm lại khe.'],
    ['dell_b_132', 'Dell OptiPlex · 1-3-2', BE('s sss ss'), '1-3-2: lỗi bộ nhớ (đời OptiPlex mới còn mã bíp này)', 'Cắm lại RAM, cập nhật BIOS.']
  ]);
  /* ----- Dell ePSA (last three digits = beep / LED code) ----- */
  const epsa = (code, text, tip) => {
    const d = code.slice(-3).split('').map(Number);
    return ['dell_epsa_' + code, 'Dell ePSA · 2000-' + code, BL(d.map((n) => ['amber', n]), { led: 'Đèn nút nguồn / đèn pin' }), '2000-' + code + ': ' + text, tip, d.join('-') + ' lần hổ phách (mã bíp / đèn ' + d.join('') + ')'];
  };
  sect('dell_epsa', [
    epsa('0121', 'lỗi RAM đã được phát hiện và tự sửa', 'Dell khuyên: cắm lại RAM, cập nhật BIOS, thử từng thanh một.'),
    epsa('0122', 'lỗi RAM quá nhiều', 'Dell khuyên: cắm lại RAM, cập nhật BIOS, thử từng thanh một.'),
    epsa('0141', 'không phát hiện ổ cứng', 'Cắm lại cáp / ổ, thử ổ khác nếu có.'),
    epsa('0142', 'ổ cứng tự kiểm tra (self-test) thất bại', 'Dell khuyên: cập nhật BIOS, cắm lại ổ cứng vào bo, chạy lại chẩn đoán. Sao lưu dữ liệu ngay.'),
    epsa('0131', 'chưa lắp pin', 'Lắp pin vào máy.'),
    epsa('0132', 'pin sắp hết tuổi thọ', 'Cân nhắc thay pin.'),
    epsa('0135', 'không phải pin Dell', 'Dùng pin Dell chính hãng.'),
    epsa('0321', 'không phát hiện được màn hình LCD', 'Cập nhật BIOS, cắm lại cáp màn hình.'),
    epsa('0322', 'không điều chỉnh được độ sáng LCD', 'Cập nhật BIOS, cắm lại cáp màn hình.')
  ]);
  /* ----- Dell OptiPlex (2020-2025) power button ----- */
  const dellO = (a, b, text, tip) => ['dell_o_' + a + b, 'Dell OptiPlex · ' + a + ',' + b, BL([['amber', a], ['amber', b]], { gap: 800, loop: 2600, led: 'Đèn nút nguồn' }), a + ',' + b + ': ' + text, tip, a + ' nháy, nghỉ ngắn, ' + b + ' nháy, nghỉ dài (hổ phách)'];
  sect('dell_opti', [
    dellO(1, 1, 'lỗi tự kiểm tra mainboard: không phát hiện TPM', 'Liên hệ hỗ trợ Dell.'),
    dellO(1, 2, 'lỗi tự kiểm tra mainboard: SPI Flash lỗi không khôi phục được', 'Liên hệ hỗ trợ Dell.'),
    dellO(2, 1, 'lỗi CPU', 'Chạy công cụ chẩn đoán CPU của Intel; còn lỗi thì liên hệ Dell.'),
    dellO(2, 2, 'mainboard, nguồn hoặc cáp nguồn bị lỗi', 'Cập nhật BIOS; còn lỗi thì liên hệ Dell.'),
    dellO(2, 3, 'không phát hiện RAM', 'Cắm lại RAM, thử RAM tốt đã biết.'),
    dellO(2, 4, 'RAM bị lỗi', 'Thử thay bằng thanh DIMM tốt đã biết.'),
    dellO(2, 5, 'RAM không hợp lệ', 'Thử thay bằng thanh DIMM tốt đã biết.'),
    dellO(2, 6, 'lỗi mainboard hoặc chipset', 'Cập nhật BIOS; còn lỗi thì liên hệ Dell.'),
    dellO(3, 1, 'lỗi nguồn RTC: pin CMOS hỏng', 'Thay pin CMOS tốt đã biết.'),
    dellO(3, 2, 'lỗi PCI của card hoặc chip đồ họa', 'Liên hệ hỗ trợ Dell.'),
    dellO(3, 3, 'khôi phục BIOS 1: không tìm thấy ảnh', 'Nạp BIOS mới nhất; còn lỗi thì liên hệ Dell.'),
    dellO(3, 4, 'khôi phục BIOS 2: tìm thấy ảnh nhưng không hợp lệ', 'Nạp BIOS mới nhất; còn lỗi thì liên hệ Dell.'),
    dellO(4, 1, 'lỗi đường nguồn của RAM (DIMM)', 'Liên hệ hỗ trợ Dell.'),
    dellO(4, 2, 'vấn đề kết nối cáp nguồn CPU', 'Chạy PSU BIST; nếu BIST đạt mà vẫn lỗi thì liên hệ Dell.'),
    ['dell_o_state', 'Dell OptiPlex · trạng thái đèn nút nguồn', SOLID('amber', 'Đèn nút nguồn'), 'Nháy hổ phách là trạng thái đầu khi bật; hổ phách sáng đều = tín hiệu POWER_GOOD đã bật, nguồn nhiều khả năng ổn; trắng nháy = máy ở chế độ ngủ S1/S3 (không phải lỗi); trắng sáng đều = đang chạy bình thường (S0)', 'Nếu chỉ thấy hổ phách nháy mà không có đèn debug nào: lỗi xảy ra trước khi POST bắt đầu (vấn đề nguồn).', 'đèn nút nguồn: hổ phách nháy / hổ phách sáng / trắng nháy / trắng sáng']
  ]);
  sect('dell_psu', [
    ['dell_bist', 'Dell PSU BIST', SOLID('white', 'Đèn LED trên nguồn (PSU)'), 'BIST: nhấn nút khi máy đã tắt. LED sáng đều (không nháy) VÀ quạt nguồn quay bình thường = đạt. LED không sáng, hoặc quạt không quay đúng (kể cả khi LED sáng) = không đạt', 'Nếu không đạt: rút/cắm lại dây nguồn rồi thử lại một lần; vẫn không đạt thì thay nguồn / liên hệ Dell. Với PSU không có nút BIST: rút dây nguồn, chờ 15-20 giây, cắm lại: đạt nếu LED sáng khoảng 3 giây rồi tắt.', 'LED sáng đều và quạt quay = đạt']
  ]);

  /* ----- HP desktop ----- */
  const hpD = (a, b, text, tip) => ['hp_d_' + a + b, 'HP máy bàn · ' + a + ' đỏ, ' + b + ' trắng', BL([['red', a, 500, 500], ['white', b, 500, 500]], { gap: 1000, loop: 4000, led: 'Đèn nút nguồn', timing: 'exact', timingNote: 'HP Sure Start: nghỉ 1 s sau nhóm đỏ, 2 s sau nhóm trắng (ms mỗi nháy không công bố)' }), a + ' đỏ + ' + b + ' trắng: ' + text, tip];
  sect('hp_desk', [
    hpD(2, 2, 'vùng BIOS chính (DXE) bị hỏng và không có ảnh khôi phục (có thể gặp khi đang cập nhật BIOS)', 'Khôi phục BIOS theo hướng dẫn của HP.'),
    hpD(2, 3, 'chính sách embedded controller yêu cầu nhập một chuỗi phím', 'Làm theo hướng dẫn của HP (reset embedded controller).'),
    hpD(2, 4, 'embedded controller đang kiểm tra / khôi phục boot block', 'Chờ máy tự kiểm tra / khôi phục boot block; nếu lặp lại, reset embedded controller theo hướng dẫn của HP.'),
    hpD(3, 2, 'có thể lỗi bộ nhớ (RAM)', 'Cắm lại RAM, thử RAM khác đã biết tốt; chạy kiểm tra RAM theo hướng dẫn của HP.'),
    hpD(3, 3, 'có thể lỗi chip đồ họa', 'Kiểm tra / cắm lại đồ họa; còn lỗi thì liên hệ HP.'),
    hpD(3, 4, 'có thể lỗi hệ thống nguồn', 'Giảm về cấu hình tối thiểu (CPU, mainboard, PSU, 1 RAM), thử PSU tốt đã biết.'),
    hpD(3, 5, 'máy không phát hiện CPU', 'Liên hệ HP: lỗi mainboard hoặc CPU.'),
    hpD(3, 7, 'nắp máy (access panel) đã bị mở sau lần khởi động trước, bị tháo khi đang dùng, hoặc chưa lắp khi bật máy', 'Lắp nắp máy đúng cách trước khi bật; đừng tháo nắp khi máy đang chạy.'),
    hpD(4, 3, 'nhiệt độ máy quá cao', 'Kiểm tra các quạt chạy đúng, vệ sinh bụi, đảm bảo thoáng gió.')
  ]);
  /* ----- HP notebook ----- */
  const hpN = (n, text, tip) => ['hp_n_' + n, 'HP laptop · Caps/Num Lock ' + n + ' lần', BL([['white', n]], { gap: 0, loop: 2000, led: 'Đèn Caps Lock / Num Lock' }), 'Caps Lock / Num Lock nháy ' + n + ' lần: ' + text, tip, n + ' lần (lặp lại 3 nhóm, nghỉ 2 giây)'];
  const hpR = (a, b, text, tip) => ['hp_nr_' + a + b, 'HP laptop · ' + a + ' đỏ, ' + b + ' trắng', BL([['red', a, 600, 600], ['white', b, 200, 200]], { gap: 1000, loop: 2000, led: 'Đèn Caps Lock' }), a + ' đỏ + ' + b + ' trắng (đèn Caps Lock): ' + text, tip];
  sect('hp_nb', [
    hpN(1, 'CPU không hoạt động bình thường', 'Liên hệ HP.'),
    hpN(2, 'BIOS bị hỏng', 'Khôi phục BIOS theo hướng dẫn của HP (HP BIOS Recovery).'),
    hpN(3, 'module RAM lỗi, không hoạt động bình thường', 'Cắm lại RAM; không được thì thay module RAM.'),
    hpN(4, 'bộ điều khiển đồ họa không hoạt động bình thường', 'Liên hệ HP.'),
    hpN(5, 'lỗi mainboard chung (thành phần không có mã riêng)', 'Liên hệ HP.'),
    hpN(6, 'lỗi xác thực BIOS', 'Khôi phục BIOS theo hướng dẫn của HP.'),
    hpR(2, 2, 'vùng BIOS chính (DXE) bị hỏng, không có ảnh khôi phục', 'Khôi phục BIOS.'),
    hpR(2, 3, 'chính sách embedded controller yêu cầu một chuỗi phím', 'HP: rút điện AC, giữ nút nguồn hơn 12 giây rồi thả, đợi máy bật bình thường, cắm lại AC.'),
    hpR(2, 4, 'embedded controller đang kiểm tra / khôi phục boot block', 'HP: rút điện AC, giữ nút nguồn hơn 12 giây rồi thả, đợi máy bật bình thường, cắm lại AC.'),
    hpR(3, 2, 'có thể lỗi bộ nhớ', 'Cắm lại module RAM bên trong máy.'),
    hpR(3, 3, 'có thể lỗi chip đồ họa', 'Liên hệ HP sửa chữa đồ họa / video.'),
    hpR(3, 4, 'có thể lỗi hệ thống nguồn', 'Kiểm tra dây nguồn; xác nhận adapter ngoài đủ công suất.'),
    hpR(3, 5, 'máy không phát hiện CPU', 'Liên hệ HP: lỗi mainboard hoặc CPU.'),
    hpR(3, 6, 'CPU không hỗ trợ một tính năng đang bật', 'Xóa CMOS và đừng dùng thiết lập đó; nếu CPU hỗ trợ tính năng mà vẫn lỗi thì thay CPU.'),
    hpR(4, 2, 'CPU có thể đang quá nhiệt', 'Giảm nhiệt trong máy: vệ sinh bụi, kiểm tra quạt.'),
    hpR(4, 3, 'nhiệt độ môi trường có thể quá cao', 'Đưa máy ra nơi mát, thoáng.')
  ]);

  /* ----- Lenovo ThinkPad (SmartBeep melody) + charge LED ----- */
  const MEL = { k: 'beep', notes: [[523, 140], [659, 140], [784, 140], [659, 140], [523, 240]], loop: 2400, tone: 'melody' };
  const tp = (code, text, tip) => ['tp_' + code, 'ThinkPad SmartBeep · ' + code, MEL, code + ': ' + text, tip, 'giai điệu SmartBeep (app giải mã ra mã ' + code + ')', 'Máy phát một chuỗi giai điệu rồi dừng; ứng dụng SmartBeep (nhấn Fn để phát lại) giải mã ra mã ' + code + '.'];
  sect('lenovo_tp', [
    ['tp_led_0001', 'ThinkPad · đèn sạc: 1 hổ phách + 2 trắng', BL([['amber', 1], ['white', 2]], { gap: 1200, loop: 2600, led: 'Đèn sạc / pin' }), '1 hổ phách rồi 2 trắng (ví dụ Lenovo nêu) = mã 0001: lỗi reset (platform reset not de-asserted)', 'Lenovo: rút sạc và pin tháo rời; dùng lỗ reset khẩn cấp bằng kẹp giấy, hoặc giữ nút nguồn khoảng 7 giây nếu máy không có lỗ reset; cắm lại nguồn rồi khởi động. Không được thì thay mainboard (kỹ thuật viên).'],
    tp('0001', 'lỗi reset (platform reset not de-asserted)', 'Lenovo: rút sạc và pin tháo rời; dùng lỗ reset khẩn cấp hoặc giữ nút nguồn khoảng 7 giây; chờ rồi cắm lại nguồn.'),
    tp('0002', 'lỗi bus nội bộ', 'Lenovo: thay mainboard (nhân viên dịch vụ).'),
    tp('0281', 'lỗi embedded controller chung', 'Lenovo: thay mainboard (nhân viên dịch vụ).'),
    tp('0282', 'lỗi module RAM', 'Lenovo: lắp lại hoặc thay module RAM; nếu còn lỗi thì thay mainboard (nhân viên dịch vụ).'),
    tp('0283', 'lỗi tài nguyên PCI', 'Lenovo: tháo các thiết bị PCIe (thẻ M.2, thẻ PCIe...) (nhân viên dịch vụ); nếu còn lỗi thì thay mainboard.'),
    tp('0284', 'lỗi chức năng liên quan TCG (có thể là xác thực mã BIOS thất bại)', 'Lenovo: thay mainboard (nhân viên dịch vụ).'),
    tp('0285', 'lỗi chức năng liên quan TCG (có thể là khởi tạo TPM thất bại)', 'Lenovo: thay mainboard (nhân viên dịch vụ).'),
    tp('0286', 'lỗi đồ họa tích hợp', 'Lenovo: thay mainboard (nhân viên dịch vụ).'),
    tp('0287', 'lỗi đồ họa rời', 'Lenovo: lắp lại hoặc thay card đồ họa rời; nếu còn lỗi thì thay mainboard (nhân viên dịch vụ).'),
    tp('0288', 'lỗi màn hình máy tính', 'Lenovo: cắm lại cáp màn hình ở cả phía mainboard và phía màn hình (nhân viên dịch vụ); nếu còn lỗi thì thay mainboard.')
  ]);
  /* ----- Lenovo ThinkCentre ----- */
  sect('lenovo_tc', [
    ['tc_mem', 'ThinkCentre · 3 ngắn + 1 dài', BP('sssl'), '3 bíp ngắn rồi 1 bíp dài: không phát hiện bộ nhớ', 'Cắm lại RAM chắc chắn, thử từng thanh.'],
    ['tc_vid', 'ThinkCentre · 2 dài + 3 ngắn', BP('llsss'), '2 bíp dài rồi 3 bíp ngắn: không phát hiện card hình hoặc đồ họa onboard', 'Kiểm tra card hình đã cắm đúng; nếu dùng đồ họa onboard (nằm trong CPU) thì phải được bật và hoạt động.'],
    ['tc_8998', 'ThinkCentre · 4 dài + lỗi 8998/8999', BP('llll'), '4 bíp dài kèm lỗi 8998/8999 trên màn hình: không đủ tài nguyên shadow RAM hoặc PCIe/PCI MMIO', 'Lenovo: rút bớt card PCIe để giải phóng tài nguyên, hoặc chuyển BIOS sang chế độ UEFI để hỗ trợ thêm tài nguyên.'],
    ['tc_2s', 'ThinkCentre · 2 bíp ngắn', BP('ss'), '2 bíp ngắn: xem mã lỗi POST trên màn hình và xử lý theo mã đó', 'Tra mã POST hiển thị trên màn hình.']
  ]);

  /* ----- Apple ----- */
  sect('apple', [
    ['mac_1_5s', 'Mac · 1 bíp mỗi 5 giây', BP('l', { loop: 5000, tone: 'mac' }), 'Một tiếng bíp lặp lại mỗi 5 giây: Mac không phát hiện bộ nhớ (RAM)', 'Apple: nếu vừa thêm / đổi RAM, hãy chắc chắn đã lắp đúng.', 'một tiếng, nghỉ 5 giây, lặp lại'],
    ['mac_3', 'Mac · 3 bíp rồi nghỉ 5 giây', BP('sss', { loop: 5000, tone: 'mac', mac: 1 }), 'Ba tiếng bíp, nghỉ 5 giây, lặp lại: RAM không vượt qua kiểm tra toàn vẹn', 'Apple: nếu vừa thêm / đổi RAM, hãy chắc chắn đã lắp đúng. Thử từng thanh, thử RAM tốt đã biết.', '3 tiếng, nghỉ 5 giây, lặp lại'],
    ['mac_fw', 'Mac · 3 dài, 3 ngắn, 3 dài', BP('lllssslll', { loop: 4000, tone: 'mac' }), 'Ba dài, ba ngắn, ba dài: Mac đang khôi phục firmware', 'Apple: có thể thấy thanh tiến trình, sau đó Mac tự khởi động bình thường. Đừng tắt nguồn giữa chừng.', '3 dài, 3 ngắn, 3 dài'],
    ['mac_dfu', 'Mac Apple silicon / T2 · DFU', DARK, 'Màn hình đen, Mac chủ hiện cửa sổ "Mac DFU Mode": máy đang ở chế độ DFU để Revive hoặc Restore firmware', 'Apple: thử Revive trước (nhanh hơn, không xóa dữ liệu); chỉ Restore (xóa sạch về mặc định) khi Revive không được.', 'màn hình đen, Mac chủ thấy cửa sổ DFU', 'Đưa Mac vào DFU: màn hình vẫn đen nhưng trên Mac chủ, Finder hiện cửa sổ "Mac DFU Mode".'],
    ['mac_need_dfu', 'Mac Apple silicon / T2 · khi nào cần Revive', DARK, 'Dấu hiệu cần Revive / Restore firmware: khởi động ra dấu chấm than trong vòng tròn, màn hình trống mà các cách khác không xử lý được, hoặc hiện mẫu đèn trạng thái của chế độ khôi phục firmware', 'Thử Revive trước; chỉ Restore (xóa sạch) khi Revive không được.', 'dấu chấm than trong vòng tròn, hoặc màn hình trống'],
    ['mac_chime', 'Mac · tiếng chuông khởi động bình thường', BP('l', { loop: 0, tone: 'mac', once: 1 }), 'Tiếng chuông / bíp khởi động bình thường khác với các chuỗi bíp báo lỗi', 'Apple lưu ý: các chuỗi bíp báo lỗi xuất hiện đầu quá trình khởi động khi màn hình còn trống.', 'một tiếng chuông khi bật máy']
  ]);

  /* ----- Intel NUC ----- */
  sect('nuc', [
    ['nuc_s0', 'NUC · sáng đều', SOLID('blue', 'Đèn nút nguồn'), 'Sáng đều màu chính: máy đang bật (trạng thái S0)', 'Bình thường.'],
    ['nuc_s3', 'NUC · màu phụ nháy nhanh', BL([['amber', 1, 250, 250]], { gap: 0, loop: 0, led: 'Đèn nút nguồn' }), 'Màu phụ nháy 0,25 giây sáng / 0,25 giây tắt liên tục: máy ở chế độ ngủ S3', 'Bình thường: nhấn nút để đánh thức.', 'màu phụ nháy 0,25 giây sáng / 0,25 giây tắt, liên tục'],
    ['nuc_bios', 'NUC · nháy 0,5 giây', BL([['blue', 1, 500, 500]], { gap: 0, loop: 0, led: 'Đèn nút nguồn' }), 'Nháy 0,5 giây sáng / 0,5 giây tắt cho tới khi xong: đang cập nhật BIOS', 'Không tắt nguồn cho tới khi cập nhật BIOS xong.', 'sáng 0,5 giây, tắt 0,5 giây, cho tới khi cập nhật xong'],
    ['nuc_mem', 'NUC · 3 nháy 1 giây', BL([['blue', 3, 1000, 1000]], { gap: 0, loop: 2500, led: 'Đèn nút nguồn', timing: 'exact', profile: 'nuc' }), '3 lần sáng/tắt (mỗi lần 1 giây) rồi nghỉ 2,5 giây, lặp lại: lỗi bộ nhớ', 'Intel: nguyên nhân hay gặp nhất là RAM sai loại hoặc sai điện áp; đối chiếu yêu cầu bộ nhớ của Intel cho đúng model NUC.', '3 nháy (mỗi nháy 1 giây), nghỉ 2,5 giây, lặp lại'],
    ['nuc_thermal', 'NUC · 16 nháy nhanh rồi tắt', BL([['blue', 16, 250, 250]], { gap: 0, loop: 0, once: 1, led: 'Đèn nút nguồn' }), '16 lần nháy nhanh (0,25 giây) rồi máy tắt: cảnh báo CPU quá nhiệt (thermal trip)', 'Kiểm tra quạt và tản nhiệt, vệ sinh bụi, đảm bảo thoáng gió.', '16 nháy nhanh (0,25 giây), rồi máy tự tắt']
  ]);

  /* ----- ASUS / MSI / Acer laptop (documented behaviour only) ----- */
  sect('asus_nb', [
    ['asus_nb_flash', 'ASUS laptop · đèn sạc nháy, màn hình đen', BL([['white', 1, 500, 500]], { gap: 0, loop: 0, led: 'Đèn sạc / pin' }), 'Đèn nguồn hoặc đèn sạc pin nháy, màn hình đen: mainboard có điện, BIOS ROM đang chuẩn bị khôi phục; chờ khoảng 5-8 phút cho cửa sổ khôi phục xuất hiện', 'ASUS: cắm sạc, chờ khoảng 5-8 phút; sau khi cập nhật BIOS dở, để máy tự khôi phục và không ép tắt nguồn.', 'nháy liên tục, màn hình đen'],
    ['asus_nb_train', 'ASUS laptop · đèn sáng, màn hình trống sau khi đổi RAM', SOLID('white', 'Đèn nguồn'), 'Đèn nguồn sáng nhưng màn hình trống sau khi đổi RAM, thay pin / pin CMOS hoặc reset EC / RTC: máy đang chạy memory training (khoảng vài phút, tới khoảng 10 phút với RAM lớn)', 'ASUS: cắm sạc, đừng ép tắt, kiên nhẫn chờ máy hoàn tất. Nếu chờ rất lâu vẫn không có hình thì mới xử lý tiếp.', 'đèn nguồn sáng đều, màn hình trống']
  ]);
  sect('msi_nb', [
    ['msi_nb_batt', 'MSI laptop · đèn pin nháy liên tục', BL([['amber', 1, 500, 500]], { gap: 0, loop: 0, led: 'Đèn trạng thái pin' }), 'Đèn trạng thái pin nháy liên tục: pin bị lỗi', 'MSI: hiệu chuẩn pin bằng MSI Center, reset EC, cập nhật BIOS; vẫn nháy thì liên hệ trung tâm bảo hành / thay pin.', 'nháy liên tục'],
    ['msi_nb_pwr', 'MSI laptop · đèn nguồn', SOLID('white', 'Đèn nguồn'), 'Đèn nguồn: trắng khi máy bật ở chế độ đồ họa tích hợp; hổ phách / trắng ở chế độ đồ họa rời; tắt khi ngủ hoặc khi tắt máy', 'Chỉ là đèn trạng thái, không phải mã lỗi.'],
    ['msi_nb_ec', 'MSI laptop · reset pin / EC', SOLID('white', 'Đèn nguồn'), 'Reset pin theo MSI: rút AC, giữ nút nguồn 20 giây cho tới khi đèn nháy, giữ thêm 5 giây cho tới khi đèn tắt, rồi cắm lại AC', 'Làm đúng thứ tự theo sách hướng dẫn của model.']
  ]);
  sect('acer', [
    ['acer_noimg', 'Acer · bật máy không có hình', DARK, 'Quy trình Acer: Fn+F5 chuyển màn hình trong / ngoài; rút điện, giữ nút nguồn 10 giây để xả điện; thử màn hình ngoài', 'Nếu hình chỉ lên ở màn hình ngoài thì kiểm tra màn hình / cáp laptop và cập nhật BIOS.'],
    ['acer_crisis', 'Acer · Crisis Recovery BIOS', DARK, 'Khôi phục BIOS: USB định dạng FAT32 chứa đúng file BIOS (.ROM) của model, pin đủ (khoảng 20-25% trở lên) và cắm sạc, tắt máy, giữ Fn+Esc rồi bấm nguồn; máy tự tắt khi xong (khoảng 3 phút)', 'Làm đúng quy trình của Acer cho đúng model (tên file .ROM phải khớp).']
  ]);

  R.CODES = CODES;
  R.CODE_ORDER = ORDER;
  R.CODE_SECT = SECT;
  R.CODE_GRP = GRP;

  /* ================= new tests, fixes, family ================= */
  const addTest = (id, name, g, t, m, c, flags, ok) => { R.TESTS[id] = { id, name, g, t, m, c, i: flags.indexOf('i') >= 0, p: flags.indexOf('p') >= 0, s: flags.indexOf('s') >= 0, ok }; };
  addTest('read_ind', 'Đọc tín hiệu báo lỗi của máy: đèn LED / tiếng bíp / mã POST (tra Sổ tay kỹ thuật)', 'ask', 1, 2, 0, '', 'Không thấy đèn báo lỗi, không nghe tiếng bíp bất thường, không có mã lỗi trên đèn debug.');
  addTest('psu_bist', 'Nhấn nút tự kiểm tra (BIST) của nguồn, xem LED và quạt PSU', 'ext', 1, 2, 0, '', 'BIST: LED sáng đều (không nhấp nháy) và quạt nguồn quay bình thường: nguồn đạt.');
  addTest('qvl', 'Đối chiếu RAM với danh sách tương thích (QVL) / yêu cầu bộ nhớ của hãng', 'sw', 2, 4, 0, '', 'RAM nằm trong danh sách tương thích của hãng, đúng loại và điện áp.');
  addTest('rtc_bat', 'Đo pin CMOS (RTC) bằng đồng hồ vạn năng', 'hw', 3, 4, 0, 'i', 'Pin CMOS CR2032 đo 3,0V: còn tốt.');
  addTest('wait_rec', 'Cắm sạc và chờ vài phút, không bấm nguồn, không ép tắt máy', 'ext', 1, 10, 0, '', 'Chờ 10 phút: không có thay đổi nào so với lúc đầu.');

  [
    ['reseat_cpu', 'Tháo CPU, vệ sinh chân tiếp xúc, lắp lại đúng chiều và khóa socket', 'svc'],
    ['reseat_m2', 'Cắm lại SSD M.2, vặn chặt ốc, lau chân tiếp xúc', 'svc'],
    ['add_gpu', 'Lắp card đồ họa rời (hoặc đổi CPU có iGPU), cắm màn hình vào đúng cổng', 'part', 600000],
    ['use_other_slot', 'Chuyển card sang khe PCIe x16 khác, hẹn thay mainboard nếu cần', 'svc'],
    ['remove_bad_drive', 'Rút ổ lỗi ra, đưa đi kiểm tra riêng; máy dùng bình thường', 'svc'],
    ['remove_extra_ram', 'Chỉ dùng kit RAM cùng loại, cùng tốc độ; bỏ thanh không tương thích', 'svc'],
    ['swap_compatible_ram', 'Thay bằng RAM đúng chuẩn / đúng điện áp theo danh sách của hãng', 'part', 250000],
    ['close_panel', 'Lắp nắp thùng máy (access panel) đúng cách, cài chốt', 'svc'],
    ['replace_cmos_battery', 'Thay pin CMOS (CR2032) mới, vào BIOS đặt lại ngày giờ', 'part', 30000],
    ['remove_pcie_dev', 'Tháo hoặc đổi thiết bị PCIe / SSD M.2 gây lỗi tài nguyên', 'svc'],
    ['bios_uefi', 'Bớt card PCIe không cần thiết hoặc chuyển BIOS sang UEFI', 'svc'],
    ['dfu_revive', 'Đưa Mac vào DFU, dùng Revive Mac (không xóa dữ liệu); Restore chỉ khi Revive thất bại', 'svc'],
    ['recover_bios', 'Khôi phục BIOS (USB khôi phục / khôi phục tự động của hãng)', 'svc'],
    ['wait_it_out', 'Giữ nguồn điện, chờ máy tự hoàn tất (khôi phục firmware / BIOS / memory training), không ép tắt', 'svc']
  ].forEach((a) => { R.FIXES[a[0]] = { id: a[0], name: a[1], kind: a[2], waste: a[3] || 0, theme: null, backup: false }; });

  R.FAMILIES.signal = { name: 'Đèn / tiếng bíp / mã POST báo lỗi', pool: ['ask', 'inspect', 'esd', 'read_ind', 'mon_cable', 'outlet', 'psu_bist', 'psu_tester', 'seat', 'ram_swap', 'qvl', 'gpu_swap', 'igpu', 'cmos', 'socket', 'bios_ver', 'drive_seat', 'drive_noise', 'bios_drive', 'smart', 'backup', 'boot_order', 'temps', 'dust', 'charger_try', 'drain', 'ext_mon', 'rtc_bat', 'bat_report', 'wait_rec'] };

  /* ================= cases ================= */
  const NEW = [
    /* ---------- mainboard LEDs ---------- */
    {
      id: 'sig_asus_dram', fam: 'signal', dev: 'pc', ind: 'asus_q_dram', name: 'Mainboard ASUS: đèn Q-LED "DRAM" sáng, không lên hình', tag: 'Đèn báo lỗi', price: 250000, diff: 0.8,
      say: ['Mình lau bụi xong bật máy không lên hình, có cái đèn nhỏ trên main sáng mãi!', 'Máy quạt quay mà không hình, trên bo có đèn chữ DRAM sáng...'],
      find: {
        ask: '!Khách kể: mới tháo RAM ra thổi bụi và lắp lại; từ đó máy không lên hình. Trên mainboard ASUS, đèn Q-LED ghi "DRAM" sáng liên tục.',
        mon_cable: 'Cáp HDMI cắm chắc, màn hình đúng input; đổi cáp vẫn không có hình.',
        ram_swap: '!Một thanh RAM chưa bấm hết khóa khe và chân vàng có bụi. Lau chân bằng cồn isopropyl, cắm chặt: đèn DRAM tắt, máy lên hình.'
      },
      key: ['ask', 'mon_cable', 'read_ind', 'esd', 'ram_swap'],
      cause: 'RAM lắp chưa hết khe, chân RAM bẩn (đèn DRAM sáng)', fix: 'reseat_ram', alt: ['replace_ram', 'clear_cmos'],
      why: 'Q-LED của ASUS kiểm tra lần lượt CPU, RAM, card đồ họa và thiết bị khởi động; nếu gặp lỗi thì đèn tương ứng sáng cho tới khi sự cố được xử lý. Đèn DRAM sáng chỉ thẳng vào bộ nhớ. Theo hướng dẫn của ASUS: cắm lại RAM chắc chắn, vệ sinh chân tiếp xúc, thử từng thanh một và ưu tiên RAM trong danh sách QVL. Ở đây chỉ cần lau chân và cắm lại, không cần thay RAM.'
    },
    {
      id: 'sig_asus_buzzer_gpu', fam: 'signal', dev: 'pc', ind: 'asus_b_gpu', name: 'Mainboard ASUS kêu 1 dài 3 ngắn sau khi lắp card đồ họa mới', tag: 'Tiếng bíp lạ', price: 400000, diff: 1.1,
      say: ['Mới lắp card đồ họa mới, bật máy kêu bíp một dài ba ngắn rồi không hình!', 'Nâng cấp card xong máy kêu bíp bíp bíp, màn hình đen thui...'],
      find: {
        ask: '!Khách kể: nâng cấp card đồ họa đời mới, nguồn cũ 450W trong khi nhà sản xuất card khuyến nghị 650W. Bo ASUS có gắn loa buzzer ở header SPEAKER; bật máy kêu 1 dài 3 ngắn rồi không hình.',
        gpu_swap: 'Cắm lại card và nối đủ 2 cáp PCIe 8-pin: vẫn kêu 1 dài 3 ngắn.',
        igpu: 'Rút card, cắm màn hình vào cổng của mainboard: lên hình bình thường, máy tốt khi không có card mới.',
        psu_tester: '!PSU tester: +12V sụt xuống 11,3V khi tải nặng; nhãn nguồn 450W thấp hơn nhiều so với khuyến nghị của card.'
      },
      key: ['ask', 'read_ind', 'esd', 'gpu_swap', 'psu_tester'],
      cause: 'Nguồn (PSU) không đủ công suất cho card đồ họa mới', fix: 'replace_psu', alt: ['replace_gpu', 'reseat_gpu'],
      why: 'ASUS ghi 1 dài 3 ngắn là bất thường ở card đồ họa, và nhắc nếu card cần nguồn phụ thì phải chắc nguồn đủ công suất. Máy lên hình bình thường khi rút card (iGPU) và cắm lại card không đổi kết quả: lỗi không nằm ở cáp lỏng mà ở khả năng cấp điện. Công suất nguồn thấp hơn khuyến nghị và +12V sụt áp khi tải nặng cho thấy phải đổi nguồn đủ công suất, không thay card.'
    },
    {
      id: 'sig_msi_dram_mix', fam: 'signal', dev: 'pc', ind: 'msi_ez_dram', name: 'Mainboard MSI: đèn EZ Debug "DRAM" sáng sau khi cắm thêm RAM', tag: 'Đèn báo lỗi', price: 280000, diff: 0.9,
      say: ['Mình mua thêm 2 thanh RAM cắm vào, giờ máy không lên hình!', 'Thêm RAM xong có đèn DRAM sáng cạnh dây 24-pin, màn hình không có tín hiệu...'],
      find: {
        ask: '!Khách kể: mua thêm 2 thanh RAM khác hãng, khác tốc độ rồi cắm chung với 2 thanh cũ; bật máy không hình, đèn EZ Debug "DRAM" sáng cạnh đầu 24-pin.',
        ram_swap: '!Chỉ cắm 2 thanh cũ: lên hình bình thường. Cắm chung với 2 thanh mới (khác kit, khác tốc độ / điện áp): đèn DRAM sáng.',
        cmos: 'Xóa CMOS (JBAT1): đèn DRAM vẫn sáng khi cắm đủ 4 thanh.'
      },
      key: ['ask', 'read_ind', 'esd', 'ram_swap'],
      cause: 'Trộn RAM khác kit / khác tốc độ, không tương thích với nhau', fix: 'remove_extra_ram', alt: ['clear_cmos', 'replace_board'],
      why: 'MSI EZ Debug LED báo DRAM khi RAM không được nhận, bị lỗi hoặc không tương thích với bo. MSI hướng dẫn: thử từng thanh một, xóa CMOS (JBAT1), kiểm tra chân CPU, cập nhật BIOS. Thử từng thanh cho thấy RAM cũ ổn; chỉ khi trộn với kit mới thì lỗi. Giải pháp: dùng cùng một kit cùng loại, bỏ thanh không tương thích; thay bo hay xóa CMOS không giúp gì.'
    },
    {
      id: 'sig_asus_core_igpu', fam: 'signal', dev: 'pc', ind: 'asus_c_slow', name: 'Mainboard ASUS: đèn nguồn nháy chậm, máy mới ráp không hình', tag: 'Đèn báo lỗi', price: 300000, diff: 0.9,
      say: ['Mình mới ráp máy mà không có hình, đèn nguồn trên main nháy chậm chậm!', 'Ráp xong bật lên màn hình đen, đèn nháy chậm hai giây một lần...'],
      find: {
        ask: '!Khách kể: mới ráp máy với CPU Intel đuôi F (không có đồ họa tích hợp), chưa mua card rời; cắm màn hình vào cổng HDMI của mainboard. Đèn nguồn trên main nháy chậm.',
        mon_cable: 'Cáp tốt, màn hình đúng input; thử màn hình khác cho kết quả y hệt.',
        igpu: '!Chưa có card rời để rút. Tra thông số CPU (tên có đuôi F): không có đồ họa tích hợp, nên cổng hình trên mainboard không xuất hình.',
        bios_ver: 'BIOS đủ mới, hỗ trợ CPU này.'
      },
      key: ['ask', 'mon_cable', 'read_ind', 'esd', 'igpu'],
      cause: 'CPU không có đồ họa tích hợp, màn hình cắm vào cổng của mainboard', fix: 'add_gpu', alt: ['replace_cpu', 'reseat_gpu'],
      why: 'ASUS Q-LED Core: đèn nguồn nháy chậm (chu kỳ 2 giây) nghĩa là không nhận VGA. ASUS nêu các nguyên nhân: card rời lắp chưa đúng, CPU không có đồ họa tích hợp khi dùng cổng hình của main, hoặc màn hình lỗi. CPU hậu tố F không có iGPU, nên cổng trên main không có tín hiệu; phải lắp card đồ họa rời (hoặc đổi sang CPU có iGPU) và cắm màn hình vào card.'
    },
    {
      id: 'sig_asus_core_m2', fam: 'signal', dev: 'pc', ind: 'asus_c_vslow', name: 'Mainboard ASUS: đèn nguồn nháy rất chậm sau khi gắn thêm SSD M.2', tag: 'Đèn báo lỗi', price: 220000, diff: 0.8,
      say: ['Gắn thêm SSD M.2 xong, đèn nguồn nháy rất chậm và máy không vào Windows!', 'Máy đen màn hình, đèn nguồn sáng 4 giây rồi tắt 4 giây...'],
      find: {
        ask: '!Khách kể: vừa gắn thêm SSD M.2 NVMe; từ đó đèn nguồn trên main nháy rất chậm (sáng 4 giây, tắt 4 giây), máy dừng ở màn hình đen.',
        drive_seat: '!SSD M.2 chưa được vặn ốc, đầu kia nhấc lên; chân vàng có bụi. Lau chân, cắm chặt, vặn ốc: máy nhận ổ.',
        bios_drive: '!Vào BIOS: không thấy SSD M.2 mới (ổ cũ vẫn nhận).'
      },
      key: ['ask', 'read_ind', 'esd', 'drive_seat'],
      cause: 'SSD M.2 lắp chưa chặt, chưa vặn ốc, không được nhận', fix: 'reseat_m2', alt: ['replace_sata', 'clear_cmos'],
      why: 'ASUS Q-LED Core: nháy rất chậm (chu kỳ 8 giây, sáng 4 giây tắt 4 giây) nghĩa là không nhận thiết bị khởi động. Theo hướng dẫn: kết nối lại cáp SATA, cắm lại SSD M.2 và xác nhận ốc M.2 đã vặn chặt, vệ sinh chân vàng, rồi thử cáp / cổng / ổ khác nếu cần. Ở đây chỉ cần cắm chặt SSD và vặn ốc.'
    },
    {
      id: 'sig_asus_core_amd', fam: 'signal', dev: 'pc', ind: 'asus_c_fast_amd', name: 'Mainboard ASUS (AMD): đèn nguồn nháy rất nhanh sau khi thay keo tản nhiệt', tag: 'Đèn báo lỗi', price: 350000, diff: 1.1,
      say: ['Mình thay keo tản nhiệt xong, đèn nguồn nháy rất nhanh và máy không lên!', 'Tháo tản ra lau keo, lắp lại thì đèn nháy liên tục, không hình...'],
      find: {
        ask: '!Khách kể: bo AM4, CPU Ryzen. Lúc nhấc tản nhiệt, CPU dính keo bị kéo ra khỏi socket; khách ấn lại vội. Từ đó đèn nguồn trên main nháy rất nhanh (khoảng 4 lần mỗi giây).',
        socket: '!CPU nằm lệch một góc, chưa vào hết socket; chân CPU dính một ít keo tản nhiệt. Nhấc ra, lau sạch, đặt lại đúng dấu tam giác và khóa: máy nhận CPU.',
        bios_ver: 'BIOS hỗ trợ CPU này.'
      },
      key: ['ask', 'read_ind', 'esd', 'socket'],
      cause: 'CPU AMD lắp lệch socket, chân CPU bẩn (không nhận CPU)', fix: 'reseat_cpu', alt: ['replace_cpu', 'flash_bios'],
      why: 'ASUS Q-LED Core: nháy rất nhanh (chu kỳ 0,25 giây) nghĩa là không nhận DRAM trên bo Intel, nhưng trên bo AMD thì nghĩa là không nhận CPU. Hướng dẫn: lắp lại CPU, kiểm tra bụi bẩn ở chân socket / chân CPU và chân gãy; chỉ khi chân gãy hoặc CPU hỏng mới thử CPU khác. Cần nhớ phân biệt bo Intel và AMD khi đọc nhịp này.'
    },
    {
      id: 'sig_asrock_d6_slot', fam: 'signal', dev: 'pc', ind: 'post_D6', name: 'Mainboard ASRock: màn hình LED hiện mã "d6", không có hình', tag: 'Mã POST', price: 380000, diff: 1.1,
      say: ['Máy không lên hình, trên main hiện chữ d6!', 'Bật máy quạt quay mà không hình, bo có hai ký tự d6 đứng im...'],
      find: {
        ask: '!Khách kể: máy dùng card rời nhiều năm bình thường; hôm nay không lên hình, màn hình LED Dr. Debug trên bo đứng im ở "d6".',
        igpu: 'Rút card, cắm màn hình vào cổng mainboard (CPU có đồ họa tích hợp): lên hình, vào BIOS bình thường. Vậy main và CPU tốt.',
        gpu_swap: '!Cắm lại card ở khe PCIe x16 chính: vẫn d6. Chuyển card sang khe PCIe x16 thứ hai: lên hình bình thường (khe chính bị bẩn / tiếp xúc kém).'
      },
      key: ['ask', 'read_ind', 'esd', 'igpu', 'gpu_swap'],
      cause: 'Khe PCIe x16 chính trên mainboard bị lỗi hoặc bẩn nặng', fix: 'use_other_slot', alt: ['replace_gpu', 'replace_board'],
      why: 'Mã D6 (No Console Output Devices) nghĩa là không tìm thấy thiết bị xuất hình. ASRock hướng dẫn: xóa CMOS, cắm lại card, thử khe PCIe khác hoặc card khác. Lên hình bằng iGPU chứng tỏ CPU / main ổn, đổi sang khe thứ hai lên hình chứng tỏ card tốt và khe chính có vấn đề. Dùng khe thứ hai trước, chưa cần thay card hay thay main.'
    },
    {
      id: 'sig_asrock_a2_hdd', fam: 'signal', dev: 'pc', ind: 'post_A2', name: 'Mainboard ASRock: máy đứng ở mã "A2" sau khi gắn thêm ổ HDD cũ', tag: 'Mã POST', price: 250000, diff: 1.0,
      say: ['Mình gắn thêm ổ cứng cũ vào để copy dữ liệu, giờ máy đứng im không lên!', 'Bật máy màn hình đen, trên main hiện chữ A2 mãi không đổi...'],
      find: {
        ask: '!Khách kể: gắn thêm ổ HDD cũ lấy từ máy khác để copy dữ liệu; máy bật lên nhưng đứng ở màn hình đen, LED Dr. Debug dừng ở "A2".',
        drive_seat: '!Rút lần lượt từng ổ: khi rút ổ HDD cũ, máy đi qua mã A2 và vào Windows bình thường; gắn lại ổ đó thì treo ở A2.',
        drive_noise: 'Ổ HDD cũ quay chậm, có tiếng cạch nhẹ; ổ chính SSD hoạt động bình thường.'
      },
      key: ['ask', 'read_ind', 'esd', 'drive_seat'],
      cause: 'Ổ HDD cũ gắn thêm bị lỗi, làm treo bước dò thiết bị lưu trữ', fix: 'remove_bad_drive', alt: ['clear_cmos', 'replace_board'],
      why: 'A2 là mã tiến trình (dò và cài đặt thiết bị lưu trữ) chứ không phải lỗi; nhưng nếu máy đứng im ở đó, nghi ngờ ổ đang dò. Cách làm của thợ: rút lần lượt từng ổ để cô lập ổ gây treo. Ổ HDD cũ kêu lạ là thủ phạm: rút ra, máy dùng bình thường; ổ cũ gửi kiểm tra riêng nếu khách cần lấy dữ liệu.'
    },
    {
      id: 'sig_asrock_00_oc', fam: 'signal', dev: 'pc', ind: 'post_00', name: 'Mainboard ASRock: màn hình LED hiện mã "00" sau khi chỉnh BIOS', tag: 'Mã POST', price: 220000, diff: 0.9,
      say: ['Mình vừa chỉnh ép xung trong BIOS rồi máy không lên hình nữa!', 'Lưu BIOS xong khởi động lại là máy đen màn hình, trên bo hiện 00...'],
      find: {
        ask: '!Khách kể: vừa tăng xung CPU và điện áp trong BIOS rồi lưu; khởi động lại thì máy không hình, LED Dr. Debug hiện "00".',
        cmos: '!Tháo pin CR2032 30 giây (xóa CMOS): máy lên lại, BIOS về mặc định.',
        socket: 'Chân socket thẳng hàng, không cong, không bẩn.'
      },
      key: ['ask', 'read_ind', 'esd', 'cmos'],
      cause: 'Thiết lập ép xung sai trong BIOS làm CPU không khởi tạo được', fix: 'clear_cmos', alt: ['replace_cpu', 'replace_board'],
      why: 'ASRock xếp nhóm mã 00-19 (cùng FF, D0-D3) vào khởi tạo CPU và hướng dẫn kiểm tra CPU đã lắp đúng, xóa CMOS. (Lưu ý ASUS ghi mã 00 là "không dùng": ý nghĩa mã phụ thuộc hãng.) Vì vừa chỉnh ép xung rồi mới lỗi, ưu tiên xóa CMOS đưa BIOS về mặc định, không cần thay CPU hay main.'
    },
    {
      id: 'sig_asus_q55_qvl', fam: 'signal', dev: 'pc', ind: 'post_55', name: 'Mainboard ASUS: mã Q-Code "55", không nhận RAM mới mua', tag: 'Mã POST', price: 320000, diff: 1.0,
      say: ['Mình mua RAM mới tốc độ cao mà máy không lên, trên main hiện số 55!', 'Thay RAM mới xong máy không hình, hai ký tự trên bo đứng ở 55...'],
      find: {
        ask: '!Khách kể: mua kit RAM DDR5 tốc độ cao từ nơi khác; bật máy quạt quay, không hình; Q-Code hiện "55".',
        qvl: '!Đối chiếu danh sách QVL của hãng: kit RAM này không có trong QVL của mainboard.',
        ram_swap: '!Thử từng thanh, từng khe: vẫn 55; cùng kit chạy tốt trên máy khác (kit tốt nhưng không tương thích với bo này).'
      },
      key: ['ask', 'read_ind', 'qvl', 'esd', 'ram_swap'],
      cause: 'Kit RAM không nằm trong danh sách QVL, không tương thích với bo', fix: 'swap_compatible_ram', alt: ['reseat_ram', 'clear_cmos'],
      why: 'Mã 55 trong bảng Q-Code của ASUS là "Memory not installed" (chưa nhận RAM). ASUS hướng dẫn cắm lại RAM, thử từng thanh, và dùng RAM trong danh sách QVL. Khi đã thử từng thanh / từng khe mà RAM chạy tốt ở máy khác, nguyên nhân là tương thích: chọn kit RAM nằm trong QVL của bo.'
    },
    {
      id: 'sig_award_power', fam: 'signal', dev: 'pc', ind: 'award_pwr', name: 'Máy đời cũ (BIOS Award) kêu bíp ngắn liên tục, không lên hình', tag: 'Tiếng bíp lạ', price: 300000, diff: 0.9,
      say: ['Máy cũ nhà mình bật lên kêu bíp bíp bíp liên tục, không hình!', 'Máy 12 năm tuổi, bật máy kêu bíp ngắn mãi không dừng...'],
      find: {
        ask: '!Khách kể: máy bàn đời cũ dùng BIOS Award (bo Gigabyte); bật lên kêu bíp ngắn liên tục, không lên hình; nguồn đã dùng 12 năm, vài tuần nay hay tự khởi động lại.',
        outlet: 'Ổ cắm có điện, thiết bị khác chạy bình thường.',
        psu_tester: '!PSU tester: +12V = 10,9V, +5V = 4,6V (thấp hơn dung sai), đèn PG nhấp nháy: nguồn cấp điện yếu và không ổn định.'
      },
      key: ['ask', 'outlet', 'read_ind', 'esd', 'psu_tester'],
      cause: 'Nguồn (PSU) cũ cấp điện yếu, không ổn định', fix: 'replace_psu', alt: ['reseat_cables', 'replace_board'],
      why: 'Trong sách hướng dẫn bo Gigabyte (BIOS Award), bíp ngắn liên tục nghĩa là lỗi nguồn điện (còn bíp dài liên tục là lỗi RAM). Đây chỉ là bảng tham khảo, nên cần đo thật: PSU tester cho thấy điện áp tụt dưới dung sai và PG chập chờn. Nguồn 12 năm tuổi nên thay mới, không đổi main hay dây.'
    },
    {
      id: 'sig_ami8_gpu', fam: 'signal', dev: 'pc', ind: 'ami8_8', name: 'Máy đời cũ (BIOS AMI) kêu 8 tiếng bíp ngắn, không có hình', tag: 'Tiếng bíp lạ', price: 450000, diff: 1.0,
      say: ['Máy cũ bật lên kêu tám tiếng bíp rồi không có hình!', 'Mở máy lên là bíp bíp bíp nhiều lần, màn hình đen...'],
      find: {
        ask: '!Khách kể: máy cũ BIOS AMI, dùng card đồ họa rời; sau một lần mất điện đột ngột thì bật lên kêu 8 tiếng bíp ngắn, không hình.',
        mon_cable: 'Cáp và màn hình tốt, thử màn hình khác vẫn không có tín hiệu.',
        gpu_swap: '!Cắm lại card, lau chân: vẫn 8 bíp. Thử card khác đã biết tốt: lên hình bình thường.'
      },
      key: ['ask', 'mon_cable', 'read_ind', 'esd', 'gpu_swap'],
      cause: 'Card đồ họa rời bị hỏng (lỗi bộ nhớ hiển thị)', fix: 'replace_gpu', alt: ['reseat_gpu', 'replace_ram'],
      why: 'AMI ghi 8 bíp là lỗi bộ nhớ hiển thị (card đồ họa hệ thống) và khuyên nếu là card rời thì cắm lại hoặc thay card. Cắm lại không đổi kết quả, card khác lên hình bình thường: card cũ đã hỏng, cần thay card.'
    },
    /* ---------- Dell / HP / Intel / Lenovo / Apple desktops ---------- */
    {
      id: 'sig_dell_opti_42', fam: 'signal', dev: 'pc', ind: 'dell_o_42', name: 'Dell OptiPlex: đèn nút nguồn nháy hổ phách 4 rồi 2 lần', tag: 'Đèn báo lỗi', price: 300000, diff: 1.0,
      say: ['Máy Dell không lên, đèn nút nguồn nháy vàng vàng vàng vàng, nghỉ, rồi nháy hai lần!', 'Mình mở máy lắp thêm ổ SSD xong bấm nguồn là đèn nháy vàng, không lên...'],
      find: {
        ask: '!Khách kể: mở thùng máy lắp thêm ổ SSD rồi bấm nguồn; đèn nút nguồn nháy hổ phách 4 lần, nghỉ ngắn, nháy 2 lần, nghỉ dài rồi lặp lại.',
        psu_bist: '!Nhấn nút BIST: LED sáng đều (không nháy), quạt nguồn quay bình thường: nguồn đạt, PSU đang ổn.',
        seat: '!Cáp nguồn CPU 8-pin (EPS) bị rút ra khỏi mainboard khi khách thao tác trong thùng máy. Cắm lại chặt: đèn chuyển sang trắng, máy khởi động.'
      },
      key: ['ask', 'read_ind', 'psu_bist', 'esd', 'seat'],
      cause: 'Cáp nguồn CPU (8-pin) chưa được cắm vào mainboard', fix: 'reseat_cables', alt: ['replace_psu', 'replace_board'],
      why: 'Với OptiPlex 2020-2025, đèn nút nguồn nháy hổ phách theo cặp số: 4,2 là "vấn đề kết nối cáp nguồn CPU", và Dell hướng dẫn chạy PSU BIST trước. BIST đạt (LED sáng đều, quạt quay) cho biết nguồn tốt, nên lỗi nằm ở cáp: kiểm tra và cắm lại cáp 8-pin CPU. Thay nguồn hay main là việc thừa.'
    },
    {
      id: 'sig_hp_desk_37', fam: 'signal', dev: 'pc', ind: 'hp_d_37', name: 'HP máy bàn: đèn nút nguồn nháy đỏ 3 lần, trắng 7 lần', tag: 'Đèn báo lỗi', price: 120000, diff: 0.6,
      say: ['Máy HP của mình bật lên không khởi động, đèn nút nguồn cứ nháy đỏ rồi trắng!', 'Vừa vệ sinh bụi xong là máy không chịu chạy, đèn nháy đỏ trắng...'],
      find: {
        ask: '!Khách kể: vừa mở nắp thùng máy HP để thổi bụi, đóng nắp lại nhưng chưa lắp khít; bật máy không khởi động, đèn nút nguồn nháy đỏ 3 lần, trắng 7 lần.',
        inspect: '!Nắp thùng máy (access panel) kênh lên ở một góc, chưa cài chốt.',
        seat: 'Cáp 24-pin, 8-pin CPU cắm chắc.'
      },
      key: ['ask', 'inspect', 'read_ind'],
      cause: 'Nắp thùng máy (access panel) chưa được lắp khít', fix: 'close_panel', alt: ['reseat_cables', 'replace_power_btn'],
      why: 'HP ghi 3 đỏ + 7 trắng nghĩa là nắp máy (access panel) đã bị mở sau lần khởi động trước, bị tháo khi đang dùng, hoặc chưa lắp khi bật máy. Việc cần làm chỉ là lắp nắp đúng cách rồi bật lại. Đây là ví dụ lỗi rẻ nhất cần kiểm tra đầu tiên: đọc mã trước khi mở máy làm gì thêm.'
    },
    {
      id: 'sig_nuc_mem', fam: 'signal', dev: 'pc', ind: 'nuc_mem', name: 'Intel NUC: đèn nút nguồn nháy 3 lần rồi nghỉ', tag: 'Đèn báo lỗi', price: 300000, diff: 0.9,
      say: ['Mình nâng RAM cho NUC xong, đèn nút nguồn nháy ba cái rồi nghỉ, không lên hình!', 'Máy mini NUC không khởi động, đèn nháy ba lần rồi lặp lại...'],
      find: {
        ask: '!Khách kể: nâng RAM cho NUC bằng thanh SODIMM lấy từ laptop cũ; bật lên đèn nút nguồn nháy 3 lần (mỗi lần 1 giây), nghỉ khoảng 2,5 giây, lặp lại.',
        qvl: '!Đối chiếu yêu cầu bộ nhớ của Intel cho đúng model NUC: thanh RAM này sai loại và sai điện áp.',
        ram_swap: '!Lắp lại thanh RAM cũ của NUC: máy khởi động. Thanh RAM lấy từ laptop cũ: lỗi nháy 3 lần ở mọi khe.'
      },
      key: ['ask', 'read_ind', 'qvl', 'esd', 'ram_swap'],
      cause: 'RAM sai loại hoặc sai điện áp so với yêu cầu của NUC', fix: 'swap_compatible_ram', alt: ['reseat_ram', 'clear_cmos'],
      why: 'Tài liệu Intel NUC: 3 lần sáng/tắt (mỗi lần 1 giây) rồi nghỉ 2,5 giây là lỗi bộ nhớ, và nguyên nhân hay gặp nhất là RAM sai loại hoặc sai điện áp. Cần đối chiếu danh sách yêu cầu bộ nhớ của Intel cho đúng model và dùng RAM đúng chuẩn.'
    },
    {
      id: 'sig_nuc_thermal', fam: 'signal', dev: 'pc', ind: 'nuc_thermal', name: 'Intel NUC: đèn nháy nhanh 16 lần rồi máy tự tắt', tag: 'Đèn báo lỗi', price: 280000, diff: 0.9,
      say: ['Máy mini của mình chạy một lúc đèn nháy nhanh rồi tự tắt!', 'NUC để trong tủ ba năm, giờ bật lên một lúc là nháy đèn nhanh và tắt phụt...'],
      find: {
        ask: '!Khách kể: NUC để trong ngăn tủ kín 3 năm chưa vệ sinh; chạy một lúc đèn nút nguồn nháy nhanh khoảng 8 giây (16 lần) rồi máy tự tắt.',
        temps: '!HWiNFO trước khi tắt: CPU lên 99°C, quạt 4800 RPM nhưng nhiệt vẫn tăng.',
        dust: '!Lá tản nhiệt và cửa gió bít đầy bụi, ít gió đi qua.'
      },
      key: ['ask', 'read_ind', 'temps', 'esd', 'dust'],
      cause: 'NUC quá nhiệt (thermal trip) do bụi bít tản nhiệt', fix: 'clean_fan', alt: ['replace_fan', 'repaste'],
      why: 'Tài liệu Intel NUC: 16 lần nháy nhanh (0,25 giây) rồi tắt là cảnh báo CPU quá nhiệt (thermal trip). Đọc thêm nhiệt độ và quạt: nhiệt độ lên rất cao dù quạt quay hết tốc độ, và tản nhiệt bít bụi. Vệ sinh bụi và tra dầu quạt trước, chưa cần thay quạt hay thay keo.'
    },
    {
      id: 'sig_thinkcentre_8998', fam: 'signal', dev: 'pc', ind: 'tc_8998', name: 'Lenovo ThinkCentre: 4 tiếng bíp dài, màn hình báo lỗi 8998', tag: 'Tiếng bíp lạ', price: 350000, diff: 1.1,
      say: ['Máy ThinkCentre kêu bíp dài bốn lần rồi báo lỗi trên màn hình!', 'Mình lắp thêm mấy cái card vào máy, giờ bật lên bíp bíp dài và báo lỗi 8998...'],
      find: {
        ask: '!Khách kể: lắp thêm card mạng, card capture và card NVMe PCIe vào máy ThinkCentre; bật lên kêu 4 tiếng bíp dài, màn hình báo lỗi 8998.',
        boot_order: '!BIOS đang ở chế độ Legacy / CSM; theo hướng dẫn Lenovo, cần rút bớt card PCIe hoặc chuyển sang UEFI để có thêm tài nguyên.'
      },
      key: ['ask', 'read_ind', 'boot_order'],
      cause: 'Quá nhiều card PCIe, thiếu tài nguyên (BIOS ở chế độ Legacy)', fix: 'bios_uefi', alt: ['replace_board', 'clear_cmos'],
      why: 'Lenovo ghi 4 bíp dài kèm lỗi 8998/8999 là không đủ tài nguyên shadow RAM hoặc PCIe/PCI MMIO; cách xử lý: rút bớt card PCIe, hoặc chuyển BIOS sang UEFI để hỗ trợ thêm tài nguyên. Không có linh kiện nào hỏng, nên không thay main.'
    },
    {
      id: 'sig_mac_5s', fam: 'signal', dev: 'pc', ind: 'mac_1_5s', name: 'iMac Intel: tiếng bíp mỗi 5 giây, màn hình đen', tag: 'Tiếng bíp lạ', price: 250000, diff: 0.8,
      say: ['iMac của mình bật lên cứ năm giây kêu một tiếng, màn hình đen!', 'Vừa thay RAM cho iMac xong, bật lên tiếng bíp lặp lại, không có hình...'],
      find: {
        ask: '!Khách kể: iMac Intel đời có khe RAM; vừa tự thay RAM mới; bật lên có một tiếng bíp mỗi 5 giây, màn hình đen.',
        ram_swap: '!Một thanh RAM chưa vào hết khe. Tắt máy, rút nguồn, cắm chặt đúng chiều: máy khởi động bình thường.'
      },
      key: ['ask', 'read_ind', 'esd', 'ram_swap'],
      cause: 'Mac không nhận RAM vì thanh RAM mới lắp chưa chặt', fix: 'reseat_ram', alt: ['replace_ram', 'replace_board'],
      why: 'Apple: một tiếng bíp lặp lại mỗi 5 giây nghĩa là Mac không phát hiện RAM; nếu vừa thêm / đổi RAM thì hãy chắc chắn đã lắp đúng. Tắt hẳn, rút nguồn, xả tĩnh điện rồi cắm lại RAM đúng chiều là xong, không cần thay RAM.'
    },
    {
      id: 'sig_mac_3', fam: 'signal', dev: 'pc', ind: 'mac_3', name: 'iMac Intel: 3 tiếng bíp rồi nghỉ 5 giây', tag: 'Tiếng bíp lạ', price: 320000, diff: 0.9,
      say: ['iMac của mình bật lên kêu ba tiếng rồi nghỉ, lặp lại mãi!', 'Mình nâng RAM cho iMac xong bật lên ba tiếng bíp liên tục...'],
      find: {
        ask: '!Khách kể: nâng RAM iMac bằng 2 thanh mua hàng xách tay; bật lên 3 tiếng bíp, nghỉ 5 giây, lặp lại.',
        ram_swap: '!Thử từng thanh: thanh số 2 gây 3 bíp ở mọi khe; thanh số 1 chạy bình thường.'
      },
      key: ['ask', 'read_ind', 'esd', 'ram_swap'],
      cause: 'Thanh RAM nâng cấp không qua kiểm tra toàn vẹn (RAM lỗi)', fix: 'replace_ram', alt: ['reseat_ram', 'replace_board'],
      why: 'Apple: ba tiếng bíp, nghỉ 5 giây, lặp lại nghĩa là RAM không vượt qua kiểm tra toàn vẹn. Sau khi cắm lại đúng cách, thử từng thanh để cô lập thanh lỗi; thanh lỗi ở mọi khe thì thay thanh đó.'
    },
    {
      id: 'sig_mac_fw', fam: 'signal', dev: 'pc', ind: 'mac_fw', name: 'iMac Intel: bíp 3 dài, 3 ngắn, 3 dài sau khi cập nhật firmware', tag: 'Tiếng bíp lạ', price: 150000, diff: 0.6,
      say: ['iMac của mình kêu ba dài ba ngắn ba dài rồi màn hình đen!', 'Đang cập nhật firmware thì mất điện, giờ máy kêu bíp lạ...'],
      find: {
        ask: '!Khách kể: đang cập nhật firmware iMac thì mất điện đột ngột; bật lại thì máy phát tiếng bíp 3 dài, 3 ngắn, 3 dài; màn hình đen.',
        inspect: 'Không có dấu hiệu hư hại phần cứng.'
      },
      key: ['ask', 'inspect', 'read_ind'],
      cause: 'Firmware (EFI ROM) hỏng nhưng Mac đang tự khôi phục', fix: 'wait_it_out', alt: ['replace_ram', 'replace_board'],
      why: 'Apple: ba dài, ba ngắn, ba dài nghĩa là Mac đang khôi phục firmware; có thể thấy thanh tiến trình, sau đó Mac tự khởi động bình thường. Đây là quá trình tự khôi phục chứ không phải hỏng phần cứng: giữ nguồn điện và chờ, không thay linh kiện, không ép tắt máy.'
    },
    /* ---------- laptops ---------- */
    {
      id: 'sig_dell_cmos', fam: 'signal', dev: 'lap', ind: 'dell_l_31', name: 'Dell Latitude: đèn pin nháy hổ phách 3 lần, trắng 1 lần', tag: 'Đèn báo lỗi', price: 200000, diff: 0.8,
      say: ['Laptop Dell của mình đen màn hình, đèn pin nháy vàng ba cái rồi trắng một cái!', 'Máy cũ để lâu không dùng, bật lên đèn pin nháy vàng trắng và mất cả ngày giờ...'],
      find: {
        ask: '!Khách kể: laptop Dell 7 năm tuổi, để lâu không dùng; bật lên màn hình đen, đèn pin nháy hổ phách 3 lần, nghỉ, trắng 1 lần, lặp lại; ngày giờ cũng bị đặt lại.',
        ext_mon: 'Màn hình ngoài không có tín hiệu.',
        drain: 'Xả điện dư 30 giây: không có thay đổi.',
        rtc_bat: '!Mở nắp đáy, đo pin CMOS: 0,4V, đã cạn kiệt.'
      },
      key: ['ask', 'read_ind', 'esd', 'rtc_bat'],
      cause: 'Pin CMOS (RTC) đã cạn', fix: 'replace_cmos_battery', alt: ['replace_battery', 'replace_board'],
      why: 'Theo bảng của Dell, 3,1 là lỗi nguồn RTC, nghĩa là pin CMOS hỏng. Dấu hiệu mất ngày giờ càng củng cố. Đo pin bằng đồng hồ vạn năng xác nhận (0,4V) và chỉ cần thay pin CMOS rẻ tiền; thay mainboard hay pin chính là việc thừa.'
    },
    {
      id: 'sig_dell_adapter', fam: 'signal', dev: 'lap', ind: 'dell_l_adapter', name: 'Dell laptop: đèn pin nháy xen kẽ hổ phách và trắng', tag: 'Đèn báo lỗi', price: 280000, diff: 0.7,
      say: ['Mình mua sạc mới cho laptop Dell, đèn pin nháy vàng trắng loạn lên!', 'Cắm sạc vào đèn pin cứ nháy vàng rồi trắng, máy không sạc...'],
      find: {
        ask: '!Khách kể: làm mất sạc, mua sạc 65W không rõ hãng trên mạng; cắm vào laptop Dell thì đèn pin nháy xen kẽ hổ phách / trắng và máy báo không nhận sạc.',
        charger_try: '!Thử adapter Dell chính hãng đã biết tốt: máy nhận sạc, đèn bình thường.'
      },
      key: ['ask', 'read_ind', 'charger_try'],
      cause: 'Adapter không chính hãng, không được laptop Dell hỗ trợ', fix: 'replace_charger', alt: ['replace_dcjack', 'replace_battery'],
      why: 'Dell: hổ phách và trắng nháy xen kẽ nghĩa là adapter không được hỗ trợ hoặc không phải của Dell. Thử adapter chính hãng đã biết tốt là phép thử rẻ nhất và đã xác nhận. Đừng thay pin hay giắc sạc khi chưa loại trừ adapter.'
    },
    {
      id: 'sig_dell_epsa_0142', fam: 'signal', dev: 'lap', ind: 'dell_epsa_0142', backup: true, name: 'Dell laptop: ePSA mã 2000-0142, đèn nháy 1-4-2 lần', tag: 'Mã ePSA Dell', price: 700000, diff: 1.2,
      say: ['Laptop Dell của mình chạy chẩn đoán báo mã 2000-0142, máy hay đơ!', 'Máy Dell chậm và hay treo, kiểm tra trước khi khởi động báo lỗi ổ cứng...'],
      find: {
        ask: '!Khách kể: laptop Dell 5 năm dùng ổ HDD 1TB, dạo này chậm và hay treo; chẩn đoán ePSA báo 2000-0142; khi không hiển thị được thì đèn nháy hổ phách 1, 4, 2 lần. Máy chứa ảnh gia đình.',
        smart: '!CrystalDiskInfo: CẢNH BÁO, Reallocated Sectors: 340, Current Pending Sector: 25.',
        bios_drive: 'BIOS vẫn nhận ổ nhưng đọc rất chậm.'
      },
      key: ['ask', 'read_ind', 'smart', 'backup'],
      cause: 'Ổ cứng báo lỗi self-test (SMART cảnh báo), sắp hỏng', fix: 'replace_ssd', alt: ['repair_sys', 'clean_install'],
      why: 'Với Dell ePSA, ba số cuối của mã là "mã bíp / đèn": 2000-0142 là 1-4-2, nghĩa là ổ cứng tự kiểm tra thất bại. SMART xác nhận nhiều sector hỏng. Việc đầu tiên khi ổ đang chết là SAO LƯU dữ liệu, rồi mới thay ổ (nên chọn SSD) và khôi phục; cài lại Windows hay sfc không cứu được ổ hỏng.'
    },
    {
      id: 'sig_hp_nb_2', fam: 'signal', dev: 'lap', ind: 'hp_n_2', name: 'HP laptop: Caps Lock nháy 2 lần, màn hình đen sau khi cập nhật BIOS', tag: 'Đèn báo lỗi', price: 350000, diff: 1.0,
      say: ['Laptop HP của mình đen màn hình, đèn Caps Lock nháy hai cái rồi nghỉ!', 'Đang cập nhật BIOS thì mất điện, giờ máy không lên hình...'],
      find: {
        ask: '!Khách kể: cập nhật BIOS laptop HP thì mất điện giữa chừng; bật lên quạt quay, màn hình đen, đèn Caps Lock nháy 2 lần.',
        ext_mon: 'Màn hình ngoài không có tín hiệu.',
        drain: 'Xả điện dư: không có thay đổi, máy chỉ tự khởi động lại vài lần rồi lại nháy.'
      },
      key: ['ask', 'ext_mon', 'read_ind', 'drain'],
      cause: 'BIOS bị hỏng do cập nhật dở (cần khôi phục BIOS)', fix: 'recover_bios', alt: ['reseat_ram', 'replace_lcd_cable'],
      why: 'HP (máy đời UEFI): Caps Lock / Num Lock nháy 2 lần là BIOS bị hỏng. Màn hình ngoài không hình và mới cập nhật BIOS dở càng khớp. Khôi phục BIOS theo hướng dẫn của HP (HP BIOS Recovery). Không cần mở máy hay thay RAM.'
    },
    {
      id: 'sig_lenovo_0001', fam: 'signal', dev: 'lap', ind: 'tp_led_0001', name: 'ThinkPad: đèn sạc nháy hổ phách 1 lần, trắng 2 lần', tag: 'Đèn báo lỗi', price: 150000, diff: 0.7,
      say: ['ThinkPad của mình không bật, đèn sạc nháy vàng một lần rồi trắng hai lần!', 'Máy để im mấy ngày rồi không lên, đèn nháy vàng trắng...'],
      find: {
        ask: '!Khách kể: ThinkPad để im nhiều ngày rồi không bật được; đèn sạc / pin nháy hổ phách 1 lần rồi trắng 2 lần liên tục.',
        charger_try: 'Sạc khác cho kết quả y hệt: sạc tốt.',
        drain: '!Rút sạc, giữ nút nguồn khoảng 7 giây (máy không có lỗ reset), cắm sạc lại: máy khởi động bình thường.'
      },
      key: ['ask', 'read_ind', 'charger_try', 'drain'],
      cause: 'Lỗi reset nền tảng (mã 0001), xử lý bằng reset nguồn khẩn cấp', fix: 'drain_power', alt: ['replace_charger', 'replace_battery'],
      why: 'Lenovo ví dụ: đèn nháy hổ phách 1 lần rồi trắng 2 lần ứng với mã 0001, lỗi reset (platform reset not de-asserted). Cách xử lý chính thức: rút sạc / pin tháo rời, reset khẩn cấp (lỗ reset bằng kẹp giấy, hoặc giữ nút nguồn khoảng 7 giây nếu không có lỗ), cắm lại rồi khởi động. Chỉ khi không được mới tính tới thay mainboard.'
    },
    {
      id: 'sig_lenovo_0283', fam: 'signal', dev: 'lap', ind: 'tp_0283', name: 'ThinkPad: màn hình đen, phát giai điệu SmartBeep báo mã 0283', tag: 'Tiếng bíp lạ', price: 300000, diff: 1.1,
      say: ['ThinkPad của mình đen màn hình và kêu một đoạn nhạc lạ!', 'Mới lắp thêm SSD vào ThinkPad xong, bật lên chỉ nghe kêu nhạc, không hình...'],
      find: {
        ask: '!Khách kể: lắp thêm SSD M.2 thứ hai vào ThinkPad; bật lên màn hình đen và máy phát một chuỗi giai điệu; dùng app Lenovo PC Diagnostics (SmartBeep), nhấn Fn để nghe lại: app báo mã 0283.',
        drive_seat: '!Tháo SSD M.2 mới: máy khởi động bình thường. Lắp lại: lỗi 0283 trở lại, SSD mới gây xung đột tài nguyên PCI.'
      },
      key: ['ask', 'read_ind', 'esd', 'drive_seat'],
      cause: 'Thiết bị PCIe / M.2 mới gây lỗi tài nguyên PCI (mã 0283)', fix: 'remove_pcie_dev', alt: ['replace_ram', 'replace_battery'],
      why: 'Lenovo SmartBeep giải mã giai điệu thành mã 4 số; 0283 là lỗi tài nguyên PCI và Lenovo hướng dẫn tháo các thiết bị PCIe (thẻ M.2, thẻ PCIe...) rồi thử lại (chỉ nhân viên dịch vụ); nếu còn lỗi mới tính thay mainboard. Tháo SSD mới và máy lên bình thường chứng tỏ thủ phạm là SSD / khe M.2 đó.'
    },
    {
      id: 'sig_mac_dfu', fam: 'signal', dev: 'lap', ind: 'mac_dfu', name: 'MacBook Apple silicon: màn hình đen sau khi mất điện lúc cập nhật macOS', tag: 'Mac màn hình đen', price: 600000, diff: 1.2,
      say: ['MacBook của mình đang cập nhật thì hết pin, giờ bật lên không hình!', 'Máy Mac hiện dấu chấm than trong vòng tròn rồi đen màn hình...'],
      find: {
        ask: '!Khách kể: MacBook Air chip M1 đang cập nhật macOS thì mất điện; từ đó bật lên màn hình đen hoặc dấu chấm than trong vòng tròn; không phản ứng khi khởi động lại.',
        charger_try: 'Sạc tốt: cắm sạc máy nhận điện bình thường.',
        drain: 'Giữ nút nguồn 10 giây cho tắt hẳn rồi bật: vẫn lỗi như cũ.',
        read_ind: '!Đưa Mac vào DFU theo hướng dẫn Apple (giữ Control trái, Option trái, Shift phải và nút nguồn): màn hình vẫn đen, nhưng trên Mac chủ, Finder hiện cửa sổ "Mac DFU Mode".'
      },
      key: ['ask', 'charger_try', 'drain', 'read_ind'],
      cause: 'Firmware / macOS cài dở, cần Revive qua DFU (không xóa dữ liệu)', fix: 'dfu_revive', alt: ['clean_install', 'replace_board'],
      why: 'Apple: Mac Apple silicon có thể cần Revive hoặc Restore firmware từ một Mac khác; dấu hiệu gồm dấu chấm than trong vòng tròn, màn hình trống. Ở chế độ DFU, màn hình đen là bình thường. Thử Revive trước vì nhanh hơn và không xóa dữ liệu; chỉ Restore (xóa sạch) khi Revive thất bại.'
    },
    {
      id: 'sig_msi_batt', fam: 'signal', dev: 'lap', ind: 'msi_nb_batt', name: 'MSI laptop: đèn trạng thái pin nháy liên tục', tag: 'Đèn báo lỗi', price: 420000, diff: 0.9,
      say: ['Laptop MSI của mình đèn pin cứ nháy liên tục, pin tụt cực nhanh!', 'Cắm sạc mà đèn pin nháy hoài, máy mới rút sạc là tắt...'],
      find: {
        ask: '!Khách kể: laptop MSI gaming 4 năm; đèn trạng thái pin nháy liên tục khi cắm sạc; pin tụt rất nhanh, rút sạc là tắt.',
        charger_try: 'Adapter khác cho kết quả y hệt.',
        bat_report: '!powercfg: dung lượng đầy chỉ còn 29% so với thiết kế, nhiều chu kỳ sạc lỗi. Đã thử hiệu chuẩn pin, reset EC, cập nhật BIOS: không cải thiện.'
      },
      key: ['ask', 'read_ind', 'charger_try', 'bat_report'],
      cause: 'Pin laptop hỏng (đèn trạng thái pin nháy liên tục)', fix: 'replace_battery', alt: ['replace_charger', 'replace_dcjack'],
      why: 'Theo sách hướng dẫn MSI, đèn trạng thái pin nháy liên tục là pin bị lỗi. MSI khuyên thử hiệu chuẩn pin bằng MSI Center, reset EC và cập nhật BIOS trước; nếu sau các bước đó vẫn nháy và báo cáo pin cho thấy chai nặng thì thay pin chính hãng. Adapter khác cho kết quả y hệt nên không phải do sạc.'
    },
    {
      id: 'sig_asus_nb_recovery', fam: 'signal', dev: 'lap', ind: 'asus_nb_flash', name: 'ASUS laptop: đèn sạc nháy, màn hình đen sau khi cập nhật BIOS dở', tag: 'Đèn báo lỗi', price: 120000, diff: 0.7,
      say: ['Laptop ASUS của mình đang cập nhật BIOS thì tắt, giờ đèn sạc nháy và màn hình đen!', 'Cập nhật xong cái là máy không lên hình, đèn sạc nháy liên tục...'],
      find: {
        ask: '!Khách kể: cập nhật BIOS laptop ASUS bằng MyASUS thì máy tắt giữa chừng; bật lên màn hình đen, đèn sạc pin nháy.',
        ext_mon: 'Màn hình ngoài cũng không có hình.',
        wait_rec: '!Cắm sạc, chờ khoảng 5-8 phút không đụng vào nút nguồn: xuất hiện cửa sổ khôi phục BIOS, máy tự khôi phục rồi khởi động lại bình thường.'
      },
      key: ['ask', 'ext_mon', 'read_ind', 'wait_rec'],
      cause: 'BIOS đang tự khôi phục sau lần cập nhật dở', fix: 'wait_it_out', alt: ['reseat_ram', 'replace_lcd_cable'],
      why: 'ASUS: đèn nguồn / đèn sạc pin còn sáng và nháy nghĩa là mainboard có điện và BIOS ROM đang chuẩn bị khôi phục nên màn hình đen; hãng khuyên chờ khoảng 5-8 phút cho cửa sổ khôi phục xuất hiện. Ép tắt hoặc tháo linh kiện lúc này có thể làm hỏng quá trình khôi phục; kiên nhẫn là cách sửa đúng.'
    },
    {
      id: 'sig_asus_nb_training', fam: 'signal', dev: 'lap', ind: 'asus_nb_train', name: 'ASUS laptop: màn hình trống sau khi đổi RAM, đèn nguồn vẫn sáng', tag: 'Đèn báo lỗi', price: 100000, diff: 0.6,
      say: ['Mình nâng RAM laptop ASUS xong màn hình đen thui, đèn nguồn vẫn sáng!', 'Thay RAM xong bật lên không thấy hình gì cả...'],
      find: {
        ask: '!Khách kể: vừa nâng RAM laptop ASUS từ 8GB lên 32GB; bật lên đèn nguồn sáng, quạt quay nhẹ, màn hình đen.',
        ext_mon: 'Màn hình ngoài lúc đầu cũng chưa có hình.',
        wait_rec: '!Cắm sạc, chờ khoảng 5-10 phút không ép tắt: màn hình sáng lên và vào Windows. Lần khởi động đầu sau khi đổi RAM máy phải chạy memory training.'
      },
      key: ['ask', 'ext_mon', 'read_ind', 'wait_rec'],
      cause: 'Máy đang chạy memory training sau khi đổi RAM', fix: 'wait_it_out', alt: ['replace_ram', 'reseat_ram'],
      why: 'ASUS: sau khi đổi RAM, thay pin / pin CMOS hoặc reset EC / RTC, máy phải chạy memory training ở lần khởi động tiếp theo; lúc đó không có hình trong vài phút (có thể tới khoảng 10 phút với RAM lớn). Hãng khuyên cắm sạc, không ép tắt và kiên nhẫn chờ. Nếu chờ rất lâu vẫn không có hình thì mới kiểm tra lại RAM.'
    }
  ];

  NEW.forEach((c) => { R.CASES.push(c); R.byId[c.id] = c; });

  /* sanity check (console only) */
  NEW.forEach((c) => {
    const fam = R.FAMILIES[c.fam];
    if (!R.CODES[c.ind]) console.warn('repair case', c.id, 'unknown indicator', c.ind);
    if (!R.FIXES[c.fix]) console.warn('repair case', c.id, 'unknown fix', c.fix);
    (c.alt || []).forEach((a) => { if (!R.FIXES[a]) console.warn('repair case', c.id, 'unknown alt fix', a); });
    (c.key || []).forEach((k) => { if (!R.TESTS[k]) console.warn('repair case', c.id, 'unknown key test', k); else if (fam.pool.indexOf(k) < 0) console.warn('repair case', c.id, 'key test not in pool', k); });
    Object.keys(c.find || {}).forEach((k) => { if (!R.TESTS[k]) console.warn('repair case', c.id, 'unknown find test', k); });
  });
})();
