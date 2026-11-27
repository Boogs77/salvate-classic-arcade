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
console.log('OK: ' + open + ' corridor tiles, ' + s.total + ' items, cleared in ' + s.t.toFixed(0) + ' s, random games lost ' + lost + '/40');
