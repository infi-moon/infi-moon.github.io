// The story: Moon travels from home to the alien headquarters. Edit the lines below to change what people say.
const TRIP = 400000;                                                 // kilometres from home to the alien HQ
const kmLeft = (n, part = 0) => Math.max(0, Math.round((LAST - n + 1 - part) / LAST * TRIP / 100) * 100);

const CAST = {
  moon: {name: 'Moon'}, control: {name: 'Mission Control'}, overlord: {name: 'Overlord Zyx'},
  comet: {name: 'Comet'}, nova: {name: 'Nova'}, atlas: {name: 'Atlas'},
};
// level: [who, line]. Each scene plays once, the first time you reach that level.
const STORY = {
  1: [['control', 'Moon, do you read me? The aliens hit every city at once. You are the only astronaut who got off the ground.'], ['moon', 'I read you. Where are they coming from?'], ['control', 'A headquarters, 400,000 kilometres out. Their supply road starts right here, in the sky isles.'], ['moon', 'Then I follow the road until it ends.']],
  10: [['control', 'Something large is guarding the road ahead. We got a new weapon into the shop for you.'], ['moon', 'Good. The pistol is starting to feel small.']],
  11: [['control', 'That boss was carrying something. It is a glider, and it still works!'], ['moon', 'So I can fly?'], ['control', 'For a second or two. Jump, press Space in the air, and do not look down. There are gaps ahead that nobody can jump.']],
  31: [['moon', 'There is a cave here. It glows.'], ['control', 'It runs under the mountains. Those boots you won can carry you through the energy walls inside.']],
  51: [['moon', 'The harbour is under water. I can still hear the bells.'], ['control', 'Keep to the rooftops. We are sorry, Moon.']],
  71: [['control', 'You have left the atmosphere, Moon. Nobody has been up there since the attack.'], ['moon', 'The stations are dark. I can see home from here. It looks so small.']],
  91: [['moon', 'I am standing on the mothership. It is bigger than my town.'], ['control', 'The bridge is at level 100. Finish this.']],
  111: [['moon', 'There are ships here. Ours. Dozens of them.'], ['control', 'Third fleet. We lost contact a year ago. Take whatever still works.']],
  151: [['moon', 'The trees have eyes. One of them just blinked.'], ['control', 'Please do not touch anything.']],
  21: [['control', 'You pulled a grappling hook out of that wreck. Press G, point anywhere, and it takes you there. It only has three charges a level.'], ['moon', 'And the yellow rings out there?'], ['control', 'Those are solid. Grab them as often as you like.'], ['moon', 'Control, the isles are behind me. I am in some kind of forest. The mushrooms are the size of houses.'], ['control', 'That was farmland last week. They are growing it over. Do not stop.']],
  41: [['moon', 'This is our old steel works. They are building robots in it.'], ['control', 'Built with our own metal. Shut it down on your way through.']],
  61: [['moon', 'The launch tower is up in that storm?'], ['control', 'At the very top. It is the only way off the planet.']],
  81: [['moon', 'I am inside one of their ships now. The walls are breathing.'], ['overlord', 'A single astronaut. How sweet. Who let you out?']],
  100: [['overlord', 'You walked all this way to stand under my mothership. Look up, little Moon.'], ['moon', 'You parked it over my planet. I am here to tow it.']],
  101: [['control', 'The mothership is down! People are out in the streets, Moon. They are cheering!'], ['overlord', 'That was one ship. I have an army.'], ['moon', 'Control, the signal keeps going. Their headquarters is still out there. So am I.']],
  131: [['moon', 'The sand is turning to fire. I think I am flying past the sun.'], ['control', 'Your suit says you are fine. Your suit is lying. Move quickly.']],
  171: [['overlord', 'You can see my city from where you stand. No one has ever come this close.'], ['moon', 'Then nobody told you what happens next.']],
  172: [['comet', 'Hey! You, in the scarf! They had me locked up in that thing. I am Comet. I fly, I shoot, I talk too much.'], ['moon', 'Can you keep up?'], ['comet', 'Can you?']],
  181: [['nova', 'Nova, third fleet. I lost my ship and my whole crew out here. I heard someone was walking to their front door.'], ['moon', 'We are nearly there. Come with us.']],
  191: [['overlord', 'The citadel. You will not leave it.'], ['atlas', 'I am Atlas. I was built in that forge, to fight you. I would rather not.'], ['comet', 'A robot on our side! I like this plan already.'], ['moon', 'Ten more levels. All four of us.']],
  200: [['overlord', 'Look at the sky, Moon. That is every soldier I have.'], ['moon', 'I used to be alone. Count again.'], ['nova', 'Third fleet, reporting.'], ['atlas', 'Ready.'], ['comet', 'Oh, this is going to be loud.']],
  end: [['overlord', 'One astronaut. It was only one astronaut...'], ['nova', 'Four, actually.'], ['control', 'Moon, every alien ship is turning around. The sky is clear. Come home.'], ['moon', 'On our way. Save us a seat. Save us four.']],
};

// ---------- helpers ----------
const PALS = [
  {who: 'comet', from: 172, dx: -34, dy: -30, rate: .5, col: '#8ff0ff', c: {o: '#3d93bd', O: '#28668a', r: '#f5c431', R: '#c08a1e', h: '#ffffff', H: '#bcd2de', v: '#1d2536', g: '#8ff0ff', b: '#3a3342', k: '#5d6880', K: '#414a60'}},
  {who: 'nova', from: 181, dx: -58, dy: -12, rate: .8, col: '#ff9df0', c: {o: '#a8327a', O: '#7a2358', r: '#f2efe6', R: '#b4b7c2', h: '#ffd0e0', H: '#c98aa8', v: '#2a1022', g: '#ffffff', b: '#3a3342', k: '#5d6880', K: '#414a60'}},
  {who: 'atlas', from: 191, dx: 38, dy: -44, rate: 1.1, col: '#8de08a', c: {o: '#7d6f66', O: '#4c434a', r: '#8de08a', R: '#4f9a5a', h: '#b9a58c', H: '#7d6f66', v: '#191722', g: '#8de08a', b: '#262029', k: '#4c434a', K: '#2d262c'}},
];
const pals = s => { const list = PALS.filter(p => s.n >= p.from); if (!s.pals || s.pals.length !== list.length) s.pals = list.map((P, i) => ({P, x: s.x + P.dx, y: s.y + P.dy, cd: .4 + i * .3, a: 0, f: 0})); return s.pals; };
function palsThink(s, dt) {
  for (const p of pals(s)) {
    const P = p.P, tx = s.x + P.dx * s.face, ty = s.y + P.dy + Math.sin(s.t * 2.2 + P.dx) * 5; if (Math.abs(p.x - s.x) > 400 || Math.abs(p.y - s.y) > 300) { p.x = tx; p.y = ty; }
    p.x += (tx - p.x) * Math.min(1, dt * 4.5); p.y += (ty - p.y) * Math.min(1, dt * 4.5); p.cd -= dt; p.f -= dt; if (p.cd > 0) continue;
    let t = null, m = 230; for (const e of alive(s)) { const d = Math.hypot(e.x - p.x, e.y - size(e).h / 2 - p.y + 18); if (d < m) { m = d; t = e; } } if (!t) continue;
    const T = size(t), x = t.x, y = t.y - T.h / 2; p.cd = P.rate; p.f = .08; p.a = Math.atan2(y - p.y + 18, x - p.x); s.arcs.push({pts: [[p.x + Math.cos(p.a) * 12, p.y - 18 + Math.sin(p.a) * 12], [x, y]], life: .07, c: P.col, h: '#ffffff', straight: true});
    damage(s, t, foeHp(s.n) * .3 * (P.rate / .5), {max: 9999, col: P.col, hot: '#ffffff'}, x, y);
  }
}
const palBody = memo((i, kind) => bodyArt(kind, 0, 100 + i));
function drawPals(s, g, X, Y) {
  for (const p of s.pals || []) {
    const i = PALS.indexOf(p.P), F = Math.cos(p.a) < 0 ? -1 : 1, pic = palBody(i, 'glide'), img = F < 0 ? mirror(pic) : pic, x = X(p.x), y = Y(p.y), sx = x + (F < 0 ? -pic.sx - 1 : pic.sx), sy = y + pic.sy, C = p.P.c;
    for (let q = 0; q < 5; q++) { g.fillStyle = q % 2 ? '#ffb732' : '#fff0dc'; g.fillRect(x - 10 * F + (hash(q, s.t * 30 | 0) % 5) - 2, y - 14 + q * 3 + hash(q, s.t * 25 | 0) % 3, 2, 3); }
    g.drawImage(img, x - 20, y - 41); const st = Math.round(p.a * 18 / Math.PI), a = st * Math.PI / 18; g.drawImage(held(1, st, 0), sx - 33, sy - 33); limb(g, sx - F, sy, sx + Math.cos(a) * 8, sy + Math.sin(a) * 8 + 2, 6, C.o, C.b);
  }
}

// ---------- faces ----------
const ZYX = memo(() => {
  const s = spr(40, 42); s.oval(20, 14, 13, 12, '#56803a').oval(20, 13, 12, 11, '#8fb85a').oval(15, 8, 5, 3, '#c6e08a').oval(14, 16, 4, 5, '#191722').oval(26, 16, 4, 5, '#191722').rect(13, 14, 2, 2, '#ff5c7a').rect(27, 14, 2, 2, '#ff5c7a').rect(17, 24, 7, 1, '#35502a');
  s.line(10, 4, 5, 0, 2, '#56803a').line(30, 4, 35, 0, 2, '#56803a').oval(5, 1, 1, 1, '#ff5c7a').oval(35, 1, 1, 1, '#ff5c7a').rect(8, 28, 25, 14, '#68417c').rect(8, 28, 25, 3, '#ffd24a').rect(4, 30, 5, 12, '#472a58').rect(32, 30, 5, 12, '#472a58').oval(20, 35, 3, 3, '#ff5c7a');
  return s.rim(RIM).bake();
});
function face(who) {
  const cv = $('face'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#3d4760'; g.fillRect(0, 0, 34, 34); for (let y = 0; y < 34; y += 3) { g.fillStyle = '#34405a'; g.fillRect(0, y, 34, 1); }
  if (who === 'overlord') return g.drawImage(ZYX(), -3, 0);
  if (who === 'control') { g.fillStyle = '#191722'; g.fillRect(5, 8, 24, 18); g.fillStyle = '#2d5f66'; g.fillRect(7, 10, 20, 14); g.fillStyle = '#8ff0ff'; [4, 9, 6, 12, 5, 10, 3, 8, 5].forEach((h, i) => g.fillRect(8 + i * 2, 17 - h / 2 | 0, 1, h)); g.fillStyle = '#d8402f'; g.fillRect(24, 4, 3, 4); g.fillStyle = '#191722'; g.fillRect(12, 26, 10, 4); return; }
  const i = PALS.findIndex(p => p.who === who); g.drawImage(i < 0 ? bodyArt('idle', 0, wear) : palBody(i, 'idle'), -4, 1);
}

// ---------- scenes ----------
const talk = {lines: [], i: 0, after: null, shown: 0, timer: 0};
function scene(key, after) {
  const lines = STORY[key]; if (!lines || save.seen.includes(String(key))) return after?.(); save.seen.push(String(key)); keep();
  Object.assign(talk, {lines, i: -1, after}); mode = 'talk'; S.fire = S.hold = false; steer.l = steer.r = false; S.mv = 0; $('panel').hidden = $('pause').hidden = $('touch').hidden = true; $('talk').hidden = false; nextLine();
}
function nextLine() {
  const full = talk.lines[talk.i]?.[1]; if (full && talk.shown < full.length) { talk.shown = full.length; $('say').textContent = full; return; }      // first press finishes the line
  if (++talk.i >= talk.lines.length) return endScene();
  const [who, line] = talk.lines[talk.i]; face(who); $('who').textContent = CAST[who].name; talk.shown = calm ? line.length : 0; $('say').textContent = calm ? line : ''; $('talknext').textContent = talk.i === talk.lines.length - 1 ? 'Go' : 'Next'; $('talknext').focus({preventScroll: true}); clearInterval(talk.timer);
  talk.timer = setInterval(() => { if (talk.shown >= line.length) return clearInterval(talk.timer); talk.shown = Math.min(line.length, talk.shown + 2); $('say').textContent = line.slice(0, talk.shown); if (talk.shown % 6 === 0) Sound.play('hit'); }, 34);
}
function endScene() { clearInterval(talk.timer); $('talk').hidden = true; talk.lines = []; const f = talk.after; talk.after = null; f?.(); }
// the road from home to the HQ on the start panel
function roadmap() { const n = Math.max(save.level, 1); $('here').style.left = (n - 1) / (LAST - 1) * 100 + '%'; $('km').textContent = kmLeft(n).toLocaleString('en-US') + ' km to the alien HQ'; }
