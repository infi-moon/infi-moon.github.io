// Every sound and song is made here with the Web Audio API. No audio files.
const Sound = (() => {
  let c, fxBus, muBus, room, noise; const last = {}, has = k => { try { return localStorage.getItem(k) === '1'; } catch { return false; } }, set = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch {} };
  let quiet = has('infi-mute'), still = has('infi-nomusic');
  const rand = (a, b) => a + Math.random() * (b - a);

  function rig(ctx) {
    c = ctx; const squash = c.createDynamicsCompressor(), warm = c.createBiquadFilter(); squash.threshold.value = -16; squash.ratio.value = 5; squash.release.value = .12; warm.type = 'lowpass'; warm.frequency.value = 9500; squash.connect(warm); warm.connect(c.destination);
    fxBus = c.createGain(); muBus = c.createGain(); fxBus.gain.value = quiet ? 0 : .5; muBus.gain.value = quiet || still ? 0 : .09; { const k = c.createDynamicsCompressor(); fxBus.connect(k); k.connect(c.destination); } muBus.connect(squash);
    noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * .9, c.sampleRate); for (let k = 0; k < 2; k++) { const b = ir.getChannelData(k); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * (1 - i / b.length) ** 3.2; }
    const verb = c.createConvolver(); verb.buffer = ir; room = c.createGain(); room.gain.value = .22; room.connect(verb); verb.connect(squash);
  }
  function wake() { if (!c) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; rig(new A()); } if (c.state === 'suspended') c.resume().catch(() => {}); }

  // one building block: an oscillator or noise, through a moving filter, with a soft start and a curved fade
  function v(o) {
    const t = o.at ?? c.currentTime + (o.wait || 0), d = o.d, g = c.createGain(), f = c.createBiquadFilter(), a = o.a ?? .003, bus = o.bus || fxBus, p = o.bend === false ? 1 : rand(.97, 1.03);
    let s; if (o.w) { s = c.createOscillator(); s.type = o.w; const q = o.f.map(k => Math.max(18, k * p)); s.frequency.setValueAtTime(q[0], t); q.slice(1).forEach((k, i) => s.frequency.exponentialRampToValueAtTime(k, t + d * (i + 1) / (q.length - 1))); if (o.det) s.detune.value = o.det; if (o.fm) { const m = c.createOscillator(), mg = c.createGain(); m.frequency.value = o.fm[0]; mg.gain.setValueAtTime(o.fm[1], t); mg.gain.exponentialRampToValueAtTime(1, t + d); m.connect(mg); mg.connect(s.frequency); m.start(t); m.stop(t + d + .05); } } else { s = c.createBufferSource(); s.buffer = noise; s.loop = true; }
    f.type = o.ft || 'lowpass'; f.Q.value = o.q ?? .7; const lp = o.lp || [12000]; f.frequency.setValueAtTime(lp[0], t); if (lp[1]) f.frequency.exponentialRampToValueAtTime(lp[1], t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.v, t + a); if (o.hold) g.gain.setValueAtTime(o.v, t + a + o.hold); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(d, a + (o.hold || 0) + .02));
    s.connect(f); f.connect(g); g.connect(bus); if (o.wet) { const w = c.createGain(); w.gain.value = o.wet * (bus === muBus ? (quiet || still ? 0 : .09) : 1); g.connect(w); w.connect(room); }
    if (o.w) s.start(t); else s.start(t, Math.random()); s.stop(t + d + .06);
  }
  // ---------- sound effects ----------
  const env = (v, t, dur) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(fxBus); return g; };
  function tone(type, f0, f1, dur, v = .2, wait = 0) { const t = c.currentTime + wait, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); o.connect(env(v, t, dur)); o.start(t); o.stop(t + dur + .02); }
  function hiss(f0, f1, dur, v = .2, q = 1, type = 'lowpass', wait = 0) { const t = c.currentTime + wait, s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); s.connect(f); f.connect(env(v, t, dur)); s.start(t, Math.random()); s.stop(t + dur + .02); }
  const FX = {
    jump: () => tone('square', 190, 430, .13, .09), jump2: () => { tone('square', 300, 680, .13, .09); hiss(900, 3000, .12, .06, 1, 'bandpass'); },
    bounce: () => tone('triangle', 130, 620, .26, .3), crack: () => hiss(1500, 220, .22, .25),
    gun0: () => { tone('square', 1150, 260, .11, .13); tone('sine', 2100, 500, .08, .1); },
    gun1: () => { tone('sawtooth', 820, 170, .08, .12); hiss(5200, 1400, .05, .1, 2, 'bandpass'); },
    gun2: () => { tone('square', 430, 120, .05, .09); hiss(3200, 700, .05, .11); },
    gun3: () => { hiss(4200, 160, .32, .5); tone('sawtooth', 210, 42, .26, .28); tone('square', 620, 880, .05, .05, .3); },
    gun4: () => { tone('sawtooth', 2600, 75, .38, .17); tone('sine', 3600, 900, .3, .13); hiss(7000, 600, .2, .16, 3, 'bandpass'); },
    gun5: () => { for (let i = 0; i < 4; i++) hiss(700 + i * 150, 2700, .22, .13, 2, 'bandpass', i * .035); tone('square', 170, 90, .12, .1); },
    gun6: () => { tone('sine', 55, 175, .5, .5); tone('sawtooth', 900, 60, .42, .1); },
    wing: () => { hiss(700, 3200, .22, .16, 1, 'bandpass'); tone('triangle', 260, 520, .16, .12); }, hook: () => { hiss(5200, 1800, .07, .2, 4, 'bandpass'); tone('square', 340, 1150, .16, .09); },
    saw: () => { tone('sawtooth', 900, 1500, .16, .09); hiss(6000, 3000, .12, .14, 4, 'bandpass'); }, fire: () => hiss(1400, 380, .1, .2, 1, 'bandpass'), storm: () => { hiss(7000, 2400, .09, .24, 2, 'bandpass'); tone('sawtooth', 1900, 260, .08, .1); }, ice: () => { tone('triangle', 2600, 1700, .06, .1); hiss(8000, 4000, .04, .08, 3, 'bandpass'); },
    glaive: () => { tone('triangle', 520, 1250, .2, .18); hiss(2500, 5200, .18, .1, 3, 'bandpass'); }, lob: () => { tone('sine', 260, 90, .16, .4); hiss(900, 250, .1, .22); }, hydra: () => { tone('square', 620, 160, .09, .1); tone('square', 780, 210, .08, .07, .015); hiss(3600, 900, .06, .12); },
    sky: () => { tone('square', 1500, 2100, .07, .08); tone('square', 2100, 2800, .07, .08, .08); }, prism: () => tone('sawtooth', 660, 640, .07, .05), wave: () => { tone('sine', 150, 48, .3, .5); hiss(500, 2600, .28, .3, 1, 'bandpass'); }, seek: () => { tone('square', 980, 420, .07, .09); hiss(4200, 1600, .04, .08); },
    anti: () => { tone('sawtooth', 2200, 60, .34, .17); tone('sine', 110, 34, .3, .4); hiss(6000, 400, .2, .2, 2, 'bandpass'); }, nova: () => { tone('sine', 70, 260, .4, .4); tone('triangle', 420, 900, .35, .14); hiss(700, 3600, .35, .16, 1, 'bandpass'); },
    crush: () => { tone('sine', 190, 28, .5, .5); hiss(2200, 80, .45, .3); },
    reload: () => { tone('square', 480, 300, .05, .08); hiss(2600, 1200, .06, .13, 3, 'bandpass', .1); }, ready: () => { tone('square', 520, 520, .05, .09); tone('square', 880, 880, .09, .09, .06); },
    empty: () => tone('square', 170, 130, .06, .1), swap: () => tone('triangle', 420, 720, .08, .16),
    ping: () => { tone('triangle', 2300, 1500, .16, .13); tone('sine', 3400, 2600, .1, .07); },
    hit: () => tone('square', 260, 130, .04, .05), pop: () => { hiss(2600, 220, .24, .28); tone('square', 420, 70, .19, .14); },
    blast: () => { hiss(1500, 70, .4, .38); tone('sine', 130, 32, .32, .35); }, boom: () => { hiss(3200, 45, 1.5, .6); tone('sine', 120, 22, 1.2, .6); tone('sawtooth', 300, 30, .8, .18); },
    thud: () => { tone('sine', 115, 32, .3, .55); hiss(600, 80, .22, .28); }, zap: () => tone('sawtooth', 620, 230, .13, .07),
    coin: () => { tone('square', 988, 988, .05, .07); tone('square', 1319, 1319, .14, .07, .05); }, heart: () => [523, 659, 784].forEach((f, i) => tone('triangle', f, f, .14, .2, i * .07)), crate: () => [330, 440, 660].forEach((f, i) => tone('square', f, f, .06, .08, i * .05)),
    hurt: () => { tone('sawtooth', 320, 85, .25, .22); hiss(1200, 300, .12, .2); }, die: () => { tone('square', 430, 55, .65, .18); hiss(2200, 100, .5, .28); },
    alert: () => { tone('square', 740, 740, .08, .1); tone('square', 740, 740, .08, .1, .13); }, warn: () => tone('square', 1250, 1700, .5, .05), beam: () => { tone('sawtooth', 85, 65, .42, .28); hiss(900, 3800, .4, .28, 2, 'bandpass'); },
    warp: () => { tone('sine', 220, 1300, .6, .2); hiss(400, 5000, .6, .13, 2, 'bandpass'); }, gun: () => { tone('sawtooth', 70, 480, .85, .09); [392, 523, 659, 1047].forEach((f, i) => tone('square', f, f, .2, .09, .9 + i * .08)); },
    buy: () => [523, 784, 1047].forEach((f, i) => tone('square', f, f, .1, .09, i * .07)), win: () => [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => { tone('square', f, f, .22, .1, i * .15); tone('triangle', f / 2, f / 2, .24, .18, i * .15); }),
  };

  // ---------- music: sixteen steps a bar, a key, four chords and a tune for every world ----------
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11];
  const SONGS = [
    {bpm: 116, key: 60, sc: MAJ, ch: [0, 4, 5, 3], bass: '0..0..0.0...4.0.', kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', tune: ['4...7.4.9...7...', '6...4.6.8...6...', '7...5.7.9...7.5.', '5...7...5...3...', '9...7.9.b...9...', '8...6.8.6...4...', '7...9...7...5...', '5...3...5...7...']},
    {bpm: 94, key: 57, sc: DOR, ch: [0, 3, 6, 4], bass: '0.....0...4.....', kick: 'x.........x.....', snare: '........x.......', hat: '..x...x...x...x.', tune: ['7.....4.2...4...', '5...7.....5.3...', '6...8...6...4...', '4.......6.......', '9.....7.4.......', '7...5.......3...', '8...6...4.6.....', '4.......8.......']},
    {bpm: 130, key: 52, sc: PHR, ch: [0, 0, 5, 1], bass: '0.00..0.0.00..4.', kick: 'x...x...x...x...', snare: '....x.......x..x', hat: 'x.xxx.x.x.xxx.x.', tune: ['7...8.7.4.......', '7...9.8.7.......', '5...7...9...7...', '8...5...1...5...', '7.7.8.7.4...2...', '7.7.9.8.b...9...', '9...7...5...7...', '8.......5.8.....']},
    {bpm: 84, key: 57, sc: MIN, ch: [0, 5, 2, 6], bass: '0.......0.......', kick: 'x.........x.....', snare: '............x...', hat: '....x.......x...', tune: ['9.......7.......', '7.......9.......', '6.......4.......', '8...........6...', 'b.......9.......', '9.......7.......', '9...6.......4...', '6.......8.......']},
    {bpm: 106, key: 50, sc: HAR, ch: [0, 3, 4, 0], bass: '0..0..0...0.4...', kick: 'x..x....x..x....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', tune: ['7...9...8.7.4...', '7...5...3...5...', '8...6...4...6...', '7...............', '9...b...9.8.7...', 'a...7...5...7...', '8.6.4.6.8...b...', '7...4...7.......']},
    {bpm: 150, key: 45, sc: MIN, ch: [0, 0, 5, 4], bass: '0.0.0.0.0.0.2.4.', kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: 'xxx.xxx.xxx.xxx.', tune: ['7..7..7.9...8...', '7..7..7.4...2...', '9..9..9.7...5...', '8..8..8.6...4...', 'b..b..b.9...7...', '7..9..b.9...7...', '5..7..9.c...9...', '8..6..8.b.......']},
    {bpm: 100, key: 62, sc: MIN, ch: [0, 5, 2, 6], bass: '0...0.....4.....', kick: 'x.......x.......', snare: '............x...', hat: '..x...x...x.x.x.', tune: ['9...b...9.......', '9...7...5.......', '6...9...8.......', '8...6...4.......', '9.b.c...b.......', '9...c...b...9...', '9...8...6.......', '8...............']},
    {bpm: 138, key: 55, sc: PHR, ch: [0, 1, 0, 6], bass: '0.0.0..00.0.0.4.', kick: 'x...x...x...x...', snare: '....x.......x.x.', hat: 'x.xxx.xxx.xxx.xx', tune: ['7...9...7.8.7...', '8...a...8.......', '7.9.b...9...7...', '6...8...6.......', 'b...9...b.c.b...', 'a...8...a.......', '9.7.9...b...9...', 'a...8...6.......']},
    {bpm: 122, key: 48, sc: HAR, ch: [0, 5, 3, 4], bass: '0.0...0.0.0...4.', kick: 'x..x..x.x..x....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', tune: ['7.......b.......', '9...7...5...7...', 'a.......c...a...', 'b...8...6...8...', '7..7..b...9.8...', '9..9..7...5.....', 'a..a..c...a.9...', 'b.......8...b...']},
  ];
  let song = -1, stepN = 0, next = 0, timer = 0;
  const hz = (S, deg, oct = 0) => 440 * 2 ** ((S.key + S.sc[((deg % 7) + 7) % 7] + 12 * (Math.floor(deg / 7) + oct) - 69) / 12);
  function beat(S, n, t) {
    const i = n % 16, bar = (n / 16 | 0), ch = S.ch[bar % 4], s = 15 / S.bpm, M = {bus: muBus, at: t, bend: false}, part = (bar / 8 | 0) % 2;
    if (S.kick[i] === 'x') v({...M, w: 'sine', f: [135, 46], d: .16, v: .75}); if (S.snare[i] === 'x') { v({...M, ft: 'bandpass', lp: [1900, 1300], q: .7, d: .14, v: .34, a: .001, wet: .3}); v({...M, w: 'triangle', f: [200, 150], d: .08, v: .25}); }
    if (S.hat[i] === 'x') v({...M, ft: 'highpass', lp: [7500], d: i % 4 === 2 ? .07 : .03, v: i % 4 ? .07 : .1, a: .001});
    const b = S.bass[i]; if (b !== '.') { const f = hz(S, ch + +b, -2); v({...M, w: 'triangle', f: [f, f], d: s * 2.1, v: .5}); v({...M, w: 'sawtooth', f: [f, f], d: s * 1.8, v: .16, lp: [700, 220]}); }
    if (i % 2 === 0) { const a = ch + [0, 2, 4, 7, 4, 2, 4, 2][(i / 2 + part * 3) % 8], f = hz(S, a, 0); v({...M, w: 'square', f: [f, f], d: s * 1.5, v: .045, lp: [1700, 600], wet: .35}); }
    if (i === 0) for (const k of [0, 2, 4]) { const f = hz(S, ch + k, -1); v({...M, w: 'sawtooth', f: [f, f], d: s * 16.5, v: .05, lp: [650, 420], a: .25, hold: s * 10, det: k * 4 - 4, wet: .3}); }
    const m = S.tune[bar % 8][i]; if (m !== '.' && (bar % 16 >= 4 || S.bpm > 140)) { const f = hz(S, parseInt(m, 13), 0); for (const q of [-6, 6]) v({...M, w: 'triangle', f: [f, f], d: s * 3.6, v: .15, det: q, a: .012, hold: s * 1.2, wet: .5}); v({...M, w: 'sawtooth', f: [f, f], d: s * 2.6, v: .045, lp: [2600, 900], a: .01, wet: .3}); }
  }
  // the same tune in another key for another place
  const tuned = () => { const S = SONGS[song | 0], k = Math.round((song % 1) * 100); return k ? {...S, key: S.key + (k > 6 ? k - 12 : k)} : S; };
  function pump() { if (!c || song < 0 || c.state !== 'running') return; if (next < c.currentTime - .2) next = c.currentTime + .05; while (next < c.currentTime + .22) { if (!quiet && !still) beat(tuned(), stepN, next); next += 15 / SONGS[song | 0].bpm; stepN++; } }
  const level = () => { if (!c) return; const t = c.currentTime; fxBus.gain.setTargetAtTime(quiet ? 0 : .5, t, .02); muBus.gain.setTargetAtTime(quiet || still ? 0 : .09, t, .05); };
  return {
    wake, names: Object.keys(FX), songs: SONGS.length, get muted() { return quiet; }, get noMusic() { return still; }, get song() { return song; },
    play(n) { if (!c || quiet || !FX[n]) return; const t = c.currentTime; if (t - (last[n] ?? -1) < .035) return; last[n] = t; FX[n](); },
    music(i, shift = 0) { const id = i + shift / 100; if (id === song) return; song = id; stepN = 0; next = c ? c.currentTime + .08 : 0; if (!timer) timer = setInterval(pump, 60); },
    mute(x) { quiet = x; set('infi-mute', x); level(); }, hush(x) { still = x; set('infi-nomusic', x); level(); },
    // renders a sound or four bars of a song to numbers, to balance the volumes
    async measure(n) { const old = [c, fxBus, muBus, room, noise, quiet, still], o = new OfflineAudioContext(1, 44100 * (typeof n === 'number' ? 10 : 2), 44100); quiet = still = false; rig(o); if (typeof n === 'number') for (let i = 0; i < 64; i++) beat(SONGS[n], i + 64, i * 15 / SONGS[n].bpm); else FX[n](); const p = o.startRendering(); [c, fxBus, muBus, room, noise, quiet, still] = old; const d = (await p).getChannelData(0); let pk = 0, e = 0, end = 0; d.forEach((x, i) => { const a = Math.abs(x); if (a > pk) pk = a; e += x * x; if (a > .004) end = i; }); return {peak: +pk.toFixed(2), rms: +Math.sqrt(e / Math.max(1, end)).toFixed(3), secs: +(end / 44100).toFixed(2)}; },
  };
})();
const sfx = (s, n) => { if (!s.demo) Sound.play(n); };
