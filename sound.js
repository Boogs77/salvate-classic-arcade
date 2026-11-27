/* Short synthesized sounds (Web Audio), no audio files. */
(function (root) {
'use strict';
// each sound is a list of notes: [frequency, start, duration, wave]
const SOUNDS = {
  dot: [[660, 0, .04]],
  item: [[660, 0, .07], [990, .07, .1]],
  coin: [[520, 0, .08], [780, .08, .08], [1040, .16, .16]],
  catch: [[300, 0, .06], [600, .06, .06], [900, .12, .1]],
  lose: [[400, 0, .12, 'sawtooth'], [280, .12, .12, 'sawtooth'], [180, .24, .25, 'sawtooth']],
  land: [[140, 0, .07, 'triangle']],
  row: [[523, 0, .07], [659, .07, .07], [784, .14, .14]],
  fix: [[740, 0, .06], [1110, .06, .08]],
  wrong: [[150, 0, .18, 'sawtooth']],
  win: [[523, 0, .1], [659, .1, .1], [784, .2, .1], [1047, .3, .3]],
  over: [[392, 0, .18], [330, .18, .18], [262, .36, .4]],
  click: [[440, 0, .05]]
};
let ctx = null, muted = false;
/* phones allow audio only after a touch: call this from the first tap */
function unlock() {
  const AC = root.AudioContext || root.webkitAudioContext;
  if (!AC) return;
  try {
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
  } catch (e) { ctx = null; }
}
function play(name) {
  if (muted || !ctx || !SOUNDS[name]) return;
  for (const [f, at, len, wave = 'square'] of SOUNDS[name]) {
    const o = ctx.createOscillator(), v = ctx.createGain(), t = ctx.currentTime + at;
    o.type = wave; o.frequency.value = f;
    v.gain.setValueAtTime(.06, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(v); v.connect(ctx.destination);
    o.start(t); o.stop(t + len);
  }
}
root.Sound = { SOUNDS, unlock, play, setMuted: m => { muted = !!m; }, isMuted: () => muted };
})(typeof window != 'undefined' ? window : globalThis);
