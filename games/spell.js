/* בְּנֵה מִלָּה - id "spell": a picture + empty letter slots; tap the letter tiles in order to spell the word. */
(() => {
const LZ = window.LZ, $ = s => document.querySelector('#spell ' + s), $$ = s => [...document.querySelectorAll('#spell ' + s)];
let P = null, built = false;
const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const plain = s => String(s || '').replace(/[\u0591-\u05C7]/g, '');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lvlOf = () => { const l = LZ.S && LZ.S.level; return l === 1 || l === 3 ? l : 2; };
const DISTRACT = { 1: 2, 2: 3, 3: 4 };

// word -> [{ch,key}] (letters as written, final forms kept)
function lettersOf(w) {
  const s = w.w || plain(w.n);
  return [...s].map(ch => ({ ch, key: LZ.keyOf(ch) })).filter(l => l.key);
}
// clip ids for a letter as written
const nameClip = l => (LZ.FINAL && LZ.FINAL[l.ch] ? 'f_' : 'n_') + l.key;
const askClip = l => (LZ.FINAL && LZ.FINAL[l.ch] ? 'qf_' : 'q_') + l.key;

// Pick a word for the level (see contract section 5), skipping the recently seen keys.
function pickWord(words, level, seen, rnd) {
  rnd = rnd || Math.random; seen = seen || [];
  if (!Array.isArray(words) || !words.length) return null;
  const by = l => words.filter(w => w.lvl === l);
  const l = level === 1 || level === 3 ? level : 2;
  const want = l === 1 ? 1 : (rnd() < .75 ? l : l - 1);
  let pool = by(want);
  const fresh = p => p.filter(w => !seen.includes(w.k));
  let f = fresh(pool);
  if (!f.length) f = fresh(by(l));
  if (!f.length) f = fresh(words.filter(w => Math.abs(w.lvl - l) <= 1));
  if (!f.length) f = fresh(words);
  if (!f.length) f = pool.length ? pool : words;
  return f[Math.floor(rnd() * f.length) % f.length];
}

// The word's letters as written + distractors (2/3/4 by level) that share no key with the word and
// don't sound like any of its letters (nor look like one, below level 3); at level 3 one shape look-alike may be among them. Shuffled.
function makeTiles(letters, level) {
  const keys = new Set(letters.map(l => l.key));
  const bad = new Set(keys);
  keys.forEach(k => (LZ.sound(k) || []).forEach(s => bad.add(s)));
  // below level 3 no extra tile LOOKS like a letter of the word either (ג/נ, ד/ר...): at level 1 he copies the shapes
  if (level < 3) keys.forEach(k => (LZ.look(k) || []).forEach(s => bad.add(s)));
  const cand = LZ.ORDER.filter(k => !bad.has(k) && !(LZ.sound(k) || []).some(s => keys.has(s)));
  const want = DISTRACT[level] || 3;
  const extra = [], used = new Set();
  if (level === 3) {
    const look = [...new Set([...keys].flatMap(k => LZ.look(k) || []))].filter(k => cand.includes(k));
    if (look.length) { const k = LZ.pick(look); extra.push(k); used.add(k); }
  }
  const rest = LZ.shuffle(cand.filter(k => !used.has(k)));
  while (extra.length < want && rest.length) extra.push(rest.pop());
  const tiles = letters.map((l, i) => ({ id: i, ch: l.ch, key: l.key }));
  extra.forEach((k, j) => tiles.push({ id: letters.length + j, ch: LZ.BY[k].ch, key: k }));
  return LZ.shuffle(tiles);
}

function build() {
  built = true;
  const sec = document.getElementById('spell');
  sec.innerHTML = `<div class="ask"><button class="btn again" data-again>${SPK}שׁוּב</button></div><div id="spBody"></div>`;
  sec.addEventListener('click', e => {
    const pic = e.target.closest('#spPic');
    if (pic && sec.contains(pic)) { if (P && !P.lock) say(); return; } // locked while the end-of-word chain plays
    const b = e.target.closest('button'); if (!b || !sec.contains(b)) return;
    if (b.dataset.again !== undefined) { if (P && !P.lock) say(); return; }
    if (b.classList.contains('st')) tap(b);
  });
}

function msg(t) {
  P = null;
  $('.ask').hidden = true;
  $('#spBody').innerHTML = `<p class="spmsg">${t}</p>`;
}

function round(first) {
  const words = LZ.D && Array.isArray(LZ.D.words) ? LZ.D.words.filter(w => w && w.e && (w.w || w.n)) : [];
  const level = lvlOf();
  if (!Array.isArray(LZ.S.spSeen)) LZ.S.spSeen = [];
  const word = pickWord(words, level, LZ.S.spSeen);
  if (!word) { msg('עוד אין מילים במשחק'); return; }
  const L = lettersOf(word);
  if (!L.length) { msg('עוד אין מילים במשחק'); return; }
  LZ.S.spSeen.push(word.k); LZ.S.spSeen = LZ.S.spSeen.slice(-30); LZ.save();
  $('.ask').hidden = false;
  const my = P = { word, L, level, i: 0, wrong: 0, lock: false, used: new Set(), tiles: makeTiles(L, level), first: !!first };
  $('#spBody').classList.remove('done'); // the answer caption stays hidden until this word is spelled
  $('#spBody').innerHTML =
    `<div id="spPic" role="button" tabindex="0" aria-label="${esc(plain(word.n))}"><span class="emo">${word.e}</span><span id="spCap" class="spcap" aria-live="polite">${esc(word.n)}</span></div>` +
    `<div id="spWork"><div id="spSlots" aria-label="${esc(plain(word.n))}"></div><div id="spTiles"></div></div>`;
  $('#spSlots').innerHTML = L.map((l, i) => `<div class="ss" data-i="${i}"><span class="ltr">${l.ch}</span></div>`).join('');
  $('#spTiles').innerHTML = my.tiles.map(t => `<button class="btn choice st" data-id="${t.id}" aria-label="${LZ.BY[t.key].name}"><span class="ltr">${t.ch}</span></button>`).join('');
  paintSlots(); layout();
  LZ.later(() => { if (P === my && !my.lock && my.i === 0) say(my.first); }, 300);
}

// Say the word (and at level 1-2 ask for the current letter). Optionally prefix the intro clip.
function say(intro) {
  const my = P; if (!my) return;
  const ids = (intro ? ['p_spell'] : []).concat(my.word.c);
  if (my.level < 3 && my.i < my.L.length) ids.push(askClip(my.L[my.i]));
  LZ.play(ids);
}

function paintSlots() {
  $$('.ss').forEach((s, i) => {
    s.classList.toggle('full', i < P.i); s.classList.toggle('cur', !P.lock && i === P.i);
    s.classList.toggle('faint', P.level === 1 && i >= P.i);
  });
}

function fitTiles(n, W, H, gap) {
  let best = 0, cols = 1;
  for (let c = 1; c <= n; c++) {
    const r = Math.ceil(n / c), s = Math.min((W - gap * (c - 1)) / c, (H - gap * (r - 1)) / r);
    if (s > best + 0.5) { best = s; cols = c; }
  }
  return { s: best, cols };
}
// Slots + tiles inside a W x H box. Score = how big the smaller of the two is (tiles count up to 96px, slots a bit
// more than their size, since slots read fine a little smaller); on a tie the smaller slots win, so the two stay balanced.
function fitWork(W, H, n, nt) {
  const gap = Math.max(8, Math.min(18, Math.round(Math.min(W, H) * .03))), sg = Math.max(4, Math.round(gap / 2));
  const plan = (ss, maxRows) => {
    const per1 = Math.max(1, Math.floor((W + sg) / (ss + sg)));
    const rows = Math.ceil(n / per1);
    if (rows > maxRows) return null;
    const perRow = Math.ceil(n / rows), sH = rows * ss + (rows - 1) * sg;
    const t = fitTiles(nt, W, H - sH - gap, gap);
    return { ss, perRow, gap, sg, t, score: Math.min(ss * 1.15, t.s, 96) - (rows > 1 ? 40 : 0) }; // a word reads best on one line (two rows only when one row would be tiny)
  };
  let best = null;
  for (let ss = 100; ss >= 28; ss -= 4) {
    const p = plan(ss, 2);
    if (p && (!best || p.score >= best.score - .01)) if (!best || p.score > best.score + .5 || p.t.s >= best.t.s) best = p;
  }
  return best || { ss: 24, perRow: Math.ceil(n / 2), gap, sg, score: 0, t: fitTiles(nt, W, H - 2 * 24 - sg - gap, gap) };
}

function layout() {
  const body = $('#spBody'), sl = $('#spSlots'), tl = $('#spTiles'), pic = $('#spPic'), work = $('#spWork');
  if (!P || !body || !sl || !tl || !pic || !work) return;
  const W = body.clientWidth, H = body.clientHeight;
  if (!W || !H) return;
  const wide = W > 1.5 * H;
  body.classList.toggle('wide', wide);
  const gap = Math.max(8, Math.min(20, Math.round(Math.min(W, H) * .035)));
  const n = P.L.length, nt = P.tiles.length;
  const capH = p => Math.round(Math.max(26, Math.min(46, p * .3)));
  let pSize, pick, workW, workH;
  const solve = p => {
    if (wide) { workW = W - p - gap; workH = H; } else { workW = W; workH = H - p - capH(p) - gap; }
    return fitWork(workW, workH, n, nt);
  };
  const pMax = wide ? Math.min(H - capH(H) - 4, W * .34, 260) : Math.min(W * .62, H * .38, 260);
  // the biggest picture that costs the letters nothing (shrink it only while that makes slots/tiles bigger)
  pSize = Math.max(64, Math.floor(pMax)); pick = solve(pSize);
  const pMin = wide ? 64 : Math.max(64, Math.min(pSize, Math.round(H * .18))); // upright, the picture keeps a good size
  for (let p = pSize - 8; p >= pMin; p -= 8) { const k = solve(p); if (k.score > pick.score + 1) { pSize = p; pick = k; } }
  const apply = (p, k, sc) => {
    const ss = Math.max(24, k.ss - sc), ts = Math.max(56, Math.min(180, Math.floor(k.t.s)));
    const ch = capH(p);
    body.style.setProperty('--capfs', Math.floor(Math.min(ch * .78, (wide ? Math.max(p, 90) : W * .92) / (n * .62 + .3))) + 'px');
    body.style.setProperty('--pic', p + 'px'); body.style.setProperty('--cap', ch + 'px');
    body.style.setProperty('--gap', gap + 'px');
    body.style.setProperty('--ss', ss + 'px'); body.style.setProperty('--sg', k.sg + 'px');
    body.style.setProperty('--ts', ts + 'px'); body.style.setProperty('--tg', k.gap + 'px');
    body.style.setProperty('--mid', k.gap + 'px');
    const slotsW = k.perRow * ss + (k.perRow - 1) * k.sg, tilesW = k.t.cols * ts + (k.t.cols - 1) * k.gap;
    sl.style.width = slotsW + 'px'; tl.style.width = tilesW + 'px';
    // side by side: the letters take only the width they need, so picture and letters sit together in the middle
    work.style.width = wide ? Math.min(W - p - gap, Math.max(slotsW, tilesW)) + 'px' : '100%';
  };
  apply(pSize, pick, 0);
  // measure the section: if it still overflows, shrink picture, then slots
  const sec = document.getElementById('spell');
  let g = 0, sc = 0;
  while (sec.scrollHeight > sec.clientHeight + 2 && g++ < 20) {
    if (pSize > 64) { pSize = Math.max(64, pSize - 8); pick = solve(pSize); }
    else sc += 4;
    apply(pSize, pick, sc);
  }
}

function tap(b) {
  const my = P; if (!my || my.lock) return;
  const t = my.tiles.find(x => x.id === +b.dataset.id);
  if (!t || my.used.has(t.id)) return;
  const slot = my.L[my.i], tileL = { ch: t.ch, key: t.key };
  if (t.key === slot.key) { // נ and ן both fill a nun slot (the slot keeps its own written form)
    my.used.add(t.id); b.classList.remove('hint', 'shake'); b.classList.add('gone');
    $$('.st').forEach(c => c.classList.remove('hint'));
    my.i++; my.wrong = 0;
    if (my.i < my.L.length) {
      paintSlots();
      LZ.play([nameClip(tileL)].concat(my.level < 3 ? [askClip(my.L[my.i])] : []));
    } else finish(tileL);
  } else {
    my.wrong++;
    b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    if (my.wrong >= 2) {
      const r = my.tiles.find(x => !my.used.has(x.id) && x.key === slot.key);
      const el = r && $(`.st[data-id="${r.id}"]`); if (el) el.classList.add('hint');
    }
    LZ.play([nameClip(tileL)].concat(my.level < 3 ? [askClip(slot)] : [my.word.c]));
  }
}

function finish(last) {
  const my = P; my.lock = true; paintSlots();
  $$('.ss').forEach(s => s.classList.add('lit'));
  $('#spBody').classList.add('done');
  LZ.confetti(24);
  // the next word comes when the voice is done (taps are locked, so nothing cuts this chain short)
  LZ.play([nameClip(last), 'p_spelldone', my.word.c, LZ.pick(LZ.PRAISE)], () => { if (P === my) LZ.afterRound(round); });
}

LZ.register('spell', {
  start(first) { if (!built) build(); P = null; round(first); },
  resize() { layout(); },
});
if (typeof module !== 'undefined') module.exports = { makeTiles, pickWord, lettersOf };
})();
