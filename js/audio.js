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
  const st = { track: 0, playing: false, vol: 0.6, step: 0, loop: 0, next: 0 };
  let timer = null;
  const listeners = [];
  const smooth = new Array(7).fill(0);

  try {
    const sv = JSON.parse(localStorage.getItem(LS) || 'null');
    if (sv) {
      const i = TRACKS.findIndex((t) => t.id === sv.track);
      if (i >= 0) st.track = i;
      if (typeof sv.vol === 'number') st.vol = Math.max(0, Math.min(1, sv.vol));
    }
  } catch (e) { /* ignore */ }
  function save() { try { localStorage.setItem(LS, JSON.stringify({ track: TRACKS[st.track].id, vol: st.vol })); } catch (e) { /* ignore */ } }
  const emit = () => listeners.forEach((f) => f(KuroAudio.state()));
  let muted = false;
  try { muted = localStorage.getItem('kuro-mute') === '1'; } catch (e) { /* ignore */ }
  const gainOf = (v) => (muted ? 0 : v * v * 0.7);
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
    const tr = TRACKS[st.track], stepDur = 60 / tr.bpm / 4;
    while (st.next < ctx.currentTime + 0.14) {
      const odd = st.step % 2 === 1;
      playStep(tr, st.step, st.next + (odd ? tr.swing * stepDur : 0), stepDur);
      st.next += stepDur;
      st.step++;
      if (st.step >= 128) {
        st.step = 0; st.loop++;
        if (st.loop >= 2) { st.loop = 0; select((st.track + 1) % TRACKS.length, true, true); return; }
      }
    }
  }

  function select(i, play, keepGoing) {
    i = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length;
    st.track = i; st.step = 0; st.loop = 0; save();
    if (TRACKS[i].rain && st.playing) startRain(); else stopRain();
    if (play) KuroAudio.play(keepGoing); else emit();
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
    tracks: TRACKS.map((t) => ({ id: t.id, name: t.name, vibe: t.vibe })),
    state() { return { track: st.track, playing: st.playing, volume: st.vol, name: TRACKS[st.track].name, vibe: TRACKS[st.track].vibe }; },
    onChange(f) { listeners.push(f); return () => { const i = listeners.indexOf(f); if (i >= 0) listeners.splice(i, 1); }; },
    unlock() { return ensure(); },
    isPlaying() { return st.playing; },
    play(keepGoing) {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      if (!silentEl) keepAlive();
      if (!st.playing || !keepGoing) st.next = ctx.currentTime + 0.06;
      st.playing = true;
      if (timer == null) timer = setInterval(tick, 25);
      if (TRACKS[st.track].rain) startRain(); else stopRain();
      master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(gainOf(st.vol), ctx.currentTime, 0.03);
      tick(); emit();
    },
    pause() {
      st.playing = false;
      if (timer != null) { clearInterval(timer); timer = null; }
      if (ctx) stopRain();
      emit();
    },
    toggle() { if (st.playing) this.pause(); else this.play(); },
    next() { select(st.track + 1, st.playing || true); },
    prev() { select(st.track - 1, st.playing || true); },
    select(i, play) { select(i, play !== false); },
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
        const t = ctx.currentTime + 0.04;
        let end = 0;
        list.forEach((e) => {
          if (vol) tone(e[2] || o.freq || 1000, t + e[0], e[1], o.type || 'square', vol * 0.3, { dest: comp, attack: 0.004 });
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
  window.KuroAudio = KuroAudio;

})();
