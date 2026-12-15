// ============================================================
// CHARACTER ART (20-chars.js): Doctors, NPCs, portraits, enemies, Omega
// All sprites are built from integer-pixel rects into cached offscreen canvases.
// ============================================================
const _ch_cache = new Map();
function _ch_memo(key, fn) {
  let v = _ch_cache.get(key);
  if (v === undefined) {
    if (_ch_cache.size > 3000) _ch_cache.clear();
    try { v = fn(); } catch (e) { v = null; }
    _ch_cache.set(key, v);
  }
  return v;
}
function _ch_cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function _ch_rgb(h) {
  h = h.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
}
// edge: pixels outside the sprite that touch it (4-neighbour). keep: also copy the sprite.
function _ch_edge(src, col, keep) {
  const w = src.width, h = src.height, sx = src.getContext('2d');
  const d = sx.getImageData(0, 0, w, h).data, out = _ch_cv(w, h), ox = out.getContext('2d');
  const o = ox.createImageData(w, h), od = o.data, rgb = _ch_rgb(col);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (d[i + 3] >= 100) { if (keep) { od[i] = d[i]; od[i + 1] = d[i + 1]; od[i + 2] = d[i + 2]; od[i + 3] = 255; } continue; }
    if ((x > 0 && d[i - 1] >= 100) || (x < w - 1 && d[i + 7] >= 100) || (y > 0 && d[i - w * 4 + 3] >= 100) || (y < h - 1 && d[i + w * 4 + 3] >= 100)) {
      od[i] = rgb[0]; od[i + 1] = rgb[1]; od[i + 2] = rgb[2]; od[i + 3] = 255;
    }
  }
  ox.putImageData(o, 0, 0); return out;
}
function _ch_white(src, col) {
  const c = _ch_cv(src.width, src.height), x = c.getContext('2d');
  x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col || '#fff'; x.fillRect(0, 0, c.width, c.height);
  return c;
}
// sprite object: {w,h,ox,oy, n (canvas), _f, _a}
function _ch_sprite(w, h, ox, oy, fn, outline) {
  const c = _ch_cv(w, h), x = c.getContext('2d');
  fn(x, ox, oy);
  return { w, h, ox, oy, n: outline ? _ch_edge(c, outline, true) : c, _f: null, _a: null };
}
function _ch_put(c, spr, x, y, o) {
  if (!spr) return;
  o = o || {};
  const a = o.alpha === undefined ? 1 : o.alpha; if (a <= 0) return;
  const dx = Math.round(x) - spr.ox, dy = Math.round(y) - spr.oy;
  const pa = c.globalAlpha; c.globalAlpha = pa * a;
  if (o.active) { if (!spr._a) spr._a = _ch_edge(spr.n, '#ffd24a', false); c.drawImage(spr._a, dx, dy); }
  if (o.flash) { if (!spr._f) spr._f = _ch_white(spr.n); c.drawImage(spr._f, dx, dy); }
  else c.drawImage(spr.n, dx, dy);
  c.globalAlpha = pa;
}
function _ch_shadow(c, x, y, w, a) {
  x = Math.round(x); y = Math.round(y); w = Math.max(2, Math.round(w));
  const pa = c.globalAlpha; c.globalAlpha = pa * (a === undefined ? 0.32 : a);
  c.fillStyle = '#0a0812';
  c.fillRect(x - (w >> 1) + 1, y - 2, w - 2, 1); c.fillRect(x - (w >> 1), y - 1, w, 1); c.fillRect(x - (w >> 1) + 1, y, w - 2, 1);
  c.globalAlpha = pa;
}
const _ch_dirs = { down: 1, up: 1, left: 1, right: 1 };

// ---------- human builder -----------------------------------------------------
// view: 'f' (facing viewer) 'b' (back) 's' (side, facing +x). R draws with mirroring done by caller.
function _ch_limb(R, x0, y0, x1, y1, w, col, endCol, cuffCol) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
    let cc = col;
    if (i === n && endCol) cc = endCol; else if (i === n - 1 && cuffCol && n > 2) cc = cuffCol;
    if (typeof cc === 'function') { for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) R(x + a, y + b, 1, 1, cc(x + a, y + b)); }
    else R(x, y, w, w, cc);
  }
}
function _ch_human(R, sp, view, P) {
  const L = sp.L, H0 = -L + P.bob, S0 = H0 - sp.th;
  const G = { H0, S0, v: view, hx: P.hx || 0, eyes: P.eyes || 'o', mouth: P.mouth || 's', P };
  const lw = sp.lw, hang = sp.arm;
  const deco = (st) => { if (sp.deco) sp.deco(R, view, G, P, st); };
  const legCol = sp.legCol || '#444';
  const leg = (xTL, f, shoeX) => {
    const fy = -2 - f[1];
    _ch_limb(R, xTL, H0, xTL + f[0], fy, lw, legCol);
    R(shoeX + f[0], -1 - f[1], lw + 1, 1, sp.shoe);
    if (!sp.noShoeHi) R(shoeX + f[0] + (view === 's' ? lw : 0), -1 - f[1], 1, 1, sp.shoeHi || '#4a4054');
  };
  const arm = (xTL, h, far) => {
    const hnd = h || [0, hang];
    _ch_limb(R, xTL, S0 + 1, xTL + hnd[0], S0 + 1 + hnd[1], sp.aw, far && sp.sleeveD ? sp.sleeveD : sp.sleeve, sp.skin, sp.cuff);
  };
  deco('under');
  if (view === 's') {
    if (!sp.robe) { leg(-1, P.lf, -1); }
    arm(-1, P.al, true);
    if (!sp.robe) leg(-1, P.rf, -1);
    if (sp.torso) sp.torso(R, view, G, P);
    deco('body');
    arm(-1, P.ar, false);
  } else {
    if (!sp.robe) { leg(-sp.lx, P.lf, view === 'f' ? -sp.lx - 1 : -sp.lx - 1); leg(sp.lx - lw, P.rf, sp.lx - lw); }
    if (sp.torso) sp.torso(R, view, G, P);
    deco('body');
    arm(-sp.sx, P.al, false); arm(sp.sx - sp.aw, P.ar, false);
  }
  deco('arms');
  if (sp.head) sp.head(R, view, G, P);
  deco('front');
  return G;
}
// shared face bits: eyes + mouth for a face whose top-left is (fx,fy), 6 wide.
function _ch_face(R, G, fx, fy, eyeRow, mouthRow, o) {
  o = o || {}; const v = G.v, e = G.eyes, m = G.mouth, ec = o.eye || '#1a1420', sk = o.skinD || '#d29c78', mc = o.mouth || '#a0463e';
  if (v === 'b') return;
  if (v === 'f') {
    const ex = [fx + 1, fx + 4];
    for (const x of ex) {
      if (e === 'o') { R(x, fy + eyeRow, 1, 1, ec); }
      else if (e === 'w') { R(x, fy + eyeRow - 1, 1, 2, ec); R(x + (x < fx + 3 ? -1 : 1), fy + eyeRow, 1, 1, '#fff'); }
      else if (e === 'b') { R(x, fy + eyeRow, 1, 1, sk); }
      else if (e === 'x') { R(x, fy + eyeRow - 1, 1, 1, ec); R(x, fy + eyeRow + 1, 1, 1, ec); R(x - 1, fy + eyeRow, 1, 1, ec); R(x + 1, fy + eyeRow, 1, 1, ec); }
      else if (e === 'h') { R(x, fy + eyeRow, 1, 1, ec); R(x + (x < fx + 3 ? -1 : 1), fy + eyeRow - 1, 1, 1, ec); }
      else if (e === 'g') { R(x - 1, fy + eyeRow, 3, 1, ec); }
      else if (e === 'u') { R(x, fy + eyeRow, 1, 1, ec); R(x + (x < fx + 3 ? 1 : -1), fy + eyeRow - 1, 1, 1, ec); }
    }
    const my = fy + mouthRow;
    if (m === 's') { R(fx + 2, my, 2, 1, mc); R(fx + 1, my - 1, 1, 1, mc); R(fx + 4, my - 1, 1, 1, mc); }
    else if (m === 'o') { R(fx + 2, my - 1, 2, 2, '#4a1620'); }
    else if (m === 't') { R(fx + 2, my, 2, 1, '#4a1620'); }
    else if (m === 'g') { R(fx + 1, my, 4, 1, mc); R(fx + 2, my + 0, 2, 1, '#fff'); }
    else if (m === 'f') { R(fx + 2, my, 2, 1, mc); R(fx + 1, my + 1, 1, 1, mc); R(fx + 4, my + 1, 1, 1, mc); }
    else { R(fx + 2, my, 2, 1, mc); }
  } else { // side, face's front at fx+5
    const ex = fx + 4;
    if (e === 'o') R(ex, fy + eyeRow, 1, 1, ec);
    else if (e === 'w') { R(ex, fy + eyeRow - 1, 1, 2, ec); R(ex - 1, fy + eyeRow, 1, 1, '#fff'); }
    else if (e === 'b') R(ex, fy + eyeRow, 1, 1, sk);
    else if (e === 'x') { R(ex, fy + eyeRow - 1, 1, 1, ec); R(ex, fy + eyeRow + 1, 1, 1, ec); R(ex - 1, fy + eyeRow, 1, 1, ec); R(ex + 1, fy + eyeRow, 1, 1, ec); }
    else if (e === 'h') { R(ex, fy + eyeRow, 1, 1, ec); R(ex - 1, fy + eyeRow - 1, 2, 1, ec); }
    else if (e === 'g') { R(ex - 1, fy + eyeRow, 2, 1, ec); }
    else if (e === 'u') { R(ex, fy + eyeRow, 1, 1, ec); R(ex - 1, fy + eyeRow - 1, 2, 1, ec); }
    const my = fy + mouthRow;
    if (m === 's') { R(fx + 4, my, 2, 1, mc); R(fx + 5, my - 1, 1, 1, mc); }
    else if (m === 'o') { R(fx + 4, my - 1, 2, 2, '#4a1620'); }
    else if (m === 't') { R(fx + 4, my, 2, 1, '#4a1620'); }
    else if (m === 'g') { R(fx + 3, my, 3, 1, mc); R(fx + 4, my, 2, 1, '#fff'); }
    else if (m === 'f') { R(fx + 4, my + 1, 2, 1, mc); R(fx + 4, my, 1, 1, mc); }
    else R(fx + 4, my, 2, 1, mc);
  }
}

// ---------- pose generator -----------------------------------------------------
// returns P for view kind ('f','b','s'). a: anim, t: time, hang: default arm length, who: 's2'|'s3'|npc
function _ch_pose(a, t, v, sp, who, extra) {
  const hang = sp.arm;
  const P = { bob: 0, hx: 0, lf: [0, 0], rf: [0, 0], al: null, ar: null, eyes: 'o', mouth: 's', dx: 0, dy: 0, k: '', sway: 0, item: null, ph: 0 };
  const side = v === 's';
  const blink = (t % 3.4) > 3.25;
  if (blink) P.eyes = 'b';
  const ph4 = Math.floor(t * 9) & 3; // walk phase (0.44s/cycle)
  const set = (k) => { P.k = a + k; };
  switch (a) {
    case 'walk': {
      const p = Math.floor(t * 9.5) & 3; set(p); P.ph = p;
      if (side) {
        if (p === 0) { P.rf = [3, 0]; P.lf = [-3, 0]; P.bob = 1; P.ar = [-2, hang - 1]; P.al = [2, hang - 1]; }
        else if (p === 1) { P.rf = [0, 2]; P.lf = [0, 0]; P.bob = 0; P.ar = [0, hang]; P.al = [0, hang]; }
        else if (p === 2) { P.rf = [-3, 0]; P.lf = [3, 0]; P.bob = 1; P.ar = [2, hang - 1]; P.al = [-2, hang - 1]; }
        else { P.lf = [0, 2]; P.rf = [0, 0]; P.bob = 0; P.ar = [0, hang]; P.al = [0, hang]; }
        P.sway = (p === 0 || p === 2) ? 1 : 0;
      } else {
        if (p === 0) { P.lf = [0, 2]; P.bob = 0; P.ar = [0, hang - 1]; P.al = [0, hang]; }
        else if (p === 2) { P.rf = [0, 2]; P.bob = 0; P.al = [0, hang - 1]; P.ar = [0, hang]; }
        else { P.bob = 1; }
        P.sway = p & 1;
      }
      break;
    }
    case 'run': {
      const p = Math.floor(t * 12) & 3; set(p); P.ph = p;
      if (side) {
        P.hx = 1;
        if (p === 0) { P.rf = [4, 0]; P.lf = [-4, 2]; P.bob = 1; P.ar = [-3, hang - 3]; P.al = [4, hang - 3]; }
        else if (p === 1) { P.rf = [0, 3]; P.lf = [-2, 1]; P.bob = 0; P.ar = [-1, hang - 2]; P.al = [2, hang - 2]; }
        else if (p === 2) { P.rf = [-4, 2]; P.lf = [4, 0]; P.bob = 1; P.ar = [4, hang - 3]; P.al = [-3, hang - 3]; }
        else { P.lf = [0, 3]; P.rf = [-2, 1]; P.bob = 0; P.ar = [2, hang - 2]; P.al = [-1, hang - 2]; }
        P.sway = 2;
      } else {
        if (p === 0) { P.lf = [0, 3]; P.bob = 0; P.ar = [0, hang - 2]; P.al = [0, hang]; }
        else if (p === 2) { P.rf = [0, 3]; P.bob = 0; P.al = [0, hang - 2]; P.ar = [0, hang]; }
        else { P.bob = 1; P.lf = [0, p === 1 ? 0 : 0]; }
        P.sway = 1 + (p & 1);
      }
      break;
    }
    case 'jump': {
      const up = t < 0.2; set(up ? 'u' : 'd');
      P.eyes = up ? 'w' : 'o'; P.mouth = 'o';
      if (side) { P.rf = [3, 3]; P.lf = [-2, 2]; P.ar = [3, -3]; P.al = [-1, -2]; P.bob = -1; }
      else { P.lf = [0, 2]; P.rf = [0, 2]; P.al = [-1, up ? -2 : hang - 3]; P.ar = [1, up ? -2 : hang - 3]; P.bob = -1; }
      P.sway = up ? 0 : 3;
      break;
    }
    case 'land': {
      const q = t < 0.1 ? 2 : 1; set(q); P.bob = q;
      P.mouth = 't';
      if (side) { P.rf = [2, 0]; P.lf = [-2, 0]; P.ar = [3, hang - 2]; P.al = [-2, hang - 2]; }
      else { P.lf = [-1, 0]; P.rf = [1, 0]; P.al = [-1, hang - 2]; P.ar = [1, hang - 2]; }
      break;
    }
    case 'hurt': {
      const q = t < 0.12 ? 0 : 1; set(q); P.eyes = 'x'; P.mouth = 'o'; P.bob = 1; P.dx = q ? 0 : ((Math.floor(t * 40) & 1) ? 1 : -1);
      P.hx = -1;
      if (side) { P.rf = [2, 0]; P.lf = [-3, 0]; P.ar = [-4, -2]; P.al = [-1, -4]; }
      else { P.lf = [-1, 0]; P.rf = [1, 0]; P.al = [-2, -3]; P.ar = [2, -3]; }
      break;
    }
    case 'victory': {
      const q = Math.floor(t * 4) & 1; set(q); P.eyes = q ? 'h' : 'h'; P.mouth = 'g'; P.bob = q ? 0 : 1;
      if (who === 's3') { // one arm up, chest out
        if (side) { P.ar = [3, -5]; P.al = [-2, hang - 1]; P.hx = 0; } else { P.ar = [1, -5]; P.al = [-1, hang - 2]; }
      } else {
        if (side) { P.ar = [3, -5]; P.al = [-3, -4]; } else { P.ar = [1, -5]; P.al = [-1, -5]; }
      }
      break;
    }
    case 'talk': {
      const q = Math.floor(t * 8) & 1; set(q + (Math.floor(t * 2.5) & 1) * 2);
      P.mouth = q ? 'o' : 't';
      if ((Math.floor(t * 2.5) & 1)) { if (side) P.ar = [3, hang - 3]; else P.ar = [1, hang - 3]; }
      P.bob = Math.floor(t * 1.6) & 1;
      break;
    }
    case 'scared': {
      P.eyes = 'w'; P.mouth = 'o'; P.dx = (Math.floor(t * 18) & 1) ? 1 : 0; set(P.dx);
      if (side) { P.ar = [3, -2]; P.al = [2, -3]; } else { P.al = [2, -3]; P.ar = [-2, -3]; }
      P.lf = [0, 0];
      break;
    }
    case 'salute': {
      set('');
      if (side) P.ar = [3, -5]; else P.ar = [-3, -5];
      P.bob = 0; P.mouth = 'f';
      break;
    }
    default: { // idle
      const b = Math.floor(t * 1.7) & 1; set(b + (blink ? 2 : 0)); P.bob = b;
      if (b) { P.ar = [0, hang]; P.al = [0, hang]; }
    }
  }
  return P;
}

// ---------- held items (recorder / sonic screwdriver) --------------------------
function _ch_items(R, v, G, P, sp) {
  if (!P.item || v === 'b' && P.item === 'recorder') return;
  const S = G.S0;
  let hx, hy;
  if (v === 's') { hx = -1 + (P.ar ? P.ar[0] : 0); hy = S + 1 + (P.ar ? P.ar[1] : sp.arm); }
  else { hx = sp.sx - sp.aw + (P.ar ? P.ar[0] : 0); hy = S + 1 + (P.ar ? P.ar[1] : sp.arm); }
  if (P.item === 'recorder') {
    const wood = '#c98a3c', woodD = '#8a5a24', hole = '#2a1a10';
    if (v === 's') { const mx = 4 + G.hx, my = S - 2; R(mx - 1, my, 7, 2, woodD); R(mx - 1, my, 7, 1, wood); R(mx + 1, my, 1, 1, hole); R(mx + 3, my, 1, 1, hole); R(mx + 5, my, 1, 1, hole); G.tip = [mx + 5, my - 1]; }
    else { const mx = 0 + G.hx; R(mx - 1, S - 1, 2, 7, woodD); R(mx - 1, S - 1, 1, 7, wood); R(mx - 1, S + 1, 1, 1, hole); R(mx - 1, S + 3, 1, 1, hole); R(mx - 1, S + 5, 1, 1, hole); G.tip = [mx, S + 6]; }
    return;
  }
  // sonic: rod along idir
  const d = P.idir || [0, -1], n = P.ilen || 4;
  const cx = hx + 1, cy = hy;
  for (let i = 0; i < n; i++) { const px_ = cx + d[0] * i, py_ = cy + d[1] * i; R(px_, py_, 1, 1, i === n - 1 ? '#7be6ff' : (i & 1 ? '#aab4c4' : '#dfe6f2')); }
  R(cx - 0, cy, 1, 1, '#4a6a9a');
  G.tip = [cx + d[0] * n, cy + d[1] * n];
}

// ---------- the two Doctors ---------------------------------------------------
function _ch_curls(R, x0, y0, w, h, shade, hi, seed) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const m = (x * 3 + y * 5 + (seed || 0)) % 7;
    if (m === 0) R(x0 + x, y0 + y, 1, 1, shade); else if (m === 3) R(x0 + x, y0 + y, 1, 1, hi);
  }
}
function _ch_hair(R, spans, base, shade, hi) {
  for (const [x0, y0, w, h] of spans) {
    R(x0, y0, w, h, base);
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const u = (x + ((y >> 1) & 1) * 2 + 9) % 4, v = y & 1;
      if (v === 0 && u === 0) R(x, y, 1, 1, hi); else if (v === 1 && (u === 2 || u === 3)) R(x, y, 1, 1, shade);
    }
  }
}
const _ch_S2 = {
  L: 6, th: 8, lx: 3, lw: 2, sx: 7, aw: 2, arm: 6, h: 24,
  skin: '#f2c9a2', skinD: '#d29c78', shoe: '#14101a', shoeHi: '#3a3446',
  sleeve: '#2e2c3a', sleeveD: '#1c1a26', cuff: '#f4f0e6',
  legCol: (x, y) => ((x + y) & 1) ? '#c4c4d0' : '#24242c',
  torso(R, v, G, P) {
    const S = G.S0, H = G.H0 - 1, c = '#2e2c3a', h = '#52506a', d = '#16141f', w = '#f4f0e6', bt = '#1a1a26';
    if (v === 's') {
      R(-4, S, 8, 2, c); R(-5, S + 2, 10, H - S + 1, c); R(-7, S + 2, 2, 5, c); R(-6, S + 1, 1, 6, h);
      R(-8, H + 1, 13, 2, c); R(-8, H + 2, 13, 1, d); R(-4, S, 3, 1, h); R(4, S + 2, 1, H - S + 2, d); R(-1, S + 3, 1, H - S - 3, d);
      R(-3, H, 2, 1, h); R(1, S + 5, 2, 1, h);
      R(3, S, 1, 4, w); R(2, S, 3, 2, bt); R(3, S, 1, 1, '#555'); R(3, S + 1, 1, 1, '#0a0a12');
    } else {
      R(-5, S, 10, 2, c); R(-6, S + 2, 12, H - S + 1, c); R(-7, H, 14, 2, c); R(-7, H + 2, 14, 1, d);
      R(-5, S, 3, 1, h); R(-6, S + 2, 1, H - S - 2, h); R(-5, S + 3, 1, 3, h); R(5, S + 2, 1, H - S + 1, d); R(6, H + 1, 1, 1, d);
      if (v === 'f') {
        R(-1, S, 2, 3, w); R(-2, S, 1, 2, w); R(1, S, 1, 2, w); R(-3, S + 1, 2, 5, d); R(1, S + 1, 2, 5, d); R(-3, S + 1, 1, 4, h); R(0, S + 3, 1, H - S - 1, d);
        R(-5, H - 1, 2, 1, d); R(3, H - 1, 2, 1, d); R(-1, S + 5, 1, 1, '#8a88a6'); R(-1, S + 7, 1, 1, '#8a88a6'); R(-3, H + 1, 1, 1, h);
        R(-3, S + 1, 3, 2, bt); R(0, S + 1, 2, 1, bt); R(-1, S + 1, 1, 1, '#0a0a12'); R(-3, S + 1, 1, 1, '#666'); R(-2, S + 3, 1, 1, d);
      } else { R(0, S + 2, 1, H - S + 1, d); R(-1, H + 1, 2, 2, d); R(-3, S + 3, 6, 1, h); R(-5, H - 2, 1, 2, h); }
    }
  },
  head(R, v, G, P) {
    const S = G.S0, hr = '#14121c', hh = '#4c4a66', sk = '#f2c9a2', sd = '#d29c78', hx = G.hx + (v === 's' ? 1 : 0);
    const X = (x, y, w, h, c) => R(x + hx, y, w, h, c);
    if (v === 'f') {
      X(-3, S - 9, 6, 1, hr); X(-5, S - 8, 10, 1, hr); X(-6, S - 7, 12, 3, hr);
      X(-6, S - 4, 2, 4, hr); X(4, S - 4, 2, 4, hr); X(-5, S, 1, 1, hr); X(4, S, 1, 1, hr);
      X(-4, S - 4, 8, 4, sk); X(3, S - 3, 1, 3, sd);
      X(-4, S - 8, 3, 1, hh); X(-5, S - 7, 2, 1, hh); X(1, S - 7, 3, 1, hh); X(-6, S - 5, 1, 2, hh);
      X(0, S - 1, 1, 1, sd);
      _ch_face(R, { v: 'f', eyes: G.eyes, mouth: G.mouth === 's' ? 'g' : G.mouth }, -3 + hx, S - 5, 2, 4, { skinD: sd });
      X(-3, S - 4, 2, 1, hr); X(1, S - 4, 2, 1, hr);
    } else if (v === 'b') {
      X(-3, S - 9, 6, 1, hr); X(-5, S - 8, 10, 1, hr); X(-6, S - 7, 12, 7, hr);
      X(-5, S, 10, 1, hr); X(-4, S + 1, 8, 1, hr);
      X(-4, S - 8, 3, 1, hh); X(-5, S - 6, 2, 1, hh); X(1, S - 5, 3, 1, hh); X(-4, S - 3, 2, 1, hh); X(2, S - 1, 2, 1, '#2a2840');
    } else {
      X(-4, S - 9, 7, 1, hr); X(-6, S - 8, 10, 1, hr); X(-7, S - 7, 12, 2, hr); X(0, S - 5, 5, 1, hr);
      X(-7, S - 4, 6, 5, hr); X(-2, S - 4, 2, 3, hr); X(-6, S + 1, 4, 1, hr);
      X(-1, S - 4, 5, 4, sk); X(4, S - 3, 1, 2, sk); X(4, S - 2, 1, 1, sd); X(-2, S - 1, 1, 1, sd);
      X(0, S - 4, 5, 1, hr);
      X(-4, S - 8, 3, 1, hh); X(0, S - 7, 3, 1, hh); X(-6, S - 5, 1, 2, hh);
      _ch_face(R, { v: 's', eyes: G.eyes, mouth: G.mouth === 's' ? 'g' : G.mouth }, -2 + hx, S - 5, 2, 4, { skinD: sd });
    }
  },
  deco(R, v, G, P, st) { if (st === 'arms') _ch_items(R, v, G, P, _ch_S2); }
};
const _ch_S3 = {
  L: 7, th: 9, lx: 3, lw: 2, sx: 7, aw: 2, arm: 7, h: 28,
  skin: '#f4cba6', skinD: '#d49e7a', shoe: '#14101a', shoeHi: '#3a3446',
  sleeve: '#b01a32', sleeveD: '#701024', cuff: '#f4f4fb',
  legCol: (x, y) => ((x & 1) ? '#3e3e5a' : '#32324a'),
  torso(R, v, G, P) {
    const S = G.S0, H = G.H0, jc = '#a8162e', jh = '#cc2c44', jd = '#6e0e20', lp = '#4a0c1c';
    if (v === 'b') return;
    if (v === 's') {
      R(-4, S, 8, H + 2 - S, jc); R(-4, S + 1, 1, H - S - 1, jh); R(3, S + 1, 1, H - S, jd); R(-4, H + 1, 8, 1, jd);
      R(2, S, 2, 4, lp); R(3, S + 4, 1, 3, lp); R(3, S + 1, 2, 5, '#f4f4fb'); R(4, S + 2, 1, 1, '#c8cce0'); R(4, S + 4, 1, 1, '#c8cce0');
      R(2, S, 3, 2, '#14121a'); R(3, S, 1, 1, '#3a3648');
      R(-4, S + 7, 8, 1, jd); R(2, H - 1, 2, 1, jd);
    } else {
      R(-5, S, 10, H + 2 - S, jc); R(-5, S + 1, 1, H - S - 1, jh); R(-4, S + 1, 1, 2, jh); R(4, S + 1, 1, H - S, jd); R(-5, H + 1, 10, 1, jd);
      R(-4, S, 2, 3, lp); R(-3, S + 3, 2, 3, lp); R(2, S, 2, 3, lp); R(1, S + 3, 2, 3, lp);
      R(-2, S, 4, 3, '#f4f4fb'); R(-1, S + 3, 2, 4, '#f4f4fb');
      R(-2, S + 2, 4, 1, '#c8cce0'); R(-1, S + 4, 2, 1, '#c8cce0'); R(-1, S + 6, 2, 1, '#c8cce0');
      R(-3, S, 2, 2, '#14121a'); R(1, S, 2, 2, '#14121a'); R(-1, S, 2, 2, '#05040a'); R(-3, S, 1, 1, '#3a3648');
      R(-3, S + 4, 1, 1, '#f4f4fb'); R(2, S + 4, 1, 1, '#f4f4fb'); R(-3, S + 6, 1, 1, '#f4f4fb'); R(2, S + 6, 1, 1, '#f4f4fb');
      R(-5, S + 7, 10, 1, jd); R(0, S + 8, 1, 1, '#e8c050'); R(-4, S + 8, 1, 1, jd); R(2, H - 1, 2, 1, jd);
    }
  },
  head(R, v, G, P) {
    const S = G.S0, hr = '#ece6e2', hs = '#aea6bc', hh = '#ffffff', sk = '#f4cba6', sd = '#d49e7a', hx = G.hx;
    const X = (x, y, w, h, c) => R(x + hx, y, w, h, c);
    const SW = (spans) => { // swept-back silver: flat fill with diagonal streaks
      for (const [x0, y0, w, h] of spans) {
        X(x0, y0, w, h, hr);
        for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const u = ((x < 0 ? -x : x + 1) + y * 3 + 40) & 7; if (u < 2) X(x, y, 1, 1, hh); else if (u === 5) X(x, y, 1, 1, hs); }
      }
    };
    if (v === 'f') {
      SW([[-2, S - 12, 4, 1], [-4, S - 11, 8, 1], [-5, S - 10, 10, 1], [-5, S - 9, 10, 4], [-5, S - 5, 1, 5], [4, S - 5, 1, 5]]);
      X(-4, S - 5, 8, 2, sk); X(-3, S - 5, 6, 6, sk); X(2, S - 4, 1, 5, sd); X(-4, S - 3, 1, 2, sk); X(3, S - 3, 1, 2, sd);
      X(-4, S - 5, 2, 1, hr); X(2, S - 5, 2, 1, hr); X(-1, S - 5, 2, 1, hr); X(-3, S - 5, 1, 1, hs); X(2, S - 5, 1, 1, hs);
      X(-3, S - 4, 2, 1, '#8a8090'); X(1, S - 4, 2, 1, '#8a8090');
      X(0, S - 3, 1, 3, sd); X(-1, S - 1, 2, 1, sd);
      X(-1, S + 1, 2, 1, sd);
      _ch_face(R, { v: 'f', eyes: G.eyes, mouth: G.mouth }, -3 + hx, S - 5, 2, 4, { skinD: sd });
    } else if (v === 'b') {
      SW([[-3, S - 11, 6, 1], [-5, S - 10, 10, 1], [-6, S - 9, 12, 9], [-5, S, 10, 1], [-4, S + 1, 8, 1]]);
      X(-3, S + 1, 6, 1, sd);
    } else {
      SW([[-4, S - 11, 7, 1], [-6, S - 10, 10, 1], [-7, S - 9, 11, 3], [-8, S - 6, 6, 7], [-3, S - 6, 2, 2], [-7, S + 1, 4, 1]]);
      X(-2, S - 5, 5, 6, sk); X(3, S - 4, 1, 3, sk); X(-3, S - 3, 1, 2, sd);
      X(3, S - 3, 3, 2, sk); X(5, S - 2, 1, 1, sd); X(-1, S - 3, 1, 1, sd);
      X(1, S - 4, 3, 1, '#8a8090');
      X(-1, S - 1, 1, 1, sd);
      _ch_face(R, { v: 's', eyes: G.eyes, mouth: G.mouth }, -3 + hx, S - 5, 2, 4, { skinD: sd });
    }
  },
  deco(R, v, G, P, st) {
    const S = G.S0, H = G.H0, c = '#1c1824', ch = '#322c44', rd = '#b81e30', sw = P.sway || 0;
    if (st === 'under' && v !== 'b') {
      if (v === 'f') {
        R(-8, S + 1, 3, H + 3 - S, c); R(5, S + 1, 3, H + 3 - S, c);
        R(-9 - (sw & 1), H - 1, 4, 5, c); R(5, H - 1, 4 + (sw & 1), 5, c);
        R(-8, S + 2, 1, H - S, ch); R(7, S + 3, 1, H - S - 1, ch);
        R(-9 - (sw & 1), H + 3, 4, 1, rd); R(5, H + 3, 4 + (sw & 1), 1, rd); R(-6, S + 3, 1, H - S - 2, rd); R(5, S + 3, 1, H - S - 2, rd);
        R(-5, S - 2, 2, 3, c); R(3, S - 2, 2, 3, c); R(-4, S - 1, 1, 2, rd); R(3, S - 1, 1, 2, rd);
      } else {
        R(-7 - sw, S, 4 + sw, H + 4 - S, c); R(-8 - sw, H - 2, 5 + sw, 6, c);
        R(-7 - sw, S + 2, 1, H - S, ch);
        R(-8 - sw, H - 2, 1, 6, rd); R(-8 - sw, H + 3, 5 + sw, 1, rd); R(-4, S + 2, 1, H - S - 2, rd);
        R(-4, S - 2, 2, 3, c); R(-3, S - 1, 1, 2, rd);
      }
    } else if (st === 'body' && v === 'b') {
      R(-7, S, 14, H + 4 - S, c); R(-9 - (sw & 1), H - 2, 18 + 2 * (sw & 1), 6, c);
      R(-7, S + 1, 2, H - S - 1, ch); R(0, S + 2, 1, H + 2 - S, '#100e16'); R(-4, S + 3, 1, H - S - 3, ch); R(3, S + 4, 1, H - S - 4, '#100e16');
      for (let i = -9; i < 9; i += 2) R(i, H + 2, 1, 1, rd);
      R(-9 - (sw & 1), H + 3, 18 + 2 * (sw & 1), 1, rd);
      R(-5, S - 2, 10, 2, c); R(-5, S - 1, 10, 1, ch); R(-4, S - 1, 1, 1, rd); R(3, S - 1, 1, 1, rd);
    } else if (st === 'arms') _ch_items(R, v, G, P, _ch_S3);
  }
};

// Doctor-specific pose layers (attack/special/ko/crawl)
function _ch_docPose(who, a, t, v) {
  const sp = who === 's3' ? _ch_S3 : _ch_S2, side = v === 's', hang = sp.arm;
  if (a === 'attack') {
    const q = t < 0.1 ? 0 : t < 0.22 ? 1 : t < 0.34 ? 2 : 3;
    const P = _ch_pose('idle', 0, v, sp, who); P.k = 'at' + q; P.eyes = q === 1 ? 'h' : 'o'; P.mouth = q === 1 ? 'o' : 't'; P.q = q;
    if (who === 's3') {
      if (q === 0) { P.bob = 1; P.hx = -1; if (side) { P.ar = [-2, -6]; P.al = [0, hang - 2]; P.lf = [-2, 0]; P.rf = [2, 0]; } else { P.ar = [0, -6]; P.al = [0, hang - 2]; P.lf = [-1, 0]; P.rf = [1, 0]; } }
      else if (q === 1) { P.bob = 2; P.hx = 2; P.dx = 3; if (side) { P.ar = [6, 1]; P.al = [-1, hang - 3]; P.rf = [3, 0]; P.lf = [-3, 0]; } else { P.ar = [-3, hang - 1]; P.al = [1, hang - 3]; P.rf = [2, 0]; P.lf = [-2, 0]; } }
      else if (q === 2) { P.bob = 1; P.hx = 1; P.dx = 2; if (side) { P.ar = [5, 2]; P.rf = [3, 0]; P.lf = [-2, 0]; } else { P.ar = [-2, hang]; } }
      else { P.hx = 0; P.dx = 0; if (side) P.ar = [2, hang - 2]; }
    } else {
      if (q === 0) { P.bob = 2; P.hx = -1; P.eyes = 'h'; if (side) { P.ar = [-2, hang - 3]; P.al = [-3, hang - 2]; P.lf = [-2, 0]; P.rf = [2, 0]; } else { P.al = [-1, hang - 3]; P.ar = [1, hang - 3]; P.lf = [-1, 0]; P.rf = [1, 0]; } }
      else if (q === 1) { P.bob = -2; P.hx = 2; P.dx = 3; P.lf = [-2, 2]; P.rf = [3, 3]; if (side) { P.ar = [6, 0]; P.al = [5, -2]; } else { P.al = [-1, -3]; P.ar = [1, -3]; P.lf = [0, 3]; P.rf = [0, 3]; } }
      else if (q === 2) { P.bob = 1; P.dx = 2; P.hx = 1; if (side) { P.ar = [5, 2]; P.al = [4, 1]; P.rf = [3, 0]; P.lf = [-2, 0]; } else { P.al = [-1, hang - 3]; P.ar = [1, hang - 3]; } }
    }
    return P;
  }
  if (a === 'special') {
    const P = _ch_pose('idle', 0, v, sp, who);
    if (who === 's3') {
      const q = Math.floor(t * 8) & 1; P.k = 'sp' + q; P.bob = 0; P.mouth = 't'; P.eyes = 'h';
      if (side) { P.ar = [6, 0]; P.item = 'sonic'; P.idir = [1, 0]; P.ilen = 4; P.hx = 1; P.rf = [2, 0]; P.lf = [-2, 0]; }
      else if (v === 'f') { P.ar = [1, -2]; P.al = [-1, hang - 3]; P.item = 'sonic'; P.idir = [1, -1]; P.ilen = 4; }
      else { P.ar = [1, -2]; P.item = 'sonic'; P.idir = [1, -1]; P.ilen = 4; }
    } else {
      const ph = Math.floor(t / 1.2) & 1, q = Math.floor(t * 6) & 1;
      if (!ph) { // recorder
        P.k = 'rc' + q; P.eyes = q ? 'o' : 'o'; P.mouth = 'n'; P.bob = q;
        P.item = 'recorder';
        if (side) { P.ar = [3, -1]; P.al = [2, 0]; } else { P.ar = [-3, -2]; P.al = [3, -2]; }
        P.hx = side ? 1 : 0;
      } else { // sonic wave
        const w = Math.floor(t * 7) % 4; P.k = 'sw' + w; P.eyes = 'h'; P.mouth = 'g'; P.item = 'sonic'; P.bob = w & 1;
        P.idir = [(w === 0 ? -1 : w === 2 ? 1 : 0), -1]; P.ilen = 4;
        if (side) { P.ar = [3 + (w === 2 ? 1 : 0), -4]; } else { P.ar = [1, -5]; }
      }
    }
    return P;
  }
  return null;
}
function _ch_docLy(R, sp, who, t, G) { // lying down KO (facing right: head at left)
  const s3 = who === 's3';
  const skin = sp.skin, sd = sp.skinD;
  if (s3) {
    const c = '#1c1824', rd = '#b81e30';
    R(-10, -3, 22, 3, c); R(-10, -1, 22, 1, rd); R(-12, -2, 3, 2, c);
    R(-3, -7, 8, 5, '#a8162e'); R(-3, -7, 8, 1, '#cc2c44'); R(4, -7, 1, 5, '#6e0e20'); R(-3, -4, 1, 1, '#f4f4fb'); R(-2, -7, 1, 4, '#f4f4fb');
    R(5, -6, 8, 3, '#3e3e5a'); R(5, -6, 8, 1, '#4e4e6e'); R(13, -6, 2, 3, '#14101a'); R(13, -4, 2, 1, '#14101a');
    R(-12, -9, 8, 7, '#ece6e2'); R(-13, -8, 1, 4, '#ece6e2'); R(-11, -3, 6, 1, '#b4acbc'); R(-10, -8, 2, 1, '#fff'); R(-6, -9, 2, 1, '#fff');
    R(-10, -6, 5, 4, skin); R(-4, -5, 1, 2, skin); R(-9, -5, 1, 1, '#1a1420'); R(-7, -5, 1, 1, '#1a1420'); R(-9, -4, 1, 1, '#1a1420'); R(-7, -4, 1, 1, '#1a1420'); R(-8, -3, 2, 1, '#a0463e');
    R(-3, -3, 1, 1, sd); R(-3, -7, 0, 0, sd);
    R(-1, -4, 6, 1, '#f4f4fb'); R(-2, -2, 3, 1, '#a8162e');
  } else {
    const c = '#2c2a3a', h = '#4a4866';
    R(-4, -7, 11, 6, c); R(-4, -7, 11, 1, h); R(-4, -2, 11, 1, '#181622'); R(-5, -5, 1, 3, c); R(-1, -6, 1, 5, '#181622');
    R(6, -5, 8, 3, '#c09a54'); R(6, -5, 8, 1, '#5a4430'); R(8, -4, 2, 1, '#5a4430'); R(11, -4, 2, 1, '#5a4430'); R(13, -5, 2, 3, '#14101a');
    R(-11, -9, 8, 7, '#1c1a24'); R(-12, -8, 1, 4, '#1c1a24'); R(-10, -10, 4, 1, '#1c1a24'); R(-9, -8, 3, 1, '#403e58');
    R(-9, -6, 5, 5, skin); R(-4, -6, 1, 3, skin); R(-9, -6, 5, 1, '#1c1a24');
    R(-8, -5, 1, 1, '#1a1420'); R(-6, -5, 1, 1, '#1a1420'); R(-8, -4, 1, 1, '#1a1420'); R(-6, -4, 1, 1, '#1a1420'); R(-7, -2, 2, 1, '#a0463e');
    R(-3, -3, 1, 1, '#2a3a9a'); R(-3, -4, 2, 1, '#2a3a9a');
    R(3, -3, 1, 1, sd);
  }
}
function _ch_docCrawl(R, sp, who, v, ph) {
  const s3 = who === 's3';
  const skin = sp.skin, sd = sp.skinD;
  const c = s3 ? '#a8162e' : '#363450', h = s3 ? '#cc2c44' : '#5a5878', dk = s3 ? '#6e0e20' : '#1e1c2e';
  const hr = s3 ? '#ece6e2' : '#1c1a24', hh = s3 ? '#ffffff' : '#403e58';
  const t1 = s3 ? '#3e3e5a' : '#c09a54', t2 = s3 ? '#2e2e46' : '#5a4430';
  const sl1 = s3 ? '#b01a32' : '#4a4864', sl2 = s3 ? '#701024' : '#2a2840';
  const a = ph & 1;
  if (v === 's') {
    if (s3) { R(-14, -9, 8, 7, '#1c1824'); R(-14, -3, 8, 1, '#b81e30'); }
    R(-8, -7, 10, 5, c); R(-8, -7, 10, 1, h); R(-8, -3, 10, 1, dk); R(-9, -6, 1, 3, c);
    R(-12, -5 + a, 4, 2, t1); R(-12, -3 + a, 4, 1, t2); R(-14, -3 + a, 2, 1, '#14101a');
    R(-6 - a * 2, -2 + a, 3, 2, t1); R(-8 - a * 2, -1, 2, 1, '#14101a');
    R(0 + a * 2, -3, 2, 3, sl1); R(1 + a * 2, -1, 2, 1, skin);
    R(2 - a * 2, -4, 2, 4, sl2); R(3 - a * 2, -1, 2, 1, skin);
    R(2, -9, 5, 6, skin); R(7, -7, 1, 2, skin); R(7, -6, 1, 1, sd); R(5, -7, 1, 1, '#1a1420'); R(5, -5, 2, 1, '#a0463e');
    R(0, -12, 7, 3, hr); R(-1, -11, 3, 4, hr); R(2, -9, 3, 1, hr); R(6, -9, 1, 1, hr); R(1, -12, 3, 1, hh); R(-2, -9, 3, 4, hr);
  } else {
    R(-6, -7, 12, 5, c); R(-6, -7, 12, 1, h); R(-6, -3, 12, 1, dk); R(5, -6, 1, 4, dk);
    if (v === 'f') {
      R(-4, -13, 8, 5, hr); R(-6, -11, 12, 3, hr); R(-3, -8, 6, 4, skin); R(-3, -9, 6, 1, hr); R(-1, -9, 1, 1, hr);
      R(-2, -7, 1, 1, '#1a1420'); R(1, -7, 1, 1, '#1a1420'); R(-1, -5, 2, 1, '#a0463e');
      R(-2, -13, 3, 1, hh); R(0, -4, 1, 1, s3 ? '#262a70' : '#2a3a9a');
    } else { R(-4, -13, 8, 6, hr); R(-6, -12, 12, 7, hr); R(-4, -13, 3, 1, hh); R(1, -10, 3, 1, hh); }
    R(-8, -3 - a, 3, 3, sl1); R(-8, -1, 3, 1, skin);
    R(5, -3 - (1 - a), 3, 3, sl2); R(5, -1, 3, 1, skin);
    R(-4, -1, 3, 1, '#14101a'); R(1, -1, 3, 1, '#14101a');
  }
}
function drawDoctor(c, who, x, y, o) {
  try {
    o = o || {};
    if (who !== 's2' && who !== 's3') who = 's3';
    const sp = who === 's3' ? _ch_S3 : _ch_S2;
    let a = o.anim || 'idle', dir = _ch_dirs[o.dir] ? o.dir : 'down', t = o.t || 0;
    const z = Math.round(o.z || 0);
    const v = dir === 'up' ? 'b' : dir === 'down' ? 'f' : 's', mir = dir === 'left';
    const alpha = o.alpha === undefined ? 1 : o.alpha;
    // shadow
    if (alpha > 0) _ch_shadow(c, x, y, (a === 'ko' ? 24 : 13) - Math.min(6, z >> 1), (alpha) * (a === 'ko' ? 0.3 : 0.32));
    let spr, P = null, extraX = 0, extraY = 0;
    if (a === 'ko') {
      const k = 'ko|' + who + '|' + mir;
      spr = _ch_memo(k, () => _ch_sprite(48, 28, 24, 22, (cx, ox, oy) => {
        const R = (X, Y, w, h, col) => { if (mir) X = -X - w; cx.fillStyle = col; cx.fillRect(ox + X, oy + Y, w, h); };
        _ch_docLy(R, sp, who, t, null);
      }, '#0e0b16'));
      _ch_put(c, spr, x, y - z, o);
      if (alpha > 0 && !o.flash) { // dizzy stars
        const hxp = (mir ? 1 : -1) * 8;
        for (let i = 0; i < 3; i++) { const an = t * 4 + i * 2.1; const sx = Math.round(x + hxp + Math.cos(an) * 6), sy = Math.round(y - z - 10 + Math.sin(an) * 2); px(c, sx, sy, 2, 2, '#ffe27a'); px(c, sx, sy - 1, 1, 1, '#fff6c0'); }
      }
      return;
    }
    if (a === 'crawl') {
      const ph = Math.floor(t * 6) & 3, k = 'cr|' + who + '|' + v + '|' + mir + '|' + ph;
      spr = _ch_memo(k, () => _ch_sprite(48, 28, 24, 24, (cx, ox, oy) => {
        const R = (X, Y, w, h, col) => { if (mir) X = -X - w; cx.fillStyle = col; cx.fillRect(ox + X, oy + Y, w, h); };
        _ch_docCrawl(R, sp, who, v, ph);
      }, '#0e0b16'));
      _ch_put(c, spr, x, y - z, { alpha, flash: o.flash, active: o.active });
      if (o.active && alpha > 0) _ch_marker(c, x, y - z - 16);
      return;
    }
    P = _ch_docPose(who, a, t, v);
    if (!P) P = _ch_pose(a === 'idle' || a === 'walk' || a === 'run' || a === 'jump' || a === 'land' || a === 'hurt' || a === 'victory' ? a : 'idle', t, v, sp, who);
    if (a === 'special' && who === 's2' && P.mouth === 'n') P.mouth = (Math.floor(t * 6) & 1) ? 'o' : 't';
    const key = ['d', who, v, mir, P.k, P.eyes, P.mouth, P.hx, P.bob, P.item || ''].join('|');
    spr = _ch_memo(key, () => {
      const info = {};
      const s = _ch_sprite(52, 56, 26, 46, (cx, ox, oy) => {
        const R = (X, Y, w, h, col) => { if (mir) X = -X - w; cx.fillStyle = col; cx.fillRect(ox + X, oy + Y, w, h); };
        const G = _ch_human(R, sp, v, P);
        if (G.tip) info.tip = [mir ? -G.tip[0] : G.tip[0], G.tip[1]];
      }, '#0e0b16');
      s.tip = info.tip; return s;
    });
    extraX = P.dx || 0; extraY = 0;
    if (v === 'f') { extraY = (a === 'attack' && P.dx) ? Math.abs(P.dx) : 0; extraX = 0; }
    else if (v === 'b') { extraY = (a === 'attack' && P.dx) ? -Math.abs(P.dx) : 0; extraX = 0; }
    else extraX = mir ? -(P.dx || 0) : (P.dx || 0);
    const bx = x + extraX, by = y - z + extraY;
    _ch_put(c, spr, bx, by, o);
    if (alpha <= 0) return;
    const hgt = sp.h;
    // effects
    if (a === 'special' && spr.tip && !o.flash) {
      const tx = bx + spr.tip[0], ty = by + spr.tip[1];
      const pulse = Math.floor(t * 14) & 3;
      if (P.item === 'sonic') {
        const pa = c.globalAlpha; c.globalAlpha = pa * alpha; c.fillStyle = '#9ff0ff'; c.fillRect(Math.round(tx) - 1, Math.round(ty), 3, 1); c.fillRect(Math.round(tx), Math.round(ty) - 1, 1, 3);
        if (pulse < 2) { c.fillStyle = '#ffffff'; c.fillRect(Math.round(tx), Math.round(ty), 1, 1); c.fillStyle = '#7be6ff'; c.fillRect(Math.round(tx) - 2, Math.round(ty), 1, 1); c.fillRect(Math.round(tx) + 2, Math.round(ty), 1, 1); c.fillRect(Math.round(tx), Math.round(ty) - 2, 1, 1); c.fillRect(Math.round(tx), Math.round(ty) + 2, 1, 1); }
        if (who === 's3' && v === 's') { c.globalAlpha = pa * alpha * 0.55; c.fillStyle = '#7be6ff'; const L0 = mir ? -1 : 1; for (let i = 3; i < 12; i += 2) c.fillRect(Math.round(tx + L0 * i), Math.round(ty), 1, 1); }
        c.globalAlpha = pa;
      } else if (P.item === 'recorder') {
        for (let i = 0; i < 3; i++) {
          const ph = (t * 1.3 + i * 0.33) % 1, nx = Math.round(tx + (i - 1) * 4 + Math.sin(ph * 6 + i) * 2 + (mir ? -3 : 3)), ny = Math.round(ty - 3 - ph * 14);
          const pa = c.globalAlpha; c.globalAlpha = pa * alpha * (1 - ph * 0.7);
          c.fillStyle = '#ffe27a'; c.fillRect(nx, ny + 2, 2, 2); c.fillRect(nx + 1, ny - 1, 1, 3); c.fillRect(nx + 2, ny - 1, 1, 1);
          c.globalAlpha = pa;
        }
      }
    }
    if (a === 'attack' && P.q === 1 && !o.flash) { // strike arc
      const sx = mir ? -1 : 1, pa = c.globalAlpha; c.globalAlpha = pa * alpha * 0.85;
      c.fillStyle = '#f4f8ff';
      if (v === 's') { const ax = Math.round(bx + sx * 9), ay = Math.round(by - hgt * 0.6); if (who === 's3') { for (let i = 0; i < 5; i++) c.fillRect(ax + sx * (i < 3 ? i : 3) - (sx < 0 ? 1 : 0), ay - 4 + i * 2, 2, 1); } else { c.fillRect(ax, ay, 3, 1); c.fillRect(ax + sx * 2, ay - 2, 1, 5); } }
      else { const ay = Math.round(by + (v === 'f' ? 0 : -hgt * 0.6)); for (let i = 0; i < 6; i++) c.fillRect(Math.round(bx) - 7 + i * 2, ay - 8 + (i < 3 ? i : 5 - i), 2, 1); }
      c.globalAlpha = pa;
    }
    if (a === 'victory' && !o.flash) {
      for (let i = 0; i < 3; i++) { const ph = (t * 2 + i / 3) % 1, a2 = i * 2.1 + t * 3; const sx = Math.round(bx + Math.cos(a2) * 9), sy = Math.round(by - hgt - 2 - ph * 6); const pa = c.globalAlpha; c.globalAlpha = pa * alpha * (1 - ph); c.fillStyle = '#ffe27a'; c.fillRect(sx, sy, 1, 3); c.fillRect(sx - 1, sy + 1, 3, 1); c.globalAlpha = pa; }
    }
    if (o.active) _ch_marker(c, bx, by - hgt - 3 - (Math.floor(t * 3) & 1));
  } catch (e) { }
}
function _ch_marker(c, x, y) {
  x = Math.round(x); y = Math.round(y);
  c.fillStyle = '#0e0b16'; c.fillRect(x - 2, y - 1, 5, 1); c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y + 1, 1, 1);
  c.fillStyle = '#ffd24a'; c.fillRect(x - 1, y - 1, 3, 1); c.fillRect(x, y, 1, 1);
}

// ---------- NPCs -----------------------------------------------------------------
function _ch_npcSpec(d) {
  const sp = {
    L: d.L || 6, th: d.th || 7, lx: 3, lw: 2, sx: 7, aw: 2, arm: 6, h: d.h || 22,
    skin: d.skin || '#f0cba8', skinD: d.skinD || '#cf9c78', shoe: d.shoe || '#18131c', shoeHi: d.shoeHi || '#3c3446',
    sleeve: d.sl || d.jc, sleeveD: d.sd || d.jd, cuff: d.cuff, robe: d.robe, noShoeHi: !!d.noShoeHi,
    legCol: d.legs
  };
  sp.torso = function (R, v, G, P) {
    const S = G.S0, H = G.H0, jc = d.jc, jh = d.jh || d.jc, jd = d.jd;
    if (d.robe) {
      const sw = (P.lf[1] > 0 || P.rf[1] > 0) ? 1 : 0, bot = -1;
      R(-5, S, 10, 3, jc); R(-6, S + 3, 12, bot - S - 2, jc);
      R(-7, bot - 3, 14, 4, jc);
      R(-5, S, 1, 3, jh); R(-6, S + 3, 1, bot - S - 2, jh); R(5, S + 3, 1, bot - S - 2, jd); R(6, bot - 3, 1, 4, jd);
      R(-7, bot, 14, 1, jd); if (sw) { R(-7, bot, 3, 1, jc); R(4, bot - 1, 3, 1, jd); R(-6, bot + 0, 2, 1, d.shoe || '#18131c'); }
      if (v === 'f') { R(-1, S, 2, bot - S + 1, d.trim); R(-1, S + 1, 2, 1, d.trim2 || d.trim); R(-5, S + 7, 10, 1, d.trim); R(-6, bot - 1, 12, 1, d.trim); R(-2, S + 2, 4, 1, jd); }
      else if (v === 's') { R(2, S, 2, bot - S, d.trim); R(-6, bot - 1, 12, 1, d.trim); R(-5, S + 7, 10, 1, d.trim); }
      else { R(0, S + 1, 1, bot - S, jd); R(-6, bot - 1, 12, 1, d.trim); }
      return;
    }
    const wide = v === 's' ? 8 : 10, xx = -wide / 2;
    if (d.skirt) { // dress: bodice + flared short skirt
      R(xx, S, wide, 5, jc); R(xx - 1, S + 5, wide + 2, H - S - 3, d.skirt); R(xx - 1, H + 1, wide + 2, 1, d.skirtD);
      R(xx, S, 2, 4, jh); R(xx + wide - 1, S, 1, 5, jd); R(xx, S + 4, wide, 1, d.belt);
      if (v === 'f') { R(-2, S, 4, 1, d.collar); R(0, S + 1, 1, 3, d.collar); R(-1, S + 2, 2, 1, '#fff2a0'); R(-3, S + 6, 1, 2, d.skirtH || d.skirt); R(2, S + 6, 1, 2, d.skirtH || d.skirt); }
      if (v === 's') R(2, S, 2, 1, d.collar);
      return;
    }
    R(xx, S, wide, H + 2 - S, jc); R(xx, S + 1, 1, H - S, jh); R(xx + wide - 1, S + 1, 1, H - S, jd); R(xx, H + 1, wide, 1, jd);
    if (d.tweed) for (let y = S + 1; y < H + 1; y++) for (let x = xx + 1; x < xx + wide - 1; x++) if (((x * 7 + y * 3) % 5) === 0) R(x, y, 1, 1, d.tweed);
    if (v === 'f') {
      R(-2, S, 4, 4, d.shirt); R(-1, S + 4, 2, 2, d.shirt); R(-3, S, 1, 3, jd); R(2, S, 1, 3, jd);
      if (d.tie) { R(0, S + 1, 1, 5, d.tie); R(-1, S + 1, 2, 1, d.tie); }
      if (d.belt) { R(xx, H - 1, wide, 1, d.belt); R(-1, H - 1, 2, 1, '#d8c060'); }
      if (d.strap) { for (let i = 0; i < 6; i++) R(-4 + i, S + 1 + i, 1, 1, d.strap); R(-4, S + 1, 1, 6, 0 || d.strap); }
      if (d.pocket) { R(2, S + 4, 2, 2, d.pocket); R(2, S + 4, 2, 1, jh); }
      if (d.medal) { R(-4, S + 3, 2, 1, d.medal); R(-4, S + 4, 1, 1, '#c03030'); }
    } else if (v === 's') {
      R(2, S, 2, 3, d.shirt); if (d.tie) R(3, S + 1, 1, 4, d.tie); if (d.belt) R(xx, H - 1, wide, 1, d.belt);
      if (d.strap) for (let i = 0; i < 6; i++) R(-3 + i, S + 1 + i, 1, 1, d.strap);
    } else { R(0, S + 2, 1, H - S - 1, jd); if (d.belt) R(xx, H - 1, wide, 1, d.belt); }
  };
  sp.head = function (R, v, G, P) {
    const S = G.S0, hx = G.hx, sk = sp.skin, sd = sp.skinD;
    const X = (x, y, w, h, c) => R(x + hx, y, w, h, c);
    const hc = d.hair || '#6a4a2a', hs = d.hairS || hc, hh = d.hairH || hc;
    const hairSpans = (arr) => _ch_hair((x, y, w, h, c) => X(x, y, w, h, c), arr, hc, hs, hh);
    if (v === 'f') {
      if (d.style === 'bob') hairSpans([[-4, S - 8, 8, 1], [-5, S - 7, 10, 2], [-5, S - 5, 2, 6], [3, S - 5, 2, 6], [-3, S - 5, 6, 1]]);
      else if (d.style === 'short' || d.style === 'grey') hairSpans([[-3, S - 7, 6, 1], [-4, S - 6, 8, 2], [-4, S - 4, 1, 2], [3, S - 4, 1, 2]]);
      else if (d.style === 'thin') { hairSpans([[-4, S - 5, 1, 3], [3, S - 5, 1, 3], [-3, S - 6, 6, 1]]); X(-3, S - 8, 6, 2, sk); X(-4, S - 7, 8, 1, sk); X(-2, S - 8, 2, 1, '#fff4e0'); }
      else if (d.style === 'white') { hairSpans([[-4, S - 8, 8, 2], [-5, S - 6, 10, 3], [-5, S - 3, 2, 4], [3, S - 3, 2, 4]]); }
      X(-3, S - 5, 6, 5, sk); X(2, S - 4, 1, 4, sd); X(-1, S, 2, 1, sd);
      if (d.style === 'bob') { X(-3, S - 6, 6, 1, hc); X(-4, S - 5, 1, 1, hc); X(3, S - 5, 1, 1, hc); X(-2, S - 5, 1, 1, hs); X(1, S - 5, 2, 1, hc); }
      if (d.style === 'short' || d.style === 'grey') { X(-3, S - 5, 6, 1, hc); X(-1, S - 4, 1, 1, hc); }
      if (d.style === 'white') { X(-3, S - 5, 6, 1, hc); }
      if (d.glasses) { X(-3, S - 3, 3, 2, d.glasses); X(0, S - 3, 3, 2, d.glasses); X(-2, S - 3, 1, 1, '#d8f0ff'); X(1, S - 3, 1, 1, '#d8f0ff'); X(-2, S - 2, 1, 1, '#9cc8dc'); X(1, S - 2, 1, 1, '#9cc8dc'); }
      if (d.jaw) { X(-3, S - 1, 6, 1, sd); }
      _ch_face(R, G, -3 + hx, S - 5, 2, 4, { skinD: sd, eye: d.eye });
      if (d.mus) { X(-2, S - 2, 4, 1, d.mus); X(-3, S - 1, 1, 1, d.mus); X(2, S - 1, 1, 1, d.mus); }
      if (d.beard) { X(-3, S - 2, 6, 3, d.beard); X(-4, S - 3, 1, 3, d.beard); X(3, S - 3, 1, 3, d.beard); X(-1, S - 1, 2, 1, '#cfa090'); X(-2, S + 1, 4, 1, d.beard); }
      if (d.rosy) { X(-3, S - 2, 1, 1, '#eaa0a0'); X(2, S - 2, 1, 1, '#eaa0a0'); }
      if (d.hat === 'cap') { X(-4, S - 9, 8, 3, d.hc); X(-4, S - 6, 8, 1, d.hd); X(-5, S - 5, 10, 1, '#1c1a14'); X(-1, S - 8, 2, 2, '#e8c050'); X(-3, S - 9, 4, 1, d.hh); }
      else if (d.hat === 'beret') { X(-4, S - 8, 8, 2, d.hc); X(-5, S - 7, 9, 2, d.hc); X(-5, S - 6, 10, 1, d.hd); X(-4, S - 8, 3, 1, d.hh); X(-3, S - 6, 2, 2, '#d8d8e4'); }
      else if (d.hat === 'circlet') { X(-4, S - 7, 8, 1, d.hd); X(-1, S - 8, 2, 2, d.hh); X(-1, S - 7, 2, 1, '#c8f0ff'); }
    } else if (v === 'b') {
      if (d.style === 'bob') hairSpans([[-4, S - 8, 8, 1], [-5, S - 7, 10, 9], [-4, S + 1, 8, 1]]);
      else if (d.style === 'thin') { hairSpans([[-4, S - 6, 8, 5]]); X(-3, S - 8, 6, 2, sk); X(-4, S - 7, 8, 1, sk); }
      else if (d.style === 'white') hairSpans([[-4, S - 8, 8, 2], [-5, S - 6, 10, 7]]);
      else hairSpans([[-3, S - 7, 6, 1], [-4, S - 6, 8, 6]]);
      X(-3, S, 6, 1, sd);
      if (d.hat === 'cap') { X(-4, S - 9, 8, 3, d.hc); X(-4, S - 6, 8, 1, d.hd); X(-3, S - 9, 4, 1, d.hh); }
      else if (d.hat === 'beret') { X(-4, S - 8, 8, 2, d.hc); X(-5, S - 7, 9, 3, d.hc); X(-4, S - 8, 3, 1, d.hh); X(-5, S - 5, 10, 1, d.hd); }
      else if (d.hat === 'circlet') { X(-4, S - 7, 8, 1, d.hd); }
    } else {
      if (d.style === 'bob') hairSpans([[-4, S - 8, 7, 1], [-6, S - 7, 9, 2], [-6, S - 5, 5, 7], [-1, S - 5, 2, 1], [1, S - 6, 3, 1]]);
      else if (d.style === 'short' || d.style === 'grey') hairSpans([[-4, S - 7, 6, 1], [-5, S - 6, 8, 2], [-5, S - 4, 3, 3], [1, S - 5, 3, 1]]);
      else if (d.style === 'thin') { hairSpans([[-5, S - 5, 3, 4]]); X(-3, S - 8, 6, 2, sk); X(-4, S - 7, 7, 1, sk); X(-1, S - 8, 2, 1, '#fff4e0'); }
      else if (d.style === 'white') hairSpans([[-4, S - 8, 7, 2], [-6, S - 6, 9, 3], [-6, S - 3, 4, 4], [-2, S - 4, 2, 2]]);
      X(-2, S - 5, 5, 5, sk); X(3, S - 3, 1, 2, sk); X(3, S - 2, 1, 1, sd); X(-2, S - 3, 1, 1, sd);
      if (d.style === 'bob') { X(-2, S - 5, 5, 1, hc); X(1, S - 6, 3, 1, hc); }
      else if (d.style !== 'thin') X(-2, S - 5, 5, 1, hc);
      if (d.glasses) { X(0, S - 3, 3, 2, d.glasses); X(1, S - 3, 1, 1, '#d8f0ff'); X(-2, S - 3, 3, 1, d.glasses); }
      _ch_face(R, G, -3 + hx, S - 5, 2, 4, { skinD: sd, eye: d.eye });
      if (d.mus) { X(1, S - 2, 4, 1, d.mus); }
      if (d.beard) { X(-2, S - 2, 6, 3, d.beard); X(-2, S - 4, 1, 3, d.beard); X(1, S - 2, 3, 1, d.beard); }
      if (d.hat === 'cap') { X(-4, S - 9, 8, 3, d.hc); X(-4, S - 6, 8, 1, d.hd); X(2, S - 5, 5, 1, '#1c1a14'); X(0, S - 8, 2, 2, '#e8c050'); X(-3, S - 9, 4, 1, d.hh); }
      else if (d.hat === 'beret') { X(-5, S - 8, 8, 2, d.hc); X(-6, S - 7, 9, 2, d.hc); X(-6, S - 6, 10, 1, d.hd); X(-5, S - 8, 3, 1, d.hh); X(1, S - 6, 2, 2, '#d8d8e4'); }
      else if (d.hat === 'circlet') { X(-4, S - 7, 7, 1, d.hd); X(1, S - 8, 2, 2, d.hh); }
    }
  };
  sp.deco = function (R, v, G, P, st) {
    const S = G.S0, H = G.H0;
    if (d.collarFan) {
      if ((st === 'under' && v !== 'b') || (st === 'body' && v === 'b')) {
        const c = d.collarFan, ct = d.trim, cd = d.collarD;
        if (v === 's') { R(-8, S - 9, 5, 12, c); R(-8, S - 9, 1, 12, ct); R(-3, S - 6, 1, 9, cd); R(-7, S - 9, 4, 1, ct); R(-6, S - 7, 1, 8, cd); }
        else { R(-8, S - 9, 3, 12, c); R(5, S - 9, 3, 12, c); R(-8, S - 9, 1, 12, ct); R(7, S - 9, 1, 12, ct); R(-7, S - 10, 2, 1, ct); R(5, S - 10, 2, 1, ct); R(-6, S - 7, 1, 9, cd); R(5, S - 7, 1, 9, cd); R(-5, S - 4, 10, 2, cd); R(-5, S - 4, 10, 1, c); R(-5, S - 3, 10, 1, ct); }
        if (v === 'b') { R(-6, S - 9, 12, 9, c); R(-6, S - 9, 12, 1, ct); R(-6, S - 1, 12, 1, ct); R(-5, S - 7, 1, 6, cd); R(4, S - 7, 1, 6, cd); R(0, S - 8, 1, 7, cd); }
      }
    }
    if (st === 'arms' && d.rifle) {
      if (v === 's') { const hx = 2, hy = S + 6; R(hx, hy - 14, 1, 20, '#3a2a1a'); R(hx, hy - 14, 1, 7, '#2a2a34'); R(hx + 1, hy - 14, 1, 2, '#2a2a34'); }
      else if (v === 'f') { R(7, S + 1, 1, 14, '#3a2a1a'); R(7, S - 7, 1, 8, '#2a2a34'); R(6, S - 7, 1, 1, '#2a2a34'); }
      else { R(-8, S + 1, 1, 14, '#3a2a1a'); R(-8, S - 7, 1, 8, '#2a2a34'); }
    }
    if (st === 'arms' && d.chev && v !== 'b') { if (v === 'f') { R(-7, S + 3, 2, 1, '#e8d870'); R(-7, S + 4, 1, 1, '#e8d870'); R(5, S + 3, 2, 1, '#e8d870'); R(6, S + 4, 1, 1, '#e8d870'); } }
    if (st === 'arms' && d.clip && v === 'f') { R(-7, S + 6, 3, 4, '#d8d2c0'); R(-6, S + 6, 1, 1, '#6a5a40'); }
  };
  return sp;
}
const _ch_NPC = {
  jo: _ch_npcSpec({ skin: '#f8d2b0', skinD: '#d8a088', hair: '#f2cc54', hairS: '#cf9a2e', hairH: '#fff2a0', style: 'bob', eye: '#2a5ea8', rosy: 1,
    jc: '#e8782a', jh: '#fb9a48', jd: '#b4561a', sl: '#e8782a', sd: '#b4561a', skirt: '#d8408a', skirtD: '#a82a68', skirtH: '#f060a8', belt: '#f4cc3c', collar: '#fff6e8',
    legs: (x, y) => ((y & 1) ? '#7a46b8' : '#6a3aa8'), shoe: '#f2eee8', shoeHi: '#c8c4d8', h: 22 }),
  brig: _ch_npcSpec({ skin: '#eec4a0', hair: '#b4ae9c', hairS: '#8c8676', hairH: '#d8d4c8', style: 'grey', mus: '#8a7c6a',
    jc: '#8c8248', jh: '#aaa05c', jd: '#5e5830', shirt: '#d8d0a8', tie: '#3a4a2a', belt: '#4a3418', strap: '#5a3c1e', medal: '#d8c060',
    legs: '#6e6a3c', shoe: '#2a1c14', hat: 'cap', hc: '#7e7640', hd: '#33402a', hh: '#a0985a', cuff: '#d8d0a8', h: 24 }),
  benton: _ch_npcSpec({ skin: '#e8b890', hair: '#5a3e24', style: 'short', jaw: 1,
    jc: '#7a8450', jh: '#98a468', jd: '#505a34', shirt: '#cfd0a8', tie: '#2a3418', belt: '#d8d0a0', chev: 1,
    legs: '#5c6438', shoe: '#1e1810', hat: 'beret', hc: '#2c4888', hd: '#1c2e60', hh: '#4a6cb0', cuff: '#cfd0a8', h: 22 }),
  tyler: _ch_npcSpec({ skin: '#f2cfae', hair: '#a8a090', hairS: '#7a7468', hairH: '#d0ccc0', style: 'thin', glasses: '#2a2230',
    jc: '#946e46', jh: '#b48a5a', jd: '#664a2c', tweed: '#c8a470', shirt: '#f0e4c4', tie: '#7a2a2a', pocket: '#7a5836', clip: 1,
    legs: '#58586a', shoe: '#2a1c14', cuff: '#f0e4c4', h: 22 }),
  soldier: _ch_npcSpec({ skin: '#e8bc98', hair: '#4a3a2a', style: 'short', jaw: 1,
    jc: '#7c8a50', jh: '#9aa868', jd: '#545e34', shirt: '#b8b890', belt: '#c8b88a', rifle: 1,
    legs: '#5a6838', shoe: '#1e1810', hat: 'beret', hc: '#3a5238', hd: '#24362a', hh: '#58765a', cuff: '#b8b890', h: 22 }),
  timelord: _ch_npcSpec({ skin: '#f0d8c4', hair: '#eeeef4', hairS: '#bcbcd0', hairH: '#ffffff', style: 'white', beard: '#e0e0ea', robe: 1,
    jc: '#d8d4f0', jh: '#f0eeff', jd: '#a8a4cc', trim: '#e8b840', trim2: '#fff0a0', collarFan: '#c42648', collarD: '#8c1832',
    hat: 'circlet', hc: '#e8b840', hd: '#e8b840', hh: '#7be6ff', sl: '#c42648', sd: '#8c1832', cuff: '#e8b840', shoe: '#6a5a40', h: 28 }),
  _any: _ch_npcSpec({ jc: '#6a6a7a', jd: '#44444e', jh: '#8a8a9a', shirt: '#bbb', legs: '#44444e', style: 'short', hair: '#555' })
};
function drawNPC(c, who, x, y, o) {
  try {
    o = o || {};
    const sp = _ch_NPC[who] || _ch_NPC._any;
    const a = o.anim || 'idle', dir = _ch_dirs[o.dir] ? o.dir : 'down', t = o.t || 0;
    const v = dir === 'up' ? 'b' : dir === 'down' ? 'f' : 's', mir = dir === 'left';
    const alpha = o.alpha === undefined ? 1 : o.alpha;
    const P = _ch_pose(['walk', 'talk', 'scared', 'salute'].indexOf(a) >= 0 ? a : 'idle', t, v, sp, who);
    if (sp.robe) { P.lf = [P.lf[0], P.lf[1]]; }
    const key = ['n', who, v, mir, P.k, P.eyes, P.mouth, P.hx, P.bob].join('|');
    const spr = _ch_memo(key, () => _ch_sprite(52, 56, 26, 46, (cx, ox, oy) => {
      const R = (X, Y, w, h, col) => { if (mir) X = -X - w; cx.fillStyle = col; cx.fillRect(ox + X, oy + Y, w, h); };
      _ch_human(R, sp, v, P);
    }, '#0e0b16'));
    if (alpha > 0) _ch_shadow(c, x, y, 13, alpha * 0.32);
    _ch_put(c, spr, x + (P.dx || 0), y, o);
  } catch (e) { }
}

// ---------- portraits (32x32) ------------------------------------------------------
function _ch_pfeat(R, mood, blink, mouthF, o) {
  const ec = o.eye || '#1a1420', bc = o.brow || '#2a2028', sk = o.skinD || '#d29c78', ey = o.ey || 15, mc = o.mouth || '#a0463e', mx = o.mx || 14, my = o.my || 20, bw = o.bw || 4;
  const L = o.lx || 11, Rr = o.rx || 17;
  const dark = '#3a1218';
  // eyes
  for (const [ex, sideL] of [[L, true], [Rr, false]]) {
    if (blink) { R(ex, ey + 1, 4, 1, ec); continue; }
    if (mood === 'happy') { R(ex, ey + 1, 1, 1, ec); R(ex + 1, ey, 2, 1, ec); R(ex + 3, ey + 1, 1, 1, ec); continue; }
    if (mood === 'shock') { R(ex, ey - 1, 4, 4, '#fff'); R(ex + 1, ey, 2, 2, ec); R(ex, ey - 1, 4, 1, sk); continue; }
    if (mood === 'smug') { R(ex, ey, 4, 1, sk); R(ex, ey + 1, 4, 1, '#fff'); R(ex + (sideL ? 2 : 0), ey + 1, 2, 1, ec); continue; }
    R(ex, ey, 4, 2, '#fff');
    const pxo = mood === 'sad' ? 1 : mood === 'worried' ? (sideL ? 2 : 0) : mood === 'angry' ? 1 : 1;
    R(ex + pxo, ey, 2, 2, ec); if (mood !== 'sad') R(ex + pxo, ey, 1, 1, '#4a5a8a');
    if (mood === 'angry') R(ex, ey, 4, 1, sk);
    if (mood === 'sad' || mood === 'worried') R(sideL ? ex : ex + 3, ey, 1, 1, sk);
  }
  // brows
  const b = (x, y, w) => R(x, y, w, 1, bc);
  for (const [ex, sideL] of [[L, true], [Rr, false]]) {
    if (mood === 'angry') { if (sideL) { b(ex, ey - 3, 2); b(ex + 2, ey - 2, 2); R(ex + 2, ey - 3 + 1, 2, 1, bc); } else { b(ex + 2, ey - 3, 2); b(ex, ey - 2, 2); R(ex, ey - 2, 2, 1, bc); } }
    else if (mood === 'worried' || mood === 'sad') { if (sideL) { b(ex, ey - 2, 2); b(ex + 2, ey - 3, 2); } else { b(ex + 2, ey - 2, 2); b(ex, ey - 3, 2); } }
    else if (mood === 'shock') b(ex, ey - 4, bw);
    else if (mood === 'happy') b(ex, ey - 3, bw);
    else if (mood === 'smug') { if (sideL) b(ex, ey - 2, bw); else { b(ex, ey - 4, bw - 1); } }
    else b(ex, ey - 2, bw);
  }
  // mouth
  if (mouthF === 1) { R(mx, my, 4, 2, dark); R(mx, my, 4, 1, mc); }
  else if (mouthF === 2) { R(mx - 1, my - 1, 6, 4, dark); R(mx, my - 1, 4, 1, '#f4ecd8'); R(mx + 1, my + 2, 2, 1, '#c0505a'); }
  else if (mood === 'happy') { R(mx - 1, my - 1, 1, 1, mc); R(mx, my, 4, 1, mc); R(mx + 4, my - 1, 1, 1, mc); R(mx, my - 1, 4, 1, '#f4ecd8'); }
  else if (mood === 'angry') { R(mx, my, 4, 1, mc); R(mx - 1, my + 1, 1, 1, mc); R(mx + 4, my + 1, 1, 1, mc); }
  else if (mood === 'worried') { R(mx, my + 1, 1, 1, mc); R(mx + 1, my, 2, 1, mc); R(mx + 3, my + 1, 1, 1, mc); }
  else if (mood === 'sad') { R(mx, my, 4, 1, mc); R(mx - 1, my + 1, 1, 1, mc); R(mx + 4, my + 1, 1, 1, mc); R(L, ey + 3, 1, 2, '#7ac0ff'); }
  else if (mood === 'shock') { R(mx + 1, my - 1, 2, 3, dark); R(mx, my, 4, 1, dark); }
  else if (mood === 'smug') { R(mx, my, 3, 1, mc); R(mx + 3, my - 1, 1, 1, mc); R(mx + 4, my - 2, 1, 1, mc); }
  else R(mx, my, 4, 1, mc);
}
function _ch_pface(R, o) { // standard face block; o: {sk, skD, x,y,w,h}
  const sk = o.sk, sd = o.skD;
  R(10, 8, 12, 12, sk); R(11, 20, 10, 1, sk); R(12, 21, 8, 1, sk); R(13, 22, 6, 1, sk);
  R(21, 9, 1, 12, sd); R(12, 22, 1, 1, sd); R(18, 22, 1, 1, sd);
  R(9, 14, 1, 3, sk); R(22, 14, 1, 3, sd);
  R(15, 16, 2, 3, sd); R(15, 18, 2, 1, '#bd8668');
  R(14, 17, 1, 1, sk);
  R(10, 17, 1, 3, sd); R(11, 20, 1, 1, sd); R(20, 20, 1, 1, sd); R(12, 8, 8, 1, sd); R(11, 18, 1, 1, '#e8b08c'); R(20, 18, 1, 1, '#e8b08c');
  R(13, 22, 6, 4, sd); R(12, 25, 8, 2, sd); // neck
}
const _ch_PD = {
  s2: { bg: ['#1c3a4a', '#26505e', '#306a76'], edge: '#7be6ff' },
  s3: { bg: ['#3a1424', '#541c30', '#702840'], edge: '#ff8a8a' },
  s1: { bg: ['#10203a', '#183052', '#204068'], edge: '#7ab8ff' },
  jo: { bg: ['#5a2a50', '#7a3a68', '#9a5080'], edge: '#ffd0e8' },
  brig: { bg: ['#2a3418', '#3a4824', '#4c5c30'], edge: '#d8d078' },
  benton: { bg: ['#1c2a44', '#283c60', '#34507c'], edge: '#a0c0ff' },
  tyler: { bg: ['#3a2c1c', '#50402a', '#685438'], edge: '#e8c890' },
  soldier: { bg: ['#222c1c', '#303e28', '#415236'], edge: '#b8d090' },
  timelord: { bg: ['#2a1c40', '#3c2a5c', '#503a78'], edge: '#e8c050' },
  president: { bg: ['#34102a', '#501a40', '#6a2656'], edge: '#ffe080' },
  omega: { bg: ['#10060a', '#240a10', '#3a1018'], edge: '#e8b040' },
  _: { bg: ['#1c1c28', '#262634', '#303042'], edge: '#8a8aa0' }
};
function _ch_portraitFig(R, who, mood, blink, mf, t) {
  const F = (o) => _ch_pfeat(R, mood, blink, mf, o);
  if (who === 's2') {
    const hr = '#16141c', hh = '#4a4864', sk = '#f2c9a2', sd = '#d29c78', co = '#262432', cl = '#46445c';
    // long rumpled black frock coat, big lapels, white collar
    R(2, 26, 28, 6, co); R(4, 25, 24, 2, co); R(2, 26, 3, 6, cl); R(27, 26, 3, 6, '#12101a');
    R(11, 25, 10, 7, '#f4f0e6'); R(10, 25, 2, 7, '#12101a'); R(20, 25, 2, 7, '#12101a'); R(8, 27, 3, 5, cl); R(21, 27, 3, 5, cl);
    R(8, 29, 2, 1, '#12101a'); R(22, 29, 2, 1, '#12101a'); R(13, 25, 6, 1, '#fff'); R(12, 24, 2, 2, '#f4f0e6'); R(18, 24, 2, 2, '#f4f0e6');
    // hair back: smooth bowl
    R(9, 2, 14, 3, hr); R(7, 4, 18, 6, hr); R(6, 8, 20, 10, hr);
    _ch_pface(R, { sk, skD: sd });
    // small askew bow tie
    R(10, 26, 5, 3, '#1a1a26'); R(17, 25, 5, 3, '#1a1a26'); R(14, 26, 4, 2, '#0a0a12'); R(10, 26, 5, 1, '#3a3a50'); R(18, 25, 3, 1, '#3a3a50');
    // heavy straight fringe over eyes, ears covered by bowl sides
    R(8, 4, 16, 9, hr); R(7, 12, 3, 7, hr); R(22, 12, 3, 7, hr); R(7, 8, 2, 11, hr); R(23, 8, 2, 11, hr);
    R(10, 3, 12, 1, hr); R(12, 2, 8, 1, hr);
    R(10, 4, 8, 1, hh); R(9, 5, 3, 1, hh); R(19, 5, 3, 1, hh); R(7, 10, 1, 4, hh); R(24, 10, 1, 3, '#2a2840'); R(11, 7, 2, 1, '#6a6888');
    R(9, 12, 14, 1, '#0a0810');
    F({ eye: '#1a1420', brow: hr, ey: 15, my: 20, mx: 14 });
    // big dark brows just under the fringe
    const br = mood === 'angry' ? [[11, 13, 3], [14, 14, 1], [17, 14, 1], [18, 13, 3]] : mood === 'worried' || mood === 'sad' ? [[11, 14, 2], [13, 13, 2], [17, 13, 2], [19, 14, 2]] : [[10, 13, 5], [17, 13, 5]];
    if (mood !== 'shock') for (const [bx, by, bw] of br) R(bx, by, bw, 1, hr);
    // cheeky wide grin
    if (!mf && (mood === 'normal' || mood === 'happy' || mood === 'smug')) { R(12, 20, 8, 1, '#a0463e'); R(11, 19, 1, 1, '#a0463e'); R(20, 19, 1, 1, '#a0463e'); R(13, 19, 6, 1, '#f4ecd8'); }
  } else if (who === 's3') {
    const hr = '#ece6e2', hs = '#aaa2b8', hh = '#ffffff', sk = '#f4cba6', sd = '#d49e7a', cr = '#a8162e', crd = '#5e0a1c';
    // black cape collar + crimson velvet jacket, darker lapels
    R(1, 17, 6, 15, '#1c1824'); R(25, 17, 6, 15, '#1c1824'); R(5, 19, 2, 13, '#b81e30'); R(25, 19, 2, 13, '#b81e30');
    R(3, 26, 26, 6, cr); R(5, 25, 22, 2, cr); R(4, 26, 2, 6, '#cc2c44'); R(26, 26, 2, 6, '#6e0e20');
    R(8, 25, 4, 7, crd); R(9, 28, 3, 4, crd); R(20, 25, 4, 7, crd); R(20, 28, 3, 4, crd);
    // hair back: fuller at the back of the head
    R(5, 6, 5, 14, hr); R(22, 6, 5, 14, hr); R(6, 19, 3, 3, hr); R(23, 19, 3, 3, hr); R(5, 10, 1, 8, hs); R(26, 10, 1, 8, hs); R(7, 14, 1, 1, hs); R(24, 17, 1, 1, hs); R(8, 11, 1, 1, hh); R(23, 9, 1, 1, hh);
    // long face with high forehead, ears clear
    R(10, 8, 12, 16, sk); R(11, 24, 10, 1, sk); R(21, 9, 1, 15, sd); R(9, 14, 1, 4, sk); R(22, 14, 1, 4, sd); R(9, 15, 1, 2, sd);
    R(13, 24, 6, 2, sd); R(10, 20, 1, 4, sd); R(11, 23, 1, 2, sd); R(20, 23, 1, 2, sd);
    // swept-back bouffant: tall wave on top, hairline high at the temples
    R(10, 0, 12, 2, hr); R(7, 2, 18, 2, hr); R(5, 4, 22, 5, hr); R(8, 9, 2, 2, hr); R(22, 9, 2, 2, hr); R(11, 8, 10, 1, hr); R(10, 9, 2, 1, hr); R(20, 9, 2, 1, hr);
    R(12, 0, 6, 1, hh); R(9, 2, 10, 1, hh); R(21, 2, 3, 1, hs); R(7, 4, 8, 1, hh); R(18, 4, 6, 1, hs); R(6, 6, 6, 1, hs); R(13, 6, 7, 1, hh); R(21, 6, 4, 1, hs); R(10, 8, 4, 1, hh); R(17, 8, 3, 1, hs); R(6, 8, 3, 1, hh);
    R(12, 3, 1, 1, hs); R(15, 5, 1, 1, hs); R(8, 3, 1, 1, hs);
    // long beaky nose
    R(15, 14, 2, 7, sd); R(15, 14, 1, 6, '#e8b08a'); R(14, 20, 4, 1, '#c07c5e'); R(14, 19, 1, 1, sd); R(17, 19, 1, 1, sd); R(17, 20, 1, 1, '#b4704e');
    // black bow tie, frilly jabot
    R(12, 26, 8, 5, '#f8f8ff'); for (let i = 0; i < 3; i++) { R(11 + (i & 1), 27 + i, 1, 1, '#f8f8ff'); R(20 - (i & 1), 27 + i, 1, 1, '#f8f8ff'); }
    for (let i = 0; i < 2; i++) { R(12, 28 + i * 2, 8, 1, '#c4c8e0'); R(13 + (i & 1) * 4, 29 + i * 2, 2, 1, '#c4c8e0'); }
    R(10, 24, 5, 3, '#14121a'); R(17, 24, 5, 3, '#14121a'); R(14, 24, 4, 3, '#05040a'); R(11, 24, 2, 1, '#3a3648');
    F({ eye: '#1a1420', brow: '#7a7080', ey: 14, my: 22, bw: 4 });
    R(11, 12, 4, 1, '#6a6070'); R(17, 12, 4, 1, '#6a6070');
  } else if (who === 's1') {
    const hr = '#f0f0f4', hs = '#b8b8c8', sk = '#e8cfb4', sd = '#c4a088';
    R(2, 26, 28, 6, '#2a2a34'); R(4, 25, 24, 2, '#2a2a34'); R(2, 26, 3, 6, '#44444e');
    R(11, 24, 10, 8, '#e4e4ee'); R(9, 24, 3, 3, '#e4e4ee'); R(20, 24, 3, 3, '#e4e4ee'); R(13, 25, 6, 7, '#6a5a8a'); R(15, 26, 2, 2, '#9a8ab8');
    R(6, 12, 3, 12, hr); R(23, 12, 3, 12, hr);
    _ch_pface(R, { sk, skD: sd });
    R(13, 22, 6, 3, sd);
    _ch_hair(R, [[8, 3, 16, 3], [7, 5, 18, 4], [8, 9, 3, 6], [21, 9, 3, 6], [6, 12, 3, 8], [23, 12, 3, 8]], hr, hs, '#fff');
    R(9, 8, 14, 1, hr); R(11, 9, 3, 1, hr); R(19, 9, 3, 1, hr);
    R(10, 4, 2, 1, '#fff'); R(17, 3, 4, 1, '#fff');
    F({ eye: '#1a2030', brow: '#d8d8e4', ey: 15, bw: 4, skinD: sd, mouth: '#8a4a48' });
    R(14, 18, 4, 1, '#c8a890');
    R(12, 11, 3, 1, sd); R(17, 11, 3, 1, sd); R(11, 19, 1, 2, sd); R(20, 19, 1, 2, sd); R(13, 12, 1, 1, sd); R(18, 12, 1, 1, sd);
    R(8, 22, 4, 4, '#e4e4ee'); R(20, 22, 4, 4, '#e4e4ee'); R(8, 22, 1, 2, '#fff'); R(23, 22, 1, 2, '#fff'); R(10, 24, 12, 2, '#e4e4ee'); R(13, 25, 6, 3, '#8a7aaa'); R(15, 26, 2, 2, '#c8b8e8');
  } else if (who === 'jo') {
    const hr = '#f2cc54', hs = '#cf9a2e', hh = '#fff2a0', sk = '#f8d2b0', sd = '#d8a088';
    R(2, 26, 28, 6, '#e8782a'); R(4, 25, 24, 2, '#e8782a'); R(2, 26, 3, 6, '#fb9a48'); R(27, 26, 3, 6, '#b4561a');
    R(8, 25, 6, 6, '#fff6e8'); R(18, 25, 6, 6, '#fff6e8'); R(13, 25, 6, 2, sd); R(15, 27, 2, 5, sd);
    R(12, 29, 2, 2, '#d8408a'); R(18, 29, 2, 2, '#d8408a');
    const jh = (x0, y0, w, h) => { R(x0, y0, w, h, hr); for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const u = (x * 3 + (y >> 2)) % 5; if (u === 0) R(x, y, 1, 1, hh); else if (u === 3) R(x, y, 1, 1, hs); } };
    jh(8, 2, 16, 3); jh(6, 4, 20, 6); jh(4, 9, 5, 19); jh(23, 9, 5, 19);
    _ch_pface(R, { sk, skD: sd });
    jh(9, 6, 14, 5); R(9, 11, 14, 1, hs); R(12, 8, 1, 3, hh); R(20, 7, 1, 2, hh);
    R(3, 24, 2, 4, hs); R(27, 24, 2, 4, hs);
    R(9, 17, 1, 2, '#e8c050'); R(22, 17, 1, 2, '#e8c050');
    F({ eye: '#2a5ea8', brow: '#a8782a', ey: 15 });
    R(11, 18, 2, 1, '#eaa0a0'); R(19, 18, 2, 1, '#eaa0a0');
  } else if (who === 'brig') {
    const sk = '#eec4a0', sd = '#cc9876';
    R(2, 26, 28, 6, '#8c8248'); R(4, 25, 24, 2, '#8c8248'); R(2, 26, 3, 6, '#aaa05c'); R(27, 26, 3, 6, '#5e5830');
    R(11, 25, 10, 7, '#d8d0a8'); R(15, 26, 2, 6, '#3a4a2a'); R(9, 25, 3, 3, '#c02828'); R(20, 25, 3, 3, '#c02828'); R(10, 26, 1, 1, '#e8c050'); R(21, 26, 1, 1, '#e8c050');
    R(5, 28, 4, 1, '#d8c060'); R(5, 29, 4, 1, '#c03030'); R(5, 30, 4, 1, '#3a5aa0');
    R(8, 13, 3, 8, '#b4ae9c'); R(21, 13, 3, 8, '#b4ae9c');
    _ch_pface(R, { sk, skD: sd });
    R(8, 12, 2, 4, '#b4ae9c'); R(22, 12, 2, 4, '#8c8676');
    // cap
    R(9, 1, 14, 2, '#7e7640'); R(8, 3, 16, 4, '#7e7640'); R(8, 6, 16, 2, '#b82a28'); R(9, 1, 6, 1, '#a0985a'); R(7, 8, 18, 2, '#1c1a14'); R(8, 10, 16, 1, '#0e0e0a');
    R(14, 3, 4, 3, '#e8c050'); R(15, 4, 2, 1, '#a07820');
    F({ eye: '#1a1420', brow: '#8a7c6a', ey: 15, bw: 4 });
    R(11, 18, 10, 2, '#2e2218'); R(10, 19, 2, 1, '#2e2218'); R(20, 19, 2, 1, '#2e2218'); R(13, 18, 6, 1, '#4a3a2c');
    if (mf || mood === 'angry' || mood === 'happy') R(14, 20, 4, mf ? 2 : 1, mf ? '#3a1218' : '#a0463e');
  } else if (who === 'benton') {
    const sk = '#e8b890', sd = '#c49270';
    R(2, 26, 28, 6, '#7a8450'); R(4, 25, 24, 2, '#7a8450'); R(2, 26, 3, 6, '#98a468'); R(27, 26, 3, 6, '#505a34');
    R(11, 25, 10, 7, '#cfd0a8'); R(15, 26, 2, 6, '#2a3418'); R(9, 25, 3, 3, '#505a34'); R(20, 25, 3, 3, '#505a34');
    R(8, 11, 2, 8, '#5a3e24'); R(22, 11, 2, 8, '#5a3e24');
    _ch_pface(R, { sk, skD: sd });
    R(9, 12, 1, 5, sk); R(10, 20, 12, 3, sd); R(11, 22, 10, 1, sk);
    for (let x = 11; x < 21; x += 2) { R(x, 20, 1, 1, '#8a6a52'); R(x + 1, 21, 1, 1, '#8a6a52'); }
    // beret
    R(7, 3, 17, 3, '#2c4888'); R(6, 5, 19, 3, '#2c4888'); R(6, 8, 20, 2, '#1c2e60'); R(8, 3, 6, 1, '#4a6cb0'); R(18, 7, 4, 3, '#d8d8e4'); R(19, 8, 2, 1, '#8a8aa0');
    R(10, 10, 12, 1, '#5a3e24');
    F({ eye: '#1a1420', brow: '#3a2a1a', ey: 15, bw: 4 });
  } else if (who === 'tyler') {
    const sk = '#f2cfae', sd = '#d0a080';
    R(2, 26, 28, 6, '#946e46'); R(4, 25, 24, 2, '#946e46'); R(2, 26, 3, 6, '#b48a5a'); R(27, 26, 3, 6, '#664a2c');
    for (let y = 26; y < 32; y++) for (let x = 3; x < 29; x++) if ((x * 7 + y * 3) % 5 === 0) R(x, y, 1, 1, '#c8a470');
    R(11, 25, 10, 7, '#f0e4c4'); R(15, 26, 2, 6, '#7a2a2a'); R(14, 25, 4, 2, '#7a2a2a');
    R(7, 11, 3, 8, '#a8a090'); R(22, 11, 3, 8, '#a8a090');
    _ch_pface(R, { sk, skD: sd });
    R(8, 8, 16, 2, sk); R(10, 6, 12, 3, sk); R(12, 5, 8, 1, sk); R(13, 5, 3, 1, '#fff4e0'); R(8, 9, 3, 4, '#a8a090'); R(21, 9, 3, 4, '#a8a090'); R(10, 9, 12, 1, '#c8c0b0');
    F({ eye: '#1a1420', brow: '#7a7468', ey: 15, bw: 4 });
    // glasses
    const fr = '#2a2230', ln = 'rgba(190,230,250,0.55)';
    R(10, 13, 6, 1, fr); R(10, 18, 6, 1, fr); R(10, 14, 1, 4, fr); R(15, 14, 1, 4, fr); R(17, 13, 6, 1, fr); R(17, 18, 6, 1, fr); R(17, 14, 1, 4, fr); R(22, 14, 1, 4, fr); R(16, 15, 1, 1, fr);
    R(8, 15, 2, 1, fr); R(23, 15, 2, 1, fr); R(11, 14, 1, 1, '#d8f0ff'); R(18, 14, 1, 1, '#d8f0ff');
  } else if (who === 'soldier') {
    const sk = '#e8bc98', sd = '#c49270';
    R(2, 26, 28, 6, '#7c8a50'); R(4, 25, 24, 2, '#7c8a50'); R(2, 26, 3, 6, '#9aa868'); R(27, 26, 3, 6, '#545e34');
    R(11, 25, 10, 7, '#b8b890'); R(15, 26, 2, 6, '#3a4224'); R(26, 21, 2, 11, '#3a2a1a'); R(26, 18, 2, 5, '#2a2a34');
    R(8, 11, 2, 8, '#4a3a2a'); R(22, 11, 2, 8, '#4a3a2a');
    _ch_pface(R, { sk, skD: sd });
    R(10, 20, 12, 2, sd); R(11, 22, 10, 1, sk);
    R(7, 3, 17, 3, '#3a5238'); R(6, 5, 19, 3, '#3a5238'); R(6, 8, 20, 2, '#24362a'); R(8, 3, 6, 1, '#58765a'); R(18, 7, 4, 3, '#d8d8e4');
    R(10, 10, 12, 1, '#4a3a2a');
    F({ eye: '#1a1420', brow: '#3a2a1a', ey: 15, bw: 4 });
  } else if (who === 'timelord' || who === 'president') {
    const pres = who === 'president', cf = pres ? '#7a2a98' : '#c42648', cd = pres ? '#4a1a64' : '#8c1832', gold = '#e8b840', sk = '#f0d8c4', sd = '#cdb09c';
    // big fan collar
    R(1, 4, 5, 28, cf); R(26, 4, 5, 28, cf); R(1, 4, 1, 28, gold); R(30, 4, 1, 28, gold); R(6, 8, 2, 24, cd); R(24, 8, 2, 24, cd); R(2, 3, 4, 1, gold); R(26, 3, 4, 1, gold);
    R(5, 1, 3, 3, gold); R(24, 1, 3, 3, gold);
    R(4, 26, 24, 6, pres ? '#2a1a40' : '#d8d4f0'); R(5, 25, 22, 2, pres ? '#3a2a58' : '#d8d4f0'); R(4, 26, 3, 6, pres ? '#503a78' : '#f0eeff'); R(15, 26, 2, 6, gold); R(6, 28, 20, 1, gold);
    R(7, 10, 3, 14, '#eeeef4'); R(22, 10, 3, 14, '#eeeef4');
    _ch_pface(R, { sk, skD: sd });
    R(8, 6, 16, 5, '#eeeef4'); R(10, 4, 12, 3, '#eeeef4'); R(10, 8, 12, 1, '#eeeef4'); R(8, 10, 2, 8, '#eeeef4'); R(22, 10, 2, 8, '#bcbcd0');
    R(9, 3, 14, 2, gold); R(14, 0, 4, 4, gold); R(15, 1, 2, 2, pres ? '#ff6a8a' : '#7be6ff');
    if (pres) { R(10, 6, 12, 1, gold); R(11, 5, 10, 1, '#fff0a0'); }
    F({ eye: '#2a2a50', brow: '#bcbcd0', ey: 15, bw: 4, mouth: '#a0706a' });
    R(11, 19, 10, 5, '#e0e0ea'); R(10, 20, 2, 3, '#e0e0ea'); R(20, 20, 2, 3, '#e0e0ea'); R(12, 24, 8, 2, '#bcbcd0'); R(13, 26, 6, 1, '#e0e0ea');
    R(14, 20, 4, 1, '#cfa090'); if (mf) R(14, 20, 4, mf === 2 ? 3 : 2, '#3a1218');
  } else if (who === 'omega') {
    const gl = { angry: ['#ff5a2a', '#ffd0a0'], sad: ['#3a58a8', '#8ab0ff'], happy: ['#ffe28a', '#fffbe0'], smug: ['#ffcc44', '#fff0b0'], worried: ['#ffa040', '#ffe0a0'], shock: ['#ffffff', '#ffffff'], normal: ['#ffcc44', '#fff0b0'] }[mood] || ['#ffcc44', '#fff0b0'];
    const pulse = mf ? 1 : 0;
    // aura
    for (let i = 0; i < 4; i++) { R(2 + i * 2, 2 + i * 2, 28 - i * 4, 28 - i * 4, i === 0 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0)'); }
    // cloak / shoulders
    R(2, 24, 28, 8, '#1a1424'); R(4, 22, 24, 4, '#2a2038'); R(2, 24, 4, 8, '#3a2c4c'); R(26, 24, 4, 8, '#0e0a14');
    R(6, 27, 20, 1, '#c89a30'); R(8, 29, 16, 1, '#8a6a20'); R(14, 24, 4, 8, '#c89a30'); R(15, 25, 2, 3, gl[0]);
    // helmet w/ crest
    R(14, 0, 4, 5, '#b08a2c'); R(15, 0, 2, 7, '#e8c050'); R(13, 4, 6, 3, '#b08a2c');
    R(8, 5, 16, 4, '#8a6a20'); R(7, 7, 18, 5, '#b08a2c'); R(7, 11, 2, 12, '#8a6a20'); R(23, 11, 2, 12, '#6a4e14');
    R(9, 5, 5, 1, '#e8c050'); R(8, 7, 2, 1, '#f4d870'); R(12, 6, 8, 1, '#e8c050');
    // crown points + brow band
    R(8, 3, 2, 3, '#e8c050'); R(11, 2, 2, 3, '#b08a2c'); R(19, 2, 2, 3, '#b08a2c'); R(22, 3, 2, 3, '#8a6a20'); R(8, 3, 1, 1, '#fff0a0'); R(11, 2, 1, 1, '#fff0a0');
    R(8, 8, 16, 1, '#f4d870'); R(15, 7, 2, 2, pulse ? '#fff' : gl[0]); R(10, 8, 1, 1, '#4a340a'); R(21, 8, 1, 1, '#4a340a');
    // mask
    R(9, 9, 14, 14, '#c8ccd4'); R(10, 22, 12, 1, '#c8ccd4'); R(12, 23, 8, 1, '#c8ccd4'); R(13, 24, 6, 1, '#a8acb8');
    R(9, 9, 2, 13, '#e8ecf4'); R(21, 9, 2, 13, '#8a8ea0'); R(10, 9, 12, 1, '#e8ecf4');
    R(15, 12, 2, 8, '#a8acb8'); R(15, 12, 1, 7, '#e8ecf4'); R(14, 19, 4, 1, '#8a8ea0');
    R(13, 22, 6, 1, '#8a8ea0'); R(15, 23, 2, 1, '#5a5e70');
    // eye slits (glow with mood)
    const ey = mood === 'angry' ? 13 : 14;
    R(10, ey, 5, 3, '#0a0610'); R(17, ey, 5, 3, '#0a0610');
    if (mood === 'angry') { R(10, ey, 1, 1, '#c8ccd4'); R(21, ey, 1, 1, '#c8ccd4'); R(11, ey + 1, 4, 2, gl[0]); R(17, ey + 1, 4, 2, gl[0]); R(12, ey + 1, 2, 1, gl[1]); R(18, ey + 1, 2, 1, gl[1]); }
    else if (mood === 'sad') { R(11, ey + 1, 4, 1, gl[0]); R(17, ey + 1, 4, 1, gl[0]); R(11, ey + 2, 1, 1, gl[1]); R(20, ey + 2, 1, 1, gl[1]); }
    else if (mood === 'shock') { R(11, ey, 4, 3, gl[0]); R(17, ey, 4, 3, gl[0]); }
    else { R(11, ey + 1, 4, 2, gl[0]); R(17, ey + 1, 4, 2, gl[0]); R(12, ey + 1, 2, 1, gl[1]); R(18, ey + 1, 2, 1, gl[1]); }
    // mask mouth slit (static) and jaw light when talking
    R(12, 21, 8, 1, '#5a5e70'); if (pulse) { R(13, 21, 6, 1, gl[0]); R(14, 20, 4, 1, 'rgba(255,220,120,0.4)'); }
    R(7, 6, 1, 1, gl[0]); R(24, 6, 1, 1, gl[0]);
  } else { // unknown: neutral silhouette
    const c = '#4a4a5e', cd = '#34344a';
    R(4, 24, 24, 8, c); R(6, 22, 20, 4, c); R(4, 24, 3, 8, '#5e5e76'); R(25, 24, 3, 8, cd);
    R(13, 20, 6, 5, cd); R(9, 6, 14, 15, c); R(10, 5, 12, 1, c); R(11, 21, 10, 1, c); R(9, 6, 3, 14, '#5e5e76'); R(20, 7, 3, 13, cd);
  }
}
function drawPortrait(c, who, x, y, o) {
  try {
    o = o || {};
    const mood = o.mood || 'normal', t = o.t || 0;
    const blink = (t % 3.3) > 3.15 ? 1 : 0;
    const mf = o.talking ? ([0, 1, 2, 1][Math.floor(t * 9) & 3]) : 0;
    const pd = _ch_PD[who] || _ch_PD._;
    const key = ['p', who, mood, blink, mf].join('|');
    const spr = _ch_memo(key, () => {
      const out = _ch_cv(32, 32), ox = out.getContext('2d');
      // background
      ox.fillStyle = pd.bg[0]; ox.fillRect(0, 0, 32, 32);
      ox.fillStyle = pd.bg[1]; ox.fillRect(0, 8, 32, 24); ox.fillStyle = pd.bg[2]; ox.fillRect(0, 16, 32, 16);
      if (who === 'omega') { const gl = { angry: '#ff5a2a', sad: '#3a58a8' }[mood] || '#c89a30'; ox.globalAlpha = 0.25; ox.fillStyle = gl; ox.fillRect(4, 4, 24, 24); ox.globalAlpha = 0.25; ox.fillRect(8, 8, 16, 16); ox.globalAlpha = 1; }
      // dither dots on background
      ox.fillStyle = 'rgba(255,255,255,0.05)'; for (let yy = 1; yy < 32; yy += 4) for (let xx = (yy >> 2) & 1 ? 2 : 0; xx < 32; xx += 4) ox.fillRect(xx, yy, 1, 1);
      const fig = _ch_cv(32, 32), fx = fig.getContext('2d');
      const R = (X, Y, w, h, col) => { fx.fillStyle = col; fx.fillRect(X, Y, w, h); };
      _ch_portraitFig(R, who, mood, blink, mf, t);
      // clip to inner frame area
      const fg = _ch_cv(32, 32), gx = fg.getContext('2d'); gx.drawImage(fig, 0, 0);
      const ed = _ch_edge(fg, '#0e0b16', true);
      ox.drawImage(ed, 0, 0);
      if (who === 's1') { // scanner screen tint + scanlines
        ox.globalCompositeOperation = 'source-atop';
        ox.fillStyle = 'rgba(30,90,230,0.30)'; ox.fillRect(0, 0, 32, 32);
        ox.globalCompositeOperation = 'source-over';
                ox.fillStyle = 'rgba(0,10,50,0.34)'; for (let yy = 0; yy < 32; yy += 2) ox.fillRect(0, yy, 32, 1);
      }
      // frame
      ox.fillStyle = '#0e0b16'; ox.fillRect(0, 0, 32, 1); ox.fillRect(0, 31, 32, 1); ox.fillRect(0, 0, 1, 32); ox.fillRect(31, 0, 1, 32);
      ox.fillStyle = pd.edge; ox.fillRect(1, 1, 30, 1); ox.fillRect(1, 30, 30, 1); ox.fillRect(1, 1, 1, 30); ox.fillRect(30, 1, 1, 30);
      ox.fillStyle = 'rgba(0,0,0,0.35)'; ox.fillRect(2, 2, 28, 1); ox.fillRect(2, 29, 28, 1); ox.fillRect(2, 2, 1, 28); ox.fillRect(29, 2, 1, 28);
      ox.fillStyle = '#0e0b16'; ox.fillRect(0, 0, 1, 1); ox.fillRect(31, 0, 1, 1); ox.fillRect(0, 31, 1, 1); ox.fillRect(31, 31, 1, 1);
      return { w: 32, h: 32, ox: 0, oy: 0, n: out, _f: null, _a: null };
    });
    _ch_put(c, spr, x, y, { alpha: o.alpha });
    if (who === 's1') {
      const pa = c.globalAlpha, bandY = Math.floor((t * 22) % 44) - 8;
      c.globalAlpha = pa * 0.22; c.fillStyle = '#bfe0ff';
      const y0 = Math.max(2, bandY), y1 = Math.min(30, bandY + 4); if (y1 > y0) c.fillRect(Math.round(x) + 2, Math.round(y) + y0, 28, y1 - y0);
      if (Math.floor(t * 12) % 9 === 0) { c.globalAlpha = pa * 0.35; c.fillStyle = '#e8f4ff'; c.fillRect(Math.round(x) + 2, Math.round(y) + 6 + (Math.floor(t * 12) * 7) % 20, 28, 1); }
      c.globalAlpha = pa;
    }
    if (who === 'omega') {
      const pa = c.globalAlpha, gl = { angry: '#ff5a2a', sad: '#3a58a8', happy: '#ffe28a' }[mood] || '#ffcc44';
      c.globalAlpha = pa * (0.12 + 0.1 * Math.sin(t * 4)); c.globalCompositeOperation = 'lighter'; c.fillStyle = gl; c.fillRect(Math.round(x) + 2, Math.round(y) + 2, 28, 28);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = pa;
    }
  } catch (e) { }
}

// ---------- enemies --------------------------------------------------------------------
function _ch_ell(R, cx, cy, rx, ry, col) {
  if (rx < 0 || ry < 0) return;
  for (let y = -ry; y <= ry; y++) {
    const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.5) * (ry + 0.5)))));
    R(Math.round(cx) - hw, Math.round(cy) + y, hw * 2 + 1, 1, col);
  }
}
function _ch_blobShade(R, cx, cy, rx, ry, dark, base, lite) {
  _ch_ell(R, cx, cy, rx, ry, dark);
  _ch_ell(R, cx - 1, cy - 1, Math.max(0, rx - 1), Math.max(0, ry - 1), base);
  if (rx > 3 && ry > 3) _ch_ell(R, cx - 2, cy - 2, rx - 3, ry - 3, lite);
}
function _ch_sparks(R, i, n, cx, cy, r, c1, c2) {
  for (let k = 0; k < n; k++) {
    const a = k * 2.399 + i * 1.7, rad = r * (0.55 + 0.45 * (((k * 7 + i * 3) % 5) / 5));
    R(Math.round(cx + Math.cos(a) * rad), Math.round(cy + Math.sin(a) * rad), 1, 1, (k + i) & 1 ? c1 : c2);
  }
}
function _ch_bolt(R, x0, y0, x1, y1, i, col) { // jagged one-pixel line
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let k = 0; k <= n; k++) {
    const j = ((k * 5 + i * 3) % 3) - 1;
    R(Math.round(x0 + (x1 - x0) * k / n) + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? j : 0), Math.round(y0 + (y1 - y0) * k / n) + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? 0 : j), 1, 1, col);
  }
}

// --- wisp ---
function _ch_wispGen(R, S) {
  const a = S.a, ph = S.ph, s = S.s, cy = -7;
  let rr = 4 + Math.round(Math.sin(ph) * 0.9), ex = 0, ey = 0, sq = 0;
  if (a === 'windup') { rr = 5 - Math.round(s * 2); }
  if (a === 'hurt') { sq = 2; rr = 4; }
  if (a === 'ko') { rr = Math.max(0, Math.round(4 * (1 - s))); }
  if (a === 'confused') { ex = Math.round(Math.cos(ph) * 2); ey = Math.round(Math.sin(ph) * 2); }
  const hal = a === 'windup' ? 'rgba(160,255,230,0.45)' : 'rgba(47,224,160,0.28)';
  if (a === 'attack') {
    const L = 3 + Math.round(s * 3);
    for (let k = 5; k >= 0; k--) { _ch_ell(R, k * 3, cy, Math.max(1, 4 - k), Math.max(1, 3 - (k >> 1)), k > 3 ? 'rgba(47,224,160,0.35)' : k > 1 ? '#1fc090' : '#2fe0a0'); }
    _ch_ell(R, -1, cy, L, 3, '#7af0c0'); _ch_ell(R, -2, cy, 2, 2, '#e8fff4');
    R(-6, cy - 1, 2, 1, '#fff'); _ch_sparks(R, S.i, 5, 3, cy, 8, '#fff6a0', '#d8fff0');
    return;
  }
  if (rr <= 0) { _ch_sparks(R, S.i, 6, 0, cy, 6, '#d8fff0', '#2fe0a0'); return; }
  _ch_ell(R, ex, cy + ey, rr + 2, rr + 2 - sq, hal);
  // tail (teardrop) toward the back/bottom
  if (a !== 'ko') { R(ex + rr - 1, cy + ey + 1, 2, 2, '#1fc090'); R(ex + rr + 1, cy + ey + 3, 2, 1, 'rgba(47,224,160,0.6)'); R(ex + rr, cy + ey + 2, 1, 1, '#7af0c0'); }
  _ch_blobShade(R, ex, cy + ey, rr, rr - sq, '#0e8a6a', '#1fc090', '#7af0c0');
  _ch_ell(R, ex - 1, cy + ey - 1, Math.max(0, rr - 3), Math.max(0, rr - 3 - sq), '#e8fff4');
  if (rr > 2) { R(ex - 2, cy + ey - 1, 1, 1, '#fff'); }
  // eyes (two dark pips)
  if (a !== 'ko' && rr >= 3) { R(ex - 2, cy + ey, 1, 1, '#0a4a3a'); R(ex, cy + ey, 1, 1, '#0a4a3a'); }
  _ch_sparks(R, S.i, a === 'windup' ? 6 : 3, ex, cy + ey, rr + 3, '#fff6a0', '#d8fff0');
  if (a === 'hurt') R(ex - rr - 2, cy, 2, 1, '#fff');
}

// --- organism ---
function _ch_orgGen(R, S) {
  const a = S.a, ph = S.ph, s = S.s;
  let rx = 19, ry = 13, cy = -19, up = 0, lash = 0, melt = 0;
  if (a === 'idle' || a === 'move' || a === 'confused') { ry += Math.round(Math.sin(ph) * 1.2); rx -= Math.round(Math.sin(ph) * 0.8); }
  if (a === 'windup') { ry += Math.round(s * 4); rx -= Math.round(s * 3); up = s; cy -= Math.round(s * 2); }
  if (a === 'attack') { lash = s; rx += Math.round(s * 3); ry -= Math.round(s * 2); }
  if (a === 'hurt') { ry -= Math.round(Math.sin(s * Math.PI) * 5); rx += Math.round(Math.sin(s * Math.PI) * 4); }
  if (a === 'ko') { melt = s; ry = Math.max(2, Math.round(ry * (1 - s * 0.85))); rx += Math.round(s * 6); }
  cy = -ry - 3;
  const dark = melt > 0.5 ? '#0a4a40' : '#0a6a5a';
  // tendrils (behind body)
  if (a !== 'ko' || s < 0.5) {
    const T = [[-16, 0, -1], [-9, 2, -1], [8, 2, 1], [15, 0, 1], [0, 3, 0], [-3, -1, 0]];
    T.forEach((tn, k) => {
      let x = tn[0], y = cy + ry - 4 + tn[1];
      let ang = Math.sin(ph + k * 1.3) * 2;
      const len = 7 + (k & 1) * 3 + Math.round(up * 6) + (a === 'attack' && tn[2] <= 0 ? Math.round(lash * 14) : 0);
      for (let q = 0; q < len; q += 2) {
        const sx = tn[2] === 0 ? 0 : tn[2] * q * 0.7;
        const px_ = Math.round(x + sx + Math.sin(ph + q * 0.5 + k) * 1.5);
        const py_ = a === 'attack' && tn[2] <= 0 ? Math.round(y - q * 0.15 + Math.sin(q) * 0.5) : Math.round(y + q * 0.5 - (up ? q * 1.1 : 0));
        const px2 = a === 'attack' && tn[2] <= 0 ? Math.round(x - q * 1.0) : px_;
        R(px2, Math.min(-2, py_), 2, 2, q > len - 3 ? '#7af0c0' : '#0e8a6a');
      }
      if (len > 0) { R(a === 'attack' && tn[2] <= 0 ? Math.round(x - len) : Math.round(x + tn[2] * len * 0.7), Math.min(-2, Math.round(y + len * 0.4)), 1, 1, '#fff6a0'); }
    });
  }
  // base spread / pseudopods
  R(-rx + 2, -3, rx * 2 - 3, 3, dark); R(-rx - 1, -2, 4, 2, dark); R(rx - 3, -2, 4, 2, dark);
  // body rows with wobble
  for (let y = -ry; y <= ry; y++) {
    const hw0 = rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.8) * (ry + 0.8))));
    const hw = Math.round(hw0 + Math.sin(y * 0.8 + ph) * 1.4);
    const hw2 = Math.round(hw0 + Math.cos(y * 0.7 - ph) * 1.4);
    R(-hw, cy + y, hw + hw2, 1, dark);
  }
  for (let y = -ry + 1; y <= ry - 1; y++) {
    const hw0 = (rx - 2) * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.5) * (ry + 0.5))));
    const hw = Math.round(hw0 + Math.sin(y * 0.8 + ph) * 1.2), hw2 = Math.round(hw0 + Math.cos(y * 0.7 - ph) * 1.2);
    R(-hw + 1, cy + y, hw + hw2 - 2, 1, y < -ry * 0.2 ? '#1fc090' : '#16a07a');
  }
  _ch_ell(R, -4, cy - 3, Math.round(rx * 0.55), Math.round(ry * 0.55), '#3ee0aa');
  // bubbles / swirl texture
  for (let k = 0; k < 7; k++) { const bx = Math.round(Math.cos(k * 1.9 + ph * 0.5) * rx * 0.6), by = Math.round(Math.sin(k * 2.7 + ph) * ry * 0.5); R(bx, cy + by, 2, 1, 'rgba(216,255,240,0.55)'); }
  // nucleus with slit eye
  const nx = -3 + (a === 'confused' ? Math.round(Math.cos(ph) * 3) : 0), ny = cy - 2 + (a === 'confused' ? Math.round(Math.sin(ph) * 2) : 0);
  if (a !== 'ko' || s < 0.6) {
    const nr = a === 'windup' ? 6 : 5;
    _ch_ell(R, nx, ny, nr + 1, nr + 1, 'rgba(255,246,160,0.35)');
    _ch_ell(R, nx, ny, nr, nr, '#c8fff0'); _ch_ell(R, nx - 1, ny - 1, nr - 2, nr - 2, '#f4fffa');
    const open = a === 'hurt' ? 0 : 1;
    if (open) { R(nx - 1, ny - 3, 2, 6, '#0a2a28'); R(nx - 2, ny - 1, 4, 2, '#0a2a28'); R(nx, ny - 1, 1, 2, a === 'attack' || a === 'windup' ? '#ff5a3a' : '#ffe27a'); }
    else R(nx - 3, ny, 6, 1, '#0a2a28');
  }
  _ch_sparks(R, S.i, 7, 0, cy, rx + 4, '#fff6a0', '#d8fff0');
  if (S.i % 2 === 0) { _ch_bolt(R, -rx - 2, cy - 4, -rx - 8, cy - 9, S.i, '#fff6a0'); _ch_bolt(R, rx + 1, cy - 6, rx + 6, cy - 12, S.i + 1, '#d8fff0'); }
  if (melt > 0.3) { for (let k = 0; k < 5; k++) R(-rx + 6 + k * 7, -3 - Math.round(melt * 3), 2, 3 + (k & 1), dark); }
}

// --- gell guard (lumpy orange blob, eye-bulb, claw arm) ---
function _ch_gellGen(R, S) {
  const a = S.a, ph = S.ph, s = S.s;
  let sq = 0, lean = 0, up = 0, out = 0, eye = 2, wid = 0;
  if (a === 'idle' || a === 'confused') sq = Math.round(Math.sin(ph) * 1);
  if (a === 'move') { sq = Math.round(Math.sin(ph * 2) * 1.4); }
  if (a === 'windup') { lean = Math.round(s * 3); up = Math.round(s * 10); sq = -1; eye = 1; }
  if (a === 'attack') { lean = -Math.round(s * 4); out = Math.round(s * 7); up = 4 - Math.round(s * 6); sq = 1; eye = 3; wid = 1; }
  if (a === 'hurt') { sq = Math.round(Math.sin(s * Math.PI) * 5); wid = Math.round(Math.sin(s * Math.PI) * 3); eye = 0; lean = Math.round(Math.sin(s * Math.PI) * 2); }
  if (a === 'ko') { sq = Math.round(s * 6); wid = Math.round(s * 5); eye = s > 0.5 ? 0 : 1; }
  const ry = Math.max(2, 8 - sq), rx = 8 + wid, cx = 1 + lean, cy = -2 - ry;
  const dark = '#8a4620', base = '#c8742e', lite = '#e8a24c', hi = '#ffd08a';
  // feet
  R(cx - 6, -2, 5, 2, '#5a2c12'); R(cx + 2, -2, 5, 2, '#5a2c12');
  if (a === 'move' && (S.i & 2)) { R(cx - 6, -3, 5, 1, '#5a2c12'); }
  // right stub arm (far)
  R(cx + rx - 1, cy + 1, 4, 3, dark); R(cx + rx + 2, cy + 2, 2, 2, '#e8d8b8');
  // body
  _ch_blobShade(R, cx, cy, rx, ry, dark, base, lite);
  _ch_ell(R, cx - rx + 3, cy - 3, 2, 2, lite); _ch_ell(R, cx + rx - 3, cy - 4, 3, 2, base); _ch_ell(R, cx + 2, cy + ry - 3, 3, 2, base);
  R(cx - 4, cy - 4, 1, 1, hi); R(cx - 3, cy - 5, 2, 1, hi); R(cx + 3, cy - 2, 1, 1, dark); R(cx - 5, cy + 2, 1, 1, dark); R(cx + 5, cy + 3, 1, 1, dark);
  _ch_ell(R, cx + rx - 5, cy + ry - 2, 2, 2, dark); _ch_ell(R, cx - rx + 4, cy + ry - 3, 2, 2, dark); R(cx + rx - 4, cy - 1, 1, 1, hi); R(cx + 1, cy - ry + 2, 2, 1, lite);
  // grin
  if (a !== 'ko') { R(cx - 4, cy + 2, 7, 1, '#3a1408'); R(cx - 3, cy + 3, 1, 1, '#f4ead0'); R(cx - 1, cy + 3, 1, 1, '#f4ead0'); R(cx + 1, cy + 3, 1, 1, '#f4ead0'); }
  // eye stalk & bulb
  const ex = cx - 1, ey = cy - ry - 4;
  if (eye > 0) {
    R(ex - 1, ey + 2, 3, 3, base);
    _ch_ell(R, ex, ey, 3, 3, 'rgba(255,230,80,0.35)');
    _ch_ell(R, ex, ey, 3, 3, eye === 3 ? '#ff7a30' : '#ffe84a'); _ch_ell(R, ex, ey, 2, 2, eye === 3 ? '#ffd060' : '#fffbb0');
    R(ex - 1, ey - 1, 2, 3, '#3a0a00'); if (eye === 1) R(ex - 3, ey - 3, 7, 3, base);
    R(ex - 2, ey - 2, 1, 1, '#fff');
  } else { R(ex - 1, ey + 1, 3, 4, base); R(ex - 3, ey + 2, 7, 2, '#c8a030'); R(ex - 2, ey + 3, 5, 1, '#6a4a10'); }
  // claw arm (front, faces left)
  const shx = cx - rx + 1, shy = cy + 1;
  const hx = shx - 6 - out, hy = shy + 3 - up;
  _ch_limb(R, shx, shy, hx, hy, 3, dark); _ch_limb(R, shx + 1, shy - 1, hx + 1, hy - 1, 2, base);
  R(hx - 1, hy - 1, 4, 5, '#b0642a'); R(hx - 1, hy - 1, 4, 1, lite);
  const gap = (a === 'attack' || a === 'windup') ? 3 : 2;
  R(hx - 4, hy - gap, 4, 2, '#e8d8b8'); R(hx - 5, hy - gap + 1, 1, 1, '#c8b890'); R(hx - 4, hy + 2 + (gap - 2), 4, 2, '#e8d8b8'); R(hx - 5, hy + 2 + (gap - 2), 1, 1, '#c8b890');
  R(hx - 4, hy - gap + 1, 4, 1, '#a89870'); R(hx - 4, hy + 3 + (gap - 2), 4, 1, '#a89870');
}

// --- sentinel (armoured gell with crystal plates) ---
function _ch_sentGen(R, S) {
  const a = S.a, ph = S.ph, s = S.s;
  let sq = 0, lean = 0, up = 0, out = 0, eye = 2, sl = 0;
  if (a === 'idle' || a === 'confused') sq = Math.round(Math.sin(ph) * 0.9);
  if (a === 'move') { sq = Math.round(Math.sin(ph * 2) * 1.2); }
  if (a === 'windup') { lean = Math.round(s * 3); up = Math.round(s * 11); sq = 1; eye = 1; }
  if (a === 'attack') { lean = -Math.round(s * 4); out = Math.round(s * 8); up = 5 - Math.round(s * 7); sq = 1; eye = 3; }
  if (a === 'hurt') { sq = Math.round(Math.sin(s * Math.PI) * 3); lean = Math.round(Math.sin(s * Math.PI) * 3); eye = 0; }
  if (a === 'ko') { sq = Math.round(s * 12); sl = Math.round(s * 6); eye = 0; }
  const ar = '#6a7a98', arH = '#9ab0d0', arD = '#38425c', fl = '#b8642a', flD = '#7a3c18', cr = '#5ae8e0', crD = '#1a8a9a', crH = '#d8fffc';
  const cx = lean + 1, top = -30 + sq;
  // legs
  R(cx - 8 - sl, -10, 6, 8, arD); R(cx + 2 + sl, -10, 6, 8, arD); R(cx - 8 - sl, -10, 2, 8, ar); R(cx + 2 + sl, -10, 2, 8, ar);
  R(cx - 10 - sl, -3, 9, 3, arD); R(cx + 1 + sl, -3, 9, 3, arD); R(cx - 10 - sl, -3, 9, 1, arH); R(cx + 1 + sl, -3, 9, 1, arH);
  if (a === 'move' && (S.i & 2)) { R(cx - 10, -4, 9, 1, arD); }
  // flesh torso
  _ch_ell(R, cx, -14 + (sq >> 1), 10, Math.max(4, 8 - (sq >> 1)), flD); _ch_ell(R, cx - 1, -15 + (sq >> 1), 8, Math.max(3, 6 - (sq >> 1)), fl);
  // chest plate
  const ty = top + 8;
  R(cx - 8, ty, 16, 4, ar); R(cx - 8, ty, 16, 1, arH); R(cx - 6, ty + 4, 12, 6, arD); R(cx - 5, ty + 4, 10, 5, ar); R(cx - 5, ty + 4, 10, 1, arH); R(cx - 1, ty + 4, 2, 5, arD);
  R(cx - 4, ty + 10, 8, 2, ar); R(cx - 3, ty + 10, 6, 1, arH);
  // crystal in chest
  R(cx - 1, ty + 5, 2, 3, cr); R(cx - 1, ty + 5, 1, 1, crH);
  // pauldrons + crystal spikes
  _ch_ell(R, cx - 10, ty + 1, 4, 3, arD); _ch_ell(R, cx - 10, ty, 3, 2, ar); R(cx - 12, ty - 1, 2, 1, arH);
  _ch_ell(R, cx + 10, ty + 1, 4, 3, arD); _ch_ell(R, cx + 10, ty, 3, 2, ar);
  const sp = (x, y, h, c, cd) => { for (let k = 0; k < h; k++) { const w = Math.max(1, 3 - Math.floor(k * 3 / h)); R(x - (w >> 1), y - k, w, 1, k === 0 ? cd : c); } R(x, y - h + 1, 1, 1, crH); };
  sp(cx - 11, ty - 1, 6, cr, crD); sp(cx - 8, ty - 1, 4, cr, crD); sp(cx + 10, ty - 1, 7, cr, crD); sp(cx + 7, ty - 1, 4, cr, crD); sp(cx + 13, ty + 2, 5, cr, crD);
  // head dome with eye-bulb
  _ch_ell(R, cx - 1, top + 4, 5, 4, arD); _ch_ell(R, cx - 2, top + 3, 4, 3, ar); R(cx - 4, top + 1, 3, 1, arH);
  const ex = cx - 2, ey = top + 5;
  if (eye > 0) { _ch_ell(R, ex, ey, 3, 2, 'rgba(255,230,80,0.4)'); R(ex - 2, ey - 1, 5, 3, eye === 3 ? '#ff7a30' : '#ffe84a'); R(ex - 1, ey, 3, 1, eye === 3 ? '#ffd060' : '#fffbb0'); R(ex, ey - 1, 1, 3, '#3a0a00'); }
  else R(ex - 2, ey, 5, 1, '#1a1a28');
  R(cx - 6, top + 7, 9, 2, arD); R(cx - 6, top + 7, 9, 1, ar);
  // crest crystal
  sp(cx + 1, top + 1, 5, cr, crD);
  // claw arm (armoured gauntlet)
  const shx = cx - 11, shy = ty + 4, hx = shx - 6 - out, hy = shy + 5 - up;
  _ch_limb(R, shx, shy, hx, hy, 4, flD); _ch_limb(R, shx + 1, shy - 1, hx + 1, hy - 1, 2, fl);
  R(hx - 2, hy - 2, 6, 7, arD); R(hx - 2, hy - 2, 6, 2, ar); R(hx - 2, hy - 2, 6, 1, arH); R(hx - 1, hy + 3, 4, 1, ar);
  const gap = (a === 'attack' || a === 'windup') ? 4 : 3;
  R(hx - 7, hy - gap, 6, 2, '#e8e0d0'); R(hx - 8, hy - gap + 1, 1, 1, '#c8c0b0'); R(hx - 7, hy + 2 + gap - 3, 6, 2, '#e8e0d0'); R(hx - 8, hy + 2 + gap - 3, 1, 1, '#c8c0b0');
  // rear arm
  R(cx + 11, ty + 2, 4, 8, flD); R(cx + 11, ty + 9, 4, 3, arD);
}

// --- mote (antimatter star with ring) ---
function _ch_moteGen(R, S) {
  const a = S.a, ph = S.ph, s = S.s, cy = -7;
  let rr = 5, ry = 2, core = 2, hot = 0, tilt = 0;
  if (a === 'windup') { rr = 5 - Math.round(s * 2); core = 2 + (s > 0.6 ? 1 : 0); hot = 1; }
  if (a === 'attack') { rr = 5 + Math.round(s * 3); ry = 2 + Math.round(s * 2); hot = 1; }
  if (a === 'hurt') { rr = 4; }
  if (a === 'ko') { rr = Math.max(0, Math.round(5 * (1 - s))); core = s > 0.6 ? 0 : 2; }
  if (a === 'confused') { tilt = Math.round(Math.sin(ph) * 2); }
  if (a === 'ko' && s > 0.7) { _ch_sparks(R, S.i, 8, 0, cy, 3 + (s - 0.7) * 14, '#c8a0ff', '#fff'); return; }
  const pts = [];
  for (let k = 0; k < 24; k++) { const ang = k / 24 * Math.PI * 2 + ph; pts.push([Math.round(Math.cos(ang) * rr), Math.round(Math.sin(ang) * ry) + Math.round(Math.cos(ang) * tilt * 0.5), Math.sin(ang) < 0]); }
  _ch_ell(R, 0, cy, rr + 1, rr, 'rgba(150,90,255,0.22)'); _ch_ell(R, 0, cy, 3, 3, 'rgba(190,140,255,0.35)');
  for (const p of pts) if (p[2]) R(p[0], cy + p[1], 1, 1, '#6a3ad0');
  // star core
  R(-1, cy - core - 1, 3, core * 2 + 3, '#0c0618'); R(-core - 1, cy - 1, core * 2 + 3, 3, '#0c0618');
  R(-1, cy - 1, 3, 3, '#000'); R(-1, cy - core - 1, 1, 1, '#8a5af0'); R(0, cy + core + 1, 1, 1, '#8a5af0'); R(-core - 1, cy, 1, 1, '#8a5af0'); R(core + 1, cy - 1, 1, 1, '#8a5af0');
  R(-1, cy - 2, 1, 1, '#4a2a90'); R(1, cy + 1, 1, 1, '#4a2a90');
  if (hot) { R(0, cy, 1, 1, '#fff'); R(-1, cy, 3, 1, '#c8a0ff'); }
  for (const p of pts) if (!p[2]) R(p[0], cy + p[1], 1, 1, (p[0] + Math.round(ph * 3)) % 5 === 0 ? '#ffffff' : '#a070ff');
  if (a === 'attack' || a === 'windup') _ch_sparks(R, S.i, 4, 0, cy, rr + 2, '#fff', '#c8a0ff');
}

// --- shade (warped silhouette) ---
function _ch_shadeGen(R, S) {
  const a = S.a, ph = S.ph, s = S.s;
  let amp = 1.3, tall = 0, lean = 0, reach = 0, split = 0, vis = 1, fade = 0, glow = 0;
  if (a === 'move') { lean = 2; amp = 1.8; }
  if (a === 'windup') { tall = Math.round(s * 3); amp = 0.8 + s; glow = 1; lean = -1; }
  if (a === 'attack') { lean = 4 - 0; reach = Math.round(s * 10); split = Math.round(s * 3); glow = 2; amp = 2; }
  if (a === 'hurt') { amp = 3.5; split = Math.round(Math.sin(s * Math.PI) * 3); glow = 3; }
  if (a === 'ko') { fade = s; amp = 2 + s * 2; }
  if (a === 'confused') { amp = 3; split = 1 + Math.round(Math.sin(ph) * 1); }
  const H = 26 + tall;
  const prof = (y) => { // y from 0 (top) .. H (bottom)
    if (y < 7) return 3 + Math.round(y * 0.4);       // head
    if (y < 11) return 6 + (y - 7);                    // shoulders
    return Math.max(2, Math.round(9 - (y - 11) * 0.5));   // tapering
  };
  for (let y = 0; y < H; y++) {
    if (fade > 0 && ((y * 7 + S.i * 3) % 10) < fade * 10 * (1.2 - y / H * 0.8)) continue;
    const w = prof(y), wob = Math.round(Math.sin(y * 0.55 + ph * 2) * amp), yy = -(H - y) + 0;
    const lx = -w + wob + lean * (1 - y / H) * -1 - (y < 20 ? 0 : 0), ww = w * 2;
    const flick = ((y * 13 + S.i * 7) % 11) === 0;
    R(lx, yy, ww, 1, flick ? '#3a2470' : '#140a28');
    if (ww > 4) { R(lx + 2, yy, ww - 4, 1, (y & 1) ? '#22124a' : '#1a0e38'); }
    R(lx, yy, 1, 1, '#9a6cff'); R(lx + ww - 1, yy, 1, 1, '#6a3ad0');
    if (split && (y % 5 === 0)) { R(lx + split * 2 + ww, yy, 2, 1, 'rgba(154,108,255,0.5)'); R(lx - split * 2 - 2, yy, 2, 1, 'rgba(154,108,255,0.5)'); }
    // stars inside
    if (ww > 5 && ((y * 5 + S.i) % 4) === 0) R(lx + 2 + ((y * 3 + S.i * 2) % (ww - 4)), yy, 1, 1, ((y + S.i) & 1) ? '#ffffff' : '#b8a0ff');
  }
  if (a === 'ko' && fade > 0.85) return;
  // eyes
  const ey = -(H - 5), wob5 = Math.round(Math.sin(5 * 0.55 + ph * 2) * amp), ec = glow > 1 ? '#ff6aa0' : '#ffffff';
  R(-3 + wob5 - 0, ey, 2, 1, ec); R(1 + wob5, ey, 2, 1, ec);
  if (glow) { R(-4 + wob5, ey, 1, 1, 'rgba(255,255,255,0.4)'); R(3 + wob5, ey, 1, 1, 'rgba(255,255,255,0.4)'); R(-3 + wob5, ey + 1, 2, 1, 'rgba(255,120,200,0.5)'); R(1 + wob5, ey + 1, 2, 1, 'rgba(255,120,200,0.5)'); }
  // arms: wispy tendrils
  const ay = -(H - 12);
  const armLen = 5 + reach;
  for (let k = 0; k < armLen; k++) { const wy = Math.round(Math.sin(k * 0.8 + ph * 2) * 1.2); R(-8 - k - (a === 'attack' ? 0 : 0), ay + 2 + wy + (a === 'windup' ? -Math.round(s * 4) : Math.floor(k / 3)), 2, 1, k > armLen - 3 ? '#c8a0ff' : '#2a1858'); }
  for (let k = 0; k < 4; k++) R(7 + k, ay + 3 + k, 2, 1, '#2a1858');
  if (a === 'attack') { for (let k = 0; k < 3; k++) R(-8 - armLen - 1, ay + k * 2, 2, 1, '#ffffff'); }
  if (a !== 'ko') _ch_sparks(R, S.i, 3, 0, -H / 2, 12, '#b8a0ff', '#ffffff');
}

// --- colossus (huge gell) ---
function _ch_colGen(R, S) {
  const a = S.a, ph = S.ph, s = S.s;
  let sq = Math.round(Math.sin(ph) * 1), lean = 0, armUp = 0, armOut = 0, eye = 2, sink = 0, wide = 0, rarm = 0;
  if (a === 'windup') { armUp = Math.round(s * 22); lean = Math.round(s * 4); sq = -2; eye = 1; rarm = Math.round(s * 14); }
  if (a === 'attack') { armUp = 22 - Math.round(s * 40); lean = 4 - Math.round(s * 12); armOut = Math.round(s * 12); sq = Math.round(s * 4); eye = 3; rarm = 14 - Math.round(s * 22); }
  if (a === 'hurt') { lean = Math.round(Math.sin(s * Math.PI) * 4); sq = Math.round(Math.sin(s * Math.PI) * 4); eye = 0; wide = Math.round(Math.sin(s * Math.PI) * 2); }
  if (a === 'ko') { sink = Math.round(s * 26); wide = Math.round(s * 8); eye = s > 0.4 ? 0 : 1; sq = Math.round(s * 8); }
  if (a === 'confused') { lean = Math.round(Math.sin(ph) * 3); }
  const dark = '#7a3c18', base = '#bc6a2a', lite = '#e0984a', hi = '#ffd08a', deep = '#4a2010', brass = '#c8a030', brassD = '#7a5c14';
  const cx = lean, by = -sink;
  // back spikes
  for (let k = 0; k < 5; k++) { const x = cx + 6 + k * 4, y = by - 50 + k * 4 + sq, h = 9 - k; for (let q = 0; q < h; q++) R(x - (q < h - 2 ? 2 : 1), y - q, 4 - (q > h - 3 ? 2 : 0), 1, q > h - 3 ? '#d8c8a8' : deep); }
  // legs
  R(cx - 18, by - 20, 14, 18, dark); R(cx + 4, by - 20, 14, 18, dark); R(cx - 18, by - 20, 4, 18, base); R(cx + 4, by - 20, 4, 18, base);
  R(cx - 21 - wide, by - 4, 18 + wide, 4, deep); R(cx + 3, by - 4, 18 + wide, 4, deep); R(cx - 21 - wide, by - 4, 18 + wide, 1, dark); R(cx + 3, by - 4, 18 + wide, 1, dark);
  for (let k = 0; k < 3; k++) { R(cx - 21 - wide + k * 5, by - 2, 3, 2, '#e8d8b8'); R(cx + 3 + k * 5 + 1, by - 2, 3, 2, '#e8d8b8'); }
  // rear arm (right side)
  const rsx = cx + 20, rsy = by - 42 + sq, rhx = rsx + 6 - rarm * 0, rhy = rsy + 22 - rarm;
  _ch_limb(R, rsx, rsy, rhx, rhy, 8, dark); _ch_limb(R, rsx, rsy - 1, rhx, rhy - 1, 4, base);
  _ch_ell(R, rhx + 1, rhy + 2, 6, 5, deep); _ch_ell(R, rhx, rhy + 1, 5, 4, dark); R(rhx - 3, rhy + 5, 3, 3, '#e8d8b8'); R(rhx + 1, rhy + 5, 3, 3, '#e8d8b8'); R(rhx + 5, rhy + 4, 3, 3, '#e8d8b8');
  R(rsx - 4, rsy + 6, 10, 3, brass); R(rsx - 4, rsy + 6, 10, 1, '#f0d060');
  // torso
  const ty = by - 22 - sq, ry = 20 - (sq >> 1), rx = 25 + wide;
  _ch_blobShade(R, cx, ty - ry + 4, rx, ry, dark, base, lite);
  _ch_ell(R, cx - 14, ty - ry - 2, 6, 5, lite); _ch_ell(R, cx + 12, ty - ry + 2, 8, 6, base); _ch_ell(R, cx + 6, ty - 4, 7, 4, base); _ch_ell(R, cx - 8, ty - 6, 5, 4, lite);
  for (let k = 0; k < 10; k++) { R(cx - 18 + ((k * 9) % 36), ty - ry + 3 + ((k * 13) % (ry * 2 - 4)), 2, 1, hi); R(cx - 14 + ((k * 7) % 30), ty - ry + 6 + ((k * 11) % (ry * 2 - 8)), 2, 2, deep); }
  R(cx - 6, ty - ry + 1, 3, 1, hi); R(cx - 12, ty - ry + 5, 2, 1, hi);
  // scars
  R(cx + 8, ty - ry + 8, 1, 6, deep); R(cx + 9, ty - ry + 12, 1, 4, deep); R(cx + 7, ty - ry + 10, 3, 1, '#d8a878');
  // maw
  if (a !== 'ko' || s < 0.4) {
    const my = ty - 6, open = (a === 'attack' || a === 'windup') ? 4 : 2;
    R(cx - 12, my, 22, open, '#2a0a06'); R(cx - 12, my - 1, 22, 1, deep);
    for (let k = 0; k < 6; k++) { R(cx - 11 + k * 4, my, 2, 2, '#f4ead0'); R(cx - 9 + k * 4, my + open - 2, 2, 2, '#f4ead0'); }
  }
  // eye stalk + bulb
  const ex = cx - 4, ey = ty - ry * 2 + 2 - Math.round(sq * 0.5);
  R(ex - 3, ey + 2, 6, 9, base); R(ex - 3, ey + 2, 2, 9, lite); R(ex + 2, ey + 2, 1, 9, dark);
  if (eye > 0) {
    _ch_ell(R, ex, ey - 1, 8, 7, 'rgba(255,230,80,0.3)');
    _ch_ell(R, ex, ey - 1, 6, 6, deep); _ch_ell(R, ex, ey - 1, 5, 5, eye === 3 ? '#ff7a30' : '#ffe84a'); _ch_ell(R, ex - 1, ey - 2, 3, 3, eye === 3 ? '#ffc060' : '#fffbb0');
    R(ex - 1, ey - 4, 3, 6, '#3a0a00'); R(ex - 3, ey - 2, 7, 2, eye === 1 ? '#3a0a00' : 'rgba(0,0,0,0)'); R(ex - 3, ey - 4, 2, 1, '#fff');
    if (eye === 1) R(ex - 6, ey - 7, 13, 4, base);
  } else { _ch_ell(R, ex, ey, 6, 5, base); R(ex - 5, ey, 11, 2, '#c8a030'); R(ex - 4, ey + 1, 9, 1, '#6a4a10'); }
  // main claw arm (front, faces left)
  const shx = cx - 22, shy = ty - 18, hx = shx - 14 - armOut, hy = shy + 16 - armUp;
  _ch_limb(R, shx, shy, hx, hy, 9, dark); _ch_limb(R, shx, shy - 1, hx, hy - 1, 5, base); _ch_limb(R, shx - 1, shy - 2, hx - 1, hy - 2, 2, lite);
  R(shx - 6, shy + 4 - (armUp >> 3), 11, 3, brass); R(shx - 6, shy + 4 - (armUp >> 3), 11, 1, '#f0d060'); R(shx - 6, shy + 6 - (armUp >> 3), 11, 1, brassD);
  _ch_ell(R, hx, hy + 1, 8, 7, deep); _ch_ell(R, hx + 1, hy, 7, 6, dark); _ch_ell(R, hx + 2, hy - 1, 4, 3, base);
  const gap = (a === 'attack' || a === 'windup') ? 7 : 5;
  R(hx - 15, hy - gap, 11, 4, '#e8d8b8'); R(hx - 16, hy - gap + 2, 2, 2, '#c8b890'); R(hx - 15, hy - gap + 3, 11, 1, '#a89870'); R(hx - 15, hy - gap, 11, 1, '#fff6e0');
  R(hx - 15, hy + gap - 2, 11, 4, '#e8d8b8'); R(hx - 16, hy + gap - 2, 2, 2, '#c8b890'); R(hx - 15, hy + gap + 1, 11, 1, '#a89870');
}

// --- darkside (shadow-beast with Omega-like crest) ---
function _ch_darkGen(R, S) {
  const a = S.a, ph = S.ph, s = S.s;
  let rear = 0, lunge = 0, sq = Math.round(Math.sin(ph) * 1), eye = 1, claw = 0, fade = 0, flare = 0;
  if (a === 'move') { sq = Math.round(Math.sin(ph * 2) * 1.5); }
  if (a === 'windup') { rear = Math.round(s * 6); claw = Math.round(s * 8); flare = s; eye = 2; }
  if (a === 'attack') { rear = 6 - Math.round(s * 9); lunge = Math.round(s * 6); claw = 8 - Math.round(s * 16); eye = 2; flare = 1; }
  if (a === 'hurt') { lunge = -Math.round(Math.sin(s * Math.PI) * 4); sq = Math.round(Math.sin(s * Math.PI) * 4); eye = 0; }
  if (a === 'ko') { fade = s; sq = Math.round(s * 10); eye = s > 0.5 ? 0 : 1; }
  if (a === 'confused') { lunge = Math.round(Math.sin(ph) * 3); }
  const bd = '#140a1e', bm = '#2a1640', bl = '#46286a', vein = '#ff6a2a', veinH = '#ffc060', bone = '#e0d4ee', boneD = '#8a7aa0';
  const plate = '#8a7aa6', plateH = '#b8aad2', plateD = '#4a3c62', gold = '#e8c050', goldD = '#8a6420', goldM = '#c89a30';
  const cx = 4 + lunge, ty = -22 + (sq >> 1);
  const ok = (y) => !(fade > 0 && ((y * 7 + S.i * 3) % 10) < fade * 11 * (1.1 - (y + 56) / 56 * 0.7));
  const RR = (x, y, w, h, c) => { if (ok(y)) R(x, y, w, h, c); };
  const EL = (x, y, rx, ry, c) => { for (let q = -ry; q <= ry; q++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - q * q / ((ry + 0.5) * (ry + 0.5))))); RR(Math.round(x) - hw, Math.round(y) + q, hw * 2 + 1, 1, c); } };
  // cloak wisps trailing behind
  for (let k = 0; k < 5; k++) { const wy = Math.round(Math.sin(ph + k) * 1.5); RR(cx + 14 + k * 3, ty - 4 + k * 2 + wy, 5, 2, k & 1 ? bm : bd); }
  // far arm
  _ch_limb(R, cx + 6, ty - 6, cx + 11, ty + 8, 5, bd);
  RR(cx + 10, ty + 8, 2, 4, bone); RR(cx + 12, ty + 8, 2, 3, bone);
  // legs
  RR(cx - 10, -16, 8, 13, bd); RR(cx + 2, -16, 8, 13, bd); RR(cx - 10, -16, 2, 13, bm); RR(cx + 2, -16, 2, 13, bm);
  RR(cx - 14, -4, 12, 4, bd); RR(cx + 1, -4, 12, 4, bd); RR(cx - 15, -3, 3, 3, bone); RR(cx - 12, -3, 2, 3, bone); RR(cx + 0, -3, 3, 3, bone); RR(cx + 3, -3, 2, 3, bone);
  // torso
  EL(cx + 9, ty - 9, 8, 6, bm); EL(cx + 8, ty - 10, 6, 4, bl);
  EL(cx + 1, ty, 14, 12, bd); EL(cx - 1, ty - 1, 12, 10, bm); EL(cx - 4, ty - 4, 7, 5, bl);
  // spikes on back
  for (let k = 0; k < 3; k++) for (let q = 0; q < 8 - k * 2; q++) RR(cx + 6 + k * 5 - (q >> 2), ty - 14 - q - k, 3 - (q > 4 ? 1 : 0), 1, q > 4 ? bone : bl);
  // glowing core + veins
  const vc = flare > 0.5 ? veinH : vein;
  RR(cx - 3, ty + 1, 7, 6, '#7a1a0a'); RR(cx - 2, ty + 2, 5, 4, vc); RR(cx - 1, ty + 3, 3, 2, veinH);
  _ch_bolt(R, cx, ty + 1, cx - 8, ty - 8, S.i, vc); _ch_bolt(R, cx + 1, ty + 1, cx + 8, ty - 6, S.i + 1, vc); _ch_bolt(R, cx, ty + 7, cx - 6, ty + 12, S.i + 2, vein); _ch_bolt(R, cx + 2, ty + 7, cx + 8, ty + 11, S.i + 3, vein);
  // arms (near): thick, clawed
  const asx = cx - 12, asy = ty - 6, ahx = cx - 20 - Math.round(lunge * 1.2), ahy = ty + 12 - claw;
  _ch_limb(R, asx, asy, ahx, ahy, 6, bd); _ch_limb(R, asx + 1, asy, ahx + 1, ahy, 2, bm); _ch_limb(R, asx, asy - 1, ahx, ahy - 1, 1, bl);
  for (let k = 0; k < 3; k++) { RR(ahx - 4 - (k === 1 ? 2 : 0), ahy + k * 3, 6, 1, bone); RR(ahx - 5 - (k === 1 ? 2 : 0), ahy + k * 3 + 1, 2, 1, boneD); RR(ahx - 4 - (k === 1 ? 2 : 0), ahy + k * 3 - 1, 1, 1, '#fff'); }
  // head: mask-like plate, tusks, crest
  const hx = cx - 20, hy = ty - 20 - rear;
  RR(hx - 1, hy + 2, 15, 13, bd);
  RR(hx, hy + 3, 13, 11, plate); RR(hx, hy + 3, 13, 2, plateH); RR(hx, hy + 3, 2, 11, plateH); RR(hx + 11, hy + 4, 2, 10, plateD); RR(hx + 6, hy + 5, 1, 9, plateD);
  RR(hx + 1, hy + 13, 11, 3, plateD); RR(hx + 3, hy + 15, 7, 1, bd);
  RR(hx - 2, hy + 11, 3, 6, bone); RR(hx - 2, hy + 11, 1, 3, '#fff'); RR(hx + 11, hy + 12, 3, 4, bone);
  RR(hx + 3, hy + 11, 1, 3, bd); RR(hx + 9, hy + 11, 1, 3, bd);
  const ec = eye === 2 ? '#ff3a1a' : eye === 1 ? '#ff9a30' : '#552020';
  if (eye > 0) { RR(hx + 1, hy + 6, 5, 3, '#0a0408'); RR(hx + 7, hy + 6, 5, 3, '#0a0408'); RR(hx + 2, hy + 7, 4, 2, ec); RR(hx + 8, hy + 7, 3, 2, ec); RR(hx + 3, hy + 7, 2, 1, '#ffe0a0'); RR(hx + 9, hy + 7, 1, 1, '#ffe0a0'); }
  else { RR(hx + 1, hy + 8, 5, 1, '#0a0408'); RR(hx + 7, hy + 8, 5, 1, '#0a0408'); }
  RR(hx + 5, hy + 12, 3, 1, bd); if (eye > 0) RR(hx + 6, hy + 12, 1, 1, vein);
  // crest (tall, swept back)
  const cH = 15 + Math.round(flare * 4);
  for (let k = 0; k < cH; k++) {
    const w = Math.max(2, 7 - Math.floor(k * 6 / cH)), x0 = hx + 3 + Math.floor(k * 0.55);
    RR(x0, hy + 2 - k, w, 1, k % 4 === 0 ? gold : (k > cH - 4 ? goldM : goldD)); RR(x0, hy + 2 - k, 1, 1, goldM); RR(x0 + w - 1, hy + 2 - k, 1, 1, '#5a3c0c');
  }
  RR(hx + 3 + Math.floor((cH - 1) * 0.55), hy + 2 - cH, 2, 1, '#fff2a0');
  for (let k = 0; k < 3; k++) { RR(hx + 11 + k * 2, hy + 3 - k * 2, 3, 2, k & 1 ? goldD : goldM); }
  RR(hx - 1, hy + 2, 3, 3, goldM); RR(hx, hy + 1, 2, 2, gold);
  if (a === 'attack' && lunge > 2) { for (let k = 0; k < 4; k++) RR(ahx - 10 - k * 2, ahy - 3 + k * 2, 3, 1, 'rgba(255,200,100,0.7)'); }
}

const _ch_EN = {
  wisp: { w: 12, h: 12, cw: 40, ch: 36, ox: 20, oy: 30, gen: _ch_wispGen, sw: 8, outline: null, fly: 5, fps: 10 },
  organism: { w: 48, h: 40, cw: 72, ch: 60, ox: 36, oy: 50, gen: _ch_orgGen, sw: 36, outline: null, fly: 0, fps: 6 },
  gell: { w: 20, h: 26, cw: 52, ch: 46, ox: 26, oy: 40, gen: _ch_gellGen, sw: 16, outline: '#2a1208', fly: 0, fps: 5 },
  mote: { w: 12, h: 12, cw: 36, ch: 32, ox: 18, oy: 26, gen: _ch_moteGen, sw: 8, outline: null, fly: 6, fps: 10 },
  sentinel: { w: 26, h: 32, cw: 64, ch: 52, ox: 32, oy: 46, gen: _ch_sentGen, sw: 24, outline: '#10141e', fly: 0, fps: 4 },
  shade: { w: 18, h: 28, cw: 56, ch: 44, ox: 28, oy: 38, gen: _ch_shadeGen, sw: 12, outline: '#5a3aa8', fly: 2, fps: 8 },
  colossus: { w: 64, h: 64, cw: 124, ch: 96, ox: 62, oy: 88, gen: _ch_colGen, sw: 52, outline: '#1e0c04', fly: 0, fps: 3 },
  darkside: { w: 48, h: 56, cw: 96, ch: 88, ox: 50, oy: 80, gen: _ch_darkGen, sw: 40, outline: '#6a3a98', fly: 0, fps: 5 }
};
function enemySize(kind) { const e = _ch_EN[kind]; return e ? { w: e.w, h: e.h } : { w: 16, h: 16 }; }
function _ch_estate(E, anim, t) {
  const N = 8; let i, s = 0, a = anim;
  const ps = (T, n) => Math.min(n - 1, Math.floor(clamp(t / T, 0, 1) * n));
  if (a === 'windup') { i = ps(0.4, 6); s = i / 5; }
  else if (a === 'attack') { i = ps(0.3, 6); s = i / 5; }
  else if (a === 'hurt') { i = ps(0.4, 6); s = i / 5; }
  else if (a === 'ko') { i = ps(0.9, 10); s = i / 9; }
  else { if (a !== 'move' && a !== 'confused') a = 'idle'; i = Math.floor(t * E.fps * (a === 'move' ? 1.6 : 1)) % N; }
  return { a, i, s, ph: (i / N) * Math.PI * 2 };
}
function drawEnemy(c, kind, x, y, o) {
  try {
    const E = _ch_EN[kind]; if (!E) return;
    o = o || {};
    const t = o.t || 0, dir = o.dir === 1 ? 1 : -1, alpha = o.alpha === undefined ? 1 : o.alpha;
    const S = _ch_estate(E, o.anim || 'idle', t);
    const key = ['e', kind, S.a, S.i, dir].join('|');
    const spr = _ch_memo(key, () => _ch_sprite(E.cw, E.ch, E.ox, E.oy, (cx, ox, oy) => {
      const R = (X, Y, w, h, col) => { if (dir > 0) X = -X - w; cx.fillStyle = col; cx.fillRect(ox + X, oy + Y, w, h); };
      E.gen(R, S);
    }, E.outline));
    // offsets
    let fx = 0, dy = 0, kf = 0.0;
    const sn = Math.sin(S.ph);
    if (E.fly) dy = -(E.fly + Math.round(sn * (kind === 'shade' ? 1 : 2)));
    if (kind === 'wisp' || kind === 'mote') {
      if (S.a === 'attack') fx = Math.round(S.s * 16); if (S.a === 'windup') { dy += 0; fx = Math.round(S.s * 3); }
      if (S.a === 'hurt') fx = -Math.round(Math.sin(S.s * Math.PI) * 4);
      if (S.a === 'ko') dy += Math.round(S.s * 4);
    } else if (kind === 'shade') {
      if (S.a === 'attack') fx = Math.round(S.s * 18); if (S.a === 'windup') fx = -Math.round(S.s * 3);
      if (S.a === 'hurt') fx = -Math.round(Math.sin(S.s * Math.PI) * 3);
    } else if (kind === 'organism') {
      if (S.a === 'attack') fx = Math.round(S.s * 6); if (S.a === 'hurt') fx = -Math.round(Math.sin(S.s * Math.PI) * 3);
    } else if (kind === 'darkside') {
      if (S.a === 'attack') fx = Math.round(S.s * 8);
    } else {
      if (S.a === 'attack') fx = Math.round(S.s * (kind === 'colossus' ? 6 : 8));
      if (S.a === 'hurt') fx = -Math.round(Math.sin(S.s * Math.PI) * 3);
      if (S.a === 'move' && (S.i & 3) === 1) dy = -1;
    }
    let al = alpha;
    if (S.a === 'ko') { if (kind === 'wisp' || kind === 'mote') al *= 1 - Math.max(0, (S.s - 0.6) / 0.4); else al *= 1 - Math.max(0, (S.s - 0.55) / 0.45); }
    if (kind === 'shade' && S.a !== 'ko') al *= 0.82 + 0.18 * ((S.i & 1) ? 1 : 0.7);
    const wx = x + fx * dir, wy = y + dy;
    if (al > 0.02) {
      const ground = dy < 0 ? clamp(1 + dy / 14, 0.5, 1) : 1;
      _ch_shadow(c, x + fx * dir, y, E.sw * ground * (S.a === 'ko' ? 1 + S.s * 0.3 : 1), al * 0.3 * ground);
      _ch_put(c, spr, wx, wy, { alpha: al, flash: o.flash });
    }
    if (o.anim === 'confused' && al > 0.02) {
      const hy = wy - E.h - 5;
      for (let i = 0; i < 3; i++) {
        const an = t * 5 + i * 2.094, sx = Math.round(wx + Math.cos(an) * (E.w * 0.35 + 3)), sy = Math.round(hy + Math.sin(an) * 2.5);
        const pa = c.globalAlpha; c.globalAlpha = pa * al;
        c.fillStyle = '#0e0b16'; c.fillRect(sx - 2, sy, 5, 1); c.fillRect(sx, sy - 2, 1, 5); c.fillRect(sx - 1, sy - 1, 3, 3);
        c.fillStyle = '#ffe27a'; c.fillRect(sx - 1, sy, 3, 1); c.fillRect(sx, sy - 1, 1, 3); c.fillStyle = '#fff6c0'; c.fillRect(sx, sy, 1, 1);
        c.globalAlpha = pa;
      }
    }
    // live energy glints
    if (al > 0.02 && !o.flash && (kind === 'organism' || kind === 'darkside' || kind === 'wisp')) {
      const pa = c.globalAlpha; c.globalAlpha = pa * al * 0.8; c.globalCompositeOperation = 'lighter';
      const n = kind === 'darkside' ? 4 : 2;
      for (let i = 0; i < n; i++) {
        const ph = (t * 0.9 + i / n) % 1, gx = Math.round(wx + Math.sin(i * 12.9 + Math.floor(t * 0.9 + i / n) * 3.7) * E.w * 0.35), gy = Math.round(wy - 3 - ph * E.h * 1.1);
        c.fillStyle = kind === 'darkside' ? '#a050ff' : '#7af0c0'; c.fillRect(gx, gy, 1, 2);
      }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = pa;
    }
  } catch (e) { }
}

// ---------- Omega ----------------------------------------------------------------------------
function _ch_omPose(pose, i, N) {
  const ph = i / N * Math.PI * 2, sn = Math.sin(ph);
  const P = { dy: 0, lean: 0, la: [-3, 12], ra: [3, 12], head: 0, kneel: false, bob: 0, fx: null, jit: 0, mask: 'on', eyes: 1, fade: 0 };
  switch (pose) {
    case 'float': P.dy = -5 + Math.round(sn * 2); P.la = [-6, 9]; P.ra = [6, 9]; P.bob = 1; break;
    case 'raise': P.dy = -2 + Math.round(sn * 1); P.la = [-4, -17]; P.ra = [4, -17]; P.fx = 'orb'; P.eyes = 2; break;
    case 'cast': P.dy = -1 + Math.round(sn * 1); P.la = [-17, -3]; P.ra = [4, 9]; P.lean = -1; P.fx = 'burst'; P.eyes = 2; break;
    case 'point': P.dy = Math.round(sn * 1); P.la = [-24, -5]; P.ra = [4, 10]; P.lean = -1; P.fx = 'point'; break;
    case 'hurt': P.dy = 1; P.lean = 3; P.la = [-1, -9]; P.ra = [3, -8]; P.eyes = 0; P.jit = 1; P.mask = 'on'; break;
    case 'rage': P.dy = -3 + Math.round(sn * 2); P.la = [-15, -13]; P.ra = [15, -13]; P.eyes = 2; P.fx = 'rage'; P.jit = 1; break;
    case 'stagger': P.dy = 2; P.lean = 4 * (i & 1 ? 1 : 0.5) | 0; P.la = [-9, 7]; P.ra = [-5, -15]; P.eyes = 0; P.head = 2; break;
    case 'kneel': P.dy = 12; P.kneel = true; P.la = [-7, 9]; P.ra = [7, 9]; P.head = 3; P.eyes = 0; break;
    case 'unmask': P.dy = Math.round(sn * 1); P.la = [-4, 12]; P.ra = [17, -3]; P.mask = 'held'; P.head = 0; P.eyes = 1; break;
    case 'vanish': P.dy = -3; P.la = [-8, 6]; P.ra = [8, 6]; P.fade = i / (N - 1); break;
    default: P.dy = Math.round(sn * 0.8); // idle
  }
  return P;
}
function _ch_omegaGen(R0, P, ph, masked, gl) {
  const gold = '#c89a30', goldH = '#f4d878', goldD = '#7a5a14', goldDD = '#4a340a';
  const rb = '#150b24', rm = '#26143e', rl = '#3e2460', ms = '#c8ccd4', mh = '#f0f4fa', md = '#8a8ea0', slit = '#07040c';
  const dy = P.dy, fade = P.fade;
  const ok = (y) => !(fade > 0 && ((y * 7 + 3) % 11) < fade * 12 * (1.15 - (y + 60) / 60 * 0.9));
  const R = (x, y, w, h, c) => {
    y += dy; if (y >= 0) return; if (y + h > 0) h = -y; if (!ok(y)) return;
    R0(x + (P.jit ? 0 : 0), y, w, h, c);
  };
  const EL = (cx, cy, rx, ry, c) => { for (let q = -ry; q <= ry; q++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - q * q / ((ry + 0.5) * (ry + 0.5))))); R(Math.round(cx) - hw, Math.round(cy) + q, hw * 2 + 1, 1, c); } };
  const LM = (x0, y0, x1, y1, w, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k++) R(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), w, w, typeof c === 'function' ? c(k, n) : c); };
  const lx = P.lean;
  // ground pool when kneeling
  if (P.kneel) { R0(-20, -3, 40, 3, rb); R0(-18, -4, 36, 1, rm); R0(-20, -3, 40, 1, goldD); }
  // cape (behind)
  const capeBot = P.kneel ? 0 : 0;
  for (let y = -30; y < 0; y++) {
    const t = (y + 30) / 30, hw = Math.round(9 + t * 9 + (y < -4 ? 0 : (((y * 3) & 1) ? 1 : 0)));
    R(-hw + lx * (1 - t), y, hw * 2, 1, ((y & 7) === 0) ? rm : rb);
    R(-hw + lx * (1 - t), y, 1, 1, rl); R(hw - 1 + lx * (1 - t), y, 1, 1, '#08040e');
  }
  R(-18, -3, 2, 3, goldD); R(16, -3, 2, 3, goldD); R(-12, -2, 2, 2, goldD); R(10, -2, 2, 2, goldD);
  for (let k = 0; k < 5; k++) R(-16 + k * 8, -2 + (k & 1), 3, 2 - (k & 1), rm);
  R(-17 + lx * 0.5, -22, 1, 18, '#5a1830'); R(16 + lx * 0.5, -22, 1, 18, '#5a1830'); // crimson lining edge
  // robe skirt
  for (let y = -17; y < 0; y++) {
    const t = (y + 17) / 17, hw = Math.round(7 + t * 5);
    R(-hw, y, hw * 2, 1, rm); R(-hw, y, 2, 1, rl); R(hw - 2, y, 2, 1, rb);
  }
  R(-1, -16, 2, 16, goldD); R(0, -16, 1, 14, gold); R(-6, -12, 1, 11, goldD); R(5, -12, 1, 11, goldD);
  for (let k = 0; k < 4; k++) { R(-6 + k * 4, -2, 2, 2, goldD); }
  R(-8, -3, 16, 1, gold); R(-9, -2, 18, 1, goldD);
  // torso
  R(-7 + lx, -29, 14, 15, rm); R(-7 + lx, -29, 3, 15, rl); R(4 + lx, -29, 3, 15, rb);
  R(-6 + lx, -25, 12, 2, goldD); R(-6 + lx, -25, 12, 1, gold);
  // chest emblem: diamond glowing with `gl`
  R(-1 + lx, -24, 2, 8, goldD); R(-3 + lx, -21, 6, 2, goldD); R(-2 + lx, -22, 4, 4, gl); R(-1 + lx, -21, 2, 2, '#fff');
  R(-5 + lx, -17, 10, 2, gold); R(-5 + lx, -17, 10, 1, goldH); R(-1 + lx, -17, 2, 2, gl);
  // gorget
  R(-6 + lx, -32, 12, 4, gold); R(-6 + lx, -32, 12, 1, goldH); R(-6 + lx, -29, 12, 1, goldD); R(-3 + lx, -31, 6, 2, goldD);
  // arms
  const shL = [-11 + lx, -27], shR = [11 + lx, -27];
  const arm = (sh, h, sgn) => {
    const hx = sh[0] + h[0], hy = sh[1] + h[1];
    LM(sh[0], sh[1], hx, hy, 5, (k, n) => k > n - 3 ? goldD : (k % 5 === 4 ? gold : rm));
    LM(sh[0] + (sgn < 0 ? 0 : 1), sh[1], hx + (sgn < 0 ? 0 : 1), hy, 1, rl);
    R(hx - 1, hy - 1, 7, 3, gold); R(hx - 1, hy - 1, 7, 1, goldH); // cuff band
    R(hx, hy + 2, 5, 4, rb); R(hx + 1, hy + 2, 3, 3, goldD); R(hx + 1, hy + 5, 1, 2, goldD); R(hx + 3, hy + 5, 1, 2, goldD);
    return [hx + 2, hy + 4];
  };
  const hl = arm(shL, P.la, -1), hr = arm(shR, P.ra, 1);
  // pauldrons
  EL(-11 + lx, -28, 7, 4, goldD); EL(-11 + lx, -29, 6, 3, gold); R(-15 + lx, -31, 5, 1, goldH);
  EL(11 + lx, -28, 7, 4, goldD); EL(11 + lx, -29, 6, 3, gold); R(7 + lx, -31, 5, 1, goldH);
  for (const sx of [-1, 1]) { for (let q = 0; q < 5; q++) R(sx * 12 + lx - 1, -32 - q, 3 - (q > 2 ? 2 : 0), 1, q > 2 ? goldH : gold); }
  // head
  const hx = lx + (P.head ? 0 : 0), hy = (P.head || 0);
  const HY = (y) => y + hy;
  // helmet back / dome
  EL(hx, HY(-43), 9, 8, goldDD); EL(hx, HY(-44), 8, 7, goldD); EL(hx - 1, HY(-45), 6, 5, gold);
  R(hx - 5, HY(-50), 4, 1, goldH); R(hx - 7, HY(-47), 1, 3, goldH);
  // crest
  R(hx - 1, HY(-58), 3, 10, gold); R(hx - 1, HY(-58), 1, 10, goldH); R(hx + 1, HY(-58), 1, 10, goldD); R(hx - 3, HY(-55), 2, 6, goldD); R(hx + 2, HY(-55), 2, 6, goldD);
  R(hx - 5, HY(-52), 2, 4, goldD); R(hx + 4, HY(-52), 2, 4, goldDD);
  R(hx - 8, HY(-50), 2, 5, gold); R(hx - 8, HY(-50), 1, 2, goldH); R(hx + 7, HY(-50), 2, 5, goldD); R(hx - 5, HY(-54), 2, 3, gold); R(hx + 4, HY(-54), 2, 3, goldD); R(hx - 5, HY(-54), 1, 1, goldH);
  R(hx - 8, HY(-46), 17, 1, goldH); R(hx - 1, HY(-47), 3, 2, gl); R(hx - 1, HY(-60), 3, 2, goldH);
  R(hx, HY(-52), 1, 2, gl); R(hx - 1, HY(-51), 3, 1, gl);
  // cheek / side plates
  R(hx - 9, HY(-42), 3, 12, gold); R(hx - 9, HY(-42), 1, 12, goldH); R(hx + 7, HY(-42), 3, 12, goldD); R(hx - 8, HY(-31), 2, 2, goldD);
  R(hx - 9, HY(-38), 3, 1, goldDD); R(hx + 7, HY(-38), 3, 1, goldDD);
  // face
  if (masked) {
    R(hx - 6, HY(-44), 12, 14, ms); R(hx - 5, HY(-31), 10, 1, ms); R(hx - 4, HY(-30), 8, 1, md); R(hx - 2, HY(-29), 4, 1, md);
    R(hx - 6, HY(-44), 2, 13, mh); R(hx + 4, HY(-44), 2, 13, md); R(hx - 6, HY(-44), 12, 1, mh);
    R(hx - 1, HY(-40), 2, 9, md); R(hx - 1, HY(-40), 1, 8, mh); R(hx - 2, HY(-32), 4, 1, md);
    // brow ridge and slits
    R(hx - 6, HY(-42), 5, 1, md); R(hx + 1, HY(-42), 5, 1, md);
    R(hx - 5, HY(-41), 4, 2, slit); R(hx + 1, HY(-41), 4, 2, slit); R(hx - 5, HY(-41), 1, 1, slit); R(hx + 4, HY(-41), 1, 1, slit);
    if (P.eyes > 0) { R(hx - 4, HY(-40), 3, 1, gl); R(hx + 1, HY(-40), 3, 1, gl); R(hx - 3, HY(-40), 1, 1, '#fff'); R(hx + 2, HY(-40), 1, 1, '#fff'); if (P.eyes > 1) { R(hx - 5, HY(-41), 4, 1, gl); R(hx + 1, HY(-41), 4, 1, gl); R(hx - 4, HY(-39), 2, 1, gl); R(hx + 2, HY(-39), 2, 1, gl); } }
    else { R(hx - 4, HY(-40), 3, 1, goldDD); R(hx + 1, HY(-40), 3, 1, goldDD); }
    // mouth grille
    R(hx - 3, HY(-34), 6, 1, md); R(hx - 3, HY(-33), 6, 1, slit); R(hx - 2, HY(-32), 4, 1, md); R(hx - 3, HY(-34), 1, 3, md); R(hx + 2, HY(-34), 1, 3, md);
  } else {
    // empty helmet: pure darkness inside
    R(hx - 6, HY(-44), 12, 14, '#030208'); R(hx - 5, HY(-31), 10, 1, '#030208'); R(hx - 4, HY(-30), 8, 1, '#030208'); R(hx - 2, HY(-29), 4, 1, '#030208');
    R(hx - 6, HY(-44), 12, 1, goldDD); R(hx - 6, HY(-44), 1, 14, goldDD); R(hx + 5, HY(-44), 1, 14, '#12080a');
    R(hx - 5, HY(-43), 10, 3, '#0a0610'); R(hx - 4, HY(-30), 8, 1, '#0a0610');
    R(hx - 4, HY(-38), 1, 1, '#1a1030'); R(hx + 3, HY(-35), 1, 1, '#1a1030'); R(hx, HY(-40), 1, 1, '#1a1030');
  }
  // held mask in the unmask pose
  if (P.mask === 'held') {
    const mx = hr[0], my = hr[1] - 2;
    R(mx - 4, my - 6, 9, 11, ms); R(mx - 4, my - 6, 2, 11, mh); R(mx + 3, my - 6, 2, 11, md); R(mx - 3, my + 5, 7, 1, ms); R(mx - 2, my + 6, 5, 1, md);
    R(mx - 3, my - 3, 3, 2, slit); R(mx + 1, my - 3, 3, 2, slit); R(mx - 1, my - 2, 1, 6, md);
    R(mx - 2, my + 2, 5, 1, md); R(mx - 3, my - 3, 3, 1, goldDD);
  }
  return { hl, hr };
}
function drawOmega(c, x, y, o) {
  try {
    o = o || {};
    const pose = ['idle', 'float', 'raise', 'cast', 'point', 'hurt', 'rage', 'stagger', 'kneel', 'unmask', 'vanish'].indexOf(o.pose) >= 0 ? o.pose : 'idle';
    const t = o.t || 0, phase = o.phase === 2 || o.phase === 3 ? o.phase : 1;
    const masked = o.masked !== false && pose !== 'unmask' ? true : (o.masked === false ? false : (pose === 'unmask' ? false : true));
    const gl = (typeof o.glow === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.glow)) ? o.glow : (phase === 1 ? '#ffc040' : phase === 2 ? '#ff6a3a' : '#fff4c0');
    const alpha = o.alpha === undefined ? 1 : o.alpha;
    const N = pose === 'vanish' ? 10 : 8;
    let i;
    if (pose === 'vanish') i = Math.min(N - 1, Math.floor(clamp(t / 1.4, 0, 1) * N)); else i = Math.floor(t * 6) % N;
    const P = _ch_omPose(pose, i, N);
    const bigP = phase === 3 ? -5 : 0; // phase 3 floats higher
    const key = ['om', pose, i, phase, masked, gl].join('|');
    let info = null;
    const spr = _ch_memo(key, () => {
      const inf = {};
      const s = _ch_sprite(104, 104, 52, 88, (cx, ox, oy) => {
        const Rr = (X, Y, w, h, col) => { cx.fillStyle = col; cx.fillRect(ox + X, oy + Y, w, h); };
        const r = _ch_omegaGen(Rr, P, i / N * 6.28, masked, gl);
        inf.hl = r.hl; inf.hr = r.hr;
        if (phase >= 2) { // cracks of light
          const g2 = (X, Y, w, h) => { cx.fillStyle = gl; cx.fillRect(ox + X, oy + Y + P.dy, w, h); };
          const cl = (x0, y0, x1, y1, k) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let q = 0; q <= n; q++) { const j = ((q * 5 + k) % 3) - 1; g2(Math.round(x0 + (x1 - x0) * q / n) + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? j : 0), Math.round(y0 + (y1 - y0) * q / n) + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? 0 : j), 1, 1); } };
          cl(-3, -43, -1, -35, 1); cl(3, -42, 4, -33, 2); cl(-5, -26, -2, -17, 3); cl(5, -27, 3, -14, 4); cl(-8, -10, -4, -2, 5); cl(9, -12, 6, -2, 6); cl(-13, -27, -10, -22, 7);
          if (phase === 3) { cl(0, -52, 1, -46, 8); cl(-9, -15, -14, -6, 9); cl(12, -16, 15, -5, 10); }
        }
      }, '#0a0610');
      s.inf = inf; return s;
    });
    const fl = phase === 2 && ((Math.floor(t * 17) % 7) === 0);
    const jx = (P.jit && (Math.floor(t * 30) & 1)) ? 1 : 0, f2 = phase === 2 ? ((Math.floor(t * 13) % 5) === 0 ? 1 : 0) : 0;
    const by = y + bigP, bx = x + jx + f2 - (fl ? 1 : 0);
    // aura (live, additive)
    if (alpha > 0) {
      const rgb = _ch_rgb(gl), pa = c.globalAlpha, pulse = 1 + 0.12 * Math.sin(t * 5);
      const sc = phase === 3 ? 1.45 : phase === 2 ? 1.1 : 1, rr = P.kneel ? 0.5 : 1;
      c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const w = Math.round((20 + k * 7) * sc * pulse), h = Math.round((34 + k * 8) * sc * pulse * rr);
        c.globalAlpha = pa * alpha * (phase === 3 ? 0.13 : 0.08) * (3 - k) / 2;
        c.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
        for (let q = -h; q <= 0; q++) { const e = Math.sqrt(Math.max(0, 1 - ((q + h * 0.5) / (h * 0.5)) ** 2)); const hw = Math.round(w * e); if (hw > 0) c.fillRect(Math.round(bx) - hw, Math.round(by + P.dy - 28 * rr + q), hw * 2, 1); }
      }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = pa;
    }
    const sh = pose === 'kneel' ? 30 : 26 + (phase === 3 ? 4 : 0) - Math.min(6, Math.round(-(P.dy + bigP) / 2));
    if (alpha > 0) _ch_shadow(c, x, y, sh, alpha * 0.36);
    _ch_put(c, spr, bx, by, { alpha: alpha * (fl ? 0.7 : 1), flash: o.flash });
    if (alpha <= 0) return;
    // live effects
    const inf = spr.inf || {}, pa = c.globalAlpha, rgb = _ch_rgb(gl), gcol = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
    const hl = inf.hl, hr = inf.hr, oy0 = by + P.dy * 0;
    const glint = (gx, gy, r) => { c.fillStyle = gcol; c.fillRect(gx - r, gy, r * 2 + 1, 1); c.fillRect(gx, gy - r, 1, r * 2 + 1); c.fillStyle = '#fff'; c.fillRect(gx, gy, 1, 1); };
    c.globalAlpha = pa * alpha;
    if (P.fx === 'orb') {
      const ox2 = Math.round(bx), oyy = Math.round(by + P.dy - 66), r = 4 + (Math.floor(t * 10) & 1);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = pa * alpha * 0.35; c.fillStyle = gcol; for (let k = 0; k < 3; k++) { c.fillRect(ox2 - r - 3 + k, oyy - r + k, (r + 3 - k) * 2 + 1, (r - k) * 2 + 1); }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = pa * alpha;
      c.fillStyle = '#0a0610'; c.fillRect(ox2 - r - 1, oyy - r + 1, r * 2 + 3, r * 2 - 1); c.fillRect(ox2 - r + 1, oyy - r - 1, r * 2 - 1, r * 2 + 3);
      c.fillStyle = gcol; c.fillRect(ox2 - r, oyy - r + 1, r * 2 + 1, r * 2 - 1); c.fillRect(ox2 - r + 1, oyy - r, r * 2 - 1, r * 2 + 1);
      c.fillStyle = '#fff'; c.fillRect(ox2 - 1, oyy - 1, 3, 3);
      for (let k = 0; k < 4; k++) { const an = t * 6 + k * 1.57; c.fillStyle = gcol; c.fillRect(ox2 + Math.round(Math.cos(an) * (r + 5)), oyy + Math.round(Math.sin(an) * (r + 3)), 2, 2); }
    } else if (P.fx === 'burst' && hl) {
      const gx = Math.round(bx + hl[0]), gy = Math.round(by + P.dy + hl[1]), r = 3 + (Math.floor(t * 12) % 3);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = pa * alpha * 0.5; c.fillStyle = gcol; c.fillRect(gx - r - 2, gy - r, (r + 2) * 2 + 1, r * 2 + 1); c.fillRect(gx - r, gy - r - 2, r * 2 + 1, (r + 2) * 2 + 1);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = pa * alpha; glint(gx, gy, r); c.fillStyle = '#fff'; c.fillRect(gx - 1, gy - 1, 3, 3);
      for (let k = 0; k < 5; k++) { const ph = (t * 4 + k * 0.2) % 1; c.fillStyle = gcol; c.fillRect(gx - Math.round(ph * 14) - 3, gy + Math.round(Math.sin(k * 2.3 + t * 9) * 4), 2, 1); }
    } else if (P.fx === 'point' && hl) {
      const gx = Math.round(bx + hl[0]), gy = Math.round(by + P.dy + hl[1]);
      c.fillStyle = gcol; for (let k = 2; k < 14; k += 3) c.fillRect(gx - k - ((Math.floor(t * 12)) % 3), gy, 1, 1); glint(gx - 2, gy, 2);
    } else if (P.fx === 'rage') {
      for (const hh of [hl, hr]) { if (!hh) continue; const gx = Math.round(bx + hh[0]), gy = Math.round(by + P.dy + hh[1]); c.globalCompositeOperation = 'lighter'; c.globalAlpha = pa * alpha * 0.5; c.fillStyle = gcol; c.fillRect(gx - 4, gy - 4, 9, 9); c.globalCompositeOperation = 'source-over'; c.globalAlpha = pa * alpha; glint(gx, gy, 3); }
      for (let k = 0; k < 6; k++) { const an = t * 7 + k * 1.05, rr2 = 16 + ((k * 5) % 9); c.fillStyle = gcol; c.fillRect(Math.round(bx + Math.cos(an) * rr2), Math.round(by + P.dy - 28 + Math.sin(an) * rr2 * 1.2), 2, 2); }
    }
    if (!masked && pose !== 'vanish') { // fading sparks drifting from the empty helm
      for (let k = 0; k < 4; k++) { const ph = (t * 0.7 + k * 0.25) % 1; c.globalAlpha = pa * alpha * (1 - ph) * 0.9; c.fillStyle = k & 1 ? gcol : '#cfc0ff'; c.fillRect(Math.round(bx + Math.sin(k * 5.1 + Math.floor(t * 0.7 + k * 0.25) * 2.3) * 4), Math.round(by + P.dy - 36 - ph * 14), 1, 1); }
    }
    if (pose === 'vanish') {
      const s = clamp(t / 1.4, 0, 1);
      for (let k = 0; k < 14; k++) { const ph = (t * 1.2 + k / 14) % 1, xx = Math.round(bx + Math.sin(k * 7.3) * 14), yy = Math.round(by + P.dy - 4 - ph * 52); c.globalAlpha = pa * alpha * (1 - ph) * Math.min(1, s * 3); c.fillStyle = (k & 1) ? gcol : '#fff'; c.fillRect(xx, yy, 1, 1 + (k & 1)); }
    }
    if (phase === 3) {
      for (let k = 0; k < 5; k++) { const an = t * 1.6 + k * 1.256, sx = Math.round(bx + Math.cos(an) * 24), sy = Math.round(by + P.dy - 26 + Math.sin(an) * 9); c.globalAlpha = pa * alpha * (Math.sin(an) > 0 ? 1 : 0.6); c.fillStyle = '#0a0610'; c.fillRect(sx - 1, sy - 2, 4, 5); c.fillStyle = gcol; c.fillRect(sx, sy - 1, 2, 3); c.fillStyle = '#fff'; c.fillRect(sx, sy - 1, 1, 1); }
    }
    c.globalAlpha = pa;
  } catch (e) { }
}
