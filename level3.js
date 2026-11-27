/* Level 3: rush job. Pick the right tool and fix every problem before the grand opening. */
(function (root) {
'use strict';
const A = root.Art, P = A.P;
const GOAL = 20, TIME = 60, MAX = 4, PATIENCE = 7;
const TYPES = ['stain', 'leak', 'spark'];            // fixed by the tool with the same index
const SPOTS = [];
for (const y of [82, 128, 174]) for (const x of [28, 69, 111, 152]) SPOTS.push([x, y]);
const TOOL = { y: 276, w: 48, h: 34, x: i => 8 + i * 58 };

function create(hero, lives = 3, score = 0, random = Math.random) {
  const s = { hero, lives, score, lost: 0, over: false, won: false, random, tool: 0, t: 0, ready: 1.5 };
  s.duration = hero === 'nerd' ? TIME + 5 : TIME;
  restart(s);
  return s;
}
function restart(s) { Object.assign(s, { left: s.duration, fixed: 0, problems: [], next: 0, dark: 0, fx: [], ready: 1.5 }); }
function add(s) {
  const free = SPOTS.map((_, i) => i).filter(i => !s.problems.some(p => p.spot === i));
  if (!free.length) return;
  s.problems.push({ spot: free[Math.floor(s.random() * free.length)], type: Math.floor(s.random() * 3), age: 0, late: false });
}
function select(s, i) { if (i >= 0 && i < 3) s.tool = i; }
/* use the current tool on a problem */
function fix(s, p) {
  const [x, y] = SPOTS[p.spot];
  if (p.type !== s.tool) { s.left -= 3; s.fx.push({ x, y, t: 0, s: '-3 SEC' }); return false; }
  s.problems.splice(s.problems.indexOf(p), 1);
  s.fixed++; s.score += 100; s.fx.push({ x, y, t: 0, s: '+100' });
  if (s.fixed >= GOAL) { s.won = s.over = true; s.score += Math.ceil(s.left) * 50 + s.lives * 200; }
  return true;
}
function press(s, x, y) {
  for (let i = 0; i < 3; i++) if (x >= TOOL.x(i) - 3 && x < TOOL.x(i) + TOOL.w + 3 && y >= TOOL.y - 6) return select(s, i);
  if (s.over || s.ready > 0) return;
  const hit = s.problems.find(p => Math.abs(SPOTS[p.spot][0] - x) < 20 && Math.abs(SPOTS[p.spot][1] - y) < 22);
  if (hit) fix(s, hit);
}
function update(s, dt) {
  if (s.over) return;
  s.t += dt;
  s.fx.forEach(f => f.t += dt); s.fx = s.fx.filter(f => f.t < .9);
  if (s.ready > 0) { s.ready -= dt; return; }
  s.left -= dt; s.dark = Math.max(0, s.dark - dt);
  s.next -= dt;
  if (s.problems.length < MAX && (s.next <= 0 || !s.problems.length)) { add(s); s.next = s.left > 20 ? 1.8 : 1.2; }
  // a neglected problem takes back some of the work done
  for (const p of s.problems) {
    p.age += dt;
    if (p.late || p.age < PATIENCE) continue;
    p.late = true; s.fixed = Math.max(0, s.fixed - 1);
    if (p.type === 2) s.dark = 2;
  }
  if (s.left <= 0) {
    s.left = 0; s.lives--; s.lost++;
    if (s.lives <= 0) s.over = true; else restart(s);
  }
}

function cabinet(x, y, body, on) {   // 14x24
  A.r(P.petrol, x, y, 14, 24); A.r(body, x + 1, y + 1, 12, 22); A.r(P.yellow, x + 2, y + 2, 10, 3); A.r(P.petrol, x + 2, y + 6, 10, 8);
  if (on) { A.r(P.teal, x + 3, y + 7, 8, 6); A.r(P.cream, x + 4, y + 9, 2, 2); A.r(P.orange, x + 8, y + 10, 2, 2); }
  A.r(P.petrol, x + 1, y + 15, 12, 3); A.r(P.red, x + 4, y + 15, 2, 1); A.r(P.cream, x + 8, y + 16, 2, 1); A.r(P.petrol, x + 5, y + 19, 4, 3);
}
function drawProblem(p, t) {
  const [x, y] = SPOTS[p.spot], big = p.late ? 4 : 0;
  if (p.type === 0) {
    A.disc(P.moss, x - 3, y, 9 + big); A.disc(P.moss, x + 6, y + 4, 7 + big); A.disc(P.moss2, x - 7, y - 4, 3); A.disc(P.moss2, x + 7, y, 2);
  } else if (p.type === 1) {
    A.r(P.petrol, x - 14, y - 13, 28, 8); A.r(P.grey, x - 14, y - 11, 28, 4); A.r(P.petrol, x - 3, y - 14, 6, 10);
    const d = (t * 24) % 14;
    for (const dy of [0, 7]) A.r(P.teal, x - 2, y - 3 + (d + dy) % 14, 4, 5);
    A.r(P.teal, x - 7 - big, y + 12, 14 + 2 * big, 3 + big / 2);
  } else {
    A.box(x - 8, y - 8, 16, 16, P.cream); A.r(P.petrol, x - 5, y - 4, 3, 7); A.r(P.petrol, x + 2, y - 4, 3, 7);
    const k = (t * 8 | 0) % 2 ? 3 : 0;
    for (const [dx, dy] of [[-13, -11], [12, -9], [11, 10], [-14, 9]]) { A.r(P.red, x + dx - 3 + k, y + dy, 7, 2); A.r(P.orange, x + dx + k, y + dy - 3, 2, 7); }
  }
}
function drawTool(i, x, y, back) {
  if (i === 0) { A.r(P.petrol, x + 12, y + 4, 24, 10); A.r(P.teal, x + 13, y + 5, 22, 8); A.r(P.petrol, x + 36, y + 8, 3, 8); A.r(P.petrol, x + 23, y + 15, 16, 2); A.r(P.petrol, x + 23, y + 15, 3, 9); }
  if (i === 1) { A.disc(P.petrol, x + 14, y + 11, 8); A.disc(P.orange, x + 14, y + 11, 6); A.r(back, x + 5, y + 9, 9, 5); A.r(P.petrol, x + 19, y + 9, 20, 6); A.r(P.orange, x + 20, y + 10, 18, 4); }
  if (i === 2) { A.disc(P.petrol, x + 23, y + 13, 10); A.disc(P.red, x + 23, y + 13, 8); A.disc(back, x + 23, y + 13, 3); A.r(P.red, x + 30, y + 17, 11, 5); }
}
function draw(s, labels) {
  A.r(P.cream, 0, 0, A.W, A.H);
  // the room
  A.r(P.sand, 0, 52, A.W, 188); A.r(P.red, 0, 56, A.W, 3); A.r(P.orange, 0, 59, A.W, 3); A.r(P.teal, 0, 62, A.W, 3);
  A.r(P.petrol, 0, 240, A.W, 2);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 12; i++) A.r((i + j) % 2 ? P.petrol : P.teal2, i * 15, 242 + j * 9, 15, 9);
  [P.red, P.teal, P.orange, P.petrol2, P.red].forEach((c, i) => A.at(24 + i * 33, 216, 14, 24, 1.9, (x, y) => cabinet(x, y, c, s.fixed > i * 4 + 3)));
  s.problems.forEach(p => drawProblem(p, s.t));
  if (s.dark > 0) { A.ctx.globalAlpha = .75; A.r(P.petrol, 0, 52, A.W, 206); A.ctx.globalAlpha = 1; }
  s.fx.forEach(f => A.center(f.s, f.y - 8 - f.t * 12, f.s[0] === '-' ? P.red : P.petrol, 1, f.x - 20, 40));

  A.center(labels.opening + ' ' + Math.floor(Math.ceil(s.left) / 60) + ':' + String(Math.ceil(s.left) % 60).padStart(2, '0'), 25, s.left < 15 ? P.red : P.petrol);
  A.text(labels.progress, 8, 39); A.box(60, 38, 110, 7, P.sand); A.r(P.teal, 60, 38, 110 * s.fixed / GOAL, 7);
  A.center(labels.pick, 265, P.petrol);
  labels.tools.forEach((name, i) => {
    const x = TOOL.x(i), y = TOOL.y, sel = s.tool === i, back = sel ? P.yellow : P.sand;
    A.box(x, y, TOOL.w, TOOL.h, back, sel ? P.red : P.petrol);
    drawTool(i, x, y, back);
    A.center(name, y + 26, P.petrol, 1, x, TOOL.w);
  });
  A.hud(labels.level + ' 3', s.score, s.lives);
  if (s.ready > 0 && !s.over) { A.box(50, 130, 80, 18, P.petrol); A.center(labels.ready, 134, P.yellow, 2); }
}

const api = { GOAL, SPOTS, TYPES, create, update, draw, press, select, fix, drawTool, cabinet };
root.Level3 = api;
if (typeof module != 'undefined') module.exports = api;
})(typeof window != 'undefined' ? window : globalThis);
