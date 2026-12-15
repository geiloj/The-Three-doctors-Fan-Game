'use strict';
// ============================================================
// CORE: canvas, loop, input, coroutines, font, dialog, fx, save
// ============================================================
const W = 320, H = 180, TS = 16;
const cv = document.getElementById('c');
const dctx = cv.getContext('2d');
const low = document.createElement('canvas'); low.width = W; low.height = H;
const g = low.getContext('2d');
g.imageSmoothingEnabled = false;

// ---------- utils ----------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
const choice = arr => arr[Math.floor(Math.random() * arr.length)];
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const ease = t => t < .5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
const easeOut = t => 1 - (1 - t) ** 3;
const easeIn = t => t * t * t;
// filled pixel rect on any ctx (integer-snapped)
function px(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }

// ---------- display / layout ----------
const Ctl = document.getElementById('ctl');
let VIEW = { scale: 2, ox: 0, oy: 0, w: 640, h: 360 };
let touchUI = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window);
function layout() {
  const vw = innerWidth, vh = innerHeight;
  const portrait = vh > vw * 1.05;
  Ctl.classList.toggle('on', touchUI);
  let s;
  if (portrait) {
    s = vw / W; // fill width
    VIEW.w = Math.floor(W * s); VIEW.h = Math.floor(H * s);
    VIEW.ox = Math.floor((vw - VIEW.w) / 2);
    VIEW.oy = Math.max(0, Math.floor(Math.min((vh - VIEW.h) * 0.18, 40))) + safeTop();
  } else {
    s = Math.min(vw / W, vh / H);
    if (s >= 2) s = Math.floor(s);
    VIEW.w = Math.floor(W * s); VIEW.h = Math.floor(H * s);
    VIEW.ox = Math.floor((vw - VIEW.w) / 2); VIEW.oy = Math.floor((vh - VIEW.h) / 2);
  }
  VIEW.scale = s;
  cv.width = VIEW.w; cv.height = VIEW.h;
  cv.style.left = VIEW.ox + 'px'; cv.style.top = VIEW.oy + 'px';
  cv.style.width = VIEW.w + 'px'; cv.style.height = VIEW.h + 'px';
  dctx.imageSmoothingEnabled = false;
  // controls (honour SETTINGS.touch: swap A/B, left-handed, size)
  const $ = id => document.getElementById(id);
  const sb = safeBottom(), sl = safeLeft(), sr = safeRight();
  const T = SETTINGS.touch || {}, lh = !!T.left, mul = [.8, 1, 1.25][clamp(T.size | 0, 0, 2)];
  const pr = (el, off, y, w, h) => place(el, lh ? off : vw - off - w, y, w, h); // by distance from the button-side edge
  const pd = (el, off, y, w, h) => place(el, lh ? vw - off - w : off, y, w, h); // d-pad side
  const eA = $(T.swap ? 'bB' : 'bA'), eB = $(T.swap ? 'bA' : 'bB'); // eA: lower-left slot, eB: upper-right slot
  if (portrait) {
    const top = VIEW.oy + VIEW.h + 10, avail = vh - top - sb - 10;
    const u = clamp(Math.min(vw * 0.42, avail * 0.8), 120, 210);
    const dy = top + Math.max(0, (avail - u) * 0.3);
    const bs = Math.min(u * 0.42 * mul, (vw - u - 40) / 2.05), o = 14 + (lh ? sl : sr);
    pd($('dpad'), 14 + (lh ? sr : sl), dy, u, u);
    pr(eB, o, dy, bs, bs);
    pr(eA, o + bs * 1.05, dy + bs * 0.75, bs, bs);
    const sw = bs * 0.9, sh = Math.min(bs * 0.42, 40), ry = dy + bs * 0.75 + bs + 6;
    pr($('bRun'), o + bs * 2.05 - sw, ry, sw, sh);
    pr($('bSw'), o, ry, sw, sh);
    place($('bMenu'), vw / 2 - sw / 2, Math.min(vh - sb - sh - 8, Math.max(ry + sh + 6, dy + u + 6)), sw, sh);
  } else {
    const side = (vw - VIEW.w) / 2;
    const u = clamp(Math.min(vh * 0.36, Math.max(side * 0.95, vh * 0.3)), 96, 170);
    const by = vh - sb - u - 12, bs = u * 0.46 * mul, o = 10 + (lh ? sl : sr);
    pd($('dpad'), 10 + (lh ? sr : sl), by, u, u);
    pr(eB, o, by + u * 0.05, bs, bs);
    pr(eA, o + bs, by + bs * 0.95, bs, bs);
    const sw = bs * 0.95, sh = Math.min(bs * 0.45, 44);
    pr($('bRun'), o + 2 * bs - sw, by - sh - 4, sw, sh);
    pr($('bSw'), o, by - sh * 2 - 10, sw, sh);
    pr($('bMenu'), o, 8 + safeTop(), sw, sh);
  }
}
function place(el, x, y, w, h) { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; }
function envPx(name) {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:0;top:0;height:0;padding-top:env(' + name + ',0px)';
  document.body.appendChild(d); const v = parseFloat(getComputedStyle(d).paddingTop) || 0; d.remove(); return v;
}
let _safe = null;
function safeAll() { if (!_safe) _safe = { t: envPx('safe-area-inset-top'), b: envPx('safe-area-inset-bottom'), l: envPx('safe-area-inset-left'), r: envPx('safe-area-inset-right') }; return _safe; }
const safeTop = () => safeAll().t, safeBottom = () => safeAll().b, safeLeft = () => safeAll().l, safeRight = () => safeAll().r;
addEventListener('resize', () => { _safe = null; layout(); });
addEventListener('orientationchange', () => setTimeout(() => { _safe = null; layout(); }, 200));

// ---------- input ----------
// logical keys: up down left right a(Second Doctor) b(Third Doctor) run switch menu (+ ok/esc: Enter/Escape only)
// Bindings live in SETTINGS.kb (key codes), SETTINGS.pad (standard-mapping button indices), SETTINGS.touch (layout).
const CTL_ACTIONS = ['a', 'b', 'switch', 'run', 'menu', 'up', 'down', 'left', 'right'];
const CTL_LABELS = { a: 'Second Doctor', b: 'Third Doctor', switch: 'Swap Doctors', run: 'Run', menu: 'Menu', up: 'Up', down: 'Down', left: 'Left', right: 'Right' };
const CTL_DEF = {
  kb: { a: 'KeyZ', b: 'KeyX', switch: 'Space', run: 'ShiftLeft', menu: 'Escape', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' },
  pad: { a: 0, b: 1, switch: 3, run: 2, menu: 9 },
  touch: { swap: false, left: false, size: 1 }
};
const CTL_PADN = ['A', 'B', 'X', 'Y', 'L', 'R', 'LT', 'RT', 'Sel', 'Sta', 'LS', 'RS', '^', '|', '{', '}', 'Hom'];
const CTL_RESERVED = { kb: ['Escape', 'Enter'], pad: [9, 12, 13, 14, 15, 16] };
const CTL_FREE = { kb: ['KeyP', 'KeyO', 'KeyI', 'KeyU', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'KeyQ', 'KeyE', 'KeyT', 'KeyY'], pad: [8, 4, 5, 6, 7, 2, 3, 0, 1, 10, 11] };
function ctlSanitize() {
  const S_ = SETTINGS;
  if (!S_.kb || typeof S_.kb !== 'object') S_.kb = {}; if (!S_.pad || typeof S_.pad !== 'object') S_.pad = {}; if (!S_.touch || typeof S_.touch !== 'object') S_.touch = {};
  for (const n of CTL_ACTIONS) {
    if (typeof S_.kb[n] !== 'string') S_.kb[n] = CTL_DEF.kb[n];
    if (n in CTL_DEF.pad && !(Number.isInteger(S_.pad[n]) && S_.pad[n] >= 0 && S_.pad[n] < 17)) S_.pad[n] = CTL_DEF.pad[n];
  }
  // never two actions on one control
  for (const dev of ['kb', 'pad']) { const seen = {}; for (const n of CTL_ACTIONS) { if (!(n in S_[dev])) continue; const v = S_[dev][n]; if (seen[v]) S_[dev][n] = CTL_DEF[dev][n]; seen[S_[dev][n]] = 1; } }
  S_.touch.swap = !!S_.touch.swap; S_.touch.left = !!S_.touch.left; S_.touch.size = Number.isInteger(S_.touch.size) ? clamp(S_.touch.size, 0, 2) : 1;
}
function ctlReset(dev) {
  if (dev === 'touch') SETTINGS.touch = { ...CTL_DEF.touch };
  else if (dev === 'pad') SETTINGS.pad = { ...CTL_DEF.pad };
  else SETTINGS.kb = { ...CTL_DEF.kb };
  ctlSanitize(); rebuildKeymap(); Save.saveSettings(); layout();
}
// bind `action` on device dev ('kb'|'pad') to `code`; swaps with whichever action held it. Returns false if reserved.
function ctlBind(dev, action, code) {
  const m = SETTINGS[dev]; if (!(action in m)) return false;
  if (dev === 'kb' && /^Arrow/.test(code) && code !== CTL_DEF.kb[action]) return false;
  if (CTL_RESERVED[dev].includes(code) && code !== m[action] && !(dev === 'kb' && action === 'menu')) return false;
  const old = m[action], other = Object.keys(m).find(n => n !== action && m[n] === code);
  m[action] = code;
  if (other) {
    let give = old;
    if (CTL_RESERVED[dev].includes(give) || /^Arrow/.test(give) && !/^(up|down|left|right)$/.test(other)) { give = CTL_DEF[dev][other]; if (Object.values(m).includes(give)) give = CTL_FREE[dev].find(c => !Object.values(m).includes(c)); }
    m[other] = give;
  }
  ctlSanitize(); rebuildKeymap(); Save.saveSettings(); return true;
}
const KEYMAP = {};
function rebuildKeymap() {
  for (const k of Object.keys(KEYMAP)) delete KEYMAP[k];
  Object.assign(KEYMAP, { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', KeyJ: 'a', KeyK: 'b', ShiftRight: 'run', KeyC: 'switch', KeyL: 'switch', KeyP: 'menu', KeyR: 'runT' });
  for (const n of CTL_ACTIONS) KEYMAP[SETTINGS.kb[n]] = n;
  Object.assign(KEYMAP, { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'menu', Enter: 'menu' });
}
function ctlKeyName(code) {
  if (!code) return '?';
  let m;
  if ((m = /^Key(.)$/.exec(code))) return m[1];
  if ((m = /^Digit(\d)$/.exec(code))) return m[1];
  if ((m = /^Numpad(\d)$/.exec(code))) return 'N' + m[1];
  if ((m = /^F(\d+)$/.exec(code))) return 'F' + m[1];
  const t = { Space: 'Spc', ShiftLeft: 'Shf', ShiftRight: 'Shf', ControlLeft: 'Ctl', ControlRight: 'Ctl', AltLeft: 'Alt', AltRight: 'Alt', Enter: 'Ent', NumpadEnter: 'Ent', Escape: 'Esc', Tab: 'Tab', Backspace: 'Bsp', ArrowUp: '^', ArrowDown: '|', ArrowLeft: '{', ArrowRight: '}', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '/', Backquote: "'", CapsLock: 'Cap' };
  return t[code] || code.slice(0, 3);
}
const In = {
  k: {}, t: {}, p: {}, hit: {}, cur: {}, runToggle: false, tapped: false, tapX: 0, tapY: 0, anyHit: false,
  method: (matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window)) ? 'touch' : 'key', capture: null, _pp: {},
  setMethod(m) { if (this.method !== m) this.method = m; },
  down(n) { return !!this.cur[n]; },
  pressed(n) { return !!this.hit[n]; },
  confirm() { return this.hit.a || this.hit.b || this.tapped; },
  running() { return this.runToggle !== !!this.k.run; },
  dir() { let x = 0, y = 0; if (this.cur.left) x--; if (this.cur.right) x++; if (this.cur.up) y--; if (this.cur.down) y++; return { x, y }; },
  poll() {
    if (this.capture && performance.now() > (this.captureUntil || 0)) this.capture = null;
    this.pollPad();
    for (const n of ['up', 'down', 'left', 'right', 'a', 'b', 'run', 'switch', 'menu']) this.cur[n] = !!(this.k[n] || this.t[n] || this.p[n]);
  },
  pollPad() {
    let gp = null;
    try { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const x of l) if (x && x.connected) { gp = x; break; } } catch (e) { }
    const now = {};
    if (gp) {
      const b = gp.buttons, bt = i => !!(b[i] && (b[i].pressed || b[i].value > .6)), ax = gp.axes || [];
      const dn = (i) => bt(i);
      now.up = dn(12) || ax[1] < -.55; now.down = dn(13) || ax[1] > .55; now.left = dn(14) || ax[0] < -.55; now.right = dn(15) || ax[0] > .55;
      if (dn(9)) now.menu = true;
      for (const n of ['a', 'b', 'switch', 'run', 'menu']) if (dn(SETTINGS.pad[n])) now[n] = true;
      if (this.capture) { let hitB = -1; for (let i = 0; i < 17; i++) if (bt(i) && !this._pp['b' + i] && hitB < 0) hitB = i; for (let i = 0; i < 17; i++) this._pp['b' + i] = bt(i); this.p = {}; this._pp.n = {}; for (const n in now) this._pp.n[n] = 1; if (hitB >= 0 && this.capture) this.capture({ type: 'pad', btn: hitB }); return; }
    }
    const prev = this._pp.n || {};
    for (const n in now) if (now[n] && !prev[n]) { this.press(n); this.method = 'pad'; }
    this._pp.n = now; this.p = now;
    if (gp) for (let i = 0; i < 17; i++) { const v = !!(gp.buttons[i] && gp.buttons[i].pressed); if (v && !this._pp['b' + i]) this.method = 'pad'; this._pp['b' + i] = v; }
  },
  end() { this.hit = {}; this.tapped = false; this.anyHit = false; },
  press(n) { if (n === 'runT') { this.runToggle = !this.runToggle; document.getElementById('bRun').classList.toggle('lit', this.runToggle); this.hit.runT = true; this.anyHit = true; return; } this.hit[n] = true; this.anyHit = true; }
};
addEventListener('keydown', e => {
  if (In.capture && performance.now() > (In.captureUntil || 0)) In.capture = null;
  if (In.capture) { e.preventDefault(); AudioUnlock(); if (!e.repeat) { const c = In.capture; c({ type: 'key', code: e.code }); } return; }
  const n = KEYMAP[e.code]; if (!n) return; e.preventDefault(); AudioUnlock(); In.method = 'key';
  if (e.code === 'Enter' && !e.repeat) In.hit.ok = true;
  if (e.code === 'Escape' && !e.repeat) In.hit.esc = true;
  if (n === 'runT') { if (!e.repeat) In.press('runT'); return; }
  if (!In.k[n] && !e.repeat) In.press(n); In.k[n] = true;
});
addEventListener('keyup', e => { const n = KEYMAP[e.code]; if (n) { In.k[n] = false; e.preventDefault(); } });
addEventListener('blur', () => { In.k = {}; In.t = {}; });
// buttons
for (const el of document.querySelectorAll('.b')) {
  const n = el.dataset.k;
  const on = e => { e.preventDefault(); AudioUnlock(); In.method = 'touch'; el.classList.add('dn'); if (n !== 'runT') In.t[n] = true; In.press(n); try { el.setPointerCapture(e.pointerId); } catch (_) { } };
  const off = e => { e.preventDefault(); el.classList.remove('dn'); if (n !== 'runT') In.t[n] = false; };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
}
// d-pad
{
  const dp = document.getElementById('dpad'); let pid = null;
  const set = e => {
    const r = dp.getBoundingClientRect(); const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    const dead = r.width * 0.12; const prev = { ...In.t };
    In.t.up = In.t.down = In.t.left = In.t.right = false;
    if (Math.hypot(x, y) > dead) {
      const a = Math.atan2(y, x), s = Math.PI / 8;
      if (a > -7 * s && a < -s) In.t.up = true; if (a > s && a < 7 * s) In.t.down = true;
      if (a > 5 * s || a < -5 * s) In.t.left = true; if (a > -3 * s && a < 3 * s) In.t.right = true;
    }
    for (const n of ['up', 'down', 'left', 'right']) if (In.t[n] && !prev[n]) In.press(n);
    dp.className = (In.t.up ? 'u' : '') + ' ' + (In.t.down ? 'd' : '') + ' ' + (In.t.left ? 'l' : '') + ' ' + (In.t.right ? 'r' : '');
  };
  dp.addEventListener('pointerdown', e => { e.preventDefault(); AudioUnlock(); In.method = 'touch'; pid = e.pointerId; try { dp.setPointerCapture(pid); } catch (_) { } set(e); });
  dp.addEventListener('pointermove', e => { if (e.pointerId === pid) { e.preventDefault(); set(e); } });
  const up = e => { if (e.pointerId !== pid) return; pid = null; In.t.up = In.t.down = In.t.left = In.t.right = false; dp.className = ''; };
  dp.addEventListener('pointerup', up); dp.addEventListener('pointercancel', up); dp.addEventListener('lostpointercapture', up);
}
// canvas tap (advances dialogue, picks menu items if scenes want)
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); AudioUnlock(); In.tapped = true; In.anyHit = true;
  In.tapX = (e.clientX - VIEW.ox) / VIEW.scale; In.tapY = (e.clientY - VIEW.oy) / VIEW.scale;
  if (e.pointerType === 'touch') In.method = 'touch';
  if (!touchUI && e.pointerType === 'touch') { touchUI = true; layout(); }
});
addEventListener('touchstart', () => { if (!touchUI) { touchUI = true; layout(); } }, { passive: true });
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());

// audio unlock hook (Audio module defines AudioInit)
let _audioUnlocked = false;
function AudioUnlock() { if (_audioUnlocked) return; _audioUnlocked = true; try { if (typeof AudioInit === 'function') AudioInit(); } catch (e) { console.warn(e); } }
// safe wrappers so modules can call these even if audio failed
function Sfx(name, opt) { try { if (typeof AudioSfx === 'function') AudioSfx(name, opt); } catch (e) { } }
function Music(name) { try { if (typeof AudioMusic === 'function') AudioMusic(name); } catch (e) { } }

// ---------- coroutines ----------
// A generator yields: a number (seconds to wait), a function(dt) that returns falsy while waiting
// and true (or {r:value}) when done, or null (wait one frame).
function waitT(t) { let e = 0; return dt => (e += dt) >= t; }
function until(fn) { return () => !!fn(); }
class Co {
  constructor(gen) { this.g = gen; this.w = null; this.done = false; this.val = undefined; }
  update(dt) {
    let guard = 0;
    while (!this.done && guard++ < 500) {
      if (this.w) {
        const r = this.w(dt); if (!r) return;
        dt = 0; this.val = (r === true) ? undefined : r.r; this.w = null;
      }
      let n;
      try { n = this.g.next(this.val); } catch (e) { console.error(e); this.done = true; return; }
      this.val = undefined;
      if (n.done) { this.done = true; this.result = n.value; return; }
      const y = n.value;
      if (typeof y === 'number') this.w = waitT(y);
      else if (typeof y === 'function') this.w = y;
      else if (y && typeof y.next === 'function') { const sub = new Co(y); this.w = d => { sub.update(d); return sub.done ? { r: sub.result } : false; }; }
      else { let f = false; this.w = () => (f = !f) ? false : true; } // one frame
    }
  }
}
// run several generators in parallel, finish when all done
function* all(...gens) { const cs = gens.map(x => new Co(x)); yield dt => { cs.forEach(c => c.done || c.update(dt)); return cs.every(c => c.done); }; }

// ---------- pixel font 5x7 (6x9 cell) ----------
const FONT = (() => {
  const d = {
    'A': [14, 17, 17, 17, 31, 17, 17], 'B': [30, 17, 17, 30, 17, 17, 30], 'C': [14, 17, 16, 16, 16, 17, 14], 'D': [28, 18, 17, 17, 17, 18, 28], 'E': [31, 16, 16, 30, 16, 16, 31], 'F': [31, 16, 16, 30, 16, 16, 16], 'G': [14, 17, 16, 23, 17, 17, 15], 'H': [17, 17, 17, 31, 17, 17, 17], 'I': [14, 4, 4, 4, 4, 4, 14], 'J': [7, 2, 2, 2, 2, 18, 12], 'K': [17, 18, 20, 24, 20, 18, 17], 'L': [16, 16, 16, 16, 16, 16, 31], 'M': [17, 27, 21, 21, 17, 17, 17], 'N': [17, 17, 25, 21, 19, 17, 17], 'O': [14, 17, 17, 17, 17, 17, 14], 'P': [30, 17, 17, 30, 16, 16, 16], 'Q': [14, 17, 17, 17, 21, 18, 13], 'R': [30, 17, 17, 30, 20, 18, 17], 'S': [15, 16, 16, 14, 1, 1, 30], 'T': [31, 4, 4, 4, 4, 4, 4], 'U': [17, 17, 17, 17, 17, 17, 14], 'V': [17, 17, 17, 17, 17, 10, 4], 'W': [17, 17, 17, 21, 21, 21, 10], 'X': [17, 17, 10, 4, 10, 17, 17], 'Y': [17, 17, 17, 10, 4, 4, 4], 'Z': [31, 1, 2, 4, 8, 16, 31],
    'a': [0, 0, 14, 1, 15, 17, 15], 'b': [16, 16, 22, 25, 17, 17, 30], 'c': [0, 0, 14, 16, 16, 17, 14], 'd': [1, 1, 13, 19, 17, 17, 15], 'e': [0, 0, 14, 17, 31, 16, 14], 'f': [6, 9, 8, 28, 8, 8, 8], 'g': [0, 15, 17, 17, 15, 1, 14], 'h': [16, 16, 22, 25, 17, 17, 17], 'i': [4, 0, 12, 4, 4, 4, 14], 'j': [2, 0, 6, 2, 2, 18, 12], 'k': [16, 16, 18, 20, 24, 20, 18], 'l': [12, 4, 4, 4, 4, 4, 14], 'm': [0, 0, 26, 21, 21, 17, 17], 'n': [0, 0, 22, 25, 17, 17, 17], 'o': [0, 0, 14, 17, 17, 17, 14], 'p': [0, 0, 30, 17, 30, 16, 16], 'q': [0, 0, 13, 19, 15, 1, 1], 'r': [0, 0, 22, 25, 16, 16, 16], 's': [0, 0, 14, 16, 14, 1, 30], 't': [8, 8, 28, 8, 8, 9, 6], 'u': [0, 0, 17, 17, 17, 19, 13], 'v': [0, 0, 17, 17, 17, 10, 4], 'w': [0, 0, 17, 17, 21, 21, 10], 'x': [0, 0, 17, 10, 4, 10, 17], 'y': [0, 0, 17, 17, 15, 1, 14], 'z': [0, 0, 31, 2, 4, 8, 31],
    '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31], '3': [31, 2, 4, 2, 1, 17, 14], '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14], '6': [6, 8, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14], '9': [14, 17, 17, 15, 1, 2, 12],
    '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4], ':': [0, 12, 12, 0, 12, 12, 0], ';': [0, 12, 12, 0, 12, 4, 8], "'": [12, 4, 8, 0, 0, 0, 0], '"': [10, 10, 10, 0, 0, 0, 0], '-': [0, 0, 0, 31, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0], '/': [0, 1, 2, 4, 8, 16, 0], '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8], '%': [24, 25, 2, 4, 8, 19, 3], '&': [12, 18, 20, 8, 21, 18, 13], '<': [2, 4, 8, 16, 8, 4, 2], '>': [8, 4, 2, 1, 2, 4, 8], '=': [0, 0, 31, 0, 31, 0, 0], '*': [0, 4, 21, 14, 21, 4, 0], '#': [10, 10, 31, 10, 31, 10, 10], '_': [0, 0, 0, 0, 0, 0, 31], '[': [14, 8, 8, 8, 8, 8, 14], ']': [14, 2, 2, 2, 2, 2, 14],
    // specials: ^ up arrow, ~ heart, @ star, | down arrow, $ note, { left arrow, } right arrow
    '^': [4, 14, 21, 4, 4, 4, 0], '|': [0, 4, 4, 4, 21, 14, 4], '~': [0, 10, 31, 31, 14, 4, 0], '@': [4, 4, 31, 14, 14, 27, 17], '$': [6, 5, 4, 4, 12, 28, 8], '{': [0, 4, 8, 31, 8, 4, 0], '}': [0, 4, 2, 31, 2, 4, 0], ' ': [0, 0, 0, 0, 0, 0, 0]
  };
  return d;
})();
const FONT_CHARS = Object.keys(FONT);
const _fontSheets = {};
function fontSheet(col) {
  if (_fontSheets[col]) return _fontSheets[col];
  const c = document.createElement('canvas'); c.width = FONT_CHARS.length * 6; c.height = 8;
  const x = c.getContext('2d'); x.fillStyle = col;
  FONT_CHARS.forEach((ch, i) => { const rows = FONT[ch]; for (let r = 0; r < 7; r++) for (let b = 0; b < 5; b++) if (rows[r] & (16 >> b)) x.fillRect(i * 6 + b, r, 1, 1); });
  return (_fontSheets[col] = c);
}
const FONT_IDX = {}; FONT_CHARS.forEach((ch, i) => FONT_IDX[ch] = i);
function textW(s) { return String(s).length * 6 - 1; }
// text(ctx?, str, x, y, col, opts) -- ctx optional (defaults to g). opts: {align:'left'|'center'|'right', shadow:'#000'|false, outline:col}
function text(a, b, c, d, e, f) {
  let ctx = g, s, x, y, col, o;
  if (a && a.fillRect) { ctx = a; s = b; x = c; y = d; col = e; o = f; } else { s = a; x = b; y = c; col = d; o = e; }
  s = String(s); col = col || '#f4ecd8'; o = o || {};
  if (o.align === 'center') x -= Math.floor(textW(s) / 2); else if (o.align === 'right') x -= textW(s);
  x = Math.round(x); y = Math.round(y);
  if (o.outline) { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) drawStr(ctx, s, x + dx, y + dy, o.outline); }
  else if (o.shadow !== false) drawStr(ctx, s, x + 1, y + 1, o.shadow || 'rgba(0,0,0,.6)');
  drawStr(ctx, s, x, y, col);
}
function drawStr(ctx, s, x, y, col) {
  const sh = fontSheet(col);
  for (let i = 0; i < s.length; i++) { const k = FONT_IDX[s[i]]; if (k === undefined || s[i] === ' ') continue; ctx.drawImage(sh, k * 6, 0, 6, 8, x + i * 6, y, 6, 8); }
}
function wrap(s, maxW) {
  const out = []; for (const para of String(s).split('\n')) {
    let line = ''; for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (textW(t) > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line);
  } return out;
}

// ---------- UI frame (handheld RPG style box) ----------
function box(x, y, w, h, o) {
  o = o || {}; const c = o.ctx || g;
  const bg = o.bg || '#1a1630', edge = o.edge || '#f4ecd8', mid = o.mid || '#6b5f8a';
  px(c, x + 1, y, w - 2, h, edge); px(c, x, y + 1, w, h - 2, edge);
  px(c, x + 1, y + 1, w - 2, h - 2, mid);
  px(c, x + 2, y + 2, w - 4, h - 4, bg);
  if (!o.flat) px(c, x + 2, y + 2, w - 4, 1, 'rgba(255,255,255,.08)');
}
function bar(x, y, w, h, v, max, col, back) {
  px(g, x - 1, y - 1, w + 2, h + 2, '#0b0910'); px(g, x, y, w, h, back || '#3b2133');
  const f = max > 0 ? Math.max(0, Math.round(w * v / max)) : 0; px(g, x, y, f, h, col);
  if (f > 0) px(g, x, y, f, 1, 'rgba(255,255,255,.35)');
}


// ---------- button glyphs (what to press, per input method) ----------
// dev: 'touch' | 'key' | 'pad' (default: whichever the player used last)
const _gl_C = {};
function _gl_cv(key, w, h, fn) { let c = _gl_C[key]; if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn(x); _gl_C[key] = c; } return c; }
const _GL_RR = [[4, 4], [2, 8], [1, 10], [1, 10], [0, 12], [0, 12], [0, 12], [0, 12], [1, 10], [1, 10], [2, 8], [4, 4]];
function _gl_round(label, fill, hi, dark) {
  return _gl_cv('r' + label + fill, 12, 12, x => {
    const m = _GL_RR.map(r => { const a = []; for (let i = 0; i < 12; i++) a.push(i >= r[0] && i < r[0] + r[1]); return a; });
    const on = (i, j) => j >= 0 && j < 12 && i >= 0 && i < 12 && m[j][i];
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) if (m[j][i]) {
      const edge = !(on(i - 1, j) && on(i + 1, j) && on(i, j - 1) && on(i, j + 1));
      x.fillStyle = edge ? '#0b0910' : ((j <= 2 && i <= 6) || (j <= 3 && i <= 3)) ? hi : j >= 9 ? dark : fill; x.fillRect(i, j, 1, 1);
    }
    const ox = Math.floor((12 - textW(label)) / 2);
    text(x, label, ox + 1, 3, '#0b0910', { shadow: false }); text(x, label, ox, 2, '#fff', { shadow: false });
  });
}
function _gl_cap(label, accent) {
  const w = textW(label) + 6;
  return _gl_cv('k' + label + accent, w, 12, x => {
    x.fillStyle = '#0b0910'; x.fillRect(1, 0, w - 2, 12); x.fillRect(0, 1, w, 10);
    x.fillStyle = '#e8e0f4'; x.fillRect(1, 1, w - 2, 8); x.fillStyle = '#fff'; x.fillRect(1, 1, w - 2, 1);
    x.fillStyle = accent || '#8a80a8'; x.fillRect(1, 9, w - 2, 2);
    text(x, label, 3, 2, '#2b2342', { shadow: false });
  });
}
const _GL_PADC = { A: ['#3aa84a', '#7ee08a', '#217a30'], B: ['#e04848', '#ff9090', '#9a2030'], X: ['#3a74e0', '#7aaaf8', '#2450a8'], Y: ['#e0b83a', '#fff09a', '#a88418'] };
// what to press for an action on a device: {txt, round, accent}
function ctlSpec(action, dev) {
  dev = dev || In.method;
  const acc = action === 'a' ? '#3a74e0' : action === 'b' ? '#e04848' : null;
  if (dev === 'touch') {
    if (action === 'a') return { txt: 'A', round: ['#3a74e0', '#7aaaf8', '#2450a8'] };
    if (action === 'b') return { txt: 'B', round: ['#e04848', '#ff9090', '#9a2030'] };
    return { txt: { switch: 'SWAP', run: 'RUN', menu: 'MENU', up: '^', down: '|', left: '{', right: '}' }[action] || '?' };
  }
  if (dev === 'pad') {
    if (action in { up: 1, down: 1, left: 1, right: 1 }) return { txt: { up: '^', down: '|', left: '{', right: '}' }[action] };
    const n = CTL_PADN[SETTINGS.pad[action]] || '?';
    return _GL_PADC[n] ? { txt: n, round: _GL_PADC[n] } : { txt: n, accent: acc };
  }
  return { txt: ctlKeyName(SETTINGS.kb[action]), accent: acc };
}
function btnName(action, dev) { return ctlSpec(action, dev).txt; }
// draws the glyph centred in a 12px wide cell at (x,y); returns its width
function btnGlyph(ctx, action, x, y, dev) {
  const sp = ctlSpec(action, dev);
  const im = sp.round ? _gl_round(sp.txt, sp.round[0], sp.round[1], sp.round[2]) : _gl_cap(sp.txt, sp.accent);
  ctx.drawImage(im, Math.round(x + 6 - im.width / 2), Math.round(y));
  return im.width;
}

// ---------- characters / speakers ----------
const NAMES = { s1: 'The First Doctor', s2: 'Second Doctor', s3: 'Third Doctor', jo: 'Jo Grant', brig: 'The Brigadier', benton: 'Sgt Benton', tyler: 'Dr Tyler', omega: 'Omega', timelord: 'Time Lord', president: 'Lord President', soldier: 'UNIT Soldier', narrator: '' };

// ---------- dialogue ----------
// yield* say('s3', 'Text...', 'happy')   -- blocks until player advances
// yield* ask('s2', 'Question?', ['Yes','No'])  -- returns chosen index
const Dlg = {
  active: false, who: null, lines: [], shown: 0, t: 0, mood: 'normal', choices: null, sel: 0, top: false, done: false,
  open(who, txt, mood, choices) {
    this.active = true; this.who = who; this.mood = mood || 'normal'; this.choices = choices || null; this.sel = 0; this.t = 0; this.done = false;
    const hasP = who && who !== 'narrator';
    this.lines = wrap(txt, hasP ? 252 : 296); this.full = this.lines.join('\n'); this.shown = 0;
  },
  update(dt) {
    if (!this.active) return false;
    this.t += dt;
    const total = this.full.length;
    if (this.shown < total) {
      const before = Math.floor(this.shown); this.shown = Math.min(total, this.shown + dt * 55);
      if (Math.floor(this.shown) !== before && Math.floor(this.shown) % 3 === 0) Sfx('text', { who: this.who });
      if (In.confirm()) this.shown = total;
      return false;
    }
    if (this.choices) {
      if (In.pressed('up') || In.pressed('left')) { this.sel = (this.sel + this.choices.length - 1) % this.choices.length; Sfx('blip'); }
      if (In.pressed('down') || In.pressed('right')) { this.sel = (this.sel + 1) % this.choices.length; Sfx('blip'); }
      if (In.tapped) { // tap on a choice
        const cy0 = this._cy; if (cy0 !== undefined) { const i = Math.floor((In.tapY - cy0) / 11); if (i >= 0 && i < this.choices.length && In.tapX > this._cx) { this.sel = i; } else return false; }
      }
      if (In.confirm()) { Sfx('confirm'); this.active = false; return { r: this.sel }; }
      return false;
    }
    if (In.confirm()) { Sfx('blip'); this.active = false; return true; }
    return false;
  },
  draw() {
    if (!this.active) return;
    const hasP = this.who && this.who !== 'narrator';
    const bh = 50, by = this.top ? 4 : H - bh - 4, bx = 4, bw = W - 8;
    box(bx, by, bw, bh);
    let tx = bx + 8;
    if (hasP) {
      if (typeof drawPortrait === 'function') { try { drawPortrait(g, this.who, bx + 6, by + 9, { mood: this.mood, t: this.t, talking: this.shown < this.full.length }); } catch (e) { } }
      tx = bx + 44;
      const nm = NAMES[this.who] || this.who;
      px(g, tx - 2, by - 5, textW(nm) + 6, 10, '#f4ecd8'); px(g, tx - 1, by - 4, textW(nm) + 4, 8, '#2b2342');
      text(nm, tx + 1, by - 4, '#ffd77a', { shadow: false });
    }
    let n = Math.floor(this.shown), y = by + 8;
    for (const ln of this.lines) { if (n <= 0) break; text(ln.slice(0, n), tx, y, '#f4ecd8'); n -= ln.length + 1; y += 10; }
    if (this.shown >= this.full.length && !this.choices && Math.floor(this.t * 3) % 2) text('|', bx + bw - 12, by + bh - 11, '#ffd77a', { shadow: false });
    if (this.choices && this.shown >= this.full.length) {
      const cw = Math.max(...this.choices.map(textW)) + 22, ch = this.choices.length * 11 + 8;
      const cx = W - cw - 6, cy = by - ch - 2; this._cx = cx; this._cy = cy + 4;
      box(cx, cy, cw, ch);
      this.choices.forEach((c, i) => { text(c, cx + 14, cy + 5 + i * 11, i === this.sel ? '#ffd77a' : '#f4ecd8'); if (i === this.sel) text('}', cx + 5, cy + 5 + i * 11, '#ffd77a'); });
    }
  }
};
function* say(who, txt, mood) { Dlg.open(who, txt, mood); yield dt => Dlg.update(dt); }
function* ask(who, txt, choices, mood) { Dlg.open(who, txt, mood, choices); const r = yield dt => Dlg.update(dt); return r; }

// ---------- screen fx ----------
const Fx = {
  fade: 0, fadeCol: '#000', sx: 0, sy: 0, shakeT: 0, shakeM: 0, flashT: 0, flashMax: 0, flashCol: '#fff', toastMsg: '', toastT: 0,
  shake(m, t) { this.shakeM = Math.max(this.shakeM, m); this.shakeT = Math.max(this.shakeT, t); },
  flash(col, t) { this.flashCol = col || '#fff'; this.flashT = this.flashMax = t || .2; },
  update(dt) {
    if (this.shakeT > 0) { this.shakeT -= dt; this.sx = Math.round(rnd(-1, 1) * this.shakeM); this.sy = Math.round(rnd(-1, 1) * this.shakeM); if (this.shakeT <= 0) { this.shakeM = 0; this.sx = this.sy = 0; } }
    if (this.flashT > 0) this.flashT -= dt;
    if (this.toastT > 0) this.toastT -= dt;
  },
  draw() {
    if (this.flashT > 0) { g.globalAlpha = clamp(this.flashT / this.flashMax, 0, 1) * .85; px(g, 0, 0, W, H, this.flashCol); g.globalAlpha = 1; }
    if (this.toastT > 0) {
      const a = clamp(this.toastT * 3, 0, 1); g.globalAlpha = a; const w = textW(this.toastMsg) + 14;
      box(W / 2 - w / 2, 22, w, 17); text(this.toastMsg, W / 2, 27, '#ffd77a', { align: 'center' }); g.globalAlpha = 1;
    }
    if (this.fade > 0) { g.globalAlpha = clamp(this.fade, 0, 1); px(g, 0, 0, W, H, this.fadeCol); g.globalAlpha = 1; }
  }
};
function toast(msg, t) { Fx.toastMsg = msg; Fx.toastT = t || 2; }
function* fadeTo(a, t, col) { if (col) Fx.fadeCol = col; const a0 = Fx.fade; let e = 0; yield dt => { e += dt; Fx.fade = lerp(a0, a, clamp(e / t, 0, 1)); return e >= t; }; }
function* fadeOut(t, col) { yield* fadeTo(1, t || .4, col || '#000'); }
function* fadeIn(t) { yield* fadeTo(0, t || .4); }

// ---------- particles ----------
// p = {x,y,vx,vy,life,col,size,g(gravity),drag,glow}
class Particles {
  constructor() { this.list = []; }
  add(p) { p.t = 0; p.life = p.life || .6; p.size = p.size || 1; this.list.push(p); if (this.list.length > 600) this.list.shift(); }
  burst(x, y, n, col, sp, o) { o = o || {}; for (let i = 0; i < n; i++) { const a = rnd(Math.PI * 2), v = rnd(sp * .3, sp); this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), life: rnd(.3, o.life || .7), col: Array.isArray(col) ? choice(col) : col, size: o.size || choice([1, 1, 2]), g: o.g || 0, drag: o.drag || 2, glow: o.glow }); } }
  update(dt) { for (const p of this.list) { p.t += dt; p.vy += (p.g || 0) * dt; const d = Math.max(0, 1 - (p.drag || 0) * dt); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; } this.list = this.list.filter(p => p.t < p.life); }
  draw(c, ox, oy) {
    ox = ox || 0; oy = oy || 0;
    for (const p of this.list) { const a = 1 - p.t / p.life; c.globalAlpha = clamp(a * 1.4, 0, 1); if (p.glow) c.globalCompositeOperation = 'lighter'; px(c, p.x - ox - p.size / 2, p.y - oy - p.size / 2, p.size, p.size, p.col); c.globalCompositeOperation = 'source-over'; }
    c.globalAlpha = 1;
  }
}

// ---------- game state ----------
const ITEMS = {
  tea: { name: 'UNIT Tea', desc: 'Hot, sweet, regulation. Restores 15 HP to one Doctor.', heal: 15 },
  biscuit: { name: 'Bourbon Biscuit', desc: 'Restores 6 SP to one Doctor.', sp: 6 },
  hamper: { name: 'Picnic Hamper', desc: 'Restores 25 HP to both Doctors.', healAll: 25 },
  restore: { name: 'Time Lord Restorative', desc: 'Revives a knocked-out Doctor with half HP.', revive: .5 }
};
function newGameState() {
  return {
    area: 'hq', x: null, y: null, lead: 's3', flags: {}, items: { tea: 3, biscuit: 1, hamper: 0, restore: 1 },
    shards: 0, files: 0, beaten: {}, taken: {}, playTime: 0, onePlan: false,
    party: {
      s2: { id: 's2', name: 'Second Doctor', lvl: 1, xp: 0, hp: 26, maxhp: 26, sp: 10, maxsp: 10, pow: 5, def: 3, spd: 8, joined: false },
      s3: { id: 's3', name: 'Third Doctor', lvl: 1, xp: 0, hp: 32, maxhp: 32, sp: 8, maxsp: 8, pow: 7, def: 4, spd: 6, joined: true }
    }
  };
}
let S = newGameState();
const SETTINGS = { music: .6, sfx: .8 };
ctlSanitize(); rebuildKeymap();
const Save = {
  key: 'omegaParadox.v1', skey: 'omegaParadox.settings',
  exists() { try { return !!localStorage.getItem(this.key); } catch (e) { return false; } },
  write() { try { localStorage.setItem(this.key, JSON.stringify(S)); return true; } catch (e) { return false; } },
  load() { try { const s = JSON.parse(localStorage.getItem(this.key)); if (s && s.party) { const base = newGameState(); S = Object.assign(base, s); return true; } } catch (e) { } return false; },
  saveSettings() { try { localStorage.setItem(this.skey, JSON.stringify(SETTINGS)); } catch (e) { } },
  loadSettings() { try { Object.assign(SETTINGS, JSON.parse(localStorage.getItem(this.skey)) || {}); } catch (e) { } }
};
Save.loadSettings(); ctlSanitize(); rebuildKeymap();

// ---------- scenes & loop ----------
// A scene is an object {update(dt), draw()}. setScene just switches (no implicit init).
let scene = null;
function setScene(s) { scene = s; }
let _last = performance.now(), _acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - _last) / 1000; _last = now; if (dt > .05) dt = .05; if (dt <= 0) return;
  In.poll();
  Fx.update(dt);
  try { if (typeof AudioUpdate === 'function') AudioUpdate(dt); } catch (e) { }
  if (scene) { try { scene.update(dt); } catch (e) { console.error(e); } }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (scene) { try { scene.draw(); } catch (e) { console.error(e); } }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  Dlg.draw();
  Fx.draw();
  dctx.imageSmoothingEnabled = false;
  dctx.drawImage(low, 0, 0, cv.width, cv.height);
  In.end();
}
function boot() { layout(); requestAnimationFrame(t => { _last = t; frame(t); }); }
