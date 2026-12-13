// Gear that changes how you move. Each one is won by beating a boss, and later levels cannot be crossed without it.
const SOAR = 222, SINK = 24, FUEL = 1.6;                             // glider: speed, how slowly it drops, seconds of flight
const REACH = 205, PULL = 440;                                       // hook: how far it reaches, how fast it pulls
const GEAR = [
  {key: 'glider', name: 'Glider', from: 11, col: '#7fe4f5', hot: '#ffffff', tip: 'PRESS SPACE IN THE AIR TO FLY', art: ['..........wwwwwwww..........', '.....wwwwwcccccccccwwwww....', '..wwwcccccccggggcccccccwww..', 'wwccccccggggddddggggccccccww', 'wcccggggdd...dd...ddggggcccw', 'wggddd.......dd.......dddggw', '.d...........dd...........d.', '............dddd............']},
  {key: 'hook', name: 'Grappling hook', from: 21, col: '#f5c431', hot: '#fff3cf', tip: 'PRESS G, AIM AT AN ISLAND, CLICK. 3 PER LEVEL', art: ['................ww....', '.................www..', '..dddddddddd......www.', '.dggggggggggdcccccccww', '.dgwwwwwwggggcccccccww', '.dggggggggggd.....www.', '..dddggddddd.....www..', '....dggd........ww....', '....dddd..............']},
];
const hasGear = (s, i) => Math.max(s.n, s.demo ? 0 : save.level) >= GEAR[i].from;
const gearArt = memo(i => { const G = GEAR[i], w = Math.max(...G.art.map(r => r.length)); return spr(w + 2, G.art.length + 2).art(1, 1, G.art, {d: '#262c3b', g: '#66728a', w: '#d5dde2', c: G.col}).rim(RIM).bake(); });

// ---------- flying ----------
// true while the wings are out
function flying(s, dt) {
  if (s.ground || s.hook) { s.wing = s.soar = false; if (s.ground) { s.fuel = fuelMax(s); s.hooked = []; } return false; }
  const on = hasGear(s, 0) && !s.slam && s.fuel > 0 && (s.hold || s.soar) && s.vy >= 0;                 // wings open only once you start to fall
  if (on && !s.wing) sfx(s, 'wing'); s.wing = on; if (!on) return false;
  s.fuel -= dt; if (s.fuel <= 0) { s.soar = false; sfx(s, 'empty'); } s.vy = s.vy > SINK ? Math.max(SINK, s.vy - 1900 * dt) : Math.min(SINK, s.vy + GRAV * dt);      // always sinking, never climbing
  if (Math.random() < dt * 40) s.bits.push({x: s.x - s.vx * .06, y: s.y - 34, vx: -s.vx * .3, vy: R(-8, 14), life: .35, g: 0, c: '#d8fbff', z: 1}); return true;
}

// ---------- grappling ----------
function ringFor(s) {
  if (!hasGear(s, 1) || s.hook || !s.L.hooks?.length) return null; const go = s.mv || Math.sign(s.vx) || s.face; let best = null, m = 1e9;
  for (const h of s.L.hooks) { const dx = h.x - s.x, dy = h.y - s.y + 18, d = Math.hypot(dx, dy); if (d > REACH || s.hooked.includes(h)) continue; const q = d - (dx * go > 0 ? 70 : 0) - (dy < 0 ? 30 : 0); if (q < m) { m = q; best = h; } } return best;
}
function grapple(s) { if (s.phase !== 'run') return; const h = ringFor(s); if (!h) { if (hasGear(s, 1)) sfx(s, 'empty'); return; } s.hook = h; s.hookT = 0; s.hooked.push(h); s.ground = false; s.from = s.x; sfx(s, 'hook'); }
// ---------- aiming the hook anywhere ----------
const USES = 3, AIM_TIME = 3;                                        // free throws per level, seconds to aim in slow motion
const clampTo = (s, x, y) => { const A = s.L.arena; return A ? [Math.max(A.x0 + 10, Math.min(A.x1 - 10, x)), Math.max(26, Math.min(FLOOR, y))] : [Math.max(-145, x), y]; };
function openAim(s) {
  if (s.phase !== 'run' || s.hook || s.aiming || !hasGear(s, 1)) return; if (s.uses <= 0 && !ringFor(s) && !has(s, 'infinity')) { sfx(s, 'empty'); say(s, 'NO HOOKS LEFT', s.x, s.y - 50, '#ff9d85'); return; }
  if (s.aimWait > s.t) return; s.aiming = {left: AIM_TIME, mx: mouse.x, my: mouse.y, drag: null}; s.fire = false; mouse.down = false; sfx(s, 'swap');
}
// where the hook would go: a yellow ring, or the edge of an island you point at. It cannot hold on to air
function hookTarget(s) {
  const a = s.aiming, ring = ringFor(s), ox = s.x, oy = s.y - 18; let x, y, moved;
  if (a.drag) { moved = Math.hypot(...a.drag) > 10; x = ox + a.drag[0] * 1.9; y = oy + a.drag[1] * 1.9; } else { moved = Math.hypot(mouse.x - a.mx, mouse.y - a.my) > 5 || performance.now() - mouse.at < 4000; x = mouse.x + v0.cam; y = mouse.y - v0.up; }
  if (ring && !(a.drag ? moved : Math.hypot(mouse.x - a.mx, mouse.y - a.my) > 5)) return {x: ring.x, y: ring.y, ring};
  if (!moved) { x = ox + s.face * REACH * .72; y = oy - REACH * .6; }
  for (const h of s.L.hooks || []) if (!s.hooked.includes(h) && Math.hypot(h.x - x, h.y - y) < 30 && Math.hypot(h.x - ox, h.y - oy) < REACH) return {x: h.x, y: h.y, ring: h};
  const far = Math.hypot(x - ox, y - oy) || 1, k = Math.min(1, REACH / far); x = ox + (x - ox) * k; y = oy + (y - oy) * k; let best = null, m = moved ? 62 : 1e9; const want = Math.atan2(y - oy, x - ox);
  for (const p of s.L.plats) {
    if (p.drop || p.x > ox + REACH || p.x + p.w < ox - REACH) continue; const cx = Math.max(p.x + 8, Math.min(p.x + p.w - 8, x)), lo = Math.sqrt(Math.max(0, REACH * REACH - (p.y - oy) ** 2)), gx = Math.max(Math.max(p.x + 8, ox - lo), Math.min(Math.min(p.x + p.w - 8, ox + lo), cx)); if (gx < p.x + 7 || gx > p.x + p.w - 7 || Math.abs(p.y - oy) > REACH) continue;
    if (Math.hypot(gx - ox, p.y - s.y) < 34) continue; const below = y - p.y, dy = below > 0 ? Math.max(0, below - 46) : -below; let d = Math.hypot(gx - x, dy); const off = Math.abs(Math.atan2(Math.sin(Math.atan2(p.y - oy, gx - ox) - want), Math.cos(Math.atan2(p.y - oy, gx - ox) - want))); if (off < .16) d *= .45; if (!moved) d += p === s.on ? 400 : 0; if (d < m) { m = d; best = {x: gx, y: p.y, p}; }
  }
  return best || {x, y, none: true};
}
function closeAim(s, throwIt) {
  const a = s.aiming; if (!a) return; const t = hookTarget(s); s.aiming = null; if (!throwIt) { s.aimWait = s.t + .15; return; }
  if (t.none) { sfx(s, 'empty'); say(s, 'NOTHING TO GRAB', s.x, s.y - 50, '#ff9d85'); return; }
  if (t.ring) s.hooked.push(t.ring); else if (has(s, 'infinity')) ; else if (s.uses > 0) s.uses--; else { sfx(s, 'empty'); say(s, 'RINGS ONLY NOW', s.x, s.y - 50, '#ff9d85'); return; }
  s.hook = t.ring || {x: t.x, y: t.y - 22, free: true, p: t.p, off: t.x - t.p.x}; s.hookT = 0; s.ground = false; s.from = s.x; s.soar = false; sfx(s, 'hook');
}
function drawAim(s, g, X, Y) {
  if (!s.aiming) return; const t = hookTarget(s), ox = X(s.x), oy = Y(s.y) - 18, x = X(t.x), y = Y(t.y), ok = !t.none && (t.ring || s.uses > 0 || has(s, 'infinity')), col = t.ring ? '#ffffff' : ok ? '#f5c431' : '#ff6a4a';
  for (let q = 0; q < 72; q++) if ((q + (performance.now() / 90 | 0)) % 4 < 2) { const a = q / 72 * 6.283; g.fillStyle = RIM; g.fillRect(ox + Math.cos(a) * REACH - 1 | 0, oy + Math.sin(a) * REACH - 1 | 0, 4, 4); g.fillStyle = '#d8fbff'; g.fillRect(ox + Math.cos(a) * REACH | 0, oy + Math.sin(a) * REACH | 0, 2, 2); }
  const n = Math.hypot(x - ox, y - oy) / 6 | 0; for (let q = 2; q < n; q++) { g.fillStyle = RIM; g.fillRect((ox + (x - ox) * q / n | 0) - 1, (oy + (y - oy) * q / n | 0) - 1, 4, 4); g.fillStyle = col; g.fillRect(ox + (x - ox) * q / n | 0, oy + (y - oy) * q / n | 0, 2, 2); }
  for (const [o, c] of [[1, RIM], [0, col]]) { g.fillStyle = c; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillRect(x + i * 11 - (i > 0 ? 5 : 0) - o, y + j * 11 - o, 6 + o * 2, 2 + o * 2); g.fillRect(x + i * 11 - (i > 0 ? 1 : 0) - o, y + j * 11 - (j > 0 ? 4 : 0) - o, 2 + o * 2, 6 + o * 2); } g.fillRect(x - 1 - o, y - 1 - o, 3 + o * 2, 3 + o * 2); }
  text(g, t.none ? 'NOTHING THERE' : t.ring ? 'FREE RING' : has(s, 'infinity') ? 'ENDLESS' : s.uses > 0 ? s.uses + ' LEFT' : 'NONE LEFT', x, y + 16, col, 1, .5); g.fillStyle = RIM; g.fillRect(ox - 16, oy + 24, 33, 4); g.fillStyle = '#f5c431'; g.fillRect(ox - 15, oy + 25, Math.round(31 * s.aiming.left / AIM_TIME), 2);
}
// pulls you to the ring, then throws you on past it. Returns true while the rope is in charge
function reel(s, dt) {
  const h = s.hook; if (!h) return false; s.hookT += dt; if (h.p) { h.x = h.p.x + h.off; h.y = h.p.y - 22; } const dx = h.x - s.x, dy = h.y - s.y + 18, d = Math.hypot(dx, dy) || 1;
  if (s.hookT > .07) { s.vx = dx / d * PULL; s.vy = dy / d * PULL; s.x += s.vx * dt; s.y += s.vy * dt; }
  if (d < 13 || s.hookT > .8) { const go = Math.sign(h.x - s.from) || s.face; s.hook = null; s.vy = h.free ? -70 : -275; s.vx = h.free ? s.mv * 60 : go * 205; s.fling = h.free ? .1 : .4; s.jumps = has(s, 'triple') ? 2 : 1; s.fuel = fuelMax(s); s.rings.push({x: h.x, y: h.y, r: 5, v: 110, life: .22, c: '#f5c431'}); sfx(s, 'jump2'); }
  return true;
}

// ---------- drawing ----------
const wings = memo(f => {
  const s = spr(62, 22); for (let x = 0; x < 29; x++) { const u = x / 28, y = 4 + u * u * (f ? 9 : 7), t = 6 - u * 4; for (const k of [-1, 1]) { const q = 31 + k * x; s.rect(q, y, 1, t, x % 7 === 0 ? '#3d4760' : u > .72 ? '#d8402f' : '#eaf6f8').px(q, y, '#ffffff').px(q, y + t - 1, u > .72 ? '#9c2727' : '#a9c6d2'); } }
  return s.rect(27, 3, 9, 5, '#5d6880').rect(27, 3, 9, 1, '#8e97a8').rect(30, 8, 3, 6, '#3d4760').rim(RIM).bake();
});
function drawWings(s, g, px, py) { if (!s.wing) return; g.drawImage(wings((s.t * 10 | 0) % 2), px - 31, py - 56); g.fillStyle = RIM; g.fillRect(px - 12, py + 4, 25, 4); g.fillStyle = s.fuel < .45 ? '#ff7a5c' : '#7fe4f5'; g.fillRect(px - 11, py + 5, Math.round(23 * s.fuel / fuelMax(s)), 2); }
function drawRings(s, g, X, Y, W) {
  const pick = ringFor(s); for (const h of s.L.hooks || []) {
    const x = X(h.x), y = Y(h.y) + Math.round(Math.sin(s.t * 2.4 + h.x) * 2); if (x < -20 || x > W + 20) continue; const on = h === pick || h === s.hook, used = s.hooked.includes(h);
    g.fillStyle = RIM; g.fillRect(x - 3, y - 17, 6, 7); g.fillStyle = '#66728a'; g.fillRect(x - 2, y - 16, 4, 5); const w = (s.t * 18 | 0) % 2 ? 9 : 5; g.fillStyle = '#d5dde2'; g.fillRect(x - w, y - 18, w * 2, 1);
    for (const [r, c, z] of [[9, RIM, 4], [9, on ? '#ffffff' : used ? '#8a6a1c' : '#f5c431', 2]]) { g.fillStyle = c; for (let q = 0; q < 28; q++) { const a = q * .2244; g.fillRect(Math.round(x + Math.cos(a) * r - z / 2), Math.round(y + Math.sin(a) * r - z / 2), z, z); } }
    if (on && !s.hook) { const r = 14 + (s.t * 14 | 0) % 4; g.fillStyle = '#f5c431'; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillRect(x + i * r - (i > 0 ? 4 : 0), y + j * r, 5, 2); g.fillRect(x + i * r, y + j * r - (j > 0 ? 3 : 0), 2, 5); } if (!s.demo) text(g, v0.touch ? 'HOOK' : 'G', x, y + 20, '#fff6df', 1, .5); }
  }
}
function drawRope(s, g, X, Y) {
  const h = s.hook; if (!h) return; const hy = h.p ? h.p.y + 3 : h.y;                 // the claw bites into the rock
  const ax = X(s.x) + 3 * s.face, ay = Y(s.y) - 22, t = Math.min(1, s.hookT / .07), bx = ax + (X(h.x) - ax) * t, by = ay + (Y(hy) - ay) * t, n = Math.hypot(bx - ax, by - ay) / 2 | 0;
  for (let q = 0; q <= n; q++) { const x = Math.round(ax + (bx - ax) * q / n), y = Math.round(ay + (by - ay) * q / n); g.fillStyle = RIM; g.fillRect(x - 1, y - 1, 4, 4); } for (let q = 0; q <= n; q++) { g.fillStyle = q % 4 < 2 ? '#f5c431' : '#c98a1e'; g.fillRect(Math.round(ax + (bx - ax) * q / n), Math.round(ay + (by - ay) * q / n), 2, 2); }
  g.fillStyle = RIM; g.fillRect(bx - 4 | 0, by - 4 | 0, 9, 9); g.fillStyle = '#d5dde2'; g.fillRect(bx - 3 | 0, by - 3 | 0, 7, 3); g.fillRect(bx - 3 | 0, by | 0, 2, 3); g.fillRect(bx + 2 | 0, by | 0, 2, 3);
}

// ---------- autopilot for the gear sections. Returns true when it took the controls ----------
function gearPilot(s, p, T) {
  if (!T.via && !T.rings) return false; const dir = T.x > p.x ? 1 : -1, edge = dir > 0 ? p.x + p.w : p.x, left = (edge - s.x) * dir, next = T.rings?.find(h => !s.hooked.includes(h)); if (s.hook) return true;
  if (s.ground) { s.hold = false; s.mv = dir; if (left < 7) { jump(s); return true; } const bad = q => (q.x - s.x) * dir > -6 && (q.x - s.x) * dir < 38; if (left > 70 && (s.L.spikes.some(k => Math.abs(k.y - s.y) < 8 && bad(k)) || s.L.foes.some(e => !e.dead && Math.abs(e.y - s.y) < 30 && bad(e)))) jump(s); return true; }
  if (left > 0) { s.mv = dir; s.hold = false; return true; }
  if (next) { s.mv = dir; const d = Math.hypot(next.x - s.x, next.y - s.y + 18); if (d < REACH - 8 && (s.vy > -120 || d < 120)) { grapple(s); if (s.hook) return true; } if (s.vy > -25 && s.jumps) jump(s); s.hold = s.vy > -20 && d > REACH - 8; return true; }
  const tx = Math.max(T.x + 12, Math.min(T.x + T.w - 12, s.x)); s.mv = Math.abs(tx - s.x) < 4 ? 0 : Math.sign(tx - s.x); if (s.vy > -25 && s.jumps && (T.via || s.y > T.y - 12)) jump(s); s.hold = s.vy > -20 && Math.abs(tx - s.x) > 10; return true;
}
