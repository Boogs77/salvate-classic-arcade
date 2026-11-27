/* Save Classic Arcade: scenes, buttons, touch and keyboard input, main loop. */
(() => {
'use strict';
const A = window.Art, P = A.P, W = A.W, H = A.H;
const LEVELS = { 1: window.Level1, 2: window.Level2, 3: window.Level3 }, LAST = 3;
const L1 = window.Level1, L2 = window.Level2, L3 = window.Level3, Board = window.Leaderboard, Sound = window.Sound;
const cv = document.getElementById('c'), nameInput = document.getElementById('name');
const ctx = cv.getContext('2d');
const S = cv.width / W;
A.ctx = ctx;

const store = {
  get(k, d) { try { const v = localStorage.getItem('salvate.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('salvate.' + k, JSON.stringify(v)); } catch (e) { /* the game works without storage */ } }
};
let lang = store.get('lang', 'it') === 'en' ? 'en' : 'it';
const TEXT = {
  it: { sub: 'Salviamo la sala giochi', play: 'Gioca', scores: 'Classifica', who: 'Chi sei?', next: 'Avanti', start: 'Via!', back: 'Menu',
    level: 'Liv', left: 'Da recuperare', swipe: 'Scorri il dito per guidare', scared: 'Ora scappano loro!', ready: 'Pronti',
    title1: 'Recupero cabinati',
    story1: 'La sala giochi deve cambiare sede e i pezzi sono sparsi ovunque. Guida il camion e recupera tutto: gettoni e icone perdute.',
    how1: 'Scorri il dito nella direzione in cui vuoi andare.', coin: "Il gettone d'oro fa scappare i nemici.",
    title2: 'Carica il camion', rows: 'Righe', nextPiece: 'Dopo', move: 'Scorri: sposta   Tocca: ruota', dropHelp: 'Scorri giu: lascia',
    story2: 'Tutto recuperato: ora va caricato. Incastra i cabinati nel cassone e completa 8 righe prima che il carico arrivi in cima.',
    how2: 'Scorri a destra o sinistra per spostare, tocca per ruotare, scorri in basso per lasciar cadere.',
    title3: 'Cantiere lampo',
    story3: "L'inaugurazione sta per iniziare e la nuova sala e un disastro. Sistema i guai prima che scada il tempo.",
    how3: "Scegli l'attrezzo giusto e tocca il guaio. Attrezzo sbagliato: meno 3 secondi.",
    opening: 'Inaugurazione tra', progress: 'Sala pronta', pick: "Scegli l'attrezzo e tocca il guaio",
    tools: ['Rullo', 'Chiave', 'Nastro'], problems: ['Muffa: rullo', 'Perdita: chiave', 'Scintille: nastro'],
    won1: 'Tutto recuperato!', won2: 'Camion carico!', open1: 'Sala', open2: 'aperta!', over: 'Continue?', again: 'Gioca ancora', score: 'Punteggio',
    nodeath: 'Nessuna vita persa', best: 'I migliori', board: 'Classifica di questo telefono', boardOnline: 'Classifica online', loading: 'Carico...', offline: 'Senza rete: punteggi del telefono', none: 'Ancora nessun punteggio',
    sign: 'Firma il tuo punteggio', save: 'Salva', soundOn: 'Suono si', soundOff: 'Suono no' },
  en: { sub: 'Save the arcade room', play: 'Play', scores: 'Scores', who: 'Who are you?', next: 'Next', start: 'Go!', back: 'Menu',
    level: 'Lvl', left: 'Still to rescue', swipe: 'Swipe to drive', scared: 'Now they run away!', ready: 'Ready',
    title1: 'Rescue the cabinets',
    story1: 'The arcade has to move and its pieces are scattered everywhere. Drive the truck and rescue everything: tokens and lost icons.',
    how1: 'Swipe in the direction you want to go.', coin: 'The golden token makes the enemies flee.',
    title2: 'Load the truck', rows: 'Rows', nextPiece: 'Next', move: 'Swipe: move   Tap: rotate', dropHelp: 'Swipe down: drop',
    story2: 'Everything is rescued: now load it. Fit the cabinets into the cargo bed and complete 8 rows before the load reaches the top.',
    how2: 'Swipe left or right to move, tap to rotate, swipe down to drop.',
    title3: 'Rush job',
    story3: 'The grand opening is about to start and the new room is a mess. Fix everything before time runs out.',
    how3: 'Pick the right tool and tap the problem. Wrong tool: minus 3 seconds.',
    opening: 'Opening in', progress: 'Room ready', pick: 'Pick a tool and tap the problem',
    tools: ['Roller', 'Wrench', 'Tape'], problems: ['Mould: roller', 'Leak: wrench', 'Sparks: tape'],
    won1: 'All rescued!', won2: 'Truck loaded!', open1: 'We are', open2: 'open!', over: 'Continue?', again: 'Play again', score: 'Score',
    nodeath: 'No life lost', best: 'Best players', board: 'Scores on this phone', boardOnline: 'Online leaderboard', loading: 'Loading...', offline: 'No network: scores on this phone', none: 'No score yet',
    sign: 'Sign your score', save: 'Save', soundOn: 'Sound on', soundOff: 'Sound off' }
};
const HERO_TEXT = {
  it: { nerd: ['Il Nerd', '+5 secondi', 'in cantiere'], kid: ['Il Ragazzo', 'Camion piu', 'veloce'],
    gamer: ["L'Appassionata", "Gettone d'oro", 'piu lungo'], boss: ["L'Imprenditrice", 'Pezzi piu', 'lenti'] },
  en: { nerd: ['The Nerd', '+5 seconds', 'on site'], kid: ['The Kid', 'Faster', 'truck'],
    gamer: ['The Gamer', 'Longer golden', 'token'], boss: ['The Boss', 'Slower falling', 'pieces'] }
};
const ENEMY_NAMES = { it: ['Rottamatore', 'Sfratto', 'Corto circuito', 'Muffa'], en: ['Scrapper', 'Eviction', 'Short circuit', 'Mould'] };
const t = k => TEXT[lang][k];

let scene = null, btns = [], run = null;
let hero = A.HEROES.some(h => h.id === store.get('hero')) ? store.get('hero') : 'nerd';
Sound.setMuted(store.get('muted', false));
function toggleSound() { Sound.setMuted(!Sound.isMuted()); store.set('muted', Sound.isMuted()); Sound.play('click'); }
const logo = new Image();
logo.src = 'assets/logo.png';

function button(x, y, w, h, label, fn, fill = P.orange, tc = P.petrol, sc = 2) {
  A.box(x, y, w, h, fill); A.center(label, y + Math.floor((h - 5 * sc) / 2), tc, sc, x, w);
  btns.push({ x, y, w, h, fn });
}
function para(s, y, c = P.petrol, max = 40, lh = 8) { A.wrap(s, max).forEach(l => { A.center(l, y, c); y += lh; }); return y; }
function go(s) { hideName(); scene = s; s.enter && s.enter(); }

const Title = {
  draw() {
    A.r(P.cream, 0, 0, W, H);
    if (logo.complete && logo.naturalWidth) {
      const h = 146, w = h * logo.naturalWidth / logo.naturalHeight;
      ctx.imageSmoothingEnabled = true; ctx.drawImage(logo, (W - w) / 2, 8, w, h); ctx.imageSmoothingEnabled = false;
    }
    A.center('SAVE', 162, P.red, 5); A.center('CLASSIC ARCADE', 192, P.petrol, 3); A.center(t('sub'), 213, P.teal);
    button(40, 228, 100, 22, t('play'), () => go(Heroes));
    button(40, 258, 100, 18, t('scores'), () => go(Scores), P.teal, P.cream);
    ['it', 'en'].forEach((l, i) => button(38 + i * 28, 286, 22, 11, l, () => setLang(l), lang === l ? P.yellow : P.sand, P.petrol, 1));
    button(100, 286, 48, 11, t(Sound.isMuted() ? 'soundOff' : 'soundOn'), toggleSound, Sound.isMuted() ? P.sand : P.yellow, P.petrol, 1);
    A.stripes(308, 4);
  },
  key(k) { if (k === 'Enter' || k === ' ') go(Heroes); }
};
function setLang(l) { lang = l; store.set('lang', l); document.documentElement.lang = l; }

const Heroes = {
  draw() {
    A.r(P.cream, 0, 0, W, H); A.header(t('who'));
    A.HEROES.forEach((h, i) => {
      const x = 10 + (i % 2) * 84, y = 38 + (i >> 1) * 124, sel = h.id === hero, [name, ...perk] = HERO_TEXT[lang][h.id];
      A.box(x, y, 76, 114, sel ? P.yellow : P.sand, sel ? P.red : P.petrol);
      A.at(x + 38, y + 45, 24, 41, 2, (px, py) => A.person(px, py, h));
      A.center(name, y + 90, P.petrol, 1, x, 76);
      perk.forEach((l, k) => A.center(l, y + 98 + k * 7, P.teal2, 1, x, 76));
      btns.push({ x, y, w: 76, h: 114, fn: () => { hero = h.id; store.set('hero', hero); } });
    });
    button(50, 292, 80, 18, t('next'), newGame);
    button(6, 295, 30, 12, t('back'), () => go(Title), P.sand, P.petrol, 1);
  },
  key(k) {
    const i = A.HEROES.findIndex(h => h.id === hero), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[k];
    if (d) hero = A.HEROES[(i + d + 4) % 4].id;
    if (k === 'Enter') { store.set('hero', hero); newGame(); }
  }
};

/* a game runs through the levels keeping lives and score */
let level = 1;
const Intro = {
  draw() {
    A.r(P.cream, 0, 0, W, H); A.header(t('level') + ' ' + level);
    A.center(t('title' + level), 36, P.red, 2);
    let y = para(t('story' + level), 54) + 6;
    y = para(t('how' + level), y, P.teal2) + 10;
    if (level === 1) {
      A.box(8, y, 164, 92, P.sand);
      ['scrapper', 'eviction', 'shortc', 'mould'].forEach((k, i) => {
        A.at(30, y + 14 + i * 20, 11, 11, 1.5, A.ENEMY[k]);
        A.text(ENEMY_NAMES[lang][i], 46, y + 12 + i * 20);
      });
      A.coin(90, y + 103); para(t('coin'), y + 113, P.red);
    } else if (level === 2) A.at(90, y + 40, 13, 10, 5, A.truck);
    else t('problems').forEach((name, i) => {
      A.box(8, y + i * 40, 164, 34, P.sand);
      L3.drawTool(i, 14, y + i * 40 + 4, P.sand);
      A.text(name, 68, y + i * 40 + 14);
    });
    button(50, 288, 80, 20, t('start'), start);
  },
  key(k) { if (k === 'Enter' || k === ' ') start(); }
};
function newGame() { level = 1; run = null; go(Intro); }
function start() {
  run = level === 1 ? L1.create(hero) : LEVELS[level].create(hero, run ? run.lives : 3, run ? run.score : 0);
  go(Play);
}

const labels = () => ({ level: t('level'), left: t('left'), swipe: t('swipe'), scared: t('scared'), ready: t('ready'),
  rows: t('rows'), next: t('nextPiece'), move: t('move'), dropHelp: t('dropHelp'),
  opening: t('opening'), progress: t('progress'), pick: t('pick'), tools: t('tools') });
/* compares the level with the previous frame and plays what happened */
let seen = null;
function listen() {
  const now = { run, score: run.score, lives: run.lives, rows: run.rows || 0, fixed: run.fixed || 0,
    left: run.left || 0, coin: run.scaredLeft || 0, cells: run.grid ? run.grid.flat().filter(Boolean).length : 0 };
  const was = seen;
  seen = now;
  if (!was || was.run !== run) return;
  const gain = now.score - was.score;
  if (run.over) Sound.play(run.won ? 'win' : 'over');
  else if (now.lives < was.lives) Sound.play('lose');
  else if (now.coin > was.coin + 1) Sound.play('coin');
  else if (level === 1 && gain >= 400) Sound.play('catch');
  else if (level === 1 && gain >= 200) Sound.play('item');
  else if (level === 1 && gain > 0) Sound.play('dot');
  else if (now.rows > was.rows) Sound.play('row');
  else if (level === 2 && now.cells > was.cells) Sound.play('land');
  else if (level === 3 && now.fixed > was.fixed) Sound.play('fix');
  else if (level === 3 && was.left - now.left > 2) Sound.play('wrong');
}
const Play = {
  enter() { seen = null; listen(); },
  update(dt) {
    LEVELS[level].update(run, dt);
    listen();
    if (run.over) go(!run.won ? Over : level === LAST ? Party : Cleared);
  },
  draw() { LEVELS[level].draw(run, labels()); },
  key(k) {
    if (k === 'Escape') return go(Title);
    if (level === 1) {
      const d = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' }[k];
      if (d) L1.steer(run, d);
    } else if (level === 2) {
      const c = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'rotate', ArrowDown: 'down', ' ': 'drop' }[k];
      if (c) L2.act(run, c);
    } else if ('123'.includes(k)) L3.select(run, Number(k) - 1);
  },
  press(x, y) { if (level === 3) L3.press(run, x, y); },
  swipe(d, first) {
    if (level === 1) L1.steer(run, d);
    else if (level === 2) {
      if (d === 'left' || d === 'right') L2.act(run, d);
      else if (d === 'down' && first) { L2.act(run, 'drop'); return 'stop'; }
    }
  },
  tap() { if (level === 2) L2.act(run, 'rotate'); }
};

/* between two levels */
const Cleared = {
  enter() { this.t = 0; },
  update(dt) { this.t += dt; },
  draw() {
    A.r(P.cream, 0, 0, W, H); A.stripes(40, 6);
    A.center(t('won' + level), 80, P.teal, 2);
    A.center(t('score'), 120, P.teal2); A.center(String(run.score), 132, P.red, 4);
    if (!run.lost) A.center(t('nodeath'), 162, P.petrol);
    A.at(90, 205, 13, 10, 4, A.truck);
    if (this.t > .8) {   // avoids pressing a button with the last swipe
      button(40, 244, 100, 22, t('next'), () => this.advance());
      button(40, 274, 100, 18, t('back'), () => go(Title), P.teal, P.cream);
    }
  },
  advance() { level++; go(Intro); },
  key(k) { if (this.t > .8 && k === 'Enter') this.advance(); }
};

/* ---------- end of the game: signature ---------- */
function showName() {
  nameInput.value = store.get('name', '');
  Object.assign(nameInput.style, { display: 'block', left: 24 / W * 100 + '%', top: 200 / H * 100 + '%',
    width: 132 / W * 100 + '%', height: 20 / H * 100 + '%', fontSize: Math.max(16, cv.getBoundingClientRect().height * 11 / H) + 'px' });
}
function hideName() { if (nameInput.style.display === 'block') nameInput.blur(); nameInput.style.display = 'none'; }
function sign() {
  const name = nameInput.value.trim().toUpperCase().slice(0, 10);
  if (!name) return nameInput.focus();
  store.set('name', name);
  saveScore(name, run.score);
  Scores.mine = { name, score: run.score };
  // the list is read after the new score has arrived
  Scores.pending = Board.online() ? Board.add(name, run.score).catch(() => {}) : null;
  go(Scores);
}
function finalButtons() {
  A.center(t('sign'), 188, P.petrol);
  button(40, 232, 100, 20, t('save'), sign);
  button(40, 262, 100, 18, t('again'), newGame, P.sand, P.petrol, 1);
  button(40, 288, 100, 18, t('back'), () => go(Title), P.teal, P.cream);
}
const final = draw => ({
  enter() { this.t = 0; this.asked = false; },
  update(dt) {
    this.t += dt;
    if (!this.asked && this.t > .8) { this.asked = true; showName(); }
  },
  draw() { draw(this.t); if (this.asked) finalButtons(); }
});
const Over = final(() => {
  A.r(P.cream, 0, 0, W, H); A.stripes(40, 6);
  A.center(t('over'), 80, P.red, 4);
  A.center(t('score'), 120, P.teal2); A.center(String(run.score), 132, P.red, 4);
});
/* the room opens: the cabinets light up one by one */
const Party = final(time => {
  A.r(P.cream, 0, 0, W, H);
  [[P.red, 100], [P.orange, 93], [P.teal, 86]].forEach(([c, rad]) => A.disc(c, W / 2, 108, rad));
  A.disc(P.cream, W / 2, 108, 79); A.r(P.cream, 0, 108, W, 110);
  A.center(t('open1'), 48, P.red, 4); A.center(t('open2'), 74, P.petrol, 4);
  A.center(t('score'), 104, P.teal2); A.center(String(run.score), 114, P.red, 3);
  [P.red, P.teal, P.orange, P.petrol2].forEach((c, i) => A.at(30 + i * 40, 158, 14, 24, 2, (x, y) => L3.cabinet(x, y, c, time > .4 + i * .4)));
});

/* every score is kept on the phone; with a configured project the list shown is the online one */
function loadScores() { return store.get('scores', []).filter(s => s && typeof s.name === 'string'); }
function saveScore(name, score) {
  store.set('scores', loadScores().concat({ name, score }).sort((a, b) => b.score - a.score).slice(0, 10));
}
const Scores = {
  mine: null, pending: null,
  enter() {
    this.remote = null; this.failed = false;
    if (!Board.online()) return;
    const asked = this.asked = (this.asked || 0) + 1;
    Promise.resolve(this.pending).then(() => Board.top())
      .then(list => { if (asked === this.asked) this.remote = list; })
      .catch(() => { if (asked === this.asked) this.failed = true; });
    this.pending = null;
  },
  draw() {
    A.r(P.cream, 0, 0, W, H); A.header(t('scores'));
    const waiting = Board.online() && !this.remote && !this.failed;
    const list = this.remote || (waiting ? [] : loadScores());
    A.box(10, 40, 160, 200, P.petrol); A.center(t('best'), 48, P.yellow);
    if (!list.length) A.center(t(waiting ? 'loading' : 'none'), 80, P.cream);
    const mine = this.mine ? list.findIndex(s => s.name === this.mine.name && s.score === this.mine.score) : -1;
    list.forEach((s, i) => {
      const y = 64 + i * 17, c = i === mine ? P.yellow : P.cream, pts = String(s.score);
      A.text((i + 1) + '.', 18, y, c); A.text(s.name, 34, y, c); A.text(pts, 162 - A.width(pts), y, c);
    });
    A.center(t(this.remote ? 'boardOnline' : this.failed ? 'offline' : 'board'), 250, P.teal2);
    button(40, 270, 100, 20, t('back'), () => { this.mine = null; go(Title); });
  },
  key(k) { if (k === 'Escape') go(Title); }
};

/* ---------- input ---------- */
const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
// swipes are read on the whole page, so the finger can also start outside the picture
let from = null, swiped = false;
addEventListener('pointerdown', e => {
  Sound.unlock();
  if (e.target === nameInput) return;   // let the phone open the keyboard
  e.preventDefault();
  from = null; swiped = false;
  const [x, y] = pos(e);
  const b = btns.find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  if (b) { Sound.play('click'); b.fn(); return; }
  scene.press && scene.press(x, y);
  from = [e.clientX, e.clientY];
});
addEventListener('pointermove', e => {
  if (!from || !scene.swipe) return;
  const dx = e.clientX - from[0], dy = e.clientY - from[1];
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
  const r = scene.swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), !swiped);
  swiped = true;
  // a new command can be given without lifting the finger, unless the scene closes the gesture
  from = r === 'stop' ? null : [e.clientX, e.clientY];
});
addEventListener('pointerup', () => { if (from && !swiped && scene.tap) scene.tap(); from = null; });
addEventListener('pointercancel', () => from = null);
addEventListener('keydown', e => {
  Sound.unlock();
  if (e.target === nameInput) { if (e.key === 'Enter') sign(); return; }
  if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault();
  scene.key && scene.key(e.key);
});

/* ---------- loop ---------- */
let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0);
  last = now;
  scene.update && scene.update(dt);
  btns = [];
  ctx.setTransform(S, 0, 0, S, 0, 0); ctx.imageSmoothingEnabled = false;
  scene.draw();
  requestAnimationFrame(frame);
}
document.documentElement.lang = lang;
// ?scene=heroes|intro|play|level2|level3|party opens a screen directly, for tests
const wanted = new URLSearchParams(location.search).get('scene');
if (wanted === 'play') start();
else if (wanted === 'level2' || wanted === 'level3') { level = Number(wanted.slice(5)); start(); }
else if (wanted === 'party') { level = LAST; run = { score: 8750 }; go(Party); }
else go({ heroes: Heroes, intro: Intro }[wanted] || Title);
requestAnimationFrame(frame);
})();
