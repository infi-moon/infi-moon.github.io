// One tool for every boss. The first two (glider and hook) live in gear.js; these are the rest.
// kind: 'move' has its own key, 'tool' is used with C, 'auto' always works.
GEAR.push(
  {key: 'dash', name: 'Dash boots', from: 31, kind: 'move', keys: 'Shift', cd: .9, col: '#ff9a3c', hot: '#fff3c4', tip: 'PRESS SHIFT TO DASH THROUGH ANYTHING', note: 'Burst forward and nothing can touch you. The only way through an energy wall.', art: ['....wwww....', '....wggw....', '....wggw....', 'c...wggw....', '.cc.wgggww..', 'ccc.wgggggw.', '.cc.wggggggw', 'c...dddddddd', '....dd.dd.dd']},
  {key: 'slam', name: 'Ground slam', from: 41, kind: 'move', keys: 'S or Down in the air', cd: .5, col: '#ffd24a', hot: '#ffffff', tip: 'PRESS S IN THE AIR TO SLAM DOWN', note: 'Drop like a rock. The shockwave hits everything around you.', art: ['.....ww.....', '.....ww.....', '.....ww.....', '...wwwwww...', '....wwww....', '.....ww.....', 'c..........c', '.cc.cccc.cc.', 'dddddddddddd']},
  {key: 'magnet', name: 'Coin magnet', from: 51, kind: 'auto', col: '#ff5c7a', hot: '#ffffff', tip: 'COINS AND AMMO FLY TO YOU', note: 'Coins and ammo crates fly to you.', art: ['.cccc..cccc.', '.cccc..cccc.', '.cccc..cccc.', '.cccc..cccc.', '.wwww..wwww.', '.wwww..wwww.', '............', '..w..ww..w..']},
  {key: 'shield', name: 'Energy shield', from: 61, kind: 'tool', cd: 14, col: '#7fb6ff', hot: '#ffffff', tip: 'PRESS C FOR A SHIELD', note: 'A bubble that blocks every hit for three seconds.', art: ['...cccccc...', '.cc......cc.', '.c..wwww..c.', 'c..wggggw..c', 'c..wggggw..c', 'c..wggggw..c', '.c..wggw..c.', '.cc..ww..cc.', '...cccccc...']},
  {key: 'brake', name: 'Time brake', from: 71, kind: 'tool', cd: 18, col: '#c49bff', hot: '#ffffff', tip: 'PRESS C TO SLOW EVERY ENEMY', note: 'Enemies and their bullets crawl for four seconds. You do not.', art: ['...wwwwww...', '.ww..cc..ww.', '.w...cc...w.', 'w....cc....w', 'w....cccc..w', 'w..........w', '.w........w.', '.ww......ww.', '...wwwwww...']},
  {key: 'triple', name: 'Cloud boots', from: 81, kind: 'auto', col: '#d8fbff', hot: '#ffffff', tip: 'YOU CAN JUMP THREE TIMES', note: 'One more jump in the air.', art: ['....wwww....', '....wggw....', '....wggw....', '....wgggww..', '....wggggggw', '....dddddddd', '..cccc.cccc.', '.cccccccccc.', '..ccc.ccc...']},
  {key: 'spikes', name: 'Iron soles', from: 91, kind: 'auto', col: '#8e97a8', hot: '#ffffff', tip: 'CRYSTALS CANNOT HURT YOU', note: 'Walk straight over crystals and spikes.', art: ['....wwww....', '....wggw....', '....wggw....', '....wgggww..', '....wggggggw', '....dddddddd', '............', '..c..c..c...', '.ccc.cc.ccc.']},
  {key: 'sentry', name: 'Pocket sentry', from: 101, kind: 'tool', cd: 20, col: '#8de08a', hot: '#f1ffe9', tip: 'PRESS C TO DROP A SENTRY', note: 'A small turret that fights for you for nine seconds.', art: ['...wwwwww...', '..wggggggw..', 'ccwgccccgw..', '..wggggggw..', '...wwwwww...', '.....dd.....', '....dddd....', '...dd..dd...', '..dd....dd..']},
  {key: 'cell', name: 'Power cell', from: 111, kind: 'auto', col: '#a6ec6a', hot: '#ffffff', tip: 'MORE FUEL AND TWO MORE HOOKS', note: 'Half again as much glider fuel, and five hooks a level.', art: ['....wwww....', '..wwwwwwww..', '..wggggggw..', '..wgccccgw..', '..wgccccgw..', '..wgccccgw..', '..wgccccgw..', '..wggggggw..', '..dddddddd..']},
  {key: 'belt', name: 'Ammo belt', from: 121, kind: 'auto', col: '#f5c431', hot: '#ffffff', tip: 'FASTER RELOADS AND SPARE AMMO', note: 'Reload a third faster, and spare ammo slowly refills.', art: ['............', '.c.c.c.c.c.c', '.c.c.c.c.c.c', 'wwwwwwwwwwww', 'gggggggggggg', 'wwwwwwwwwwww', '.d.d.d.d.d.d', '............']},
  {key: 'freeze', name: 'Frost bomb', from: 131, kind: 'tool', cd: 16, col: '#a8dcff', hot: '#ffffff', tip: 'PRESS C TO FREEZE ENEMIES', note: 'Freezes everything near you solid for three seconds.', art: ['.....ww.....', '..c..ww..c..', '...c.ww.c...', '....cwwc....', 'wwwwwwwwwwww', 'wwwwwwwwwwww', '....cwwc....', '...c.ww.c...', '..c..ww..c..', '.....ww.....']},
  {key: 'rescue', name: 'Rescue drone', from: 141, kind: 'auto', col: '#7fe4f5', hot: '#ffffff', tip: 'THE FIRST TWO FALLS ARE FREE', note: 'Catches you twice a level, so those falls cost no hearts.', art: ['wwww....wwww', '..d......d..', '..dddddddd..', '.wggggggggw.', '.wgccggccgw.', '.wggggggggw.', '..wwwwwwww..', '...d....d...', '..d......d..']},
  {key: 'kit', name: 'Repair kit', from: 151, kind: 'tool', cd: 1, once: true, col: '#ff6a6a', hot: '#ffffff', tip: 'PRESS C TO HEAL. ONCE PER LEVEL', note: 'Gives back four hearts, once a level.', art: ['....dddd....', '...d....d...', '.wwwwwwwwww.', 'wwwwwccwwwww', 'wwwwwccwwwww', 'wwwccccccwww', 'wwwccccccwww', 'wwwwwccwwwww', 'gggggggggggg']},
  {key: 'rush', name: 'Overcharge', from: 161, kind: 'tool', cd: 22, col: '#ff5c4a', hot: '#fff0dc', tip: 'PRESS C FOR DOUBLE DAMAGE', note: 'Every gun does double damage for six seconds.', art: ['.......ccc..', '.....ccc....', '....ccc.....', '...cccccccc.', '.....ccccc..', '.....ccc....', '....ccc.....', '...cc.......', '..c.........']},
  {key: 'siphon', name: 'Heart siphon', from: 171, kind: 'auto', col: '#ff5c7a', hot: '#ffffff', tip: 'EVERY 12 KILLS HEAL A HEART', note: 'Every twelve kills give back a heart.', art: ['..ccc..ccc..', '.cwwcccccccc', '.cwcccccccc.', '.cccccccccc.', '..cccccccc..', '...cccccc...', '....cccc....', '.....cc.....', 'd....dd....d']},
  {key: 'mirror', name: 'Mirror plating', from: 181, kind: 'auto', col: '#e8f7fa', hot: '#ffffff', tip: 'BLOCKS ONE HIT EVERY 9 SECONDS', note: 'Soaks up one hit every nine seconds, all by itself.', art: ['.wwwwwwwwww.', '.wccccccwcw.', '.wcccccwccw.', '.wccccwcccw.', '.wcccwccccw.', '..wcwccccw..', '..wwccccww..', '...wwccww...', '.....ww.....']},
  {key: 'star', name: 'Star core', from: 191, kind: 'tool', cd: 30, col: '#ffe27a', hot: '#ffffff', tip: 'PRESS C TO BLAST THE WHOLE SCREEN', note: 'Hits every enemy on the screen at once.', art: ['.....cc.....', '.....cc.....', '....cccc....', 'cccccwwccccc', '.cccwwwwccc.', '..ccwwwwcc..', '..cccwwccc..', '.cccc..cccc.', '.cc......cc.']},
  {key: 'infinity', name: 'Infinity core', from: 999, kind: 'auto', col: '#c6f06a', hot: '#ffffff', tip: 'HALF COOLDOWNS. ENDLESS HOOKS', note: 'The last prize. Tools recharge twice as fast and hooks never run out.', art: ['............', '.ccc....ccc.', 'cc.cc..cc.cc', 'c...cccc...c', 'c....ww....c', 'c...cccc...c', 'cc.cc..cc.cc', '.ccc....ccc.', '............']},
);
Object.assign(GEAR[0], {kind: 'move', keys: 'Space in the air', note: 'Fly fast and far until the fuel runs out.'}); Object.assign(GEAR[1], {kind: 'move', keys: 'G', note: 'Aim at any island or ring in reach and the rope pulls you onto it. Three a level, rings are free.'});
const GI = Object.fromEntries(GEAR.map((G, i) => [G.key, i]));
const has = (s, key) => key === 'infinity' ? !s.demo && save.seen.includes('end') : hasGear(s, GI[key]);
const fuelMax = s => FUEL * (has(s, 'cell') ? 1.5 : 1), usesMax = s => has(s, 'cell') ? 5 : USES;
const myTools = s => GEAR.filter(G => G.kind === 'tool' && has(s, G.key));
const freshTools = () => ({cds: {}, dash: 0, dashDir: 1, slam: false, bubble: 0, brake: 0, rush: 0, mirror: 0, saves: 2, kit: 1, kills12: 0, sentries: [], spare: 0, tool: null});
const wait = (s, G) => { s.cds[G.key] = G.cd * (has(s, 'infinity') ? .5 : 1); };

// ---------- moves ----------
function dash(s) {
  const G = GEAR[GI.dash]; if (!has(s, 'dash') || s.phase !== 'run' || s.cds.dash > 0 || s.hook || s.aiming) return; wait(s, G); s.dash = .17; s.dashDir = s.mv || s.face; s.slam = false; s.inv = Math.max(s.inv, .24); sfx(s, 'wing'); sfx(s, 'jump2'); spark(s, s.x, s.y - 14, 12, [G.col, G.hot], 80, .3);
}
function dashing(s, dt) { if (!(s.dash > 0)) return false; s.dash -= dt; s.vx = s.dashDir * 480; s.vy = 0; s.x += s.vx * dt; s.ghosts ||= []; if (!s.ghosts.length || Math.abs(s.ghosts.at(-1).x - s.x) > 12) s.ghosts.push({x: s.x, y: s.y, f: s.face, life: .22}); if (s.dash <= 0) s.vx = s.dashDir * RUN; return true; }
function slam(s) { if (!has(s, 'slam') || s.phase !== 'run' || s.ground || s.slam || s.hook || s.cds.slam > 0) return; wait(s, GEAR[GI.slam]); s.slam = true; s.soar = false; s.vy = 640; sfx(s, 'lob'); }
function slamHit(s) {
  s.slam = false; s.shake = 9; sfx(s, 'thud'); spark(s, s.x, s.y, 18, ['#ffd24a', '#fff6df'], 130, .4); for (const v of [130, 220]) s.rings.push({x: s.x, y: s.y - 2, r: 8, v, life: .3, c: '#ffd24a', flat: 1});
  for (const e of alive(s)) if (Math.abs(e.x - s.x) < 72 + size(e).w && Math.abs(e.y - s.y) < 46) { damage(s, e, foeHp(s.n) * (e.boss ? .6 : 1.1), GEARSHOT, e.x, e.y - 8); if (!e.boss && !e.dead) e.cold = .8; }
}
const GEARSHOT = {max: 9999, col: '#ffd24a', hot: '#ffffff'};

// ---------- tools on C ----------
function currentTool(s) { const list = myTools(s); if (!list.length) return null; return list.find(G => G.key === s.tool) || list.at(-1); }
function nextTool(s) { const list = myTools(s); if (list.length < 2) return; s.tool = list[(list.indexOf(currentTool(s)) + 1) % list.length].key; sfx(s, 'swap'); say(s, GEAR[GI[s.tool]].name, s.x, s.y - 50, '#fff6df'); }
function useTool(s) {
  const G = currentTool(s); if (!G || s.phase !== 'run' || s.aiming) return; if (s.cds[G.key] > 0 || (G.once && !s.kit)) { sfx(s, 'empty'); return; }
  if (G.key === 'kit' && s.hp >= HP(s.n, s)) { say(s, 'HEARTS FULL', s.x, s.y - 50, '#ff9d85'); return; }
  wait(s, G); say(s, G.name, s.x, s.y - 50, G.col); s.rings.push({x: s.x, y: s.y - 18, r: 6, v: 190, life: .3, c: G.col});
  if (G.key === 'shield') { s.bubble = 3; sfx(s, 'warp'); }
  if (G.key === 'brake') { s.brake = 4; sfx(s, 'gun6'); }
  if (G.key === 'sentry') { s.sentries.push({x: s.x + s.face * 16, y: s.y, life: 9, cd: .3, a: 0}); if (s.sentries.length > 2) s.sentries.shift(); sfx(s, 'ready'); }
  if (G.key === 'freeze') { sfx(s, 'crush'); spark(s, s.x, s.y - 18, 34, ['#a8dcff', '#ffffff'], 210, .6); for (const e of alive(s)) if (Math.hypot(e.x - s.x, e.y - s.y) < 190) e.ice = e.boss ? 1.6 : 3; }
  if (G.key === 'kit') { s.kit = 0; s.hp = Math.min(HP(s.n, s), s.hp + 4); sfx(s, 'heart'); spark(s, s.x, s.y - 18, 16, ['#ff6a6a', '#ffffff'], 70, .6); }
  if (G.key === 'rush') { s.rush = 6; sfx(s, 'gun'); }
  if (G.key === 'star') { s.shake = 14; sfx(s, 'boom'); s.flashAll = .3; for (const e of alive(s)) if (Math.abs(e.x - s.x) < 280 && Math.abs(e.y - s.y) < 200) damage(s, e, e.boss ? e.max * .09 : foeHp(s.n) * 4, GEARSHOT, e.x, e.y - 10); }
}
// true when something soaked up the hit
function soaked(s) {
  if (s.dash > 0 || s.bubble > 0) return true; if (!has(s, 'mirror') || s.mirror > 0) return false;
  s.mirror = 9 * (has(s, 'infinity') ? .5 : 1); s.inv = .7; sfx(s, 'ping'); spark(s, s.x, s.y - 18, 14, ['#e8f7fa', '#7fb6c4'], 110, .35); say(s, 'BLOCKED', s.x, s.y - 50, '#e8f7fa'); return true;
}
// how fast time runs for an enemy
const pace = (s, e) => (e.ice > 0 ? (e.boss ? .35 : .04) : e.cold > 0 ? (e.boss ? .7 : .35) : 1) * (s.brake > 0 ? (e.boss ? .5 : .3) : 1);
function toolsThink(s, dt) {
  for (const k in s.cds) s.cds[k] -= dt; for (const k of ['bubble', 'brake', 'rush', 'mirror', 'flashAll']) if (s[k] > 0) s[k] -= dt; if (s.ghosts) { for (const q of s.ghosts) q.life -= dt; s.ghosts = s.ghosts.filter(q => q.life > 0); }
  if (has(s, 'magnet')) { for (const c of s.L.coins) if (!c.got) { const dx = s.x - c.x, dy = s.y - 18 - c.y, d = Math.hypot(dx, dy); if (d < 100 && d > 2) { c.x += dx / d * 260 * dt; c.y += dy / d * 260 * dt; } } for (const c of s.L.crates) if (!c.fall && Math.hypot(c.x - s.x, c.y - s.y) < 100) c.home = true; }
  if (has(s, 'belt') && (s.spare += dt) > 5) { s.spare = 0; GUNS.forEach((G, i) => { if (G.mag && s.guns[i]) { const q = s.ammo[i]; q.r = Math.min(G.total - q.m, q.r + Math.ceil(G.mag / 8)); } }); }
  for (const q of s.sentries) {
    q.life -= dt; q.cd -= dt; if (q.cd > 0) continue; let t = null, m = 230; for (const e of alive(s)) { const d = Math.hypot(e.x - q.x, e.y - q.y); if (d < m) { m = d; t = e; } } if (!t) continue;
    const y = t.y - size(t).h / 2; q.cd = .28; q.a = Math.atan2(y - q.y + 15, t.x - q.x); s.arcs.push({pts: [[q.x + Math.cos(q.a) * 12, q.y - 15 + Math.sin(q.a) * 12], [t.x, y]], life: .06, c: '#8de08a', h: '#ffffff', straight: true}); damage(s, t, foeHp(s.n) * .3, {max: 9999, col: '#8de08a', hot: '#ffffff'}, t.x, y); sfx(s, 'gun2');
  } s.sentries = s.sentries.filter(q => q.life > 0);
}
// energy walls: solid unless you are dashing
function walls(s, oldX) { for (const w of s.L.walls || []) { if (s.dash > 0 || s.y < w.y - 188 || s.y > w.y + 6) continue; const side = oldX < w.x ? -1 : 1; if ((s.x - w.x) * side < 9) { s.x = w.x + side * 9; if (s.vx * side < 0) s.vx = 0; if (!(s.wallT > s.t)) { s.wallT = s.t + 1.2; sfx(s, 'ping'); say(s, has(s, 'dash') ? (v0.touch ? 'DASH' : 'SHIFT TO DASH') : 'BLOCKED', w.x, s.y - 50, '#ff9a3c'); } } } }

// ---------- drawing ----------
function drawTools(s, g, X, Y, W, H) {
  const f = (n, hz) => (s.t * hz | 0) % n;
  for (const w of s.L.walls || []) { const x = X(w.x), y = Y(w.y); if (x < -20 || x > W + 20) continue; for (let q = 0; q < 186; q += 3) { const j = hash(q, s.t * 14 | 0) % 3; g.fillStyle = (q / 3 + (s.t * 12 | 0)) % 6 ? '#c9541a' : '#ffd24a'; g.fillRect(x - 5 + j, y - q - 3, 10 - j, 2); g.fillStyle = '#fff3c4'; if (q % 9 === 0) g.fillRect(x - 1, y - q - 3, 2, 3); } for (const v of [0, 188]) { g.fillStyle = RIM; g.fillRect(x - 9, y - v - 7, 18, 9); g.fillStyle = '#66728a'; g.fillRect(x - 8, y - v - 6, 16, 7); g.fillStyle = '#ff9a3c'; g.fillRect(x - 6, y - v - 4, 12, 2); } }
  for (const q of s.sentries) { const x = X(q.x), y = Y(q.y); if (q.life < 1.5 && f(2, 10)) continue; g.fillStyle = RIM; g.fillRect(x - 6, y - 7, 12, 7); g.fillStyle = '#4c8a52'; g.fillRect(x - 5, y - 6, 10, 2); g.fillRect(x - 5, y - 4, 2, 4); g.fillRect(x + 3, y - 4, 2, 4); const c = Math.cos(q.a), i = Math.sin(q.a); for (let k = 0; k < 13; k++) { g.fillStyle = k > 10 ? '#8de08a' : '#262c3b'; g.fillRect(x + c * k - 1 | 0, y - 15 + i * k - 1 | 0, 3, 3); } g.fillStyle = RIM; g.fillRect(x - 6, y - 20, 12, 11); g.fillStyle = '#8de08a'; g.fillRect(x - 5, y - 19, 10, 9); g.fillStyle = '#ffffff'; g.fillRect(x - 3, y - 17, 3, 2); }
  for (const q of s.ghosts || []) { const b = body('jump'), im = q.f < 0 ? mirror(b) : b; g.globalAlpha = Math.max(0, q.life * 2.4); g.drawImage(im, X(q.x) - 20, Y(q.y) - 41); g.globalAlpha = 1; }
  if (s.brake > 0) { g.fillStyle = '#c49bff'; for (let q = 0; q < 34; q++) { const x = hash(q, 1) % W, y = (hash(q, 2) % H + s.t * 9) % H; g.fillRect(x, y | 0, 1, 4); } }
  if (s.flashAll > 0 && !calm) { g.globalAlpha = Math.min(.7, s.flashAll * 2); g.fillStyle = '#fff3c4'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
}
function drawAura(s, g, px, py) {
  const y = py - 18; if (s.bubble > 0 && !(s.bubble < .8 && (s.t * 12 | 0) % 2)) for (let q = 0; q < 56; q++) { const a = q * .1122 + s.t, r = 27 + Math.sin(s.t * 8 + q) * .8; g.fillStyle = q % 7 < 2 ? '#ffffff' : '#7fb6ff'; g.fillRect(px + Math.cos(a) * r | 0, y + Math.sin(a) * r | 0, 2, 2); }
  if (s.rush > 0) for (let q = 0; q < 12; q++) { const t = (q / 12 + s.t * 1.7) % 1; g.fillStyle = q % 2 ? '#ff5c4a' : '#ffd24a'; g.fillRect(px - 14 + hash(q, 5) % 28, py - t * 46 | 0, 2, 3); }
  if (has(s, 'mirror') && !(s.mirror > 0)) { g.fillStyle = '#e8f7fa'; const a = s.t * 2.2; for (const k of [0, 2.09, 4.19]) g.fillRect(px + Math.cos(a + k) * 22 | 0, y + Math.sin(a + k) * 9 | 0, 2, 3); }
  if (s.slam) for (let q = 0; q < 6; q++) { g.fillStyle = q % 2 ? '#ffd24a' : '#fff6df'; g.fillRect(px - 10 + q * 4, py - 46 - hash(q, s.t * 30 | 0) % 18, 1, 12); }
}
// the tool box in the corner: dash on the left, the tool on C beside it
function toolHud(s, g, W, H) {
  const T = currentTool(s), list = [...(has(s, 'dash') ? [GEAR[GI.dash]] : []), ...(T ? [T] : [])], y = v0.touch ? 66 : H - 24; let x = W - 6 - list.length * 27;
  for (const G of list) {
    const cd = G.once && !s.kit ? 1 : Math.max(0, (s.cds[G.key] || 0) / (G.cd * (has(s, 'infinity') ? .5 : 1))), a = gearArt(GI[G.key]); g.fillStyle = cd > 0 ? RIM : G.col; g.fillRect(x, y, 25, 18); g.fillStyle = '#3d4760'; g.fillRect(x + 1, y + 1, 23, 16); g.drawImage(a, x + (25 - a.width) / 2 | 0, y + (18 - a.height) / 2 | 0);
    if (cd > 0) { g.fillStyle = '#191722'; const h = Math.ceil(16 * Math.min(1, cd)); for (let q = 0; q < h; q++) for (let i = q % 2; i < 23; i += 2) g.fillRect(x + 1 + i, y + 1 + q, 1, 1); } if (!v0.touch) text(g, G.key === 'dash' ? 'SHIFT' : 'C', x + 13, y - 7, cd > 0 ? '#8b8799' : '#fff6df', 1, .5); x += 27;
  }
}
