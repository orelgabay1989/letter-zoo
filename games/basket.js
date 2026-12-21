/* תָּשִׂים בַּסַּל: hear and see a number, put exactly that many fruits into the basket, then press the green check */
(() => {
  const { $, shuffle, pick, play, later, nbump, nsc, pickNum, afterRound, confetti, NBY, NORDER, PRAISE, reduced } = LZ;
  const EMO = ['🍎', '🍌', '🍓', '🍊', '🍐', '🥕', '🍋', '🥝'];
  const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const CHK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em"><path d="M4.5 12.8l5 5L19.5 6.8"/></svg>';
  let root = null, C = null, lastEmo = '';
  const pile = () => root.querySelector('.pile');
  const bin = () => root.querySelector('.bin');

  function build() {
    root = $('#basket');
    root.innerHTML = `<div class="ask"><button class="btn again" data-again aria-label="שוב">${SPK}<span>שׁוּב</span></button><button class="card dg" data-again aria-label="מספר"><span class="ltr"></span></button><div class="hintd" hidden></div></div><div class="pile"></div><div class="bottom"><div class="bin"></div><button class="btn chk" data-check aria-label="סיימתי">${CHK}</button></div>`;
    root.addEventListener('click', e => {
      if (!C) return;
      const f = e.target.closest('.fr'), k = e.target.closest('[data-check]'), r = e.target.closest('[data-again]');
      if (f) tapFruit(f); else if (k) check(); else if (r) replay();
    });
  }

  function round(first) {
    const key = pickNum(), N = NORDER.indexOf(key) + 1;
    let emo; do emo = pick(EMO); while (emo === lastEmo && EMO.length > 1);
    lastEmo = emo;
    const hard = LZ.level() === 3; // level 3: 4-5 spare fruit, no voice counting, no number said after the first round
    const n = hard ? Math.min(15, N + 4 + (Math.random() < .5 ? 1 : 0)) : Math.min(12, N + (nsc(key) <= 1 ? 2 : 3 + (Math.random() < .5 ? 1 : 0)));
    C = { key, N, n, emo, hard, order: [], wrong: 0, ending: false, rnd: Array.from({ length: 64 }, Math.random), jx: Array.from({ length: n }, () => Math.random() * 2 - 1), jy: Array.from({ length: n }, () => Math.random() * 2 - 1) };
    const d = root.querySelector('.dg');
    d.querySelector('.ltr').textContent = NBY[key].ch; d.setAttribute('aria-label', NBY[key].name);
    const h = root.querySelector('.hintd'); h.hidden = true; h.innerHTML = '';
    render();
    if (!hard || first) later(() => play(first ? ['b_' + key, 'p_basketgo'] : ['b_' + key]), 300);
    else later(() => LZ.boing(d), 300); // no voice: the digit bounces so he looks at it
  }

  const fruit = (i, cls) => `<button class="fr ${cls}" data-i="${i}" aria-label="פרי"><span class="emo">${C.emo}</span></button>`;

  function render(moved) {
    const inb = new Set(C.order);
    pile().innerHTML = Array.from({ length: C.n }, (_, i) => i).filter(i => !inb.has(i)).map(i => fruit(i, 'pf' + (i === moved ? ' pop' : ''))).join('');
    bin().innerHTML = C.order.map(i => fruit(i, 'bf' + (i === moved ? ' pop' : ''))).join('');
    layout();
  }

  // Pile: every fruit owns one random distinct cell of a grid that is as coarse as it can be (fixed per round, so it survives re-fits
  // and a fruit returns to its old spot). Basket: a neat wrapped grid whose size is picked so that all n fruits would fit.
  function layout() {
    if (!C || !root) return;
    const p = pile(), W = p.clientWidth, H = p.clientHeight, n = C.n;
    if (W && H) {
      let bs = 150, cols = 1, rows = 1;
      for (; bs >= 40; bs -= 4) {
        cols = Math.floor(W / (bs * 1.08)); rows = Math.floor(H / (bs * 1.08));
        if (cols * rows >= n) break;
      }
      if (bs < 40) bs = 40;
      cols = Math.max(1, Math.floor(W / (bs * 1.08))); rows = Math.max(1, Math.floor(H / (bs * 1.08)));
      if (cols * rows < n) { cols = Math.min(n, Math.max(cols, Math.ceil(n / rows))); }
      const cap = cols * rows, cw = W / cols, ch = H / rows;
      const jx = Math.max(0, (cw - bs) / 2 - 2), jy = Math.max(0, (ch - bs) / 2 - 2);
      p.style.setProperty('--bs', bs + 'px');
      const cells = [...Array(cap).keys()].sort((a, b) => C.rnd[a % 64] - C.rnd[b % 64] || a - b);
      p.querySelectorAll('.fr').forEach(el => {
        const i = +el.dataset.i, cell = cells[i % cap], c = cell % cols, r = Math.floor(cell / cols);
        el.style.left = Math.round((c + .5) * cw + C.jx[i] * jx) + 'px';
        el.style.top = Math.round((r + .5) * ch + C.jy[i] * jy) + 'px';
      });
    }
    const b = bin(), bw = b.clientWidth - 20, bh = b.clientHeight - 20, g = 4;
    if (bw > 0 && bh > 0) {
      let s = 76;
      for (; s > 28; s -= 2) if (Math.floor((bw + g) / (s + g)) * Math.floor((bh + g) / (s + g)) >= n) break;
      b.style.setProperty('--fs', s + 'px');
    }
  }

  function anim(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  function tapFruit(f) {
    if (C.ending) return;
    const i = +f.dataset.i;
    if (f.classList.contains('pf')) {
      C.order.push(i); render(i); if (!C.hard) play(['k_n' + C.order.length]);
    } else {
      C.order = C.order.filter(x => x !== i); render();
      if (C.order.length > 0 && !C.hard) play(['k_n' + C.order.length]);
    }
  }

  function check() {
    if (C.ending) return;
    const cnt = C.order.length;
    if (cnt === C.N) return win();
    if (cnt > 0) {
      C.wrong++; if (C.wrong === 1) nbump(C.key, -1);
      if (C.wrong >= (C.hard ? 3 : 2)) { const h = root.querySelector('.hintd'); if (h.hidden) { h.innerHTML = `<div class="cnt">${LZ.dots(C.N)}</div>`; h.hidden = false; layout(); } }
    }
    anim(root.querySelector('.chk'), 'shake');
    play([cnt < C.N ? 'p_needmore' : 'p_toomany']);
  }

  function win() {
    C.ending = true;
    const c = C, n = C.N, step = 870;
    root.querySelector('.chk').classList.add('yes');
    nbump(C.key, C.wrong ? 0 : 1);
    play(['c_' + C.key]);
    const els = [...bin().querySelectorAll('.fr')];
    els.forEach((el, i) => later(() => { if (C === c) { els.forEach(x => x.classList.remove('lit')); el.classList.add('lit'); } }, 120 + i * step));
    later(() => {
      if (C !== c) return;
      confetti(16); play([pick(PRAISE)]);
      later(() => { if (C === c) afterRound(round, true); }, 1900);
    }, 120 + n * step + 300);
  }

  function replay() {
    if (C.ending) return;
    play(['b_' + C.key]);
  }

  LZ.register('basket', {
    start(first) { if (!root) build(); root.querySelector('.chk').classList.remove('yes'); round(first); },
    resize() { layout(); },
  });
})();
