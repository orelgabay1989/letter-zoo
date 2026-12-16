/* הַשֵּׁם שֶׁלִּי - id "name": build the child's own name from letter tiles. */
(() => {
const LZ = window.LZ, $ = s => document.querySelector('#name ' + s), $$ = s => [...document.querySelectorAll('#name ' + s)];
let N = null, built = false;
const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

// The name's letters (as written) + 2 distractors that share no key with the name
// (one look-alike when there is one), shuffled.
function makeTiles(letters) {
  const keys = new Set(letters.map(l => l.key));
  const tiles = letters.map((l, i) => ({ id: i, ch: l.ch, key: l.key }));
  const look = [...new Set([...keys].flatMap(k => LZ.look(k)))].filter(k => !keys.has(k));
  const used = new Set(keys), extra = [];
  if (look.length) { const k = LZ.pick(look); extra.push(k); used.add(k); }
  const rest = LZ.shuffle(LZ.ORDER.filter(k => !used.has(k)));
  while (extra.length < 2 && rest.length) extra.push(rest.pop());
  extra.forEach((k, j) => tiles.push({ id: letters.length + j, ch: LZ.BY[k].ch, key: k }));
  return LZ.shuffle(tiles);
}

function build() {
  built = true;
  const sec = document.getElementById('name');
  sec.innerHTML = `<div class="ask"><button class="btn again" data-again>${SPK}שׁוּב</button></div><div id="nmBody"></div>`;
  sec.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !sec.contains(b)) return;
    if (b.dataset.again !== undefined) { if (N && !N.lock) LZ.play(['q_' + N.L[N.i].key]); return; }
    if (b.dataset.save !== undefined) {
      LZ.setKidName($('.nmin').value);
      if (LZ.nameLetters().length) round(true); else $('.nmin').focus();
      return;
    }
    if (b.classList.contains('nt')) tap(b);
  });
  sec.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('nmin')) { const s = $('[data-save]'); if (s) s.click(); } });
}

function empty() {
  N = null;
  $('.ask').hidden = true;
  $('#nmBody').innerHTML = `<div class="nmempty"><div class="nmico">📛</div><p>כתבו כאן את השם שלו:</p><input class="nmin" type="text" maxlength="24" autocomplete="off" aria-label="השם"><button class="btn" data-save>שמירה</button></div>`;
}

function round(first) {
  const L = LZ.nameLetters();
  if (!L.length) { empty(); return; }
  $('.ask').hidden = false;
  N = { L, i: 0, wrong: 0, lock: false, used: new Set(), tiles: makeTiles(L) };
  $('#nmBody').innerHTML = `<div id="nmSlots" aria-label="השם"></div><div id="nmTiles"></div>`;
  $('#nmSlots').innerHTML = L.map((l, i) => `<div class="ns" data-i="${i}"><span class="ltr">${l.ch}</span></div>`).join('');
  $('#nmTiles').innerHTML = N.tiles.map(t => `<button class="btn choice nt" data-id="${t.id}" aria-label="${LZ.BY[t.key].name}"><span class="ltr">${t.ch}</span></button>`).join('');
  paintSlots(); layout();
  const r = N;
  LZ.later(() => { if (N === r && !r.lock && r.i === 0) LZ.play((first ? ['p_name'] : []).concat('q_' + r.L[0].key)); }, 300);
}

function paintSlots() {
  $$('.ns').forEach((s, i) => { s.classList.toggle('full', i < N.i); s.classList.toggle('cur', !N.lock && i === N.i); });
}

function fitTiles(n, W, H, gap) {
  let best = 0, cols = 1;
  for (let c = 1; c <= n; c++) {
    const r = Math.ceil(n / c), s = Math.min((W - gap * (c - 1)) / c, (H - gap * (r - 1)) / r);
    if (s > best + 0.5) { best = s; cols = c; }
  }
  return { s: best, cols };
}
// Slots first (1 or 2 rows, biggest size that still leaves >= 76px tiles), then the tiles in what is left.
function layout() {
  const body = $('#nmBody'), sl = $('#nmSlots'), tl = $('#nmTiles');
  if (!N || !body || !sl || !tl) return;
  const W = body.clientWidth, H = body.clientHeight;
  if (!W || !H) return;
  const gap = Math.max(8, Math.min(18, Math.round(Math.min(W, H) * .03))), sg = Math.max(4, Math.round(gap / 2));
  const n = N.L.length, nt = N.tiles.length;
  const plan = (ss, maxRows = 2) => {
    const per1 = Math.max(1, Math.floor((W + sg) / (ss + sg)));
    const rows = Math.ceil(n / per1);
    if (rows > maxRows) return null;
    const perRow = Math.ceil(n / rows), sH = rows * ss + (rows - 1) * sg;
    return { ss, perRow, t: fitTiles(nt, W, H - sH - gap, gap) };
  };
  let pick = null;
  // a name reads best on one line: keep it on one row while the letters stay big enough
  for (let ss = 110; ss >= 56 && !pick; ss -= 4) { const p = plan(ss, 1); if (p && p.t.s >= 76) pick = p; }
  for (let ss = 110; ss >= 28 && !(pick && pick.t.s >= 76); ss -= 4) {
    const p = plan(ss);
    if (p && (!pick || p.t.s >= 76)) pick = p;
    if (p && p.t.s >= 76) break;
  }
  if (!pick) pick = plan(28) || { ss: 24, perRow: Math.ceil(n / 2), t: fitTiles(nt, W, H - 2 * 24 - sg - gap, gap) };
  const ts = Math.max(72, Math.min(190, Math.floor(pick.t.s)));
  const setSlots = ss => { body.style.setProperty('--ss', ss + 'px'); sl.style.width = (pick.perRow * ss + (pick.perRow - 1) * sg) + 'px'; };
  body.style.setProperty('--sg', sg + 'px'); body.style.setProperty('--ts', ts + 'px');
  body.style.setProperty('--tg', gap + 'px'); body.style.setProperty('--mid', gap + 'px');
  setSlots(pick.ss);
  tl.style.width = (pick.t.cols * ts + (pick.t.cols - 1) * gap) + 'px';
  // measure the section: if it still overflows, shrink the slots a bit more
  const sec = document.getElementById('name');
  let ss = pick.ss, g = 0;
  while (sec.scrollHeight > sec.clientHeight + 2 && g++ < 14 && ss > 24) setSlots(ss -= 4);
}

function tap(b) {
  if (!N || N.lock) return;
  const t = N.tiles.find(x => x.id === +b.dataset.id);
  if (!t || N.used.has(t.id)) return;
  const slot = N.L[N.i];
  if (t.key === slot.key) { // נ and ן are both nun: either form fills the slot (the slot keeps its own form)
    N.used.add(t.id); b.classList.remove('hint', 'shake'); b.classList.add('gone');
    $$('.nt').forEach(c => c.classList.remove('hint'));
    N.i++; N.wrong = 0;
    if (N.i < N.L.length) { paintSlots(); LZ.play(['n_' + slot.key, 'q_' + N.L[N.i].key]); }
    else finish(slot);
  } else {
    N.wrong++;
    b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    if (N.wrong >= 2) {
      const r = N.tiles.find(x => !N.used.has(x.id) && x.key === slot.key);
      const el = r && $(`.nt[data-id="${r.id}"]`); if (el) el.classList.add('hint');
    }
    LZ.play(['n_' + t.key, 'q_' + slot.key]);
  }
}

function finish(last) {
  N.lock = true; paintSlots();
  $$('.ns').forEach(s => s.classList.add('lit'));
  LZ.confetti(24);
  LZ.play(['n_' + last.key, 'p_namedone', LZ.pick(LZ.PRAISE)]);
  const r = N;
  LZ.later(() => { if (N === r) LZ.afterRound(round, false); }, 4200);
}

LZ.register('name', {
  start(first) { if (!built) build(); N = null; round(first); },
  resize() { layout(); },
});
if (typeof module !== 'undefined') module.exports = { makeTiles };
})();
