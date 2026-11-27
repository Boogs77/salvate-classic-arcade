/* Runs the whole game with a fake page: touch gestures and the move from level 1 to level 2. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const handlers = {}, saved = {};
let next = null, now = 0;
const nameInput = { style: {}, value: '', focus() {}, blur() {} };
const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
const sandbox = {
  console, Math, URLSearchParams,
  location: { search: '' },
  document: {
    documentElement: {},
    getElementById: id => id === 'name' ? nameInput : { width: 720, height: 1280, getContext: () => ctx, getBoundingClientRect: () => ({ left: 0, top: 0, width: 180, height: 320 }) }
  },
  localStorage: { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } },
  Image: function () { return {}; },
  addEventListener: (type, fn) => { handlers[type] = fn; },
  requestAnimationFrame: fn => { next = fn; }
};
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ['pixel-font.js', 'art.js', 'level1.js', 'level2.js', 'level3.js', 'leaderboard.js', 'sound.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sandbox);

const played = new Set();
sandbox.Sound.play = name => { assert(sandbox.Sound.SOUNDS[name], 'unknown sound ' + name); played.add(name); };
let run = null;
for (const name of ['Level1', 'Level2', 'Level3']) {
  const create = sandbox[name].create;
  sandbox[name].create = (...args) => (run = create(...args));
}
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8'), sandbox);

const wait = seconds => { for (let i = 0; i < seconds * 60; i++) next(now += 1000 / 60); };
const ev = (type, x, y) => handlers[type]({ clientX: x, clientY: y, preventDefault() {} });
const tap = (x, y) => { ev('pointerdown', x, y); ev('pointerup', x, y); wait(.1); };
const swipe = (x0, y0, x1, y1) => { ev('pointerdown', x0, y0); ev('pointermove', x1, y1); ev('pointerup', x1, y1); };

wait(.1);
tap(90, 239);                 // play
tap(48, 217);                 // third character
tap(90, 301);                 // next
tap(90, 298);                 // go
assert.strictEqual(run.hero, 'gamer');
wait(2);
swipe(100, 290, 60, 290);
assert.strictEqual(run.truck.next, 'left', 'swipe does not steer the truck');

// finish level 1 with one life gone
run.lives = 2; run.won = run.over = true; run.score = 1234;
wait(1.5);
tap(90, 255);                 // next level
tap(90, 298);                 // go
assert(run.grid, 'level 2 did not start');
assert.strictEqual(run.lives, 2, 'lives are not carried over');
assert.strictEqual(run.score, 1234, 'score is not carried over');
wait(1.5);
const x = run.piece.x, shape = run.piece.m.join();
swipe(90, 250, 120, 250);
assert.strictEqual(run.piece.x, x + 1, 'swipe does not move the piece');
run.piece = { ...run.piece, m: ['XXX', '.X.'], x: 3, y: 2 };
tap(90, 150);
assert.strictEqual(run.piece.m.join(), '.X,XX,.X', 'tap does not rotate the piece');
const before = run.grid.flat().filter(Boolean).length;
ev('pointerdown', 90, 150); ev('pointermove', 90, 200); ev('pointermove', 90, 260); ev('pointerup', 90, 260);
assert.strictEqual(run.grid.flat().filter(Boolean).length, before + 4, 'one downward swipe must drop exactly one piece');
wait(.1);

run.won = run.over = true;
wait(1.5);
tap(90, 255);                 // next level
tap(90, 298);                 // go
assert(run.problems, 'level 3 did not start');
wait(2);
const problem = run.problems[0], [px, py] = sandbox.Level3.SPOTS[problem.spot];
tap(32 + problem.type * 58, 295);   // pick the matching tool
assert.strictEqual(run.tool, problem.type, 'tool not selected');
tap(px, py);
assert.strictEqual(run.fixed, 1, 'tap does not fix the problem');
run.won = run.over = true;
wait(1.5);
assert.strictEqual(nameInput.style.display, 'block', 'no signature field');
nameInput.value = 'test';
tap(90, 242);                 // save
const board = JSON.parse(saved['salvate.scores']);
assert.deepStrictEqual([board.length, board[0].name], [1, 'TEST'], 'signature not saved');
for (const name of ['click', 'land', 'fix', 'win']) assert(played.has(name), 'sound never played: ' + name);
console.log('OK: touch controls, three levels, signature and sounds');

// online leaderboard against a fake server
const sent = [];
sandbox.LEADERBOARD_CONFIG = { projectId: 'demo', apiKey: 'test' };
sandbox.fetch = async (url, o) => {
  sent.push({ url, body: JSON.parse(o.body) });
  const rows = [{ document: { fields: { name: { stringValue: 'ANNA' }, score: { integerValue: '99' } } } }, {}];
  return { ok: true, json: async () => (url.includes(':runQuery') ? rows : {}) };
};
(async () => {
  await sandbox.Leaderboard.add('TEST', 5);
  assert.deepStrictEqual(Object.keys(sent[0].body.fields), ['name', 'score'], 'more than name and score sent');
  const list = await sandbox.Leaderboard.top();
  assert.strictEqual(JSON.stringify(list), '[{"name":"ANNA","score":99}]');
  tap(90, 283);   // back to the title
  tap(90, 267);   // leaderboard
  await new Promise(done => setTimeout(done, 10));
  wait(.1);
  assert(sent.length === 3 && sent[2].url.includes(':runQuery'), 'the leaderboard screen does not ask the server');
  console.log('OK: online leaderboard calls');
})();
