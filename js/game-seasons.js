/* Trang trí theo mùa (Asia/Ho_Chi_Minh) + lunar Tết / Trung Thu; chỉnh tay trong Menu. */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const cfg = () => window.KURO_CONFIG || {};

  const IDS = ['default', 'noel', 'tet', 'trungthu', 'halloween', 'valentine'];
  const LABELS = { default: 'Mặc định', noel: 'Noel', tet: 'Tết Nguyên Đán', trungthu: 'Trung Thu', halloween: 'Halloween', valentine: 'Valentine' };

  /** Ngày dương bắt đầu Tết (mùng 1) — bảng 2024–2030 */
  const TET_START = { 2024: [2, 10], 2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3] };
  /** Trung Thu (âm 15/8) */
  const MID_AUTUMN = { 2024: [9, 17], 2025: [10, 6], 2026: [9, 25], 2027: [10, 15], 2028: [10, 3], 2029: [9, 22], 2030: [10, 12] };

  function sg(d) {
    return KG.saigon(d || KG.nowMs());
  }

  function inRange(y, m, d, start, lenDays) {
    const t0 = Date.UTC(y, start[0] - 1, start[1]);
    const t = Date.UTC(y, m - 1, d);
    const days = (t - t0) / 86400000;
    return days >= 0 && days < lenDays;
  }

  function devPreviewId() {
    const qs = new URLSearchParams(location.search).get('season');
    return qs && IDS.indexOf(qs) >= 0 ? qs : null;
  }

  function showDecor() {
    if (cfg().SEASONS_ENABLED !== false) return true;
    return !!devPreviewId();
  }

  function autoTheme(s) {
    const dev = devPreviewId();
    if (dev) return dev;
    if (cfg().SEASONS_ENABLED === false) return 'default';
    const man = KG.S.decor && KG.S.decor.manual;
    if (man && IDS.indexOf(man) >= 0) return man;
    const { y, mo, d } = s;
    if ((mo === 12 && d >= 15) || (mo === 1 && d <= 7)) return 'noel';
    const tet = TET_START[y];
    if (tet && inRange(y, mo, d, tet, 10)) return 'tet';
    const ma = MID_AUTUMN[y];
    if (ma && inRange(y, mo, d, ma, 5)) return 'trungthu';
    if (mo === 10 && d >= 18 && d <= 31) return 'halloween';
    if (mo === 2 && d >= 12 && d <= 16) return 'valentine';
    return 'default';
  }

  const ACC = {
    noel: { kuro: 'santa', yuki: 'santa' },
    tet: { kuro: 'suonxam', yuki: 'suonxam' },
    trungthu: { kuro: 'lantern', yuki: 'lantern' },
    halloween: { kuro: 'witchcat', yuki: 'witchcat' },
    valentine: { kuro: 'valentine', yuki: 'valentine' },
    default: null
  };

  const LIGHT = {
    default: null,
    noel: [200, 230, 255, 0.1],
    tet: [255, 215, 140, 0.14],
    trungthu: [255, 180, 90, 0.32],
    halloween: [160, 90, 220, 0.26],
    valentine: [255, 120, 180, 0.3]
  };

  function apply(id) {
    const theme = IDS.indexOf(id) >= 0 ? id : 'default';
    document.body.classList.remove(...IDS.map((x) => 'theme-' + x));
    document.body.classList.add('theme-' + theme);
    const env = KG.app && KG.app.env;
    if (env) {
      env.season = theme;
      env.seasonAcc = ACC[theme] || null;
      env.seasonTint = LIGHT[theme] || null;
    }
    KG.S.decor = KG.S.decor || {};
    KG.S.decor.current = theme;
    if (KG.app && KG.app.refreshChars) KG.app.refreshChars();
    KG.saveSoon && KG.saveSoon();
    return theme;
  }

  function refresh() {
    return apply(autoTheme(sg()));
  }

  function setManual(id) {
    if (cfg().SEASONS_ENABLED === false) return;
    KG.S.decor = KG.S.decor || {};
    KG.S.decor.manual = id === 'default' ? null : id;
    refresh();
  }

  function seasonalOrderSay(theme) {
    if (theme === 'noel') return 'Dọn PC làm quà Giáng sinh cho con, giá nhẹ nhé!';
    if (theme === 'tet') return 'Tết sắp tới, sửa máy cho cả nhà kịp đón năm mới!';
    if (theme === 'trungthu') return 'Con cần laptop làm bài đèn Trung Thu, cứu em với!';
    if (theme === 'halloween') return 'Case PC phát sáng Halloween được không ạ?';
    if (theme === 'valentine') return 'Ráp PC hồng cho người yêu, mình ngại không biết chọn linh kiện...';
    return null;
  }

  KG.seasons = {
    IDS, LABELS, refresh, setManual, apply, devPreviewId, showDecor,
    current: () => (showDecor() ? ((KG.S.decor && KG.S.decor.current) || 'default') : 'default'),
    seasonalOrderSay, menuVisible: () => cfg().SEASONS_ENABLED !== false
  };
  KG.on('reset', refresh);
  refresh();
  setInterval(refresh, 60 * 60 * 1000);
})();