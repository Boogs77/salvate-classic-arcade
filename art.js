/* Palette (from the association logo), drawing helpers and sprites.
   Logical screen 180x320; everything is drawn with rectangles. */
(function (root) {
'use strict';
const W = 180, H = 320;
const P = { cream: '#F6F1E4', petrol: '#083342', red: '#D8341B', orange: '#F9A606', yellow: '#FFB400', teal: '#12868A',
  petrol2: '#0F4A5C', red2: '#9E2412', teal2: '#0C6467', sand: '#E6DCC2', skin: '#F2C29A', skin2: '#D99C72',
  moss: '#5E7B3A', moss2: '#7FA04A', grey: '#8A97A0' };
const F = root.PixelFont;
const A = { W, H, P, ctx: null };
const r = (c, x, y, w, h) => { A.ctx.fillStyle = c; A.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const g = { rect: r };
const text = (s, x, y, c = P.petrol, sc = 1) => F.text(g, s, x, y, c, sc);
const center = (s, y, c = P.petrol, sc = 1, x0 = 0, w = W) => text(s, x0 + Math.floor((w - F.width(s, sc)) / 2), y, c, sc);
function disc(c, cx, cy, rad) { for (let y = -rad; y <= rad; y++) { const h = Math.round(Math.sqrt(rad * rad - y * y)); r(c, cx - h, cy + y, 2 * h + 1, 1); } }
function box(x, y, w, h, fill, line = P.petrol) { r(line, x - 2, y, w + 4, h); r(line, x, y - 2, w, h + 4); r(fill, x, y, w, h); }
function stripes(y, t = 2) { r(P.red, 0, y, W, t); r(P.orange, 0, y + t, W, t); r(P.teal, 0, y + 2 * t, W, t); }
function header(title) { r(P.petrol, 0, 0, W, 22); stripes(22); center(title, 6, P.cream, 2); }
function heart(x, y, c) { r(c, x, y, 3, 2); r(c, x + 4, y, 3, 2); r(c, x, y + 2, 7, 3); r(c, x + 1, y + 5, 5, 1); r(c, x + 2, y + 6, 3, 1); r(c, x + 3, y + 7, 1, 1); }
/* draws a sprite whose natural size is given, centred on (cx,cy) and scaled */
function at(cx, cy, w, h, scale, fn, flip, angle = 0) {
  const ctx = A.ctx; ctx.save(); ctx.translate(cx, cy); ctx.rotate(angle); ctx.scale(flip ? -scale : scale, scale); fn(-w / 2, -h / 2); ctx.restore();
}

function hud(label, score, lives) {
  r(P.petrol, 0, 0, W, 18); stripes(18, 1);
  text(label, 5, 6, P.cream); center(String(score), 4, P.yellow, 2);
  for (let i = 0; i < 3; i++) heart(145 + i * 11, 5, i < lives ? P.red : P.petrol2);
}

/* ---------- characters (24x41) ---------- */
function person(x, y, o) {
  r(P.petrol, x + 6, y + 30, 5, 8); r(P.petrol, x + 13, y + 30, 5, 8);
  r(P.petrol, x + 4, y + 38, 7, 3); r(P.petrol, x + 13, y + 38, 7, 3);
  r(o.shirt, x + 5, y + 17, 14, 14); r(o.shirt, x + 2, y + 18, 3, 9); r(o.shirt, x + 19, y + 18, 3, 9);
  r(P.skin, x + 2, y + 27, 3, 3); r(P.skin, x + 19, y + 27, 3, 3);
  r(P.skin, x + 6, y + 4, 12, 12); r(P.skin2, x + 10, y + 15, 4, 2);
  r(P.petrol, x + 9, y + 9, 2, 2); r(P.petrol, x + 14, y + 9, 2, 2); r(P.red2, x + 10, y + 13, 4, 1);
  o.extra(x, y);
}
const HEROES = [
  { id: 'nerd', shirt: P.teal, extra(x, y) {
    r('#5a3a22', x + 5, y + 1, 14, 5); r('#5a3a22', x + 5, y + 5, 2, 4);
    for (const dx of [7, 13]) { r(P.petrol, x + dx, y + 8, 5, 1); r(P.petrol, x + dx, y + 11, 5, 1); r(P.petrol, x + dx, y + 8, 1, 4); r(P.petrol, x + dx + 4, y + 8, 1, 4); }
    r(P.petrol, x + 12, y + 9, 1, 1); r(P.cream, x + 9, y + 21, 6, 5); r(P.petrol, x + 11, y + 22, 2, 3); } },
  { id: 'kid', shirt: P.orange, extra(x, y) {
    r(P.red, x + 5, y + 1, 14, 5); r(P.red, x + 17, y + 4, 5, 2); r('#2b1a10', x + 5, y + 6, 2, 3);
    r(P.red2, x + 8, y + 18, 8, 3); r(P.petrol, x + 10, y + 21, 1, 5); r(P.petrol, x + 13, y + 21, 1, 5); } },
  { id: 'gamer', shirt: P.red, extra(x, y) {
    r('#7a3b12', x + 4, y + 1, 16, 5); r('#7a3b12', x + 3, y + 4, 4, 15); r('#7a3b12', x + 17, y + 4, 4, 15);
    r(P.petrol, x + 3, y + 7, 3, 6); r(P.petrol, x + 18, y + 7, 3, 6); r(P.teal, x + 5, y, 14, 2);
    r(P.petrol, x + 7, y + 25, 10, 4); r(P.petrol, x + 9, y + 21, 2, 4); disc(P.yellow, x + 10, y + 20, 2); r(P.cream, x + 14, y + 26, 2, 2); } },
  { id: 'boss', shirt: P.petrol2, extra(x, y) {
    r('#1c1410', x + 5, y + 1, 14, 5); r('#1c1410', x + 4, y + 3, 3, 11); r('#1c1410', x + 17, y + 3, 3, 11); disc('#1c1410', x + 12, y + 1, 3);
    r(P.cream, x + 10, y + 17, 4, 8); r(P.red, x + 11, y + 19, 2, 6);
    r('#6b4424', x + 18, y + 30, 8, 7); r(P.yellow, x + 21, y + 32, 2, 1); } }
];

/* ---------- truck, enemies, items ---------- */
function truck(x, y) {   // 13x10, facing right
  r(P.petrol, x, y, 9, 8); r(P.cream, x + 1, y + 1, 7, 6); r(P.orange, x + 3, y + 2, 3, 5);
  r(P.petrol, x + 9, y + 2, 4, 6); r(P.red, x + 9, y + 3, 3, 4); r(P.cream, x + 10, y + 3, 2, 2);
  r(P.petrol, x + 1, y + 8, 3, 2); r(P.petrol, x + 8, y + 8, 3, 2);
}
function scrapper(x, y) { r(P.red, x + 1, y, 8, 4); r(P.skin, x + 2, y + 3, 6, 3); r(P.petrol, x + 3, y + 4, 1, 1); r(P.petrol, x + 6, y + 4, 1, 1); r('#555d66', x + 1, y + 6, 8, 5); r('#c8c8d0', x + 9, y + 3, 2, 7); r('#c8c8d0', x + 8, y + 2, 4, 2); }
function eviction(x, y) { r(P.petrol, x, y, 11, 8); r(P.cream, x + 1, y + 1, 9, 6); r(P.red, x + 3, y + 3, 5, 3); r(P.petrol, x + 2, y + 2, 2, 1); r(P.petrol, x + 7, y + 2, 2, 1); r(P.petrol, x + 2, y + 8, 2, 3); r(P.petrol, x + 7, y + 8, 2, 3); }
function shortc(x, y) { r(P.petrol, x + 4, y, 6, 4); r(P.yellow, x + 5, y + 1, 4, 3); r(P.yellow, x + 3, y + 4, 4, 2); r(P.yellow, x + 4, y + 5, 6, 2); r(P.yellow, x + 3, y + 7, 4, 2); r(P.yellow, x + 2, y + 9, 3, 2); r(P.red, x + 6, y + 2, 1, 1); r(P.red, x + 8, y + 2, 1, 1); }
function mould(x, y) { disc(P.moss, x + 5, y + 6, 5); disc(P.moss2, x + 3, y + 4, 2); disc(P.moss2, x + 8, y + 5, 2); r(P.cream, x + 3, y + 5, 2, 2); r(P.cream, x + 7, y + 5, 2, 2); r(P.petrol, x + 4, y + 6, 1, 1); r(P.petrol, x + 7, y + 6, 1, 1); }
function scared(x, y) { disc(P.petrol2, x + 5, y + 5, 5); r(P.petrol2, x, y + 6, 11, 5); r(P.cream, x + 3, y + 4, 2, 2); r(P.cream, x + 7, y + 4, 2, 2); for (let i = 2; i < 9; i += 2) r(P.cream, x + i, y + 8 + (i % 4 ? 0 : 1), 2, 1); }
const ENEMY = { scrapper, eviction, shortc, mould };
function shroom(x, y) { r(P.red, x + 1, y, 6, 2); r(P.red, x, y + 2, 8, 3); r(P.cream, x + 2, y + 1, 2, 2); r(P.cream, x + 6, y + 3, 1, 1); r(P.sand, x + 2, y + 5, 4, 3); r(P.petrol, x + 3, y + 5, 1, 2); r(P.petrol, x + 5, y + 5, 1, 2); }
function ship(x, y) { r(P.teal, x + 3, y, 2, 2); r(P.teal, x + 2, y + 2, 4, 3); r(P.cream, x + 3, y + 3, 2, 1); r(P.petrol, x, y + 4, 8, 3); r(P.orange, x + 3, y + 7, 2, 2); }
function block(x, y) { r(P.petrol, x, y, 8, 8); r(P.teal, x + 1, y + 1, 6, 6); r(P.cream, x + 2, y + 2, 2, 2); }
function cherry(x, y) { r(P.teal2, x + 4, y, 1, 4); r(P.teal2, x + 5, y, 2, 1); disc(P.red, x + 2, y + 6, 2); disc(P.red, x + 6, y + 5, 2); r(P.cream, x + 1, y + 5, 1, 1); }
const ITEMS = [shroom, ship, block, cherry];
function coin(x, y) { disc(P.petrol, x, y, 5); disc(P.yellow, x, y, 4); r(P.orange, x - 1, y - 2, 2, 5); }

Object.assign(A, { r, text, center, disc, box, stripes, header, heart, hud, at, person, HEROES, truck, ENEMY, scared, ITEMS, coin, width: F.width, wrap: F.wrap });
root.Art = A;
if (typeof module != 'undefined') module.exports = A;
})(typeof window != 'undefined' ? window : globalThis);
