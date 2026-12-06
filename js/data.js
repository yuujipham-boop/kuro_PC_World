/* Sample content for the interactive shop devices (edit freely) + shared slideshow renderer */
(function () {
  'use strict';

  const TICKETS = [
    { id: 'R-2041', device: 'Laptop Dell Inspiron 15', issue: 'Không lên nguồn, nghi hỏng sạc', status: 'doing', pct: 60, eta: 'Hôm nay 17:30' },
    { id: 'R-2040', device: 'PC Gaming (RTX 3060)', issue: 'Quạt GPU kêu to, thay keo tản nhiệt', status: 'doing', pct: 35, eta: 'Ngày mai' },
    { id: 'R-2039', device: 'MacBook Air M1', issue: 'Thay pin, vệ sinh bụi', status: 'wait', pct: 20, eta: 'Chờ pin về (2 ngày)' },
    { id: 'R-2038', device: 'Màn hình 27" 144Hz', issue: 'Sọc ngang, thay cáp tín hiệu', status: 'wait', pct: 10, eta: 'Chờ linh kiện' },
    { id: 'R-2037', device: 'Laptop ASUS TUF', issue: 'Cài lại Windows, nâng RAM 16GB', status: 'done', pct: 100, eta: 'Đã xong, chờ khách lấy' },
    { id: 'R-2036', device: 'Bàn phím cơ Keychron', issue: 'Thay switch, bôi trơn', status: 'done', pct: 100, eta: 'Đã giao' }
  ];
  const TICKET_STATUS = { doing: 'Đang sửa', wait: 'Chờ linh kiện', done: 'Xong' };

  const PROMOS = [
    { tag: '-20%', title: 'PC Gaming RGB trọn bộ', note: 'Tặng bàn di chuột cỡ lớn', code: 'KURO20', color: '#ff4da6' },
    { tag: '-15%', title: 'Laptop học tập / văn phòng', note: 'Tặng balo + cài sẵn phần mềm', code: 'HOCTOT', color: '#8b6cff' },
    { tag: '0đ', title: 'Vệ sinh máy miễn phí', note: 'Khi mua linh kiện từ 1 triệu', code: 'SACHBONG', color: '#2fbf7a' },
    { tag: '1+1', title: 'Combo tai nghe + micro', note: 'Dành cho streamer và đạo diễn MV', code: 'YUKI-MV', color: '#3de8ff' }
  ];

  const SLIDES = [
    { kind: 'pc', title: 'PC Gaming Kuro-Z', price: '18.990.000đ', tag: 'RTX 4060 · RGB', c1: '#2b1466', c2: '#ff4da6' },
    { kind: 'laptop', title: 'Laptop Yuki Slim 14"', price: '14.490.000đ', tag: 'OLED · 1.2kg', c1: '#0f3a6e', c2: '#3de8ff' },
    { kind: 'keyboard', title: 'Bàn phím cơ Neko', price: '1.290.000đ', tag: 'Hot-swap · Tai mèo', c1: '#3b1d6e', c2: '#b26bff' },
    { kind: 'headset', title: 'Tai nghe Aurora', price: '1.690.000đ', tag: 'Đèn LED xanh băng', c1: '#12335a', c2: '#7cc8ff' },
    { kind: 'gpu', title: 'Card đồ họa Sakura 8GB', price: '8.490.000đ', tag: '3 quạt · Hồng nhạt', c1: '#5a1f55', c2: '#ffb3d9' }
  ];

  /* ---------- slideshow renderer (works on any 2D context, origin top-left) ---------- */
  const SL = { manual: -1, until: 0, interval: 4.2, trans: 0.55 };
  SL.current = function (t) {
    t = Math.max(0, +t || 0);
    const n = SLIDES.length;
    if (SL.manual >= 0 && t < SL.until) return { i: SL.manual, next: SL.manual, k: 1, auto: false };
    if (SL.manual >= 0) SL.manual = -1;
    const u = t / SL.interval;
    const i = Math.floor(u) % n, f = (u % 1) * SL.interval;
    const k = f > SL.interval - SL.trans ? (f - (SL.interval - SL.trans)) / SL.trans : 0;
    return { i, next: (i + 1) % n, k: k * k * (3 - 2 * k), auto: true };
  };
  SL.go = function (i, t) {
    const n = SLIDES.length;
    SL.manual = ((i % n) + n) % n; SL.until = t + 12;
  };

  function rr(C, x, y, w, h, r) { C.beginPath(); if (C.roundRect) C.roundRect(x, y, w, h, r); else C.rect(x, y, w, h); }
  function icon(C, kind, cx, cy, u, c2, t) {
    C.save(); C.translate(cx, cy); C.scale(u, u);
    C.lineWidth = 2.2 / 1; C.strokeStyle = 'rgba(8,4,30,.9)'; C.lineJoin = 'round';
    const fan = (x, y, r, a) => {
      C.fillStyle = '#10112a'; C.beginPath(); C.arc(x, y, r, 0, 7); C.fill(); C.stroke();
      C.strokeStyle = c2; C.lineWidth = 2; C.beginPath(); C.arc(x, y, r * 0.78, 0, 7); C.stroke();
      C.lineWidth = 2.4; for (let k = 0; k < 3; k++) { const q = a + k * 2.094; C.beginPath(); C.moveTo(x, y); C.lineTo(x + Math.cos(q) * r * 0.7, y + Math.sin(q) * r * 0.7); C.stroke(); }
      C.strokeStyle = 'rgba(8,4,30,.9)'; C.lineWidth = 2.2;
    };
    if (kind === 'pc') {
      rr(C, -20, -34, 40, 68, 5); C.fillStyle = '#1b1d3a'; C.fill(); C.stroke();
      rr(C, -15, -29, 30, 58, 3); C.fillStyle = '#0c0e24'; C.fill();
      fan(0, -16, 10, t * 6); fan(0, 8, 10, t * 6 + 1); fan(0, 26, 4, t * 6);
      C.fillStyle = c2; C.fillRect(-15, -30, 30, 2); C.fillRect(-15, 28, 30, 2);
    } else if (kind === 'laptop') {
      rr(C, -34, -24, 68, 44, 4); C.fillStyle = '#c9cfdc'; C.fill(); C.stroke();
      rr(C, -30, -20, 60, 36, 2); const g = C.createLinearGradient(-30, -20, 30, 16); g.addColorStop(0, '#ff7ab8'); g.addColorStop(1, c2); C.fillStyle = g; C.fill();
      C.beginPath(); C.moveTo(-42, 20); C.lineTo(42, 20); C.lineTo(36, 28); C.lineTo(-36, 28); C.closePath(); C.fillStyle = '#aeb5c8'; C.fill(); C.stroke();
      C.fillStyle = '#fff'; C.globalAlpha = 0.7; C.beginPath(); C.arc(-6, -4, 8, 0, 7); C.fill(); C.globalAlpha = 1;
    } else if (kind === 'keyboard') {
      rr(C, -44, -18, 88, 38, 5); C.fillStyle = '#23244a'; C.fill(); C.stroke();
      for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) { C.fillStyle = (r + k) % 5 === 0 ? c2 : '#e8e4f8'; C.fillRect(-40 + k * 7.4, -14 + r * 8.4, 6, 6.6); }
      C.fillStyle = '#e8e4f8'; C.fillRect(-26, 20 - 8, 52, 0);
      C.fillStyle = '#14101e'; C.beginPath(); C.moveTo(-44, -18); C.lineTo(-38, -34); C.lineTo(-30, -18); C.fill(); C.beginPath(); C.moveTo(44, -18); C.lineTo(38, -34); C.lineTo(30, -18); C.fill();
    } else if (kind === 'headset') {
      C.strokeStyle = '#1b1d3a'; C.lineWidth = 7; C.beginPath(); C.arc(0, 2, 30, Math.PI, 0); C.stroke();
      C.strokeStyle = 'rgba(8,4,30,.9)'; C.lineWidth = 2.2;
      [-30, 30].forEach((x) => { rr(C, x - 9, -2, 18, 34, 7); C.fillStyle = '#e8f1ff'; C.fill(); C.stroke(); C.strokeStyle = c2; C.lineWidth = 2.4; C.beginPath(); C.arc(x, 15, 5.5, 0, 7); C.stroke(); C.strokeStyle = 'rgba(8,4,30,.9)'; C.lineWidth = 2.2; });
    } else {
      rr(C, -42, -20, 84, 40, 5); C.fillStyle = '#f5d3e8'; C.fill(); C.stroke();
      fan(-22, 0, 14, t * 7); fan(22, 0, 14, -t * 7);
      C.fillStyle = c2; C.fillRect(-42, 20, 84, 5);
    }
    C.restore();
  }
  function drawOne(C, w, h, idx, t, ox) {
    const s = SLIDES[idx];
    C.save(); C.translate(ox, 0); C.beginPath(); C.rect(0, 0, w, h); C.clip();
    const g = C.createLinearGradient(0, 0, w, h); g.addColorStop(0, s.c1); g.addColorStop(1, '#0a0a22'); C.fillStyle = g; C.fillRect(0, 0, w, h);
    C.globalAlpha = 0.35; C.fillStyle = s.c2; C.beginPath(); C.arc(w * 0.78, h * 0.36, h * 0.5, 0, 7); C.fill(); C.globalAlpha = 1;
    const u = h / 100;
    icon(C, s.kind, w * 0.74, h * 0.42, u * 0.85, s.c2, t);
    C.textBaseline = 'alphabetic'; C.textAlign = 'left';
    C.fillStyle = '#fff'; C.font = '800 ' + Math.max(6, h * 0.11) + 'px "Trebuchet MS",Arial,sans-serif';
    const words = s.title.split(' '), lines = []; let cur = '';
    const maxW = w * 0.5;
    words.forEach((wd) => { const test = cur ? cur + ' ' + wd : wd; if (C.measureText(test).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = test; });
    lines.push(cur);
    lines.slice(0, 3).forEach((l, i) => C.fillText(l, w * 0.07, h * 0.28 + i * h * 0.13));
    C.fillStyle = s.c2; C.font = '700 ' + Math.max(5, h * 0.075) + 'px "Trebuchet MS",Arial,sans-serif';
    C.fillText(s.tag, w * 0.07, h * 0.28 + Math.min(3, lines.length) * h * 0.13 + h * 0.02);
    rr(C, w * 0.06, h * 0.7, w * 0.5, h * 0.2, h * 0.06); C.fillStyle = '#ff4d6a'; C.fill();
    C.fillStyle = '#fff'; C.font = '800 ' + Math.max(6, h * 0.11) + 'px "Trebuchet MS",Arial,sans-serif'; C.textAlign = 'center';
    C.fillText(s.price, w * 0.06 + w * 0.25, h * 0.7 + h * 0.14);
    C.restore();
  }
  SL.draw = function (C, w, h, t) {
    const cur = SL.current(t);
    C.save();
    /* Slide motion is wider than the panel. Keep both frames inside the screen. */
    C.beginPath(); C.rect(0, 0, w, h); C.clip();
    if (cur.k > 0) { drawOne(C, w, h, cur.i, t, -w * cur.k); drawOne(C, w, h, cur.next, t, w * (1 - cur.k)); }
    else drawOne(C, w, h, cur.i, t, 0);
    const n = SLIDES.length;
    for (let i = 0; i < n; i++) { C.fillStyle = i === (cur.k > 0.5 ? cur.next : cur.i) ? '#fff' : 'rgba(255,255,255,.35)'; C.beginPath(); C.arc(w / 2 + (i - (n - 1) / 2) * h * 0.07, h * 0.95, h * 0.017, 0, 7); C.fill(); }
    C.restore();
  };

  window.KuroData = { TICKETS, TICKET_STATUS, PROMOS, SLIDES };
  window.KuroSlides = SL;
})();
