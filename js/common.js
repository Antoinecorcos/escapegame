// Shared helpers for player (index.html) and admin (admin.html)
(function () {
  const C = window.CONTENT;
  const S = window.Sync;
  const U = {};

  U.$ = (sel, root = document) => root.querySelector(sel);
  U.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  U.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.html = (str) => { const t = document.createElement('template'); t.innerHTML = str.trim(); return t.content.firstElementChild; };
  U.fmt = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  U.norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

  // seeded random
  U.seed = (str) => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h >>> 0; };
  U.rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  U.shuffle = (arr, rand = Math.random) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- team / players ----------
  U.TEAMS = ['red', 'blue'];
  U.other = (t) => (t === 'red' ? 'blue' : 'red');
  U.players = (teamState) => {
    const p = (teamState && teamState.players) || {};
    return Object.keys(p).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1))).map((k) => ({ pkey: k, ...p[k] }));
  };
  U.stageOf = (teamState) => (teamState && teamState.stage) || 0;
  U.NSTAGES = C.stages.length;

  // ---------- art ----------
  U.zombie = (size = 80, opts = {}) => {
    const skin = opts.skin || '#8fc657';
    const general = opts.general, boss = opts.boss;
    return `<svg class="zombie" width="${size}" height="${size * 1.1}" viewBox="0 0 100 110" aria-hidden="true">
      ${boss ? '<path d="M9 46 Q5 98 27 102 L73 102 Q95 98 91 46 Q50 26 9 46 Z" fill="#f0c95a" stroke="#b58a24" stroke-width="2"/>' : ''}
      <circle cx="50" cy="66" r="33" fill="${skin}" stroke="#2d4a1a" stroke-width="3"/>
      ${boss ? '<path d="M18 50 Q22 38 50 40 Q78 38 82 50 Q76 46 66 50 Q50 44 30 52 Q22 50 18 56 Z" fill="#f0c95a" stroke="#b58a24" stroke-width="1.5"/><circle cx="17" cy="74" r="3" fill="#fff" stroke="#bbb"/><circle cx="83" cy="74" r="3" fill="#fff" stroke="#bbb"/>' : ''}
      <path d="M31 56 l10 10 M41 56 l-10 10" stroke="#2d1a1a" stroke-width="4" stroke-linecap="round"/>
      <circle cx="64" cy="61" r="8" fill="#fff" stroke="#2d1a1a" stroke-width="2"/><circle cx="66" cy="63" r="3.2" fill="#c62828"/>
      <path d="M36 82 q14 8 28 0" fill="none" stroke="${boss ? '#c2185b' : '#2d1a1a'}" stroke-width="${boss ? 4 : 3}" stroke-linecap="round"/>
      <path d="M41 82 v6 M50 85 v6 M59 82 v6" stroke="#2d1a1a" stroke-width="2"/>
      <circle cx="76" cy="77" r="3" fill="#6b9a3a"/><circle cx="30" cy="80" r="2" fill="#6b9a3a"/>
      <path d="M24 42 L29 ${general ? 2 : 10} L71 ${general ? 2 : 10} L76 42 Z" fill="#1f2a5a" stroke="#0e1530" stroke-width="2"/>
      <path d="M28 ${general ? 8 : 15} L72 ${general ? 8 : 15}" stroke="#c62828" stroke-width="7"/>
      ${general ? '<path d="M31 22 L69 22 M32 28 L68 28" stroke="#f2c94c" stroke-width="2.5"/>' : ''}
      <circle cx="50" cy="31" r="5" fill="#f2c94c" stroke="#a07c1a" stroke-width="1.5"/>
      <ellipse cx="50" cy="43" rx="31" ry="6" fill="#111"/>
    </svg>`;
  };

  // ---------- audio ----------
  const A = (U.audio = {});
  let ctx = null;
  A.ctx = () => {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  document.addEventListener('pointerdown', () => A.ctx(), { once: false, passive: true });
  A.tone = (freq, dur = 0.4, wave = 'sawtooth', when = 0, vol = 0.18) => {
    const c = A.ctx(); if (!c) return;
    const t = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = wave; o.frequency.value = freq;
    f.type = 'lowpass'; f.frequency.value = wave === 'sine' ? 4000 : 1800;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.setValueAtTime(vol, t + Math.max(0.05, dur - 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.05);
  };
  A.jingle = () => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => A.tone(f, i === 3 ? 0.6 : 0.16, 'sawtooth', i * 0.13, 0.14)); };
  A.groan = () => {
    const c = A.ctx(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(60, t + 1.1);
    f.type = 'lowpass'; f.frequency.value = 500;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(f); f.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 1.3);
  };
  // ---- noise-based sound effects ----
  let noiseBuf = null;
  A.noiseBuf = () => {
    const c = A.ctx(); if (!c) return null;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  };
  // filtered noise burst: {when, dur, vol, type, freq, to (freq sweep), q, out}
  A.noise = (o = {}) => {
    const c = A.ctx(); if (!c) return;
    const t = c.currentTime + (o.when || 0), dur = o.dur || 0.2;
    const src = c.createBufferSource(); src.buffer = A.noiseBuf(); src.loop = true;
    const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.freq || 1000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t + Math.min(0.02 + (o.attack || 0), dur / 2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.out || c.destination);
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
  };
  A.whoosh = () => A.noise({ dur: 0.9, freq: 300, to: 3000, q: 2, vol: 0.25, attack: 0.3 });
  A.cheer = () => {
    for (let i = 0; i < 6; i++) A.noise({ when: i * 0.12, dur: 1.4 - i * 0.1, freq: 900 + Math.random() * 1600, q: 0.8, vol: 0.12, attack: 0.15 });
    [0, 0.25, 0.5, 0.8, 1.1].forEach((w) => A.noise({ when: w + Math.random() * 0.1, dur: 0.05, type: 'highpass', freq: 2000, vol: 0.18 })); // claps
  };
  A.drumroll = (dur = 1.6) => {
    const n = Math.floor(dur / 0.05);
    for (let i = 0; i < n; i++) A.noise({ when: i * 0.05, dur: 0.06, type: 'highpass', freq: 1200, vol: 0.05 + (i / n) * 0.2 });
    A.noise({ when: dur, dur: 1.2, type: 'highpass', freq: 3000, vol: 0.3 }); // crash
    A.tone(70, 0.4, 'sine', dur, 0.4);
  };
  A.siren = (dur = 3) => {
    const c = A.ctx(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'square';
    for (let k = 0; k < dur / 0.5; k++) o.frequency.setValueAtTime(k % 2 ? 660 : 880, t + k * 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.1);
    g.gain.setValueAtTime(0.07, t + dur - 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2500;
    o.connect(f); f.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  };
  A.pop = () => { A.tone(600, 0.08, 'sine', 0, 0.2); A.tone(900, 0.1, 'sine', 0.06, 0.2); };
  A.tick = (strong) => A.noise({ dur: 0.04, type: 'highpass', freq: strong ? 2500 : 4000, vol: strong ? 0.35 : 0.2 });
  A.victory = () => {
    [[523.25, 0], [659.25, 0.15], [783.99, 0.3], [1046.5, 0.45], [783.99, 0.75], [1046.5, 0.9]].forEach(([f, w], i) => A.tone(f, i > 4 ? 1 : 0.18, 'sawtooth', w, 0.14));
    A.cheer();
  };
  A.splat = (good = true) => A.tone(good ? 900 : 120, good ? 0.08 : 0.3, good ? 'square' : 'sawtooth', 0, 0.12);

  // plays a melody given as lines of [note, beats]; returns each line's start time (seconds)
  const NF = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25 };
  A.melody = (lines, beat = 0.32) => {
    const starts = []; let t = 0.2;
    lines.forEach((line) => {
      starts.push(t);
      line.forEach(([n, b]) => {
        A.tone(NF[n], b * beat * 0.9, 'square', t, 0.1);
        A.tone(NF[n] / 2, b * beat * 0.9, 'triangle', t, 0.12);
        t += b * beat;
      });
    });
    starts.push(t);
    return starts;
  };

  // ---------- game actions ----------
  const G = (U.game = {});
  G.lock = async (team, secs, reason) => {
    await S.transaction(`teams/${team}/lockUntil`, (cur) => Math.max(cur || 0, S.now()) + secs * 1000);
    await S.set(`teams/${team}/lockReason`, reason || 'The kepi zombies caught you!');
  };
  G.advance = async (team, from) => {
    const r = await S.transaction(`teams/${team}/stage`, (cur) => ((cur || 0) === from ? from + 1 : undefined));
    if (r.committed && from + 1 >= U.NSTAGES) {
      await S.transaction(`teams/${team}/finishedAt`, (cur) => (cur ? undefined : S.now()));
    }
    return r.committed;
  };
  G.useHint = async (team, stage) => {
    const r = await S.transaction(`teams/${team}/tokens`, (cur) => ((cur || 0) > 0 ? cur - 1 : undefined));
    if (!r.committed) await G.lock(team, 30, 'You paid for a hint with 30 seconds of zombie attack!');
    await S.transaction(`teams/${team}/hints/h${stage}`, (cur) => Math.min((cur || 0) + 1, 9));
  };
  G.addToken = (team, n = 1) => S.transaction(`teams/${team}/tokens`, (cur) => Math.max(0, (cur || 0) + n));
  // duel result: winner gets a hint token, loser gets a zombie attack
  G.applyDuel = async (winner, penalty) => {
    const r = await S.transaction('event/applied', (cur) => (cur ? undefined : true));
    if (!r.committed) return;
    await S.update('event', { winner: winner || 'draw', phase: 'done', doneAt: S.now() });
    if (winner === 'red' || winner === 'blue') {
      await G.addToken(winner, 1);
      await G.lock(U.other(winner), penalty, 'You lost the duel! The horde is on you.');
    }
  };

  window.U = U;
})();
