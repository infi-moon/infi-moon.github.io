// Boss arenas, boss behaviour, the hunting enemies, and their art.
const FLOOR = 150, LAST = 200, ELITE_PAINT = 8;
const BOSS = {
  stomper: {name: 'Stomper', w: 20, h: 42, at: 'First at level 10', note: 'Leaps at you and sends shockwaves along the floor. Jump the waves.'},
  hornet: {name: 'Hornet', w: 27, h: 22, at: 'First at level 20', note: 'A gunship that switches between aimed bursts and bombing runs.'},
  mole: {name: 'Mole', w: 15, h: 40, at: 'First at level 30', note: 'Digs under your feet and drills up. Watch the dust, then shoot while it is stuck.'},
  tank: {name: 'Breaker', w: 32, h: 30, at: 'First at level 40', note: 'Lobs shells, then revs up and charges across the arena.'},
  serpent: {name: 'Serpent', w: 14, h: 22, at: 'First at level 50', note: 'A flying worm that dives at you. Only the head takes damage.'},
  spider: {name: 'Weaver', w: 24, h: 24, at: 'First at level 60', note: 'Clings to the ceiling, drops on you, then climbs back up. Hit it while it is down.'},
  prime: {name: 'Overlord Zyx', w: 42, h: 26, at: 'Level 200', note: 'The flagship of the army.'},
  ufo: {name: 'Mothership', w: 42, h: 26, at: 'Level 100', note: 'Fires down at you and burns the spot where you were standing.'},
};
const isBoss = n => n % 10 === 0;
const LINEUP = {1: 'stomper', 2: 'hornet', 3: 'mole', 4: 'tank', 5: 'serpent', 6: 'spider', 7: 'stomper hornet', 8: 'mole tank', 9: 'serpent hornet', 10: 'ufo', 11: 'spider stomper', 12: 'tank hornet', 13: 'serpent stomper', 14: 'spider hornet', 15: 'tank serpent', 16: 'stomper mole', 17: 'spider serpent', 18: 'hornet tank', 19: 'stomper spider', 20: 'prime'};
const bossesAt = n => LINEUP[n / 10].split(' ');
const makeBoss = (L, kind, hp, x, n) => L.foes.push({kind, boss: true, hunt: true, lv: n, hp, max: hp, x, ox: x, y: 'hornet ufo prime serpent spider'.includes(kind) ? 70 : FLOOR, oy: FLOOR, p: L.plats[0], t: 0, cd: 1.4 + L.foes.length, gun: 1, vx: 0, vy: 0, hit: 0, sh: 0, say: 0, q: 0, qt: 0, st: 'wait', face: -1, hidden: false});
const dps = G => G.dps || G.dmg * (G.pellets || 1) / (G.burst ? (G.rate * (G.burst - 1) + G.rest) / G.burst : G.rate);

function buildArena(n) {
  const L = {n, sp: RUN, path: [], d: hardAt(n), era: eraOf(n), end: 1e9, arena: {x0: 0, x1: 420}, plats: [], foes: [], spikes: [], coins: [], hunts: [], crates: [], heart: null, portal: {x: 1e9, y: 0}};
  L.plats.push({x: -160, w: 740, y: FLOOR, base: FLOOR, kind: 'isle', seed: n, dy: 0, hit: 0});
  const who = bossesAt(n), G = GUNS.filter(q => q.at < n).pop() || GUNS[0];      // balanced for the gun before this one
  if (n >= 70 || 'hornet tank serpent'.includes(who[0])) for (const x of [62, 272]) L.plats.push({x, w: 86, y: 106, base: 106, kind: 'lift', amp: 0, seed: 0, dy: 0, hit: 0});
  if (n === LAST) { const u = dps(G); L.army = [                    // the last battle comes in waves
    s => { for (const x of [30, 390, 60, 360, 90, 330]) newFoe(s, 'trooper', x, -20 - x % 40); for (const x of [140, 280]) newFoe(s, 'wasp', x, 20); },
    s => { makeBoss(L, 'stomper', u * 7, 340, n); newFoe(s, 'trooper', 30, -20); newFoe(s, 'trooper', 390, -40); newFoe(s, 'stalker', 20, 60); },
    s => { makeBoss(L, 'serpent', u * 7, 330, n); newFoe(s, 'trooper', 30, -40); newFoe(s, 'bomber', 60, 40); newFoe(s, 'trooper', 390, -20); },
    s => { makeBoss(L, 'prime', u * 25, 210, n); }]; return L; }
  who.forEach((kind, i) => makeBoss(L, kind, dps(G) * (n === 100 ? 48 : 10 + Math.min(n, 100) * .09) / (who.length > 1 ? 2.3 : 1), 330 - i * 60, n));
  return L;
}

const bolt = (s, x, y, vx, vy, o = {}) => sfx(s, 'zap') || s.bolts.push({x, y, vx, vy, g: 0, ...o});
function aimed(s, x, y, v, off = 0, carry = 0) { const a = Math.atan2(s.y - 16 - y, s.x - x) + off; bolt(s, x, y, Math.cos(a) * v + carry, Math.sin(a) * v); }
const blast = (s, x, y, c) => { sfx(s, 'blast'); spark(s, x, y, 12, c, 95, .4); s.rings.push({x, y, r: 3, v: 90, life: .2, c: c[0]}); };

// ---------- enemies that come after you ----------
function newFoe(s, kind, x, y) { const n = s.n, hp = foeHp(n) * FOES[kind].hp; const floor = s.L.arena && 'trooper splitter hopper guard'.includes(kind), e = {kind, lv: n, hp, max: hp, hunt: true, x, ox: x, y, oy: floor ? FLOOR : y, p: s.L.plats[0], t: 0, cd: 1 + Math.random(), turn: 0, vx: 0, vy: 0, hit: 0, sh: 0, say: 0, age: 0, face: 1}; s.L.foes.push(e); return e; }
function hunterThink(s, e, dx, dt) {
  const L = s.L, pace = L.arena ? 90 : 112 + 46 * L.d;
  if (e.kind === 'stalker') {                              // runs, leaps gaps, and jets back up if it falls
    const want = Math.abs(dx) < 6 ? 0 : dx < 0 ? pace : -pace, oldY = e.y; if (Math.abs(dx) > 340) { e.x = s.x + Math.sign(dx) * 250; e.y = s.y - 60; e.vy = 0; } e.vx += (want - e.vx) * Math.min(1, dt * 5); e.face = dx < 0 ? 1 : -1;
    e.x += e.vx * dt; e.vy += GRAV * dt; e.y += e.vy * dt; e.cd -= dt; e.air = true;
    if (e.vy >= 0) for (const p of L.plats) if (e.x > p.x - 5 && e.x < p.x + p.w + 5 && oldY <= p.y - p.dy + 4 && e.y >= p.y) {
      e.y = p.y; e.vy = 0; e.air = false; const ahead = e.x + Math.sign(e.vx) * 16;
      if (s.y < e.y - 34) e.vy = -Math.min(520, Math.sqrt(2 * GRAV * (e.y - s.y + 26))); else if (s.y < e.y + 30 && (ahead > p.x + p.w || ahead < p.x)) e.vy = -355; else if (e.cd < 0 && Math.abs(dx) < 95) { e.vy = -285; e.cd = .9; } break;
    }
    if (e.y > s.y + 130) { e.y = s.y + 130; e.vy = -570; spark(s, e.x, e.y, 14, ['#ffb732', '#fff0dc'], 70, .4); }
  }
  if (e.kind === 'wasp') {                                 // keeps pace above you and shoots
    if ((Math.abs(dx) > 230 || Math.abs(e.y - s.y) > 200) && !e.awake) { e.x = e.ox + Math.sin(e.t * 1.8) * 34; e.y = e.oy + Math.sin(e.t * 3.1) * 15; e.face = Math.cos(e.t * 1.8) > 0 ? 1 : -1; return; } e.awake = true; e.age = (e.age || 0) + dt; e.face = dx < 0 ? 1 : -1;
    const tx = s.x + (L.arena ? Math.sin(e.t * .9 + e.ox) * 130 : Math.sin(e.t * 1.2 + e.ox) * 115), ty = e.age > 14 && !L.arena ? s.y - 320 : s.y - 66 + Math.sin(e.t * 2.6) * 24;
    e.x += (s.vx * .7 + (tx - e.x) * 1.7) * dt; e.y += (ty - e.y) * 2 * dt; e.cd -= dt; if (e.y < s.y - 270) e.dead = true;
    if (e.cd < 0 && Math.abs(e.y - s.y) < 150) { e.cd = L.arena ? 3.4 : 2.1 - .7 * L.d; aimed(s, e.x, e.y - 8, 110, 0, s.vx * .5); }
  }
  if (e.kind === 'bomber') {
    if ((Math.abs(dx) > 230 || Math.abs(e.y - s.y) > 200) && !e.awake) { e.x = e.ox + Math.sin(e.t * 1.2) * 30; e.y = e.oy + Math.sin(e.t * 2) * 10; return; } e.awake = true; const vx = Math.max(-60, Math.min(60, -dx)) + Math.cos(e.t * 1.9) * 70; e.oy += (s.y - 88 - e.oy) * Math.min(1, dt * .9); e.x += vx * dt; e.y = e.oy + Math.sin(e.t * 2.4) * 13; e.face = vx > 0 ? 1 : -1; e.cd -= dt;
    if (e.cd < 0 && Math.abs(dx) < 110) { e.cd = .95 - .3 * L.d; bolt(s, e.x, e.y, vx * .4, 10, {g: 330, bomb: 1}); }
  }
}

// the army at level 200: the next wave arrives when the last one is gone
function army(s) { const L = s.L; if (!L.army?.length || s.pick || s.phase !== 'run' || L.foes.some(e => !e.dead)) return; L.wave = (L.wave || 0) + 1; L.army.shift()(s); s.shake = 8; sfx(s, 'alert'); say(s, L.army.length ? 'WAVE ' + L.wave : 'OVERLORD ZYX', 210, 70, '#ff9d85'); if (L.wave > 1) L.heart = {x: 210, y: FLOOR - 34}; }
// ---------- late-game enemies ----------
function lateThink(s, e, dx, dt) {
  const L = s.L, lo = (L.arena ? L.arena.x0 : e.p.x) + 10, hi = (L.arena ? L.arena.x1 : e.p.x + e.p.w) - 10, near = Math.abs(dx) < 280 && Math.abs(e.y - s.y) < 130;
  if (e.kind === 'sniper') {
    if (e.lock > 0) { e.lock -= dt; if (e.lock > .18) { e.ax = s.x; e.ay = s.y - 16; } if (e.lock <= 0) { const x = e.x + e.face * 14, y = e.y - 12, a = Math.atan2(e.ay - y, e.ax - x); bolt(s, x, y, Math.cos(a) * 360, Math.sin(a) * 360); e.cd = 2; } } else { e.face = dx < 0 ? 1 : -1; e.cd -= dt; if (e.cd < 0 && near && Math.abs(dx) > 30) { e.lock = 1; sfx(s, 'warn'); } }
  }
  if (e.kind === 'splitter') { e.cd -= dt; e.vy += 620 * dt; e.y += e.vy * dt; if (e.y < e.oy) e.x = Math.max(lo, Math.min(hi, e.x + e.face * 62 * dt)); if (e.y >= e.oy) { e.y = e.oy; e.vy = 0; if (e.cd < 0 && near) { e.face = dx < 0 ? 1 : -1; e.vy = -190; e.cd = .7; } } }
  if (e.kind === 'trooper') {
    if (e.y < e.oy || e.vy) { e.vy += GRAV * dt; e.y += e.vy * dt; if (e.y >= e.oy) { e.y = e.oy; e.vy = 0; } }
    if (!near) return; e.face = dx < 0 ? 1 : -1; const d = Math.abs(dx); e.x = Math.max(lo, Math.min(hi, e.x + (d > 125 ? e.face : d < 70 ? -e.face : 0) * 52 * dt)); e.cd -= dt;
    if (e.cd < 0) { e.q = (e.q || 0) + 1; aimed(s, e.x + e.face * 13, e.y - 12, 150); e.cd = e.q % 3 ? .16 : 1.9 - .5 * L.d; }
  }
}
// ---------- bosses ----------
function bossThink(s, e, dt) {
  const A = s.L.arena, d = s.L.d, rage = e.hp < e.max * .5, px = s.x, keep = (x, m = 30) => Math.max(A.x0 + m, Math.min(A.x1 - m, x));
  if (s.pick) { e.t -= dt; return; }                       // waits until you have the new gun
  if (rage && !e.fed) { e.fed = true; s.shake = 6; s.L.heart = {x: 210, y: FLOOR - 34}; say(s, 'ANGRY', e.x, e.y - BOSS[e.kind].h - 14, '#ff9d85'); }
  if (e.kind !== 'tank' || e.st === 'wait') e.face = px < e.x ? -1 : 1; e.cd -= dt;

  if (e.kind === 'stomper') {
    if (e.st === 'wait' && e.cd < 0) { const T = rage ? .68 : .85; e.st = 'jump'; e.vy = -GRAV * T / 2; e.vx = (keep(px) - e.x) / T; }
    else if (e.st === 'jump') { e.vy += GRAV * dt; e.y += e.vy * dt; e.x += e.vx * dt; if (e.y >= FLOOR && e.vy > 0) { e.y = FLOOR; e.st = 'wait'; e.hops = (e.hops || 0) + 1; e.cd = rage ? .6 : 1.05; sfx(s, 'thud'); s.shake = 8; spark(s, e.x, FLOOR, 16, ['#fff6df', '#b4b7c2'], 110, .4); for (const k of [-1, 1]) s.waves.push({x: e.x + k * 18, v: k * (120 + 55 * d)}); if (rage && e.hops % 2 === 0) for (let i = -2; i < 3; i++) bolt(s, e.x, e.y - 40, i * 48, -190, {g: 420}); } }
  }
  if (e.kind === 'hornet') {
    e.x = 210 + Math.sin(e.t * (rage ? .95 : .7)) * 168; e.y = 72 + Math.sin(e.t * 2) * 9;
    if (e.cd < 0 && !e.q) { e.mode = !e.mode; e.q = e.mode ? (rage ? 5 : 3) : 6; e.qt = 0; }
    if (e.q) { e.qt -= dt; if (e.qt < 0) { e.q--; if (e.mode) { e.qt = .17; aimed(s, e.x + e.face * 24, e.y - 6, 125 + 45 * d); } else { e.qt = .24; bolt(s, e.x, e.y, 0, 20, {g: 300, bomb: 1}); } if (!e.q) e.cd = rage ? .8 : 1.4; } }
  }
  if (e.kind === 'mole') {
    if (e.st === 'wait') { e.st = 'under'; e.cd = 1.6; e.y = FLOOR + 60; }
    e.hidden = e.st === 'under' || e.st === 'warn';
    if (e.st === 'under') { e.x += Math.sign(px - e.x) * Math.min(Math.abs(px - e.x), (95 + 55 * d) * dt); if (Math.random() < .4) spark(s, e.x + R(-8, 8), FLOOR, 1, ERAS[s.L.era].rock[4], 50, .35); if (e.cd < 0) { e.st = 'warn'; e.cd = rage ? .42 : .55; } }
    else if (e.st === 'warn') { s.shake = Math.max(s.shake, 2); spark(s, e.x + R(-14, 14), FLOOR, 1, ['#f5c431', '#fff6df'], 90, .4); if (e.cd < 0) { e.st = 'up'; e.y = FLOOR + 34; e.vy = -380; sfx(s, 'thud'); s.shake = 7; } }
    else if (e.st === 'up') { const v = e.vy; e.vy += 800 * dt; e.y += e.vy * dt; if (v < 0 && e.vy >= 0) for (let i = 0, k = rage ? 7 : 5; i < k; i++) bolt(s, e.x, e.y - 20, (i - (k - 1) / 2) * 42, -120, {g: 330}); if (e.vy > 0 && e.y >= FLOOR + 4) { e.y = FLOOR + 4; e.st = 'stuck'; e.cd = rage ? 1.3 : 1.9; s.shake = 5; } }
    else if (e.st === 'stuck' && e.cd < 0) e.st = 'dig';
    else if (e.st === 'dig') { e.y += 130 * dt; if (e.y > FLOOR + 56) { e.st = 'under'; e.cd = rage ? .9 : 1.4; } }
  }
  if (e.kind === 'tank') {
    if (e.st === 'wait') { e.x = keep(e.x + Math.sign(Math.abs(px - e.x) < 150 ? e.x - px : px - e.x) * 34 * dt, 36); e.gun -= dt; if (e.gun < 0) { e.gun = rage ? .75 : 1.15; const T = 1.05, q = 480; bolt(s, e.x + e.face * 22, e.y - 28, (px - e.x - e.face * 22) / T + R(-12, 12), (14 - q * T * T / 2) / T, {g: q, bomb: 1}); spark(s, e.x + e.face * 26, e.y - 30, 6, ['#ffb732', '#fff0dc'], 60, .25); } if (e.cd < 0) { e.st = 'rev'; e.cd = .75; } }
    else if (e.st === 'rev') { spark(s, e.x - e.face * 30, FLOOR - 4, 1, ['#fff6df', '#8e97a8'], 80, .4); if (e.cd < 0) { e.st = 'dash'; e.vx = e.face * (215 + 70 * d); } }
    else if (e.st === 'dash') { e.x += e.vx * dt; spark(s, e.x - e.face * 28, FLOOR - 2, 1, '#ffb732', 50, .25); if (e.x < A.x0 + 34 || e.x > A.x1 - 34) { e.x = keep(e.x, 34); e.st = 'wait'; e.cd = rage ? 2 : 3.2; s.shake = 7; if (rage) s.waves.push({x: e.x - e.face * 30, v: -e.face * 170}); } }
  }
  if (e.kind === 'serpent') {
    const go = e.goal ||= {x: 80, y: 60, t: 0}; e.cd -= dt * .5; go.t -= dt; const hx = e.x, hy = e.y - 11;
    if (go.t < 0 || Math.hypot(go.x - hx, go.y - hy) < 22) { e.dive = !e.dive; e.goal = e.dive ? {x: keep(px), y: s.y - 14, t: 2.2} : {x: R(50, 370), y: R(35, 75), t: 2.2}; if (!e.dive) for (let i = -1; i < 2; i++) aimed(s, hx, hy, 130 + 30 * d, i * .28); else sfx(s, 'alert'); }
    const want = Math.atan2(e.goal.y - hy, e.goal.x - hx), q = Math.atan2(Math.sin(want - (e.a ?? 0)), Math.cos(want - (e.a ?? 0))), turn = (rage ? 4.2 : 3.3) * dt, v = (e.dive ? 165 : 120) + 30 * d + (rage ? 20 : 0); e.a = (e.a ?? 0) + Math.max(-turn, Math.min(turn, q));
    e.x += Math.cos(e.a) * v * dt; e.y = Math.min(FLOOR - 2, e.y + Math.sin(e.a) * v * dt); e.face = Math.cos(e.a) > 0 ? 1 : -1; (e.trail ||= []).unshift([e.x, e.y - 11]); if (e.trail.length > 110) e.trail.pop();
    for (let i = 1; i <= 9; i++) { const p = e.trail[i * 11]; if (p && Math.abs(p[0] - s.x) < 11 && p[1] > s.y - 32 && p[1] < s.y + 4) hurt(s); }
  }
  if (e.kind === 'spider') {
    if (e.st === 'wait') { e.y = 64 + Math.sin(e.t * 5) * 2; e.x += Math.sign(px - e.x) * Math.min(Math.abs(px - e.x), (75 + 45 * d) * dt); e.gun -= dt; if (e.gun < 0) { e.gun = rage ? 1.2 : 1.7; for (const o of rage ? [-.22, 0, .22] : [0]) aimed(s, e.x, e.y - 4, 130 + 30 * d, o); } if (e.cd < 0 && Math.abs(px - e.x) < 30) { e.st = 'aim'; e.cd = rage ? .5 : .65; sfx(s, 'warn'); } }
    else if (e.st === 'aim') { s.shake = Math.max(s.shake, 1.5); if (e.cd < 0) { e.st = 'drop'; e.vy = 260; } }
    else if (e.st === 'drop') { e.vy += 1100 * dt; e.y += e.vy * dt; if (e.y >= FLOOR) { e.y = FLOOR; e.st = 'down'; e.cd = rage ? .9 : 1.4; sfx(s, 'thud'); s.shake = 8; spark(s, e.x, FLOOR, 14, ['#fff6df', '#b4b7c2'], 110, .4); for (const k of [-1, 1]) s.waves.push({x: e.x + k * 20, v: k * (105 + 40 * d)}); } }
    else if (e.st === 'down' && e.cd < 0) e.st = 'climb'; else if (e.st === 'climb') { e.y -= 150 * dt; if (e.y <= 64) { e.st = 'wait'; e.cd = rage ? 1 : 1.7; } }
  }
  if (e.kind === 'ufo' || e.kind === 'prime') {
    const P = e.kind === 'prime', part = e.hp / e.max, k = P ? (part > .72 ? 1 : part > .3 ? 2 : 3) : part > .67 ? 1 : part > .34 ? 2 : 3;
    if (P) { e.sweep = (e.sweep ?? 5) - dt; if (e.sweep < 0) { e.sweep = 6.5 - k; s.lasers.push({y: FLOOR - 11, warn: .9, life: .34}); sfx(s, 'warn'); } e.call = (e.call ?? 9) - dt; if (e.call < 0) { e.call = 9; if (s.L.foes.filter(q => !q.dead && !q.boss).length < 2) newFoe(s, 'trooper', px < 210 ? 395 : 25, -20); } }
    if (k !== (e.k || 1)) { s.shake = 9; say(s, k === 2 ? 'SHIELDS DOWN' : 'CORE EXPOSED', e.x, e.y - 40, '#ff9d85'); if (!s.L.foes.some(q => q.kind === 'wasp' && !q.dead)) newFoe(s, 'wasp', px < 210 ? 400 : 20, 30); s.L.heart = {x: px < 210 ? 300 : 120, y: FLOOR - 34}; e.cd = 1.8; } e.k = k;
    e.x = keep(e.x + Math.max(-1, Math.min(1, (px - e.x) / 40)) * (40 + 14 * k) * dt, 44); e.y = 62 + Math.sin(e.t * 1.7) * 5;
    e.gun -= dt; if (e.gun < 0) { e.gun = 1.4 - .12 * k; const m = k > 1 ? 3 : 1; for (let i = 0; i < m; i++) aimed(s, e.x, e.y + 2, 116 + 8 * k, (i - (m - 1) / 2) * .34); }
    if (e.cd < 0 && !e.q) { e.turn = (e.turn || 0) + 1; if (k === 3 && e.turn % 2 === 0) { const o = R(0, 88); for (let x = o - 88; x < A.x1 + 40; x += 88) s.beams.push({x, w: 19, warn: 1, life: .5}); e.cd = 2.6; } else { e.q = k + (k > 1); e.qt = 0; } }
    if (e.q) { e.qt -= dt; if (e.qt < 0) { e.q--; e.qt = .5; s.beams.push({x: px, w: 14, warn: .85, life: .42}); sfx(s, 'warn'); if (!e.q) e.cd = 2.5 - .3 * k; } }
  }
}
function hazards(s, dt) {
  for (const w of s.waves) { w.x += w.v * dt; if (Math.abs(w.x - s.x) < 8 && s.y > FLOOR - 13) hurt(s); } s.waves = s.waves.filter(w => w.x > -30 && w.x < 450);
  for (const b of s.beams) { if (b.warn > 0) { b.warn -= dt; if (b.warn <= 0) { sfx(s, 'beam'); s.shake = Math.max(s.shake, 5); spark(s, b.x, FLOOR, 10, ['#d8ffe6', '#7be0a8'], 100, .35); } } else { b.life -= dt; if (Math.abs(b.x - s.x) < b.w + 3) hurt(s); } } s.beams = s.beams.filter(b => b.life > 0);
  for (const q of s.lasers) { if (q.warn > 0) { q.warn -= dt; if (q.warn <= 0) { sfx(s, 'beam'); s.shake = 6; } } else { q.life -= dt; if (s.y > q.y - 5 && s.y - 30 < q.y) hurt(s); } } s.lasers = s.lasers.filter(q => q.life > 0);      // floor laser: jump it
}

// Plays boss fights for the demos and the tests.
function bossPilot(s) {
  const A = s.L.arena, foes = s.L.foes.filter(e => !e.dead), b = foes[0]; s.fire = !s.pick; s.hold = false;
  if (s.pick) { s.mv = Math.sign(s.pick.x - s.x); return; } if (!b) { s.mv = 0; return; }
  const risk = x => { let r = Math.abs(x - 210) / 900; for (const m of s.beams) r += Math.abs(m.x - x) < m.w + 9 ? 5 : 0; for (const e of foes) if (e.y > 100 || e.hidden || e.st === 'jump') r += Math.max(0, 1 - Math.abs(e.x - x) / 75) * 3; for (const q of s.bolts) { const t = .35; r += Math.max(0, 1 - Math.hypot(q.x + q.vx * t - x, q.y + q.vy * t - s.y + 15) / 26) * 2; } return r; };
  const q0 = s.ammo[s.gun], want = !endless(s) && q0 && q0.m + q0.r < GUNS[s.gun].total * .6 ? s.L.crates[0] : null;
  let best = 1e9, go = s.x; for (let x = Math.max(A.x0 + 10, s.x - 95); x <= Math.min(A.x1 - 10, s.x + 95); x += 10) { const r = risk(x) + Math.abs(x - s.x) / 500 + (want ? Math.abs(x - want.x) / 130 : 0); if (r < best) { best = r; go = x; } }
  s.mv = Math.abs(go - s.x) < 6 ? 0 : Math.sign(go - s.x);
  const wave = s.waves.some(w => (s.x - w.x) * w.v > 0 && Math.abs(w.x - s.x) < 26), low = s.bolts.some(q => Math.hypot(q.x - s.x, q.y - s.y + 14) < 26 && !q.g), ram = foes.some(e => e.st === 'dash' && (s.x - e.x) * e.vx > 0 && Math.abs(e.x - s.x) < 72);
  const sweep = s.lasers.some(q => q.warn < .12); if (sweep) s.hold = true;
  if (s.ground && (wave || low || ram || sweep)) jump(s); else if (!s.ground && s.vy > -20 && s.jumps && ram) jump(s);
}

// ---------- art ----------
const bossArt = memo((name, f = 0, hit = 0) => {
  const kind = name === 'prime' ? 'ufo' : name;
  const s = spr(110, 70), b = 64, st = '#5b6377', sl = '#8e97a8', dk = '#2c3041', hz = '#f5c431', ey = '#fff2c4';
  const haz = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.px(x + i, y + j, (i + j) % 8 < 4 ? hz : '#262029'); };
  if (kind === 'stomper') {
    const u = f === 1 ? 7 : 0, t = f === 2 ? 5 : 0;
    for (const x of [38, 72]) { s.line(x + (x < 50 ? 6 : -6), b - 22 + u, x, b - 11 + u / 2 - t, 7, dk).line(x, b - 11 + u / 2 - t, x, b - 4 - t, 6, st).rect(x - 8, b - 5 - t, 17, 6, sl).rect(x - 8, b - 1 - t, 17, 2, dk); }
    s.oval(55, b - 30 + u, 22, 15, '#7a2f42').oval(55, b - 32 + u, 21, 13, '#b04a55').oval(52, b - 38 + u, 13, 5, '#cf6c6c').rect(33, b - 27 + u, 45, 5, st).rect(33, b - 27 + u, 45, 1, sl); haz(40, b - 22 + u, 31, 4);
    s.rect(38, b - 37 + u, 19, 7, dk).rect(40, b - 35 + u, 15, 3, '#ff7a5c').rect(43, b - 35 + u, 5, 3, ey).rect(64, b - 49 + u, 5, 9, dk).rect(71, b - 46 + u, 4, 8, dk).rect(64, b - 50 + u, 5, 2, sl);
  }
  if (kind === 'hornet') {
    const w = [15, 11, 4, 11][f]; for (const x of [27, 83]) s.rect(x - 2, b - 24, 5, 8, st).rect(x - w, b - 27, w * 2 + 1, 2, '#d5dde2').rect(x - 6, b - 17, 13, 5, dk);
    s.rect(27, b - 17, 57, 4, st).oval(55, b - 12, 23, 9, '#9a6427').oval(55, b - 14, 22, 8, '#d89c3a').rect(40, b - 21, 26, 2, '#f4cf74'); for (const x of [56, 64, 71]) s.rect(x, b - 19, 4, 14, '#3a3342');
    s.oval(40, b - 13, 7, 5, dk).rect(36, b - 15, 6, 2, '#7fe4f5').rect(24, b - 8, 16, 4, dk).rect(22, b - 8, 3, 4, sl).rect(50, b - 4, 14, 4, dk).rect(54, b - 1, 6, 2, '#ff7a5c').line(77, b - 12, 90, b - 22, 3, '#9a6427');
  }
  if (kind === 'mole') {
    for (let y = 0; y < 28; y++) { const k = y * .52 + 1; for (let x = -k; x <= k; x++) s.px(55 + x, b - 48 + y, (Math.floor(x + y * 1.4 - f * 2) % 8 + 8) % 8 < 3 ? dk : x > k * .25 ? '#d5dde2' : sl); }
    s.rect(38, b - 21, 35, 4, st).rect(38, b - 21, 35, 1, sl).rect(41, b - 17, 29, 17, '#2c617c').rect(41, b - 17, 25, 13, '#4796ab').rect(44, b - 15, 12, 5, dk).rect(46, b - 14, 3, 3, ey).rect(52, b - 14, 3, 3, ey); haz(41, b - 6, 29, 4); for (const x of [34, 71]) s.rect(x, b - 15, 6, 14, dk).rect(x + 1, b - 13 + f, 4, 2, sl).rect(x + 1, b - 8 + f, 4, 2, sl);
  }
  if (kind === 'tank') {
    s.rect(22, b - 13, 66, 13, dk).oval(24, b - 6, 6, 6, dk).oval(86, b - 6, 6, 6, dk); for (let i = 0; i < 9; i++) s.rect(21 + i * 8 - f * 2, b - 14, 4, 2, st).rect(21 + i * 8 + f * 2 - 3, b - 1, 4, 2, st); for (const x of [29, 42, 55, 68, 81]) s.oval(x, b - 6, 4, 4, st).oval(x, b - 6, 1, 1, sl);
    s.rect(26, b - 24, 60, 10, '#56803a').rect(26, b - 24, 60, 2, '#b4cf4d').line(26, b - 23, 17, b - 14, 4, '#d5dde2').rect(42, b - 36, 30, 12, '#4d6f38').rect(42, b - 36, 26, 9, '#7fa83a').rect(44, b - 35, 16, 1, '#dfe58c').rect(16, b - 33, 27, 5, dk).rect(13, b - 34, 5, 7, st).rect(46, b - 32, 7, 3, '#ff7a5c').rect(76, b - 33, 3, 9, dk).rect(81, b - 31, 3, 7, dk); haz(60, b - 21, 20, 4);
  }
  if (kind === 'ufo') {
    s.oval(55, b - 22, 17, 14, '#2d5f66').oval(55, b - 22, 15, 12, '#4f9a98').oval(50, b - 28, 5, 3, '#c9f2e2').oval(55, b - 19, 6, 7, '#8fb85a').oval(52, b - 21, 2, 3, '#191722').oval(58, b - 21, 2, 3, '#191722');
    s.oval(55, b - 11, 45, 8, '#3d4554').oval(55, b - 13, 44, 6, '#8b94a3').oval(52, b - 15, 34, 3, '#c9d2d8').rect(11, b - 11, 89, 2, '#5b6377');
    for (let i = 0; i < 9; i++) s.rect(15 + i * 9, b - 8 + (i > 0 && i < 8 ? 1 : 0) + (i > 1 && i < 7 ? 1 : 0), 4, 3, (i + f) % 3 ? '#8a4b2c' : '#ffcf5a');
    s.oval(55, b - 2, 14, 3, dk).oval(55, b - 1, 9, 2, f % 2 ? '#d8ffe6' : '#7be0a8');
  }
  if (kind === 'serpent') {
    s.oval(55, b - 11, 15, 10, '#2f6b4a').oval(53, b - 12, 13, 8, '#4f9a5a').oval(50, b - 16, 8, 3, '#8fd07a').rect(38, b - 10, 14, 2, '#191722'); for (let i = 0; i < 4; i++) s.rect(39 + i * 4, b - 8 + (f & 1), 2, 3, '#f2efe6').rect(40 + i * 4, b - 12 - (f & 1), 2, 2, '#f2efe6');
    s.oval(50, b - 16, 3, 2, '#ffd24a').rect(49, b - 17, 2, 4, '#191722').line(62, b - 18, 74, b - 26, 3, '#8fd07a').line(64, b - 14, 78, b - 18, 3, '#4f9a5a').oval(39, b - 14, 1, 1, '#191722');
  }
  if (kind === 'spider') {
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const u = Math.sin(f * 1.57 + i * 1.3) * 3, x = 55 + k * (10 + i * 3), y = b - 14 + i, ex = 55 + k * (26 + i * 5), ey = b - 26 + i * 4 + u; s.line(x, y, ex, ey, 3, '#3a3342').line(ex, ey, ex + k * 3, b - 2 - (i + f) % 2, 2, '#5b6377'); }
    s.oval(55, b - 12, 16, 10, '#472a58').oval(55, b - 14, 15, 8, '#7a4f96').oval(50, b - 19, 8, 2, '#b08cc8').oval(55, b - 6, 8, 5, '#2c3041'); for (const [x, y, r] of [[49, 9, 2], [61, 9, 2], [53, 12, 1], [57, 12, 1], [45, 12, 1], [65, 12, 1]]) s.oval(x, b - y, r, r, '#ff5c7a').px(x - 1, b - y - 1, '#ffffff'); s.line(51, b - 3, 49, b + 1, 2, '#f2efe6').line(59, b - 3, 61, b + 1, 2, '#f2efe6');
  }
  if (name === 'prime') { const to = {'#8b94a3': '#8a2d3a', '#c9d2d8': '#d8606a', '#3d4554': '#3f1620', '#5b6377': '#ffd24a', '#4f9a98': '#7a4f96', '#2d5f66': '#472a58', '#c9f2e2': '#dcb3e2'}; s.a.forEach((c, i) => { if (to[c]) s.a[i] = to[c]; }); }
  s.rim(RIM); if (hit) s.a.forEach((c, i) => { if (c && c !== RIM) s.a[i] = '#' + rgb(c).map(v => Math.round(v + (255 - v) * .5).toString(16).padStart(2, '0')).join(''); }); return s.bake();
});
const mirror = (() => { const m = new WeakMap(); return c => { if (!m.has(c)) { const q = c.src.flip(1).bake(); m.set(c, q); } return m.get(c); }; })();
const bossFrame = (s, e) => e.kind === 'stomper' ? (e.st === 'jump' ? 2 : e.cd < .25 ? 1 : 0) : e.kind === 'ufo' || e.kind === 'prime' ? (s.t * 9 | 0) % 3 : e.kind === 'tank' && e.st === 'wait' ? (s.t * 5 | 0) % 4 : (s.t * 16 | 0) % 4;
const ring = memo(i => { const r = 10 - i * .6, s = spr(26, 26).oval(13, 13, r, r, '#2f6b4a').oval(12, 12, r - 1, r - 1, '#4f9a5a').oval(11, 9, r * .5, 1, '#8fd07a').rect(12, 2, 3, 4, '#ffd24a'); return s.rim(RIM).bake(); });
function drawBoss(s, e, g, X, Y) {
  if (e.kind === 'serpent') for (let i = 9; i > 0; i--) { const p = e.trail?.[i * 11]; if (p) g.drawImage(ring(i), X(p[0]) - 13, Y(p[1]) - 13); }
  if (e.kind === 'spider' && e.st !== 'down') { g.fillStyle = '#e8edf0'; g.fillRect(X(e.x), 0, 1, Math.max(0, Y(e.y) - 22)); }
  const a = bossArt(e.kind, bossFrame(s, e), +(e.hit > .03)); g.drawImage(e.face > 0 ? mirror(a) : a, X(e.x) - 55, Y(e.y) - 64 + ('ufo prime hornet'.includes(e.kind) ? 2 : 0)); }
function drawHazards(s, g, X, Y) {
  const A = s.L.arena; if (!A) return; const f = (n, hz) => (s.t * hz | 0) % n, fl = Y(FLOOR);
  for (const x of [A.x0 - 8, A.x1 + 4]) { const q = X(x); for (let y = 0; y < fl; y += 3) { g.fillStyle = (y / 3 + (s.t * 14 | 0)) % 5 ? '#f08a32' : '#fff0dc'; g.fillRect(q + (hash(y, s.t * 12 | 0) % 2), y, 3, 2); } g.fillStyle = RIM; g.fillRect(q - 3, fl - 12, 10, 12); g.fillStyle = '#8e97a8'; g.fillRect(q - 2, fl - 11, 8, 3); }
  for (const b of s.beams) {
    const x = X(b.x), w = Math.round(b.w);
    if (b.warn > 0) { g.fillStyle = '#ff6a4a'; if (f(2, 12)) { g.fillRect(x - w, 0, 1, fl); g.fillRect(x + w, 0, 1, fl); } for (let y = f(8, 30); y < fl; y += 8) g.fillRect(x - 1, y, 2, 3); g.fillRect(x - w, fl - 2, w * 2 + 1, 2); }
    else { const k = Math.round(w * Math.min(1, b.life * 9)); g.fillStyle = '#2f8f6a'; g.fillRect(x - k, 0, k * 2 + 1, fl); g.fillStyle = '#7be0a8'; g.fillRect(x - k + 3, 0, Math.max(0, k * 2 - 5), fl); g.fillStyle = '#f2fff4'; g.fillRect(x - (k >> 1), 0, k, fl); g.fillStyle = '#7be0a8'; for (let q = 0; q < 9; q++) g.fillRect(x - k - 5 + hash(q, s.t * 30 | 0) % (k * 2 + 10), fl - hash(q, 7, s.t * 30 | 0) % 14, 2, 2); }
  }
  for (const q of s.lasers) { const y = Y(q.y), x0 = X(A.x0), n = A.x1 - A.x0; if (q.warn > 0) { g.fillStyle = f(2, 14) ? '#ff6a4a' : '#fff0dc'; for (let x = f(10, 40); x < n; x += 10) g.fillRect(x0 + x, y, 5, 1); } else { g.fillStyle = '#9c2727'; g.fillRect(x0, y - 6, n, 12); g.fillStyle = '#ff6a4a'; g.fillRect(x0, y - 4, n, 8); g.fillStyle = '#ffffff'; g.fillRect(x0, y - 1, n, 3); } }
  for (const w of s.waves) { const x = X(w.x), k = Math.sign(w.v); for (let i = 0; i < 4; i++) { const h = [13, 10, 7, 3][i] - f(2, 18); g.fillStyle = ['#fff0dc', '#ffb732', '#e2622b', '#9c2727'][i]; g.fillRect(x - k * i * 3, fl - h, 3, h); } }
}
