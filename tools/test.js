/* Headless checks of level 1: node tools/test.js */
'use strict';
const assert = require('assert');
globalThis.PixelFont = require('../pixel-font.js');
const Art = require('../art.js');
const L = require('../level1.js');
Art.ctx = new Proxy({}, { get: () => () => {}, set: () => true });

// the maze is rectangular and every corridor can be reached from the start
assert(L.MAZE.every(r => r.length === L.COLS), 'maze rows differ in length');
const seen = new Set([L.START.join()]), todo = [L.START];
while (todo.length) {
  const [x, y] = todo.pop();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const n = [x + dx, y + dy];
    if (!L.wall(...n) && !seen.has(n.join())) { seen.add(n.join()); todo.push(n); }
  }
}
const open = L.MAZE.join('').replace(/#/g, '').length;
assert.strictEqual(seen.size, open, 'unreachable corridors');

let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const onTrack = a => !L.wall(Math.round(a.x), Math.round(a.y)) &&
  (Math.abs(a.x - Math.round(a.x)) < 1e-4 || Math.abs(a.y - Math.round(a.y)) < 1e-4);

// random play: nobody leaves the corridors and every game ends
let lost = 0;
for (let n = 0; n < 40; n++) {
  const s = L.create('nerd'); s.random = random;
  for (let f = 0; f < 60 * 400 && !s.over; f++) {
    if (f % 20 === 0) L.steer(s, ['left', 'right', 'up', 'down'][Math.floor(random() * 4)]);
    L.update(s, 1 / 60);
    assert(onTrack(s.truck), 'truck left the corridor');
    s.enemies.forEach(e => assert(onTrack(e), e.kind + ' left the corridor'));
  }
  assert(s.over, 'game never ends');
  if (!s.won) { assert.strictEqual(s.lives, 0); lost++; }
  L.draw(s, { level: 'L', left: 'x', swipe: 'x', scared: 'x', ready: 'x' });
}

// without enemies a driver heading to the nearest item clears the level (3 lives bonus + no death bonus)
const s = L.create('kid');
s.enemies = [];
const name = { '1,0': 'right', '-1,0': 'left', '0,1': 'down', '0,-1': 'up' };
for (let f = 0; f < 60 * 300 && !s.over; f++) {
  const x = Math.round(s.truck.x), y = Math.round(s.truck.y);
  if (Math.abs(s.truck.x - x) + Math.abs(s.truck.y - y) < .1) {
    const queue = [[x, y, null]], vis = new Set([x + ',' + y]);
    while (queue.length) {
      const [cx, cy, first] = queue.shift();
      if (first && s.dots.has(cx + ',' + cy)) { L.steer(s, first); break; }
      for (const d in name) {
        const [dx, dy] = d.split(',').map(Number), k = (cx + dx) + ',' + (cy + dy);
        if (!L.wall(cx + dx, cy + dy) && !vis.has(k)) { vis.add(k); queue.push([cx + dx, cy + dy, first || name[d]]); }
      }
    }
  }
  L.update(s, 1 / 60);
}
assert(s.won, 'level cannot be cleared, left: ' + s.dots.size);
assert(s.score > 1900, 'score too low');
// level 2: random play never overlaps or leaves the bed, and every game ends
const L2 = require('../level2.js');
for (let n = 0; n < 60; n++) {
  const g = L2.create('nerd', 3, 0, random);
  for (let f = 0; f < 60 * 600 && !g.over; f++) {
    if (f % 8 === 0) L2.act(g, ['left', 'right', 'rotate', 'down', 'drop', 'left', 'right'][Math.floor(random() * 7)]);
    L2.update(g, 1 / 60);
    if (!g.over && g.ready <= 0) assert(L2.fits(g, g.piece), 'piece overlaps the load');
  }
  assert(g.over, 'level 2 never ends');
}
// a driver that picks the best column and turn for each piece must be able to load the truck
let loaded = 0;
for (let n = 0; n < 20; n++) {
  const g = L2.create('boss', 3, 0, random);
  while (!g.over) {
    g.ready = 0;
    let best = null, m = g.piece.m;
    for (let turn = 0; turn < 4; turn++, m = L2.rotated(m)) for (let x = 0; x <= L2.COLS - m[0].length; x++) {
      const p = { ...g.piece, m, x, y: 0 };
      if (!L2.fits(g, p)) continue;
      while (L2.fits(g, { ...p, y: p.y + 1 })) p.y++;
      const grid = g.grid.map(r => r.slice());
      L2.cells(p).forEach(([cx, cy]) => grid[cy][cx] = 1);
      const full = grid.filter(r => r.every(Boolean)).length;
      let holes = 0, height = 0;
      for (let cx = 0; cx < L2.COLS; cx++) {
        let top = false;
        for (let cy = 0; cy < L2.ROWS; cy++) if (grid[cy][cx]) { if (!top) height += L2.ROWS - cy; top = true; } else if (top) holes++;
      }
      const value = full * 8 - holes * 7 - height;
      if (!best || value > best.value) best = { value, p };
    }
    g.piece = { ...best.p, y: g.piece.y };
    L2.act(g, 'drop');
  }
  if (g.won) loaded++;
  L2.draw(g, { level: 'L', rows: 'x', next: 'x', move: 'x', dropHelp: 'x', ready: 'x' });
}
assert(loaded >= 19, 'level 2 cannot be completed: ' + loaded + '/20');
console.log('OK: level 2 loaded ' + loaded + '/20 times');
// level 3: a quick and accurate player wins, an idle one loses all the lives
const L3 = require('../level3.js');
let opened = 0;
for (let n = 0; n < 40; n++) {
  const g = L3.create('kid', 3, 0, random);
  for (let f = 0; f < 60 * 300 && !g.over; f++) {
    if (f % 66 === 0 && g.problems.length) { L3.select(g, g.problems[0].type); L3.fix(g, g.problems[0]); }   // about one fix a second
    L3.update(g, 1 / 60);
  }
  if (g.won) opened++;
  L3.draw(g, { level: 'L', opening: 'x', progress: 'x', pick: 'x', ready: 'x', tools: ['a', 'b', 'c'] });
}
assert(opened === 40, 'level 3 too hard: ' + opened + '/40');
const idle = L3.create('kid', 3, 0, random);
for (let f = 0; f < 60 * 300 && !idle.over; f++) L3.update(idle, 1 / 60);
assert(idle.over && !idle.won && idle.lives === 0, 'level 3 cannot be lost');
console.log('OK: level 3 opened ' + opened + '/40 times');
console.log('OK: ' + open + ' corridor tiles, ' + s.total + ' items, cleared in ' + s.t.toFixed(0) + ' s, random games lost ' + lost + '/40');
