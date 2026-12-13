// Parkour level builder, plus the autopilot that plays the demos and proves every level can be finished.
const RUN = 148;                                                     // top running speed
const hardAt = n => 1 - Math.exp(-(n - 1) / 26);                     // 0 = easy, 1 = as hard as it gets
const REROLL = {8: 1, 77: 1, 112: 1, 114: 3, 115: 8, 117: 9, 118: 13, 119: 6, 135: 1, 136: 2};                                                   // levels that use another layout because the first was unfair

function build(n) {
  if (isBoss(n)) return buildArena(n);
  const r = rng(n * 7919 + 41 + (REROLL[n] || 0) * 104729), R = (a, b) => a + r() * (b - a), d = hardAt(n), q = Math.min(1.35, n / 100), era = eraOf(n);
  const L = {n, sp: RUN, d, era, plats: [], path: [], foes: [], spikes: [], coins: [], crates: [], heart: null, hunts: [], hooks: [], walls: []};
  const add = (x, w, y, kind = 'isle') => { const p = {x: x | 0, w: w | 0, y: y | 0, base: y | 0, bx: x | 0, kind, seed: L.plats.length * 17 + n * 101, dy: 0, dx: 0, hit: 0, i: L.path.length}; L.plats.push(p); L.path.push(p); return p; };
  const spawn = (kind, x, p, elite) => {
    const T = FOES[kind], weak = !elite && n >= 6 && r() < .3, lv = elite ? n + ELITE : weak ? (r() < .5 ? 1 : 1 + (r() * n * .7 | 0)) : n, hp = foeHp(weak ? lv : n) * T.hp * (elite ? 1.5 : 1);
    const y = kind === 'wasp' ? p.y - 96 : kind === 'bomber' ? p.y - 90 : kind === 'drone' ? p.y - 14 : p.y;
    L.foes.push({kind, lv, hp, max: hp, elite, x, ox: x, hunt: !!T.hunt, face: -1, vx: 0, vy: 0, y, oy: y, p, t: R(0, 6), cd: R(.6, 1.6), turn: 0, hit: 0, sh: 0, say: 0, age: 0});
  };
  const kinds = Object.keys(FOES).filter(k => FOES[k].from <= n && k !== 'stalker'), some = () => kinds[kinds.length - 1 - (r() ** 1.3 * kinds.length | 0)];
  const arc = (x0, y0, x1, y1, k = 4) => { for (let i = 0; i < k; i++) { const t = (i + .5) / k; L.coins.push({x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t - 34 - Math.sin(t * Math.PI) * 22}); } };
  let p = add(-160, 420, 150), elites = 0, dir = 1;
  if (n === 1) spawn('crawler', 215, p);

  // the next platform, measured from the edge of this one
  const go = (gap, dy, w, kind = 'isle') => {
    const o = p, amp = kind === 'slide' ? 26 + 26 * q : 0, y = Math.max(-560, Math.min(172, o.base + dy)); gap += amp + (o.amp2 || 0);
    p = add(dir > 0 ? o.bx + o.w + gap : o.bx - gap - w, w, y, kind);
    if (kind === 'lift') { p.amp = R(8, 12 + 12 * q); p.rate = 1.3 + 1.2 * q; } if (kind === 'slide') { p.amp2 = amp; p.rate = 1 + .8 * q; }
    return o;
  };
  const guard = () => {                                              // put something on an island
    if (p.kind !== 'isle' || p.w < 96) return; const w = p.w, X = u => dir > 0 ? p.x + w * u : p.x + w * (1 - u);
    if (r() < .45) L.crates.push({x: X(.2), y: p.y, vy: 0});
    if (n >= 5 && w > 140 && elites < 1 + (n > 25) && L.path.length > 6 + elites * 12) { elites++; return spawn('crawler', X(.62), p, true); }
    if (n >= 3 && w > 150 && r() < .22 + .35 * d) L.spikes.push({x: X(.45) | 0, y: p.y});
    const many = (r() < .55 + .4 * d) + (w > 150 && r() < .7 * d) + (w > 170 && n > 24 && r() < .5 * d) + (w > 150 && n > 70 && r() < .4); for (let i = 0; i < many; i++) spawn(some(), X(.74 + i * .12) - 8, p);
  };
  const wide = () => R(150, 270) - 80 * q, odd = () => n >= 4 && r() < .12 + .3 * q ? 'slab' : n >= 10 && r() < .12 + .2 * q ? 'lift' : 'isle';
  const size = (k, w) => k === 'lift' ? 86 : k === 'slab' ? Math.min(w, 84 - 24 * q) : w;

  const parts = {
    flat(k = 2 + r() * 2 | 0) { for (let i = 0; i < k; i++) { const t = odd(), o = go(R(34, 56) + d * R(6, 46), R(-34, 30), size(t, wide()), t); if (r() < .6) arc(dir > 0 ? o.x + o.w : o.x, o.y, dir > 0 ? p.x : p.x + p.w, p.y); guard(); } },
    // zigzag tower: every other step is back the way you came
    climb(k = 4 + (d * 3 + r() * 2 | 0)) {
      const x0 = dir > 0 ? p.bx + p.w + R(24, 40) : p.bx - R(24, 40) - 80; let y = p.base;
      for (let i = 0; i < k; i++) { y -= R(42, 53) + d * R(0, 24); if (y < -560) break; const t = i ? odd() : 'isle', w = size(t, R(66, 86) - 22 * q), side = (i % 2) * (98 + R(0, 10 + 24 * d)) * dir; p = add(x0 + side, w, y, t); if (t === 'lift') { p.amp = R(6, 12); p.rate = 1.3 + q; } L.coins.push({x: p.x + p.w / 2, y: y - 24}); if (i > 1 && n >= 4 && r() < .12 + .22 * d) spawn(r() < .5 || n < 11 ? 'drone' : 'wasp', p.x + p.w / 2, p); }
      go(R(22, 38), -R(26, 42), R(130, 190) - 30 * q); guard();
    },
    stairs(k = 3 + r() * 3 | 0) { for (let i = 0; i < k; i++) go(R(14, 28) + 12 * d, -R(28, 44), R(54, 76) - 12 * q); L.coins.push({x: p.x + p.w / 2, y: p.y - 26}); go(R(24, 44), R(-20, 10), wide()); guard(); },
    down(k = 3 + r() * 3 | 0) { for (let i = 0; i < k; i++) { const t = odd(); go(R(22, 48) + 18 * d, R(38, 74), size(t, R(70, 112) - 18 * q), t); if (t === 'isle' && n >= 6 && p.w > 78 && r() < .2 + .25 * d) L.spikes.push({x: p.x + p.w / 2 | 0, y: p.y}); } go(R(30, 50), R(0, 30), wide()); guard(); },
    drop() { const o = go(R(16, 26), R(130, 190), wide()); for (let i = 0; i < 5; i++) L.coins.push({x: dir > 0 ? p.x + 26 : p.x + p.w - 26, y: o.y + 8 + i * 24}); guard(); },
    bounce(k = 1 + (n > 20) + (n > 60)) { for (let i = 0; i < k; i++) { go(R(26, 44), R(-8, 12), 70, 'cap'); const c = p; go(R(14, 30), -R(84, 98), R(92, 130) - 24 * q); for (let j = 0; j < 3; j++) L.coins.push({x: c.x + 35, y: c.y - 46 - j * 22}); } guard(); },
    slide(k = 2 + (d * 2 | 0)) { for (let i = 0; i < k; i++) { go(R(24, 40), R(-22, 20), 66 - 12 * q, 'slide'); L.coins.push({x: p.x + p.w / 2, y: p.y - 26}); } go(R(26, 40), R(-10, 10), wide()); guard(); },
    // ---- these need gear ----
    far() { const o = p, gap = R(360, 400) + 35 * d; go(gap, R(-4, 34), Math.max(130, wide())); p.via = 'glide'; for (let i = 0; i < 6; i++) L.coins.push({x: dir > 0 ? o.x + o.w + 110 + i * 42 : o.x - 110 - i * 42, y: o.y - 122 + i * 5}); },
    rings(k = 1 + (n > 40) + (n > 90 && r() < .5)) { const o = p, list = []; let x = dir > 0 ? o.x + o.w : o.x, y = o.y; for (let i = 0; i < k; i++) { x += dir * (i ? R(165, 190) : R(138, 152)); y += i ? -R(20, 75) : -R(122, 140); const h = {x: x | 0, y: Math.max(-640, y) | 0}; L.hooks.push(h); list.push(h); L.coins.push({x: h.x, y: h.y - 34}); } const w = Math.max(110, R(140, 200) - 30 * q); y = list.at(-1).y + R(28, 38); p = add(dir > 0 ? x + R(62, 82) : x - R(62, 82) - w, w, y); p.rings = list; },
    // an energy wall across an island: dash through it
    wall() { go(R(34, 56) + d * R(6, 40), R(-24, 24), R(235, 275)); L.walls.push({x: p.x + p.w * .52 | 0, y: p.y}); for (let i = 0; i < 3; i++) L.coins.push({x: p.x + p.w * .52 + dir * (34 + i * 20), y: p.y - 20}); },
    combo() { const o = p, x0 = dir > 0 ? o.x + o.w : o.x, a = {x: x0 + dir * R(335, 375) | 0, y: o.y - R(84, 104) | 0}, b = {x: a.x + dir * R(105, 130) | 0, y: a.y - R(105, 130) | 0}; L.hooks.push(a, b); for (let i = 0; i < 4; i++) L.coins.push({x: x0 + dir * (120 + i * 44), y: o.y - 122 + i * 5}); const w = Math.max(120, R(150, 210) - 30 * q); p = add(dir > 0 ? b.x + R(62, 80) : b.x - R(62, 80) - w, w, b.y + R(28, 38)); p.via = 'glide'; p.rings = [a, b]; },
    // climb, run back over the top, climb again, then carry on
    switchback() { parts.climb(3); dir = -1; parts.flat(2 + (n > 30)); parts.climb(3); dir = 1; parts.flat(3 + (n > 30)); },
  };
  const from = {flat: 1, climb: 2, stairs: 1, down: 2, drop: 3, bounce: 5, switchback: 7, slide: 8, far: 11, rings: 21, combo: 31, wall: 31}, total = 3 + Math.min(8, n / 9 | 0); let was = 'flat'; parts.flat(1);
  for (let i = 0; i < total; i++) {
    const high = p.base < -170, low = p.base > 70;
    const can = Object.keys(parts).filter(k => from[k] <= n && k !== was && !(high && 'climb stairs bounce switchback rings combo'.includes(k)) && !(low && (k === 'down' || k === 'drop')) && !(k === 'switchback' && p.base < 60));
    const must = i === 0 && n > 1 ? 'climb' : i === 1 && n > 10 ? (n > 20 && n % 2 ? 'rings' : 'far') : i === 3 && n > 30 ? 'wall' : i === 2 && n > 20 ? (n > 30 ? 'combo' : n % 2 ? 'far' : 'rings') : '';
    was = must || can[r() * can.length | 0] || 'flat'; parts[was]();
  }
  go(R(34, 54), R(-10, 20), 300); L.portal = {x: p.x + 170, y: p.y};
  const len = L.path.length; L.hunts = (n < 16 ? [] : n < 40 ? [.4] : n < 70 ? [.3, .65] : n < 130 ? [.25, .5, .75] : [.2, .4, .6, .8]).map(k => k * len | 0);
  if (n >= 8) { const m = L.path.slice(len * .4 | 0).find(o => o.kind === 'isle' && o.w > 90); if (m) L.heart = {x: m.x + m.w / 2, y: m.y - 46}; }
  return L;
}

// how far down counts as falling: a little below the lowest platform nearby
function pit(s) { let y = -1e9; for (const p of s.L.plats) if (p.x < s.x + 300 && p.x + p.w > s.x - 300 && !p.drop) y = Math.max(y, p.base); return (y < -1e8 ? 172 : y) + 115; }

function pilot(s) {
  const L = s.L, P = L.path, i = Math.min(s.at, P.length - 1), p = P[i], T = P[Math.min(i + 1, P.length - 1)], clampX = (o, m) => Math.max(o.x + m, Math.min(o.x + o.w - m, s.x));
  s.fire = L.foes.some(e => !e.dead && Math.abs(e.x - s.x) < 230 && Math.abs(e.y - s.y) < 150);
  if (L.walls.some(q => Math.abs(q.x - s.x) < 46 && Math.abs(q.x - s.x) > 6 && Math.abs(q.y - s.y) < 60 && (q.x - s.x) * (T.x + T.w / 2 - s.x || 1) > 0)) { s.mv = Math.sign(T.x + T.w / 2 - s.x); dash(s); if (s.ground) { s.hold = false; return; } }
  if (gearPilot(s, p, T)) return;
  if (p === T) { s.mv = Math.sign(L.portal.x - s.x); s.hold = false; const k = L.spikes.some(k => Math.abs(k.x - s.x) < 34); if (k && s.ground) jump(s); return; }
  const right = T.x + T.w / 2 > p.x + p.w / 2, over = T.x < p.x + p.w && T.x + T.w > p.x, D = right ? T.x - p.x - p.w : p.x - T.x - T.w, dirn = right ? 1 : -1;
  if (s.ground) {
    s.hold = false; const from = over && T.y < p.y ? Math.max(p.x + 6, Math.min(p.x + p.w - 6, T.x + T.w / 2)) : right ? p.x + p.w - 3 : p.x + 3, far = from - s.x; s.mv = Math.abs(far) < 4 ? 0 : Math.sign(far);
    const wait = (T.kind === 'slide' || p.kind === 'slide') && D > 84 && !(p.crack !== undefined);
    if (Math.abs(far) < 7) { if (wait) { s.mv = 0; return; } s.mv = over ? 0 : dirn; if (!(T.y > p.y + 12 && D < 34)) jump(s); else s.mv = dirn; return; }
    const ahead = x => (x - s.x) * s.mv > -6 && (x - s.x) * s.mv < 38; if (L.spikes.some(k => Math.abs(k.y - s.y) < 8 && ahead(k.x)) || L.foes.some(e => !e.dead && Math.abs(e.y - s.y) < 30 && ahead(e.x)) || s.bolts.some(b => Math.abs(b.y - s.y + 14) < 16 && Math.abs(b.x - s.x) < 34)) jump(s);
    return;
  }
  const tx = clampX(T, Math.min(14, T.w / 3)), home = s.x > p.x && s.x < p.x + p.w && s.y < p.y; s.mv = Math.abs(tx - s.x) < 4 ? 0 : Math.sign(tx - s.x);
  if (s.vy > -25 && s.jumps && s.y > T.y - 10 && (!home || T.y < p.y - 30)) jump(s);
  s.hold = s.vy > 0 && s.y < T.y && Math.abs(tx - s.x) > 16;
}
