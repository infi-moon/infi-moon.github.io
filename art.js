// All pixel art in the game. Every sprite is drawn here, pixel by pixel, then cached.

// ---------- helpers ----------
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 974634777); h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const dither = (x, y, f) => f > BAYER[(y & 3) * 4 + (x & 3)];
const RGB = {};
const rgb = c => RGB[c] ||= [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const memo = fn => { const m = new Map(); return (...a) => { const k = a.join(); if (!m.has(k)) m.set(k, fn(...a)); return m.get(k); }; };

// A grid of colours with a few drawing tools. bake() turns it into a canvas.
function spr(w, h) {
  w |= 0; h |= 0;
  const a = new Array(w * h).fill(null), S = {w, h, a};
  S.px = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) a[y * w + x] = c; return S; };
  S.rect = (x, y, rw, rh, c) => { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) S.px(x + i, y + j, c); return S; };
  S.oval = (cx, cy, rx, ry, c) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / (rx + .3)) ** 2 + ((y - cy) / (ry + .3)) ** 2 <= 1) S.px(x, y, c); return S; };
  S.line = (x0, y0, x1, y1, t, c) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1, o = (t - 1) / 2; for (let i = 0; i <= n; i++) S.rect(Math.round(x0 + (x1 - x0) * i / n - o), Math.round(y0 + (y1 - y0) * i / n - o), t, t, c); return S; };
  S.art = (x, y, rows, pal) => { rows.forEach((r, j) => [...r].forEach((ch, i) => pal[ch] && S.px(x + i, y + j, pal[ch]))); return S; };
  S.rim = c => { const b = a.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!b[y * w + x] && ((x && b[y * w + x - 1]) || (x < w - 1 && b[y * w + x + 1]) || (y && b[y * w + x - w]) || (y < h - 1 && b[y * w + x + w]))) a[y * w + x] = c; return S; };
  S.turn = ang => { const o = spr(w, h), cx = w / 2, cy = h / 2, co = Math.cos(ang), si = Math.sin(ang); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.floor(co * (x + .5 - cx) + si * (y + .5 - cy) + cx), v = Math.floor(-si * (x + .5 - cx) + co * (y + .5 - cy) + cy); if (u >= 0 && v >= 0 && u < w && v < h) o.a[y * w + x] = a[v * w + u]; } return o; };
  S.flip = h => { const o = spr(w, h ? S.h : S.h); a.forEach((c, i) => { const x = i % w, y = i / w | 0; o.a[(h ? y : S.h - 1 - y) * w + (h ? w - 1 - x : x)] = c; }); return o; };
  S.bake = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h); a.forEach((v, i) => { if (v) { const q = rgb(v); d.data[i * 4] = q[0]; d.data[i * 4 + 1] = q[1]; d.data[i * 4 + 2] = q[2]; d.data[i * 4 + 3] = 255; } }); x.putImageData(d, 0, 0); c.src = S; return c; };
  return S;
}
const RIM = '#191722';

// ---------- 3 x 5 pixel lettering ----------
const FONT = {0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', '!': '22202', '+': '02720', '-': '00700', '.': '00002', '/': '11244'};
function text(g, str, x, y, c, z = 1, align = 0, shade = RIM) {
  str = String(str).toUpperCase(); x = Math.round(x - align * (str.length * 4 - 1) * z); y = Math.round(y);
  for (const [o, col] of shade ? [[z, shade], [0, c]] : [[0, c]]) { g.fillStyle = col; [...str].forEach((ch, i) => { const f = FONT[ch]; if (f) for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++) if (f[r] & 4 >> b) g.fillRect(x + (i * 4 + b) * z + o, y + r * z + o, z, z); }); }
}

// ---------- the runner ----------
const SUIT = {o: '#e2622b', O: '#a3401f', h: '#f2efe6', H: '#b4b7c2', v: '#1d2536', b: '#3a3342', k: '#5d6880', K: '#414a60', r: '#d8402f', R: '#9c2727'};
const SKINS = [
  {name: 'Rookie', cost: 0, c: {}},
  {name: 'Midnight', cost: 40, c: {o: '#34477a', O: '#222f57', r: '#f5c431', R: '#c08a1e', h: '#dfe3ee', H: '#9aa3bb'}},
  {name: 'Moss', cost: 80, c: {o: '#6f9440', O: '#4a6a30', r: '#f2cf7a', R: '#c99a45', h: '#f3ead0', H: '#c4b48c', k: '#7a5a3c', K: '#58402b'}},
  {name: 'Ember', cost: 150, c: {o: '#3b3440', O: '#26212c', r: '#ff8a2a', R: '#c9541a', h: '#c93a30', H: '#8a2429', v: '#1a1216', g: '#ffb732'}},
  {name: 'Arctic', cost: 250, c: {o: '#dfeaf0', O: '#a3bccb', r: '#3d93bd', R: '#28668a', h: '#ffffff', H: '#bcd2de', b: '#4b6a80', g: '#d8f6ff'}},
  {name: 'Hazard', cost: 400, c: {o: '#f5c431', O: '#c08a1e', r: '#262029', R: '#110e14', h: '#f5c431', H: '#b9851c', k: '#3a3342', K: '#262029', v: '#1b1820'}},
  {name: 'Chrome', cost: 600, c: {o: '#9aa6b5', O: '#68758a', r: '#a8232f', R: '#701722', h: '#e8eef2', H: '#8d9aab', v: '#3a0d14', g: '#ff5a4d', k: '#4b5568', K: '#343c4d'}},
  {name: 'Visitor', cost: 900, c: {o: '#68417c', O: '#472a58', r: '#9fd6b0', R: '#5f9c86', h: '#8fb85a', H: '#5f8538', v: '#14101a', g: '#d8ffe6'}},
  {name: 'Solid gold', cost: 1500, c: {o: '#f0bf3c', O: '#b27d1c', r: '#fff3cf', R: '#e0c27a', h: '#ffe07a', H: '#c9932a', v: '#3a2408', g: '#fff6df', k: '#c9932a', K: '#8f6418', b: '#7a5312'}},
].map(k => ({...k, c: {...SUIT, g: '#7fb6c4', ...k.c}}));
let wear = 0; const suit = () => SKINS[wear].c;
const POSE = {jump: [[.95, 1.3], [-.45, .7]], fall: [[.55, .35], [-.5, 1]], glide: [[-.5, .5], [-.95, .35]], idle: [[.2, .1], [-.2, .05]]};
const body = (kind, i = 0, skin = wear) => bodyArt(kind, i, skin);
const bodyArt = memo((kind, i, skin) => {
  const s = spr(40, 42), C = (SKINS[skin] || PALS[skin - 100]).c, p = i / 8 * Math.PI * 2;
  const legs = kind === 'run' ? [p, p + Math.PI].map(q => [.95 * Math.sin(q), .2 + 1.5 * Math.max(0, Math.cos(q))]) : POSE[kind];
  const reach = legs.map(([a, k]) => Math.cos(a) * 6 + Math.cos(a - k) * 6);
  const hx = 18, hy = kind === 'run' || kind === 'idle' ? 39 - Math.max(...reach) : 27, lean = kind === 'run' ? 2 : kind === 'glide' ? 3 : 1;
  legs.map((l, n) => [l, n]).reverse().forEach(([[a, k], n]) => {
    const x1 = hx + Math.sin(a) * 6, y1 = hy + Math.cos(a) * 6, x2 = x1 + Math.sin(a - k) * 5, y2 = y1 + Math.cos(a - k) * 5;
    s.line(hx, hy, x1, y1, 4, n ? C.O : C.o).line(x1, y1, x2, y2, 3, n ? C.O : C.o).rect(x2 - 2, y2 - 1, 5, 3, C.b);
  });
  const x = hx + lean, y = Math.round(hy);
  s.rect(x - 9, y - 12, 5, 9, C.k).rect(x - 9, y - 12, 1, 9, C.K).rect(x - 8, y - 5, 3, 1, '#f5c431');
  s.rect(x - 5, y - 12, 9, 12, C.o).rect(x - 5, y - 12, 2, 12, C.O).rect(x - 5, y - 2, 9, 2, C.b).rect(x + 1, y - 8, 2, 2, '#f5c431');
  s.oval(x, y - 18, 7, 7, C.H).oval(x + 1, y - 19, 6, 6, C.h).rect(x - 5, y - 19, 2, 4, C.k);
  s.oval(x + 4, y - 18, 4, 4, C.v).line(x + 5, y - 21, x + 3, y - 19, 1, C.g).px(x + 7, y - 17, C.g);
  s.rect(x - 5, y - 12, 10, 2, C.r).rect(x - 5, y - 11, 3, 1, C.R);
  const c = s.rim(RIM).bake(); c.sx = x - 20; c.sy = y - 9 - 41; return c;      // shoulder offset from the feet
});

// ---------- guns ----------
const gunPal = n => ({d: '#262c3b', g: '#66728a', w: '#d5dde2', c: GUNS[n].col, o: '#8a4b2c'});
const gunArt = memo((n, rim = 1) => { const r = GUNS[n].art, w = Math.max(...r.map(v => v.length)), s = spr(w + 2, r.length + 2).art(1, 1, r, gunPal(n)); return (rim ? s.rim(RIM) : s).bake(); });
// guns, pre-turned in 10 degree steps (frame 1 spins the machine gun barrels)
const held = memo((n, step, f = 0) => {
  const s = spr(66, 66), rows = GUNS[n].art.map((r, j) => GUNS[n].spin && f && j > 0 && j < 6 ? r.slice(0, 12) + r.slice(12).replace(/[wd]/g, c => c === 'w' ? 'd' : 'w') : r);
  s.art(38, 33 - (n === 0 ? 4 : 5), rows, gunPal(n)); return (Math.cos(step * Math.PI / 18) < -.01 ? s.flip(0) : s).turn(step * Math.PI / 18).rim(RIM).bake();
});
const muzzle = n => 6 + Math.max(...GUNS[n].art.map(r => r.length));

// ---------- enemies: drawn facing left ----------
const FOES = {
  crawler: {name: 'Crawler', from: 1, w: 8, h: 13, hp: 1, note: 'Patrols its island.'},
  drone: {name: 'Drone', from: 4, w: 8, h: 11, hp: .7, note: 'Loops through the air and closes in on you.'},
  turret: {name: 'Turret', from: 8, w: 7, h: 19, hp: 1.2, note: 'Fires bolts. You can shoot them down.'},
  hopper: {name: 'Hopper', from: 12, w: 7, h: 17, hp: 1.1, note: 'Leaps up when you try to jump it.'},
  wasp: {name: 'Wasp', from: 11, w: 8, h: 13, hp: .8, hunt: true, note: 'Follows you through the air and shoots.'},
  stalker: {name: 'Stalker', from: 16, w: 7, h: 20, hp: 1.3, hunt: true, note: 'Hunts you across every gap, up and down. It never gives up, so turn and shoot.'},
  charger: {name: 'Charger', from: 21, w: 11, h: 15, hp: 1.4, note: 'Drives straight at you.'},
  bomber: {name: 'Bomber', from: 26, w: 11, h: 13, hp: 1.3, hunt: true, note: 'Weaves overhead, dropping bombs.'},
  guard: {name: 'Guard', from: 35, w: 9, h: 20, hp: .95, note: 'Its shield stops shots from the front. Jump over it and hit it from behind.'},
  sniper: {name: 'Sniper', from: 105, w: 8, h: 17, hp: 1, note: 'Paints you with a laser, then fires one very fast shot. Break the line.'},
  splitter: {name: 'Splitter', from: 120, w: 9, h: 16, hp: 1, note: 'Hops after you. Destroy it and two hoppers climb out.'},
  trooper: {name: 'Alien trooper', from: 150, w: 7, h: 22, hp: 1.3, note: 'Foot soldier of the army. Keeps its distance and fires bursts.'},
};
const PAINT = [['#b04a55', '#7a2f42', '#e58a7c'], ['#d89c3a', '#9a6427', '#f4cf74'], ['#4796ab', '#2c617c', '#8fd0d2'], ['#a9b84c', '#6c7c36', '#dfe58c'], ['#a06ab0', '#68417c', '#dcb3e2'], ['#6fa8d0', '#3f6f99', '#c8ecff'], ['#d8682e', '#943a1c', '#ffc06a'], ['#8fb85a', '#56803a', '#d0f090'], ['#34303e', '#211e2b', '#f0bf3c']];
const foe = memo((kind, f, paint) => {
  const s = spr(30, 26), [m, d, l] = PAINT[paint], eye = paint === 8 ? '#ffd94a' : '#fff2c4', steel = '#5b6377', dark = '#2c3041', b = 24;
  if (kind === 'crawler') {
    for (let i = 0; i < 3; i++) { const a = Math.sin(f / 4 * Math.PI * 2 + i * 2.1), x = 9 + i * 6; s.line(x, b - 6, x - 2 + a * 2, b - 1 - Math.max(0, a) * 2, 2, dark); }
    s.oval(15, b - 7, 9, 6, d).oval(15, b - 8, 8, 5, m).rect(5, b - 6, 20, 2, steel).rect(10, b - 12, 7, 1, l).line(17, b - 9, 21, b - 9, 1, d).rect(7, b - 9, 4, 2, eye).px(7, b - 8, '#d8402f').line(20, b - 13, 22, b - 16, 1, steel).px(22, b - 17, l);
  }
  if (kind === 'drone') {
    const w = [9, 6, 2, 6][f]; for (const x of [7, 23]) s.rect(x, b - 15, 1, 4, steel).rect(x - w / 2, b - 16, w + 1, 1, '#c9d2d8');
    s.rect(7, b - 12, 17, 2, steel).oval(15, b - 9, 7, 4, d).oval(15, b - 10, 6, 3, m).rect(12, b - 13, 6, 1, l).oval(11, b - 9, 2, 2, dark).px(10, b - 9, eye).px(11, b - 9, eye).rect(14, b - 5, 3, 3, dark);
  }
  if (kind === 'turret') {
    s.rect(8, b - 3, 15, 4, steel).rect(8, b - 3, 15, 1, '#8e97a8').rect(13, b - 9, 5, 6, dark).rect(9, b - 19, 13, 10, d).rect(9, b - 19, 12, 8, m).rect(10, b - 18, 8, 1, l).rect(11, b - 16, 4, 3, eye);
    s.rect(f === 1 ? 5 : 2, b - 13, f === 1 ? 6 : 9, 3, dark).rect(f === 1 ? 5 : 2, b - 13, 2, 3, f === 2 ? '#fff2c4' : steel);
  }
  if (kind === 'hopper') {
    const u = f ? 0 : 4; s.line(11, b - 8 + u, 8, b - 3, 2, steel).line(8, b - 3, 12, b, 2, steel).line(19, b - 8 + u, 22, b - 3, 2, steel).line(22, b - 3, 18, b, 2, steel);
    s.oval(15, b - 12 + u, 7, 6, d).oval(15, b - 13 + u, 6, 5, m).rect(12, b - 18 + u, 5, 1, l).rect(9, b - 14 + u, 3, 3, eye).px(9, b - 13 + u, '#d8402f').rect(10, b - 9 + u, 6, 1, dark);
  }
  if (kind === 'charger') {
    s.rect(8, b - 13, 17, 8, d).rect(9, b - 14, 15, 6, m).rect(11, b - 14, 8, 1, l).line(8, b - 12, 2, b - 5, 2, '#c9d2d8').line(8, b - 8, 3, b - 5, 2, '#8e97a8').rect(10, b - 11, 4, 2, eye).rect(25, b - 11, 3, 3, dark);
    if (f & 1) s.rect(27, b - 10, 3, 1, '#ffb732');
    for (const x of [10, 21]) { s.oval(x, b - 3, 4, 4, dark).oval(x, b - 3, 2, 2, steel); const a = f / 4 * Math.PI; s.px(x + Math.cos(a) * 3, b - 3 + Math.sin(a) * 3, '#c9d2d8').px(x - Math.cos(a) * 3, b - 3 - Math.sin(a) * 3, '#c9d2d8'); }
  }
  if (kind === 'wasp') {
    for (const x of [13, 19]) s.line(x, b - 10, x + (f & 1 ? 6 : 3), b - (f & 1 ? 14 : 18), 2, '#e8f1f2');
    s.oval(18, b - 7, 7, 4, d).oval(18, b - 8, 6, 3, m).rect(16, b - 11, 2, 8, dark).rect(21, b - 10, 2, 7, dark).line(24, b - 6, 28, b - 3, 2, steel).oval(9, b - 9, 4, 4, d).oval(9, b - 10, 3, 3, m).rect(6, b - 10, 3, 3, eye).px(6, b - 9, '#d8402f').rect(9, b - 5, 2, 4, dark).rect(8, b - 1, 2, 1, l);
  }
  if (kind === 'stalker') {
    const q = f === 4 ? [[1, 1.2], [-.6, 1]] : [0, Math.PI].map(o => { const t = f / 4 * 6.283 + o; return [.9 * Math.sin(t), .3 + 1.2 * Math.max(0, Math.cos(t))]; });
    q.forEach(([p, k], i) => { const x1 = 17 - Math.sin(p) * 6, y1 = b - 11 + Math.cos(p) * 6, x2 = x1 - Math.sin(p - k) * 6, y2 = Math.min(b, y1 + Math.cos(p - k) * 6); s.line(17, b - 11, x1, y1, 3, i ? dark : steel).line(x1, y1, x2, y2, 2, i ? dark : steel).rect(x2 - 3, y2 - 1, 4, 2, dark); });
    s.line(18, b - 11, 13, b - 17, 6, d).line(17, b - 13, 13, b - 18, 4, m).line(20, b - 16, 24, b - 20, 2, l).line(18, b - 19, 21, b - 22, 2, l).oval(9, b - 19, 4, 3, m).rect(5, b - 20, 4, 2, eye).px(5, b - 19, '#d8402f').line(13, b - 14, 5, b - 12, 2, '#c9d2d8').line(5, b - 12, 2, b - 15, 1, '#ffffff');
  }
  if (kind === 'bomber') {
    const w = [6, 4, 1, 4][f]; for (const x of [4, 26]) s.rect(x - w / 2, b - 16, w, 1, '#c9d2d8').rect(x, b - 15, 1, 4, steel);
    s.rect(4, b - 12, 23, 3, steel).oval(15, b - 9, 11, 6, d).oval(15, b - 10, 10, 5, m).rect(9, b - 14, 10, 1, l).rect(5, b - 11, 5, 3, dark).rect(6, b - 11, 2, 2, eye).rect(11, b - 4, 9, 3, dark).oval(15, b - 1, 2, 2, '#d8402f');
  }
  if (kind === 'guard') {
    const u = f & 1; s.rect(13, b - 5 + u, 4, 6 - u, dark).rect(19, b - 4 - u, 4, 5 + u, dark).rect(12, b - 17, 12, 12, d).rect(12, b - 17, 10, 10, m).rect(13, b - 16, 7, 1, l).oval(17, b - 20, 4, 3, steel).rect(14, b - 21, 4, 2, eye).line(13, b - 11, 8, b - 10, 2, steel);
    s.rect(4, b - 21, 4, 22, '#7fb6c4').rect(4, b - 21, 1, 22, '#e8f7fa').rect(5, b - 12 + u, 2, 4, '#ffffff').rect(3, b - 21, 5, 2, steel).rect(3, b - 1, 5, 2, steel);
  }
  if (kind === 'sniper') {
    s.line(16, b - 9, 10, b, 2, steel).line(16, b - 9, 22, b, 2, steel).line(16, b - 9, 16, b, 2, dark).oval(17, b - 12, 6, 4, d).oval(17, b - 13, 5, 3, m).rect(14, b - 16, 5, 1, l).rect(0, b - 13, 13, 2, dark).rect(0, b - 13, 2, 2, f === 2 ? '#ffffff' : steel).rect(8, b - 17, 8, 3, dark).rect(7, b - 16, 2, 2, '#d8402f').rect(12, b - 13, 3, 2, eye);
  }
  if (kind === 'splitter') {
    const u = f & 1 ? 2 : 0; s.oval(15, b - 7 + u / 2, 9 + u / 2, 8 - u, d).oval(15, b - 8 + u, 8 + u / 2, 7 - u, m).oval(12, b - 12 + u, 4, 1, l).rect(14, b - 14 + u, 2, 14 - u, d).rect(8, b - 9 + u, 3, 3, eye).rect(18, b - 9 + u, 3, 3, eye).px(8, b - 8 + u, '#d8402f').px(18, b - 8 + u, '#d8402f');
  }
  if (kind === 'trooper') {
    const t = f / 4 * 6.283; for (const [o, q] of [[0, steel], [Math.PI, dark]]) { const p = .7 * Math.sin(t + o); s.line(16, b - 7, 16 - Math.sin(p) * 5, b - 2 - Math.max(0, Math.cos(t + o)) * 2, 3, q).rect(13 - Math.sin(p) * 5, b - 1 - Math.max(0, Math.cos(t + o)) * 2, 5, 2, dark); }
    s.rect(12, b - 15, 9, 9, '#472a58').rect(12, b - 15, 7, 7, '#68417c').rect(12, b - 8, 9, 1, '#ffd24a').oval(15, b - 19, 6, 5, d).oval(15, b - 20, 5, 4, m).rect(13, b - 24, 4, 1, l).oval(11, b - 19, 2, 2, '#191722').px(10, b - 20, '#ffffff').rect(1, b - 13, 12, 3, dark).rect(1, b - 13, 2, 2, '#8de08a').line(17, b - 13, 10, b - 11, 2, m);
  }
  return s.rim(RIM).bake();
});
const white = memo((kind, f) => { const o = foe(kind, f, 0).src, s = spr(o.w, o.h); o.a.forEach((c, i) => s.a[i] = c && '#ffffff'); return s.bake(); });

// ---------- worlds ----------
const ERAS = [
  {name: 'Sky isles', sky: ['#3d93bd', '#5dafca', '#8ac8d3', '#badcd2', '#f0ecc8'], far: ['#8fc6cf', '#7db6c4'], near: ['#6ba6b5', '#5b93a6', '#86b98a'], sea: ['#fffbe9', '#f3ecd6', '#d9d8cc'], rock: ['#97623d', '#875336', '#a56f45', '#5f3828', '#c08a57'], top: ['#b4cf4d', '#7fa83a', '#56803a']},
  {name: 'Spore forest', sky: ['#152c44', '#1d4557', '#2e6566', '#86906a', '#e5a862'], far: ['#33686a', '#2a5a60'], near: ['#1f4852', '#193c47', '#7a3f48'], sea: ['#4f8f86', '#3a7674', '#2c6064'], rock: ['#5f4a45', '#52403e', '#6d564d', '#33292d', '#86705f'], top: ['#8fb85a', '#5a8a4a', '#3a6444']},
  {name: 'Iron forge', sky: ['#26131b', '#471b21', '#782b25', '#b24a2a', '#ec8a41'], far: ['#8a3627', '#742c25'], near: ['#4b1f22', '#3b181e', '#f0a03c'], sea: ['#ffe07a', '#fb9a32', '#dd5a22'], rock: ['#4b4047', '#40363e', '#584b51', '#261f27', '#75656a'], top: ['#b9a58c', '#7d6f66', '#4c434a']},
  {name: 'Dead orbit', sky: ['#080a12', '#0c1220', '#111b2e', '#1a2a40', '#2b4357'], far: ['#22364b', '#1c2d41'], near: ['#16212f', '#111a27', '#c9d98a'], sea: ['#355066', '#263c51', '#1b2c3f'], rock: ['#77808c', '#69727f', '#87909a', '#3d4554', '#aab2b8'], top: ['#e4e6e0', '#a6adb2', '#5f6874']},
  {name: 'Hive ship', sky: ['#170f1e', '#2a1832', '#472644', '#7a3f55', '#c67a69'], far: ['#4c2b48', '#3f243f'], near: ['#2c1a31', '#231528', '#9fd6b0'], sea: ['#b7e3bd', '#5f9c86', '#37665f'], rock: ['#6d4d66', '#5f4259', '#7c5973', '#352437', '#9c7a90'], top: ['#d5f0cf', '#86bd9b', '#4c7a6c']},
  {name: 'Frost moon', sky: ['#101a3a', '#1f3560', '#3d6a94', '#7fb4c8', '#dcf2ee'], far: ['#4f7fa6', '#416f96'], near: ['#2f5680', '#26476c', '#c8ecff'], sea: ['#ffffff', '#cfe6ee', '#9cc3d6'], rock: ['#5f86a8', '#54789a', '#6f97b8', '#2f4a68', '#a8cfe2'], top: ['#ffffff', '#dcf0f6', '#a3c8dc']},
  {name: 'Solar belt', sky: ['#3a0f14', '#7a1f1c', '#c4441f', '#f08a32', '#ffe08a'], far: ['#a8381f', '#8f2f1d'], near: ['#5c1a18', '#481416', '#ffd24a'], sea: ['#fffbe0', '#ffc94a', '#f0782a'], rock: ['#5f332c', '#522b27', '#6f3d32', '#2c1618', '#b0643c'], top: ['#ffd98a', '#c97a3c', '#7a4028']},
  {name: 'Alien HQ', sky: ['#060d0c', '#0c1c1a', '#12332c', '#1f5a44', '#6fb86a'], far: ['#1b463a', '#163a31'], near: ['#0f2a25', '#0b201d', '#c6f06a'], sea: ['#c6f06a', '#5fa84c', '#2a6a3c'], rock: ['#3f4a5a', '#374150', '#48556a', '#1c222c', '#7a8aa0'], top: ['#c6f06a', '#5f7a52', '#35453a']},
];
const eraOf = n => n <= 20 ? 0 : n <= 40 ? 1 : n <= 60 ? 2 : n <= 80 ? 3 : n <= 100 ? 4 : n <= 130 ? 5 : n <= 160 ? 6 : 7;

const isle = memo((w, era, seed) => {
  const r = rng(seed), C = ERAS[era], D = Math.min(66, 24 + w * .17 | 0), s = spr(w + 6, D + 10), T = 6; let nz = 0;
  for (let x = 0; x < w; x++) {
    const u = x / w; if (x % 4 === 0) nz = r() * 7;
    const d = Math.max(7, Math.min(1, Math.sin(Math.PI * u) ** .7) * D - nz) | 0;
    for (let y = 0; y < d; y++) {
      const ch = era === 3 ? 10 : 7, cw = era === 3 ? 20 : 12, row = y / ch | 0, o = era === 3 ? 0 : row * 5 + hash(row, seed) % 5, cx = (x + o) / cw | 0, lx = (x + o) % cw, ly = y % ch, h = hash(cx, row, seed);
      let c = C.rock[h % 3]; if (ly === ch - 1 || lx === 0) c = C.rock[3]; else if (ly === 0 && lx > 2) c = C.rock[4];
      if (era === 3 && h % 5 === 0 && ly > 3 && ly < 7 && lx > 4 && lx < 16 && lx % 3) c = '#e8d27a';
      if ((era === 2 || era === 6) && h % 9 === 0 && ly === ch - 1) c = '#f08a32';
      if ((era === 4 || era === 7) && h % 11 === 0 && ly > 1 && ly < 5 && lx > 4 && lx < 9) c = era === 7 ? '#c6f06a' : '#9fd6b0';
      if ((u < .3 && dither(x, y, (.3 - u) * 2.2)) || y > d - 3) c = C.rock[3];
      s.px(x + 3, T + y, c);
    }
  }
  if (era < 2 || era === 5) for (let x = 0; x < w + 6; x++) {
    const k = 4 + (hash(x >> 1, seed) % 4), e = x < 2 || x > w + 3 ? 2 : 0;
    s.rect(x, T + e, 1, k - e, C.top[1]).px(x, T + k - 1, C.top[2]).px(x, T + e, C.top[0]);
    if (hash(x, seed, 2) % 7 === 0) s.rect(x, T - 2, 1, 2, C.top[1]).px(x + 1, T - 1, C.top[0]);
    if (era < 2 && hash(x, seed, 3) % 31 === 0 && x > 4 && x < w) s.px(x, T - 2, '#fff6df').px(x - 1, T - 3, '#fff6df').px(x + 1, T - 3, '#fff6df').px(x, T - 3, '#f5c431').px(x, T - 4, '#fff6df').px(x, T - 1, C.top[2]);
  } else for (let x = 0; x < w + 6; x++) {
    s.px(x, T, C.top[0]).rect(x, T + 1, 1, 3, C.top[1]).px(x, T + 4, C.top[2]);
    if (era === 2 && (x < 22 || x > w - 16)) for (let y = 1; y < 4; y++) s.px(x, T + y, (x + y) % 8 < 4 ? '#f5c431' : '#262029');
    else if (x % 14 === 7) s.px(x, T + 2, C.top[2]);
  }
  return s.rim(RIM).bake();
});
const cap = memo(era => {
  const s = spr(76, 46), [m, d, l, q] = era === 1 ? ['#cf4438', '#9a2c33', '#ee7a5c', '#fbe6c0'] : ['#4796ab', '#2c617c', '#8fd0d2', '#eaf6ee'];
  s.rect(32, 14, 11, 28, '#d9bd92').rect(32, 14, 4, 28, '#a98761').rect(29, 38, 17, 5, '#c4a479').oval(37, 16, 34, 4, '#b3916b');
  for (let y = 2; y < 16; y++) { const k = Math.sqrt(1 - ((15 - y) / 14) ** 2) * 35; s.rect(37 - k, y, k * 2 + 1, 1, y > 12 ? d : y < 4 ? l : m); }
  for (const [x, y, r] of [[18, 10, 4], [34, 6, 5], [52, 9, 4], [63, 13, 2], [43, 13, 2], [9, 14, 2]]) s.oval(x, y, r, r * .55, q);
  return s.rim(RIM).bake();
});
const lift = memo(f => {
  const s = spr(92, 26); s.rect(2, 3, 88, 10, '#4c434a').rect(2, 2, 88, 2, '#b9a58c').rect(2, 12, 88, 2, '#2d262c');
  for (let x = 4; x < 88; x++) for (let y = 6; y < 9; y++) if (x < 26 || x > 65) s.px(x, y, (x + y) % 8 < 4 ? '#f5c431' : '#262029');
  s.oval(46, 13, 8, 8, '#8c7338'); for (let i = 0; i < 8; i++) { const a = (i + f / 4) / 8 * Math.PI * 2; s.rect(46 + Math.cos(a) * 9 - 1, 13 + Math.sin(a) * 9 - 1, 3, 3, '#c9a552'); }
  s.oval(46, 13, 5, 5, '#c9a552').oval(46, 13, 2, 2, '#2d262c');
  return s.rim(RIM).bake();
});
const glider = memo(w => {              // hover platform that slides from side to side
  const s = spr(w + 6, 18).rect(3, 3, w, 9, '#3d4760').rect(3, 3, w, 2, '#d5dde2').rect(3, 10, w, 2, '#262c3b').rect(1, 5, 3, 5, '#66728a').rect(w + 2, 5, 3, 5, '#66728a');
  for (let x = 9; x < w - 2; x += 9) s.rect(x, 7, 5, 1, '#7fe4f5'); return s.rim(RIM).bake();
});
const slab = memo((w, era) => {        // cracked slab: drops soon after you land on it
  const C = ERAS[era], s = spr(w + 4, 20);
  for (let x = 0; x < w; x++) { const h = 11 + hash(x >> 2, w) % 5 - (x < 3 || x > w - 4 ? 4 : 0); for (let y = 0; y < h; y++) s.px(x + 2, 2 + y, y < 2 ? C.rock[4] : C.rock[hash((x + (y >> 2) * 5) / 9 | 0, y >> 2) % 3]); }
  for (let k = 0, x = 12; x < w - 4; k++, x += 15 + hash(k, w) % 9) { let q = x; for (let y = 2; y < 17; y++) { if (s.a[y * s.w + Math.round(q)]) s.px(q, y, RIM).px(q + 1, y, C.rock[3]); q += hash(y, k, w) % 3 - 1; } }
  return s.rim(RIM).bake();
});
const spike = memo(era => {
  const s = spr(26, 20), [m, l] = [['#c94f5d', '#f2a39a'], ['#8e62a8', '#cfa8d6'], ['#c9d2d8', '#ffffff'], ['#d8402f', '#ff9d85'], ['#86bd9b', '#e6fff0'], ['#8fc4e0', '#ffffff'], ['#ffb03a', '#fff3c4'], ['#8fb85a', '#eaffb0']][era];
  for (const [x, h, w] of [[6, 10, 4], [20, 11, 4], [13, 17, 5]]) for (let y = 0; y < h; y++) { const k = Math.ceil(w * (1 - y / h)); s.rect(x - k, 19 - y, k * 2, 1, m).rect(x, 19 - y, k, 1, l); }
  return s.rim(RIM).bake();
});

const sky = memo((W, H, era) => {
  const s = spr(W, H), C = ERAS[era].sky;
  for (let y = 0; y < H; y++) { const f = y / (H - 20) * 4, i = Math.min(3, f | 0); for (let x = 0; x < W; x++) s.a[y * W + x] = C[dither(x, y, f - i) ? i + 1 : i]; }
  const sx = W * .76 | 0, sy = H - 130;
  if (era === 3) {
    for (let i = 0; i < W * H / 260; i++) { const h = hash(i, 7), y = h % (H - 50); s.px(hash(i, 3) % W, y, h % 5 ? '#7d8da3' : '#f4f1dc'); }
    const R = 40; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R) { const li = (x * .6 - y * .8) / R + Math.sin(y * .35) * .12; s.px(sx + x, sy + y, li > .25 ? (dither(x & 3, y & 3, li) ? '#d9a06a' : '#c07f55') : li > -.3 ? (dither(x & 3, y & 3, li + .5) ? '#9c5f4c' : '#74433f') : '#3a2634'); }
    for (let a = 0; a < 6.283; a += .008) for (let q = 0; q < 5; q++) { if (q === 2) continue; const x = Math.cos(a) * (54 + q * 2), y = Math.sin(a) * (10 + q * .5) - Math.cos(a) * 12; if (Math.sin(a) > 0 || x * x + y * y > R * R) s.px(sx + x, sy + y, q < 2 ? '#e3c79a' : '#a98b74'); }
  } else {
    const R = [17, 24, 20, 0, 27, 15, 52, 22][era], c = [['#fffbe6', '#fdf0b4'], ['#ffe3a1', '#f7bd6e'], ['#ffcf7a', '#f59a45'], 0, ['#e9f5d8', '#b4d9b3'], ['#ffffff', '#cfe6f6'], ['#fffbe0', '#ffd24a'], ['#8fe0c0', '#4fa88a']][era], y0 = sy + [0, 34, 22, 0, 4, -14, 34, 2][era];
    for (let y = -R * 2; y <= R * 2; y++) for (let x = -R * 2; x <= R * 2; x++) { const d = Math.hypot(x, y) / R; if (d <= 1) s.px(sx + x, y0 + y, y < R * .2 ? c[0] : c[1]); else if (d < 1.9 && dither(x & 3, y & 3, (1.9 - d) * .45)) s.px(sx + x, y0 + y, c[1]); }
  }
  return s.bake();
});
// two scrolling background strips per world, each 480 px wide and seamless
const strip = memo((era, near) => {
  const W = 480, H = 130, s = spr(W, H), C = ERAS[era], r = rng(era * 31 + near * 7 + 5), [a, b, acc] = near ? C.near : C.far;
  const put = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.px((((x + i) | 0) % W + W) % W, y + j, c); };
  const N = near ? 5 : 7;
  for (let i = 0; i < N; i++) {
    const x = (i + r() * .5) * W / N | 0;
    if (era === 0) { const w = (near ? 60 : 36) + r() * 24 | 0, y = (near ? 62 : 24) + r() * 34 | 0; for (let k = 0; k < w; k++) { const d = Math.sin(k / w * Math.PI) ** .8 * w * .55 - hash(k >> 2, i) % 5; put(x + k, y, 1, Math.max(3, d), k < w * .45 ? b : a); put(x + k, y - 1 - hash(k >> 1, i, 2) % 2, 1, 4, near ? acc : '#a5cfc0'); } if (near) { const t = x + w * .5 | 0; put(t, y - 13, 2, 13, b); for (let q = 0; q < 8; q++) put(t - q * .8, y - 22 + q, q * 1.7 + 1, 1, acc); } }
    if (era === 1) { const h = (near ? 64 : 88) + r() * 30 | 0, w = (near ? 48 : 38) + r() * 20 | 0, t = near ? 7 : 5; put(x - t / 2, H - h, t, h, b); put(x - t / 2 + t - 2, H - h, 2, h, a); for (let y = 0; y < w * .34; y++) { const k = Math.sqrt(1 - (1 - y / (w * .34)) ** 2) * w / 2; put(x - k, H - h - w * .25 + y | 0, k * 2, 1, near && y < 2 ? acc : near && y < w * .2 ? acc : a); } if (near) for (let q = 0; q < 3; q++) put(x - w / 3 + q * w / 3, H - h + 2, 2, 3 + q, '#f2cf7a'); }
    if (era === 2) { const h = (near ? 46 : 74) + r() * 40 | 0, w = (near ? 26 : 18) + r() * 16 | 0; put(x, H - h, w, h, b); put(x + w - 4, H - h, 4, h, a); put(x - 2, H - h - 4, w + 4, 4, a); put(x - w * .6, H - h * .5 | 0, w * 2.4, h, b); if (near) for (let y = H - h + 8; y < H; y += 9) for (let q = 4; q < w - 6; q += 6) if (hash(q, y, i) % 3 === 0) put(x + q, y, 3, 4, acc); for (let q = 0; q < 10; q++) put(x + w / 2 - q + Math.sin(q) * 3 | 0, H - h - 8 - q * 4, 6 + q, 5, hash(q, i) % 2 ? a : b); }
    if (era === 3) { const h = (near ? 50 : 60) + r() * 36 | 0, w = (near ? 40 : 30) + r() * 22 | 0, y = (near ? 36 : 10) + r() * 24 | 0; put(x + w / 2, y - 16, 2, h + 34, b); put(x, y, w, h * .4, a); put(x, y + h * .4 | 0, w, 3, b); put(x - 14, y + 6, 14, 3, b); put(x - 34, y - 2, 20, 17, b); put(x + w, y + 6, 14, 3, b); put(x + w + 14, y - 2, 20, 17, b); for (let q = 0; q < 3; q++) { put(x - 33 + q * 7, y, 5, 13, a); put(x + w + 15 + q * 7, y, 5, 13, a); } if (near) for (let q = 4; q < w - 4; q += 5) if (hash(q, i) % 2) put(x + q, y + 6, 2, 2, acc); }
    if (era === 4) { const h = (near ? 60 : 92) + r() * 34 | 0, w = (near ? 30 : 22) + r() * 14 | 0; for (let y = 0; y < h; y++) { const k = w / 2 * (.25 + .75 * Math.abs(y / h - .42) * 1.7) + Math.sin(y * .5) * 1.5 | 0; put(x - k, H - h + y, k * 2, 1, b); put(x + (k >> 1), H - h + y, k - (k >> 1), 1, a); } put(x - 1, H - h - 14, 2, 14, b); if (near) for (let q = 0; q < 4; q++) put(x - 2, H - h * (.25 + q * .17) | 0, 4, 5, acc); }
    if (era === 5) { const h = (near ? 46 : 80) + r() * 34 | 0, w = (near ? 60 : 44) + r() * 26 | 0; for (let y = 0; y < h; y++) { const k = w / 2 * (y / h) + (hash(y >> 2, i) % 4); put(x - k, H - h + y, k * 2, 1, b); put(x, H - h + y, k, 1, a); if (y < h * .28 + hash(y, i, 3) % 5) put(x - k, H - h + y, k * 2, 1, near ? acc : '#8fb8d0'); } }
    if (era === 6) { const h = (near ? 50 : 70) + r() * 40 | 0, y = (near ? 44 : 14) + r() * 26 | 0, R0 = h * .42 | 0; for (let q = -R0; q <= R0; q++) { const k = Math.sqrt(R0 * R0 - q * q) * (1 + (hash(q >> 2, i) % 5) / 24) | 0; put(x - k, y + R0 + q, k * 2, 1, b); put(x + (k * .2 | 0), y + R0 + q, k * .8 | 0, 1, a); } for (let q = 0; q < 5; q++) put(x - R0 * .6 + hash(q, i) % R0 | 0, y + 6 + hash(i, q) % (R0 * 1.4 | 0), 4, 3, b); if (near) for (let q = 0; q < 4; q++) put(x - R0 * .5 + q * R0 * .3 | 0, y + R0 + (hash(q, i, 5) % 9) - 4, 7, 1, acc); }
    if (era === 7) { const h = (near ? 58 : 92) + r() * 36 | 0, w = (near ? 30 : 22) + r() * 14 | 0; put(x, H - h, w, h, b); put(x + w - 5, H - h, 5, h, a); for (let q = 0; q < w / 2; q++) put(x + q, H - h - q, w - q * 2, 1, q % 2 ? a : b); put(x + w / 2 - 1, H - h - w / 2 - 12 | 0, 2, 12, b); put(x - 8, H - h * .55 | 0, w + 16, 5, a); if (near) { put(x + w / 2 - 1, H - h - w / 2 - 14 | 0, 2, 2, acc); for (let y = H - h + 6; y < H; y += 7) for (let q = 3; q < w - 6; q += 5) if (hash(q, y, i) % 3) put(x + q, y, 3, 2, acc); } }
  }
  return s.bake();
});
const sea = memo((era, layer) => {
  const W = 240, H = 46, s = spr(W, H), C = ERAS[era].sea, r = rng(era + layer * 9 + 2), q = [];
  if (era === 2 || era === 6) { for (let x = 0; x < W; x++) { const y0 = 16 + layer * 6 + Math.round(Math.sin(x / W * Math.PI * 6 + layer) * 2); for (let y = y0; y < H; y++) s.px(x, y, y < y0 + 2 ? C[0] : hash(x >> 3, y >> 1, layer) % 6 === 0 ? C[0] : y < y0 + 9 ? C[1] : C[2]); } return s.bake(); }
  for (let i = 0; i < 11; i++) q.push([i * W / 11 + r() * 10, 10 + r() * 12]);
  for (let x = 0; x < W; x++) { let t = 0; for (const [cx, R] of q) { let d = Math.abs(x - cx); d = Math.min(d, W - d); if (d < R) t = Math.max(t, Math.sqrt(R * R - d * d)); } const y0 = 28 + layer * 5 - t * .9 | 0; for (let y = y0; y < H; y++) { const f = (y - y0) / 16; s.px(x, y, y < y0 + 2 ? C[0] : f > 1 ? C[layer ? 1 : 2] : dither(x, y, f) ? C[1] : C[0]); } }
  return s.bake();
});

const HEART = memo(on => spr(9, 8).art(1, 1, ['rr.rr', 'rwrrr', 'rrrrr', '.rrr.', '..r..'].map(v => v + ' '), on ? {r: '#d8402f', w: '#ffc9b8'} : {r: '#4a4656', w: '#4a4656'}).rim(RIM).bake());
const CRATE = memo(i => { const s = spr(18, 16).rect(1, 4, 16, 11, '#4d6f38').rect(1, 4, 16, 2, '#7fa83a').rect(1, 13, 16, 2, '#35502a').rect(3, 7, 12, 5, '#262c3b'); for (let k = 0; k < 3; k++) s.rect(4 + k * 4, 8, 2, 3, i ? '#fff3cf' : '#f5c431'); return s.rect(6, 2, 6, 2, '#66728a').rim(RIM).bake(); });
const COIN = memo(f => { const w = [4, 3, 1, 3][f]; return spr(12, 12).oval(5.5, 5.5, w, 4, '#f5c431').oval(5.5, 5.5, Math.max(0, w - 2), 2, '#c98a1e').rect(5 + w - 1, 3, 1, 3, '#fff3b8').rim(RIM).bake(); });
