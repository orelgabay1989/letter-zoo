/* זיכרון: turn two cards, find a letter with its animal / a digit with its dots */
(() => {
  const { $, $$, BY, NBY, NORDER, PRAISE, play, later, save, shuffle, pick, confetti, afterRound, sc, nsc } = LZ;
  const root = $('#memory');
  const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  root.innerHTML = `<div class="ask"><button class="btn again" data-again>${SPK}שׁוּב</button><div class="card kind" role="group" aria-label="מה כתוב על הקלפים"><button data-kind="ltr" aria-label="אותיות">אבג</button><button data-kind="num" aria-label="מספרים">123</button></div></div><div id="mgrid"><div id="mboard"></div></div>`;
  const board = $('#mboard'), grid = $('#mgrid');
  const CLIP = { ltr: 'n_', ani: 'w_', dig: 'n_', dot: 'c_' };
  const DICE = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9], 7: [1, 3, 4, 5, 6, 7, 9], 8: [1, 2, 3, 4, 6, 7, 8, 9], 9: [1, 2, 3, 4, 5, 6, 7, 8, 9] };
  const D10 = [[1, 1], [1, 2], [1, 3], [2, 1], [2, 3], [3, 1], [3, 3], [4, 1], [4, 2], [4, 3]];
  let M = null;

  const isNum = () => LZ.S.memKind === 'num';
  const promptId = () => (isNum() ? 'p_memnum' : 'p_memory');
  const clipOf = c => CLIP[c.type] + c.k;
  // rough clip length, used only for fallback timers
  const dur = c => (c.type === 'dot' ? 1500 + (NORDER.indexOf(c.k) + 1) * 870 : 2800);

  function paintKind() { $$('#memory .kind button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === (isNum() ? 'num' : 'ltr')))); }

  function faceHtml(c) {
    if (c.type === 'ltr') return `<span class="ltr">${BY[c.k].ch}</span>`;
    if (c.type === 'ani') return `<span class="emo">${BY[c.k].emoji}</span>`;
    if (c.type === 'dig') { const ch = NBY[c.k].ch; return `<span class="ltr dig${ch.length > 1 ? ' two' : ''}">${ch}</span>`; }
    const n = NORDER.indexOf(c.k) + 1;
    const pos = n === 10 ? D10 : DICE[n].map(p => [Math.ceil(p / 3), (p - 1) % 3 + 1]);
    return `<span class="dice${n === 10 ? ' d10' : ''}">${pos.map(p => `<i style="grid-area:${p[0]}/${p[1]}"></i>`).join('')}</span>`;
  }
  function nameOf(c) {
    if (c.type === 'ltr') return BY[c.k].name;
    if (c.type === 'ani') return BY[c.k].animal;
    return NBY[c.k].name + (c.type === 'dot' ? ' נקודות' : '');
  }

  function chooseKeys(num) {
    const pool = num ? LZ.S.nums.slice() : [...new Set(LZ.S.active.concat(LZ.S.earned))];
    const score = num ? nsc : sc;
    const want = (num ? LZ.S.nums.length : LZ.S.active.length) < 6 ? 3 : 4;
    // least known first, with some randomness
    return pool.map(k => [score(k) + Math.random() * 2.5, k]).sort((a, b) => a[0] - b[0]).slice(0, Math.min(want, pool.length)).map(x => x[1]);
  }

  function round(first) {
    const num = isNum();
    const keys = chooseKeys(num);
    const raw = [];
    keys.forEach(k => { raw.push({ k, type: num ? 'dig' : 'ltr' }, { k, type: num ? 'dot' : 'ani' }); });
    const cards = shuffle(raw);
    cards.forEach((c, i) => { c.i = i; c.up = false; c.done = false; });
    M = { num, cards, pairs: keys.length, found: 0, open: [], pending: null, ending: false };
    board.innerHTML = cards.map(c => `<button class="mcard" data-i="${c.i}" aria-label="קלף הפוך"><span class="mi"><span class="mf mback"></span><span class="mf mfront">${faceHtml(c)}</span></span></button>`).join('');
    paintKind(); fit();
    later(fit, 120);
    if (first) later(() => play([promptId()]), 300);
  }

  // card size from the measured free space: try every column count, keep the biggest card that fits
  function fit() {
    if (!M) return;
    const W = grid.clientWidth, H = grid.clientHeight, n = M.cards.length;
    if (!W || !H) return;
    const g = 12, R = 1.1;
    let best = { s: 0, cols: 2 };
    for (let cols = 2; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const s = Math.min((W - g * (cols - 1)) / cols, ((H - g * (rows - 1)) / rows) / R);
      if (s > best.s) best = { s, cols };
    }
    const cw = Math.floor(Math.min(best.s, 170));
    board.style.setProperty('--cols', best.cols);
    board.style.setProperty('--cw', cw + 'px');
    board.style.setProperty('--chh', Math.floor(cw * R) + 'px');
  }

  function setUp(c, up) {
    c.up = up;
    const el = board.children[c.i]; if (!el) return;
    el.classList.toggle('up', up);
    el.setAttribute('aria-label', up ? nameOf(c) : 'קלף הפוך');
  }
  function turnBack(p) {
    if (!M || M.pending !== p) return;
    M.pending = null;
    p.cards.forEach(c => { setUp(c, false); const el = board.children[c.i]; if (el) el.classList.remove('bad'); });
    M.open = [];
  }

  function tap(el) {
    const m = M; if (!m || m.ending) return;
    const c = m.cards[+el.dataset.i]; if (!c) return;
    if (c.done || c.up) { play([clipOf(c)]); return; } // already showing: just say it again
    if (m.pending) turnBack(m.pending);               // a third card turns the waiting pair back at once
    setUp(c, true); m.open.push(c);
    if (m.open.length === 1) { play([clipOf(c)]); return; }
    const [a, b] = m.open;
    if (a.k === b.k) {
      m.open = [];
      [a, b].forEach(x => { x.done = true; board.children[x.i].classList.add('done'); });
      m.found++;
      if (m.found < m.pairs) { play([clipOf(c), pick(PRAISE)]); return; }
      m.ending = true; confetti(16);
      let went = false;
      const go = () => { if (went || M !== m) return; went = true; afterRound(round, m.num); };
      play([clipOf(c), pick(PRAISE)], go);
      later(go, dur(c) + 2800);
    } else {
      const p = m.pending = { cards: [a, b] };
      p.cards.forEach(x => { const e = board.children[x.i]; e.classList.remove('bad'); void e.offsetWidth; e.classList.add('bad'); });
      play([clipOf(c)], () => later(() => turnBack(p), 600));
      later(() => turnBack(p), dur(c) + 1100); // never depends on the clip finishing
    }
  }

  root.addEventListener('click', e => {
    const card = e.target.closest('.mcard');
    if (card) { tap(card); return; }
    if (!M || M.ending) return;
    if (e.target.closest('[data-again]')) { play([promptId()]); return; }
    const k = e.target.closest('[data-kind]');
    if (!k) return;
    if (k.dataset.kind === (isNum() ? 'num' : 'ltr')) { play([promptId()]); return; }
    LZ.S.memKind = k.dataset.kind; save(); LZ.stop(); round(false);
    later(() => play([promptId()]), 300);
  });

  LZ.register('memory', {
    start(first) { round(first); },
    resize() { fit(); },
  });
})();
