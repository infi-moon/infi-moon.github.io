const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- tuning: change these to change how the game feels ----------
const GRAV = 920, JUMP = -336, JUMP2 = -304, BOUNCE = -440, HEARTS = 3, COINS_PER_HEART = 25;
const foeHp = n => n < 15 ? 10 + n * 1.2 : n < 30 ? 26 + (n - 15) * 2 : n < 45 ? 60 + (n - 30) * 3.3 : n < 60 ? 110 + (n - 45) * 2.5 : n < 75 ? 150 + (n - 60) * 3 : 200 + (n - 75) * 4;
const ELITE = 3;                                                     // gold enemies are this many levels higher

// ---------- game state ----------
const R = (a, b) => a + Math.random() * (b - a);
function fresh(n, guns, demo = false) { const s = {guns, gun: 0, coins: 0, score: 0, kills: 0, demo, practice: false}; return load(s, n); }
const HP = (n, s) => (n === LAST ? 8 : isBoss(n) ? 5 : HEARTS) + (s && !s.demo ? wear : 0);      // each better skin adds a heart
function load(s, n) {
  s.n = n; s.L = build(n); s.L.count = s.L.foes.length; s.gun = s.guns.lastIndexOf(true); const A = s.L.arena;
  return Object.assign(s, {x: A ? 60 : 0, vx: 0, mv: 0, at: 0, safe: s.L.plats[0], coy: 0, buf: 0, look: 0, cy: 0, stride: 0, fuel: FUEL, wing: false, soar: false, hook: null, hookT: 0, hooked: [], fling: 0, ...freshTools(), uses: usesMax(s), aiming: null, aimWait: 0, gift: null, face: 1, beams: [], waves: [], lasers: [], arcs: [], strikes: [], ray: null, pals: null, stick: null, y: 150, vy: 0, jumps: 2, ground: true, t: 0, hp: HP(n, s), inv: 0, cool: 0, shots: 0, rel: 0, drop: 3, dry: false, ammo: GUNS.map(q => ({m: q.mag || 0, r: (q.total || 0) - (q.mag || 0)})), aim: 0, kick: 0, spin: 0, shake: 0, hitstop: 0, phase: 'in', pt: 0, shotsFx: [], bolts: [], bits: [], rings: [], words: [], squash: 0, glide: false, fire: false, hold: false, over: false,
    pick: giveGun(s, n)});
}
// the starter pistol waits in level 1; every other gun comes from the shop
function giveGun(s, n) { return s.guns[0] ? null : {g: 0, x: isBoss(n) ? 150 : 90, y: 128}; }
const forSale = s => GUNS.findIndex((G, i) => i && G.at <= Math.max(s.demo ? 0 : save.level, s.n) && !s.guns[i]);
const gunsFor = n => GUNS.map(g => g.at < n);

function spark(s, x, y, n, col, v = 70, life = .4, g = 160) { for (let i = 0; i < n; i++) { const a = R(0, 6.28), q = R(.3, 1) * v; s.bits.push({x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, life: R(.5, 1) * life, g, c: Array.isArray(col) ? col[i % col.length] : col, z: i % 3 ? 1 : 2}); } }
function say(s, str, x, y, c) { s.words.push({str, x, y, c, life: .9}); }
// break a sprite into its own pixels
function shatter(s, img, x, y, push = 0) {
  const S = img.src; for (let j = 0; j < S.h; j += 2) for (let i = 0; i < S.w; i += 2) { const c = S.a[j * S.w + i]; if (c) s.bits.push({x: x + i, y: y + j, vx: (i - S.w / 2) * R(2, 7) + push, vy: (j - S.h / 2) * R(2, 6) - 35, life: R(.35, .85), g: 190, c, z: 2}); }
}

function jump(s) {
  if (s.phase !== 'run') return;
  if (s.ground || s.coy > 0) { s.coy = 0; sfx(s, 'jump'); s.vy = JUMP; s.ground = false; s.jumps = has(s, 'triple') ? 2 : 1; spark(s, s.x - 4, s.y, 5, '#fff6df', 30, .3); }
  else if (s.jumps > 0) { sfx(s, 'jump2'); s.vy = JUMP2; s.jumps--; s.rings.push({x: s.x, y: s.y, r: 3, v: 60, life: .22, c: '#fff6df', flat: 1}); }
  else if (hasGear(s, 0) && s.fuel > 0 && !s.hook) s.soar = !s.soar;
  else s.buf = .12;                                                  // pressed a touch early: jump on landing
}
const letGo = s => { s.hold = false; if (s.vy < -150 && s.phase === 'run' && !s.ground) s.vy *= .55; };      // short press, short hop
function swap(s, i) { if (s.guns[i] && i !== s.gun) { sfx(s, 'swap'); s.gun = i; s.cool = .12; s.kick = -4; s.rel = 0; s.dry = false; } }

// ---------- ammo ----------
const endless = s => !GUNS[s.gun]?.mag || (dev.ammo && !s.demo);
function reload(s) { const G = GUNS[s.gun], q = s.ammo[s.gun]; if (s.gun < 0 || endless(s) || s.rel > 0 || q.m >= G.mag || q.r <= 0) return; sfx(s, 'reload'); s.rel = G.reload * (has(s, 'belt') ? .65 : 1); }
function handling(s, dt) {
  if (s.gun < 0 || endless(s)) return; const G = GUNS[s.gun], q = s.ammo[s.gun];
  if (s.rel > 0) { s.rel -= dt; if (s.rel <= 0) { const k = Math.min(G.mag - q.m, q.r); q.m += k; q.r -= k; sfx(s, 'ready'); const [x, y] = shoulder(s); s.rings.push({x, y, r: 4, v: 70, life: .2, c: G.col}); } return; }
  if (q.m > 0) return; if (q.r > 0) return reload(s);
  if (!s.fire) return; for (let i = GUNS.length - 1; i >= 0; i--) if (i !== s.gun && s.guns[i] && (!GUNS[i].mag || s.ammo[i].m + s.ammo[i].r > 0)) { say(s, G.tag + ' IS EMPTY', s.x, s.y - 50, '#ffd94a'); swap(s, i); s.dry = true; return; }
  if (!(s.told > s.t)) { s.told = s.t + 1.5; sfx(s, 'empty'); say(s, 'NO AMMO', s.x, s.y - 50, '#ff9d85'); }
}
// a crate gives every gun you own one more magazine, up to its total
function restock(s, x, y) { sfx(s, 'crate'); GUNS.forEach((G, i) => { if (G.mag && s.guns[i]) { const q = s.ammo[i]; q.r = Math.min(G.total - q.m, q.r + G.mag); } }); say(s, 'AMMO', x, y - 24, '#f5c431'); spark(s, x, y - 8, 8, ['#f5c431', '#fff3cf'], 60, .3); if (s.dry) swap(s, s.guns.lastIndexOf(true)); }
function crates(s, dt) {
  const L = s.L; if (L.arena && !s.pick) { s.drop -= dt; if (s.drop < 0 && GUNS[s.guns.lastIndexOf(true)]?.mag) { s.drop = 4; if (L.crates.length < 2) L.crates.push({x: R(40, 380), y: -10, vy: 0, fall: true}); } }
  for (const c of L.crates) {
    if (c.fall) { c.vy = Math.min(90, c.vy + 200 * dt); c.y += c.vy * dt; if (c.y >= FLOOR) { c.y = FLOOR; c.fall = false; } }
    if (c.home) { c.x += (s.x - c.x) * Math.min(1, dt * 7) + s.vx * dt; c.y += (s.y - 8 - c.y) * Math.min(1, dt * 7); }
    if (Math.abs(c.x - s.x) < 15 && Math.abs(c.y - s.y) < (L.arena ? 24 : 46)) { c.got = true; restock(s, c.x, c.y); }
  }
  L.crates = L.crates.filter(c => !c.got && (L.arena || c.x > -1e5));
}

const shoulder = s => [s.x - 2 * (s.face || 1), s.y - 20];
const tip = s => { const a = s.aim, m = muzzle(s.gun); return [shoulder(s)[0] + Math.cos(a) * m, s.y - 20 + Math.sin(a) * m]; };
function shoot(s) {
  if (s.aiming) return;
  const G = GUNS[s.gun], [x, y] = tip(s);
  if (!instant(s, G, x, y)) for (let i = 0; i < (G.pellets || 1); i++) { const a = s.aim + (G.pellets ? (i / (G.pellets - 1) - .5) * G.spread : R(-1, 1) * G.spread), v = G.speed * (G.pellets || G.style === 'fire' ? R(.9, 1.1) : 1); s.shotsFx.push({x, y, vx: Math.cos(a) * v + (G.pierce ? 0 : s.vx * .45), vy: Math.sin(a) * v, life: G.life || .75, g: s.gun}); }
  if (!endless(s)) s.ammo[s.gun].m--;
  sfx(s, G.snd); s.shots++; s.flash = .06; s.kick = G.kick; s.spin++;
  s.cool = G.burst && s.shots % G.burst === 0 ? G.rest : G.rate;
  if (G.shake) { s.shake = G.shake; s.rings.push({x: x + 3, y, r: 4, v: 150, life: .2, c: G.col}); }
  else if (G.spin) s.shake = Math.max(s.shake, 1.5);
  if (s.gun && !G.beam && G.style !== 'fire') s.bits.push({x: s.x + 4, y: s.y - 21, vx: R(-60, -25), vy: R(-90, -55), life: .45, g: 320, c: G.col, z: 2});   // spent cell
}
const dev = {god: false, ammo: false, rate: 1, box: null};
function hurt(s) { if (s.inv > 0 || (dev.god && !s.demo)) return; if (soaked(s)) return; sfx(s, 'hurt'); s.hp--; s.inv = 1.3; s.shake = 6; spark(s, s.x, s.y - 18, 14, ['#d8402f', '#fff6df', '#e2622b']); if (s.hp <= 0) die(s, 'You ran out of hearts'); }
function die(s, why) { if (s.phase === 'dead') return; sfx(s, 'die'); s.phase = 'dead'; s.pt = 0; s.why = why; s.shake = 8; shatter(s, body('jump'), s.x - 20, s.y - 41); }

// what happens when a shot connects
function damage(s, e, dmg, G, x, y) {
  if (e.dead || e.hidden) return; const T = FOES[e.kind] || BOSS[e.kind]; if (G.cold && e.lv <= G.max) e.cold = G.cold;
  if (e.lv > G.max) { e.sh = .28; spark(s, x, y, 4, ['#ffd94a', '#ffffff'], 70, .25); if (e.say <= 0) { e.say = 1; sfx(s, 'ping'); say(s, 'NEEDS ' + GUNS.find(q => q.max >= e.lv).tag, e.x, e.y - T.h - 16, '#ffd94a'); } return; }
  if (s.rush > 0) dmg *= 2; e.hp -= dmg; if (!e.boss) e.hit = .07; else if (s.t - (e.lit ?? -1) > .2) { e.hit = .09; e.lit = s.t; } spark(s, x, y, 3, [G.hot, G.col], 60, .22); if (e.hp > 0) return sfx(s, 'hit');
  e.dead = true; sfx(s, e.boss ? 'boom' : 'pop'); prize(s, e, T); s.kills++; if (has(s, 'siphon') && ++s.kills12 >= 12) { s.kills12 = 0; if (s.hp < HP(s.n, s)) { s.hp++; say(s, '+1 HEART', s.x, s.y - 46, '#ff9d85'); sfx(s, 'heart'); } } s.shake = Math.max(s.shake, 3); s.rings.push({x: e.x, y: e.y - T.h / 2, r: 4, v: 110, life: .25, c: G.col});
  if (!e.boss && Math.random() < .25) s.L.crates.push({x: e.x, y: e.y, vy: 0, home: true});      // some enemies drop ammo that flies to you
  if (!e.boss) { s.hitstop = s.demo ? 0 : .035; shatter(s, foe(e.kind, 0, paintOf(e)), e.x - 15, e.y - 24, 50); if (e.kind === 'splitter') for (const k of [-1, 1]) { const q = newFoe(s, 'hopper', Math.max(e.p.x + 8, Math.min(e.p.x + e.p.w - 8, e.x + k * 14)), e.oy); q.p = e.p; q.oy = e.oy; q.hunt = false; } return; }
  shatter(s, bossArt(e.kind), e.x - 55, e.y - 64); s.shake = 14;
  if (!s.L.army?.length && !s.L.foes.some(q => q.boss && !q.dead)) { s.phase = 'boom'; s.pt = 0; s.wreck = [e.x, e.y - T.h / 2]; s.bolts = []; s.beams = []; s.waves = []; for (const q of s.L.foes) if (!q.dead) { q.dead = true; shatter(s, foe(q.kind, 0, paintOf(q)), q.x - 15, q.y - 24); } }
}
// points for every kill, plus coins for the skin shop
function prize(s, e, T) {
  const p = e.boss ? 1000 + e.lv * 50 : (50 + e.lv * 10) * (e.elite ? 3 : 1), c = e.boss ? 25 + (e.lv >> 1) : (e.elite ? 3 : 1) + (e.lv / 50 | 0); s.score += p; say(s, '+' + p, e.x, e.y - T.h - 8, '#fff3b8');
  if (s.demo) return; save.coins += c; save.score = Math.max(save.score, s.score); purse(); if (e.boss) say(s, '+' + c + ' COINS', e.x, e.y - T.h + 4, '#f5c431');
}
const blocked = (e, b) => e.kind === 'guard' && b.vx * e.face < 0 && Math.abs(b.vy) < Math.abs(b.vx) * .75;

function fx(s, dt) {
  for (const b of s.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.life -= dt; } s.bits = s.bits.filter(b => b.life > 0);
  for (const r of s.rings) { r.r += r.v * dt; r.life -= dt; } s.rings = s.rings.filter(r => r.life > 0);
  for (const w of s.words) { if (!w.still) w.y -= 16 * dt; w.life -= dt; } s.words = s.words.filter(w => w.life > 0);
  s.shake = Math.max(0, s.shake - 22 * dt); s.kick *= Math.exp(-14 * dt); s.flash = (s.flash || 0) - dt;
}

function step(s, dt) {
  const L = s.L; s.t += dt; s.pt += dt; fx(s, dt);
  if (s.aiming && s.phase !== 'run') s.aiming = null;
  if (s.phase === 'dead') { if (s.pt > .95) s.over = true; return; }
  if (s.phase === 'get') { if (s.pt > (s.gift ? 2.6 : 1.7)) { s.phase = 'run'; s.shake = 4; const had = s.gift; s.gift = null; if (had && s === S && !s.demo) present(); } return; }
  if (s.phase === 'boom') { if (Math.random() < dt * 14 && s.pt < 1.6) blast(s, s.wreck[0] + R(-34, 34), s.wreck[1] + R(-22, 22), ['#ffb732', '#fff0dc', '#e2622b']); if (s.pt > 2.2) { s.phase = 'out'; s.pt = 0; shatter(s, body('idle'), s.x - 20, s.y - 41); } return; }
  if (s.phase === 'out') { if (s.pt > 1) s.over = true; return; }
  if (s.phase === 'in') { if (s.pt > .45) s.phase = 'run'; return; }
  if (s.hitstop > 0) { s.hitstop -= dt; return; }
  s.inv -= dt; s.cool -= dt; s.squash = Math.max(0, s.squash - dt * 6);
  for (const p of L.plats) { if (p.kind === 'lift') { const o = p.y; p.y = p.base + Math.sin(s.t * (p.rate || 1.7) + p.seed) * p.amp; p.dy = p.y - o; }
    if (p.kind === 'slide') { const o = p.x; p.x = p.bx + Math.sin(s.t * p.rate + p.seed) * p.amp2; p.dx = p.x - o; }
    if (p.crack !== undefined) { const o = p.y; p.crack -= dt; if (p.crack < 0) { p.drop = (p.drop || 0) + 620 * dt; p.y += p.drop * dt; } p.dy = p.y - o; if (p.crack < -2.6) { p.crack = undefined; p.drop = 0; p.y = p.base; p.dy = 0; } } p.hit = Math.max(0, p.hit - dt * 4); }
  if (s.demo) (L.arena ? bossPilot : pilot)(s);

  // movement
  toolsThink(s, dt); const oldX = s.x, roped = dashing(s, dt) || reel(s, dt), air = !roped && flying(s, dt); s.fling -= dt;
  const oldY = s.y, was = s.ground, acc = (was ? (s.mv ? 1000 : 1300) : s.fling > 0 ? 150 : 820) * dt; s.coy -= dt; s.buf -= dt;
  if (!roped) { const want = air ? (s.mv || Math.sign(s.vx) * .55 || s.face * .55) * SOAR : s.mv * RUN; s.vx += Math.max(-acc, Math.min(acc, want - s.vx)); if (was && s.on?.dx) s.x += s.on.dx; s.x += s.vx * dt; } s.stride += s.vx * dt;
  { const [l, r] = L.arena ? [L.arena.x0 + 8, L.arena.x1 - 8] : [-150, 1e9]; if (s.x < l) { s.x = l; s.vx = 0; } if (s.x > r) { s.x = r; s.vx = 0; } } if (!roped && !air) { s.vy += GRAV * dt; if (s.slam) s.vy = Math.max(640, s.vy); }
  s.glide = air || roped; if (!roped) s.y += s.vy * dt; s.ground = false; walls(s, oldX);
  for (const p of L.plats) {
    if (roped || s.vy < 0 || s.x < p.x - 6 || s.x > p.x + p.w + 6) continue;
    if (oldY <= p.y - p.dy + 4 && s.y >= p.y - (was ? 1.5 : 0)) {
      s.y = p.y;
      if (p.kind === 'cap') { sfx(s, 'bounce'); if (p.i !== undefined) s.at = p.i; s.vy = BOUNCE; s.jumps = 1; p.hit = 1; spark(s, s.x, s.y, 8, '#fbe6c0', 50); }
      else { if (s.slam) slamHit(s); if (!was) { s.squash = 1; spark(s, s.x, s.y, 4, '#fff6df', 28, .25); } s.vy = 0; s.ground = true; s.jumps = 2; s.on = p; if (p.i !== undefined) s.at = p.i; if (p.kind === 'isle' && !L.arena) s.safe = p; if (p.kind === 'slab' && p.crack === undefined) { sfx(s, 'crack'); p.crack = .42 - .2 * L.d; spark(s, s.x, p.y + 8, 8, ERAS[L.era].rock, 40, .5); } }
      break;
    }
  }
  if (was && !s.ground && s.vy > 0) { s.coy = .09; s.jumps = has(s, 'triple') ? 2 : 1; }
  s.fell = s.vy; if (s.ground && s.buf > 0) { s.buf = 0; jump(s); }
  // the camera looks ahead and follows you up
  s.look += ((L.arena ? 0 : s.face * 34 + s.vx * .22) - s.look) * Math.min(1, dt * 2.6); s.cy += (Math.max(0, 112 - s.y) - s.cy) * Math.min(1, dt * (s.y > 180 - s.cy ? 9 : 4.5));
  if (!L.arena && s.y > pit(s)) {                                    // fell: lose a heart and go back to the last island
    const p = s.safe, caught = has(s, 'rescue') && s.saves > 0, free = caught || (dev.god && !s.demo); if (caught) { s.saves--; say(s, 'CAUGHT YOU. ' + s.saves + ' LEFT', p.x + 30, p.y - 56, '#7fe4f5'); sfx(s, 'warp'); } s.slam = false; s.dash = 0; if (!free) { s.hp--; if (s.hp <= 0) { die(s, 'You fell'); s.bits = []; return; } sfx(s, 'hurt'); }
    let x = p.x + Math.min(26, p.w / 2); if (L.spikes.some(k => Math.abs(k.x - x) < 24 && k.y === p.base)) x = p.x + p.w - 16; Object.assign(s, {x, y: p.y - 4, vx: 0, vy: 0, inv: 2, shake: 5, jumps: 2, hook: null, soar: false, fuel: fuelMax(s), hooked: []}); spark(s, s.x, s.y - 16, 14, ['#fff6df', '#7fe4f5'], 70, .4); return;
  }

  // things to touch
  if (!has(s, 'spikes')) for (const k of L.spikes) if (Math.abs(k.x - s.x) < 11 && s.y > k.y - 11 && s.y < k.y + 3) hurt(s);
  for (const c of L.coins) if (!c.got && Math.abs(c.x - s.x) < 15 && Math.abs(c.y - s.y + 18) < 22) { c.got = 1; s.coins++; if (!s.demo) { save.coins++; purse(); } sfx(s, 'coin'); spark(s, c.x, c.y, 5, ['#f5c431', '#fff3b8'], 50, .3); if (s.coins % COINS_PER_HEART === 0 && s.hp < HP(s.n, s)) { s.hp++; say(s, '+1 HEART', s.x, s.y - 46, '#ff9d85'); sfx(s, 'heart'); } }
  if (L.heart && Math.abs(L.heart.x - s.x) < 14 && Math.abs(L.heart.y - s.y + 18) < 26) { if (s.hp < HP(s.n, s)) s.hp++; say(s, '+1 HEART', s.x, s.y - 46, '#ff9d85'); sfx(s, 'heart'); spark(s, L.heart.x, L.heart.y, 10, '#d8402f'); L.heart = null; }
  if (s.pick && Math.abs(s.x - s.pick.x) < 14) { s.guns[s.pick.g] = true; s.gun = s.pick.g; s.pick = null; sfx(s, 'gun'); s.phase = 'get'; s.pt = 0; s.onGun?.(); return; }
  if (Math.abs(s.x - L.portal.x) < 9 && Math.abs(s.y - L.portal.y) < 34) { sfx(s, 'warp'); s.phase = 'out'; s.pt = 0; shatter(s, body('jump'), s.x - 20, s.y - 41, 40); return; }

  // enemies
  if (L.hunts.length && s.at >= L.hunts[0]) { L.hunts.shift(); newFoe(s, 'stalker', s.x - s.face * 210, s.y - 70); sfx(s, 'alert'); say(s, 'BEHIND YOU', s.x, s.y - 50, '#ff9d85'); }
  hazards(s, dt); crates(s, dt); handling(s, dt); strikes(s, dt); army(s); palsThink(s, dt);
  const DT = dt;
  let aim = 0, best = 265; const armed = s.gun >= 0, [sx, sy] = shoulder(s);
  for (const e of L.foes) {
    const dx = e.x - s.x; if (e.dead || (!e.hunt && (Math.abs(dx) > 340 || Math.abs(e.y - s.y) > 260))) continue;
    const T = FOES[e.kind] || BOSS[e.kind], box = T.h; dt = DT * pace(s, e); e.cold -= DT; e.ice -= DT; e.t += dt; e.hit -= dt; e.sh -= dt; e.say -= dt;
    if (e.boss) bossThink(s, e, dt); else { if (e.hunt) hunterThink(s, e, dx, dt); lateThink(s, e, dx, dt); }
    if (e.kind === 'crawler') { const o = e.x, p = e.p; e.x = Math.max(p.x + 9, Math.min(p.x + p.w - 9, e.ox + Math.sin(e.t * (e.elite ? .7 : .9)) * 34)); if (Math.abs(e.x - o) > .02) e.face = e.x > o ? 1 : -1; }
    if (e.kind === 'drone') { if (Math.abs(dx) < 260) e.ox -= Math.sign(dx) * (12 + 26 * L.d) * dt; e.x = e.ox + Math.sin(e.t * 1.7) * 26; e.y = e.oy - 8 + Math.sin(e.t * 2.9) * 17; e.face = Math.cos(e.t * 1.7) > 0 ? 1 : -1; }      // loops around while closing in
    if (e.kind === 'turret') { e.cd -= dt; e.face = dx < 0 ? 1 : -1; if (e.cd < 0 && Math.abs(dx) > 40 && Math.abs(dx) < 270 && Math.abs(e.y - s.y) < 90) { e.cd = 2.2 - .9 * L.d; bolt(s, e.x + e.face * 14, e.y - 11, e.face * (75 + 50 * L.d), 0); spark(s, e.x + e.face * 14, e.y - 11, 5, '#ff9d85', 40, .2); } }
    if (e.kind === 'guard') { e.turn -= dt; if (e.turn < 0) { e.turn = 1.1; e.face = dx < 0 ? 1 : -1; } }
    if (e.kind === 'hopper') { e.cd -= dt; e.vy += 620 * dt; e.y += e.vy * dt; if (e.y >= e.oy) { e.y = e.oy; e.vy = 0; if (e.cd < 0) { e.vy = -215; e.cd = 1.25; } } }
    if (e.kind === 'charger') { if (Math.abs(dx) < 210 && Math.abs(e.y - s.y) < 60 && !e.vy) { e.turn -= dt; if (e.turn < 0) { e.turn = .7; e.face = dx < 0 ? 1 : -1; } e.x += e.face * (48 + 50 * L.d) * dt; } if (e.x < e.p.x - 4 || e.x > e.p.x + e.p.w + 4) { e.vy += GRAV * dt; e.y += e.vy * dt; if (e.y > e.oy + 300) e.dead = true; } }
    if (!e.hidden && !(e.boss && s.pick) && Math.abs(e.x - s.x) < T.w + 4 && s.y > e.y - box + 2 && s.y - 30 < e.y - 2) { if (s.inv <= 0 && e.kind === 'stalker') { e.vx = e.face * -150; e.vy = -190; } hurt(s); }
    const ey = e.y - box / 2, dist = Math.hypot(e.x - sx, ey - sy) + (e.lv > GUNS[Math.max(0, s.gun)].max ? 150 : 0); if (!e.hidden && (Math.abs(dx) < 215 || L.arena) && Math.abs(ey - sy) < 130 && dist < best + (e.boss ? 200 : 0)) { best = dist; aim = Math.atan2(ey - sy, e.x - sx); }
  }
  dt = DT; if (s.phase !== 'run') return;
  const own = s.demo ? null : s.stick ?? mouseAim(s);          // your aim beats the automatic one
  if (own !== null) s.aim = own; else { const q = Math.atan2(Math.sin(aim - s.aim), Math.cos(aim - s.aim)); s.aim += q * Math.min(1, dt * 18); } s.aim = Math.atan2(Math.sin(s.aim), Math.cos(s.aim));
  { const q = Math.cos(s.aim); if (Math.abs(q) > .12) s.face = q < 0 ? -1 : 1; }
  if (own === null && best > 260) s.aim = s.mv ? (s.mv < 0 ? Math.PI : 0) : s.face < 0 ? Math.PI : 0;                    // nothing near: point where you are going
  if (s.fire && armed && s.cool <= 0 && (endless(s) || (s.rel <= 0 && s.ammo[s.gun].m > 0))) shoot(s);

  // your shots
  for (const b of s.shotsFx) {
    const G = GUNS[b.g]; b.life -= dt; b.age = (b.age || 0) + dt; if (flight(s, b, G, dt)) continue;
    if (G.home && b.age > .12) { let t = null, m = 240; for (const e of L.foes) { const q = Math.hypot(e.x - b.x, e.y - 10 - b.y); if (!e.dead && !e.hidden && e.lv <= G.max && q < m) { m = q; t = e; } } if (t) { const T = FOES[t.kind] || BOSS[t.kind], c = Math.atan2(b.vy, b.vx), w = Math.atan2(t.y - T.h / 2 - b.y, t.x - b.x), k = c + Math.max(-9 * dt, Math.min(9 * dt, Math.atan2(Math.sin(w - c), Math.cos(w - c)))), v = G.speed + b.age * 190; b.vx = Math.cos(k) * v; b.vy = Math.sin(k) * v; } }
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (const q of s.bolts) if (!q.gone && Math.abs(q.x - b.x) < (G.hole ? 26 : 6) && Math.abs(q.y - b.y) < (G.hole ? 26 : 6)) { q.gone = 1; if (!G.hole && !G.pierce) b.life = 0; spark(s, q.x, q.y, 8, ['#ff9d85', G.col], 60, .3); }
    if (G.hole) {                                          // drags enemies in and crushes them
      b.vx *= 1 - dt * .8; b.tick = (b.tick || 0) - dt; const go = b.tick <= 0; if (go) b.tick = .08; const end = b.life <= 0; if (end) { sfx(s, 'crush'); s.shake = 8; s.rings.push({x: b.x, y: b.y, r: 4, v: 190, life: .28, c: G.col}); spark(s, b.x, b.y, 26, [G.col, G.hot], 150, .5); }
      for (const e of L.foes) { const T = FOES[e.kind] || BOSS[e.kind], qx = b.x - e.x, qy = b.y - e.y + T.h / 2, m = Math.hypot(Math.max(0, Math.abs(qx) - T.w), Math.max(0, Math.abs(qy) - T.h / 2)); if (e.dead || m > 46) continue; if (!e.boss) { e.x += qx * dt * 3; e.ox += qx * dt * 3; } if (go && m < 34) damage(s, e, G.dmg, G, e.x + R(-6, 6), e.y - T.h / 2); if (end) damage(s, e, G.dmg * 5, G, e.x, e.y - T.h / 2); }
      continue;
    }
    for (const e of L.foes) {
      const T = FOES[e.kind] || BOSS[e.kind]; if (b.life <= 0 || e.dead || e.hidden || Math.abs(e.x - b.x) > T.w + 3 + (G.wide || 0) || b.y > e.y + 1 + (G.wide || 0) || b.y < e.y - T.h - 3 - (G.wide || 0) || b.hits?.includes(e)) continue;
      const left = b.life; if (G.pierce) (b.hits ||= []).push(e); else b.life = 0;
      if (blocked(e, b) && !G.pierce) { spark(s, b.x, b.y, 4, ['#e8f7fa', '#7fb6c4'], 80, .25); if (e.say <= 0) { e.say = 1; sfx(s, 'ping'); say(s, 'BLOCKED', e.x, e.y - 36, '#bfe8f0'); } continue; }
      damage(s, e, G.dmg, G, b.x, b.y); if (G.style === 'saw' && e.lv <= G.max) { b.life = left; rebound(s, b, e, G); } if (G.burst2) explode(s, b.x, b.y, G.burst2, G.dmg * .35, G);
      if (G.blast) { blast(s, b.x, b.y, [G.col, '#ff7a5c']); for (const q of L.foes) if (q !== e && Math.hypot(q.x - b.x, q.y - 10 - b.y) < G.blast) damage(s, q, G.dmg * .5, G, q.x, q.y - 10); }
    }
  }
  s.shotsFx = s.shotsFx.filter(b => b.life > 0);
  for (const b of s.bolts) {
    const o = b.y, q = s.brake > 0 ? dt * .3 : dt; b.x += b.vx * q; b.vy += b.g * q; b.y += b.vy * q;
    if (!b.gone && Math.abs(b.x - s.x) < 7 && b.y > s.y - 30 && b.y < s.y) { b.gone = 1; hurt(s); }
    if (!b.gone && b.vy > 0) for (const p of L.plats) if ((p.kind !== 'lift' || !L.arena) && b.x > p.x && b.x < p.x + p.w && o <= p.y + 1 && b.y >= p.y) { b.gone = 1; if (b.bomb) { blast(s, b.x, p.y, ['#ffb732', '#fff0dc', '#e2622b']); if (Math.hypot(b.x - s.x, (p.y - s.y) * 1.4) < 19) hurt(s); } else spark(s, b.x, p.y, 4, '#ff9d85', 50, .25); }
  }
  s.bolts = s.bolts.filter(b => !b.gone && b.y < s.y + 260 && Math.abs(b.x - s.x) < (L.arena ? 480 : 330));
}
const paintOf = e => e.elite ? ELITE_PAINT : ERAS[eraOf(e.lv)].paint;

// ---------- drawing ----------
function render(s, v) {
  const g = v.g, W = v.w, H = v.h, L = s.L, era = L.era, side = v === v0 && s.demo && W > 330 ? W * .14 : 0, C = A0 => A0 ? 0 : s.cy, oy = H - 216 + C(L.arena);
  const j = calm ? 0 : s.shake, A = L.arena, cam = Math.round((A ? W > A.x1 + 40 ? A.x1 / 2 - W / 2 : Math.max(A.x0 - 20, Math.min(A.x1 + 20 - W, s.x - W / 2)) : s.x + s.look - W / 2 - side) + R(-j, j) * .5), up = Math.round(oy + R(-j, j) * .5);
  const X = x => Math.round(x) - cam, Y = y => Math.round(y) + up, f = (n, hz) => (s.t * hz | 0) % n;
  const tile = (img, k, y) => { const o = ((cam * k | 0) % img.width + img.width) % img.width; for (let x = -o; x < W; x += img.width) g.drawImage(img, x, y); };
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  g.drawImage(sky(W, H, era), 0, 0); const up2 = C(A); tile(strip(era, 0), .08, H - 158 + up2 * .05 | 0); tile(strip(era, 1), .22, H - 130 + up2 * .12 | 0); if (ERAS[era].shape === 9) { tile(ceiling(era, 0), .08, 0); tile(ceiling(era, 1), .22, 0); } weather(g, ERAS[era], s, W, H, cam); tile(sea(era, 0), .38, H - 42 + up2 * .3 | 0);

  v.cam = cam; v.up = up;
  for (const e of L.foes) if (e.kind === 'mole' && !e.dead && !e.hidden) drawBoss(s, e, g, X, Y);      // rises from behind the floor
  for (const p of L.plats) {
    if (p.x - cam > W + 10 || p.x + p.w - cam < -10) continue;
    if (p.kind === 'cap') g.drawImage(cap(era), X(p.x) - 3, Y(p.y) - 2 + Math.round(p.hit * 5));
    else if (p.kind === 'lift') { g.drawImage(lift(f(4, 10)), X(p.x) - 3, Y(p.y) - 2); g.fillStyle = f(2, 14) ? '#ffcf7a' : '#f08a32'; for (const k of [12, 72]) g.fillRect(X(p.x) + k, Y(p.y) + 13, 4, 4 + f(3, 18)); }
    else if (p.kind === 'slide') { g.drawImage(glider(p.w), X(p.x) - 3, Y(p.y) - 3); g.fillStyle = f(2, 14) ? '#7fe4f5' : '#d8fbff'; for (const k of [.2, .5, .8]) g.fillRect(X(p.x + p.w * k) - 2, Y(p.y) + 12, 4, 3 + f(3, 16)); }
    else if (p.kind === 'slab') g.drawImage(slab(p.w, era), X(p.x) - 2 + (p.crack > 0 ? f(2, 30) : 0), Y(p.y) - 2);
    else g.drawImage(isle(p.w, era, p.seed), X(p.x) - 3, Y(p.y) - 6);
  }
  for (const k of L.spikes) g.drawImage(spike(era), X(k.x) - 13, Y(k.y) - 19);
  for (const [i, c] of L.coins.entries()) if (!c.got && c.x - cam > -9 && c.x - cam < W + 9) g.drawImage(COIN(((s.t * 8 | 0) + i) % 4), X(c.x) - 6, Y(c.y) - 6);
  for (const c of L.crates) { const x = X(c.x); if (x < -12 || x > W + 12) continue; if (c.fall) { g.fillStyle = RIM; g.fillRect(x - 11, Y(c.y) - 30, 22, 7); g.fillStyle = '#e2622b'; g.fillRect(x - 10, Y(c.y) - 29, 20, 5); g.fillStyle = '#fff6df'; g.fillRect(x - 3, Y(c.y) - 29, 6, 5); g.fillRect(x - 9, Y(c.y) - 23, 1, 10); g.fillRect(x + 8, Y(c.y) - 23, 1, 10); } g.drawImage(CRATE(f(2, 4)), x - 9, Y(c.y) - 15); }
  drawTools(s, g, X, Y, W, H); drawRings(s, g, X, Y, W);
  if (L.heart) g.drawImage(HEART(1), X(L.heart.x) - 4, Y(L.heart.y) - 4 + Math.round(Math.sin(s.t * 4) * 2));

  // exit portal: a ring of turning pixels
  { const x = X(L.portal.x), y = Y(L.portal.y) - 25; if (x > -40 && x < W + 40) { g.fillStyle = '#14202c'; for (let q = -20; q <= 20; q++) { const k = Math.sqrt(1 - (q / 21) ** 2) * 11 | 0; g.fillRect(x - k, y + q, k * 2, 1); } for (let q = 0; q < 54; q++) { const a = q * 2.4 + s.t * 3, r = (q % 9) / 9 + .12; g.fillStyle = ['#fff6df', '#f5c431', '#e2622b'][q % 3]; g.fillRect(x + Math.cos(a) * 11 * r | 0, y + Math.sin(a) * 21 * r | 0, 1 + (q % 2), 1 + (q % 2)); } for (let q = 0; q < 40; q++) { const a = q / 40 * 6.283 - s.t * 2; g.fillStyle = q % 10 < 7 ? '#d5dde2' : '#f5c431'; g.fillRect((x + Math.cos(a) * 13 | 0) - 1, (y + Math.sin(a) * 24 | 0) - 1, 3, 3); } } }

  // gun waiting in a hologram
  if (s.pick) { const x = X(s.pick.x), y = Y(150), G = GUNS[s.pick.g], art = gunArt(s.pick.g); g.fillStyle = G.col; for (let q = 0; q < 52; q++) for (let k = -12; k <= 12; k++) if (dither(x + k & 3, q + (s.t * 20 | 0) & 3, .32 * (1 - q / 60) * (1 - Math.abs(k) / 18))) g.fillRect(x + k, y - q, 1, 1); g.fillStyle = '#262c3b'; g.fillRect(x - 13, y - 3, 27, 3); g.fillStyle = G.col; g.fillRect(x - 11, y - 4, 23, 1); for (let q = 0; q < 12; q++) { const a = q / 12 * 6.283 + s.t * 2.5; g.fillRect(x + Math.cos(a) * 19 | 0, y - 26 + Math.sin(a) * 6 | 0, 2, 1); } if (f(17, 20) !== 3) g.drawImage(art, x - art.width / 2 | 0, y - 32 + Math.round(Math.sin(s.t * 3) * 2)); }

  drawHazards(s, g, X, Y);
  for (const e of L.foes) {
    if (e.boss) { if (!e.dead && e.kind !== 'mole') drawBoss(s, e, g, X, Y); continue; }
    if (e.dead || e.x - cam > W + 20 || e.x - cam < -20) continue;
    const T = FOES[e.kind], fr = e.kind === 'sniper' ? (e.cd > 1.9 ? 2 : 0) : e.kind === 'splitter' ? +(e.y >= e.oy) : e.kind === 'turret' ? (e.cd < .3 ? 2 : e.cd > 1.15 && e.cd < 1.3 ? 1 : 0) : e.kind === 'hopper' ? +(e.y < e.oy - 2) : e.kind === 'stalker' && e.air ? 4 : f(4, e.kind === 'stalker' ? 14 : 10), x = X(e.x), y = Y(e.y);
    const im = e.hit > 0 ? white(e.kind, fr) : foe(e.kind, fr, paintOf(e)); g.drawImage(e.face > 0 ? mirror(im) : im, x - 15, y - 24);
    if (e.cold > 0 || e.ice > 0) for (let q = 0; q < (e.ice > 0 ? 26 : 9); q++) { g.fillStyle = q % 2 ? '#ffffff' : '#a8dcff'; g.fillRect(x - 10 + hash(q, 3) % 20, y - 2 - hash(q, 8) % T.h, 2, 2); }
    if (e.lock > 0) { const ax = x + e.face * 14, ay = y - 12, bx = X(e.ax ?? s.x), by = Y(e.ay ?? s.y), n = Math.hypot(bx - ax, by - ay) / 3 | 0; g.fillStyle = e.lock < .18 ? '#ffffff' : '#ff5c4a'; for (let q = 0; q < n; q++) if (e.lock < .3 || q % 2) g.fillRect(ax + (bx - ax) * q / n | 0, ay + (by - ay) * q / n | 0, 2, 1); }
    const cant = e.lv > GUNS[Math.max(0, s.gun)].max, top = y - T.h - 12; text(g, 'LV ' + e.lv, x, top, cant ? '#ffd94a' : '#fff6df', 1, .5);
    if (e.hp < e.max) { g.fillStyle = RIM; g.fillRect(x - 9, top + 7, 18, 3); g.fillStyle = '#d8402f'; g.fillRect(x - 8, top + 8, Math.ceil(16 * e.hp / e.max), 1); }
    if (e.sh > 0) { g.fillStyle = e.sh > .2 ? '#ffffff' : '#ffd94a'; const r = 19 - e.sh * 14; for (let k = 0; k < 6; k++) for (let q = 0; q < 9; q++) if ((q + k) % 4) { const a = k * 1.047, b = a + 1.047, u = q / 9; g.fillRect(x + (Math.cos(a) * (1 - u) + Math.cos(b) * u) * r | 0, y - T.h / 2 + (Math.sin(a) * (1 - u) + Math.sin(b) * u) * r | 0, 1, 1); } }
  }
  for (const b of s.bolts) { if (b.bomb) { g.fillStyle = RIM; g.fillRect(X(b.x) - 4, Y(b.y) - 4, 8, 8); g.fillStyle = '#5b6377'; g.fillRect(X(b.x) - 3, Y(b.y) - 3, 6, 6); g.fillStyle = f(2, 12) ? '#ff6a4a' : '#fff0dc'; g.fillRect(X(b.x) - 1, Y(b.y) - 1, 2, 2); continue; } g.fillStyle = '#7a1f22'; g.fillRect(X(b.x) - 4, Y(b.y) - 3, 8, 6); g.fillStyle = '#ff6a4a'; g.fillRect(X(b.x) - 3, Y(b.y) - 2, 6, 4); g.fillStyle = '#fff0dc'; g.fillRect(X(b.x) - 2, Y(b.y) - 1, 3, 2); }

  drawPals(s, g, X, Y);
  if (s.phase !== 'dead' && s.phase !== 'out' && !(s.inv > 0 && f(2, 16))) {
    const kind = s.ground ? (Math.abs(s.vx) < 12 ? 'idle' : 'run') : s.glide ? 'glide' : s.vy < 0 ? 'jump' : 'fall', F = s.face, trail = Math.abs(s.vx) > 20 ? Math.sign(s.vx) : F, pace = ((s.stride * F / 10.5 | 0) % 8 + 8) % 8, pic = body(kind, kind === 'run' ? pace : 0), img = F < 0 ? mirror(pic) : pic, hx0 = F < 0 ? -pic.sx - 1 : pic.sx, px = X(s.x), py = Y(s.y);
    const sq = Math.round(s.squash * 3), nx = px + hx0 - 3 * F, ny = py + pic.sy - 3;
    let lx = nx, ly = ny; const wind = s.glide ? -1.1 : s.ground ? .12 : Math.max(-.6, Math.min(.9, -s.vy / 300));   // scarf
    for (let q = 0; q < 17; q++) { lx -= 1.15 * trail; ly += wind * .55 + Math.sin(s.t * 15 - q * .55) * .11 * q * .6; const t = q > 14 ? 2 : 4; g.fillStyle = RIM; g.fillRect(Math.round(lx) - 1, Math.round(ly) - 1, 3, t + 2); }
    lx = nx; ly = ny; for (let q = 0; q < 17; q++) { lx -= 1.15 * trail; ly += wind * .55 + Math.sin(s.t * 15 - q * .55) * .11 * q * .6; const t = q > 14 ? 2 : 4; g.fillStyle = q % 6 > 3 ? suit().R : suit().r; g.fillRect(Math.round(lx), Math.round(ly), 2, t); }
    drawAura(s, g, px, py); drawWings(s, g, px, py); drawRope(s, g, X, Y);
    const K = suit(), sx = px + hx0, sy = py + pic.sy + sq, armed = s.gun >= 0, long = s.gun > 0, sway = kind === 'run' ? Math.sin(pace / 8 * 6.283) * 6 : 0;
    const rp = s.rel > 0 ? 1 - s.rel / GUNS[s.gun].reload : 0, st = Math.round(s.aim * 18 / Math.PI) - Math.round(Math.sin(rp * Math.PI) * 4) * F, a = st * Math.PI / 18, k = s.kick, co = Math.cos(a), si = Math.sin(a), hx = sx - 33 - Math.round(co * k), hy = sy - 33 - Math.round(si * k);
    const grip = (u, w) => { w *= co < -.01 ? -1 : 1; return [hx + 33 + co * u - si * w, hy + 33 + si * u + co * w]; };      // a point on the gun, in screen pixels
    const pump = rp ? Math.sin(rp * Math.PI * 2) * 4 : armed && GUNS[s.gun].pump && s.cool > 0 ? Math.sin(s.cool / GUNS[s.gun].rate * Math.PI) * 4 : 0;
    const back = armed ? grip(long ? 16 - pump : 10, long ? 2 : 3) : [sx - sway * F, sy + 10 - Math.abs(sway) * .3], front = armed ? grip(long ? 8 : 8, long ? 3 : 3) : [sx + sway * F, sy + 10 - Math.abs(sway) * .3];
    limb(g, sx + 3 * F, sy, back[0], back[1], long ? 9 : 6.5, K.O, K.b);                  // far arm, behind the body
    g.drawImage(img, px - 20, py - 41 + sq, 40, 42 - sq);
    if (armed) g.drawImage(held(s.gun, st, s.spin % 2), hx, hy);
    limb(g, sx - F, sy, front[0], front[1], 6, K.o, K.b);                                 // near arm, in front
    if (armed) {
      if (rp) { const C = GUNS[s.gun].col, gx = hx + 33 + Math.cos(a) * 14, gy = hy + 33 + Math.sin(a) * 14; for (let q = 0; q < 14; q++) { const t = (rp * 3 + q / 14) % 1, w = q * 2.4 + rp * 6, r = (1 - t) * 22; g.fillStyle = q % 3 ? C : GUNS[s.gun].hot; g.fillRect(gx + Math.cos(w) * r | 0, gy + Math.sin(w) * r | 0, t > .5 ? 2 : 1, t > .5 ? 2 : 1); } g.fillStyle = RIM; g.fillRect(px - 12, py - 51, 25, 4); g.fillStyle = C; g.fillRect(px - 11, py - 50, Math.round(23 * rp), 2); }
      if (s.flash > 0) { const G = GUNS[s.gun], m = muzzle(s.gun) + 3, mx = hx + 33 + Math.cos(a) * m | 0, my = hy + 32 + Math.sin(a) * m | 0, z = G.puff; g.fillStyle = G.col; g.fillRect(mx - 1, my - z / 2 | 0, 3, z); g.fillRect(mx - 2, my - 1, z + 3, 3); g.fillRect(mx, (my - z / 3 | 0), z / 2 | 0, z * .7 | 0); g.fillStyle = G.hot; g.fillRect(mx, my - 1, z / 2 + 1 | 0, 3); }
    }
  }
  for (const b of s.shotsFx) {
    const G = GUNS[b.g], x = X(b.x), y = Y(b.y), m = Math.hypot(b.vx, b.vy), ux = b.vx / m, uy = b.vy / m, n = G.len || 12; if (drawShot(g, b, G, x, y, ux, uy, s.t)) continue;
    if (G.hole) { for (let q = 0; q < 70; q++) { const t = (q / 70 + s.t * 1.6) % 1, r = 6 + (1 - t) * 24, w = q * 2.4 + t * 5; g.fillStyle = q % 4 ? G.col : G.hot; g.fillRect(x + Math.cos(w) * r | 0, y + Math.sin(w) * r * .6 | 0, t > .6 ? 2 : 1, t > .6 ? 2 : 1); } for (let q = -8; q <= 8; q++) { const k = Math.sqrt(72 - q * q) | 0; g.fillStyle = G.col; g.fillRect(x - k - 1, y + q, k * 2 + 2, 1); } for (let q = -6; q <= 6; q++) { const k = Math.sqrt(44 - q * q) | 0; g.fillStyle = '#0a0710'; g.fillRect(x - k, y + q, k * 2, 1); } continue; }
    if (G.style === 'missile') { for (let q = 4; q < 13; q++) if (hash(q, s.t * 40 | 0) % 3) { g.fillStyle = q < 8 ? '#ffb732' : '#b4b7c2'; g.fillRect(x - ux * q | 0, y - uy * q | 0, 2, 2); } g.fillStyle = RIM; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = G.hot; g.fillRect(x - 2, y - 2, 4, 4); g.fillStyle = '#d8402f'; g.fillRect(x + ux * 3 - 1 | 0, y + uy * 3 - 1 | 0, 3, 3); continue; }
    if (G.style === 'rail') { for (let q = 0; q < n; q += 2) { const c = Math.sin(q * .35 + s.t * 40) * 4; g.fillStyle = G.col; g.fillRect(x - ux * q - uy * c | 0, y - uy * q + ux * c | 0, 2, 2); g.fillStyle = G.hot; g.fillRect(x - ux * q - 1 | 0, y - uy * q - 1 | 0, 3, 3); } continue; }
    for (let q = n; q >= 0; q--) { if (q > 5 && dither(x - q & 3, y & 3, q / n * .8)) continue; const t = G.thin ? 1 : q < 5 ? 3 : 1; g.fillStyle = q < 4 ? G.hot : G.col; g.fillRect(x - ux * q - 1 | 0, y - uy * q - (t >> 1) | 0, 2, t); }
    if (G.thin) { g.fillStyle = G.col; g.fillRect(x - 8 + f(3, 30) * 3, y - 2 + f(2, 30) * 4, 2, 1); }
  }
  drawBeams(s, g, X, Y, H);
  for (const r of s.rings) { g.fillStyle = r.c; const n = 10 + r.r * 2 | 0; for (let q = 0; q < n; q++) { const a = q / n * 6.283; g.fillRect(X(r.x) + Math.cos(a) * r.r | 0, Y(r.y) + Math.sin(a) * r.r * (r.flat ? .3 : 1) | 0, 2, r.flat ? 1 : 2); } }
  for (const b of s.bits) { g.fillStyle = b.c; g.fillRect(X(b.x), Y(b.y), b.z, b.z); }
  tile(sea(era, 1), .7, H - 24 + up2 * .6 | 0);
  for (const w of s.words) text(g, w.str, X(w.x), Y(w.y), w.c, 1, .5);

  if (s.phase === 'get') {                                           // the gun builds itself out of light
    const G = s.gift || GUNS[s.gun], a = s.gift ? gearArt(GEAR.indexOf(s.gift)) : gunArt(s.gun), z = Math.max(3, Math.min(6, W / 70 | 0)), t = Math.min(1, s.pt / .9), w = a.width * z, x = (W - w) / 2 | 0, y = H * .4 - a.height * z / 2 | 0;
    g.fillStyle = '#10141f'; for (let yy = 0; yy < H; yy += 2) g.fillRect(0, yy, W, 1); g.fillRect(0, y - 26, W, a.height * z + 62); g.fillStyle = G.col; g.fillRect(0, y - 26, W * t, 1); g.fillRect(W * (1 - t), y + a.height * z + 35, W * t, 1);
    const cols = Math.ceil(a.width * t); g.drawImage(a, 0, 0, cols, a.height, x, y, cols * z, a.height * z);
    a.src.a.forEach((c, i) => { const cx = i % a.width, cy = i / a.width | 0; if (c && cx >= cols && cx < cols + 9) { const far = (cx - cols + 1) * 3; g.fillStyle = hash(i, s.t * 20 | 0) % 2 ? G.col : c; g.fillRect(x + cx * z + far, y + cy * z + (hash(i, 4) % 9 - 4) * far / 5 | 0, 2, 2); } });
    if (t < 1) { g.fillStyle = G.hot; g.fillRect(x + cols * z, y - 8, 2, a.height * z + 16); } else if (s.pt < .93) { g.fillStyle = G.hot; g.fillRect(x - 4, y, w + 8, a.height * z); }
    text(g, G.name, W / 2, y - 17, G.col, 2, .5); text(g, s.gift ? G.tip + (v0.touch ? '' : '') : G.max > 999 ? 'HURTS EVERY ENEMY' : 'HURTS ENEMIES UP TO LV ' + G.max, W / 2, y + a.height * z + 18, '#fff6df', 1, .5);
  }
  if (s.place > performance.now() && !s.demo) { const t = ERAS[era].name, z = Math.max(2, Math.min(4, W / (t.length * 5) | 0)), y = H * .3 | 0; g.fillStyle = '#191722'; g.fillRect(0, y - 12, W, z * 5 + 34); g.fillStyle = ERAS[era].top[0]; g.fillRect(0, y - 12, W, 1); g.fillRect(0, y + z * 5 + 21, W, 1); text(g, t, W / 2, y, ERAS[era].top[0], z, .5); text(g, ERAS[era].about.replace(/[^\w .]/g, ''), W / 2, y + z * 5 + 8, '#fff6df', 1, .5); }
  if (!s.demo) { drawAim(s, g, X, Y); hudIn(s, g, W, H); }
  // level change: columns of pixels close, then open
  const shut = s.phase === 'out' ? Math.max(0, s.pt - .35) / .5 : s.phase === 'in' ? 1 - s.pt / .4 : 0;
  if (shut > 0) { g.fillStyle = '#191722'; for (let x = 0, i = 0; x < W; x += 8, i++) g.fillRect(x, 0, 8, H * Math.min(1, Math.max(0, shut * 1.6 - (hash(i, 9) % 60) / 100))); if (s.phase === 'in' || shut > .7) { const q = s.n + (s.phase === 'out'), z = W < 300 ? 3 : 4; text(g, q > LAST ? 'THE END' : 'LEVEL ' + q, W / 2, H / 2 - 12, '#f5c431', z, .5, null); if (q <= LAST && isBoss(q)) text(g, bossesAt(q).map(k => BOSS[k].name).join(' + '), W / 2, H / 2 + 16, '#ff7a5c', 2, .5, null); } }
}
// an arm: two segments with the elbow hanging down, then a glove
function limb(g, x0, y0, x1, y1, len, c, glove) {
  const d = Math.hypot(x1 - x0, y1 - y0) || 1, m = Math.min(d, len * 2 - .5), ux = (x1 - x0) / d, uy = (y1 - y0) / d, h = Math.sqrt(Math.max(0, len * len - m * m / 4)), ex = x0 + ux * m / 2, ey = y0 + uy * m / 2, k = ux >= 0 ? 1 : -1, qx = ex - uy * h * k, qy = ey + ux * h * k;
  const seg = (ax, ay, bx, by, t) => { const n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))) || 1; for (let i = 0; i <= n; i++) g.fillRect(Math.round(ax + (bx - ax) * i / n - t / 2), Math.round(ay + (by - ay) * i / n - t / 2), t, t); };
  const ox = x0 + ux * m, oy = y0 + uy * m; g.fillStyle = RIM; seg(x0, y0, qx, qy, 5); seg(qx, qy, ox, oy, 5); g.fillStyle = c; seg(x0, y0, qx, qy, 3); seg(qx, qy, ox, oy, 3); g.fillStyle = glove; g.fillRect(Math.round(ox - 2), Math.round(oy - 2), 4, 4);
}
function hudIn(s, g, W, H) {
  for (let i = 0; i < HP(s.n, s); i++) g.drawImage(HEART(+(i < s.hp)), 7 + i * (HP(s.n, s) > 7 ? 7 : 10), 7);
  g.drawImage(COIN(0), 6, 17); text(g, s.coins, 20, 21, '#fff6df'); text(g, s.score + ' PTS', 8, 32, '#fff3b8'); if (hasGear(s, 1)) for (let i = 0; i < usesMax(s); i++) { const x = 50 + i * 9, on = i < s.uses || has(s, 'infinity'); g.fillStyle = RIM; g.fillRect(x - 1, 18, 8, 10); g.fillStyle = on ? '#f5c431' : '#4a4656'; g.fillRect(x, 19, 2, 5); g.fillRect(x + 4, 19, 2, 5); g.fillRect(x, 23, 6, 2); g.fillRect(x + 2, 24, 2, 3); }
  text(g, 'LEVEL ' + s.n, W / 2, 7, '#fff6df', 2, .5); const w = Math.min(110, W * .3) | 0, x = (W - w) / 2 | 0;
  g.fillStyle = RIM; g.fillRect(x - 1, 20, w + 2, 5); const B = s.L.foes.filter(e => e.boss), left = B.reduce((t, e) => t + Math.max(0, e.hp), 0) / (B.reduce((t, e) => t + e.max, 0) || 1); g.fillStyle = B.length ? '#d8402f' : '#f5c431'; g.fillRect(x, 21, w * (B.length ? left : s.at / Math.max(1, s.L.path.length - 1)), 3); const live = B.filter(e => !e.dead), title = s.n === LAST ? (s.L.army.length ? 'ALIEN ARMY. WAVE ' + (s.L.wave || 1) + ' OF 4' : 'OVERLORD ZYX') : live.map(e => BOSS[e.kind].name).join(' + '); if (s.L.arena) text(g, title, W / 2, 28, '#ff9d85', 1, .5); text(g, kmLeft(s.n, s.L.arena ? 0 : s.at / Math.max(1, s.L.path.length - 1)) + ' KM TO ALIEN HQ', W / 2, s.L.arena ? 36 : 28, '#b4d9b3', 1, .5);
  toolHud(s, g, W, H); const list = gunBar(s, W); list.forEach((i, k) => { const G = GUNS[i], bx = 7 + k * 33, by = slotY(H), own = s.guns[i], on = i === s.gun; g.fillStyle = on ? '#f5c431' : RIM; g.fillRect(bx, by, 31, 15); g.fillStyle = own ? '#3d4760' : '#2a2733'; g.fillRect(bx + 1, by + 1, 29, 13); if (own) { text(g, (k + 1) % 10, bx + 1, by - 7, on ? '#f5c431' : '#fff6df'); const a = gunArt(i); g.drawImage(a, bx + (31 - a.width) / 2 | 0, by + (15 - a.height) / 2 | 0); } else { const sale = G.at <= Math.max(save.level, s.n); text(g, sale ? (G.cost > 999 ? 'SHOP' : 'BUY ' + G.cost) : 'LV ' + G.at, bx + 16, by + 5, sale ? ((s.t * 2 | 0) % 2 ? '#f5c431' : '#fff6df') : '#8b8799', 1, .5, null); } });
  if (s.gun >= 0) { const G = GUNS[s.gun], q = s.ammo[s.gun], by = slotY(H), end = 11 + list.length * 33, wide = end + 125 < W, x = wide ? end : 8, y = wide ? by + 3 : v0.touch ? by + 19 : by - 24, none = !endless(s) && q.m + q.r === 0; text(g, endless(s) ? 'NO LIMIT' : s.rel > 0 ? 'RELOADING' : q.m + '/' + q.r, x, y, none ? '#ff6a4a' : q.m <= G.mag * .25 && !endless(s) ? '#ffb732' : '#fff6df', 2); }
}
// the gun bar: your newest guns, the next one for sale, or the next one to unlock
function gunBar(s, W) {
  const own = GUNS.map((G, i) => i).filter(i => s.guns[i]), room = Math.max(4, Math.min(11, (W - 14) / 33 | 0)), next = GUNS.findIndex((G, i) => i && !s.guns[i]); let list = own.slice(-Math.min(10, room - 1)); if (s.gun >= 0 && !list.includes(s.gun)) list = [s.gun, ...list.slice(1)];
  return next > 0 ? [...list, next] : list;
}
const cycle = (s, k) => { const own = GUNS.map((G, i) => i).filter(i => s.guns[i]); if (own.length > 1) swap(s, own[(own.indexOf(s.gun) + k + own.length) % own.length]); };
const slotY = H => v0.touch ? 46 : H - 22;
const slotAt = e => { const b = v0.cv.getBoundingClientRect(), x = (e.clientX - b.left) * v0.w / b.width, y = (e.clientY - b.top) * v0.h / b.height, by = slotY(v0.h), k = Math.floor((x - 7) / 33), list = gunBar(S, v0.w); return y > by - 8 && y < by + 17 && x > 6 && k < list.length ? list[k] : -1; };

// ---------- canvases ----------
function view(cv, tall) {
  const v = {cv, g: cv.getContext('2d'), w: 0, h: 0, seen: false, touch: matchMedia('(pointer:coarse)').matches};
  v.size = () => {
    const b = cv.parentElement, d = devicePixelRatio || 1, cw = b.clientWidth * d, ch = b.clientHeight * d; if (!cw || !ch) return;
    const k = Math.max(1, Math.min(Math.round(ch / tall), Math.floor(cw / 250) || 1)), w = Math.ceil(cw / k), h = Math.ceil(ch / k);
    if (w !== v.w || h !== v.h) { v.w = cv.width = w; v.h = cv.height = h; cv.style.width = w * k / d + 'px'; cv.style.height = h * k / d + 'px'; }
  };
  return v;
}
let save = {level: 1, guns: [], coins: 0, score: 0, skins: [0], skin: 0, run: null, seen: [], gifts: [], t: 0, epoch: 0};
try { save = Object.assign(save, JSON.parse(localStorage.getItem('infi-save'))); } catch {}
const whole = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v)) || 0));
function tidy(s) {
  if (s.gv !== 2) { const old = Array.isArray(s.guns) ? s.guns : []; s.guns = []; old.forEach((q, i) => { if (q && OLD_GUNS[i] !== undefined) s.guns[OLD_GUNS[i]] = true; }); if (s.run) { s.run.gun = OLD_GUNS[s.run.gun]; s.run.ammo = null; s.run.at = 0; s.run.got = []; s.run.dead = []; } s.gv = 2; }      // saves from before there were 21 guns
  s.gifts = [...new Set(Array.isArray(s.gifts) ? s.gifts : [])].filter(k => GEAR.some(G => G.key === k));
  s.seen = [...new Set((Array.isArray(s.seen) ? s.seen : []).map(String))].filter(k => STORY[k]);
  s.level = whole(s.level, 1, LAST); s.guns = GUNS.map((G, i) => !!s.guns?.[i]); s.coins = whole(s.coins, 0, 1e9); s.score = whole(s.score, 0, 1e12); s.t = whole(s.t, 0, 1e15); s.epoch = whole(s.epoch, 0, 1e15);
  s.skins = [...new Set([0, ...(Array.isArray(s.skins) ? s.skins : [])])].filter(i => SKINS[i]); s.skin = s.skins.includes(s.skin) ? s.skin : 0;
  if (s.run) { const n = whole(s.run.n, 0, LAST); if (!n || n > s.level) s.run = null; else s.run.n = n; } else s.run = null; return s;
}
tidy(save); wear = save.skin;
const opened = {t: save.t, coins: save.coins, skin: save.skin, epoch: save.epoch};      // as it was when the page opened
let canStore = true;
function keep() {
  const body = JSON.stringify({...save, t: 0}); if (body === keep.last) return; keep.last = body; save.t = Date.now();
  try { localStorage.setItem('infi-save', JSON.stringify(save)); } catch { canStore = false; } cloud.push(); status();
}
keep.last = JSON.stringify({...save, t: 0});
// where you are in the level: last island, hearts, ammo, and what is already collected or destroyed
function snapshot() {
  if (S.demo || !['run', 'pause'].includes(mode) || !['run', 'get', 'in'].includes(S.phase)) return; const L = S.L;
  save.run = {n: S.n, at: L.arena ? 0 : S.safe.i | 0, hp: L.arena ? HP(S.n, S) : S.hp, gun: S.gun, coins: S.coins, score: S.score, kills: S.kills, ammo: L.arena ? null : S.ammo.map(q => [q.m, q.r]), got: L.arena ? [] : L.coins.flatMap((q, i) => q.got ? [i] : []), dead: L.arena ? [] : L.foes.slice(0, L.count).flatMap((q, i) => q.dead ? [i] : []), heart: !!L.heart, hunts: L.hunts.length, uses: S.uses, saves: S.saves, kit: S.kit, tool: S.tool};
}
function restore(s, r) {
  const L = s.L; s.coins = whole(r.coins, 0, 1e6); s.score = whole(r.score, 0, 1e12); s.kills = whole(r.kills, 0, 1e6); if (s.guns[r.gun]) s.gun = r.gun; if (L.arena) return;
  const p = L.path[whole(r.at, 0, L.path.length - 1)]; s.safe = s.on = p; s.at = p.i; s.x = p.i ? p.x + Math.min(26, p.w / 2) : 0; s.y = p.y; s.cy = Math.max(0, 112 - s.y); s.inv = 2; s.hp = whole(r.hp, 1, HP(s.n, s));
  if (Array.isArray(r.ammo)) s.ammo.forEach((q, i) => { const T = GUNS[i].total || 0; q.m = whole(r.ammo[i]?.[0], 0, GUNS[i].mag || 0); q.r = whole(r.ammo[i]?.[1], 0, T - q.m); });
  for (const i of r.got || []) if (L.coins[i]) L.coins[i].got = 1; for (const i of r.dead || []) if (L.foes[i]) L.foes[i].dead = true; if (!r.heart) L.heart = null; s.uses = whole(r.uses ?? usesMax(s), 0, usesMax(s)); s.saves = whole(r.saves ?? 2, 0, 2); s.kit = whole(r.kit ?? 1, 0, 1); s.tool = GI[r.tool] === undefined ? null : r.tool; L.hunts = L.hunts.slice(L.hunts.length - whole(r.hunts, 0, L.hunts.length));
}

// ---------- saving to your Claude account, when the page runs there ----------
const cloud = {doc: null, ready: false, busy: false, again: false, ok: false, timer: 0,
  async start() {
    try {
      if (!window.claude?.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
      const id = await user.id(); if (!id) return; cloud.doc = db.doc('data/users/' + id + '/game'); await cloud.pull();
    } catch { cloud.ready = false; }
  },
  // nothing is written until a real answer has come back, so a slow start can never wipe a save
  async pull(tries = 0) {
    const a = await cloud.doc.get(); if (a.metadata?.fromCache) { if (tries < 5) setTimeout(() => cloud.pull(tries + 1).catch(() => {}), 3000); return; }
    cloud.ready = true; if (a.exists) merge(tidy(JSON.parse(JSON.stringify(a.data())))); cloud.push(0); status();
  },
  push(wait = 4000) { if (!cloud.ready) return; clearTimeout(cloud.timer); cloud.timer = setTimeout(cloud.write, wait); },
  async write() {
    if (cloud.busy) { cloud.again = true; return; } const body = JSON.stringify(save); if (body === cloud.sent) return; cloud.busy = true;
    try { await cloud.doc.set(JSON.parse(body)); cloud.sent = body; cloud.ok = true; } catch { cloud.ok = false; cloud.push(30000); }
    cloud.busy = false; status(); if (cloud.again) { cloud.again = false; cloud.push(); }
  }};
// joins the account's save with this browser's: nothing earned on either is lost, and a reset beats anything older
function merge(far) {
  const playing = mode !== 'demo', newer = far.t > opened.t;
  if (far.epoch > save.epoch) { if (save.epoch === opened.epoch) Object.assign(save, far); }
  else if (far.epoch === save.epoch) {
    if (newer) { save.coins = Math.max(0, far.coins + save.coins - opened.coins); if (save.skin === opened.skin) save.skin = far.skin; if (!playing) save.run = far.run; }
    save.level = Math.max(save.level, far.level); save.score = Math.max(save.score, far.score); save.guns = save.guns.map((q, i) => q || far.guns[i]); save.skins = [...new Set([...save.skins, ...far.skins])]; save.seen = [...new Set([...save.seen, ...far.seen])]; save.gifts = [...new Set([...save.gifts, ...far.gifts])];
  }
  tidy(save); wear = save.skin; if (playing) S.guns = S.guns.map((q, i) => q || save.guns[i]); else startAt = save.run?.n || save.level; keep(); shop(); if (!playing) stepper();
}
function status() { const e = $('saved'); if (e) e.textContent = cloud.ok ? 'Progress saved to your Claude account.' : canStore ? 'Progress saves by itself in this browser.' : 'This browser is blocking saves, so progress will be lost when you leave.'; }

const v0 = view($('game'), 232);
let mode = 'demo', S = fresh(32, gunsFor(32), true), startAt = save.run?.n || save.level, last = 0, acc = 0;

const teach = s => { const k = forSale(s); if (k > 0) { s.words.push({str: GUNS[k].tag + ' IN THE SHOP. PRESS E', x: 60, y: 84, c: '#f5c431', life: 5, still: true}); Sound.play('alert'); } };
let shown = 1;                                                       // which gun the page is showing off
const demos = [...document.querySelectorAll('canvas[data-demo]')].map(cv => {
  const gun = cv.dataset.demo === 'gun', gear = GEAR.findIndex(q => q.key === cv.dataset.demo), d = {v: view(cv, gear < 0 ? 176 : 216)}; d.n = () => { if (gear >= 0) return GEAR[gear].from + 1 + 2 * (Math.random() * 4 | 0) + gear; if (!gun) return +cv.dataset.demo; const k = GUNS[shown].at + 1 + (Math.random() * 7 | 0); return Math.min(LAST - 1, isBoss(k) ? k + 1 : k); };
  d.make = () => { const n = d.n(); d.s = fresh(n, GUNS.map((G, i) => gun ? i <= shown : G.at <= (gear < 0 ? 100 : n)), true);
    if (gear >= 0) { const s = d.s, k = s.L.path.findIndex(p => gear ? p.rings : p.via && !p.rings), p = s.L.path[Math.max(0, k - 1)]; Object.assign(s, {at: p.i, on: p, safe: p, x: p.x + p.w * .25, y: p.y, cy: Math.max(0, 112 - p.y), phase: 'run'}); s.L.foes = []; s.L.spikes = []; s.stop = k + 1; } }; d.make(); return d;
});
function panel(title, line, btn) { toolCards(); snapshot(); keep(); shop(); $('title').textContent = title; $('line').textContent = line; $('start').textContent = btn; $('panel').hidden = false; $('touch').hidden = $('pause').hidden = true; $('pick').hidden = mode === 'pause'; stepper(); }
function stepper() { startAt = Math.max(1, Math.min(save.level, startAt)); if ($('at').length !== save.level) $('at').innerHTML = Array.from({length: save.level}, (_, i) => `<option value="${i + 1}">Level ${i + 1}${isBoss(i + 1) ? ', boss' : ''}</option>`).join(''); $('at').value = startAt; const mid = mode === 'pause' || save.run?.n === startAt; $('again').hidden = !mid; if (mode !== 'pause') $('start').textContent = mid ? 'Continue level ' + startAt : mode === 'won' ? 'Fight it again' : mode === 'dead' ? 'Try again' : 'Play level ' + startAt; status(); roadmap(); $('less').disabled = startAt <= 1; $('more').disabled = startAt >= save.level; }
const tunes = () => { const E = ERAS[S.L.era]; S.L.arena ? Sound.music(5, 0) : Sound.music(E.song, E.shift); };
// says where you are when you reach a new place
const arrive = s => { if (s.n % 10 === 1) s.place = performance.now() + 3400; };
// hands over new gear the first time you reach its level
function present() { const owed = GEAR.filter(q => (S.n >= q.from || (q.key === 'infinity' && has(S, 'infinity'))) && !save.gifts.includes(q.key)), G = owed[0]; if (!G) return; save.gifts.push(G.key); keep(); S.gift = G; S.phase = 'get'; S.pt = 0; Sound.play('gun'); }
function run() { Sound.wake(); $('t-hook').hidden = !hasGear(S, 1); $('t-dash').hidden = !has(S, 'dash'); $('t-slam').hidden = !has(S, 'slam'); $('t-tool').hidden = !currentTool(S); $('t-next').hidden = myTools(S).length < 2; if (['in', 'run'].includes(S.phase)) present(); tunes(); $('shop').hidden = true; mode = 'run'; $('panel').hidden = true; $('pause').hidden = false; $('touch').hidden = !v0.touch; v0.cv.focus({preventScroll: true}); }
function begin(n, again) {
  const r = !again && save.run?.n === n ? save.run : null; S = fresh(n, save.guns.slice()); if (r) restore(S, r);
  S.onGun = () => { save.guns = S.guns.slice(); keep(); }; const go = () => { run(); if (!r) arrive(S); teach(S); snapshot(); keep(); }; if (STORY[n] && !save.seen.includes(String(n))) { S.phase = 'run'; render(S, v0); } scene(n, go);
}
function ended() {
  if (S.phase === 'out') { if (mode === 'talk') return;
    const c = S.coins, n = S.n + 1; save.coins += S.n; if (n > LAST) { save.run = null; return scene('end', () => { mode = 'won'; Sound.play('win'); startAt = LAST; panel('Home safe', 'The army is gone and the planet is free. Moon and the crew finished with ' + S.score + ' points.', 'Fight it again'); }) ; }
    save.level = Math.max(save.level, n); load(S, n); S.coins = c; const go = () => { run(); arrive(S); say(S, '+' + (n - 1) + ' COINS', S.x, S.y - 50, '#f5c431'); teach(S); snapshot(); keep(); }; if (STORY[n] && !save.seen.includes(String(n))) { S.phase = 'run'; render(S, v0); } scene(n, go); return;
  }
  mode = 'dead'; save.run = null; startAt = S.n; panel('Level ' + S.n, S.why + '. ' + S.kills + (S.kills === 1 ? ' enemy' : ' enemies') + ' destroyed, ' + S.score + ' points. Best ' + save.score + '.' + (S.L.foes.some(e => e.lv > Math.max(...GUNS.map((q, i) => S.guns[i] ? q.max : 0)) && !e.elite) ? ' Your guns are too weak for this level. Visit the shop.' : ''), 'Try again'); $('start').focus({preventScroll: true});
}
function pause() { if (mode === 'run') { mode = 'pause'; S.aiming = null; S.fire = S.hold = false; steer.l = steer.r = false; S.mv = 0; panel('Paused', 'Level ' + S.n + ' is waiting.', 'Keep running'); } }

function tick(s, dt, again) { step(s, dt); if (s.over) again(); }
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; acc += dt * (mode === 'run' ? dev.rate * (S.aiming ? .12 : 1) : 1); if (mode === 'run' && S.aiming && (S.aiming.left -= dt) <= 0) closeAim(S, false); let n = 0; while (acc >= 1 / 120) { acc -= 1 / 120; n++; }
  if (v0.seen && (mode === 'run' || (!calm && (mode === 'demo' || mode === 'dead')))) {
    for (let i = 0; i < n; i++) { if (mode === 'run') tick(S, 1 / 120, ended); else if (mode === 'demo') tick(S, 1 / 120, () => load(S, 31 + Math.random() * 9 | 0)); else fx(S, 1 / 120); }
    render(S, v0);
  }
  for (const d of demos) if (d.v.seen && !calm && mode !== 'run') { for (let i = 0; i < n; i++) { tick(d.s, 1 / 120, d.make); if (d.s.stop && d.s.at >= d.s.stop) d.make(); }; render(d.s, d.v); }
}

// ---------- shop ----------
function purse() { document.querySelectorAll('[data-purse]').forEach(e => e.textContent = save.coins); }
const deal = (own, on, can, cost, lock) => lock ? 'Reach level ' + lock : on ? 'Wearing' : own ? 'Wear' : can ? 'Buy for ' + cost : cost + ' coins';
function shop() {
  $('gunshop').innerHTML = GUNS.map((k, i) => { const own = save.guns[i], lock = !own && save.level < k.at ? k.at : 0, can = save.coins >= k.cost && i; return '<li><canvas id="gun-' + i + '" width="30" height="16" role="img" aria-label="' + k.name + '"></canvas><h3>' + k.name + '</h3><p>' + (k.max > 999 ? 'Hurts every enemy' : 'Up to level ' + k.max) + '. ' + (k.mag ? k.mag + ' a mag, ' + k.total + ' total' : 'Endless ammo') + '.</p><button class="btn" id="buy-' + i + '" data-gun="' + i + '"' + (own || lock || !can ? ' disabled' : '') + '>' + (own ? 'Owned' : !i ? 'Find it in level 1' : deal(own, false, can, k.cost, lock)) + '</button></li>'; }).join('');
  GUNS.forEach((k, i) => { const q = gunArt(i); $('gun-' + i).getContext('2d').drawImage(q, (30 - q.width) / 2 | 0, (16 - q.height) / 2 | 0); });
  $('skins').innerHTML = SKINS.map((k, i) => { const own = save.skins.includes(i), on = wear === i, can = save.coins >= k.cost; return '<li' + (on ? ' class="on"' : '') + '><canvas id="skin-' + i + '" width="58" height="46" role="img" aria-label="' + k.name + ' skin"></canvas><h3>' + k.name + '</h3><p>' + (HEARTS + i) + ' hearts</p><button class="btn" id="wear-' + i + '" data-skin="' + i + '"' + (on || (!own && !can) ? ' disabled' : '') + '>' + deal(own, on, can, k.cost, 0) + '</button></li>'; }).join(''); purse(); skinCards();
}
function openShop() { if (mode === 'talk') return; if (mode === 'run') pause(); shop(); $('shop').hidden = false; $('shopx').focus({preventScroll: true}); if (!v0.seen) $('top').scrollIntoView(); }
function shutShop() { $('shop').hidden = true; if (mode === 'pause') run(); }
$('shopx').onclick = shutShop; document.querySelectorAll('[data-shop]').forEach(e => e.onclick = x => { x.preventDefault(); openShop(); });
$('gunshop').addEventListener('click', e => {
  const t = e.target.closest('[data-gun]'); if (!t || t.disabled) return; const i = +t.dataset.gun, G = GUNS[i]; if (save.guns[i] || save.level < G.at || save.coins < G.cost) return;
  Sound.wake(); Sound.play('buy'); save.coins -= G.cost; save.guns[i] = true; keep(); shop(); $('shopx').focus({preventScroll: true});
  if (mode === 'pause' && S.phase === 'run') { S.guns[i] = true; S.gun = i; S.rel = 0; S.phase = 'get'; S.pt = 0; Sound.play('gun'); }
});
function skinCards() { SKINS.forEach((k, i) => { const cv = $('skin-' + i); if (!cv) return; const g = cv.getContext('2d'), C = k.c, b = body('run', beat % 8, i); g.clearRect(0, 0, 58, 46); const nx = 28 + b.sx, ny = 43 + b.sy - 3; for (const [o, t, z] of [[1, 6, 0], [0, 4, 1]]) for (let q = 0; q < 16; q++) { g.fillStyle = z ? (q % 6 > 3 ? C.R : C.r) : RIM; g.fillRect(Math.round(nx - q * 1.15) - o, Math.round(ny + Math.sin(beat * .9 - q * .5) * q * .12) - o, 2 + o, q > 14 ? t - 2 : t); } const ax = 31 + b.sx, ay = 43 + b.sy, w = Math.sin(beat % 8 / 8 * 6.283) * 6; limb(g, ax + 3, ay, ax - w, ay + 9, 6, C.O, C.b); g.drawImage(b, 11, 2); limb(g, ax - 1, ay, ax + w, ay + 9, 6, C.o, C.b); }); }
$('skins').addEventListener('click', e => { const b = e.target.closest('[data-skin]'); if (!b || b.disabled) return; const i = +b.dataset.skin; Sound.wake(); const fresh = !save.skins.includes(i); if (fresh) { if (save.coins < SKINS[i].cost) return; save.coins -= SKINS[i].cost; save.skins.push(i); Sound.play('buy'); } else Sound.play('swap'); const up = fresh && i - wear; wear = save.skin = i; if (!S.demo) S.hp = Math.min(HP(S.n, S), S.hp + Math.max(0, up || 0)); keep(); shop(); $('wear-' + i).focus?.(); render(S, v0); });

// ---------- gun gallery ----------
$('rack').innerHTML = GUNS.map((G, i) => '<button id="show-' + i + '" data-show="' + i + '" aria-label="' + G.name + '"><canvas width="30" height="16"></canvas><span>' + G.at + '</span></button>').join('');
GUNS.forEach((G, i) => { const q = gunArt(i); $('show-' + i).firstChild.getContext('2d').drawImage(q, (30 - q.width) / 2 | 0, (16 - q.height) / 2 | 0); });
function showGun(i) { shown = i; const G = GUNS[i]; $('g-lv').textContent = 'Level ' + G.at + (i ? ', ' + G.cost + ' coins' : ', free'); $('g-name').textContent = G.name; $('g-note').textContent = G.note; $('g-cap').textContent = G.max > 999 ? 'Hurts every enemy' : 'Hurts enemies up to level ' + G.max; $('g-ammo').textContent = G.mag ? G.mag + ' a mag, ' + G.total + ' in total' : 'Never runs out'; document.querySelectorAll('[data-show]').forEach(e => e.setAttribute('aria-pressed', +e.dataset.show === i)); const d = demos.find(q => q.v.cv.dataset.demo === 'gun'); d.make(); if (calm) for (let k = 0; k < 420; k++) step(d.s, 1 / 120); if (d.v.w) render(d.s, d.v); }
$('rack').onclick = e => { const b = e.target.closest('[data-show]'); if (b) showGun(+b.dataset.show); };

// ---------- the road ----------
$('places').innerHTML = ERAS.map((E, i) => '<li><canvas id="place-' + i + '" width="200" height="96" role="img" aria-label="' + E.name + '"></canvas><b>' + (i * 10 + 1) + ' to ' + (i * 10 + 10) + '</b><h3>' + E.name + '</h3><p>' + E.about + '</p></li>').join('');
function postcard(i) { const g = $('place-' + i).getContext('2d'), E = ERAS[i]; g.drawImage(sky(200, 170, i), 30, 52, 170, 96, 30, 0, 170, 96); g.drawImage(sky(200, 170, i), 0, 52, 30, 96, 0, 0, 30, 96); g.drawImage(strip(i, 0), -60, -30); g.drawImage(strip(i, 1), -90, -20); g.drawImage(sea(i, 0), 0, 62); g.drawImage(isle(112, i, 7), 22, 56); const b = body('idle'); g.drawImage(b, 58, 62 - 41); limb(g, 78 + b.sx, 62 + b.sy, 81 + b.sx, 72 + b.sy, 6, suit().o, suit().b); g.drawImage(sea(i, 1), 0, 76); void E; }
const cardsIn = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { postcard(+e.target.id.slice(6)); cardsIn.unobserve(e.target); } }), {rootMargin: '200px'}); ERAS.forEach((E, i) => cardsIn.observe($('place-' + i)));

// ---------- tool cards ----------
function toolCards() { $('kitlist').innerHTML = GEAR.map((G, i) => { const own = G.key === 'infinity' ? save.seen.includes('end') : save.level >= G.from; return '<li' + (own ? ' class="own"' : '') + '><canvas id="tool-' + i + '" width="30" height="14"></canvas><h3>' + G.name + '</h3><p><b>' + (own ? 'Yours' : 'Boss ' + (G.from > 200 ? 200 : G.from - 1)) + '.</b> ' + G.note + ' ' + (G.kind === 'auto' ? 'Always on.' : G.kind === 'tool' ? 'Press C.' : 'Press ' + G.keys + '.') + '</p></li>'; }).join(''); GEAR.forEach((G, i) => { const q = gearArt(i); $('tool-' + i).getContext('2d').drawImage(q, 0, (14 - q.height) / 2 | 0); }); }
toolCards();

// ---------- enemy cards ----------
$('foes').innerHTML = Object.entries(FOES).map(([k, T]) => `<li><canvas id="foe-${k}" width="30" height="27" role="img" aria-label="${T.name}"></canvas><h3>${T.name}</h3><p><b>From level ${T.from}.</b> ${T.note}</p></li>`).join('') + '<li><canvas id="foe-gold" width="30" height="27" role="img" aria-label="Gold crawler"></canvas><h3>Gold crawler</h3><p><b>From level 5.</b> Three levels above the rest. If your gun bounces off, jump it.</p></li>';
const cards = [...Object.keys(FOES).map((k, i) => [$('foe-' + k), k, [0, 1, 2, 3, 4, 2, 1, 0, 3, 5, 6, 7][i]]), [$('foe-gold'), 'crawler', ELITE_PAINT]];
let beat = 0;
function cardsDraw() { beat++; for (const [c, k, p] of cards) { const g = c.getContext('2d'), fr = k === 'sniper' ? 0 : k === 'turret' ? [0, 0, 0, 0, 2, 2, 1, 0][beat % 8] : k === 'hopper' ? +(beat % 8 > 4) : beat % 4; g.clearRect(0, 0, 30, 27); g.drawImage(foe(k, fr, p), 0, k === 'hopper' && fr ? -2 : k === 'drone' || k === 'wasp' || k === 'bomber' ? Math.round(Math.sin(beat * .8) * 1.5) : 1); } }
const bosses = Object.entries(BOSS).filter(([k]) => k !== 'ufo' && k !== 'prime'); $('bosses').innerHTML = bosses.map(([k, B]) => `<li><canvas id="boss-${k}" width="110" height="70" role="img" aria-label="${B.name}"></canvas><h3>${B.name}</h3><p><b>${B.at}.</b> ${B.note}</p></li>`).join('');
function bossCards() { for (const [k] of bosses) { const g = $('boss-' + k).getContext('2d'); g.clearRect(0, 0, 110, 70); g.drawImage(bossArt(k, k === 'stomper' ? +(beat % 12 > 8) : k === 'tank' ? beat / 2 % 4 | 0 : beat % 4), 0, k === 'hornet' ? Math.round(Math.sin(beat * .5) * 2) - 3 : 4); } }
bossCards(); cardsDraw(); shop(); if (!calm) setInterval(() => document.hidden || (cardsDraw(), bossCards(), skinCards()), 110);

// ---------- input ----------
const mouse = {x: 0, y: 0, at: -1e9, down: false}, CSSW = () => v0.cv.clientWidth || 1;
// the gun follows the mouse; if the mouse rests and you use the F key it aims by itself
function mouseAim(s) { if (!mouse.down && performance.now() - mouse.at > 2500) return null; const [sx, sy] = shoulder(s); return Math.atan2(mouse.y - v0.up - sy, mouse.x + v0.cam - sx); }
const track = e => { const b = v0.cv.getBoundingClientRect(); mouse.x = (e.clientX - b.left) * v0.w / b.width; mouse.y = (e.clientY - b.top) * v0.h / b.height; mouse.at = performance.now(); };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') track(e); });
function unlockAll() { save.level = LAST; save.guns = GUNS.map(() => true); keep(); stepper(); if (!S.demo) { S.guns = save.guns.slice(); S.pick = null; if (S.gun < 0) S.gun = GUNS.length - 1; } shop(); }
function devTool() {
  if (dev.box) { dev.box.hidden = !dev.box.hidden; return; }
  const box = dev.box = document.createElement('div'), live = () => mode === 'run' || mode === 'pause'; box.className = 'dev';
  box.innerHTML = '<div><b>Dev tool</b><button data-d="close" aria-label="Close">X</button></div><label>Level <select id="dev-level">' + Array.from({length: LAST}, (_, i) => '<option value="' + (i + 1) + '">' + (i + 1) + (isBoss(i + 1) ? ' boss' : '') + '</option>').join('') + '</select></label><button data-d="go">Go to level</button><label>Gun <select id="dev-gun">' + GUNS.map((G, i) => '<option value="' + i + '">' + G.name + '</option>').join('') + '</select></label><button data-d="god">God mode: off</button><button data-d="kill">Kill all enemies</button><button data-d="ammo">Endless ammo: off</button><button data-d="coins">Add 500 coins</button><button data-d="heal">Full hearts</button><button data-d="skip">Skip level</button><button data-d="rate">Speed: 1x</button><button data-d="unlock">Unlock everything</button><button data-d="reset">Reset progress</button><p id="dev-say" role="status">All levels and guns unlocked.</p>';
  $('top').append(box); const note = t => $('dev-say').textContent = t; $('dev-level').value = S.demo ? startAt : S.n;
  $('dev-gun').onchange = () => { const i = +$('dev-gun').value; if (S.demo) return note('Start a level first.'); S.guns[i] = true; S.gun = i; S.pick = null; note(GUNS[i].name + ' equipped.'); v0.cv.focus({preventScroll: true}); };
  const act = {
    close: () => box.hidden = true,
    go: () => { begin(+$('dev-level').value, true); note('Level ' + S.n + '.'); },
    god: b => { dev.god = !dev.god; b.textContent = 'God mode: ' + (dev.god ? 'on' : 'off'); },
    kill: () => { if (!live()) return note('Start a level first.'); const near = S.L.foes.filter(e => !e.dead && (e.boss || Math.abs(e.x - S.x) < 400)); near.forEach(e => { e.hidden = false; damage(S, e, 1e9, GUNS[GUNS.length - 1], e.x, e.y); }); note(near.length + ' destroyed.'); },
    ammo: b => { dev.ammo = !dev.ammo; b.textContent = 'Endless ammo: ' + (dev.ammo ? 'on' : 'off'); },
    coins: () => { save.coins += 500; keep(); shop(); note(save.coins + ' coins.'); },
    heal: () => { if (live()) S.hp = HP(S.n, S); note('Hearts full.'); },
    skip: () => { if (!live()) return note('Start a level first.'); begin(Math.min(LAST, S.n + 1), true); $('dev-level').value = S.n; note('Level ' + S.n + '.'); },
    rate: b => { dev.rate = {1: 2, 2: .5, .5: .25, .25: 1}[dev.rate]; b.textContent = 'Speed: ' + dev.rate + 'x'; },
    unlock: () => { unlockAll(); note('All levels and guns unlocked.'); },
    reset: () => { save.epoch = Date.now(); save.run = null; save.level = 1; save.guns = GUNS.map(() => false); save.coins = 0; save.score = 0; save.skins = [0]; save.seen = []; save.gifts = []; wear = save.skin = 0; keep(); shop(); startAt = 1; stepper(); note('Progress reset to level 1.'); },
  };
  box.onclick = e => { const b = e.target.closest('[data-d]'); if (b) { act[b.dataset.d](b); if (mode === 'run') v0.cv.focus({preventScroll: true}); } };
}
let typed = ''; const sum = t => [...t].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7);
addEventListener('keydown', e => {
  if (e.repeat || e.key.length !== 1) return; typed = (typed + e.key.toLowerCase()).slice(-4); if (sum(typed) !== 9451843) return;
  typed = ''; unlockAll(); devTool();
});
const steer = {l: false, r: false}, go = (k, on) => { steer[k] = on; if (!S.demo) S.mv = steer.r - steer.l; };
const JUMPS = ['Space', 'ArrowUp', 'KeyW'], FIRES = ['KeyF', 'KeyJ', 'KeyX', 'Enter'];
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (mode === 'talk') { if (['Space', 'Enter'].includes(e.code)) { e.preventDefault(); if (!e.repeat) nextLine(); } else if (e.code === 'Escape') endScene(); return; }
  if (!$('shop').hidden) { if ((e.code === 'KeyE' || e.code === 'Escape') && !e.repeat) shutShop(); return; }
  if (mode === 'run' && S.aiming && e.code === 'Escape') return closeAim(S, false);
  if (mode === 'pause' && e.code === 'KeyP' && !e.repeat) return run();
  if (mode !== 'run' || e.target.closest?.('.dev')) return;
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') { e.preventDefault(); go('l', true); } else if (e.code === 'KeyD' || e.code === 'ArrowRight') { e.preventDefault(); go('r', true); }
  if (JUMPS.includes(e.code)) { e.preventDefault(); if (!e.repeat) { S.hold = true; jump(S); } }
  else if (FIRES.includes(e.code)) { e.preventDefault(); S.fire = true; }
  else if (/^Digit\d$/.test(e.code)) { const i = gunBar(S, v0.w)[(+e.code[5] + 9) % 10]; if (S.guns[i]) swap(S, i); }
  else if (e.code === 'KeyQ') cycle(S, 1);
  else if (e.code === 'KeyG' && !e.repeat) S.aiming ? closeAim(S, true) : openAim(S);
  else if (e.code === 'KeyR') reload(S);
  else if (e.key === 'Shift' && !e.repeat) dash(S);
  else if ((e.code === 'KeyS' || e.code === 'ArrowDown') && !e.repeat) { e.preventDefault(); slam(S); }
  else if (e.code === 'KeyC' && !e.repeat) useTool(S);
  else if (e.code === 'KeyZ' && !e.repeat) nextTool(S);
  else if (e.code === 'KeyE' && !e.repeat) openShop();
  else if (e.code === 'KeyV' && !e.repeat) full();
  else if (e.code === 'KeyP' && !e.repeat) pause();
});
addEventListener('keyup', e => { if (e.code === 'KeyA' || e.code === 'ArrowLeft') go('l', false); if (e.code === 'KeyD' || e.code === 'ArrowRight') go('r', false); if (S.demo) return; if (JUMPS.includes(e.code)) letGo(S); if (FIRES.includes(e.code)) S.fire = false; });
v0.cv.addEventListener('pointerdown', e => { if (mode !== 'run') return; e.preventDefault(); const slot = slotAt(e); if (slot >= 0) return S.guns[slot] ? swap(S, slot) : openShop(); if (e.pointerType === 'mouse') { track(e); if (e.button === 2) { if (S.aiming) return closeAim(S, true); openAim(S); mouse.hold = performance.now(); return; } if (e.button) return; if (S.aiming) return closeAim(S, true); mouse.down = S.fire = true; } else { S.hold = true; jump(S); } });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 2) { if (S.aiming && mode === 'run' && performance.now() - mouse.hold > 220) { track(e); closeAim(S, true); } return; } mouse.down = false; if (S.demo) return; if (e.pointerType === 'mouse') S.fire = false; else if (e.target === v0.cv) letGo(S); });
v0.cv.addEventListener('wheel', e => { if (mode === 'run') { e.preventDefault(); if (performance.now() - (mouse.spun || 0) > 90) { mouse.spun = performance.now(); cycle(S, e.deltaY > 0 ? 1 : -1); } } }, {passive: false});
$('talknext').onclick = nextLine; $('talkskip').onclick = endScene;
v0.cv.addEventListener('contextmenu', e => e.preventDefault());
for (const [id, down, up] of [['t-jump', () => { S.hold = true; jump(S); }, () => letGo(S)], ['t-fire', () => S.fire = true, () => { S.fire = false; S.stick = null; }], ['t-left', () => go('l', true), () => go('l', false)], ['t-right', () => go('r', true), () => go('r', false)], ['t-swap', () => cycle(S, 1), () => {}], ['t-dash', () => dash(S), () => {}], ['t-slam', () => slam(S), () => {}], ['t-tool', () => useTool(S), () => {}], ['t-next', () => nextTool(S), () => {}], ['t-hook', () => openAim(S), () => { if (S.aiming) closeAim(S, mode === 'run'); }]]) {
  $(id).addEventListener('pointerdown', e => { e.preventDefault(); $(id).setPointerCapture(e.pointerId); if (mode === 'run') down(); }); for (const t of ['pointerup', 'pointercancel']) $(id).addEventListener(t, up); $(id).addEventListener('contextmenu', e => e.preventDefault());
}
// hold Hook, drag to aim, let go to fly there
let cast = null; $('t-hook').addEventListener('pointerdown', e => { cast = [e.clientX, e.clientY]; if (S.aiming) S.aiming.drag = [0, 0]; }); $('t-hook').addEventListener('pointermove', e => { if (S.aiming && cast) S.aiming.drag = [e.clientX - cast[0], e.clientY - cast[1]]; });
// drag the Fire button to aim it like a stick
let grip = null; $('t-fire').addEventListener('pointerdown', e => grip = [e.clientX, e.clientY]); $('t-fire').addEventListener('pointermove', e => { if (!S.fire || !grip) return; const x = e.clientX - grip[0], y = e.clientY - grip[1]; if (Math.hypot(x, y) > 14) S.stick = Math.atan2(y, x); });
$('start').onclick = () => mode === 'pause' ? run() : begin(startAt);
$('again').onclick = () => begin(mode === 'pause' ? S.n : startAt, true);
$('at').onchange = () => { startAt = +$('at').value; stepper(); };
$('less').onclick = () => { startAt--; stepper(); }; $('more').onclick = () => { startAt++; stepper(); };
const hush = () => { Sound.mute(!Sound.muted); $('mute').textContent = Sound.muted ? 'Sound off' : 'Sound on'; }; $('mute').textContent = Sound.muted ? 'Sound off' : 'Sound on'; $('mute').onclick = hush;
const tune = () => $('music').textContent = Sound.noMusic ? 'Music off' : 'Music on'; tune(); $('music').onclick = () => { Sound.hush(!Sound.noMusic); tune(); };
addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.target.closest?.('select')) hush(); });
// full screen, with a fill-the-window fallback where the browser refuses
const stage = $('top'), isFull = () => document.fullscreenElement === stage || stage.classList.contains('full');
function full() {
  if (document.fullscreenElement) document.exitFullscreen(); else if (stage.classList.contains('full')) stage.classList.remove('full');
  else { const fill = () => { stage.classList.add('full'); label(); }; try { const p = stage.requestFullscreen?.({navigationUI: 'hide'}); p ? p.catch(fill) : fill(); } catch { fill(); } }
  label(); if (mode === 'run') v0.cv.focus({preventScroll: true});
}
const label = () => { document.documentElement.classList.toggle('lock', stage.classList.contains('full')); $('fullscreen').textContent = isFull() ? 'Exit full screen' : 'Full screen'; };
document.addEventListener('fullscreenchange', label); $('fullscreen').onclick = full;
$('pause').onclick = pause; addEventListener('blur', pause); document.addEventListener('visibilitychange', () => document.hidden && pause());

// ---------- start ----------
showGun(1);
const views = [v0, ...demos.map(d => d.v)];
const paint = () => { views.forEach(v => v.size()); if (v0.w) render(S, v0); for (const d of demos) if (d.v.w) render(d.s, d.v); };
if (calm) [S, ...demos.map(d => d.s)].forEach(s => { for (let i = 0; i < 420; i++) step(s, 1 / 120); });
else for (let i = 0; i < 480; i++) step(S, 1 / 120);
if (v0.touch) $('hint').textContent = 'Buttons appear when you play. Hold Jump to glide, drag Fire to aim.';
paint(); stepper();
const sized = new ResizeObserver(paint); views.forEach(v => sized.observe(v.cv.parentElement));
const watch = new IntersectionObserver(es => es.forEach(e => { const v = views.find(q => q.cv.parentElement === e.target); v.seen = e.intersectionRatio >= (v === v0 ? .5 : .1); if (v === v0 && !v.seen) pause(); }), {threshold: [0, .1, .5]});
views.forEach(v => watch.observe(v.cv.parentElement));
setInterval(() => { if (mode === 'run') { snapshot(); keep(); } }, 2000);
addEventListener('pagehide', () => { snapshot(); keep(); if (cloud.ready) cloud.write(); });
cloud.start();
requestAnimationFrame(frame);
