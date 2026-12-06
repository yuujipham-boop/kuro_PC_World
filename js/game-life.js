/* Kuro & Yuki: thoại với nhau, phản ứng jukebox, thời tiết Biên Hòa (open-meteo), ngủ khi đóng cửa. */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const AU = window.KuroAudio;
  const { pick } = KG;

  const BANTER = [
    { k: 'kuro', t: 'Yuki ơi, đừng chỉnh RGB suốt được không...' },
    { k: 'yuki', t: 'Vì sao? Đẹp mà! Kuro cũng nhún nhảy theo nhạc đó thôi~' },
    { k: 'kuro', t: 'A-ai nhún nhảy! Em chỉ... kiểm tra rung của case thôi!' },
    { k: 'yuki', t: 'Onii-sama có đói không? Mình pha trà nhé.' },
    { k: 'kuro', t: 'Hừ, đừng quên ly của em. Không phải em muốn đâu, chỉ là... thói quen!' },
    { k: 'yuki', t: 'Kuro ngủ gật trên bàn hàn hôm qua đấy.' },
    { k: 'kuro', t: 'Y-Yuki! Đừng kể trước Onii-sama!' }
  ];

  const MUSIC_LINES = {
    chill: { kuro: 'Nhạc này ổn đấy... không tệ như em tưởng.', yuki: 'Thư giãn một chút cho tiệm nhé~' },
    jpop: { kuro: 'Không phải em chọn bài này đâu!', yuki: 'Kuro bật đó, cậu ấy hát theo nữa~' },
    city: { kuro: 'Mưa + neon + nhạc synth... hợp quá.', yuki: 'Onii-sama thích cảnh này lắm.' },
    default: { kuro: 'T-volume vừa thôi, đừng làm khách hoảng.', yuki: 'Nhạc vui là khách vui!' }
  };

  let nextBanter = 0;
  let lastMusicId = '';
  let weatherAt = 0;
  let weatherBusy = false;

  function hooks() { return KG.app || {}; }

  function shopOpen() {
    const F = KG.flow;
    return KG.active && F && F.phase === 'open';
  }

  function idleStaff() {
    const h = hooks();
    if (!h.chars) return false;
    return ['kuro', 'yuki'].every((k) => {
      const ch = h.chars[k];
      const j = KG.jobs && KG.jobs.jobsOf(k)[0];
      return ch && ch.eff && ch.eff.resting && !j;
    });
  }

  function tryBanter(now) {
    if (now < nextBanter || !shopOpen() || !idleStaff()) return;
    nextBanter = now + (90 + Math.random() * 120) * 1000;
    const line = pick(BANTER);
    const h = hooks();
    if (h.say && h.chars[line.k]) h.say(h.chars[line.k], line.t, 3.2);
  }

  function onMusic(st) {
    if (!st || !st.playing || st.id === lastMusicId) return;
    lastMusicId = st.id;
    if (!shopOpen()) return;
    const vibe = (st.vibe || 'default').toLowerCase();
    const pack = MUSIC_LINES[vibe] || MUSIC_LINES.default;
    const h = hooks();
    if (!h.say || !h.chars) return;
    setTimeout(() => { if (h.chars.kuro) h.say(h.chars.kuro, pack.kuro, 2.8); }, 400);
    setTimeout(() => { if (h.chars.yuki) h.say(h.chars.yuki, pack.yuki, 2.8); }, 2400);
  }

  async function weatherFetch() {
    if (weatherBusy) return;
    weatherBusy = true;
    try {
      const url = 'https://api.open-meteo.com/v1/forecast?latitude=11.27&longitude=106.82&current=rain,weather_code,is_day&timezone=Asia%2FHo_Chi_Minh';
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error('wx');
      const j = await res.json();
      const cur = j.current || {};
      const rain = (cur.rain != null && cur.rain > 0.05) || [51, 53, 55, 61, 63, 65, 80, 81, 82].indexOf(cur.weather_code) >= 0;
      let manual = false;
      try { manual = localStorage.getItem('kuro-rain') != null; } catch (e) { /* ignore */ }
      const h = hooks();
      if (!manual && h.setRain) {
        h.setRain(!!rain, false);
        if (KG.ui && rain) KG.ui.toast('Biên Hòa đang mưa — bật hiệu ứng cửa sổ', '', 5000);
      }
      KG.S.weather = { at: Date.now(), rain: !!rain, code: cur.weather_code };
      KG.saveSoon && KG.saveSoon();
    } catch (e) {
      KG.S.weather = KG.S.weather || { at: Date.now(), rain: null, fallback: true };
    } finally {
      weatherBusy = false;
      weatherAt = Date.now();
    }
  }

  function tick(dt, nowMs) {
    const env = hooks().env;
    if (env) env.musicDance = AU && AU.isPlaying && AU.isPlaying() && shopOpen();
    tryBanter(nowMs);
    if (!weatherAt || nowMs - weatherAt > 45 * 60 * 1000) weatherFetch();
  }

  KG.life = { tick, weatherFetch };

  if (AU && AU.onChange) AU.onChange(onMusic);
})();