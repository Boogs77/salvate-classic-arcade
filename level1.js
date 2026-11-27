/* Level 1: the truck rescues the lost cabinets in a maze. Pure game logic plus drawing. */
(function (root) {
'use strict';
const A = root.Art, P = A.P;
const MAZE = [
  '###########',
  '#o.......o#',
  '#.##.#.##.#',
  '#....#....#',
  '##.#.#.#.##',
  '#..#...#..#',
  '#.##.#.##.#',
  '#....#....#',
  '#.##.#.##.#',
  '#..#...#..#',
  '##.#.#.#.##',
  '#....#....#',
  '#.##.#.##.#',
  '#o.......o#',
  '###########'];
const COLS = MAZE[0].length, ROWS = MAZE.length, T = 16, OX = (A.W - COLS * T) / 2, OY = 24;
const wall = (x, y) => !MAZE[y] || MAZE[y][x] !== '.' && MAZE[y][x] !== 'o';
const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const BACK = { left: 'right', right: 'left', up: 'down', down: 'up' };
const START = [5, 13], DEN = [5, 5];
const SPECIAL = [[1, 5], [9, 3], [1, 11], [9, 9]];   // lost icons, one per type
const ENEMIES = [
  { kind: 'scrapper', speed: 3.2, wait: 2, home: [4, 5] },
  { kind: 'eviction', speed: 3.0, wait: 6, home: [6, 5] },
  { kind: 'shortc', speed: 2.6, wait: 10, home: [5, 5] },
  { kind: 'mould', speed: 2.0, wait: 14, home: [5, 5] }
];
const key = (x, y) => x + ',' + y;

function create(hero) {
  const s = { hero, lives: 3, score: 0, lost: 0, dots: new Map(), over: false, won: false,
    speed: hero === 'kid' ? 4.9 : 4.3, coinTime: hero === 'gamer' ? 9 : 6, random: Math.random };
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
    if (!wall(x, y)) s.dots.set(key(x, y), MAZE[y][x] === 'o' ? 'coin' : 'dot');
  SPECIAL.forEach(([x, y], i) => s.dots.set(key(x, y), i));
  s.dots.delete(key(...START)); s.dots.delete(key(...DEN)); s.dots.delete(key(4, 5)); s.dots.delete(key(6, 5));
  s.total = s.dots.size;
  reset(s);
  return s;
}
/* positions back to the start, the collected items stay collected */
function reset(s) {
  s.truck = { x: START[0], y: START[1], dir: null, next: null, face: 'right' };
  s.enemies = ENEMIES.map(e => ({ ...e, x: e.home[0], y: e.home[1], dir: null, out: e.wait, scared: false }));
  s.scaredLeft = 0; s.trail = []; s.t = 0; s.ready = 1.5; s.fx = [];
}
function steer(s, dir) { if (DIRS[dir]) s.truck.next = dir; }

/* moves an actor by dist tiles along the corridors; choose() picks a direction at every tile centre */
function move(a, dist, choose) {
  let guard = 8;
  while (dist > 1e-6 && guard--) {
    const cx = Math.round(a.x), cy = Math.round(a.y);
    const atCentre = Math.abs(a.x - cx) < 1e-6 && Math.abs(a.y - cy) < 1e-6;
    if (atCentre) { a.x = cx; a.y = cy; choose(a, cx, cy); }
    if (!a.dir) return;
    const [dx, dy] = DIRS[a.dir];
    // distance to the next tile centre in the direction of travel
    const pos = dx ? a.x : a.y, sign = dx || dy;
    const target = sign > 0 ? Math.floor(pos + 1e-6) + 1 : Math.ceil(pos - 1e-6) - 1;
    const step = Math.min(dist, Math.abs(target - pos));
    a.x += dx * step; a.y += dy * step; dist -= step;
    if (a.onStep) a.onStep();
  }
}
const open = (x, y, d) => !wall(x + DIRS[d][0], y + DIRS[d][1]);

function chooseTruck(a, x, y) {
  if (a.next && open(x, y, a.next)) a.dir = a.next;
  if (a.dir && !open(x, y, a.dir)) a.dir = null;
}
function target(s, e) {
  const t = s.truck;
  if (e.kind === 'eviction' && t.dir) return [t.x + DIRS[t.dir][0] * 4, t.y + DIRS[t.dir][1] * 4];
  return [t.x, t.y];
}
function chooseEnemy(s, e, x, y) {
  let opts = Object.keys(DIRS).filter(d => open(x, y, d));
  if (opts.length > 1) opts = opts.filter(d => d !== BACK[e.dir]);
  const wander = { scrapper: .15, eviction: .25, shortc: .8, mould: .6 }[e.kind];
  if (s.random() < (e.scared ? .5 : wander)) { e.dir = opts[Math.floor(s.random() * opts.length)]; return; }
  const [tx, ty] = target(s, e), far = e.scared ? -1 : 1;
  const d2 = d => (x + DIRS[d][0] - tx) ** 2 + (y + DIRS[d][1] - ty) ** 2;
  e.dir = opts.sort((a, b) => far * (d2(a) - d2(b)))[0];
}

function eat(s, x, y) {
  const k = key(x, y), what = s.dots.get(k);
  if (what === undefined) return;
  s.dots.delete(k);
  if (what === 'dot') s.score += 10;
  else if (what === 'coin') {
    s.score += 50; s.scaredLeft = s.coinTime;
    s.enemies.forEach(e => { if (e.out <= 0) { e.scared = true; e.dir = BACK[e.dir] || e.dir; } });
  } else { s.score += 200; s.fx.push({ x, y, t: 0, s: '+200' }); }
  if (!s.dots.size) { s.won = true; s.over = true; s.score += s.lives * 300 + (s.lost ? 0 : 1000); }
}

function update(s, dt) {
  if (s.over) return;
  s.fx.forEach(f => f.t += dt); s.fx = s.fx.filter(f => f.t < 1);
  if (s.ready > 0) { s.ready -= dt; return; }
  s.t += dt;
  if (s.scaredLeft > 0 && (s.scaredLeft -= dt) <= 0) s.enemies.forEach(e => e.scared = false);
  s.trail.forEach(m => m.left -= dt); s.trail = s.trail.filter(m => m.left > 0);

  const t = s.truck;
  // reversing is immediate, also between two tiles
  if (t.next && t.dir && t.next === BACK[t.dir]) t.dir = t.next;
  const slowed = s.trail.some(m => Math.hypot(m.x - t.x, m.y - t.y) < .6);
  t.onStep = () => { const x = Math.round(t.x), y = Math.round(t.y); if (Math.hypot(t.x - x, t.y - y) < .35) eat(s, x, y); };
  move(t, s.speed * (slowed ? .55 : 1) * dt, chooseTruck);
  if (t.dir) t.face = t.dir;   // keeps the last heading when stopped
  if (s.over) return;

  for (const e of s.enemies) {
    if (e.out > 0) { e.out -= dt; continue; }
    let speed = e.scared ? 2 : e.speed;
    if (e.kind === 'shortc' && !e.scared && s.t % 3 > 2.2) speed = 5.5;   // sudden bursts
    move(e, speed * dt, (a, x, y) => {
      if (a.kind === 'mould' && !a.scared && !s.trail.some(m => m.x === x && m.y === y)) s.trail.push({ x, y, left: 5 });
      chooseEnemy(s, a, x, y);
    });
    if (Math.hypot(e.x - t.x, e.y - t.y) < .7) {
      if (e.scared) {
        s.score += 400; s.fx.push({ x: e.x, y: e.y, t: 0, s: '+400' });
        Object.assign(e, { x: e.home[0], y: e.home[1], dir: null, out: 4, scared: false });
      } else {
        s.lives--; s.lost++;
        if (s.lives <= 0) s.over = true; else reset(s);
        return;
      }
    }
  }
}

const px = x => OX + x * T + T / 2, py = y => OY + y * T + T / 2;
let walls = null;
function drawWalls() {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (MAZE[y][x] !== '#') continue;
    const X = OX + x * T, Y = OY + y * T;
    A.r(P.petrol, X, Y, T, T); A.r(P.teal, X + 2, Y + 2, T - 4, T - 4);
    if (MAZE[y][x + 1] === '#') A.r(P.teal, X + T - 2, Y + 2, 4, T - 4);
    if (MAZE[y + 1] && MAZE[y + 1][x] === '#') A.r(P.teal, X + 2, Y + T - 2, T - 4, 4);
  }
}
function draw(s, labels) {
  A.r(P.cream, 0, 0, A.W, A.H);
  drawWalls();
  s.trail.forEach(m => A.disc(P.moss2, px(m.x), py(m.y), 4));
  for (const [k, what] of s.dots) {
    const [x, y] = k.split(',').map(Number);
    if (what === 'dot') A.r(P.orange, px(x) - 1, py(y) - 1, 3, 3);
    else if (what === 'coin') { if ((s.t * 4 | 0) % 4 !== 3) A.coin(px(x), py(y)); }
    else A.at(px(x), py(y), 8, 8, 1.6, A.ITEMS[what]);
  }
  const t = s.truck;
  // the sprite faces right: mirrored to go left (wheels stay down), rotated to go up or down
  const angle = t.face === 'up' ? -Math.PI / 2 : t.face === 'down' ? Math.PI / 2 : 0;
  A.at(px(t.x), py(t.y), 13, 10, 1.25, A.truck, t.face === 'left', angle);
  for (const e of s.enemies) {
    const blink = e.scared && s.scaredLeft < 2 && (s.scaredLeft * 6 | 0) % 2;
    A.at(px(e.x), py(e.y), 11, 11, 1.35, e.scared && !blink ? A.scared : A.ENEMY[e.kind]);
  }
  s.fx.forEach(f => A.center(f.s, py(f.y) - 6 - f.t * 10, P.red, 1, px(f.x) - 20, 40));
  // top bar
  A.r(P.petrol, 0, 0, A.W, 18); A.stripes(18, 1);
  A.text(labels.level + ' 1', 5, 6, P.cream); A.center(String(s.score), 4, P.yellow, 2);
  for (let i = 0; i < 3; i++) A.heart(145 + i * 11, 5, i < s.lives ? P.red : P.petrol2);
  // bottom help
  const y = OY + ROWS * T + 4;
  A.center(labels.left + ': ' + s.dots.size, y + 3, P.petrol);
  A.center(s.scaredLeft > 0 ? labels.scared : labels.swipe, y + 13, s.scaredLeft > 0 ? P.red : P.teal2);
  if (s.ready > 0 && !s.over) { A.box(50, py(7) - 9, 80, 18, P.petrol); A.center(labels.ready, py(7) - 5, P.yellow, 2); }
}

const api = { MAZE, COLS, ROWS, T, wall, START, create, reset, steer, update, draw };
root.Level1 = api;
if (typeof module != 'undefined') module.exports = api;
})(typeof window != 'undefined' ? window : globalThis);
