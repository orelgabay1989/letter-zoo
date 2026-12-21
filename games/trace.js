/* צִיּוּר בָּאֶצְבַּע - id "trace": colour a big letter/number with a finger until it is filled. */
(() => {
const LZ = window.LZ, $ = s => document.querySelector('#trace ' + s);
let T = null, built = false, epoch = 0, fontP = null;
const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const kind = () => LZ.S.traceKind === 'num' ? 'num' : 'ltr';
const WIN = .85;
let probe = null;

function build() {
  built = true;
  const sec = document.getElementById('trace');
  sec.innerHTML = `<div class="ask"><button class="btn again" data-again>${SPK}שׁוּב</button><div class="card kind" role="group" aria-label="מה לצייר"><button data-kind="ltr" aria-label="אותיות">אבג</button><button data-kind="num" aria-label="מספרים">123</button></div><button class="btn erase" data-erase aria-label="לנקות">🧽</button></div><div class="trwrap"><canvas class="glyph"></canvas><canvas class="ink"></canvas><span class="cue" aria-hidden="true"></span></div>`;
  probe = document.createElement('i'); probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden;pointer-events:none'; sec.appendChild(probe);
  sec.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !sec.contains(b)) return;
    if (b.dataset.again !== undefined) { if (T && !T.lock) LZ.play([T.say]); return; }
    if (b.dataset.erase !== undefined) { if (T && !T.lock) { clearInk(); } return; }
    if (b.dataset.kind) {
      if (T && T.lock) return;
      if (b.dataset.kind === kind()) { if (T) LZ.play([T.say]); return; }
      LZ.S.traceKind = b.dataset.kind; LZ.save(); round(true);
    }
  });
  const ink = $('.ink');
  ink.addEventListener('pointerdown', down);
  ink.addEventListener('pointermove', move);
  ink.addEventListener('pointerup', up);
  ink.addEventListener('pointercancel', up);
  ink.addEventListener('lostpointercapture', up);
  ink.addEventListener('contextmenu', e => e.preventDefault());
}
function paintKind() { document.querySelectorAll('#trace .kind button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === kind()))); }
// Resolve a CSS variable (which may be a light-dark() expression) to a colour canvas understands.
function col(v) { probe.style.color = ''; probe.style.color = 'var(' + v + ')'; return getComputedStyle(probe).color; }

function round(first) {
  const num = kind() === 'num';
  const f = num || !LZ.finTurn ? null : LZ.finTurn(); // level 3 letters: sometimes trace a final letter (no score change)
  const k = f ? 'fin:' + f.k : num ? LZ.pickNum() : LZ.pickTarget();
  const BY = num ? LZ.NBY : LZ.BY;
  const my = ++epoch;
  T = { k, num, f, say: f ? f.say : 'n_' + k, ch: f ? f.ch : BY[k].ch, lock: false, pts: null, left: null, total: 0, W: 0, H: 0, size: 0, gh: 0, bw: 0, mr: 0, id: null, lx: 0, ly: 0, ready: false };
  LZ.save(); paintKind();
  $('.cue').textContent = num || f || LZ.level() === 3 ? '' : (BY[k].emoji || ''); // no animal cue at 6-7
  const ink = $('.ink'), gl = $('.glyph');
  [ink, gl].forEach(c => { c.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); c.getContext('2d').clearRect(0, 0, c.width, c.height); });
  if (!fontP) fontP = (document.fonts && document.fonts.load ? document.fonts.load('800 200px Rubik') : Promise.resolve()).catch(() => {});
  const t = T;
  fontP.then(() => { if (epoch === my && T === t) layout(true); });
  LZ.later(() => { if (epoch === my && T && !T.lock) LZ.play((first ? [num ? 'p_tracenum' : 'p_trace'] : []).concat(T.say)); }, 300);
}

function fontStr(size) { return `800 ${size}px Rubik, "Arial Hebrew", sans-serif`; }
function glyphPath(ctx, t) { ctx.font = fontStr(t.size); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.direction = 'ltr'; }

// Size the glyph, render it, sample the coverage points. force = new round (reset ink); otherwise only if the box changed.
function layout(force) {
  if (!T) return;
  const wrap = $('.trwrap'), W = wrap.clientWidth, H = wrap.clientHeight;
  if (!W || !H) return;
  if (!force && T.ready && W === T.W && H === T.H) return;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const ink = $('.ink'), gl = $('.glyph');
  [ink, gl].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
  const m = gl.getContext('2d');
  // reference size: a tall letter ("ל") is 80% of the box height; the glyph itself must also fit the width and height
  glyphPath(m, { size: 200 }); // measure with the same direction/alignment used to draw (the page is RTL)
  const ref = m.measureText('ל'), refH = (ref.actualBoundingBoxAscent + ref.actualBoundingBoxDescent) || 150;
  let size = 200 * (.8 * H) / refH;
  m.font = fontStr(size);
  let mt = m.measureText(T.ch);
  let w = mt.actualBoundingBoxLeft + mt.actualBoundingBoxRight, h = mt.actualBoundingBoxAscent + mt.actualBoundingBoxDescent;
  if (!w || !h) { w = size * .6 * T.ch.length; h = size * .75; }
  const sc = Math.min(1, .86 * W / w, .86 * H / h);
  size = Math.max(20, Math.min(900, size * sc));
  m.font = fontStr(size);
  mt = m.measureText(T.ch);
  const aL = mt.actualBoundingBoxLeft, aR = mt.actualBoundingBoxRight, aA = mt.actualBoundingBoxAscent, aD = mt.actualBoundingBoxDescent;
  w = (aL + aR) || w * sc; h = (aA + aD) || h * sc;
  T.W = W; T.H = H; T.size = size; T.gh = h;
  T.x = (W - w) / 2 + aL; T.y = (H - h) / 2 + aA;
  T.bw = Math.max(30, .16 * h);       // visible brush width
  T.mr = T.bw * .62;                  // marking radius: slightly more than the brush radius (forgives the round edge)
  // offscreen render at CSS-pixel scale, sample inside points
  const off = document.createElement('canvas'); off.width = Math.ceil(W); off.height = Math.ceil(H);
  const o = off.getContext('2d', { willReadFrequently: true });
  glyphPath(o, T); o.fillStyle = '#000'; o.fillText(T.ch, T.x, T.y);
  const data = o.getImageData(0, 0, off.width, off.height).data, step = Math.max(3, h / 40), pts = [];
  for (let y = step / 2; y < off.height; y += step) for (let x = step / 2; x < off.width; x += step) {
    if (data[((y | 0) * off.width + (x | 0)) * 4 + 3] > 128) pts.push(x, y);
  }
  T.pts = pts; T.total = pts.length / 2;
  T.left = new Uint8Array(T.total).fill(1); T.nleft = T.total;
  T.ready = true; T.id = null;
  paintGlyph(T.lock);
  ink.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  if (T.lock) {} // ink stays cleared after a win
}
function paintGlyph(solid) {
  const gl = $('.glyph'), c = gl.getContext('2d'), dpr = gl.width / T.W;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, T.W, T.H);
  glyphPath(c, T); c.lineJoin = 'round';
  if (solid) { c.fillStyle = col('--okline'); c.fillText(T.ch, T.x, T.y); return; }
  c.globalAlpha = .22; c.fillStyle = col('--acc'); c.fillText(T.ch, T.x, T.y); c.globalAlpha = 1;
  c.setLineDash([Math.max(8, T.gh / 28), Math.max(8, T.gh / 28)]); c.lineWidth = Math.max(3, T.gh / 60);
  c.strokeStyle = col('--soft'); c.strokeText(T.ch, T.x, T.y); c.setLineDash([]);
}
function clearInk() {
  if (!T || !T.ready) return;
  const ink = $('.ink'), c = ink.getContext('2d');
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, ink.width, ink.height); c.restore();
  T.left.fill(1); T.nleft = T.total; T.id = null;
}

// ----- drawing -----
function pos(e) { const r = $('.ink').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function down(e) {
  if (!T || !T.ready || T.lock || T.id !== null) return;
  e.preventDefault();
  try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
  T.id = e.pointerId;
  const [x, y] = pos(e); T.lx = x; T.ly = y;
  seg(x, y, x, y);
}
function move(e) {
  if (!T || T.lock || T.id !== e.pointerId) return;
  e.preventDefault();
  const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
  for (const ev of (list && list.length ? list : [e])) {
    if (T.lock) break;
    const [x, y] = pos(ev); seg(T.lx, T.ly, x, y); T.lx = x; T.ly = y;
  }
}
function up(e) { if (T && T.id === e.pointerId) T.id = null; }
function seg(x0, y0, x1, y1) {
  const c = $('.ink').getContext('2d');
  c.lineCap = c.lineJoin = 'round'; c.lineWidth = T.bw; c.strokeStyle = col('--acc'); c.fillStyle = c.strokeStyle;
  if (x0 === x1 && y0 === y1) { c.beginPath(); c.arc(x0, y0, T.bw / 2, 0, 7); c.fill(); }
  else { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  // mark the uncovered inside points within the marking radius of this segment
  const p = T.pts, L = T.left, r = T.mr, r2 = r * r, dx = x1 - x0, dy = y1 - y0, ll = dx * dx + dy * dy;
  const minx = Math.min(x0, x1) - r, maxx = Math.max(x0, x1) + r, miny = Math.min(y0, y1) - r, maxy = Math.max(y0, y1) + r;
  for (let i = 0; i < T.total; i++) {
    if (!L[i]) continue;
    const px = p[2 * i], py = p[2 * i + 1];
    if (px < minx || px > maxx || py < miny || py > maxy) continue;
    let t = ll ? ((px - x0) * dx + (py - y0) * dy) / ll : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = x0 + t * dx - px, ey = y0 + t * dy - py;
    if (ex * ex + ey * ey <= r2) { L[i] = 0; T.nleft--; }
  }
  if (T.total && (T.total - T.nleft) / T.total >= WIN) win();
}

function win() {
  if (!T || T.lock) return;
  T.lock = true; T.id = null;
  const my = epoch, { k, num, f } = T;
  clearInk(); T.lock = true; paintGlyph(true);
  LZ.confetti(18);
  LZ.play((f ? [f.say, LZ.pick(f.words).c] : [(num ? 'n_' : 'w_') + k]).concat(LZ.pick(LZ.PRAISE)));
  LZ.later(() => { if (epoch === my) LZ.afterRound(round, num); }, num ? 3600 : 5200);
}

LZ.register('trace', {
  start(first) { if (!built) build(); T = null; round(first); },
  resize() { layout(false); },
});
})();
