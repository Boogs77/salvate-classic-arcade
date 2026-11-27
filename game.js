/* Save Classic Arcade: scenes, buttons, touch and keyboard input, main loop. */
(() => {
'use strict';
const A = window.Art, P = A.P, W = A.W, H = A.H, L1 = window.Level1;
const cv = document.getElementById('c');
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
    story: 'La sala giochi deve cambiare sede e i pezzi sono sparsi ovunque. Guida il camion e recupera tutto: gettoni e icone perdute.',
    how: 'Scorri il dito nella direzione in cui vuoi andare.', coin: "Il gettone d'oro fa scappare i nemici.",
    won: 'Tutto recuperato!', soon: 'Il livello 2 arriva presto', over: 'Continue?', again: 'Riprova', score: 'Punteggio',
    nodeath: 'Nessuna vita persa: +1000', best: 'Il tuo record', board: 'La classifica online arriva presto', none: 'Ancora nessun punteggio' },
  en: { sub: 'Save the arcade room', play: 'Play', scores: 'Scores', who: 'Who are you?', next: 'Next', start: 'Go!', back: 'Menu',
    level: 'Lvl', left: 'Still to rescue', swipe: 'Swipe to drive', scared: 'Now they run away!', ready: 'Ready',
    title1: 'Rescue the cabinets',
    story: 'The arcade has to move and its pieces are scattered everywhere. Drive the truck and rescue everything: tokens and lost icons.',
    how: 'Swipe in the direction you want to go.', coin: 'The golden token makes the enemies flee.',
    won: 'All rescued!', soon: 'Level 2 is coming soon', over: 'Continue?', again: 'Retry', score: 'Score',
    nodeath: 'No life lost: +1000', best: 'Your best', board: 'The online leaderboard is coming soon', none: 'No score yet' }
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
const logo = new Image();
logo.src = 'assets/logo.png';

function button(x, y, w, h, label, fn, fill = P.orange, tc = P.petrol, sc = 2) {
  A.box(x, y, w, h, fill); A.center(label, y + Math.floor((h - 5 * sc) / 2), tc, sc, x, w);
  btns.push({ x, y, w, h, fn });
}
function para(s, y, c = P.petrol, max = 40, lh = 8) { A.wrap(s, max).forEach(l => { A.center(l, y, c); y += lh; }); return y; }
function go(s) { scene = s; s.enter && s.enter(); }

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
    ['it', 'en'].forEach((l, i) => button(64 + i * 30, 286, 22, 11, l, () => setLang(l), lang === l ? P.yellow : P.sand, P.petrol, 1));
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
    button(50, 292, 80, 18, t('next'), () => go(Intro));
    button(6, 295, 30, 12, t('back'), () => go(Title), P.sand, P.petrol, 1);
  },
  key(k) {
    const i = A.HEROES.findIndex(h => h.id === hero), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[k];
    if (d) hero = A.HEROES[(i + d + 4) % 4].id;
    if (k === 'Enter') { store.set('hero', hero); go(Intro); }
  }
};

const Intro = {
  draw() {
    A.r(P.cream, 0, 0, W, H); A.header(t('level') + ' 1');
    A.center(t('title1'), 36, P.red, 2);
    let y = para(t('story'), 54) + 6;
    y = para(t('how'), y, P.teal2) + 10;
    A.box(8, y, 164, 92, P.sand);
    ['scrapper', 'eviction', 'shortc', 'mould'].forEach((k, i) => {
      A.at(30, y + 14 + i * 20, 11, 11, 1.5, A.ENEMY[k]);
      A.text(ENEMY_NAMES[lang][i], 46, y + 12 + i * 20);
    });
    A.coin(90, y + 103); para(t('coin'), y + 113, P.red);
    button(50, 288, 80, 20, t('start'), start);
  },
  key(k) { if (k === 'Enter' || k === ' ') start(); }
};
function start() { run = L1.create(hero); go(Play); }

const Play = {
  update(dt) { L1.update(run, dt); if (run.over) { saveScore(run.score); go(End); } },
  draw() { L1.draw(run, { level: t('level'), left: t('left'), swipe: t('swipe'), scared: t('scared'), ready: t('ready') }); },
  key(k) {
    const d = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' }[k];
    if (d) L1.steer(run, d);
    if (k === 'Escape') go(Title);
  },
  swipe(d) { L1.steer(run, d); }
};

const End = {
  enter() { this.t = 0; },
  update(dt) { this.t += dt; },
  draw() {
    A.r(P.cream, 0, 0, W, H); A.stripes(40, 6);
    A.center(run.won ? t('won') : t('over'), 80, run.won ? P.teal : P.red, run.won ? 2 : 4);
    A.center(t('score'), 120, P.teal2); A.center(String(run.score), 132, P.red, 4);
    if (run.won) { if (!run.lost) A.center(t('nodeath'), 162, P.petrol); A.center(t('soon'), 176, P.petrol); }
    A.at(90, 205, 13, 10, 4, A.truck);
    if (this.t > .8) {   // avoids pressing a button with the last swipe
      button(40, 244, 100, 22, t('again'), start);
      button(40, 274, 100, 18, t('back'), () => go(Title), P.teal, P.cream);
    }
  },
  key(k) { if (this.t > .8 && k === 'Enter') start(); }
};

/* local scores for now: the online leaderboard will replace these two functions */
function loadScores() { return store.get('scores', []); }
function saveScore(score) { store.set('scores', loadScores().concat(score).sort((a, b) => b - a).slice(0, 5)); }
const Scores = {
  draw() {
    A.r(P.cream, 0, 0, W, H); A.header(t('scores'));
    const list = loadScores();
    A.center(t('best'), 50, P.teal2);
    if (!list.length) A.center(t('none'), 80, P.petrol);
    list.forEach((s, i) => A.center((i + 1) + '.  ' + s, 70 + i * 18, i ? P.petrol : P.red, 2));
    para(t('board'), 180, P.teal2);
    button(40, 270, 100, 20, t('back'), () => go(Title));
  },
  key(k) { if (k === 'Escape') go(Title); }
};

/* ---------- input ---------- */
const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
// swipes are read on the whole page, so the finger can also start outside the picture
let from = null;
addEventListener('pointerdown', e => {
  e.preventDefault();
  from = [e.clientX, e.clientY];
  const [x, y] = pos(e);
  const b = btns.find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  if (b) b.fn();
});
addEventListener('pointermove', e => {
  if (!from || !scene.swipe) return;
  const dx = e.clientX - from[0], dy = e.clientY - from[1];
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
  scene.swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  from = [e.clientX, e.clientY];   // a new turn can be given without lifting the finger
});
addEventListener('pointerup', () => from = null);
addEventListener('pointercancel', () => from = null);
addEventListener('keydown', e => { if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault(); scene.key && scene.key(e.key); });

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
// ?scene=heroes|intro|play opens a screen directly, for tests
const wanted = new URLSearchParams(location.search).get('scene');
if (wanted === 'play') start(); else go({ heroes: Heroes, intro: Intro }[wanted] || Title);
requestAnimationFrame(frame);
})();
