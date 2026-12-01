// ===== BACKGROUND MUSIC (admin / projector only) =====
// Original "zombie march" generated live with WebAudio (no file, no copyright issue).
// Or set GAME_CONFIG.musicFile = 'audio/my-song.mp3' to loop your own file instead.
(function () {
  const A = window.U.audio;
  const cfg = window.GAME_CONFIG || {};
  const M = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  M.enabled = store.get('eg-music-on', true);
  M.volume = store.get('eg-music-vol', 0.5);
  M.level = 0; // 0 = lobby (soft), 1 = game, 2 = rush (last minutes / raid)
  let ctx = null, out = null, timer = null, step = 0, nextTime = 0, running = false, duck = 1, file = null;

  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // 4-bar loop in D minor: Dm - Bb - Gm - A
  const BARS = [
    { bass: 50, chord: [62, 65, 69] },
    { bass: 46, chord: [58, 62, 65] },
    { bass: 43, chord: [55, 58, 62] },
    { bass: 45, chord: [57, 61, 64] },
  ];
  const BASS_STEPS = { 0: 0, 3: 0, 6: 0, 8: 12, 11: 0, 14: 7 }; // step -> interval
  const HOOK = { 0: 74, 4: 77, 6: 76, 8: 74, 12: 69 }; // spooky little motif on bars 1 & 3

  function voice(freq, t, dur, type, vol, cutoff) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = freq;
    f.type = 'lowpass'; f.frequency.value = cutoff || 2000;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function kick(t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.32);
  }
  const snare = (t) => { A.noise({ when: t - ctx.currentTime, dur: 0.16, type: 'highpass', freq: 1500, vol: 0.35, out }); voice(190, t, 0.08, 'triangle', 0.25, 3000); };
  const hat = (t, v) => A.noise({ when: t - ctx.currentTime, dur: 0.04, type: 'highpass', freq: 7000, vol: v, out });

  function playStep(s, t) {
    const bar = BARS[Math.floor(s / 16) % 4], i = s % 16, L = M.level;
    const sp = 60 / tempo() / 4;
    // drums
    if (L >= 1 && (i === 0 || i === 8 || (L >= 2 && i === 10))) kick(t);
    if (L >= 1 && (i === 4 || i === 12)) snare(t);
    if (i % 2 === 0 || L >= 2) hat(t, i % 4 === 0 ? 0.12 : 0.07);
    // bass
    if (BASS_STEPS[i] !== undefined) voice(hz(bar.bass - 12 + BASS_STEPS[i]), t, sp * 2.5, 'sawtooth', 0.22, 500);
    // organ stab on the first beat of the bar
    if (i === 0 && L >= 1) bar.chord.forEach((m) => voice(hz(m), t, sp * 3, 'square', 0.035, 1800));
    // arpeggio
    if (i % 2 === 0 || L >= 2) {
      const m = bar.chord[(i / (L >= 2 ? 1 : 2)) % 3 | 0] + 12;
      voice(hz(m), t, sp * 1.5, 'triangle', L === 0 ? 0.05 : 0.07, 3000);
    }
    // hook
    const b = Math.floor(s / 16) % 4;
    if (L >= 1 && (b === 0 || b === 2) && HOOK[i]) voice(hz(HOOK[i]), t, sp * 3.5, 'sawtooth', 0.06, 1600);
  }
  const tempo = () => (M.level >= 2 ? 132 : 112);

  function schedule() {
    const sp = 60 / tempo() / 4;
    while (nextTime < ctx.currentTime + 0.15) { playStep(step, nextTime); nextTime += sp; step = (step + 1) % 64; }
  }
  function applyGain() {
    const v = M.enabled ? M.volume * duck : 0;
    if (file) file.volume = Math.min(1, v);
    if (out) out.gain.setTargetAtTime(v * 0.6, ctx.currentTime, 0.3);
  }

  M.start = () => {
    if (running || !M.enabled) return;
    ctx = A.ctx(); if (!ctx) return;
    running = true;
    if (cfg.musicFile) {
      file = file || Object.assign(new Audio(cfg.musicFile), { loop: true });
      applyGain(); file.play().catch(() => { running = false; });
      return;
    }
    out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    applyGain();
    step = 0; nextTime = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 25);
  };
  M.stop = () => {
    running = false;
    clearInterval(timer); timer = null;
    if (file) file.pause();
    if (out) { const o = out; o.gain.setTargetAtTime(0, ctx.currentTime, 0.2); setTimeout(() => o.disconnect(), 800); out = null; }
  };
  M.setLevel = (l) => { M.level = l; };
  M.setDuck = (d) => { if (d !== duck) { duck = d; applyGain(); } };
  M.setVolume = (v) => { M.volume = v; store.set('eg-music-vol', v); applyGain(); };
  M.toggle = () => {
    M.enabled = !M.enabled; store.set('eg-music-on', M.enabled);
    if (M.enabled) M.start(); else M.stop();
    return M.enabled;
  };
  M.isRunning = () => running;
  window.Music = M;
})();
