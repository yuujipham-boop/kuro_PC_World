/* Kuro PC World - procedural chiptune jukebox (WebAudio) + small sound effects.
   All tracks are original compositions generated in code (no samples, no third-party music): CC0 / public domain.
   The AudioContext is only created inside a user gesture (iOS rule); nothing plays on page load. */
(function () {
  'use strict';
  const LS = 'kuro-music';
  const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function nn(s) {
    if (s === '.' || !s) return 0;
    const m = /^([a-g])(#|b)?(\d)$/.exec(s);
    return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  const seq = (str) => str.trim().split(/\s+/).map(nn);
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  const MIN7 = [0, 3, 7, 10], MAJ = [0, 4, 7], MIN = [0, 3, 7], MAJ7 = [0, 4, 7, 11], DOM7 = [0, 4, 7, 10];

  const TRACKS = [
    {
      id: 'neon', name: 'Neon Arcade', vibe: 'Chiptune · 128 BPM', bpm: 128, swing: 0,
      chords: [[48, MIN], [44, MAJ], [51, MAJ], [46, MAJ], [48, MIN], [44, MAJ], [51, MAJ], [43, DOM7]],
      lead: ['g5 . . g5 . eb5 . c5 . . d5 . eb5 . . .', 'ab5 . . ab5 . g5 . eb5 . . c5 . . . . .', 'g5 . . g5 . bb5 . g5 . . eb5 . g5 . . .', 'f5 . d5 . f5 . . g5 . . f5 . d5 . . .',
        'c6 . . bb5 . g5 . eb5 . . g5 . bb5 . . .', 'ab5 . c6 . ab5 . g5 . eb5 . . f5 . g5 . .', 'bb5 . . g5 . eb5 . g5 . . bb5 . c6 . . .', 'd6 . . bb5 . g5 . f5 . . d5 . g5 . . .'].map(seq),
      leadType: 'pulse25', bassType: 'triangle', arp: true, harm: 4, drums: 'four'
    },
    {
      id: 'rain', name: 'Rainy Café', vibe: 'Lo-fi · 76 BPM', bpm: 76, swing: 0.2,
      chords: [[53, MAJ7], [52, MIN7], [50, MIN7], [48, MAJ7], [53, MAJ7], [52, MIN7], [50, MIN7], [55, DOM7]],
      lead: ['a4 . . c5 . . e5 . . d5 . c5 . . . .', 'b4 . . . g4 . . b4 . . d5 . . . . .', 'a4 . . c5 . . d5 . f5 . . e5 . . . .', 'e5 . . . d5 . . c5 . . g4 . . . . .',
        'c5 . . e5 . . g5 . . f5 . e5 . . . .', 'd5 . . . b4 . . d5 . . g5 . . . . .', 'f5 . . a5 . . g5 . f5 . . d5 . . . .', 'e5 . . d5 . . b4 . . g4 . . . . . .'].map(seq),
      leadType: 'sine', bassType: 'sine', pad: true, harm: 3, drums: 'lofi', rain: true
    },
    {
      id: 'bench', name: 'Repair Bench Groove', vibe: 'Funk · 108 BPM', bpm: 108, swing: 0.12,
      chords: [[40, MIN7], [40, MIN7], [45, MIN7], [47, DOM7], [40, MIN7], [40, MIN7], [45, MIN7], [47, DOM7]],
      lead: ['e4 . g4 . a4 . b4 . . . g4 . e4 . . .', 'd5 . . b4 . . g4 . a4 . . . . . . .', 'e5 . . c5 . a4 . . c5 . e5 . . . . .', 'd#5 . . b4 . . d#5 . f#5 . . . . . . .',
        'e4 . g4 . a4 . b4 . d5 . b4 . g4 . . .', 'b4 . . d5 . . e5 . . . d5 . b4 . . .', 'c5 . a4 . c5 . e5 . . . g5 . e5 . . .', 'f#5 . d#5 . b4 . d#5 . . . . . . . . .'].map(seq),
      leadType: 'pulse50', bassType: 'square-low', stab: true, harm: 3, drums: 'funk'
    },
    {
      id: 'sakura', name: 'Sakura Night', vibe: 'Pentatonic · 92 BPM', bpm: 92, swing: 0,
      chords: [[50, MAJ], [47, MIN], [43, MAJ], [45, MAJ], [50, MAJ], [47, MIN], [43, MAJ], [45, MAJ]],
      lead: ['f#5 . . a5 . . f#5 . e5 . . d5 . . . .', 'd5 . . f#5 . . e5 . d5 . . b4 . . . .', 'b4 . . d5 . . g5 . f#5 . . e5 . . . .', 'e5 . . f#5 . . a5 . . . f#5 . . . . .',
        'a5 . . b5 . . a5 . f#5 . . e5 . . . .', 'f#5 . . d5 . . e5 . f#5 . . a5 . . . .', 'g5 . . b5 . . a5 . g5 . . e5 . . . .', 'e5 . . f#5 . . d5 . . . . . . . . .'].map(seq),
      leadType: 'bell', bassType: 'triangle', pad: true, harm: 0, drums: 'soft'
    }
  ];

  let ctx = null, master = null, comp = null, analyser = null, fftData = null, noiseBuf = null, rainNode = null, silentEl = null;
  const waves = {};
  const st = { track: 0, playing: false, vol: 0.6, step: 0, loop: 0, next: 0, shuffle: false, repeat: 'all', error: '' };
  let timer = null;
  const listeners = [];
  const smooth = new Array(7).fill(0);
  let items = [], order = [], curId = TRACKS[0].id, hist = [];

  try {
    const sv = JSON.parse(localStorage.getItem(LS) || 'null');
    if (sv) {
      if (typeof sv.track === 'string') curId = sv.track;
      if (typeof sv.vol === 'number') st.vol = Math.max(0, Math.min(1, sv.vol));
      if (sv.shuffle) st.shuffle = true;
      if (sv.repeat === 'one' || sv.repeat === 'off' || sv.repeat === 'all') st.repeat = sv.repeat;
    }
    const od = JSON.parse(localStorage.getItem(LS + '-order') || 'null');
    if (Array.isArray(od)) order = od.filter((x) => typeof x === 'string');
  } catch (e) { /* ignore */ }
  function save() {
    try { localStorage.setItem(LS, JSON.stringify({ track: curId, vol: st.vol, shuffle: st.shuffle, repeat: st.repeat })); } catch (e) { /* ignore */ }
  }
  function saveOrder() { try { localStorage.setItem(LS + '-order', JSON.stringify(items.map((x) => x.id))); } catch (e) { /* ignore */ } }
  const fmtVibe = (m) => (m.kind === 'url' ? 'Đường dẫn · ' : 'Nhạc của bạn · ') + (m.artist ? m.artist : (m.type || 'audio'));
  function rebuild() {
    const map = {};
    TRACKS.forEach((t, i) => { map[t.id] = { id: t.id, name: t.name, vibe: t.vibe, kind: 'builtin', bi: i, artist: '', art: null, dur: 0 }; });
    const lib = window.KuroLib ? window.KuroLib.list() : [];
    const libIds = [];
    lib.forEach((m) => { map[m.id] = { id: m.id, name: m.title, artist: m.artist || '', vibe: fmtVibe(m), kind: m.kind === 'url' ? 'url' : 'user', art: m.art, dur: m.dur || 0, size: m.size || 0, url: m.url, album: m.album || '' }; libIds.push(m.id); });
    const ids = [];
    order.concat(TRACKS.map((t) => t.id), libIds).forEach((id) => { if (map[id] && ids.indexOf(id) < 0) ids.push(id); });
    items = ids.map((id) => map[id]);
    const i = items.findIndex((x) => x.id === curId);
    if (i >= 0) st.track = i;
    else { st.track = 0; curId = items[0].id; if (st.playing) { stopUser(); st.playing = false; if (timer != null) { clearInterval(timer); timer = null; } } }
  }
  const cur = () => items[st.track] || items[0];
  const emit = () => { session(); posState(); listeners.forEach((f) => f(KuroAudio.state())); };
  let muted = false;
  try { muted = localStorage.getItem('kuro-mute') === '1'; } catch (e) { /* ignore */ }
  const gainOf = (v) => {
    let g = muted ? 0 : v * v * 0.7;
    try {
      const ju = window.KuroGame && window.KuroGame.fx && window.KuroGame.fx('juke');
      if (ju) g *= 1 + Math.min(0.4, ju);
    } catch (e) { /* ignore */ }
    return g;
  };
  const sfxVol = () => (muted ? 0 : gainOf(Math.max(0.35, st.vol)));

  function silentWav() {
    const n = 800, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  }

  function pulse(d) {
    const k = 'p' + d;
    if (waves[k]) return waves[k];
    const N = 32, re = new Float32Array(N), im = new Float32Array(N);
    for (let n = 1; n < N; n++) { re[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * d); im[n] = (2 / (n * Math.PI)) * (1 - Math.cos(n * Math.PI * d)); }
    return (waves[k] = ctx.createPeriodicWave(re, im));
  }

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = gainOf(st.vol);
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    analyser = ctx.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.6;
    fftData = new Uint8Array(analyser.frequencyBinCount);
    master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function keepAlive() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ignore */ }
    try {
      silentEl = document.createElement('audio'); silentEl.src = silentWav(); silentEl.loop = true; silentEl.setAttribute('playsinline', ''); silentEl.volume = 0.01;
      const pr = silentEl.play(); if (pr && pr.catch) pr.catch(() => {});
    } catch (e) { /* ignore */ }
  }

  function tone(f, t, dur, type, vol, o) {
    o = o || {};
    const osc = ctx.createOscillator(), g = ctx.createGain();
    if (type === 'pulse25') osc.setPeriodicWave(pulse(0.25)); else if (type === 'pulse50') osc.setPeriodicWave(pulse(0.5)); else if (type === 'pulse12') osc.setPeriodicWave(pulse(0.125)); else osc.type = type;
    osc.frequency.setValueAtTime(f, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
    const a = o.attack || 0.005;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a);
    if (o.sustain) { g.gain.setValueAtTime(vol * o.sustain, t + dur * 0.7); }
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.dest || master);
    osc.start(t); osc.stop(t + dur + 0.03);
  }
  function noise(t, dur, vol, hp, lp, dest) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = lp ? 'bandpass' : 'highpass'; f.frequency.value = lp || hp; if (lp) f.Q.value = 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || master);
    src.start(t, Math.random()); src.stop(t + dur + 0.02);
  }
  function kick(t, vol) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.frequency.setValueAtTime(150, t); osc.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + 0.22);
  }
  const snare = (t, vol, soft) => { noise(t, soft ? 0.16 : 0.12, vol, 0, soft ? 2200 : 3200); tone(190, t, 0.07, 'triangle', vol * 0.5, { slide: 110 }); };
  const hat = (t, vol, open) => noise(t, open ? 0.18 : 0.04, vol, 7500);

  const DRUMS = {
    four(s, t) { const k = s % 16; if (k % 4 === 0) kick(t, 0.8); if (k === 4 || k === 12) snare(t, 0.38); if (k % 2 === 0) hat(t, k % 4 === 2 ? 0.2 : 0.09); },
    lofi(s, t) { const k = s % 16; if (k === 0 || k === 10) kick(t, 0.55); if (k === 8) snare(t, 0.25, true); if (k % 2 === 0) hat(t, 0.07); },
    funk(s, t) { const k = s % 16; if (k === 0 || k === 6 || k === 10) kick(t, 0.75); if (k === 4 || k === 12) snare(t, 0.4); if (k % 2 === 0) hat(t, 0.1); if (k === 14) hat(t, 0.16, true); },
    soft(s, t) { const k = s % 16; if (k === 0 || k === 8) kick(t, 0.45); if (k === 12) snare(t, 0.16, true); if (k % 4 === 2) hat(t, 0.05); }
  };

  function playStep(tr, s, t, stepDur) {
    const bar = Math.floor(s / 16) % 8, k = s % 16, half = bar >= 4;
    const [root, ch] = tr.chords[bar];
    const dur = stepDur;
    // drums
    DRUMS[tr.drums](s, t);
    // bass
    if (tr.bassType === 'square-low') {
      const pat = { 0: 0, 3: 0, 6: 12, 8: 0, 10: 7, 12: 0, 14: 10 };
      if (k in pat) tone(hz(root + pat[k]), t, dur * 1.6, 'square', 0.16, { sustain: 0.6 });
    } else if (tr.bassType === 'sine') {
      if (k === 0) tone(hz(root - 12), t, dur * 7, 'sine', 0.42);
      if (k === 8) tone(hz(root - 5), t, dur * 5, 'sine', 0.3);
      if (k === 12) tone(hz(root - 12), t, dur * 3, 'sine', 0.24);
    } else if (tr.drums === 'soft') {
      if (k === 0) tone(hz(root - 12), t, dur * 7, 'triangle', 0.32);
      if (k === 8) tone(hz(root - 5), t, dur * 7, 'triangle', 0.24);
    } else if (k % 2 === 0) tone(hz(root - (k === 14 ? 0 : 12)), t, dur * 1.8, 'triangle', 0.34);
    // pad / electric-piano chords
    if (tr.pad && (k === 0 || (tr.id === 'rain' && (k === 6 || k === 10)))) {
      const tones = ch.slice(0, 4);
      tones.forEach((iv, i) => tone(hz(root + 12 + iv), t + i * 0.012, dur * (k === 0 ? 10 : 4), tr.id === 'rain' ? 'triangle' : 'sine', tr.id === 'rain' ? 0.1 : 0.08, { attack: 0.01 }));
    }
    if (tr.stab && (k === 4 || k === 11)) ch.forEach((iv) => tone(hz(root + 24 + iv), t, dur * 1.1, 'pulse25', 0.05));
    // arpeggio
    if (tr.arp && !half) {
      const tones = [0, ch[1], ch[2], ch[1] + 12];
      tone(hz(root + 24 + tones[k % 4]), t, dur * 0.9, 'pulse12', 0.045);
    }
    // lead (+ harmony in the second half)
    const m = tr.lead[bar][k];
    if (m) {
      const long = tr.leadType === 'bell' ? 9 : tr.leadType === 'sine' ? 5 : 2.2;
      if (tr.leadType === 'bell') {
        tone(hz(m), t, dur * long, 'sine', 0.2); tone(hz(m + 12), t, dur * 3, 'sine', 0.06);
      } else if (tr.leadType === 'sine') {
        tone(hz(m), t, dur * long, 'triangle', 0.17, { attack: 0.02 });
      } else tone(hz(m), t, dur * long, tr.leadType, 0.1, { sustain: 0.55 });
      if (half && tr.harm) tone(hz(m + tr.harm), t, dur * long, tr.leadType === 'bell' ? 'sine' : tr.leadType === 'sine' ? 'sine' : 'pulse12', 0.055);
    }
  }

  function startRain() {
    if (rainNode) return;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.4;
    const g = ctx.createGain(); g.gain.value = 0.0001; g.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 1.2);
    src.connect(f); f.connect(g); g.connect(master); src.start();
    rainNode = { src, g };
  }
  function stopRain() {
    if (!rainNode) return;
    const r = rainNode; rainNode = null;
    r.g.gain.cancelScheduledValues(ctx.currentTime); r.g.gain.setValueAtTime(r.g.gain.value, ctx.currentTime); r.g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    try { r.src.stop(ctx.currentTime + 0.5); } catch (e) { /* ignore */ }
  }

  function tick() {
    if (!st.playing || !ctx) return;
    if (cur().kind !== 'builtin') return;
    const tr = TRACKS[cur().bi], stepDur = 60 / tr.bpm / 4;
    while (st.next < ctx.currentTime + 0.14) {
      const odd = st.step % 2 === 1;
      playStep(tr, st.step, st.next + (odd ? tr.swing * stepDur : 0), stepDur);
      st.next += stepDur;
      st.step++;
      if (st.step >= 128) {
        st.step = 0; st.loop++;
        if (st.loop >= 2) { st.loop = 0; advance(true); return; }
      }
    }
  }

  /* ---- the owner's files / URLs: one <audio> element routed through the same master bus (so the jukebox visuals react) ---- */
  let ua = null, uaSrc = null, uaUrl = null, uaToken = 0, uaPrimed = false, uaSilent = null, sessionInit = false;
  let lastPos = 0, uaSwitching = false;
  function uaEl() {
    if (ua) return ua;
    ua = new Audio(); ua.preload = 'auto'; ua.crossOrigin = 'anonymous'; ua.setAttribute('playsinline', '');
    ua.addEventListener('ended', () => { if (cur().kind !== 'builtin') advance(true); });
    ua.addEventListener('error', () => {
      if (cur().kind === 'builtin' || !ua.getAttribute('src') || ua.src === uaSilent) return;
      st.error = cur().kind === 'url' ? 'Không phát được đường dẫn này (CORS hoặc định dạng không hỗ trợ).' : 'Trình duyệt không phát được bài này.';
      st.playing = false; emit();
    });
    ua.addEventListener('play', () => { if (cur().kind !== 'builtin' && ua.src !== uaSilent) { st.playing = true; st.error = ''; emit(); } });
    ua.addEventListener('pause', () => { if (cur().kind !== 'builtin' && st.playing && !ua.ended && ua.src !== uaSilent && !uaSwitching) { st.playing = false; emit(); } });
    ua.addEventListener('timeupdate', () => { const n = performance.now(); if (n - lastPos > 1000) { lastPos = n; posState(); } });
    return ua;
  }
  function connectUa() {
    if (uaSrc || !ctx || !ua) return;
    try { uaSrc = ctx.createMediaElementSource(ua); uaSrc.connect(master); } catch (e) { /* already connected */ }
  }
  function stopUser() {
    uaToken++;
    if (ua) { uaSwitching = true; try { ua.pause(); } catch (e) { /* ignore */ } uaSwitching = false; }
  }
  async function loadUser(item, play) {
    const my = ++uaToken;
    const el = uaEl();
    uaSwitching = true; try { el.pause(); } catch (e) { /* ignore */ } uaSwitching = false;
    let url = item.url;
    if (item.kind !== 'url') {
      const blob = await window.KuroLib.blobOf(item.id);
      if (my !== uaToken) return;
      if (!blob) { st.error = 'Không đọc được tệp này từ bộ nhớ trình duyệt.'; st.playing = false; emit(); return; }
      url = URL.createObjectURL(blob);
    }
    if (uaUrl) { URL.revokeObjectURL(uaUrl); uaUrl = null; }
    if (item.kind !== 'url') uaUrl = url;
    st.error = '';
    el.src = url;
    connectUa();
    if (play) {
      try { await el.play(); } catch (e) {
        if (my === uaToken) { st.playing = false; st.error = e && e.name === 'NotAllowedError' ? 'Hãy bấm nút phát một lần để cho phép âm thanh.' : 'Trình duyệt không phát được bài này.'; emit(); }
      }
    }
  }
  /* iOS: an <audio> element may only start later (after an async file read) if it was started once inside a tap */
  function prime() {
    if (uaPrimed) return;
    uaPrimed = true;
    const el = uaEl();
    if (!uaSilent) uaSilent = silentWav();
    if (!el.getAttribute('src')) {
      el.src = uaSilent; el.muted = true;
      const done = () => { if (el.src === uaSilent) { uaSwitching = true; el.pause(); uaSwitching = false; el.removeAttribute('src'); } el.muted = false; };
      const pr = el.play();
      if (pr && pr.then) pr.then(done, () => { el.muted = false; }); else done();
    }
  }

  function pos() {
    const it = cur();
    if (it.kind === 'builtin') { const tr = TRACKS[it.bi], sd = 60 / tr.bpm / 4; return (st.loop * 128 + st.step) * sd; }
    return ua && ua.src && ua.src !== uaSilent ? ua.currentTime || 0 : 0;
  }
  function dur() {
    const it = cur();
    if (it.kind === 'builtin') { const tr = TRACKS[it.bi]; return 256 * 60 / tr.bpm / 4; }
    return ua && isFinite(ua.duration) && ua.duration > 0 ? ua.duration : it.dur || 0;
  }

  function pickNext(dir) {
    const n = items.length;
    if (n < 2) return st.track;
    if (st.shuffle) {
      if (dir < 0 && hist.length) { const id = hist.pop(); const k = items.findIndex((x) => x.id === id); if (k >= 0) return k; }
      let j; do { j = Math.floor(Math.random() * n); } while (j === st.track);
      return j;
    }
    return (st.track + dir + n) % n;
  }
  function advance(auto) {
    if (auto && st.repeat === 'one') { select(st.track, true, true, true); return; }
    if (auto && st.repeat === 'off' && !st.shuffle && st.track === items.length - 1) { KuroAudio.pause(); select(0, false); return; }
    select(pickNext(1), true, true);
  }

  function select(i, play, keepGoing, replay) {
    i = ((i % items.length) + items.length) % items.length;
    if (!replay && i !== st.track && st.shuffle) hist.push(curId);
    if (hist.length > 50) hist.shift();
    st.track = i; curId = items[i].id; st.step = 0; st.loop = 0; st.error = ''; save();
    const it = items[i];
    if (it.kind === 'builtin') {
      stopUser();
      if (TRACKS[it.bi].rain && st.playing) startRain(); else stopRain();
      if (play) KuroAudio.play(keepGoing); else emit();
    } else {
      if (timer != null) { clearInterval(timer); timer = null; }
      if (ctx) stopRain();
      if (play) {
        if (!ensure()) return;
        st.playing = true; if (!silentEl) keepAlive();
        master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(gainOf(st.vol), ctx.currentTime, 0.03);
        loadUser(it, true); emit();
      } else {
        st.playing = false; loadUser(it, false); emit();
      }
    }
  }

  /* ---- lock screen / media keys ---- */
  function posState() {
    try {
      const d = dur();
      if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && d > 0) navigator.mediaSession.setPositionState({ duration: d, playbackRate: 1, position: Math.min(d, pos()) });
    } catch (e) { /* ignore */ }
  }
  function session() {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    const ms = navigator.mediaSession, it = cur();
    try {
      ms.metadata = new MediaMetadata({
        title: it.name, artist: it.artist || (it.kind === 'builtin' ? 'Kuro Radio' : 'Kuro PC World'), album: it.album || 'Kuro PC World',
        artwork: it.art ? [{ src: it.art, sizes: '160x160', type: 'image/jpeg' }] : [{ src: new URL('assets/favicon.svg', location.href).href, sizes: '512x512', type: 'image/svg+xml' }]
      });
      ms.playbackState = st.playing ? 'playing' : 'paused';
    } catch (e) { /* ignore */ }
    if (!sessionInit) {
      sessionInit = true;
      const on = (a, f) => { try { ms.setActionHandler(a, f); } catch (e) { /* unsupported action */ } };
      on('play', () => KuroAudio.play(true));
      on('pause', () => KuroAudio.pause());
      on('previoustrack', () => KuroAudio.prev());
      on('nexttrack', () => KuroAudio.next());
      on('seekto', (d) => { if (d && typeof d.seekTime === 'number') KuroAudio.seek(d.seekTime); });
      on('seekbackward', (d) => KuroAudio.seek(pos() - ((d && d.seekOffset) || 10)));
      on('seekforward', (d) => KuroAudio.seek(pos() + ((d && d.seekOffset) || 10)));
    }
  }

  /* [freq, startOffset, dur, wave, gain, opts] - short procedural cues for the shop game */
  const GAME_SFX = {
    coin: [[988, 0, 0.07, 'square', 0.34], [1319, 0.07, 0.22, 'square', 0.34]],
    success: [[523, 0, 0.1, 'pulse25', 0.34], [659, 0.09, 0.1, 'pulse25', 0.34], [784, 0.18, 0.1, 'pulse25', 0.34], [1047, 0.27, 0.3, 'pulse25', 0.38]],
    fail: [[330, 0, 0.14, 'sawtooth', 0.25], [247, 0.13, 0.16, 'sawtooth', 0.25], [196, 0.27, 0.3, 'sawtooth', 0.25]],
    bell: [[1568, 0, 0.5, 'sine', 0.4], [2093, 0.01, 0.4, 'sine', 0.22], [1568, 0.28, 0.5, 'sine', 0.3]],
    click: [[880, 0, 0.04, 'square', 0.22]],
    tick: [[1200, 0, 0.03, 'square', 0.14]],
    error: [[200, 0, 0.12, 'square', 0.3], [160, 0.1, 0.16, 'square', 0.3]],
    levelup: [[523, 0, 0.08, 'pulse50', 0.36], [659, 0.08, 0.08, 'pulse50', 0.36], [784, 0.16, 0.08, 'pulse50', 0.36], [1047, 0.24, 0.08, 'pulse50', 0.36], [1319, 0.32, 0.36, 'pulse50', 0.4]],
    buy: [[659, 0, 0.07, 'square', 0.3], [880, 0.07, 0.07, 'square', 0.3], [1318, 0.14, 0.2, 'square', 0.3]],
    warn: [[440, 0, 0.1, 'triangle', 0.4], [440, 0.16, 0.1, 'triangle', 0.4]],
    wipe: [[700, 0, 0.05, 'triangle', 0.3, { slide: 1100 }]]
  };
  const KuroAudio = {
    get tracks() { return items; },
    list() { return items; },
    state() {
      const it = cur();
      return { track: st.track, id: it.id, kind: it.kind, playing: st.playing, volume: st.vol, name: it.name, vibe: it.vibe, artist: it.artist, art: it.art, shuffle: st.shuffle, repeat: st.repeat, error: st.error };
    },
    position() { return pos(); },
    duration() { return dur(); },
    seekable() { return cur().kind !== 'builtin'; },
    seek(sec) {
      if (cur().kind === 'builtin' || !ua || !ua.src) return;
      const d = dur();
      ua.currentTime = Math.max(0, d ? Math.min(d - 0.05, sec) : sec);
      posState();
    },
    onChange(f) { listeners.push(f); return () => { const i = listeners.indexOf(f); if (i >= 0) listeners.splice(i, 1); }; },
    unlock() { const c = ensure(); prime(); return c; },
    isPlaying() { return st.playing; },
    setShuffle(v) { st.shuffle = !!v; hist = []; save(); emit(); },
    setRepeat(v) { st.repeat = v === 'one' || v === 'off' ? v : 'all'; save(); emit(); },
    move(id, delta) {
      const i = items.findIndex((x) => x.id === id), j = i + delta;
      if (i < 0 || j < 0 || j >= items.length) return;
      const t = items[i]; items[i] = items[j]; items[j] = t;
      order = items.map((x) => x.id); saveOrder();
      st.track = items.findIndex((x) => x.id === curId);
      emit();
    },
    async addFiles(files, onProg) {
      KuroAudio.unlock();
      const res = { added: [], errors: [] };
      const arr = Array.from(files || []);
      for (let i = 0; i < arr.length; i++) {
        const f = arr[i];
        if (onProg) onProg(i, f);
        try { res.added.push(await window.KuroLib.add(f)); } catch (e) { res.errors.push(e.vn || ('Không thêm được "' + f.name + '".')); if (e.quota) break; }
      }
      return res;
    },
    async addUrl(u) { KuroAudio.unlock(); return window.KuroLib.addUrl(u); },
    rename(id, title) { return window.KuroLib.rename(id, title); },
    async remove(id) {
      if (curId === id) {
        stopUser(); st.playing = false;
        if (timer != null) { clearInterval(timer); timer = null; }
        curId = TRACKS[0].id; st.error = '';
      }
      order = order.filter((x) => x !== id);
      await window.KuroLib.remove(id);
      save(); saveOrder();
    },
    play(keepGoing) {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      prime();
      if (!silentEl) keepAlive();
      master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(gainOf(st.vol), ctx.currentTime, 0.03);
      const it = cur();
      if (it.kind !== 'builtin') {
        st.playing = true; st.error = '';
        if (ua && ua.getAttribute('src') && ua.src !== uaSilent && !ua.error) { const pr = ua.play(); if (pr && pr.catch) pr.catch(() => { st.playing = false; emit(); }); } else loadUser(it, true);
        emit(); return;
      }
      if (!st.playing || !keepGoing) st.next = ctx.currentTime + 0.06;
      st.playing = true;
      if (timer == null) timer = setInterval(tick, 25);
      if (TRACKS[it.bi].rain) startRain(); else stopRain();
      tick(); emit();
    },
    pause() {
      st.playing = false;
      if (timer != null) { clearInterval(timer); timer = null; }
      if (ctx) stopRain();
      if (ua) { uaSwitching = true; try { ua.pause(); } catch (e) { /* ignore */ } uaSwitching = false; }
      emit();
    },
    toggle() { if (st.playing) this.pause(); else this.play(); },
    next() { select(pickNext(1), true); },
    prev() {
      if (cur().kind !== 'builtin' && ua && ua.currentTime > 3) { ua.currentTime = 0; return; }
      select(pickNext(-1), true);
    },
    select(i, play) { select(i, play !== false); },
    selectId(id, play) { const i = items.findIndex((x) => x.id === id); if (i >= 0) select(i, play !== false); },
    setVolume(v) {
      st.vol = Math.max(0, Math.min(1, v)); save();
      if (master) master.gain.setTargetAtTime(gainOf(st.vol), ctx.currentTime, 0.03);
      emit();
    },
    levels() {
      if (!st.playing || !analyser) return null;
      analyser.getByteFrequencyData(fftData);
      const edges = [1, 3, 6, 10, 16, 26, 44, 80];
      for (let b = 0; b < 7; b++) {
        let sum = 0; for (let i = edges[b]; i < edges[b + 1]; i++) sum += fftData[i];
        const v = Math.min(1, sum / (edges[b + 1] - edges[b]) / 190);
        smooth[b] += (v - smooth[b]) * 0.4;
      }
      return smooth;
    },
    isMuted() { return muted; },
    setMuted(m) {
      muted = !!m;
      try { localStorage.setItem('kuro-mute', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (master) master.gain.setTargetAtTime(gainOf(st.vol), ctx.currentTime, 0.03);
      emit();
    },
    sfx: {
      play(name) {
        const seq = GAME_SFX[name];
        if (!seq || !ensure()) return;
        const vol = sfxVol() * 0.55; if (!vol) return;
        const t = ctx.currentTime;
        seq.forEach((n) => tone(n[0], t + n[1], n[2], n[3] || 'square', vol * (n[4] || 0.3), Object.assign({ dest: comp }, n[5] || {})));
        if (name === 'bell' || name === 'coin') noise(t, 0.04, vol * 0.04, 6000, 0, comp);
      },
      /* list: [[offsetSec, durSec, freqHz?]]; returns the total length in seconds (0 when audio is unavailable) */
      beeps(list, o) {
        o = o || {};
        if (!ensure()) return 0;
        const vol = sfxVol() * (o.vol || 0.6);
        const t0 = ctx.currentTime + 0.04;
        let end = 0;
        const wave = o.wave || 'piezo';
        const freq = o.freq || 896;
        list.forEach((e) => {
          if (!vol) return;
          const st = t0 + e[0];
          const dur = e[1];
          const f = e[2] || freq;
          if (wave === 'mac' || o.type === 'triangle') {
            tone(f, st, dur, o.type || 'triangle', vol * 0.35, { dest: comp, attack: 0.008 });
          } else {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            const filt = ctx.createBiquadFilter();
            filt.type = 'bandpass';
            filt.frequency.value = Math.min(3600, Math.max(1800, f * 2.8));
            filt.Q.value = 4.5;
            osc.setPeriodicWave(pulse(0.22));
            osc.frequency.setValueAtTime(f, st);
            g.gain.setValueAtTime(0.0001, st);
            g.gain.linearRampToValueAtTime(vol * 0.42, st + 0.003);
            g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
            const buzz = ctx.createOscillator();
            const bg = ctx.createGain();
            buzz.type = 'sawtooth';
            buzz.frequency.setValueAtTime(f * 0.03, st);
            bg.gain.setValueAtTime(0.0001, st);
            bg.gain.linearRampToValueAtTime(vol * 0.06, st + 0.002);
            bg.gain.exponentialRampToValueAtTime(0.0001, st + dur * 0.9);
            osc.connect(filt);
            filt.connect(g);
            buzz.connect(bg);
            g.connect(comp);
            bg.connect(comp);
            osc.start(st);
            buzz.start(st);
            osc.stop(st + dur + 0.02);
            buzz.stop(st + dur + 0.02);
          }
          end = Math.max(end, e[0] + e[1]);
        });
        return end;
      },
      meow() {
        if (!ensure()) return;
        const t = ctx.currentTime, vol = sfxVol() * 0.9; if (!vol) return;
        const osc = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(520, t); osc.frequency.linearRampToValueAtTime(880, t + 0.12); osc.frequency.exponentialRampToValueAtTime(380, t + 0.45);
        f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1800, t + 0.15); f.frequency.linearRampToValueAtTime(800, t + 0.45);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        osc.connect(f); f.connect(g); g.connect(comp); osc.start(t); osc.stop(t + 0.55);
      },
      blip(kind) {
        if (!ensure()) return;
        const t = ctx.currentTime, vol = sfxVol() * 0.5; if (!vol) return;
        const seqs = { happy: [660, 880, 1100], shy: [880, 740], pout: [330, 260], surprise: [440, 990], tap: [760] };
        (seqs[kind] || seqs.tap).forEach((f, i) => tone(f, t + i * 0.07, 0.1, 'square', vol * 0.3, { dest: comp }));
      }
    }
  };
  function reloadFromStorage() {
    try {
      const sv = JSON.parse(localStorage.getItem(LS) || 'null');
      if (sv) {
        if (typeof sv.track === 'string') curId = sv.track;
        if (typeof sv.vol === 'number') st.vol = Math.max(0, Math.min(1, sv.vol));
        st.shuffle = !!sv.shuffle;
        if (sv.repeat === 'one' || sv.repeat === 'off' || sv.repeat === 'all') st.repeat = sv.repeat;
      }
      const od = JSON.parse(localStorage.getItem(LS + '-order') || 'null');
      order = Array.isArray(od) ? od.filter((x) => typeof x === 'string') : [];
      muted = localStorage.getItem('kuro-mute') === '1';
    } catch (e) { /* ignore */ }
    rebuild();
    emit();
  }
  KuroAudio.reloadFromStorage = reloadFromStorage;
  rebuild();
  if (window.KuroLib) window.KuroLib.onChange(() => { rebuild(); emit(); });
  window.KuroAudio = KuroAudio;

})();
