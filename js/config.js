window.KURO_CONFIG = {
  /** false = no seasonal decor/accessories/auto calendar; ?season=xxx still previews for dev */
  SEASONS_ENABLED: false,
  /** Canonical URL for #import= QR links (path must end with /) */
  SYNC_PAGE_URL: 'https://yuujipham-boop.github.io/kuro_PC_World/',
  statusUrl: 'status.json',
  // Only used on *.github.io: Pages copy can lag behind commits, so also read the repo file directly.
  // The newest updated_at across sources wins.
  remoteStatus: {
    raw: 'https://raw.githubusercontent.com/yuujipham-boop/kuro_PC_World/main/status.json',
    api: 'https://api.github.com/repos/yuujipham-boop/kuro_PC_World/contents/status.json?ref=main',
    apiMs: 60000
  },
  pollMs: 15000,
  staleHours: 6,
  logLimit: 20,
  spriteDir: 'assets/sprites/',
  v2: {
    dir: 'assets/sprites-v2/atlas/',
    cols: 7, cell: [180, 256], frame: [360, 512], anchor: [180, 496], headTop: 478,
    scale: 0.205, walkFrames: 12, breathFps: 4,
    names: ['idle', 'happy', 'laugh', 'blink', 'surprised', 'focus', 'sleepy', 'pout', 'embarrassed', 'talk',
      'breath1', 'breath2', 'breath3', 'breath4', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7', 'walk8', 'walk9', 'walk10', 'walk11', 'walk12']
  },
  characters: {
    kuro: {
      name: 'Kuro-chan',
      ja: 'クロ~ちゃん',
      role: 'Nhân viên cửa hàng · cô em gái tsundere',
      about: 'Bề ngoài lúc nào cũng càu nhàu "đ-đâu phải làm vì cậu đâu!", nhưng sửa máy, tư vấn khách và dựng cả cửa hàng thì không ai chăm bằng.',
      color: '#ff4da6',
      image: 'assets/kuro.svg',
      displayH: 100,
      strideCyclePx: 120
    },
    yuki: {
      name: 'Yuki',
      ja: '雪ーちゃん',
      role: 'Đạo diễn MV · tông màu tuyết',
      about: 'Đạo diễn MV nhẹ nhàng, thích ánh sáng xanh lam nhạt và trà nóng. Hễ rảnh là ôm tách trà ngủ gật ở góc quán.',
      color: '#7cc8ff',
      image: 'assets/yuki.svg',
      displayH: 100,
      strideCyclePx: 150
    }
  }
};
