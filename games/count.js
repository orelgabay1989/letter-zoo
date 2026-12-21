/* בּוֹא נִסְפֹּר: tap each animal to count it, then pick the digit that says how many */
(() => {
  const { $, shuffle, pick, play, later, nbump, nsc, pickNum, afterRound, confetti, NBY, NORDER, PRAISE, reduced } = LZ;
  const EMO = ['🐥', '🐞', '🐟', '🐸', '🐰', '🐢', '🦋', '🐝', '🐌', '🦔'];
  const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  let root = null, C = null, lastEmo = '';
  const mead = () => root.querySelector('.mead');
  const animals = () => [...root.querySelectorAll('.an')];

  function build() {
    root = $('#count');
    root.innerHTML = `<div class="ask"><button class="btn again" data-again aria-label="שוב">${SPK}<span>שׁוּב</span></button><div class="cards" hidden></div></div><div class="mead"></div>`;
    root.addEventListener('click', e => {
      if (!C) return;
      const a = e.target.closest('.an'), c = e.target.closest('.ac'), r = e.target.closest('[data-again]');
      if (a) tapAnimal(a); else if (c) tapCard(c); else if (r) replay();
    });
  }

  function round(first) {
    const key = pickNum(), n = NORDER.indexOf(key) + 1;
    let emo; do emo = pick(EMO); while (emo === lastEmo && EMO.length > 1);
    lastEmo = emo;
    const perm = shuffle([...Array(n).keys()]);
    C = { key, n, emo, cnt: 0, wrong: 0, phase: 'count', ending: false, perm, rnd: Array.from({ length: 200 }, Math.random), jx: perm.map(() => Math.random() * 2 - 1), jy: perm.map(() => Math.random() * 2 - 1) };
    root.querySelector('.ask').classList.remove('ans');
    const cards = root.querySelector('.cards'); cards.hidden = true; cards.innerHTML = '';
    mead().innerHTML = Array.from({ length: n }, (_, i) => `<button class="an" data-i="${i}" aria-label="חיה"><span class="em emo">${emo}</span><span class="bd"></span></button>`).join('');
    layout();
    later(() => play(['p_count']), 300); // every round: he cannot read, so the voice always says what to do
  }

  // Animals take evenly spread cells of a grid that is as coarse as it needs to be, with jitter inside the cell, so none overlap.
  function layout() {
    if (!C || !root) return;
    const m = mead(), W = m.clientWidth, H = m.clientHeight;
    if (!W || !H) return;
    const els = animals(), n = els.length;
    let bs = 160, cols = 1, rows = 1;
    for (; bs > 56; bs -= 4) {
      cols = Math.floor(W / (bs * 1.08)); rows = Math.floor(H / (bs * 1.08));
      if (cols * rows >= n) break;
    }
    cols = Math.max(1, cols); rows = Math.max(1, rows);
    const cap = cols * rows, cw = W / cols, ch = H / rows;
    const jx = Math.max(0, (cw - bs) / 2 - 2), jy = Math.max(0, (ch - bs) / 2 - 2);
    m.style.setProperty('--bs', bs + 'px');
    // random distinct cells, fixed for the round (same order on every re-fit), so they scatter over the whole meadow
    const cells = [...Array(cap).keys()].sort((a, b) => C.rnd[a % 200] - C.rnd[b % 200]);
    els.forEach((el, i) => {
      const cell = cells[i % cap], c = cell % cols, r = Math.floor(cell / cols);
      el.style.left = Math.round((c + .5) * cw + C.jx[i] * jx) + 'px';
      el.style.top = Math.round((r + .5) * ch + C.jy[i] * jy) + 'px';
    });
  }

  function anim(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  function tapAnimal(a) {
    if (C.phase !== 'count' || C.ending) return;
    if (a.classList.contains('done')) { anim(a, 'wig'); return; }
    C.cnt++;
    const hard = LZ.level() === 3; // level 3: he counts alone, so a check mark instead of the number and no voice
    a.classList.add('done'); a.querySelector('.bd').textContent = hard ? '✓' : C.cnt;
    a.setAttribute('aria-label', hard ? 'חיה' : 'חיה ' + C.cnt);
    if (!reduced.matches) anim(a, 'hop');
    if (!hard) play(['k_n' + C.cnt]);
    if (C.cnt === C.n) { C.phase = 'wait'; const c = C; later(() => { if (C === c) showCards(); }, 1300); }
  }

  function showCards() {
    const N = C.n, vals = [];
    if (LZ.level() === 3) { // 4 cards: the 3 wrong ones are the nearest numbers to N
      for (let d = 1; d <= 9 && vals.length < 3; d++) [N - d, N + d].forEach(v => { if (v >= 1 && v <= 10 && vals.length < 3) vals.push(v); });
    } else if (nsc(C.key) >= 3) [N - 1, N + 1, N - 2, N + 2].forEach(v => { if (v >= 1 && v <= 10 && vals.length < 2) vals.push(v); });
    else shuffle([...Array(10).keys()].map(i => i + 1).filter(v => v !== N)).slice(0, 2).forEach(v => vals.push(v));
    const cards = root.querySelector('.cards');
    cards.innerHTML = shuffle([N, ...vals]).map(v => `<button class="btn ac" data-v="${v}" aria-label="${NBY['n' + v].name}"><span class="ltr">${NBY['n' + v].ch}</span></button>`).join('');
    cards.hidden = false;
    root.querySelector('.ask').classList.add('ans');
    C.phase = 'ask';
    layout();
    play(['p_howmany']);
  }

  function tapCard(c) {
    if (C.phase !== 'ask' || C.ending) return;
    const v = +c.dataset.v;
    if (v === C.n) return win(c);
    if (!c.classList.contains('no')) { C.wrong++; if (C.wrong === 1) nbump(C.key, -1); }
    c.classList.add('no'); anim(c, 'shake');
    if (C.wrong >= (LZ.level() === 3 ? 3 : 2)) { const r = root.querySelector('.ac[data-v="' + C.n + '"]'); if (r) r.classList.add('hint'); }
    play(['n_n' + v, 'q_' + C.key]);
  }

  function win(card) {
    C.ending = true;
    const c = C, n = C.n, step = 870;
    root.querySelectorAll('.ac').forEach(x => x.classList.remove('hint'));
    card.classList.add('yes');
    nbump(C.key, C.wrong ? 0 : 1);
    play(['c_' + C.key]);
    animals().forEach((el, i) => later(() => { if (C === c) { animals().forEach(x => x.classList.remove('lit')); el.classList.add('lit'); } }, 120 + i * step));
    later(() => {
      if (C !== c) return;
      confetti(16); play([pick(PRAISE)]);
      later(() => { if (C === c) afterRound(round, true); }, 1900);
    }, 120 + n * step + 300);
  }

  function replay() {
    if (C.ending || C.phase === 'wait') return;
    play([C.phase === 'count' ? 'p_count' : 'p_howmany']);
  }

  LZ.register('count', {
    start(first) { if (!root) build(); round(first); },
    resize() { layout(); },
  });
})();
