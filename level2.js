/* Level 2: fit the cabinets into the cargo bed of the truck. Pure game logic plus drawing. */
(function (root) {
'use strict';
const A = root.Art, P = A.P;
const COLS = 8, ROWS = 14, T = 15, OX = 14, OY = 32, GOAL = 8;
const SHAPES = [
  { c: P.red, m: ['XXXX'] },
  { c: P.yellow, m: ['XX', 'XX'] },
  { c: P.teal, m: ['XXX', '.X.'] },
  { c: P.orange, m: ['XXX', 'X..'] },
  { c: P.petrol2, m: ['XXX', '..X'] },
  { c: P.red2, m: ['.XX', 'XX.'] },
  { c: P.teal2, m: ['XX.', '.XX'] }
];
const POINTS = [0, 100, 300, 500, 800];
const rotated = m => [...m[0]].map((_, i) => m.map(row => row[i]).reverse().join(''));
const cells = p => p.m.flatMap((row, y) => [...row].map((c, x) => c === 'X' ? [p.x + x, p.y + y] : null).filter(Boolean));

function create(hero, lives = 3, score = 0, random = Math.random) {
  const s = { hero, lives, score, lost: 0, rows: 0, over: false, won: false, random, bag: [], t: 0, fall: 0, ready: 1.2, flash: 0,
    base: hero === 'boss' ? 1.05 : .8, grid: empty() };
  s.next = draw_(s);
  spawn(s);
  return s;
}
const empty = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null));
/* all seven shapes come out once before any of them repeats */
function draw_(s) {
  if (!s.bag.length) s.bag = SHAPES.map((_, i) => i);
  const i = s.bag.splice(Math.floor(s.random() * s.bag.length), 1)[0];
  return { m: SHAPES[i].m, c: SHAPES[i].c };
}
function fits(s, p) { return cells(p).every(([x, y]) => x >= 0 && x < COLS && y < ROWS && (y < 0 || !s.grid[y][x])); }
function spawn(s) {
  const n = s.next;
  s.piece = { m: n.m, c: n.c, x: Math.floor((COLS - n.m[0].length) / 2), y: 0 };
  s.next = draw_(s);
  s.fall = 0;
  if (fits(s, s.piece)) return;
  // the load reached the top: one life lost, the bed is emptied
  s.lives--; s.lost++;
  if (s.lives <= 0) { s.over = true; return; }
  s.grid = empty(); s.ready = 1.2;
}
function shift(s, dx, dy) {
  const p = { ...s.piece, x: s.piece.x + dx, y: s.piece.y + dy };
  if (!fits(s, p)) return false;
  s.piece = p;
  return true;
}
function rotate(s) {
  const m = rotated(s.piece.m);
  for (const dx of [0, -1, 1, -2, 2]) {   // near a wall the piece is pushed away from it
    const p = { ...s.piece, m, x: s.piece.x + dx };
    if (fits(s, p)) { s.piece = p; return true; }
  }
  return false;
}
function land(s) {
  for (const [x, y] of cells(s.piece)) if (y >= 0) s.grid[y][x] = s.piece.c;
  const kept = s.grid.filter(row => row.some(c => !c)), done = ROWS - kept.length;
  if (done) {
    s.grid = empty().slice(0, done).concat(kept);
    s.rows += done; s.score += POINTS[done]; s.flash = .35;
    if (s.rows >= GOAL) { s.won = s.over = true; s.score += 500 + (s.lost ? 0 : 500); return; }
  }
  s.score += 10;
  spawn(s);
}
/* commands: left, right, rotate, down (one step), drop (all the way) */
function act(s, what) {
  if (s.over || s.ready > 0) return;
  if (what === 'left') shift(s, -1, 0);
  else if (what === 'right') shift(s, 1, 0);
  else if (what === 'rotate') rotate(s);
  else if (what === 'down') { if (shift(s, 0, 1)) s.fall = 0; }
  else if (what === 'drop') { while (shift(s, 0, 1)) s.score += 1; land(s); }
}
const interval = s => Math.max(.3, s.base - Math.floor(s.rows / 2) * .08);
function update(s, dt) {
  if (s.over) return;
  s.t += dt; s.flash = Math.max(0, s.flash - dt);
  if (s.ready > 0) { s.ready -= dt; return; }
  if ((s.fall += dt) < interval(s)) return;
  s.fall = 0;
  if (!shift(s, 0, 1)) land(s);
}

function cell(x, y, c) { A.r(P.petrol, x, y, T, T); A.r(c, x + 1, y + 1, T - 2, T - 2); A.r(P.cream, x + 3, y + 3, 3, 3); }
function draw(s, labels) {
  A.r(P.cream, 0, 0, A.W, A.H);
  const B = OY + ROWS * T;
  // the truck
  A.r(P.petrol, OX - 6, OY, 6, ROWS * T + 6); A.r(P.petrol, OX + COLS * T, OY, 6, ROWS * T + 6); A.r(P.petrol, OX - 6, B, COLS * T + 12, 8);
  A.r(s.flash > 0 ? P.yellow : P.sand, OX, OY, COLS * T, ROWS * T);
  A.r(P.red, OX + COLS * T + 6, B - 40, 22, 48); A.r(P.cream, OX + COLS * T + 9, B - 35, 14, 13);
  for (const x of [OX + 20, OX + 100, OX + COLS * T + 17]) { A.disc(P.petrol, x, B + 15, 9); A.disc(P.sand, x, B + 15, 3); }

  s.grid.forEach((row, y) => row.forEach((c, x) => { if (c) cell(OX + x * T, OY + y * T, c); }));
  if (!s.over) {
    // shadow where the piece would land
    const ghost = { ...s.piece };
    while (fits(s, { ...ghost, y: ghost.y + 1 })) ghost.y++;
    for (const [x, y] of cells(ghost)) { A.r(P.teal, OX + x * T + 1, OY + y * T + 1, T - 2, T - 2); A.r(P.sand, OX + x * T + 3, OY + y * T + 3, T - 6, T - 6); }
    for (const [x, y] of cells(s.piece)) cell(OX + x * T, OY + y * T, s.piece.c);
  }
  // side panel
  A.text(labels.next, 143, 34); A.box(145, 46, 28, 28, P.sand);
  const n = s.next, k = 6;
  n.m.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== 'X') return;
    const X = 159 - n.m[0].length * k / 2 + x * k, Y = 60 - n.m.length * k / 2 + y * k;
    A.r(P.petrol, X, Y, k, k); A.r(n.c, X + 1, Y + 1, k - 2, k - 2);
  }));
  A.center(labels.rows, 90, P.petrol, 1, 140, 40); A.center(s.rows + '/' + GOAL, 100, P.red, 2, 140, 40);
  A.hud(labels.level + ' 2', s.score, s.lives);
  A.center(labels.move, 286, P.petrol); A.center(labels.dropHelp, 297, P.teal2);
  if (s.ready > 0 && !s.over) { A.box(34, 130, 80, 18, P.petrol); A.center(labels.ready, 134, P.yellow, 2, 34, 80); }
}

const api = { COLS, ROWS, GOAL, create, act, update, draw, fits, cells, rotated, interval };
root.Level2 = api;
if (typeof module != 'undefined') module.exports = api;
})(typeof window != 'undefined' ? window : globalThis);
