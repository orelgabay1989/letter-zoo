/* מי שונה? - id "odd": all cards are the same letter/number except one. */
(() => {
const LZ = window.LZ, $ = s => document.querySelector('#odd ' + s), $$ = s => [...document.querySelectorAll('#odd ' + s)];
let O = null, built = false;
const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const kind = () => LZ.S.oddKind === 'num' ? 'num' : 'ltr';
const prompt = () => [kind() === 'num' ? 'p_oddnum' : 'p_odd'];

function build() {
  built = true;
  const sec = document.getElementById('odd');
  sec.innerHTML = `<div class="ask"><button class="btn again" data-again>${SPK}שׁוּב</button><div class="card kind" role="group" aria-label="מה מופיע בכרטיסים"><button data-kind="ltr" aria-label="אותיות">אבג</button><button data-kind="num" aria-label="מספרים">123</button></div></div><div id="oddField"><div id="oddGrid"></div></div>`;
  sec.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !sec.contains(b)) return;
    if (b.dataset.again !== undefined) { if (O && !O.lock) LZ.play(prompt()); return; }
    if (b.dataset.kind) { if (O && O.lock) return; if (b.dataset.kind === kind()) { LZ.play(prompt()); return; } LZ.S.oddKind = b.dataset.kind; LZ.save(); round(false); return; }
    if (b.classList.contains('oc')) tap(b);
  });
}
function paintKind() { $$('.kind button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === kind()))); }

function pickOdd(x, num, s) {
  // the odd one is a look-alike once the letter is fairly known; at 5-6 sooner, at 6-7 always (when it has one)
  const S = LZ.S, tw = num ? LZ.nlook(x) : LZ.look(x), lv = LZ.level();
  if (s >= [2, 1, 0][lv - 1] && tw.length) return LZ.pick(tw);
  const inPlay = num ? LZ.numsInPlay() : [...new Set(LZ.inPlay().concat(S.earned))];
  const all = num ? LZ.NORDER : LZ.ORDER;
  let pool = inPlay.filter(k => k !== x && !tw.includes(k));
  if (!pool.length) pool = all.filter(k => k !== x && !tw.includes(k));
  if (!pool.length) pool = all.filter(k => k !== x);
  return LZ.pick(pool);
}
function round(first) {
  const num = kind() === 'num';
  const f = num || !LZ.finTurn ? null : LZ.finTurn(); // level 3 only: sometimes a final-letter round (no score change)
  let x, y, s = 0;
  if (f) {
    // cards are the final glyph and its own regular letter; either one is the odd card
    const fk = 'fin:' + f.k;
    if (Math.random() < .5) { x = f.k; y = fk; } else { x = fk; y = f.k; }
  } else {
    x = num ? LZ.pickNum() : LZ.pickTarget();
    s = num ? LZ.nsc(x) : LZ.sc(x);
    y = pickOdd(x, num, s);
  }
  const lv = LZ.level(), n = [4, 5, 7][lv - 1] + (s <= 1 && !f ? 0 : 1); // card count by level, one more once the letter is known
  O = { x, y, num, f, wrong: 0, lock: false };
  LZ.save(); paintKind();
  const BY = num ? LZ.NBY : LZ.BY;
  const item = k => f && k === 'fin:' + f.k ? { ch: f.ch, name: BY[f.k].name + ' סופית' } : BY[k];
  const keys = LZ.shuffle(Array(n - 1).fill(x).concat(y));
  $('#oddGrid').innerHTML = keys.map(k => { const it = item(k); return `<button class="btn choice oc" data-k="${k}" aria-label="${it.name}"><span class="ltr${it.ch.length > 1 ? ' two' : ''}">${it.ch}</span></button>`; }).join('');
  layout();
  LZ.later(() => { if (O && !O.lock) LZ.play(prompt()); }, 300);
}
// Clip that names a card: the final's own clip, else the regular name.
const nm = k => O.f && k === 'fin:' + O.f.k ? O.f.say : 'n_' + k;
// Pick the column count that gives the biggest square cards inside the field.
function layout() {
  const f = $('#oddField'), g = $('#oddGrid');
  if (!f || !g) return;
  const n = g.children.length, W = f.clientWidth, H = f.clientHeight;
  if (!n || !W || !H) return;
  const gap = Math.max(10, Math.min(24, Math.round(Math.min(W, H) * .04)));
  let best = 0, cols = 1;
  for (let c = 1; c <= n; c++) {
    const r = Math.ceil(n / c), s = Math.min((W - gap * (c - 1)) / c, (H - gap * (r - 1)) / r);
    if (s > best + 0.5) { best = s; cols = c; }
  }
  const s = Math.max(72, Math.min(230, Math.floor(best)));
  f.style.setProperty('--os', s + 'px'); f.style.setProperty('--og', gap + 'px');
  g.style.width = (cols * s + (cols - 1) * gap) + 'px';
}
function tap(b) {
  if (!O || O.lock) return;
  const k = b.dataset.k;
  if (k === O.y) {
    O.lock = true; b.classList.remove('hint', 'shake'); b.classList.add('yes');
    $$('.oc').forEach(c => c.classList.remove('hint'));
    const { x, y, num } = O;
    LZ.confetti(14);
    LZ.play([nm(y)], () => {
      $$('.oc').forEach(c => { if (c !== b) c.classList.add('lit'); });
      LZ.play([nm(x)], () => LZ.play([LZ.pick(LZ.PRAISE)], () => LZ.afterRound(round, num)));
    });
  } else {
    O.wrong++;
    b.classList.remove('shake'); void b.offsetWidth; b.classList.add('no', 'shake');
    if (O.wrong >= (LZ.level() === 3 ? 3 : 2)) { const c = $(`.oc[data-k="${O.y}"]`); if (c) c.classList.add('hint'); }
    LZ.play([nm(O.x)].concat(prompt()));
  }
}
LZ.register('odd', {
  start(first) { if (!built) build(); O = null; round(first); },
  resize() { layout(); },
});
})();
