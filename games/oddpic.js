/* מה יוצא דופן? - id "oddpic": four pictures (with names), three belong together, find the odd one. */
(() => {
const LZ = window.LZ, $ = s => document.querySelector('#oddpic ' + s), $$ = s => [...document.querySelectorAll('#oddpic ' + s)];
let P = null, built = false, prevId = null;
const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const plain = s => String(s || '').replace(/[\u0591-\u05C7]/g, '');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const D = () => LZ.D.oddpic;

function build() {
  built = true;
  const sec = document.getElementById('oddpic');
  sec.innerHTML = `<div class="ask"><button class="btn again" data-again>${SPK}שׁוּב</button></div><div id="opField"><div id="opGrid"></div></div><p id="opWhy" aria-live="polite"></p>`;
  sec.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !sec.contains(b)) return;
    if (b.dataset.again !== undefined) { if (P && !P.lock) narrate(); return; }
    if (b.classList.contains('opc')) tap(b);
  });
}

// The age level chosen on the home screen sets the rows: up to 5 -> the easy rows only;
// 5-6 -> mostly the middle rows, some easy ones; 6-7 -> mostly the hardest rows, some middle ones.
function pickPuzzle() {
  const S = LZ.S, all = D().puzzles, lv = LZ.level();
  if (!Array.isArray(S.opSeen)) S.opSeen = [];
  const band = lv === 1 ? [1] : [lv - 1, lv];
  const mk = () => all.filter(p => band.includes(p.lvl) && !S.opSeen.includes(p.id) && p.id !== prevId);
  let pool = mk();
  if (!pool.length) { S.opSeen = S.opSeen.slice(-5); pool = mk(); }
  if (!pool.length) pool = all.filter(p => band.includes(p.lvl) && p.id !== prevId);
  if (!pool.length) pool = all.filter(p => p.id !== prevId);
  if (!pool.length) pool = all;
  const top = pool.filter(p => p.lvl === lv);
  return LZ.pick(top.length && Math.random() < .75 ? top : pool);
}

// In a starting-letter row, the first letter of each name (with its niqqud) stands out.
const firstLtr = n => esc(n).replace(/^([\u05D0-\u05EA][\u0591-\u05C7]*)/, '<b class="op1">$1</b>');
function cardHTML(k, rule) {
  const it = D().items[k];
  const pic = it.g ? `<span class="ltr">${esc(it.e)}</span>` : `<span class="emo">${it.e}</span>`;
  return `<button class="btn choice opc" data-k="${k}" aria-label="${esc(plain(it.n))}">${pic}<span class="opn">${rule === 'first' ? firstLtr(it.n) : esc(it.n)}</span></button>`;
}

function round(first) {
  const pz = pickPuzzle();
  prevId = pz.id;
  const keys = LZ.shuffle(pz.items.slice());
  const my = P = { pz, wrong: 0, lock: false };
  $('#opGrid').innerHTML = keys.map(k => cardHTML(k, pz.rule)).join('');
  $('#opWhy').textContent = '';
  layout();
  LZ.later(() => { if (P === my && !my.lock) narrate(); }, first ? 300 : 0);
}

function clearSay() { $$('.opc.say').forEach(c => c.classList.remove('say')); }
// Say each card's name in on-screen order (DOM order in RTL), highlighting it, then the question.
function narrate() {
  const my = P; if (!my) return;
  clearSay();
  const cards = $$('.opc');
  const step = i => {
    if (P !== my || my.lock) { clearSay(); return; }
    if (i >= cards.length) { LZ.play([my.pz.rule === 'first' ? 'p_oddpicltr' : 'p_oddpic']); return; }
    const c = cards[i];
    c.classList.add('say');
    LZ.play(['o_' + c.dataset.k], () => { c.classList.remove('say'); step(i + 1); });
  };
  step(0);
}

// Pick the arrangement (4x1, 2x2, or 1x4 as a last resort) that gives the biggest cards.
function layout() {
  const f = $('#opField'), g = $('#opGrid');
  if (!f || !g) return;
  const n = g.children.length, W = f.clientWidth, H = f.clientHeight;
  if (!n || !W || !H) return;
  const R = 1.25, gap = Math.max(8, Math.min(22, Math.round(Math.min(W, H) * .04)));
  let best = 0, cols = n;
  [n, 2, 1].forEach(c => {
    if (c > n) return;
    const r = Math.ceil(n / c), w = Math.min((W - gap * (c - 1)) / c, (H - gap * (r - 1)) / r / R);
    if (w > best + 0.5) { best = w; cols = c; }
  });
  const w = Math.max(56, Math.min(240, Math.floor(best))), h = Math.round(w * R);
  f.style.setProperty('--ow', w + 'px'); f.style.setProperty('--oh', h + 'px'); f.style.setProperty('--og', gap + 'px');
  g.style.width = (cols * w + (cols - 1) * gap) + 'px';
}

function tap(b) {
  if (!P || P.lock) return;
  const k = b.dataset.k, pz = P.pz;
  clearSay();
  if (k === pz.odd) {
    P.lock = true;
    b.classList.remove('hint', 'shake', 'no'); b.classList.add('yes');
    $$('.opc').forEach(c => { c.classList.remove('hint', 'no', 'shake'); if (c !== b) c.classList.add('grp'); });
    $('#opWhy').textContent = pz.why;
    LZ.confetti(14);
    const S = LZ.S;
    if (!P.wrong) S.opOk = (S.opOk || 0) + 1;
    if (!Array.isArray(S.opSeen)) S.opSeen = [];
    S.opSeen.push(pz.id); S.opSeen = S.opSeen.slice(-40);
    LZ.save();
    LZ.play([LZ.pick(LZ.PRAISE), 'x_' + pz.id], () => LZ.afterRound(round));
  } else {
    P.wrong++;
    b.classList.remove('shake'); void b.offsetWidth; b.classList.add('no', 'shake');
    if (P.wrong >= 2) { const c = $(`.opc[data-k="${pz.odd}"]`); if (c) c.classList.add('hint'); }
    LZ.play(['o_' + k, 'p_oddpicno']);
  }
}
LZ.register('oddpic', {
  start(first) { if (!built) build(); P = null; round(first); },
  resize() { layout(); },
});
})();
