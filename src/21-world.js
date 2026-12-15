// ============================================================
// WORLD ART: tiles, props, parallax, battle backdrops, icons, title art
// All private helpers are prefixed _wo_
// ============================================================
function _wo_cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return c; }
function _wo_h(x, y, s) { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s | 0) + 7, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
// pixel rect with alpha multiplier (respects existing globalAlpha)
function _wo_a(c, x, y, w, h, col, a) { const o = c.globalAlpha; c.globalAlpha = o * a; c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); c.globalAlpha = o; }
function _wo_add(c, x, y, w, h, col, a) { const o = c.globalAlpha, m = c.globalCompositeOperation; c.globalAlpha = o * a; c.globalCompositeOperation = 'lighter'; c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); c.globalCompositeOperation = m; c.globalAlpha = o; }
// soft round pixel glow (cached banded sprite, additive)
const _wo_GS = {};
function _wo_glow(c, cx, cy, r, col, a) {
  r = Math.max(3, Math.round(r / 2) * 2); const key = col + r; let s = _wo_GS[key];
  if (!s) {
    s = _wo_cv(r * 2, r * 2); const x = s.getContext('2d'), img = x.createImageData(r * 2, r * 2), n = parseInt(col.slice(1), 16), R = n >> 16, G = (n >> 8) & 255, B = n & 255;
    for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) { const d = Math.hypot(i - r + .5, j - r + .5) / r; if (d >= 1) continue; const lv = Math.floor((1 - d) * 7) / 7, k = (j * r * 2 + i) * 4; img.data[k] = R; img.data[k + 1] = G; img.data[k + 2] = B; img.data[k + 3] = Math.round(lv * lv * 235); }
    x.putImageData(img, 0, 0); _wo_GS[key] = s;
  }
  const o = c.globalAlpha, m = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(o * a, 0, 1);
  c.drawImage(s, Math.round(cx - r), Math.round(cy - r)); c.globalCompositeOperation = m; c.globalAlpha = o;
}
function _wo_ell(c, cx, cy, rx, ry, col, a) { // pixel ellipse (filled rows)
  const o = c.globalAlpha; c.globalAlpha = o * (a === undefined ? 1 : a); c.fillStyle = col;
  for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + .01))); c.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2, 1); }
  c.globalAlpha = o;
}
function _wo_line(c, x0, y0, x1, y1, col, s) { // 1px bresenham
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); s = s || 1; c.fillStyle = col;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, n = 0;
  for (; ;) { c.fillRect(x0, y0, s, s); if ((x0 === x1 && y0 === y1) || n++ > 600) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
// bitmap blit: rows of chars, map char->colour
function _wo_bmp(c, x, y, rows, pal) { for (let j = 0; j < rows.length; j++) { const r = rows[j]; for (let i = 0; i < r.length; i++) { const k = pal[r[i]]; if (k) { c.fillStyle = k; c.fillRect(x + i, y + j, 1, 1); } } } }
function _wo_hex(col, a) { // '#rrggbb' -> rgba
  const n = parseInt(col.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}

const _wo_AR = {
  hq: { fa: '#a3a68f', fb: '#979a84', fg: '#7a7d69', fh: '#b9bba6', wc: '#6a7849', wch: '#8b9b62', wcs: '#566338', wf: '#4f5c3a', wfh: '#617046', wfs: '#363f28', wt: '#cdbb7a', ac: '#7fd8ff', ac2: '#ffcf5a', pf: '#6a6a54', pf2: '#3b3b2e', pd: '#0c0c10', ca: '#8a4338', cb: '#a35a48', cg: '#d6bd6a', hz: '#ffd23a' },
  wastes: { fa: '#a899bb', fb: '#9b8cb0', fg: '#76668e', fh: '#c2b4d6', wc: '#6e5a8c', wch: '#9a88ba', wcs: '#52406c', wf: '#47365a', wfh: '#5d4a76', wfs: '#2c2140', wt: '#c9a4f5', ac: '#d070ff', ac2: '#ff60c0', pf: '#6f5c8a', pf2: '#3a2c52', pd: '#0e0818', ca: '#8c7aa2', cb: '#a090b8', cg: '#c9a4f5', hz: '#d070ff' },
  palace: { fa: '#27232f', fb: '#2e2939', fg: '#13101a', fh: '#3d3750', wc: '#352f45', wch: '#52496a', wcs: '#221e2e', wf: '#1b1725', wfh: '#2b2539', wfs: '#0d0a14', wt: '#e0ae3c', ac: '#ffd25a', ac2: '#5cf0ff', pf: '#2c2640', pf2: '#120e1c', pd: '#050309', ca: '#3a1f4c', cb: '#55307a', cg: '#e0ae3c', hz: '#ffd25a' },
  void: { fa: '#cfd8ec', fb: '#bac5e2', fg: '#8a95c0', fh: '#f2f6ff', wc: '#181b40', wch: '#3b47a2', wcs: '#0e1029', wf: '#10133b', wfh: '#272e7c', wfs: '#070920', wt: '#44f0e0', ac: '#ff4fd8', ac2: '#44f0e0', pf: '#2b3170', pf2: '#0f1236', pd: '#03030c', ca: '#2a2f78', cb: '#44f0e0', cg: '#44f0e0', hz: '#ff4fd8' },
  chamber: { fa: '#3e171d', fb: '#491c23', fg: '#230b0f', fh: '#62292f', wc: '#5d2129', wch: '#8c3b3d', wcs: '#3b1218', wf: '#41131b', wfh: '#5f1f27', wfs: '#25080d', wt: '#f2ba3a', ac: '#ff7040', ac2: '#ffd870', pf: '#541b22', pf2: '#220709', pd: '#080204', ca: '#8c1c26', cb: '#b02a32', cg: '#f2ba3a', hz: '#ff7040' }
};
function _wo_isW(ch) { return ch === '#' || ch === 'w'; }

function drawTile(c, area, ch, x, y, nb) {
  try {
    const P = _wo_AR[area]; if (!P || ch === ' ' || ch === undefined) return;
    if (typeof nb !== 'function') nb = () => '.';
    x = Math.round(x); y = Math.round(y);
    const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
    if (ch === '#' || ch === 'w') _wo_wall(c, area, P, x, y, ch, nb, tx, ty);
    else if (ch === 'o') _wo_pit(c, area, P, x, y, nb, tx, ty);
    else if (ch === '=') _wo_mach(c, area, P, x, y, tx, ty);
    else {
      _wo_floor(c, area, P, x, y, ch === ',' ? 1 : 0, nb, tx, ty);
      if (ch === '_') _wo_carpet(c, area, P, x, y, nb, tx, ty);
      else if (ch === '~') _wo_haz(c, area, P, x, y, nb, tx, ty);
      else if (ch === 'v') _wo_vent(c, area, P, x, y, nb, tx, ty);
      _wo_shade(c, x, y, nb, ch);
    }
  } catch (e) { }
}

function _wo_shade(c, x, y, nb, ch) {
  if (ch === 'v' || ch === '~') return;
  if (_wo_isW(nb(0, -1))) { _wo_a(c, x, y, 16, 3, '#000', .3); _wo_a(c, x, y + 3, 16, 2, '#000', .14); }
  else if (nb(0, -1) === 'o') { _wo_a(c, x, y, 16, 1, '#000', .25); }
  if (_wo_isW(nb(-1, 0))) _wo_a(c, x, y, 2, 16, '#000', .18);
  if (_wo_isW(nb(1, 0))) _wo_a(c, x + 14, y, 2, 16, '#000', .12);
}

function _wo_floor(c, a, P, x, y, v, nb, tx, ty) {
  const r = _wo_h(tx, ty, 1), r2 = _wo_h(tx, ty, 2), r3 = _wo_h(tx, ty, 3);
  if (a === 'hq') {
    px(c, x, y, 16, 16, P.fa);
    px(c, x, y, 8, 8, P.fb); px(c, x + 8, y + 8, 8, 8, P.fb);
    _wo_a(c, x, y, 16, 1, P.fh, .5); _wo_a(c, x, y, 1, 16, P.fh, .4); _wo_a(c, x, y + 15, 16, 1, P.fg, .55); _wo_a(c, x + 15, y, 1, 16, P.fg, .55);
    px(c, x + 8, y, 1, 16, P.fg); c.globalAlpha = .18; px(c, x, y + 8, 16, 1, P.fg); c.globalAlpha = 1; c.globalAlpha = .5; px(c, x + 8, y, 1, 16, P.fg); c.globalAlpha = 1;
    if (r > .55) _wo_a(c, x + 2 + Math.floor(r2 * 10), y + 3 + Math.floor(r3 * 8), 2, 1, P.fg, .5);
    if (v) { // scuffed + dropped paper
      _wo_a(c, x + 2, y + 10, 5, 2, '#000', .12); _wo_a(c, x + 9, y + 3, 4, 3, '#e8e4d0', .9); px(c, x + 9, y + 3, 4, 1, '#fff'); px(c, x + 10, y + 4, 2, 1, '#9a9a8a'); px(c, x + 12, y + 5, 1, 1, '#6a6a60');
    }
  } else if (a === 'wastes') {
    px(c, x, y, 16, 16, P.fa);
    for (let i = 0; i < 4; i++) { const bx = Math.floor(_wo_h(tx, ty, 10 + i) * 12), by = Math.floor(_wo_h(tx, ty, 20 + i) * 12); px(c, x + bx, y + by, 3 + (i & 1) * 2, 2 + (i % 3), P.fb); }
    for (let i = 0; i < 3; i++) { const bx = Math.floor(_wo_h(tx, ty, 30 + i) * 14), by = Math.floor(_wo_h(tx, ty, 40 + i) * 14); px(c, x + bx, y + by, 1, 1, P.fh); px(c, x + bx + 1, y + by + 1, 1, 1, P.fg); }
    if (r > .5 || v) { let cx = Math.floor(r2 * 12) + 2, cy = Math.floor(r3 * 6) + 2; for (let i = 0; i < 8; i++) { px(c, x + cx, y + cy, 1, 1, P.fg); if (v && i % 2) _wo_a(c, x + cx, y + cy + 1, 1, 1, P.ac, .7); cx += (_wo_h(tx + i, ty, 5) > .5 ? 1 : 0) + 0; cy += 1 + (_wo_h(tx, ty + i, 6) > .7 ? 1 : 0); if (_wo_h(tx + i, ty, 7) > .6) cx--; if (cx > 15 || cy > 15 || cx < 0) break; } }
    if (v) { px(c, x + 10, y + 11, 2, 3, P.ac); px(c, x + 11, y + 9, 1, 2, '#f0c0ff'); px(c, x + 9, y + 12, 1, 2, '#9a40d8'); _wo_a(c, x + 7, y + 9, 8, 7, P.ac, .12); }
  } else if (a === 'palace') {
    px(c, x, y, 16, 16, P.fa); px(c, x + 8, y, 8, 8, P.fb); px(c, x, y + 8, 8, 8, P.fb);
    _wo_a(c, x, y, 16, 1, P.fh, .55); _wo_a(c, x, y, 1, 16, P.fh, .4); px(c, x, y + 15, 16, 1, P.fg); px(c, x + 15, y, 1, 16, P.fg);
    for (let i = 0; i < 5; i++) _wo_a(c, x + 3 + i * 2, y + 11 - i * 2, 2, 1, P.fh, .22);
    px(c, x + 1, y + 1, 1, 1, '#6a5320'); px(c, x + 14, y + 14, 1, 1, '#6a5320');
    if (v) { // gold circuit conduit connecting through neighbours
      const g1 = '#8a6a24', g2 = P.wt;
      px(c, x, y + 7, 16, 2, '#14101c'); px(c, x, y + 7, 16, 1, g1); px(c, x, y + 8, 16, 1, '#5a4416');
      if (nb(0, -1) === ',') { px(c, x + 7, y, 2, 8, '#14101c'); px(c, x + 7, y, 1, 8, g1); px(c, x + 8, y, 1, 8, '#5a4416'); }
      if (nb(0, 1) === ',') { px(c, x + 7, y + 8, 2, 8, '#14101c'); px(c, x + 7, y + 8, 1, 8, g1); px(c, x + 8, y + 8, 1, 8, '#5a4416'); }
      px(c, x + 6, y + 6, 4, 4, '#14101c'); px(c, x + 7, y + 7, 2, 2, g2); px(c, x + 7, y + 7, 1, 1, '#fff2b0');
      if (nb(-1, 0) !== ',') px(c, x, y + 6, 2, 4, g1);
      if (nb(1, 0) !== ',') px(c, x + 14, y + 6, 2, 4, g1);
    }
  } else if (a === 'void') {
    px(c, x, y, 16, 16, P.fa);
    for (let j = 0; j < 16; j++) px(c, x + 15 - j, y + j, j + 1, 1, P.fb);
    _wo_a(c, x, y, 16, 1, P.fh, .95); _wo_a(c, x, y, 1, 16, P.fh, .8); px(c, x, y + 15, 16, 1, P.fg); px(c, x + 15, y, 1, 16, P.fg);
    if (r > .6) { for (let i = 0; i < 6; i++) px(c, x + 3 + i, y + 3 + i, 1, 1, P.fg); }
    if (v) { // inverted dark tile with neon glyph
      px(c, x, y, 16, 16, '#14173a'); px(c, x, y, 16, 1, '#4a56c0'); px(c, x, y, 1, 16, '#4a56c0'); px(c, x, y + 15, 16, 1, '#080a20'); px(c, x + 15, y, 1, 16, '#080a20');
      const q = '#44f0e0'; px(c, x + 4, y + 4, 8, 1, q); px(c, x + 4, y + 11, 8, 1, q); px(c, x + 4, y + 4, 1, 8, q); px(c, x + 11, y + 4, 1, 8, q);
      _wo_a(c, x + 4, y + 4, 8, 8, q, .12); px(c, x + 7, y + 7, 2, 2, '#ff4fd8');
    }
  } else if (a === 'chamber') {
    px(c, x, y, 16, 16, P.fa); px(c, x + 1, y + 1, 14, 14, P.fb);
    _wo_a(c, x, y, 16, 1, P.fh, .7); _wo_a(c, x, y, 1, 16, P.fh, .5); px(c, x, y + 15, 16, 1, P.fg); px(c, x + 15, y, 1, 16, P.fg);
    _wo_a(c, x + 1, y + 14, 14, 1, P.fg, .6);
    if (r > .5) { let cx = Math.floor(r2 * 10) + 3, cy = 2; for (let i = 0; i < 6; i++) { px(c, x + cx, y + cy, 1, 1, P.fg); cy += 2; cx += _wo_h(tx, ty + i, 9) > .5 ? 1 : -1; } }
    if (v) {
      const gl = P.wt, gd = '#9a6c1c';
      px(c, x, y + 6, 16, 4, '#1c070b'); px(c, x, y + 7, 16, 2, gl); px(c, x, y + 8, 16, 1, gd);
      if (nb(0, -1) === ',') { px(c, x + 6, y, 4, 7, '#1c070b'); px(c, x + 7, y, 2, 7, gl); px(c, x + 8, y, 1, 7, gd); }
      if (nb(0, 1) === ',') { px(c, x + 6, y + 9, 4, 7, '#1c070b'); px(c, x + 7, y + 9, 2, 7, gl); px(c, x + 8, y + 9, 1, 7, gd); }
      px(c, x + 5, y + 5, 6, 6, '#1c070b'); px(c, x + 6, y + 6, 4, 4, gl); px(c, x + 7, y + 7, 2, 2, '#fff0c0'); px(c, x + 6, y + 9, 4, 1, gd);
    }
  }
}

// carpet / path
function _wo_carpet(c, a, P, x, y, nb, tx, ty) {
  const cu = nb(0, -1) === '_', cd = nb(0, 1) === '_', cl = nb(-1, 0) === '_', cr = nb(1, 0) === '_';
  if (a === 'wastes') { // dusty trail
    px(c, x, y, 16, 16, P.ca); for (let i = 0; i < 9; i++) { const bx = Math.floor(_wo_h(tx, ty, 50 + i) * 15), by = Math.floor(_wo_h(tx, ty, 60 + i) * 15); px(c, x + bx, y + by, 2, 1, i & 1 ? P.cb : P.fg); }
    if (!cu) _wo_a(c, x, y, 16, 2, P.fa, .85); if (!cd) _wo_a(c, x, y + 14, 16, 2, P.fa, .85); if (!cl) _wo_a(c, x, y, 2, 16, P.fa, .85); if (!cr) _wo_a(c, x + 14, y, 2, 16, P.fa, .85);
    return;
  }
  if (a === 'void') { // luminous bridge strip
    px(c, x, y, 16, 16, '#1a2060'); px(c, x + 1, y + 1, 14, 14, '#2a3290');
    for (let i = 0; i < 4; i++) _wo_a(c, x + 2, y + 3 + i * 4, 12, 1, P.cb, .35);
    if (!cu) px(c, x, y, 16, 1, P.cb); if (!cd) px(c, x, y + 15, 16, 1, P.cb); if (!cl) px(c, x, y, 1, 16, P.cb); if (!cr) px(c, x + 15, y, 1, 16, P.cb);
    return;
  }
  const bd = a === 'hq' ? '#d8c27a' : P.cg;
  px(c, x, y, 16, 16, P.ca);
  if (a === 'hq') { px(c, x + 2, y, 1, 16, P.cb); px(c, x + 13, y, 1, 16, P.cb); for (let j = 0; j < 16; j += 4) _wo_a(c, x, y + j, 16, 1, '#000', .1); }
  else { px(c, x + 3, y + 3, 10, 10, P.cb); px(c, x + 5, y + 5, 6, 6, P.ca); px(c, x + 7, y + 7, 2, 2, P.cg); _wo_a(c, x + 3, y + 3, 10, 1, P.cg, .5); }
  const bw = a === 'hq' ? 1 : 2;
  if (!cu) { px(c, x, y, 16, bw, bd); _wo_a(c, x, y + bw, 16, 1, '#000', .25); }
  if (!cd) { px(c, x, y + 16 - bw, 16, bw, bd); _wo_a(c, x, y + 15 - bw, 16, 1, '#000', .25); }
  if (!cl) { px(c, x, y, bw, 16, bd); _wo_a(c, x + bw, y, 1, 16, '#000', .25); }
  if (!cr) { px(c, x + 16 - bw, y, bw, 16, bd); _wo_a(c, x + 15 - bw, y, 1, 16, '#000', .25); }
  if (a === 'chamber') { // tassel studs
    if (!cu && !cl) px(c, x + 2, y + 2, 2, 2, '#fff0c0'); if (!cu && !cr) px(c, x + 12, y + 2, 2, 2, '#fff0c0');
  }
}

// energy hazard base (static trough; animated glow comes from drawTileAnim)
function _wo_haz(c, a, P, x, y, nb, tx, ty) {
  px(c, x, y, 16, 16, '#120a1a');
  px(c, x + 1, y + 1, 14, 14, '#1c1028');
  const edges = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  if (a === 'hq') { // hazard stripes on borders
    for (let i = 0; i < 16; i++) {
      const col = ((i >> 1) & 1) ? '#16161a' : P.hz;
      if (nb(0, -1) !== '~') px(c, x + i, y, 1, 2, col); if (nb(0, 1) !== '~') px(c, x + i, y + 14, 1, 2, col);
      if (nb(-1, 0) !== '~') px(c, x, y + i, 2, 1, col); if (nb(1, 0) !== '~') px(c, x + 14, y + i, 2, 1, col);
    }
  } else {
    const col = P.ac;
    if (nb(0, -1) !== '~') { px(c, x, y, 16, 1, col); _wo_a(c, x, y + 1, 16, 2, col, .35); }
    if (nb(0, 1) !== '~') { px(c, x, y + 15, 16, 1, col); _wo_a(c, x, y + 13, 16, 2, col, .35); }
    if (nb(-1, 0) !== '~') { px(c, x, y, 1, 16, col); _wo_a(c, x + 1, y, 2, 16, col, .35); }
    if (nb(1, 0) !== '~') { px(c, x + 15, y, 1, 16, col); _wo_a(c, x + 13, y, 2, 16, col, .35); }
  }
  _wo_a(c, x + 2, y + 2, 12, 12, P.ac, .16);
  for (let i = 0; i < 4; i++) _wo_a(c, x + 3 + Math.floor(_wo_h(tx, ty, 70 + i) * 9), y + 3 + Math.floor(_wo_h(tx, ty, 80 + i) * 9), 2, 1, P.ac, .5);
}

// vent: narrow crawlspace with grille edges
function _wo_vent(c, a, P, x, y, nb, tx, ty) {
  const L = nb(-1, 0) === 'v', R = nb(1, 0) === 'v', U = nb(0, -1) === 'v', D = nb(0, 1) === 'v';
  const mA = a === 'hq' ? '#8a9098' : a === 'wastes' ? '#8b7aa8' : a === 'palace' ? '#8a6a24' : a === 'void' ? '#44f0e0' : '#c08a24';
  const mB = a === 'hq' ? '#555b64' : a === 'wastes' ? '#4d3e66' : a === 'palace' ? '#4e3a14' : a === 'void' ? '#1e6a8a' : '#6e4a10';
  const x0 = L ? 0 : 2, x1 = R ? 16 : 14, y0 = U ? 0 : 3, y1 = D ? 16 : 14;
  // frame
  px(c, x + x0 - (L ? 0 : 1), y + y0 - (U ? 0 : 1), x1 - x0 + (L ? 0 : 1) + (R ? 0 : 1), y1 - y0 + (U ? 0 : 1) + (D ? 0 : 1), mB);
  px(c, x + x0, y + y0, x1 - x0, y1 - y0, '#06050a');
  // grille bars (horizontal slats with perspective: top lit)
  for (let j = y0 + 1; j < y1; j += 3) { px(c, x + x0, y + j, x1 - x0, 1, mA); px(c, x + x0, y + j + 1, x1 - x0, 1, mB); }
  // inner darkness gradient + rivets
  _wo_a(c, x + x0, y + y1 - 2, x1 - x0, 2, '#000', .4);
  if (!U) { px(c, x + x0 - 1, y + y0 - 1, x1 - x0 + 2, 1, mA); }
  if (!L) { px(c, x + x0 - 1, y + y0, 1, y1 - y0, mA); px(c, x + x0 - 1, y + y0 + 2, 1, 1, '#fff'); }
  if (!R) { px(c, x + x1, y + y0, 1, y1 - y0, mB); }
  if (!U && !L) px(c, x + 1, y + 2, 1, 1, '#fff');
  if (!U && !R) px(c, x + 14, y + 2, 1, 1, '#fff');
}

// pit
function _wo_pit(c, a, P, x, y, nb, tx, ty) {
  const n0 = nb(0, -1), nl = nb(-1, 0), nr = nb(1, 0), nd = nb(0, 1);
  const open = n0 !== 'o' && !_wo_isW(n0);
  if (open) {
    const fh = a === 'void' ? 7 : 6;
    px(c, x, y, 16, fh, P.pf);
    px(c, x, y, 16, 1, a === 'void' ? P.wt : P.fh);
    if (a === 'void') { px(c, x, y + 1, 16, 1, '#6a78e8'); px(c, x, y + fh - 2, 16, 2, P.pf2); for (let i = 0; i < 16; i += 4) _wo_a(c, x + i, y + 2, 1, fh - 3, '#000', .35); px(c, x, y + fh, 16, 1, P.wt); _wo_a(c, x, y + fh + 1, 16, 2, P.wt, .3); }
    else {
      px(c, x, y + fh - 3, 16, 3, P.pf2);
      for (let i = 0; i < 4; i++) { const cx = Math.floor(_wo_h(tx, ty, 90 + i) * 15); px(c, x + cx, y + 1, 1, 1 + (i % 3), P.pf2); px(c, x + cx + 1, y + 1, 1, 2, P.fh); }
      for (let i = 0; i < 16; i += 2) if (_wo_h(tx * 16 + i, ty, 99) > .55) px(c, x + i, y + fh, 1 + (i & 1), 1 + (_wo_h(tx, i, 98) > .5 ? 1 : 0), P.pf2);
    }
    _wo_a(c, x, y + fh, 16, 3, '#000', .45); _wo_a(c, x, y + fh + 3, 16, 3, '#000', .22);
  } else if (_wo_isW(n0)) { _wo_a(c, x, y, 16, 4, '#000', .5); _wo_a(c, x, y + 4, 16, 4, '#000', .25); }
  // side lips
  if (nl !== 'o' && !_wo_isW(nl)) { _wo_a(c, x, y + (open ? 6 : 0), 2, 16, '#000', .5); _wo_a(c, x + 2, y + (open ? 6 : 0), 1, 16, '#000', .22); }
  if (nr !== 'o' && !_wo_isW(nr)) { _wo_a(c, x + 14, y + (open ? 6 : 0), 2, 16, '#000', .5); _wo_a(c, x + 13, y + (open ? 6 : 0), 1, 16, '#000', .22); }
  if (nd !== 'o' && !_wo_isW(nd)) { _wo_a(c, x, y + 13, 16, 3, '#000', .45); px(c, x, y + 15, 16, 1, a === 'void' ? P.wt : '#05040a'); }
}

// machinery (solid)
function _wo_machLights(a) { return a === 'hq' ? [[3, 9, '#ff4040'], [6, 9, '#40ff70'], [9, 9, '#ffd040'], [12, 12, '#40ff70'], [3, 12, '#ffd040']] : a === 'wastes' ? [[4, 11, '#ff60c0'], [11, 11, '#d070ff']] : a === 'palace' ? [[3, 8, '#5cf0ff'], [12, 8, '#ffd25a'], [7, 13, '#5cf0ff']] : a === 'void' ? [[4, 9, '#ff4fd8'], [11, 9, '#44f0e0'], [7, 13, '#ff4fd8']] : [[3, 9, '#ffd870'], [12, 9, '#ff7040'], [7, 13, '#ffd870']]; }
function _wo_mach(c, a, P, x, y, tx, ty) {
  px(c, x, y, 16, 16, '#0a0810');
  if (a === 'hq') {
    px(c, x, y, 16, 16, '#4c535c'); px(c, x, y, 16, 5, '#8d96a0'); px(c, x, y, 16, 1, '#c4ccd4'); px(c, x, y + 4, 16, 1, '#5c646e');
    px(c, x + 1, y + 6, 14, 9, '#6b737d'); px(c, x + 1, y + 6, 14, 1, '#8a929c');
    px(c, x + 2, y + 7, 6, 4, '#10261c'); px(c, x + 3, y + 8, 4, 1, '#38d070'); px(c, x + 3, y + 10, 2, 1, '#38d070'); // CRT
    px(c, x + 9, y + 7, 5, 4, '#2c3238'); px(c, x + 10, y + 8, 3, 2, '#aab2ba'); px(c, x + 11, y + 8, 1, 2, '#2c3238'); // tape reel
    px(c, x + 1, y + 15, 14, 1, '#262b31'); px(c, x, y + 5, 1, 11, '#2f353c'); px(c, x + 15, y + 5, 1, 11, '#2f353c');
    px(c, x + 2, y + 2, 5, 1, '#5c646e'); px(c, x + 9, y + 2, 5, 1, '#5c646e');
  } else if (a === 'wastes') {
    px(c, x, y, 16, 16, '#3c2e52'); px(c, x, y, 16, 5, '#7b68a2'); px(c, x, y, 16, 1, '#a898cc'); px(c, x, y + 4, 16, 1, '#4c3c68');
    px(c, x + 2, y + 6, 12, 9, '#2a1e3c'); px(c, x + 3, y + 7, 10, 7, '#1c1230'); _wo_a(c, x + 3, y + 7, 10, 7, P.ac, .3);
    px(c, x + 6, y + 7, 4, 7, '#a850e8'); px(c, x + 7, y + 7, 2, 7, '#e6b0ff'); px(c, x + 7, y + 6, 2, 1, '#f6dcff');
    px(c, x, y + 5, 2, 11, '#2c2040'); px(c, x + 14, y + 5, 2, 11, '#2c2040');
  } else if (a === 'palace') {
    px(c, x, y, 16, 16, '#15111f'); px(c, x, y, 16, 5, '#3a3350'); px(c, x, y, 16, 1, '#5e5580'); px(c, x, y + 4, 16, 1, '#0d0a14');
    px(c, x + 1, y + 6, 14, 9, '#1e1a2c'); px(c, x + 2, y + 7, 12, 7, '#100d19');
    px(c, x + 7, y + 6, 2, 9, P.wt); px(c, x + 3, y + 10, 10, 1, '#8a6a24'); px(c, x + 3, y + 9, 3, 1, P.wt); px(c, x + 10, y + 11, 3, 1, P.wt);
    px(c, x, y + 15, 16, 1, P.wt); px(c, x + 2, y + 2, 12, 1, '#8a6a24');
  } else if (a === 'void') {
    px(c, x, y, 16, 16, '#0a0c28'); for (let j = 0; j < 8; j++) px(c, x + 8 - j, y + 8 - j, j * 2, 1, j < 3 ? '#44f0e0' : '#2a3290'); // faceted diamond top
    for (let j = 0; j < 8; j++) px(c, x + j, y + 8 + j, 16 - j * 2, 1, j & 1 ? '#161a58' : '#222a82');
    px(c, x + 7, y + 3, 2, 2, '#e6fffb'); px(c, x, y, 16, 1, '#0a0c28'); _wo_a(c, x + 3, y + 5, 10, 8, P.ac, .1);
  } else {
    px(c, x, y, 16, 16, '#2c0b11'); px(c, x, y, 16, 5, '#7a2c34'); px(c, x, y, 16, 1, '#c2504c'); px(c, x, y + 4, 16, 1, '#3c1218');
    px(c, x + 1, y + 6, 14, 9, '#4c141c'); px(c, x + 2, y + 7, 12, 7, '#240709');
    px(c, x + 5, y + 7, 6, 7, '#8a2a20'); px(c, x + 6, y + 8, 4, 5, '#ff7040'); px(c, x + 7, y + 9, 2, 3, '#fff0c0');
    px(c, x, y + 5, 16, 1, P.wt); px(c, x, y + 15, 16, 1, P.wt);
  }
  for (const L of _wo_machLights(a)) { px(c, x + L[0], y + L[1], 2, 1, L[2]); _wo_a(c, x + L[0] - 1, y + L[1] - 1, 4, 3, L[2], .18); }
  _wo_a(c, x, y + 14, 16, 2, '#000', .35);
}

// walls: top cap + front face, autotiled with nb
function _wo_wall(c, a, P, x, y, ch, nb, tx, ty) {
  const wU = _wo_isW(nb(0, -1)), wL = _wo_isW(nb(-1, 0)), wR = _wo_isW(nb(1, 0)), wD = _wo_isW(nb(0, 1));
  const capH = wD ? 16 : 8;
  px(c, x, y, 16, capH, P.wc);
  // cap texture
  if (a === 'hq') {
    for (let i = 0; i < 5; i++) _wo_a(c, x + Math.floor(_wo_h(tx, ty, 100 + i) * 15), y + Math.floor(_wo_h(tx, ty, 110 + i) * (capH - 1)), 1, 1, P.wcs, .7);
    _wo_a(c, x, y + (capH > 8 ? 7 : 3), 16, 1, P.wcs, .25);
  } else if (a === 'wastes') {
    for (let i = 0; i < 6; i++) { const bx = Math.floor(_wo_h(tx, ty, 100 + i) * 13), by = Math.floor(_wo_h(tx, ty, 110 + i) * (capH - 2)); px(c, x + bx, y + by, 2 + (i & 1), 1, i & 1 ? P.wcs : P.wch); }
    if (_wo_h(tx, ty, 5) > .6) { const bx = 3 + Math.floor(_wo_h(tx, ty, 6) * 8); for (let i = 0; i < Math.min(capH - 2, 6); i++) px(c, x + bx + (i % 3 === 2 ? 1 : 0), y + 1 + i, 1, 1, P.wcs); }
  } else if (a === 'palace') {
    for (let i = 0; i < 4; i++) _wo_a(c, x + Math.floor(_wo_h(tx, ty, 100 + i) * 15), y + Math.floor(_wo_h(tx, ty, 110 + i) * (capH - 1)), 1, 1, P.wch, .8);
    if (!wU) px(c, x, y + 2, 16, 1, '#8a6a24'); // trim
  } else if (a === 'void') {
    for (let j = 0; j < capH; j += 4) for (let i = 0; i < 16; i += 4) if (_wo_h(tx * 4 + i, ty * 4 + j, 12) > .5) px(c, x + i, y + j, 4, 1, '#222a74');
    _wo_a(c, x, y, 16, capH, '#000', .08);
  } else if (a === 'chamber') {
    _wo_a(c, x + 8, y, 1, capH, P.wcs, .5); _wo_a(c, x, y + (capH > 8 ? 8 : 4), 16, 1, P.wcs, .5);
    for (let i = 0; i < 3; i++) _wo_a(c, x + Math.floor(_wo_h(tx, ty, 100 + i) * 15), y + Math.floor(_wo_h(tx, ty, 110 + i) * (capH - 1)), 1, 1, P.wch, .6);
  }
  // cap bevels from open neighbours
  if (!wU) { px(c, x, y, 16, 1, P.wch); _wo_a(c, x, y + 1, 16, 1, P.wch, .4); }
  if (!wL) { px(c, x, y, 1, capH, P.wch); }
  if (!wR) { px(c, x + 15, y, 1, capH, P.wcs); _wo_a(c, x + 14, y, 1, capH, P.wcs, .5); }
  if (a === 'void') { const nc = '#44f0e0'; if (!wU) _wo_a(c, x, y, 16, 1, nc, .9); if (!wL) _wo_a(c, x, y, 1, capH, nc, .6); if (!wR) _wo_a(c, x + 15, y, 1, capH, nc, .6); }
  if (a === 'chamber' || a === 'palace') { const tc = a === 'palace' ? '#8a6a24' : '#c08a24'; if (!wL) _wo_a(c, x + 1, y + 1, 1, capH - 1, tc, .7); if (!wR) _wo_a(c, x + 14, y + 1, 1, capH - 1, tc, .7); }
  // inner corner shadow where the cap joins
  if (wU && !wL && _wo_isW(nb(-1, -1)) === false) { px(c, x, y, 1, 1, P.wch); }
  if (!wD) {
    px(c, x, y + 7, 16, 1, a === 'void' ? '#44f0e0' : P.wch); if (a !== 'void') _wo_a(c, x, y + 7, 16, 1, '#fff', .12);
    _wo_face(c, a, P, x, y + 8, ch, wL, wR, tx, ty);
  }
  if (ch === 'w') _wo_wdeco(c, a, P, x, y, wD, tx, ty);
}

function _wo_face(c, a, P, x, y, ch, wL, wR, tx, ty) { // 16 x 8 front face at x,y
  px(c, x, y, 16, 8, P.wf);
  if (a === 'hq') {
    px(c, x, y, 16, 1, P.wfs); px(c, x, y + 1, 16, 4, P.wf); _wo_a(c, x, y + 1, 16, 1, P.wfh, .8);
    px(c, x, y + 5, 16, 1, P.wfh); px(c, x, y + 6, 16, 2, '#3b3b30'); px(c, x, y + 6, 16, 1, '#5b5b4c'); // skirting
    px(c, x + 8, y + 1, 1, 4, P.wfs); _wo_a(c, x + 9, y + 1, 1, 4, P.wfh, .5);
    if (_wo_h(tx, ty, 14) > .7) { _wo_a(c, x + 2, y + 2, 3, 1, P.wfs, .7); }
  } else if (a === 'wastes') {
    px(c, x, y, 16, 1, P.wfs); px(c, x, y + 2, 16, 2, P.wfh); px(c, x, y + 5, 16, 1, P.wfs); px(c, x, y + 6, 16, 2, P.wf);
    for (let i = 0; i < 5; i++) px(c, x + Math.floor(_wo_h(tx, ty, 120 + i) * 14), y + 1 + (i % 3) * 2, 2, 1, i & 1 ? P.wfs : P.wfh);
    px(c, x, y + 7, 16, 1, P.wfs);
    if (_wo_h(tx, ty, 15) > .7) { const bx = 2 + Math.floor(_wo_h(tx, ty, 16) * 10); px(c, x + bx, y + 3, 1, 3, P.wfs); px(c, x + bx + 1, y + 5, 1, 2, P.wfs); }
  } else if (a === 'palace') {
    px(c, x, y, 16, 1, P.wfs); px(c, x, y + 1, 16, 1, '#8a6a24');
    px(c, x + 1, y + 3, 14, 4, P.wfh); px(c, x + 2, y + 4, 12, 2, P.wf);
    px(c, x + 7, y + 2, 2, 6, '#8a6a24'); px(c, x + 7, y + 2, 1, 6, P.wt);
    px(c, x, y + 7, 16, 1, P.wfs); px(c, x + 3, y + 5, 1, 1, P.wt); px(c, x + 12, y + 4, 1, 1, P.wt);
  } else if (a === 'void') {
    px(c, x, y, 16, 1, '#070920'); for (let j = 1; j < 8; j++) { px(c, x + (j * 2) % 16, y + j, 6, 1, '#1c2268'); }
    px(c, x, y + 7, 16, 1, '#44f0e0'); _wo_a(c, x, y + 5, 16, 2, '#44f0e0', .2);
    px(c, x + 3, y + 2, 1, 4, '#2c3496'); px(c, x + 11, y + 1, 1, 5, '#2c3496');
  } else {
    px(c, x, y, 16, 1, P.wfs); px(c, x, y + 1, 16, 1, P.wt); _wo_a(c, x, y + 2, 16, 1, '#000', .3);
    // dark brick courses
    px(c, x, y + 4, 16, 1, P.wfs); px(c, x, y + 7, 16, 1, P.wfs);
    px(c, x + 5, y + 2, 1, 2, P.wfs); px(c, x + 12, y + 2, 1, 2, P.wfs); px(c, x + 2, y + 5, 1, 2, P.wfs); px(c, x + 9, y + 5, 1, 2, P.wfs);
    _wo_a(c, x, y + 3, 16, 1, P.wfh, .6); _wo_a(c, x, y + 6, 16, 1, P.wfh, .6);
  }
  if (!wL) _wo_a(c, x, y, 1, 8, '#fff', .1);
  if (!wR) _wo_a(c, x + 15, y, 1, 8, '#000', .25);
}

function _wo_wdeco(c, a, P, x, y, wD, tx, ty) {
  const fy = y + 8; // face origin
  if (wD) { // buried in wall: small emblem on the cap
    _wo_a(c, x + 5, y + 5, 6, 6, P.ac, .35); px(c, x + 7, y + 7, 2, 2, P.ac2); return;
  }
  const k = ((tx % 3) + 3) % 3;
  if (a === 'hq') {
    if (k === 0) { // night window with moonlight
      px(c, x + 2, fy, 12, 7, '#cdbb7a'); px(c, x + 3, fy + 1, 10, 5, '#0c1030'); px(c, x + 3, fy + 1, 10, 2, '#1a2a60'); px(c, x + 8, fy + 1, 1, 5, '#cdbb7a');
      px(c, x + 4, fy + 2, 1, 1, '#fff'); px(c, x + 11, fy + 3, 1, 1, '#cfe'); px(c, x + 5, fy + 5, 3, 1, '#102a1a'); px(c, x + 9, fy + 4, 1, 2, '#102a1a');
      px(c, x + 2, fy + 7, 12, 1, '#a09050'); _wo_a(c, x + 2, fy + 1, 12, 6, '#7fb0ff', .1);
    } else if (k === 1) { // map board
      px(c, x + 2, fy + 1, 12, 6, '#5a4a30'); px(c, x + 3, fy + 2, 10, 4, '#d8d0a8'); px(c, x + 4, fy + 3, 3, 1, '#7a8a5a'); px(c, x + 8, fy + 3, 4, 1, '#6a7aa0'); px(c, x + 5, fy + 4, 5, 1, '#8a6a4a'); px(c, x + 11, fy + 4, 1, 1, '#c03030');
    } else { // monitor bank
      px(c, x + 1, fy, 14, 7, '#2b3036'); px(c, x + 2, fy + 1, 5, 4, '#0b2a1a'); px(c, x + 9, fy + 1, 5, 4, '#0b1a2a');
      px(c, x + 3, fy + 2, 3, 1, '#38d070'); px(c, x + 10, fy + 3, 3, 1, '#40a0ff'); px(c, x + 2, fy + 6, 12, 1, '#555c64'); px(c, x + 4, fy + 6, 1, 1, '#ff4040'); px(c, x + 7, fy + 6, 1, 1, '#ffd040');
    }
  } else if (a === 'wastes') { // crystal cluster growing from the rock
    px(c, x + 3, fy + 3, 2, 4, '#7a2ec0'); px(c, x + 3, fy + 2, 1, 1, '#e6b0ff'); px(c, x + 4, fy + 3, 1, 3, '#b060f0');
    px(c, x + 6, fy + 0, 3, 7, '#8a38d8'); px(c, x + 7, fy - 1, 1, 1, '#f6dcff'); px(c, x + 7, fy + 0, 1, 6, '#e6b0ff'); px(c, x + 8, fy + 1, 1, 6, '#5c1a98');
    px(c, x + 10, fy + 2, 2, 5, '#7a2ec0'); px(c, x + 10, fy + 1, 1, 1, '#d8a0ff'); px(c, x + 11, fy + 3, 1, 4, '#5c1a98');
    _wo_a(c, x + 1, fy - 1, 14, 9, P.ac, .12);
  } else if (a === 'palace') { // glowing rune panel
    px(c, x + 3, fy, 10, 7, '#8a6a24'); px(c, x + 4, fy + 1, 8, 5, '#0a0812');
    px(c, x + 7, fy + 1, 2, 1, '#ffd25a'); px(c, x + 6, fy + 2, 4, 1, '#ffd25a'); px(c, x + 5, fy + 3, 6, 1, '#ffd25a'); px(c, x + 6, fy + 4, 4, 1, '#ffd25a'); px(c, x + 7, fy + 5, 2, 1, '#ffd25a'); px(c, x + 7, fy + 3, 2, 1, '#fff6c8');
    _wo_a(c, x + 2, fy - 1, 12, 9, P.ac, .1);
  } else if (a === 'void') { // rift screen
    px(c, x + 2, fy, 12, 7, '#44f0e0'); px(c, x + 3, fy + 1, 10, 5, '#06071c'); px(c, x + 3, fy + 3, 10, 1, '#ff4fd8'); px(c, x + 5, fy + 1, 1, 5, '#44f0e0'); px(c, x + 9, fy + 2, 1, 4, '#ff4fd8'); px(c, x + 7, fy + 2, 2, 2, '#fff');
    _wo_a(c, x + 1, fy - 1, 14, 9, P.ac, .1);
  } else { // banner
    px(c, x + 3, fy - 1, 10, 1, P.wt); px(c, x + 4, fy, 8, 7, '#8c1c26'); px(c, x + 4, fy, 1, 7, '#b02a32'); px(c, x + 11, fy, 1, 7, '#5a0e16');
    px(c, x + 7, fy + 1, 2, 1, P.wt); px(c, x + 6, fy + 2, 4, 1, P.wt); px(c, x + 7, fy + 3, 2, 2, P.wt); px(c, x + 7, fy + 3, 1, 1, '#fff0c0'); px(c, x + 4, fy + 6, 2, 1, P.wt); px(c, x + 6, fy + 7, 4, 0, P.wt); px(c, x + 10, fy + 6, 2, 1, P.wt); px(c, x + 6, fy + 6, 4, 1, '#5a0e16');
  }
}

// ============================================================
// animated tile overlays
// ============================================================
function drawTileAnim(c, area, ch, x, y, t) {
  try {
    const P = _wo_AR[area]; if (!P) return;
    x = Math.round(x); y = Math.round(y);
    const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
    const ph = _wo_h(tx, ty, 200) * 6.28;
    if (ch === '~') {
      const f = Math.floor(t * 12);
      const pulse = .14 + .1 * Math.sin(t * 5 + ph);
      _wo_add(c, x + 1, y + 1, 14, 14, P.ac, pulse);
      for (let b = 0; b < 2; b++) {
        let px0 = x + 1 + Math.floor(_wo_h(tx + b, ty, f) * 4), py0 = y + 3 + Math.floor(_wo_h(tx, ty + b, f + 5) * 10);
        const col = b ? P.ac2 : '#fff';
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = .85;
        for (let s = 0; s < 4; s++) {
          const nx = px0 + 3 + Math.floor(_wo_h(tx, s + b * 7, f + 11) * 2), ny = clamp(py0 + Math.floor((_wo_h(tx + s, ty, f + 3) - .5) * 7), y + 2, y + 13);
          _wo_line(c, px0, py0, nx, ny, b ? P.ac : col); px0 = nx; py0 = ny;
        }
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      }
      if (_wo_h(tx, ty, f + 33) > .55) _wo_add(c, x + 1 + Math.floor(_wo_h(tx, ty, f + 40) * 12), y + 1 + Math.floor(_wo_h(tx, ty, f + 41) * 12), 2, 2, '#fff', .8);
    } else if (ch === 'o') {
      for (let i = 0; i < 2; i++) {
        const u = ((t * (.12 + i * .05) + _wo_h(tx, ty, 210 + i)) % 1);
        const sx = x + Math.floor(_wo_h(tx, ty, 220 + i) * 14) + Math.round(Math.sin(t * 2 + i + ph) * 2), sy = y + 14 - Math.floor(u * 22);
        const al = Math.sin(u * 3.14) * .8;
        if (sy > y + 2) _wo_add(c, sx, sy, 1, 1, i ? P.ac2 : P.ac, al);
      }
    } else if (ch === '=') {
      const L = _wo_machLights(area), f = Math.floor(t * 3);
      for (let i = 0; i < L.length; i++) {
        const on = _wo_h(tx + i, ty, f + i * 3) > (area === 'hq' ? .35 : .15);
        if (on) { _wo_add(c, x + L[i][0] - 1, y + L[i][1] - 1, 4, 3, L[i][2], .35); px(c, x + L[i][0], y + L[i][1], 2, 1, '#fff'); }
        else _wo_a(c, x + L[i][0], y + L[i][1], 2, 1, '#000', .6);
      }
      if (area === 'hq') { // spinning reel + CRT scan
        px(c, x + 11, y + 8, 1, 1, ((Math.floor(t * 8)) & 1) ? '#2c3238' : '#aab2ba'); px(c, x + 12, y + 9, 1, 1, ((Math.floor(t * 8)) & 1) ? '#aab2ba' : '#2c3238');
        _wo_add(c, x + 3, y + 7 + (Math.floor(t * 5) % 4), 4, 1, '#38d070', .3);
      } else if (area === 'wastes' || area === 'chamber') { _wo_add(c, x + 5, y + 6, 6, 8, area === 'wastes' ? '#c070ff' : '#ff9040', .12 + .1 * Math.sin(t * 4 + ph)); }
      else if (area === 'palace') { const u = Math.floor((t * 6 + tx) % 10); _wo_add(c, x + 3 + u, y + 10, 1, 1, '#ffd25a', .9); }
      else { _wo_add(c, x + 7, y + 3, 2, 2, '#fff', .5 + .5 * Math.sin(t * 6 + ph)); }
    } else if (ch === 'w') {
      if (area === 'wastes') _wo_add(c, x + 6 + Math.floor(_wo_h(tx, ty, Math.floor(t * 2)) * 4), y + 9 + Math.floor(_wo_h(tx, ty, Math.floor(t * 2) + 9) * 5), 1, 1, '#fff', .8);
      else if (area === 'palace') _wo_add(c, x + 4, y + 8, 8, 7, P.ac, .1 + .1 * Math.sin(t * 3 + ph));
      else if (area === 'void') { _wo_add(c, x + 3, y + 8 + (Math.floor(t * 8 + tx) % 5), 10, 1, '#fff', .35); }
      else if (area === 'hq' && (((tx % 3) + 3) % 3) === 2) { _wo_add(c, x + 3, y + 9 + (Math.floor(t * 6) % 3), 3, 1, '#38d070', .4); if (Math.floor(t * 2) & 1) px(c, x + 10, y + 11, 3, 1, '#40a0ff'); }
      else if (area === 'chamber') _wo_add(c, x + 4, y + 8, 8, 7, '#ff7040', .06 + .06 * Math.sin(t * 5 + ph));
    } else if ((ch === ',' || ch === '_') && (area === 'palace' || area === 'chamber' || area === 'void') && ch === ',') {
      const u = (t * 12 + tx * 3) % 22; // travelling pulse along conduit row
      if (u < 16) _wo_add(c, x + Math.floor(u), y + (area === 'chamber' ? 7 : area === 'void' ? 11 : 7), 2, 1, area === 'void' ? '#44f0e0' : '#ffd25a', .9);
    } else if (ch === 'v') {
      if (Math.floor(t * 2 + tx) & 1) _wo_add(c, x + 4, y + 4, 8, 7, '#fff', .03);
    } else if (ch === '.' && area === 'void') {
      if (_wo_h(tx, ty, 1) > .85) { const k = (Math.sin(t * 2 + ph) + 1) * .5; _wo_add(c, x + 4, y + 4, 8, 8, '#fff', k * .12); }
    }
  } catch (e) { }
}

// ============================================================
// parallax backgrounds
// ============================================================
const _wo_LC = {};
const _wo_FILL = { hq_far: '#142240', hq_mid: '#0a0e18', wa_far: '#3c2060', wa_near: '#25123c', pa_far: '#0d0a18', pa_mid: '#07050d', ch_far: '#16040a', ch_mid: '#0a0205' };
function _wo_lay(key, w, h, fn) { let l = _wo_LC[key]; if (!l) { l = _wo_cv(w, h); fn(l.getContext('2d'), w, h); l.fillCol = _wo_FILL[key]; _wo_LC[key] = l; } return l; }
function _wo_mod(a, n) { return ((a % n) + n) % n; }
function _wo_scroll(c, cv, ox, oy) { const w = cv.width; let x = -_wo_mod(Math.floor(ox), w); for (; x < W; x += w) c.drawImage(cv, x, oy); if (cv.fillCol && oy + cv.height < H) { c.fillStyle = cv.fillCol; c.fillRect(0, oy + cv.height, W, H - oy - cv.height); } }
function _wo_eachX(camX, rate, w, lx, fn) { const s0 = _wo_mod(Math.floor(lx - camX * rate), w); for (let sx = s0 - w; sx < W + 16; sx += w) if (sx > -24) fn(sx); }
// tileable ridge silhouette: heights via integer-frequency sines
function _wo_ridge(c, w, base, amp, seed, col, fine, bottom, stepW) {
  const sw = stepW || 2; c.fillStyle = col;
  for (let x = 0; x < w; x += sw) {
    let n = 0, tot = 0;
    for (let k = 1; k <= 7; k++) { const f = k * (fine ? 1.7 : 1) | 0 || 1; n += Math.sin(6.2832 * f * x / w + _wo_h(seed, k, 3) * 6.28) * (1 / k); tot += 1 / k; }
    const hh = Math.round((n / tot * .5 + .5) * amp / 2) * 2;
    c.fillRect(x, base - hh, sw, (bottom === undefined ? 400 : bottom) - (base - hh));
  }
}
function _wo_vgrad(c, w, h, stops, band) { // banded vertical gradient; stops [[pos,'#hex']]
  band = band || 4;
  const rgb = s => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  for (let y = 0; y < h; y += band) {
    const u = y / h; let i = 0; while (i < stops.length - 2 && u > stops[i + 1][0]) i++;
    const a = stops[i], b = stops[i + 1], k = clamp((u - a[0]) / (b[0] - a[0]), 0, 1), A = rgb(a[1]), B = rgb(b[1]);
    c.fillStyle = 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * k) + ',' + Math.round(A[1] + (B[1] - A[1]) * k) + ',' + Math.round(A[2] + (B[2] - A[2]) * k) + ')';
    c.fillRect(0, y, w, band);
  }
}
function _wo_vortex(c, cx, cy, r, t, o) {
  const arms = o.arms || 3, N = o.N || Math.max(14, Math.round(r * 1.1)), sq = o.sq || 1, cols = o.cols;
  const m = c.globalCompositeOperation, oa = c.globalAlpha; c.globalCompositeOperation = 'lighter';
  for (let a = 0; a < arms; a++) for (let i = 0; i < N; i++) {
    const u = i / N, rad = u * r, ang = a * 6.2832 / arms + u * (o.tw || 4) - t * (o.spin || 1.5);
    c.globalAlpha = oa * (o.a || 1) * (.2 + .8 * (1 - u)); c.fillStyle = u < .3 ? cols[0] : u < .65 ? cols[1] : cols[2];
    const s = u < .4 ? 1 : 2; c.fillRect(Math.round(cx + Math.cos(ang) * rad), Math.round(cy + Math.sin(ang) * rad * sq), s, s);
  }
  c.globalCompositeOperation = m; c.globalAlpha = oa;
  if (o.hole !== false) { _wo_ell(c, cx, cy, Math.max(2, r * .16), Math.max(2, r * .16 * sq), '#000', 1); }
  if (o.core) { _wo_glow(c, cx, cy, Math.round(r * .5), o.core, .9); }
}

function _wo_stars(c, t, n, seed, rate, camX, camY, cols, big) {
  for (let i = 0; i < n; i++) {
    const bx = _wo_h(i, seed, 1) * W, by = _wo_h(i, seed, 2) * 140;
    const sx = _wo_mod(Math.round(bx - camX * rate), W), sy = Math.round(by - Math.min(camY * rate * .5, 20));
    const tw = Math.sin(t * (1 + _wo_h(i, seed, 3) * 2.5) + i * 1.7);
    const a = .35 + .5 * tw * tw; c.globalAlpha = a; c.fillStyle = cols[i % cols.length];
    c.fillRect(sx, sy, 1, 1);
    if (big && _wo_h(i, seed, 4) > .8 && tw > .6) { c.globalAlpha = a * .5; c.fillRect(sx - 1, sy, 3, 1); c.fillRect(sx, sy - 1, 1, 3); }
  }
  c.globalAlpha = 1;
}

function _wo_fogLayer() {
  return _wo_lay('fog', 320, 40, (c, w, h) => {
    for (let i = 0; i < 26; i++) { const x = Math.floor(_wo_h(i, 5, 1) * w), y = Math.floor(_wo_h(i, 5, 2) * (h - 8)), ww = 30 + Math.floor(_wo_h(i, 5, 3) * 60), hh = 3 + Math.floor(_wo_h(i, 5, 4) * 6);
      c.fillStyle = '#fff'; c.globalAlpha = .08 + _wo_h(i, 5, 5) * .08; for (const ox of [-w, 0, w]) c.fillRect(x + ox, y, ww, hh); c.fillRect(x - 2 + 0, y + 1, ww + 4, Math.max(1, hh - 2)); }
    c.globalAlpha = 1;
  });
}

function drawParallax(c, area, camX, camY, t) {
  try {
    camX = camX || 0; camY = camY || 0; t = t || 0;
    const oy = rate => -Math.round(clamp(camY * rate * .5, 0, 40)), oyb = rate => -50 - Math.round(clamp(camY * rate * .5, 0, 30));
    if (area === 'hq') {
      c.drawImage(_wo_lay('hq_sky', 320, 180, (g2) => { _wo_vgrad(g2, 320, 180, [[0, '#04061a'], [.5, '#0f1c44'], [.8, '#27407a'], [1, '#3e5a92']], 4); }), 0, 0);
      _wo_stars(c, t, 46, 11, .04, camX, camY, ['#fff', '#cfe0ff', '#ffeecc'], true);
      const mx = 250 - Math.round(camX * .03); c.fillStyle = '#e8ecff'; _wo_ell(c, mx, 30, 9, 9, '#e8ecff'); _wo_ell(c, mx + 3, 28, 7, 7, '#fff'); _wo_a(c, mx - 4, 34, 5, 2, '#b8c0e0', .8); _wo_a(c, mx + 1, 27, 3, 2, '#b8c0e0', .6); _wo_glow(c, mx, 30, 20, '#8aa8ff', .5);
      _wo_scroll(c, _wo_lay('hq_far', 480, 220, (g2, w, h) => {
        _wo_ridge(g2, w, 150 + 40, 40, 1, '#1b2c4e', true, 220, 2); _wo_ridge(g2, w, 168 + 40, 26, 2, '#142240', true, 220, 2);
        // UNIT HQ block on the horizon
        g2.fillStyle = '#10182e'; g2.fillRect(210, 176, 110, 44); g2.fillRect(222, 168, 50, 10); g2.fillRect(300, 158, 4, 20);
        for (let i = 0; i < 18; i++) { const wx = 216 + (i % 9) * 11, wy = 182 + Math.floor(i / 9) * 14; if (_wo_h(i, 9, 1) > .3) { g2.fillStyle = '#ffd88a'; g2.fillRect(wx, wy, 5, 5); g2.fillStyle = 'rgba(255,216,138,.25)'; g2.fillRect(wx - 1, wy - 1, 7, 7); } }
        g2.fillStyle = '#0c1226'; g2.fillRect(210, 175, 110, 2);
      }), camX * .12, oyb(.12));
      _wo_eachX(camX, .12, 480, 302, sx => { if (Math.floor(t * 1.4) & 1) { _wo_add(c, sx, 160 + oyb(.12), 2, 2, '#ff3030', .95); _wo_glow(c, sx + 1, 161 + oyb(.12), 6, '#ff3030', .5); } });
      // searchlight beam from the mast
      { const bx = _wo_mod(Math.round(302 - camX * .12), 480), by = 158 + oyb(.12), sw = Math.sin(t * .6);
        if (bx < W + 40) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .07; c.fillStyle = '#cfe0ff'; for (let i = 0; i < 70; i += 2) c.fillRect(bx + Math.round(sw * i * .7) - (i >> 3), by - i, 4 + (i >> 3), 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } }
      _wo_scroll(c, _wo_lay('hq_mid', 400, 220, (g2, w, h) => {
        _wo_ridge(g2, w, 190, 18, 4, '#0d1a1c', true, 220, 2);
        // chain-link fence + posts
        g2.fillStyle = '#0a0e18'; g2.fillRect(0, 186, w, 34);
        for (let x = 0; x < w; x += 4) { g2.fillStyle = '#35405a'; g2.globalAlpha = .55; g2.fillRect(x, 188 + ((x >> 2) & 1) * 2, 2, 1); g2.fillRect(x + 2, 190 + ((x >> 2) & 1) * 2, 2, 1); g2.fillRect(x, 192, 2, 1); } g2.globalAlpha = 1;
        g2.fillStyle = '#4a5878'; g2.fillRect(0, 184, w, 2); g2.fillStyle = '#2a3450'; g2.fillRect(0, 186, w, 1);
        for (let x = 10; x < w; x += 50) { g2.fillStyle = '#586888'; g2.fillRect(x, 180, 3, 40); g2.fillStyle = '#7a8aaa'; g2.fillRect(x, 180, 1, 40); }
        for (let x = 30; x < w; x += 100) { g2.fillStyle = '#1a2230'; g2.fillRect(x, 156, 2, 30); g2.fillRect(x - 3, 154, 8, 3); g2.fillStyle = '#ffe9a8'; g2.fillRect(x - 2, 157, 6, 1); }
      }), camX * .3, oyb(.3));
      for (let k = 0; k < 4; k++) _wo_eachX(camX, .3, 400, 30 + k * 100, sx => { _wo_glow(c, sx + 1, 157 + oyb(.3), 16 + Math.round(Math.sin(t * 3 + k) * 1.5), '#ffe9a8', .55); });
      const fg = _wo_fogLayer(); c.globalAlpha = .6; _wo_scroll(c, fg, t * 6 + camX * .45, 140 + Math.round(Math.sin(t * .4) * 2)); c.globalAlpha = 1;
    } else if (area === 'wastes') {
      c.drawImage(_wo_lay('wa_sky', 320, 180, g2 => { _wo_vgrad(g2, 320, 180, [[0, '#1a0d36'], [.45, '#4a1f78'], [.75, '#8a3a9a'], [1, '#c060a8']], 4); }), 0, 0);
      _wo_stars(c, t, 30, 21, .03, camX, camY, ['#fff', '#f0d0ff'], false);
      // antimatter sun with halo and swirling bands
      const sx = 90 - Math.round(camX * .05), sy = 48;
      _wo_glow(c, sx, sy, 46, '#d070ff', .8); _wo_ell(c, sx, sy, 15, 15, '#3a0a5a'); _wo_ell(c, sx, sy, 13, 13, '#12031e');
      c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28 + t * .8; c.globalAlpha = .6; c.fillStyle = i & 1 ? '#ff60c0' : '#d070ff'; c.fillRect(Math.round(sx + Math.cos(a) * 15.5), Math.round(sy + Math.sin(a) * 15.5), 2, 2); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      _wo_vortex(c, sx, sy, 34, t, { arms: 2, sq: .35, cols: ['#fff', '#ff60c0', '#7a2ec0'], tw: 2.2, spin: 1.2, a: .9, hole: false });
      // aurora ribbons
      c.globalCompositeOperation = 'lighter'; for (let b = 0; b < 3; b++) for (let x = 0; x < 320; x += 2) { const yy = 22 + b * 14 + Math.sin(x * .03 + t * .6 + b * 2) * 6 + Math.sin(x * .011 - t * .3) * 5; c.globalAlpha = .16; c.fillStyle = b === 1 ? '#ff60c0' : '#8a50ff'; c.fillRect(x, Math.round(yy), 2, 2); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      _wo_scroll(c, _wo_lay('wa_far', 480, 220, (g2, w) => {
        _wo_ridge(g2, w, 175, 50, 7, '#3c2060', false, 220, 4);
        g2.fillStyle = '#4a2a70'; for (let i = 0; i < 7; i++) { const mx = 30 + i * 66, mh = 30 + Math.floor(_wo_h(i, 8, 1) * 40); g2.fillRect(mx, 190 - mh, 28, mh + 40); g2.fillRect(mx + 3, 187 - mh, 22, 3); g2.fillStyle = '#5a3a88'; g2.fillRect(mx, 190 - mh, 3, mh); g2.fillStyle = '#4a2a70'; }
      }), camX * .12, oyb(.12));
      // floating rocks
      for (let i = 0; i < 5; i++) _wo_eachX(camX, .22 + (i % 2) * .08, 520, i * 104 + 20, sx => {
        const bob = Math.round(Math.sin(t * .8 + i * 1.7) * 3), ry = 80 + (i * 23) % 50 + bob + oy(.2), r = 5 + (i % 3) * 3;
        _wo_ell(c, sx, ry + r + 3, r, 2, '#000', .25);
        _wo_ell(c, sx, ry, r, Math.round(r * .75), '#4c3070'); _wo_ell(c, sx - 1, ry - 1, r - 2, Math.round(r * .6), '#6c4a94');
        px(c, sx - r + 2, ry - Math.round(r * .5), r, 1, '#9a7ac4'); px(c, sx, ry + Math.round(r * .5), 1, 3 + (i % 3), '#3a2058'); px(c, sx + 2, ry + Math.round(r * .5), 1, 2, '#3a2058');
        _wo_add(c, sx - 1, ry + r - 1, 2, 2, '#d070ff', .6); });
      _wo_scroll(c, _wo_lay('wa_near', 400, 220, (g2, w) => {
        _wo_ridge(g2, w, 205, 36, 9, '#25123c', true, 220, 2);
        for (let i = 0; i < 9; i++) { const cx = 20 + i * 44 + Math.floor(_wo_h(i, 3, 1) * 20); g2.fillStyle = '#7a2ec0'; g2.fillRect(cx, 196 - (i % 3) * 3, 2, 14); g2.fillStyle = '#e6b0ff'; g2.fillRect(cx, 196 - (i % 3) * 3, 1, 12); g2.fillStyle = '#5c1a98'; g2.fillRect(cx + 2, 200 - (i % 3) * 3, 2, 10); }
      }), camX * .5, oyb(.5));
      for (let i = 0; i < 9; i++) _wo_eachX(camX, .5, 400, 20 + i * 44 + Math.floor(_wo_h(i, 3, 1) * 20), sx => _wo_glow(c, sx + 1, 200 - (i % 3) * 3 + oyb(.5), 9, '#d070ff', .35 + .2 * Math.sin(t * 3 + i)));
      const fg = _wo_fogLayer(); c.globalAlpha = .5; c.globalCompositeOperation = 'lighter'; _wo_scroll(c, fg, t * 4 + camX * .6, 146); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    } else if (area === 'palace') {
      c.drawImage(_wo_lay('pa_sky', 320, 180, g2 => { _wo_vgrad(g2, 320, 180, [[0, '#030208'], [.6, '#0c0816'], [1, '#1c1230']], 4); }), 0, 0);
      const cx = 160 - Math.round(camX * .05), cy = 46 - Math.round(camY * .03);
      _wo_vortex(c, cx, cy, 90, t, { arms: 4, sq: .6, cols: ['#fff2b0', '#ffb830', '#5a2a9a'], tw: 5, spin: .7, a: .9, N: 70, hole: true });
      _wo_vortex(c, cx, cy, 55, t * 1.4, { arms: 3, sq: .6, cols: ['#fff', '#5cf0ff', '#6a3ab8'], tw: 6, spin: -1.2, a: .7, N: 40, hole: false });
      _wo_scroll(c, _wo_lay('pa_far', 480, 220, (g2, w) => {
        g2.fillStyle = '#0d0a18'; _wo_ridge(g2, w, 190, 20, 3, '#0d0a18', true, 220, 4);
        for (let i = 0; i < 8; i++) { const sx = 20 + i * 60, hh = 60 + Math.floor(_wo_h(i, 4, 1) * 50); g2.fillStyle = '#100c1e'; g2.fillRect(sx, 200 - hh, 14, hh + 30); g2.fillRect(sx + 4, 194 - hh, 6, 8); g2.fillRect(sx + 6, 184 - hh, 2, 12); g2.fillStyle = '#e0ae3c'; g2.globalAlpha = .7; g2.fillRect(sx + 6, 205 - hh, 1, hh - 6); g2.globalAlpha = 1; for (let k = 0; k < 5; k++) if (_wo_h(i, k, 5) > .4) { g2.fillStyle = '#ffd25a'; g2.fillRect(sx + 3 + (k & 1) * 6, 210 - hh + k * 12, 2, 3); } }
      }), camX * .14, oyb(.14));
      _wo_scroll(c, _wo_lay('pa_mid', 400, 220, (g2, w) => {
        g2.fillStyle = '#07050d';
        for (let i = 0; i < 4; i++) { const px0 = 20 + i * 100; g2.fillRect(px0, 120, 18, 100); g2.fillRect(px0 - 4, 116, 26, 6); g2.fillRect(px0 - 2, 212, 22, 8); g2.fillStyle = '#e0ae3c'; g2.fillRect(px0 + 8, 126, 2, 86); g2.fillRect(px0 + 2, 140, 14, 1); g2.fillRect(px0 + 2, 170, 14, 1); g2.fillStyle = '#07050d'; if (i < 3) { g2.fillRect(px0 + 18, 118, 82, 8); g2.fillStyle = '#e0ae3c'; g2.fillRect(px0 + 22, 126, 74, 1); g2.fillStyle = '#07050d'; } }
      }), camX * .36, oyb(.36));
      for (let i = 0; i < 4; i++) _wo_eachX(camX, .36, 400, 20 + i * 100 + 9, sx => { const ph = (t * 40 + i * 30) % 90; _wo_add(c, sx - 1, 126 + oyb(.36) + Math.floor(ph), 3, 4, '#ffd25a', .55); });
      for (let i = 0; i < 26; i++) { const sx = _wo_mod(Math.round(_wo_h(i, 6, 1) * 320 - camX * (.2 + _wo_h(i, 6, 4) * .3) + Math.sin(t * .5 + i) * 4), 320), sy = _wo_mod(Math.round(_wo_h(i, 6, 2) * 180 - t * (4 + _wo_h(i, 6, 3) * 8)), 180); _wo_add(c, sx, sy, 1, 1, i & 1 ? '#ffd25a' : '#9a70ff', .75); }
    } else if (area === 'void') {
      c.drawImage(_wo_lay('vo_sky', 320, 180, g2 => { _wo_vgrad(g2, 320, 180, [[0, '#010108'], [.6, '#080a28'], [1, '#161a58']], 4); }), 0, 0);
      _wo_stars(c, t, 60, 31, .06, camX, camY, ['#fff', '#44f0e0', '#ff4fd8'], true);
      _wo_stars(c, t * 1.5, 40, 32, .14, camX, camY, ['#cfe', '#fff'], false);
      // warping perspective grid
      c.globalCompositeOperation = 'lighter';
      const hy = 98 - Math.round(camY * .03), vx = 160 - Math.round(camX * .08);
      for (let i = -12; i <= 12; i++) { const wob = Math.sin(t * 1.3 + i * .5) * 5; let xx0 = vx + i * 4, yy0 = hy;
        for (let k = 1; k <= 14; k++) { const u = k / 14, yy = hy + u * u * (180 - hy), xx = vx + i * (4 + u * 28) + wob * u; c.globalAlpha = .1 + .22 * u; c.fillStyle = i % 4 === 0 ? '#ff4fd8' : '#44f0e0'; _wo_line(c, xx0, yy0, xx, yy, c.fillStyle); xx0 = xx; yy0 = yy; } }
      for (let k = 1; k < 12; k++) { const u = (k + (t * .6) % 1) / 12, yy = hy + u * u * (180 - hy); c.globalAlpha = .08 + .25 * u; c.fillStyle = '#44f0e0'; c.fillRect(0, Math.round(yy + Math.sin(t * 2 + k) * 2 * u), 320, 1); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      // floating geometry
      for (let i = 0; i < 7; i++) _wo_eachX(camX, .18 + (i % 3) * .1, 480, i * 70 + 10, sx => {
        const yy = 20 + (i * 29) % 90 + Math.round(Math.sin(t * .7 + i) * 6) + oy(.2), s = 5 + (i % 3) * 3, col = i % 2 ? '#44f0e0' : '#ff4fd8', ph = Math.floor(t * 4 + i) & 3;
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = .75; c.fillStyle = col;
        if (i % 3 === 0) { c.fillRect(sx - s, yy - s, s * 2, 1); c.fillRect(sx - s, yy + s, s * 2, 1); c.fillRect(sx - s, yy - s, 1, s * 2); c.fillRect(sx + s - 1, yy - s, 1, s * 2); c.globalAlpha = .3; c.fillRect(sx - s + 3, yy - s + 3, s * 2, s * 2); }
        else if (i % 3 === 1) { for (let j = 0; j <= s; j++) { c.fillRect(sx - j, yy - s + j, 1, 1); c.fillRect(sx + j, yy - s + j, 1, 1); } c.fillRect(sx - s, yy, s * 2 + 1, 1); }
        else { for (let j = 0; j < s; j++) { c.fillRect(sx - j, yy + j, 1, 1); c.fillRect(sx + j, yy + j, 1, 1); c.fillRect(sx - j, yy - j, 1, 1); c.fillRect(sx + j, yy - j, 1, 1); } }
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; });
      // glitch band inversion
      const gb = Math.floor(t * 1.5); if (_wo_h(gb, 3, 77) > .78) { const gy = Math.floor(_wo_h(gb, 4, 78) * 160); c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff'; c.globalAlpha = .4; c.fillRect(0, gy, 320, 3 + (gb % 5)); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    } else if (area === 'chamber') {
      c.drawImage(_wo_lay('ch_sky', 320, 180, g2 => { _wo_vgrad(g2, 320, 180, [[0, '#0c0204'], [.5, '#32060e'], [1, '#6a1218']], 4); }), 0, 0);
      const cx = 160 - Math.round(camX * .06), cy = 62 - Math.round(camY * .04);
      _wo_glow(c, cx, cy, 70, '#ff5030', .55);
      _wo_vortex(c, cx, cy, 78, t, { arms: 3, sq: .42, cols: ['#fff6d8', '#ff9040', '#8a1020'], tw: 3.6, spin: 1.1, a: .95, N: 70, hole: false });
      _wo_vortex(c, cx, cy, 44, -t * 1.6, { arms: 2, sq: 1, cols: ['#fff', '#ffd870', '#c02020'], tw: 4, spin: 1.8, a: .7, N: 36, hole: false });
      _wo_ell(c, cx, cy, 6, 6, '#000'); c.globalAlpha = .9; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + t * 2; _wo_add(c, cx + Math.cos(a) * 7, cy + Math.sin(a) * 7, 1, 1, '#ffe8a0', .9); } c.globalAlpha = 1;
      _wo_scroll(c, _wo_lay('ch_far', 480, 220, (g2, w) => {
        for (let i = 0; i < 6; i++) { const ax = 20 + i * 80; g2.fillStyle = '#16040a'; g2.fillRect(ax, 90, 14, 130); g2.fillRect(ax + 66, 90, 14, 130); g2.fillRect(ax + 14, 90, 52, 6); for (let k = 0; k < 14; k++) { const hh = Math.round(Math.sqrt(Math.max(0, 26 * 26 - (k * 2 - 26) * (k * 2 - 26)))); g2.fillRect(ax + 14 + k * 4, 96, 4, hh * .7); } g2.fillStyle = '#7a2a20'; g2.fillRect(ax + 2, 90, 2, 130); g2.fillRect(ax + 68, 90, 2, 130); g2.fillStyle = '#e0a830'; g2.globalAlpha = .55; g2.fillRect(ax - 1, 88, 16, 2); g2.fillRect(ax + 65, 88, 16, 2); g2.globalAlpha = 1; }
      }), camX * .16, oyb(.16));
      _wo_scroll(c, _wo_lay('ch_mid', 360, 220, (g2, w) => {
        for (let i = 0; i < 3; i++) { const px0 = 20 + i * 120; g2.fillStyle = '#0a0205'; g2.fillRect(px0, 60, 16, 160); g2.fillRect(px0 - 3, 56, 22, 6); g2.fillRect(px0 - 2, 206, 20, 14); g2.fillStyle = '#6a1c1c'; g2.fillRect(px0 + 2, 60, 2, 150); g2.fillStyle = '#e0a830'; g2.fillRect(px0 - 3, 56, 22, 1); g2.fillRect(px0 + 7, 70, 2, 130); }
      }), camX * .42, oyb(.42));
      for (let i = 0; i < 3; i++) _wo_eachX(camX, .42, 360, 20 + i * 120 + 8, sx => { _wo_glow(c, sx, 150 + oyb(.42), 22, '#ff7040', .25 + .1 * Math.sin(t * 5 + i * 2)); });
      for (let i = 0; i < 28; i++) { const sx = _wo_mod(Math.round(_wo_h(i, 7, 1) * 320 + Math.sin(t + i) * 5 - camX * .3), 320), sy = _wo_mod(Math.round(_wo_h(i, 7, 2) * 180 - t * (6 + _wo_h(i, 7, 3) * 14)), 180); _wo_add(c, sx, sy, 1, 1, i % 3 ? '#ff8040' : '#ffd870', .8); }
    }
  } catch (e) { }
}

// ============================================================
// props (x,y = bottom centre of the prop's tile)
// ============================================================
function _wo_sh(c, x, y, w, a) { _wo_ell(c, x, y - 1, w, 2, '#000', a === undefined ? .3 : a); }
function _wo_sparkle(c, x, y, col, a) { _wo_add(c, x - 1, y, 3, 1, col, a); _wo_add(c, x, y - 1, 1, 3, col, a); }

const _wo_PR = {
  tardis(c, x, y, o) {
    const t = o.t || 0, lg = clamp(o.light || 0, 0, 1), A = o.alpha === undefined ? 1 : o.alpha, oa = c.globalAlpha;
    if (A <= 0.01 && lg <= 0.01) return;
    if (A > .05) _wo_sh(c, x, y, 10, .35 * A);
    c.globalAlpha = oa * clamp(A, 0, 1);
    const L = x - 7, B = y - 3;
    // plinth
    px(c, x - 9, y - 3, 18, 3, '#0a1a3e'); px(c, x - 9, y - 3, 18, 1, '#2a56a8'); px(c, x - 8, y - 1, 16, 1, '#06122c');
    // body
    px(c, L, B - 21, 14, 21, '#1f52ac');
    px(c, L, B - 21, 2, 21, '#3a7ae0'); px(c, L + 12, B - 21, 2, 21, '#143a80'); px(c, L + 6, B - 18, 2, 18, '#143a80'); px(c, L + 6, B - 18, 1, 18, '#2a62c4');
    // cornice
    px(c, L - 1, B - 22, 16, 2, '#2f68c8'); px(c, L - 1, B - 22, 16, 1, '#6aa2f0'); px(c, L - 1, B - 21, 16, 1, '#143a80');
    // sign band
    px(c, L + 2, B - 20, 10, 4, '#091a40'); for (let i = 0; i < 4; i++) px(c, L + 3 + i * 2 + (i > 1 ? 0 : 0), B - 19, 1, 2, '#e8e4c8'); px(c, L + 2, B - 20, 10, 1, '#0c2456');
    // windows (two per door, two rows)
    const wl = '#ffe9a0', fl = (Math.sin(t * 3) * .5 + .5);
    for (let r = 0; r < 2; r++) for (let d = 0; d < 2; d++) { const wx = L + 3 + d * 5, wy = B - 15 + r * 4; px(c, wx, wy, 2, 2, wl); px(c, wx, wy, 2, 1, '#fff6d0'); px(c, wx + (d ? 2 : -1), wy, 1, 2, '#0c2456'); }
    // lower panels
    for (let d = 0; d < 2; d++) { const wx = L + 2 + d * 6; px(c, wx, B - 6, 4, 4, '#18449a'); px(c, wx, B - 6, 4, 1, '#3a7ae0'); px(c, wx, B - 3, 4, 1, '#0f2c68'); }
    // handle
    px(c, L + 5, B - 9, 1, 2, '#c8d0dc'); px(c, L + 8, B - 9, 1, 2, '#c8d0dc');
    // roof tiers
    px(c, L - 1, B - 24, 16, 2, '#245cbc'); px(c, L - 1, B - 24, 16, 1, '#6aa2f0'); px(c, L + 1, B - 26, 12, 2, '#1c4a9c'); px(c, L + 1, B - 26, 12, 1, '#5a92e0');
    px(c, L + 4, B - 28, 6, 2, '#143a80'); px(c, L + 4, B - 28, 6, 1, '#3a78d8');
    // lamp
    const on = (Math.sin(t * 6) > -.2) || lg > .3;
    px(c, x - 1, B - 30, 2, 3, on ? '#fff6c8' : '#8a9ab8'); px(c, x - 1, B - 31, 2, 1, '#c8d0dc'); px(c, x - 2, B - 28, 4, 1, '#0c2456');
    c.globalAlpha = oa;
    if (A > .05) { if (on) _wo_glow(c, x, B - 29, 9, '#fff0b0', .5 * A); _wo_add(c, L + 3, B - 15, 9, 8, '#ffe9a0', .12 * A * (.7 + fl * .3)); }
    if (lg > 0) { // materialisation light & shimmer
      c.globalAlpha = oa * lg * .6; c.fillStyle = '#d8ecff'; c.fillRect(L, B - 21, 14, 21); c.fillRect(L - 1, B - 24, 16, 3); c.fillRect(L + 1, B - 26, 12, 2); c.fillRect(L + 4, B - 28, 6, 2); c.fillRect(x - 2, B - 31, 4, 3); c.globalAlpha = oa;
      _wo_glow(c, x, B - 14, Math.round(20 + lg * 14), '#9ad0ff', .9 * lg);
      const m = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.fillStyle = '#fff';
      for (let i = 0; i < 6; i++) { const u = (t * 1.3 + i / 6) % 1; c.globalAlpha = oa * lg * (1 - u); c.fillRect(Math.round(x - 12 + i * 5 + Math.sin(t * 7 + i) * 2), Math.round(B - 4 - u * 34), 1, 6); }
      c.globalCompositeOperation = m; c.globalAlpha = oa;
    }
  },
  console(c, x, y, o) {
    const on = !!o.on, t = o.t || 0; _wo_sh(c, x, y, 8, .3);
    px(c, x - 8, y - 6, 16, 6, '#3a424c'); px(c, x - 8, y - 6, 16, 1, '#6a7480'); px(c, x - 7, y - 1, 14, 1, '#1c2128'); // base
    px(c, x - 7, y - 11, 14, 5, '#5b6672'); px(c, x - 7, y - 11, 14, 1, '#8a96a4'); // sloped top
    px(c, x - 6, y - 16, 12, 6, '#262c34'); px(c, x - 6, y - 16, 12, 1, '#4a5460'); // monitor housing
    px(c, x - 5, y - 15, 10, 4, on ? '#0b2e1f' : '#0b1210');
    if (on) { for (let i = 0; i < 3; i++) px(c, x - 4 + ((i * 3 + Math.floor(t * 4)) % 4), y - 14 + i, 3 + (i & 1), 1, '#38e080'); _wo_add(c, x - 5, y - 15, 10, 4, '#38e080', .25); _wo_add(c, x - 8, y - 17, 16, 14, '#38e080', .06); }
    const cols = on ? ['#ff5050', '#40ff80', '#ffd040', '#40c8ff', '#ff5050'] : ['#4a2a2a', '#2a4a30', '#4a4020', '#203a48', '#4a2a2a'];
    for (let i = 0; i < 5; i++) { const bl = on && (Math.floor(t * 3 + i * 1.7) & 1); px(c, x - 6 + i * 3, y - 9 + (i & 1), 2, 2, bl ? '#fff' : cols[i]); }
    px(c, x - 6, y - 7, 12, 1, '#2b323a');
  },
  mech(c, x, y, o) {
    const on = !!o.on; _wo_sh(c, x, y, 6, .3);
    px(c, x - 6, y - 14, 12, 14, '#4c545e'); px(c, x - 6, y - 14, 12, 2, '#7a8490'); px(c, x - 6, y - 14, 1, 14, '#6a7480'); px(c, x + 5, y - 14, 1, 14, '#2c333b'); px(c, x - 5, y - 1, 10, 1, '#1c2128');
    px(c, x - 4, y - 11, 8, 6, '#1d2228'); px(c, x - 4, y - 11, 8, 1, '#0a0d10');
    px(c, x - 1, y - 11, 2, 6, '#0a0d10');
    if (on) { px(c, x - 1, y - 7, 2, 6, '#c8d0dc'); px(c, x - 2, y - 2, 4, 2, '#d03030'); px(c, x - 2, y - 2, 4, 1, '#ff7070'); } else { px(c, x - 1, y - 12, 2, 6, '#c8d0dc'); px(c, x - 2, y - 14, 4, 2, '#d03030'); px(c, x - 2, y - 14, 4, 1, '#ff7070'); }
    px(c, x - 5, y - 4, 2, 2, on ? '#40ff80' : '#703030'); if (on) _wo_add(c, x - 7, y - 6, 6, 6, '#40ff80', .3);
    px(c, x + 3, y - 4, 2, 2, '#2a2f36'); px(c, x - 5, y - 13, 1, 1, '#c8d0dc'); px(c, x + 4, y - 13, 1, 1, '#c8d0dc');
  },
  screen(c, x, y, o) {
    const on = !!o.on, t = o.t || 0;
    px(c, x - 8, y - 16, 16, 15, '#2a3038'); px(c, x - 8, y - 16, 16, 1, '#5a6470'); px(c, x - 8, y - 16, 1, 15, '#47505a'); px(c, x + 7, y - 16, 1, 15, '#171b20'); px(c, x - 8, y - 2, 16, 1, '#171b20');
    px(c, x - 6, y - 14, 12, 10, on ? '#12202c' : '#0a1014');
    if (on) {
      const f = Math.floor(t * 14);
      for (let j = 0; j < 10; j++) for (let i = 0; i < 12; i += 1) { const v = _wo_h(i + f, j, f * 7); if (v > .62) { c.fillStyle = v > .9 ? '#fff' : v > .78 ? '#9ad0e8' : '#4a7a96'; c.fillRect(x - 6 + i, y - 14 + j, 1, 1); } }
      _wo_add(c, x - 6, y - 14 + (Math.floor(t * 20) % 10), 12, 1, '#9ad0ff', .35); _wo_add(c, x - 8, y - 17, 16, 16, '#6ab0e0', .07);
    } else { px(c, x - 5, y - 13, 3, 1, '#2a3a46'); px(c, x - 5, y - 12, 1, 3, '#2a3a46'); }
    px(c, x - 6, y - 3, 3, 1, on ? '#40ff80' : '#803030'); px(c, x + 3, y - 3, 3, 1, '#8a929c');
  },
  beacon(c, x, y, o) {
    const t = o.t || 0, used = !!o.used, col = used ? '#ffd870' : '#5cf0ff', col2 = used ? '#fff0b8' : '#d8ffff';
    _wo_sh(c, x, y, 8, .35);
    px(c, x - 6, y - 4, 12, 4, '#2c3340'); px(c, x - 6, y - 4, 12, 1, '#6a7688'); px(c, x - 4, y - 6, 8, 2, '#3a4252'); px(c, x - 4, y - 6, 8, 1, '#7a889c');
    px(c, x - 2, y - 18, 4, 12, '#47505e'); px(c, x - 2, y - 18, 1, 12, '#8a96aa'); px(c, x + 1, y - 18, 1, 12, '#262c36');
    for (let i = 0; i < 3; i++) { const on = Math.floor(t * 2.2 + i * .9) % 3 === i || used; px(c, x - 3, y - 15 + i * 3, 6, 1, on ? col : '#2a5a66'); }
    const by = y - 25 + Math.round(Math.sin(t * 2) * 1.5);
    px(c, x - 1, by - 3, 2, 6, col); px(c, x - 2, by - 1, 4, 2, col); px(c, x, by - 3, 1, 6, col2); px(c, x - 1, by - 4, 2, 1, col2); px(c, x - 1, by + 3, 2, 1, '#2a8a9a');
    _wo_glow(c, x, by, used ? 12 : 16 + Math.round(Math.sin(t * 4) * 2), col, used ? .5 : .85);
    if (!used) { for (let i = 0; i < 4; i++) { const u = (t * .8 + i / 4) % 1; _wo_add(c, x - 6 + u * 12 * (i & 1 ? -1 : 1) + (i & 1 ? 12 : 0) - 6, y - 4 - u * 22, 1, 1, col2, 1 - u); } }
  },
  chest(c, x, y, o) {
    const open = !!o.open; _wo_sh(c, x, y, 8, .35);
    px(c, x - 7, y - 8, 14, 8, '#7a4a28'); px(c, x - 7, y - 8, 14, 1, '#a8703c'); px(c, x - 7, y - 1, 14, 1, '#3c2010'); px(c, x - 7, y - 8, 1, 8, '#9a6034'); px(c, x + 6, y - 8, 1, 8, '#4a2a14');
    px(c, x - 7, y - 5, 14, 1, '#4a2a14'); px(c, x - 7, y - 8, 2, 8, '#c8a030'); px(c, x + 5, y - 8, 2, 8, '#c8a030'); px(c, x - 7, y - 8, 2, 1, '#ffe080');
    if (!open) { px(c, x - 7, y - 13, 14, 5, '#8a5630'); px(c, x - 7, y - 13, 14, 1, '#b88048'); px(c, x - 5, y - 14, 10, 1, '#8a5630'); px(c, x - 7, y - 13, 2, 5, '#c8a030'); px(c, x + 5, y - 13, 2, 5, '#c8a030'); px(c, x - 1, y - 9, 2, 3, '#ffe080'); px(c, x - 1, y - 8, 2, 1, '#8a6a10'); }
    else { px(c, x - 6, y - 7, 12, 3, '#1a0d06'); _wo_add(c, x - 5, y - 8, 10, 3, '#ffd870', .55); px(c, x - 7, y - 17, 14, 4, '#7a4a28'); px(c, x - 7, y - 17, 14, 1, '#b88048'); px(c, x - 7, y - 17, 2, 4, '#c8a030'); px(c, x + 5, y - 17, 2, 4, '#c8a030'); px(c, x - 5, y - 13, 10, 1, '#3c2010'); _wo_glow(c, x, y - 8, 10, '#ffd870', .5); }
  },
  cube(c, x, y, o) {
    const t = o.t || 0, used = !!o.used, bump = clamp(o.bump || 0, 0, 1);
    const hov = 12 + Math.round(Math.sin(t * 2.4) * 1) - Math.round(Math.sin(bump * 3.14) * 5);
    _wo_ell(c, x, y - 2, 6 - (hov > 12 ? 0 : 0), 2, '#000', .3);
    const by = y - hov, L = x - 6;
    const f = used ? '#6a6678' : '#f0a020', hi = used ? '#8a869a' : '#ffd870', lo = used ? '#46424f' : '#b86a10', ed = used ? '#2c2a34' : '#6a3a08';
    px(c, L, by - 12, 12, 12, ed); px(c, L + 1, by - 11, 10, 10, f); px(c, L + 1, by - 11, 10, 1, hi); px(c, L + 1, by - 11, 1, 10, hi); px(c, L + 1, by - 2, 10, 1, lo); px(c, L + 10, by - 11, 1, 10, lo);
    if (!used) { // spiral glyph
      px(c, L + 4, by - 9, 4, 1, '#fff6d0'); px(c, L + 3, by - 8, 1, 3, '#fff6d0'); px(c, L + 4, by - 6, 4, 1, '#fff6d0'); px(c, L + 7, by - 8, 1, 2, '#fff6d0'); px(c, L + 5, by - 7, 1, 1, '#fff6d0');
      _wo_glow(c, x, by - 6, 10, '#ffc040', .4 + .1 * Math.sin(t * 5)); if (Math.sin(t * 3) > .9) _wo_sparkle(c, L + 10, by - 11, '#fff', .9);
    } else { px(c, L + 4, by - 7, 4, 1, '#56526a'); }
  },
  shard(c, x, y, o) {
    const t = o.t || 0, by = y - 8 + Math.round(Math.sin(t * 3) * 2);
    _wo_ell(c, x, y - 1, 4, 1, '#000', .3 + Math.sin(t * 3) * .05);
    const w = Math.max(1, Math.round(Math.abs(Math.cos(t * 2.2)) * 4));
    const ph = Math.floor(((t * 2.2) / 3.14159) % 2);
    // diamond crystal of half-width w
    for (let j = -6; j <= 6; j++) { const hw = Math.max(0, Math.round(w * (1 - Math.abs(j) / 7) + (Math.abs(j) < 3 ? .5 : 0))); if (hw > 0) { px(c, x - hw, by + j, hw * 2, 1, '#2aa8d8'); px(c, x - hw, by + j, Math.max(1, hw), 1, '#6ae8ff'); if (hw > 1) px(c, x - hw, by + j, 1, 1, '#d8ffff'); } }
    px(c, x, by - 6, 1, 1, '#fff'); px(c, x - 1, by - 3, 1, 2, '#fff');
    _wo_glow(c, x, by, 10, '#5cf0ff', .6); if (Math.sin(t * 5) > .85) _wo_sparkle(c, x + 4, by - 5, '#fff', .9);
  },
  file(c, x, y, o) {
    const t = o.t || 0, by = y - 3 + Math.round(Math.sin(t * 2.6) * 1);
    _wo_ell(c, x, y - 1, 6, 1, '#000', .3);
    px(c, x - 6, by - 9, 12, 9, '#b8984c'); px(c, x - 6, by - 9, 12, 1, '#e0c878'); px(c, x - 6, by - 11, 5, 2, '#b8984c'); px(c, x - 6, by - 11, 5, 1, '#e0c878');
    px(c, x - 6, by - 1, 12, 1, '#7a6020'); px(c, x - 5, by - 7, 10, 5, '#d8c080'); px(c, x - 4, by - 6, 8, 2, '#c02828'); px(c, x - 3, by - 6, 6, 1, '#f06060');
    px(c, x - 4, by - 3, 6, 1, '#7a6020'); px(c, x + 5, by - 8, 1, 5, '#8a6a28'); px(c, x - 1, by - 10, 2, 2, '#c02828');
    _wo_glow(c, x, by - 5, 12, '#ffe080', .35); if (Math.sin(t * 4) > .8) _wo_sparkle(c, x + 6, by - 10, '#fff', .9);
  },
  plate(c, x, y, o) {
    const on = !!o.on;
    if (!on) {
      px(c, x - 7, y - 5, 14, 5, '#2c323a'); px(c, x - 6, y - 7, 12, 3, '#6a7480'); px(c, x - 6, y - 7, 12, 1, '#a0aab6');
      for (let i = 0; i < 6; i++) px(c, x - 5 + i * 2, y - 6 + (i & 1), 1, 2, '#ffd23a'); px(c, x - 7, y - 1, 14, 1, '#14181c'); px(c, x - 7, y - 5, 1, 4, '#50596a');
    } else {
      px(c, x - 7, y - 4, 14, 4, '#1c2128'); px(c, x - 6, y - 5, 12, 2, '#4a5460'); px(c, x - 6, y - 5, 12, 1, '#7a8490');
      px(c, x - 5, y - 4, 10, 1, '#40ff80'); _wo_add(c, x - 8, y - 6, 16, 6, '#40ff80', .22);
    }
  },
  door(c, x, y, o) {
    const open = !!o.open, st = o.style || 'hq', vert = !!o.vertical, t = o.t || 0;
    if (st === 'barrier') {
      const tt = (o.t !== undefined ? o.t : (performance.now() / 1000));
      if (!vert) {
        px(c, x - 8, y - 14, 3, 14, '#2a3040'); px(c, x - 8, y - 14, 3, 1, '#6a7690'); px(c, x + 5, y - 14, 3, 14, '#2a3040'); px(c, x + 5, y - 14, 3, 1, '#6a7690');
        px(c, x - 7, y - 11, 1, 1, open ? '#2a5a66' : '#5cf0ff'); px(c, x + 6, y - 11, 1, 1, open ? '#2a5a66' : '#5cf0ff');
        if (!open) { c.globalAlpha *= .75; px(c, x - 5, y - 15, 10, 15, '#2a6ad8'); c.globalAlpha /= .75; for (let j = 0; j < 15; j++) { const sh = Math.sin(tt * 4 + j * .7); _wo_add(c, x - 5 + Math.round(sh * 1.5) + 1, y - 15 + j, 7, 1, j % 3 ? '#5cf0ff' : '#c8ffff', .45 + .3 * sh); } _wo_add(c, x - 5, y - 15, 10, 15, '#5cf0ff', .12); }
      } else {
        px(c, x - 3, y - 16, 6, 3, '#2a3040'); px(c, x - 3, y - 16, 6, 1, '#6a7690'); px(c, x - 3, y - 3, 6, 3, '#2a3040'); px(c, x - 3, y - 3, 6, 1, '#6a7690');
        if (!open) { for (let j = 0; j < 10; j++) { const sh = Math.sin(tt * 4 + j * .7); px(c, x - 2 + Math.round(sh * .5), y - 13 + j, 4, 1, j & 1 ? '#3a8af0' : '#5cf0ff'); } _wo_add(c, x - 4, y - 14, 8, 12, '#5cf0ff', .15); }
      }
      return;
    }
    const pal = st === 'palace' ? { f: '#1e1a2c', h: '#4a4262', d: '#0c0912', t: '#e0ae3c', g: '#ffd25a' } : st === 'gate' ? { f: '#4a4038', h: '#8a7a60', d: '#1c1610', t: '#9a8a6a', g: '#c8b890' } : { f: '#69785c', h: '#98a888', d: '#2c3626', t: '#cdbb7a', g: '#ffd23a' };
    if (!vert) {
      const top = y - 22;
      _wo_sh(c, x, y, 8, .25);
      // frame
      px(c, x - 8, top, 16, 22, pal.d); px(c, x - 8, top, 16, 2, pal.h); px(c, x - 8, top, 1, 22, pal.h);
      if (open) {
        px(c, x - 6, top + 3, 12, 19, '#07050a'); px(c, x - 6, top + 3, 12, 1, '#000'); _wo_a(c, x - 6, y - 6, 12, 6, '#8a8466', .35);
        if (st === 'gate') { for (let i = 0; i < 6; i++) px(c, x - 6 + i * 2, top + 3, 1, 3, pal.t); } else { px(c, x + 3, top + 3, 3, 19, pal.f); px(c, x + 3, top + 3, 1, 19, pal.h); }
        px(c, x - 6, top + 2, 12, 1, pal.t);
      } else if (st === 'gate') {
        px(c, x - 6, top + 3, 12, 19, '#0a0806');
        for (let i = 0; i < 6; i++) { px(c, x - 6 + i * 2, top + 3, 1, 19, pal.t); px(c, x - 6 + i * 2, top + 3, 1, 1, '#fff'); } px(c, x - 6, top + 8, 12, 1, pal.h); px(c, x - 6, top + 17, 12, 1, pal.h); px(c, x - 1, top + 11, 2, 3, '#c8a030');
      } else {
        px(c, x - 6, top + 3, 12, 19, pal.f); px(c, x - 6, top + 3, 12, 1, pal.h); px(c, x - 1, top + 3, 2, 19, pal.d);
        px(c, x - 5, top + 5, 4, 7, pal.d); px(c, x + 1, top + 5, 4, 7, pal.d);
        if (st === 'palace') { px(c, x - 5, top + 14, 4, 6, '#2c2640'); px(c, x + 1, top + 14, 4, 6, '#2c2640'); px(c, x - 1, top + 3, 2, 19, '#ffd25a'); _wo_add(c, x - 1, top + 3, 2, 19, '#ffd25a', .4 + .15 * Math.sin(t * 4)); px(c, x - 3, top + 2, 6, 1, pal.t); }
        else { px(c, x - 4, top + 6, 2, 2, '#8ac0d8'); px(c, x + 2, top + 6, 2, 2, '#8ac0d8'); px(c, x - 5, top + 15, 10, 1, pal.d); px(c, x - 5, top + 18, 10, 1, pal.d); px(c, x - 3, top + 12, 1, 2, pal.t); px(c, x + 2, top + 12, 1, 2, pal.t); px(c, x - 1, top + 1, 2, 1, '#e03030'); }
      }
    } else { // door in a north-south wall seen from the side
      if (open) { px(c, x - 3, y - 16, 6, 3, '#2c2a34'); px(c, x - 3, y - 16, 6, 1, '#7a7a8a'); px(c, x - 3, y - 3, 6, 3, '#2c2a34'); px(c, x - 3, y - 3, 6, 1, '#7a7a8a'); return; }
      px(c, x - 3, y - 20, 6, 20, pal.f); px(c, x - 3, y - 20, 6, 2, pal.h); px(c, x - 3, y - 20, 1, 20, pal.h); px(c, x + 2, y - 20, 1, 20, pal.d); px(c, x - 3, y - 1, 6, 1, pal.d);
      for (let j = 0; j < 3; j++) px(c, x - 2, y - 16 + j * 6, 4, 1, pal.d); if (st === 'palace') { px(c, x - 1, y - 18, 2, 18, '#ffd25a'); _wo_add(c, x - 2, y - 18, 4, 18, '#ffd25a', .3); } if (st === 'gate') { for (let j = 0; j < 9; j++) px(c, x - 2 + (j & 1) * 2, y - 18 + j * 2, 1, 1, pal.g); }
    }
  },
  cage(c, x, y, o) {
    if (o.on === false) return; const t = o.t || 0;
    _wo_ell(c, x, y - 2, 9, 3, '#000', .3);
    px(c, x - 9, y - 3, 18, 3, '#2a3040'); px(c, x - 9, y - 3, 18, 1, '#6a7690'); px(c, x - 9, y - 30, 18, 3, '#2a3040'); px(c, x - 9, y - 30, 18, 1, '#6a7690');
    for (let i = 0; i < 4; i++) { const bx = x - 8 + i * 5; px(c, bx, y - 29, 2, 26, '#2c4c8a'); px(c, bx, y - 29, 1, 26, '#6ab0ff'); }
    for (let j = 0; j < 26; j++) { const ph = Math.sin(t * 5 + j * .5); _wo_add(c, x - 9, y - 29 + j, 18, 1, '#5cf0ff', .06 + .08 * (ph * .5 + .5)); }
    for (let i = 0; i < 4; i++) { const u = (t * 1.5 + i * .27) % 1; _wo_add(c, x - 8 + i * 5, y - 4 - u * 25, 2, 3, '#e8ffff', .9 * (1 - u)); }
    _wo_glow(c, x, y - 16, 16, '#5cf0ff', .35);
  },
  rock(c, x, y, o) {
    _wo_sh(c, x, y, 8, .35);
    if (o.style === 'crystal') {
      px(c, x - 6, y - 5, 12, 5, '#4a2878'); px(c, x - 6, y - 5, 12, 1, '#7a5ab0');
      px(c, x - 5, y - 11, 4, 7, '#8a38d8'); px(c, x - 5, y - 11, 1, 7, '#d8a0ff'); px(c, x - 4, y - 13, 2, 2, '#c070ff'); px(c, x - 4, y - 14, 1, 1, '#fff');
      px(c, x - 1, y - 16, 5, 12, '#a850f0'); px(c, x - 1, y - 16, 2, 12, '#e6b0ff'); px(c, x + 1, y - 19, 2, 3, '#d070ff'); px(c, x + 1, y - 20, 1, 1, '#fff'); px(c, x + 3, y - 14, 1, 10, '#5c1a98');
      px(c, x + 4, y - 9, 3, 6, '#7a2ec0'); px(c, x + 4, y - 9, 1, 6, '#d8a0ff'); px(c, x + 5, y - 11, 1, 2, '#b060f0');
      _wo_glow(c, x, y - 10, 12, '#d070ff', .4);
    } else {
      px(c, x - 7, y - 4, 14, 4, '#5a4a6a'); px(c, x - 6, y - 8, 12, 4, '#6c5a7e'); px(c, x - 4, y - 11, 9, 3, '#7e6c92'); px(c, x - 2, y - 13, 5, 2, '#8e7ca4');
      px(c, x - 4, y - 11, 6, 1, '#b2a2c8'); px(c, x - 6, y - 8, 3, 1, '#a090b8'); px(c, x - 7, y - 4, 1, 3, '#7a688e');
      px(c, x + 3, y - 10, 3, 6, '#4a3a5a'); px(c, x + 5, y - 8, 2, 7, '#3a2c48'); px(c, x - 7, y - 1, 14, 1, '#2c2040');
      px(c, x - 1, y - 9, 1, 3, '#3a2c48'); px(c, x, y - 7, 1, 2, '#3a2c48'); px(c, x - 1, y - 5, 1, 2, '#3a2c48'); px(c, x - 5, y - 6, 2, 1, '#3a2c48');
    }
  },
  sign(c, x, y) {
    _wo_sh(c, x, y, 5, .3); px(c, x - 1, y - 8, 2, 8, '#6a4624'); px(c, x - 1, y - 8, 1, 8, '#8a6034');
    px(c, x - 7, y - 17, 14, 9, '#7a5230'); px(c, x - 7, y - 17, 14, 1, '#b08050'); px(c, x - 7, y - 9, 14, 1, '#4a2e14'); px(c, x - 7, y - 17, 1, 9, '#946438'); px(c, x + 6, y - 17, 1, 9, '#54361a');
    px(c, x - 5, y - 15, 8, 1, '#2a1a0a'); px(c, x - 5, y - 13, 10, 1, '#2a1a0a'); px(c, x - 5, y - 11, 6, 1, '#2a1a0a'); px(c, x - 6, y - 16, 1, 1, '#c8c0a0'); px(c, x + 5, y - 10, 1, 1, '#c8c0a0');
  },
  recorder(c, x, y, o) {
    const t = o.t || 0, by = y - 3 + Math.round(Math.sin(t * 3) * 1); _wo_ell(c, x, y - 1, 5, 1, '#000', .28);
    for (let i = 0; i < 10; i++) { px(c, x - 5 + i, by - 1 - Math.round(i * .45), 2, 2, i < 2 ? '#e8d0a0' : '#8a5428'); px(c, x - 5 + i, by - 1 - Math.round(i * .45), 2, 1, i < 2 ? '#fff0d0' : '#b88048'); }
    for (let i = 3; i < 9; i += 2) px(c, x - 5 + i, by - 2 - Math.round(i * .45), 1, 1, '#1a0d06');
    px(c, x + 4, by - 5, 2, 2, '#e8d0a0'); _wo_glow(c, x, by - 3, 9, '#ffd870', .3); if (Math.sin(t * 4) > .8) _wo_sparkle(c, x + 4, by - 6, '#fff', .9);
  },
  forcefield(c, x, y, o) {
    const on = o.on !== false, t = o.t || 0; _wo_sh(c, x, y, 10, .35);
    px(c, x - 10, y - 5, 20, 5, '#2c3340'); px(c, x - 10, y - 5, 20, 1, '#6a7688'); px(c, x - 8, y - 8, 16, 3, '#47505e'); px(c, x - 8, y - 8, 16, 1, '#8a96aa');
    px(c, x - 6, y - 10, 12, 2, '#262c36'); for (let i = 0; i < 4; i++) px(c, x - 7 + i * 4 + 1, y - 4, 2, 1, on ? '#5cf0ff' : '#2a5a66');
    if (on) {
      // dome: pixel semicircle outline + translucent fill + scanning highlights
      for (let j = 0; j < 22; j++) { const yy = y - 10 - j, hw = Math.round(11 * Math.sqrt(Math.max(0, 1 - ((j - 0) / 22) * ((j - 0) / 22)))); if (hw > 0) { _wo_a(c, x - hw, yy, hw * 2, 1, '#3a9af0', .16); _wo_add(c, x - hw, yy, 1, 1, '#9ae8ff', .9); _wo_add(c, x + hw - 1, yy, 1, 1, '#9ae8ff', .5); } }
      _wo_add(c, x - 5, y - 10 - Math.floor((t * 14) % 20), 10, 1, '#9ae8ff', .4); _wo_add(c, x - 6, y - 26, 4, 1, '#fff', .6);
      _wo_glow(c, x, y - 12, 14, '#5cf0ff', .4);
    } else { px(c, x - 8, y - 11, 16, 1, '#2a5a66'); }
  },
  lamp(c, x, y, o) {
    const t = o.t || 0; _wo_sh(c, x, y, 5, .3);
    px(c, x - 3, y - 2, 6, 2, '#2c333c'); px(c, x - 1, y - 20, 2, 18, '#3c4450'); px(c, x - 1, y - 20, 1, 18, '#6a7684');
    px(c, x - 4, y - 25, 8, 5, '#2c333c'); px(c, x - 3, y - 24, 6, 3, '#fff2c0'); px(c, x - 3, y - 24, 6, 1, '#fff'); px(c, x - 5, y - 26, 10, 1, '#4a5460');
    _wo_glow(c, x, y - 22, 20 + Math.round(Math.sin(t * 9) * (Math.sin(t * .9) > .96 ? 3 : .6)), '#ffe9a8', .6);
  },
  crate(c, x, y, o) {
    _wo_sh(c, x, y, 8, .35);
    px(c, x - 7, y - 13, 14, 13, '#7a5a30'); px(c, x - 7, y - 13, 14, 3, '#b08850'); px(c, x - 7, y - 13, 14, 1, '#d0a868'); px(c, x - 7, y - 1, 14, 1, '#3c2810');
    px(c, x - 7, y - 10, 14, 1, '#4a3418'); px(c, x - 7, y - 10, 2, 9, '#5a4020'); px(c, x + 5, y - 10, 2, 9, '#5a4020'); px(c, x - 5, y - 9, 10, 1, '#5a4020'); px(c, x - 5, y - 2, 10, 1, '#5a4020');
    for (let i = 0; i < 9; i++) px(c, x - 5 + i, y - 8 + i * .7, 1, 1, '#5a4020'); px(c, x - 3, y - 6, 6, 3, '#d8d0a8'); px(c, x - 2, y - 5, 4, 1, '#3c4a30'); px(c, x + 1, y - 12, 4, 1, '#2a1c0c');
  },
  desk(c, x, y, o) {
    _wo_sh(c, x, y, 9, .3);
    px(c, x - 8, y - 4, 16, 4, '#4a3420'); px(c, x - 8, y - 4, 2, 4, '#3a2814'); px(c, x + 6, y - 4, 2, 4, '#3a2814');
    px(c, x - 8, y - 9, 16, 5, '#7a5634'); px(c, x - 8, y - 10, 16, 2, '#a07448'); px(c, x - 8, y - 10, 16, 1, '#c09460'); px(c, x - 8, y - 5, 16, 1, '#4a3420');
    px(c, x - 6, y - 13, 7, 3, '#e8e4d0'); px(c, x - 5, y - 12, 5, 1, '#8a8a7a'); px(c, x - 4, y - 14, 5, 1, '#d8d4c0'); // papers
    px(c, x + 3, y - 16, 4, 6, '#2c3238'); px(c, x + 3, y - 16, 4, 1, '#5a6470'); px(c, x + 4, y - 14, 2, 2, '#38e080'); // phone-ish monitor
    px(c, x + 2, y - 12, 1, 2, '#2c3238'); px(c, x - 7, y - 12, 2, 2, '#c05a3a'); _wo_a(c, x - 7, y - 13, 2, 1, '#fff', .5);
  },
  cabinet(c, x, y, o) {
    _wo_sh(c, x, y, 7, .3);
    px(c, x - 6, y - 20, 12, 20, '#6c7782'); px(c, x - 6, y - 20, 12, 2, '#a0acb8'); px(c, x - 6, y - 20, 1, 20, '#8a96a2'); px(c, x + 5, y - 20, 1, 20, '#434c56'); px(c, x - 6, y - 1, 12, 1, '#2c333a');
    for (let i = 0; i < 3; i++) { const dy = y - 17 + i * 6; px(c, x - 5, dy, 10, 5, '#5c6772'); px(c, x - 5, dy, 10, 1, '#7a8692'); px(c, x - 5, dy + 4, 10, 1, '#3a434c'); px(c, x - 2, dy + 2, 4, 1, '#c8d0d8'); px(c, x - 3, dy + 1, 2, 1, '#d8d0b0'); }
  },
  bench(c, x, y, o) {
    const t = o.t || 0; _wo_sh(c, x, y, 9, .3);
    px(c, x - 8, y - 5, 2, 5, '#3a4048'); px(c, x + 6, y - 5, 2, 5, '#3a4048'); px(c, x - 8, y - 10, 16, 5, '#5c6670'); px(c, x - 8, y - 11, 16, 2, '#a0a898'); px(c, x - 8, y - 11, 16, 1, '#c8d0c0'); px(c, x - 8, y - 6, 16, 1, '#3a4048');
    px(c, x - 6, y - 17, 4, 6, '#c8e8e0'); px(c, x - 5, y - 15, 2, 4, '#c040c0'); px(c, x - 6, y - 17, 4, 1, '#fff'); px(c, x - 5, y - 18, 2, 1, '#8aa8a0');
    px(c, x, y - 15, 3, 4, '#c8e8e0'); px(c, x + 1, y - 13, 1, 2, '#40c0e0'); px(c, x, y - 15, 3, 1, '#fff');
    px(c, x + 5, y - 14, 2, 3, '#3a4048'); px(c, x + 5, y - 15, 2, 1, '#ffb040'); _wo_add(c, x + 4, y - 18 - Math.floor((t * 6) % 2), 4, 3, '#ffb040', .6 + .2 * Math.sin(t * 12));
    px(c, x - 6, y - 10, 12, 1, '#e8e4d0');
  },
  pillar(c, x, y, o) {
    const st = o.area || o.style || 'x'; _wo_sh(c, x, y, 8, .35);
    const col = st === 'chamber' ? ['#5a2028', '#8a3a3c', '#3a1218', '#f2ba3a'] : st === 'palace' ? ['#2a2438', '#4a4262', '#12101a', '#e0ae3c'] : st === 'wastes' ? ['#6a5a84', '#9a88b8', '#3e3258', '#c9a4f5'] : ['#7a7a82', '#a8a8b0', '#4a4a52', '#cdbb7a'];
    px(c, x - 7, y - 4, 14, 4, col[2]); px(c, x - 7, y - 4, 14, 1, col[1]); px(c, x - 5, y - 26, 10, 22, col[0]); px(c, x - 5, y - 26, 3, 22, col[1]); px(c, x + 3, y - 26, 2, 22, col[2]);
    px(c, x - 7, y - 30, 14, 4, col[2]); px(c, x - 7, y - 30, 14, 1, col[1]); px(c, x - 6, y - 27, 12, 1, col[3]); px(c, x - 5, y - 12, 10, 1, col[3]); px(c, x - 5, y - 8, 10, 1, col[2]);
    for (let j = 0; j < 4; j++) px(c, x - 1, y - 24 + j * 4, 1, 2, col[2]);
  },
  jeep(c, x, y, o) {
    _wo_sh(c, x, y, 14, .35);
    px(c, x - 13, y - 9, 26, 6, '#5a6a3c'); px(c, x - 13, y - 9, 26, 1, '#7a8a58'); px(c, x - 13, y - 4, 26, 1, '#38442a'); px(c, x - 14, y - 7, 2, 3, '#38442a'); px(c, x + 12, y - 7, 2, 3, '#38442a');
    px(c, x - 7, y - 14, 14, 5, '#44502c'); px(c, x - 5, y - 13, 4, 3, '#8ac0d8'); px(c, x + 1, y - 13, 4, 3, '#8ac0d8'); px(c, x - 5, y - 13, 4, 1, '#d0ecf8'); px(c, x - 7, y - 15, 14, 1, '#7a8a58');
    px(c, x - 6, y - 6, 8, 3, '#d8d8c8'); px(c, x - 4, y - 5, 4, 1, '#5a6a3c'); px(c, x + 8, y - 8, 3, 2, '#ffe9a8'); _wo_add(c, x + 10, y - 10, 6, 5, '#ffe9a8', .18);
    for (const wx of [-9, 8]) { _wo_ell(c, x + wx, y - 3, 4, 3, '#14161a'); _wo_ell(c, x + wx, y - 3, 2, 2, '#6a727a'); px(c, x + wx, y - 4, 1, 1, '#a0a8b0'); }
  },
  blackhole(c, x, y, o) {
    const t = o.t || 0, r = o.r || 16, cy = y - Math.round(r * .8);
    _wo_glow(c, x, cy, r + 8, '#7a3af0', .5);
    _wo_vortex(c, x, cy, r, t, { arms: 4, sq: .7, cols: ['#fff', '#c070ff', '#3a2a98'], tw: 4, spin: 2, a: 1, N: Math.round(r * 2.2) });
    _wo_ell(c, x, cy, Math.round(r * .2), Math.round(r * .2), '#000'); _wo_ell(c, x, cy, Math.round(r * .12), Math.round(r * .12), '#000');
  }
};
function drawProp(c, kind, x, y, o) {
  try { const f = _wo_PR[kind]; if (!f || typeof f !== 'function') return; x = Math.round(x); y = Math.round(y); f(c, x, y, o || {}); } catch (e) { }
}

// ============================================================
// battle backgrounds (320x180, side view, ground line ~y150)
// ============================================================
const _wo_BGC = {};
function _wo_floorPersp(c, y0, y1, vx, vy, n, col, a) { // converging floor lines
  c.save(); c.beginPath(); c.rect(0, y0, W, y1 - y0); c.clip(); c.globalAlpha = a;
  for (let i = -n; i <= n; i++) { const x1 = 160 + i * 36; const xa = vx + (x1 - vx) * (y0 - vy) / (y1 - vy); _wo_line(c, xa, y0, x1, y1, col); }
  c.restore(); c.globalAlpha = 1;
}
function _wo_kerb(c, y, hi, mid, lo) { px(c, 0, y, W, 1, hi); px(c, 0, y + 1, W, 2, mid); px(c, 0, y + 3, W, 1, lo); }

function _wo_buildBG(bg, ph) {
  const cv = _wo_cv(320, 180), c = cv.getContext('2d');
  if (bg === 'hq') {
    _wo_vgrad(c, 320, 130, [[0, '#04061a'], [.55, '#0f1c44'], [1, '#2e4a84']], 4);
    for (let i = 0; i < 50; i++) { c.fillStyle = i % 4 ? '#cfe0ff' : '#fff'; c.globalAlpha = .4 + _wo_h(i, 1, 1) * .5; c.fillRect(Math.floor(_wo_h(i, 1, 2) * 320), Math.floor(_wo_h(i, 1, 3) * 80), 1, 1); } c.globalAlpha = 1;
    _wo_ell(c, 262, 28, 10, 10, '#e8ecff'); _wo_ell(c, 265, 26, 8, 8, '#fff'); _wo_a(c, 257, 32, 5, 2, '#b8c0e0', .8); _wo_a(c, 262, 24, 3, 2, '#b8c0e0', .6);
    _wo_ridge(c, 320, 120, 26, 21, '#15234a', true, 135, 2); _wo_ridge(c, 320, 124, 16, 22, '#0f1a38', true, 135, 2);
    // UNIT HQ building
    c.fillStyle = '#0c1228'; c.fillRect(14, 84, 140, 44); c.fillRect(28, 76, 70, 10); c.fillRect(122, 62, 3, 24); c.fillRect(118, 70, 11, 1);
    c.fillStyle = '#161e3c'; c.fillRect(14, 84, 140, 1); c.fillRect(28, 76, 70, 1);
    for (let i = 0; i < 24; i++) { const wx = 20 + (i % 12) * 11, wy = 90 + Math.floor(i / 12) * 14; if (_wo_h(i, 2, 1) > .25) { c.fillStyle = '#ffd88a'; c.fillRect(wx, wy, 6, 6); c.fillStyle = '#b8884a'; c.fillRect(wx, wy + 5, 6, 1); c.fillRect(wx + 3, wy, 1, 6); } else { c.fillStyle = '#1c2848'; c.fillRect(wx, wy, 6, 6); } }
    c.fillStyle = '#ffe9a8'; c.fillRect(78, 112, 12, 16); c.fillStyle = '#2a2018'; c.fillRect(83, 112, 1, 16);
    c.fillStyle = '#0c1228'; c.fillRect(236, 100, 56, 28); c.fillRect(232, 98, 64, 3); c.fillStyle = '#ffd88a'; c.fillRect(242, 108, 5, 6); c.fillRect(278, 108, 5, 6);
    // fence
    c.fillStyle = '#070a14'; c.fillRect(0, 118, 320, 10);
    for (let x = 0; x < 320; x += 4) { c.fillStyle = '#3a4a6a'; c.globalAlpha = .6; c.fillRect(x, 120 + ((x >> 2) & 1) * 2, 2, 1); c.fillRect(x + 2, 122 + ((x >> 2) & 1) * 2, 2, 1); c.fillRect(x, 124, 2, 1); } c.globalAlpha = 1;
    c.fillStyle = '#586888'; c.fillRect(0, 116, 320, 2); c.fillStyle = '#7a8aaa'; c.fillRect(0, 116, 320, 1);
    for (let x = 6; x < 320; x += 40) { c.fillStyle = '#586888'; c.fillRect(x, 112, 3, 16); c.fillStyle = '#9aaaca'; c.fillRect(x, 112, 1, 16); }
    for (const lx of [60, 190, 300]) { c.fillStyle = '#1a2230'; c.fillRect(lx, 94, 2, 34); c.fillRect(lx - 3, 92, 8, 3); c.fillStyle = '#ffe9a8'; c.fillRect(lx - 2, 95, 6, 1); }
    // tarmac
    px(c, 0, 128, W, 22, '#2e3442'); for (let i = 0; i < 150; i++) { c.fillStyle = i & 1 ? '#3a4252' : '#262c38'; c.fillRect(Math.floor(_wo_h(i, 3, 1) * 320), 128 + Math.floor(_wo_h(i, 3, 2) * 22), 1 + (i & 1), 1); }
    px(c, 0, 128, W, 1, '#1a1e28'); _wo_floorPersp(c, 128, 150, 160, 80, 9, '#4a5264', .35);
    for (let x = -10; x < 330; x += 46) { px(c, x, 140, 28, 2, '#8e94a4'); px(c, x, 140, 28, 1, '#bcc2d0'); } // dashed road line
    _wo_kerb(c, 150, '#b4bac8', '#70778a', '#2a2f3a');
    px(c, 0, 154, W, 26, '#161e22'); for (let i = 0; i < 180; i++) { const gx = Math.floor(_wo_h(i, 4, 1) * 320), gy = 154 + Math.floor(_wo_h(i, 4, 2) * 26); c.fillStyle = i % 3 ? '#243428' : '#2e4430'; c.fillRect(gx, gy, 1, 2 + (i & 1)); }
    _wo_a(c, 0, 154, W, 3, '#000', .4);
  } else if (bg === 'wastes') {
    _wo_vgrad(c, 320, 130, [[0, '#1a0d36'], [.5, '#4a1f78'], [.85, '#8a3a9a'], [1, '#d070b0']], 4);
    for (let i = 0; i < 36; i++) { c.fillStyle = '#f0d0ff'; c.globalAlpha = .3 + _wo_h(i, 1, 1) * .5; c.fillRect(Math.floor(_wo_h(i, 1, 2) * 320), Math.floor(_wo_h(i, 1, 3) * 70), 1, 1); } c.globalAlpha = 1;
    _wo_ridge(c, 320, 112, 46, 7, '#4a2a74', false, 140, 4); _wo_ridge(c, 320, 118, 30, 8, '#33195a', true, 140, 2);
    c.fillStyle = '#3c2060'; for (let i = 0; i < 5; i++) { const mx = 10 + i * 66, mh = 24 + Math.floor(_wo_h(i, 8, 1) * 30); c.fillRect(mx, 124 - mh, 30, mh); c.fillRect(mx + 3, 121 - mh, 24, 3); c.fillStyle = '#5a3a88'; c.fillRect(mx, 124 - mh, 3, mh); c.fillStyle = '#3c2060'; }
    // cliffs in the near distance
    c.fillStyle = '#25123c'; c.fillRect(0, 118, 320, 12); for (let x = 0; x < 320; x += 6) { c.fillRect(x, 112 + Math.floor(_wo_h(x, 5, 1) * 8), 6, 12); }
    for (let i = 0; i < 8; i++) { const cx = 14 + i * 42 + Math.floor(_wo_h(i, 3, 1) * 16); c.fillStyle = '#7a2ec0'; c.fillRect(cx, 108 + (i % 3) * 3, 3, 14); c.fillStyle = '#e6b0ff'; c.fillRect(cx, 108 + (i % 3) * 3, 1, 12); c.fillStyle = '#5c1a98'; c.fillRect(cx + 3, 114 + (i % 3) * 3, 2, 8); }
    px(c, 0, 128, W, 22, '#7d6a96'); for (let i = 0; i < 130; i++) { c.fillStyle = i % 3 ? '#8e7ca6' : '#675680'; c.fillRect(Math.floor(_wo_h(i, 3, 1) * 320), 128 + Math.floor(_wo_h(i, 3, 2) * 22), 2 + (i & 1), 1); }
    px(c, 0, 128, W, 1, '#3c2c52'); _wo_a(c, 0, 128, W, 6, '#2a1844', .5); _wo_floorPersp(c, 128, 150, 160, 86, 8, '#5a4a74', .5);
    _wo_kerb(c, 150, '#b8a8d0', '#6c5a88', '#2c2040');
    px(c, 0, 154, W, 26, '#2e2044'); for (let i = 0; i < 90; i++) { c.fillStyle = i & 1 ? '#40305c' : '#1c1230'; c.fillRect(Math.floor(_wo_h(i, 4, 1) * 320), 154 + Math.floor(_wo_h(i, 4, 2) * 26), 3 + (i & 3), 2); }
    _wo_a(c, 0, 154, W, 3, '#000', .45);
  } else if (bg === 'palace') {
    _wo_vgrad(c, 320, 130, [[0, '#050309'], [1, '#17102a']], 4);
    // back wall with arches
    c.fillStyle = '#0d0a16'; c.fillRect(0, 40, 320, 90);
    for (let i = 0; i < 7; i++) { const ax = 4 + i * 48; c.fillStyle = '#161226'; c.fillRect(ax, 48, 34, 82); c.fillStyle = '#05030a'; c.fillRect(ax + 4, 60, 26, 70); for (let k = 0; k < 13; k++) { const hh = Math.round(Math.sqrt(Math.max(0, 13 * 13 - (k * 2 - 13) * (k * 2 - 13)))); c.fillRect(ax + 4 + k * 2, 60 - (hh >> 1), 2, hh >> 1); } c.fillStyle = '#0a0812'; c.fillRect(ax + 4, 60, 26, 70); }
    // pillars with gold circuitry
    for (let i = 0; i < 4; i++) { const pxx = 30 + i * 90; c.fillStyle = '#1f1a30'; c.fillRect(pxx, 20, 14, 112); c.fillStyle = '#342d4c'; c.fillRect(pxx, 20, 3, 112); c.fillStyle = '#0d0a16'; c.fillRect(pxx + 11, 20, 3, 112); c.fillStyle = '#2a2440'; c.fillRect(pxx - 3, 16, 20, 6); c.fillRect(pxx - 3, 126, 20, 6); c.fillStyle = '#e0ae3c'; c.fillRect(pxx - 3, 16, 20, 1); c.fillRect(pxx + 6, 24, 2, 98); c.fillRect(pxx + 2, 50, 10, 1); c.fillRect(pxx + 2, 82, 10, 1); c.fillRect(pxx + 2, 100, 10, 1); }
    px(c, 0, 128, W, 22, '#1e1a2c'); for (let i = 0; i < 6; i++) px(c, i * 56 - 10, 128, 28, 22, '#262136');
    px(c, 0, 128, W, 1, '#07050c'); _wo_floorPersp(c, 128, 150, 160, 86, 8, '#0a0812', .8); _wo_floorPersp(c, 128, 150, 160, 86, 8, '#e0ae3c', .12);
    for (let x = 0; x < 320; x += 4) px(c, x, 139, 2, 1, '#8a6a24'); px(c, 0, 138, W, 1, '#3a2c10'); px(c, 0, 140, W, 1, '#3a2c10');
    _wo_kerb(c, 150, '#e0ae3c', '#8a6a24', '#2c200a');
    px(c, 0, 154, W, 26, '#0c0914'); for (let i = 0; i < 6; i++) { px(c, i * 56 + 6, 154, 2, 26, '#1e1a2c'); } for (let j = 0; j < 3; j++) px(c, 0, 162 + j * 9, W, 1, '#1e1a2c');
    _wo_a(c, 0, 154, W, 3, '#000', .5);
  } else if (bg === 'void') {
    _wo_vgrad(c, 320, 180, [[0, '#010108'], [.7, '#080a28'], [1, '#1a1e6a']], 4);
    for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? '#fff' : i % 2 ? '#44f0e0' : '#ff4fd8'; c.globalAlpha = .3 + _wo_h(i, 1, 1) * .6; c.fillRect(Math.floor(_wo_h(i, 1, 2) * 320), Math.floor(_wo_h(i, 1, 3) * 150), 1, 1); } c.globalAlpha = 1;
    // distant floating islands
    for (let i = 0; i < 4; i++) { const ix = 30 + i * 80, iy = 60 + (i * 17) % 40; c.fillStyle = '#1a2068'; c.fillRect(ix, iy, 40, 4); c.fillStyle = '#3a46a8'; c.fillRect(ix, iy, 40, 1); for (let k = 0; k < 8; k++) { c.fillStyle = '#12164a'; c.fillRect(ix + 2 + k * 5, iy + 4, 5 - (k & 1) * 2, 4 + (k * 3 % 6)); } }
    // platform: pale inverted slab
    px(c, 0, 128, W, 22, '#cfd8ec'); for (let i = 0; i < 10; i++) { const x0 = i * 40 - 8; for (let j = 0; j < 22; j++) px(c, x0 + 22 - j, 128 + j, j + 1, 1, '#bcc7e2'); }
    px(c, 0, 128, W, 1, '#f2f6ff'); px(c, 0, 129, W, 1, '#fff'); _wo_floorPersp(c, 128, 150, 160, 80, 9, '#8a95c0', .8);
    _wo_a(c, 0, 128, W, 5, '#3a46a0', .35);
    px(c, 0, 150, W, 1, '#44f0e0'); px(c, 0, 151, W, 6, '#161a58'); px(c, 0, 151, W, 1, '#6a78e8'); for (let i = 0; i < 20; i++) px(c, i * 16 + 3, 152, 1, 5, '#0a0c30'); px(c, 0, 157, W, 1, '#44f0e0'); _wo_a(c, 0, 158, W, 3, '#44f0e0', .35);
  } else if (bg === 'chamber' || bg === 'omega') {
    const p3 = bg === 'omega' && ph === 3, p2 = bg === 'omega' && ph === 2;
    if (p3) { _wo_vgrad(c, 320, 180, [[0, '#06040c'], [.5, '#1e0a28'], [1, '#4a1428']], 4); for (let i = 0; i < 80; i++) { c.fillStyle = i % 3 ? '#fff' : '#ffd870'; c.globalAlpha = .3 + _wo_h(i, 1, 1) * .6; c.fillRect(Math.floor(_wo_h(i, 1, 2) * 320), Math.floor(_wo_h(i, 1, 3) * 140), 1, 1); } c.globalAlpha = 1; }
    else _wo_vgrad(c, 320, 130, p2 ? [[0, '#0a0210'], [.6, '#2c0a24'], [1, '#5a1230']] : [[0, '#0c0204'], [.6, '#32060e'], [1, '#701420']], 4);
    if (!p3) {
      // arches and columns
      for (let i = 0; i < 6; i++) { const ax = i * 56 - 4; c.fillStyle = '#16040a'; c.fillRect(ax, 30, 14, 100); c.fillRect(ax + 42, 30, 14, 100); c.fillRect(ax + 14, 30, 28, 4); for (let k = 0; k < 7; k++) { const hh = Math.round(Math.sqrt(Math.max(0, 14 * 14 - (k * 4 - 14) * (k * 4 - 14)))); c.fillRect(ax + 14 + k * 4, 34, 4, hh * .6); } c.fillStyle = '#7a2a20'; c.fillRect(ax + 2, 30, 2, 100); c.fillRect(ax + 44, 30, 2, 100); c.fillStyle = '#e0a830'; c.globalAlpha = .6; c.fillRect(ax - 1, 28, 16, 2); c.fillRect(ax + 41, 28, 16, 2); c.globalAlpha = 1; }
      if (p2) { c.fillStyle = '#05010a'; for (let i = 0; i < 6; i++) { c.fillRect(i * 56 + 6, 28, 20, 20); } }
      // banners
      for (let i = 0; i < 3; i++) { const bx = 52 + i * 112; c.fillStyle = '#8c1c26'; c.fillRect(bx, 30, 14, 40); c.fillStyle = '#5a0e16'; c.fillRect(bx + 11, 30, 3, 40); c.fillStyle = '#f2ba3a'; c.fillRect(bx, 30, 14, 1); c.fillRect(bx + 6, 38, 2, 12); c.fillRect(bx + 3, 44, 8, 1); c.fillRect(bx + 4, 66, 6, 4); c.fillStyle = '#8c1c26'; c.fillRect(bx + 6, 66, 2, 3); }
      px(c, 0, 128, W, 22, '#3e171d'); for (let i = 0; i < 8; i++) px(c, i * 44 - 14, 128, 22, 22, '#491c23');
      px(c, 0, 128, W, 1, '#14050a'); _wo_floorPersp(c, 128, 150, 160, 86, 8, '#1c070b', .9);
      // carpet runner
      px(c, 0, 137, W, 9, '#8c1c26'); px(c, 0, 137, W, 1, '#f2ba3a'); px(c, 0, 145, W, 1, '#f2ba3a'); for (let x = 0; x < 320; x += 12) px(c, x + 3, 141, 4, 1, '#c8a030');
      _wo_kerb(c, 150, '#f2ba3a', '#9a6a1c', '#2c1006');
      px(c, 0, 154, W, 26, '#1a070b'); for (let i = 0; i < 8; i++) px(c, i * 44, 154, 1, 26, '#2c0c12'); for (let j = 0; j < 3; j++) px(c, 0, 162 + j * 9, W, 1, '#2c0c12');
      _wo_a(c, 0, 154, W, 3, '#000', .5);
    } else {
      // floating battle platform in the unmaking
      px(c, 0, 130, W, 20, '#3a1620'); for (let i = 0; i < 8; i++) px(c, i * 44 - 14, 130, 22, 20, '#44192a');
      px(c, 0, 130, W, 1, '#ffd870'); _wo_floorPersp(c, 130, 150, 160, 90, 8, '#180608', .9);
      _wo_kerb(c, 150, '#ffd870', '#9a6a1c', '#2c1006'); px(c, 0, 154, W, 4, '#1a070b');
      for (let i = 0; i < 16; i++) { const rx = i * 20, rh = 4 + Math.floor(_wo_h(i, 9, 1) * 18); c.fillStyle = '#2a0c14'; c.fillRect(rx, 158, 20 - (i & 1) * 4, rh); c.fillStyle = '#f2ba3a'; c.globalAlpha = .4; c.fillRect(rx, 158, 20 - (i & 1) * 4, 1); c.globalAlpha = 1; }
    }
  }
  return cv;
}

function _wo_bgImg(bg, ph) { const key = bg + (bg === 'omega' ? ph : 0); return _wo_BGC[key] || (_wo_BGC[key] = _wo_buildBG(bg, ph)); }

const _wo_HOLES = [[114, 136, 20, 4], [176, 142, 24, 5], [292, 138, 22, 4], [58, 168, 28, 7], [230, 170, 30, 7], [150, 160, 22, 5], [10, 140, 14, 4]];
function _wo_collapse(c, bg, t, k, ph) {
  if (k <= 0) return;
  // cracks along floor
  const nc = Math.ceil(k * 14);
  c.fillStyle = '#05010a';
  for (let i = 0; i < nc; i++) { let cx = Math.floor(_wo_h(i, 31, 1) * 320), cy = 130 + Math.floor(_wo_h(i, 31, 2) * 48); const len = 8 + Math.floor(_wo_h(i, 31, 3) * 26 * k + 6);
    for (let s = 0; s < len; s++) { c.fillRect(cx, cy, 1, 1); cx += Math.floor(_wo_h(i, s, 32) * 3) - 1 + (i & 1 ? 1 : 0); cy += _wo_h(i, s, 33) > .5 ? 1 : 0; if (_wo_h(i, s, 34) > .85) { _wo_add(c, cx, cy, 1, 1, '#ff9040', .7); } } }
  // holes revealing the void
  for (let i = 0; i < _wo_HOLES.length; i++) {
    const hk = clamp((k - i * .09) * 2.2, 0, 1); if (hk <= 0) continue; const H0 = _wo_HOLES[i];
    const rx = Math.round(H0[2] * hk), ry = Math.max(1, Math.round(H0[3] * hk));
    _wo_ell(c, H0[0], H0[1], rx + 2, ry + 1, '#3a1010'); _wo_ell(c, H0[0], H0[1], rx, ry, '#04010a');
    _wo_glow(c, H0[0], H0[1] + 1, rx + 4, '#ff6030', .35 * hk);
    for (let s = 0; s < 4; s++) { const sx = H0[0] - rx + Math.floor(_wo_h(i, s, 40) * rx * 2), u = (t * .4 + _wo_h(i, s, 41)) % 1; _wo_add(c, sx, H0[1] + ry - u * (ry + 6), 1, 1, '#ffb060', (1 - u) * .8); }
  }
  // falling debris
  const nd = Math.round(k * 16);
  for (let i = 0; i < nd; i++) {
    const u = (t * (.45 + _wo_h(i, 50, 1) * .5) + _wo_h(i, 50, 2)) % 1, dx = Math.round(_wo_h(i, 50, 3) * 320 + Math.sin(t + i) * 4), dy = Math.round(-6 + u * u * 150), s = 2 + (i % 3);
    c.fillStyle = '#2a0c12'; c.fillRect(dx, dy, s, s); c.fillStyle = '#7a2a30'; c.fillRect(dx, dy, s, 1); c.fillStyle = '#ff7040'; c.globalAlpha = .6; c.fillRect(dx, dy - 2, 1, 2); c.globalAlpha = 1;
  }

}
function _wo_shiftFx(c, t, k) {
  if (k <= 0) return;
  // colour-inversion bands
  const nb2 = 2 + Math.floor(k * 3);
  c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff';
  for (let i = 0; i < nb2; i++) { const yy = Math.round(((t * (16 + i * 9) + i * 53) % 220) - 30), hh = 3 + Math.round(k * (12 + i * 6)); c.globalAlpha = 1; c.fillRect(0, yy, 320, hh); }
  for (let i = 0; i < Math.floor(k * 3); i++) { const xx = Math.round(((t * (24 + i * 13) * (i & 1 ? -1 : 1) + i * 97) % 380 + 380) % 380) - 30; c.globalAlpha = 1; c.fillRect(xx, 0, 4 + Math.round(k * 4) + i * 4, 180); }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  // drifting geometry
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4 + Math.round(k * 8); i++) {
    const gx = Math.round(((_wo_h(i, 60, 1) * 360 + t * (6 + _wo_h(i, 60, 2) * 14) * (i & 1 ? 1 : -1)) % 360 + 360) % 360) - 20, gy = Math.round(10 + _wo_h(i, 60, 3) * 120 + Math.sin(t * .8 + i) * 8), s = 4 + (i % 4) * 3;
    c.globalAlpha = k * .7; c.fillStyle = i % 2 ? '#ffd870' : '#ff4fd8';
    if (i % 2) { c.fillRect(gx - s, gy - s, s * 2, 1); c.fillRect(gx - s, gy + s, s * 2, 1); c.fillRect(gx - s, gy - s, 1, s * 2); c.fillRect(gx + s, gy - s, 1, s * 2 + 1); }
    else { for (let j = 0; j <= s; j++) { c.fillRect(gx - j, gy + s - j * 2 + (j ? 0 : 0), 1, 1); c.fillRect(gx + j, gy + s - j * 2, 1, 1); } c.fillRect(gx - s, gy + s, s * 2 + 1, 1); }
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}

function drawBattleBG(c, bg, t, o) {
  try {
    o = o || {}; t = t || 0;
    const ph = o.phase === 2 || o.phase === 3 ? o.phase : 1;
    if (bg !== 'hq' && bg !== 'wastes' && bg !== 'palace' && bg !== 'void' && bg !== 'chamber' && bg !== 'omega') return;
    c.drawImage(_wo_bgImg(bg, ph), 0, 0);
    if (bg === 'hq') {
      // searchlight beams
      const sw = Math.sin(t * .7); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .08; c.fillStyle = '#cfe0ff';
      for (let i = 0; i < 62; i += 2) c.fillRect(123 + Math.round(sw * i * .9) - (i >> 3), 62 - i, 4 + (i >> 3), 2);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      for (const lx of [60, 190, 300]) _wo_glow(c, lx + 1, 96, 18 + Math.round(Math.sin(t * 3 + lx) * 1), '#ffe9a8', .55);
      _wo_add(c, 78, 112, 12, 16, '#ffe9a8', .15 + .05 * Math.sin(t * 5));
      if (Math.floor(t * 1.4) & 1) { _wo_add(c, 123, 61, 2, 2, '#ff3030', .95); _wo_glow(c, 124, 62, 6, '#ff3030', .5); }
      // moths round the lamps
      for (let i = 0; i < 6; i++) { const lx = [60, 190, 300][i % 3]; _wo_add(c, lx + Math.round(Math.cos(t * 3 + i * 2) * 10), 96 + Math.round(Math.sin(t * 4 + i * 3) * 6), 1, 1, '#fff', .9); }
      c.globalAlpha = .55; _wo_scroll(c, _wo_fogLayer(), t * 7, 118); c.globalAlpha = .4; _wo_scroll(c, _wo_fogLayer(), -t * 5 + 90, 146); c.globalAlpha = 1;
    } else if (bg === 'wastes') {
      const sx = 90, sy = 46;
      _wo_glow(c, sx, sy, 44, '#d070ff', .7); _wo_ell(c, sx, sy, 15, 15, '#3a0a5a'); _wo_ell(c, sx, sy, 13, 13, '#12031e');
      _wo_vortex(c, sx, sy, 34, t, { arms: 2, sq: .35, cols: ['#fff', '#ff60c0', '#7a2ec0'], tw: 2.2, spin: 1.2, a: .9, hole: false });
      for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28 + t * .8; _wo_add(c, sx + Math.cos(a) * 15.5, sy + Math.sin(a) * 15.5, 2, 2, i & 1 ? '#ff60c0' : '#d070ff', .7); }
      for (let i = 0; i < 4; i++) { const rx = 40 + i * 78 + Math.round(Math.sin(t * .5 + i) * 4), ry = 40 + (i * 29) % 50 + Math.round(Math.sin(t * .8 + i * 1.7) * 3), r = 6 + (i % 3) * 3;
        _wo_ell(c, rx, ry, r, Math.round(r * .75), '#4c3070'); _wo_ell(c, rx - 1, ry - 1, r - 2, Math.round(r * .6), '#6c4a94'); px(c, rx - r + 2, ry - Math.round(r * .5), r, 1, '#9a7ac4'); px(c, rx, ry + Math.round(r * .5), 1, 3, '#3a2058'); _wo_add(c, rx - 1, ry + r, 2, 2, '#d070ff', .6); }
      // glowing floor cracks
      const pulse = .22 + .18 * Math.sin(t * 2.5);
      for (let i = 0; i < 9; i++) { let cx = Math.floor(_wo_h(i, 71, 1) * 300) + 10, cy = 130 + Math.floor(_wo_h(i, 71, 2) * 20); const col = i & 1 ? '#d070ff' : '#ff60c0'; for (let s = 0; s < 12; s++) { _wo_add(c, cx, cy, 1, 1, col, pulse + .3); _wo_add(c, cx, cy + 1, 1, 1, col, pulse * .5); cx += 1 + (_wo_h(i, s, 72) > .6 ? 1 : 0); cy += _wo_h(i, s, 73) > .5 ? 1 : (_wo_h(i, s, 74) > .7 ? -1 : 0); } }
      for (let i = 0; i < 18; i++) { const sxx = Math.round(_wo_h(i, 75, 1) * 320 + Math.sin(t + i) * 3), u = (t * .3 + _wo_h(i, 75, 2)) % 1; _wo_add(c, sxx, 150 - u * 120, 1, 1, i & 1 ? '#f0c0ff' : '#ff90e0', (1 - u) * .8); }
      c.globalAlpha = .4; c.globalCompositeOperation = 'lighter'; _wo_scroll(c, _wo_fogLayer(), t * 5, 128); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    } else if (bg === 'palace') {
      // conduit pulses on pillars + floor line, drifting energy
      for (let i = 0; i < 4; i++) { const pxx = 30 + i * 90, u = (t * 40 + i * 31) % 100; _wo_add(c, pxx + 6, 24 + u, 2, 6, '#ffd25a', .85); _wo_glow(c, pxx + 7, 27 + u, 7, '#ffd25a', .5); }
      for (let i = 0; i < 5; i++) { const u = (t * 70 + i * 66) % 330; _wo_add(c, u - 5, 139, 6, 1, '#ffe8a0', .9); }
      for (let i = 0; i < 7; i++) _wo_add(c, 4 + i * 48 + 13, 70 + Math.round(Math.sin(t * 2 + i) * 3), 8, 8, '#8a50ff', .05 + .04 * Math.sin(t * 3 + i));
      for (let i = 0; i < 22; i++) { const mx = Math.round(_wo_h(i, 81, 1) * 320 + Math.sin(t * .6 + i) * 6), u = (t * (.06 + _wo_h(i, 81, 3) * .1) + _wo_h(i, 81, 2)) % 1; _wo_add(c, mx, 150 - u * 130, 1, 1, i % 3 ? '#ffd25a' : '#9a70ff', Math.sin(u * 3.14) * .8); }
      const gx = 160, gy = 80; _wo_glow(c, gx, gy, 30 + Math.round(Math.sin(t * 2) * 3), '#7a3af0', .25);
    } else if (bg === 'void') {
      c.globalCompositeOperation = 'lighter';
      const hy = 98, vx = 160;
      for (let i = -12; i <= 12; i++) { const wob = Math.sin(t * 1.3 + i * .5) * 5; let xx0 = vx + i * 4, yy0 = hy;
        for (let k = 1; k <= 10; k++) { const u = k / 14, yy = hy + u * u * (128 - hy) * 2.4; if (yy > 128) break; const xx = vx + i * (4 + u * 28) + wob * u; c.globalAlpha = .08 + .2 * u; _wo_line(c, xx0, yy0, xx, yy, i % 4 === 0 ? '#ff4fd8' : '#44f0e0'); xx0 = xx; yy0 = yy; } }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      _wo_vortex(c, 160, 168, 60, t, { arms: 3, sq: .25, cols: ['#fff', '#44f0e0', '#6a3ab8'], tw: 3, spin: 1.4, a: .8, hole: false });
      for (let i = 0; i < 6; i++) { const gx = Math.round(((_wo_h(i, 91, 1) * 360 + t * (6 + i * 3) * (i & 1 ? 1 : -1)) % 360 + 360) % 360) - 20, gy = 20 + (i * 21) % 80 + Math.round(Math.sin(t * .8 + i) * 6), s = 4 + (i % 3) * 3; c.globalCompositeOperation = 'lighter'; c.globalAlpha = .7; c.fillStyle = i & 1 ? '#44f0e0' : '#ff4fd8';
        for (let j = 0; j < s; j++) { c.fillRect(gx - j, gy + j, 1, 1); c.fillRect(gx + j, gy + j, 1, 1); c.fillRect(gx - j, gy - j, 1, 1); c.fillRect(gx + j, gy - j, 1, 1); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
      const gb = Math.floor(t * 1.6); if (_wo_h(gb, 3, 77) > .78) { c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff'; c.globalAlpha = .55; c.fillRect(0, Math.floor(_wo_h(gb, 4, 78) * 150), 320, 3 + (gb % 4)); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    } else if (bg === 'chamber' || bg === 'omega') {
      const p3 = bg === 'omega' && ph === 3, p2 = bg === 'omega' && ph === 2;
      const cx = 160, cy = p3 ? 70 : 72, R = p3 ? 100 : p2 ? 74 + Math.round(Math.sin(t * 9) * (Math.sin(t * 2.3) > .5 ? 3 : 0.5)) : 62;
      _wo_glow(c, cx, cy, R, p3 ? '#fff0c0' : '#ff5030', p3 ? .8 : .55);
      _wo_vortex(c, cx, cy, R, t * (p3 ? 1.6 : 1), { arms: 3, sq: .5, cols: p3 ? ['#fff', '#ffe8a0', '#ff8050'] : ['#fff6d8', '#ff9040', '#8a1020'], tw: 3.6, spin: 1.1, a: .95, N: 70, hole: false });
      _wo_vortex(c, cx, cy, Math.round(R * .55), -t * 1.7, { arms: 2, sq: 1, cols: ['#fff', '#ffd870', '#c02020'], tw: 4, spin: 1.8, a: .7, N: 36, hole: false });
      _wo_ell(c, cx, cy, 9, 9, p3 ? '#fff6dc' : '#000');
      if (!p3) for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28 + t * 2; _wo_add(c, cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, 1, 1, '#ffe8a0', .9); }
      if (!p3) for (const bx of [28, 292]) { px(c, bx - 2, 112, 5, 16, '#2c1006'); px(c, bx - 4, 108, 9, 4, '#5a2a10'); const fl = Math.sin(t * 9 + bx); _wo_add(c, bx - 3, 100 - Math.round(fl * 2), 7, 9, '#ff7040', .6); _wo_add(c, bx - 1, 94 - Math.round(fl * 2), 3, 8, '#ffd870', .7); _wo_glow(c, bx, 102, 22, '#ff7040', .35 + .1 * fl); }
      for (let i = 0; i < 26; i++) { const sx = Math.round(_wo_h(i, 7, 1) * 320 + Math.sin(t + i) * 5), u = (t * (.05 + _wo_h(i, 7, 3) * .1) + _wo_h(i, 7, 2)) % 1; _wo_add(c, sx, 150 - u * 140, 1, 1, i % 3 ? '#ff8040' : '#ffd870', Math.sin(u * 3.14) * .85); }
      if (p2) { // cracks of light across the hall
        const flick = .55 + .45 * Math.sin(t * 13) * Math.sin(t * 3.1);
        for (let i = 0; i < 7; i++) { let x0 = Math.floor(_wo_h(i, 95, 1) * 320), y0 = Math.floor(_wo_h(i, 95, 2) * 40); for (let s = 0; s < 40; s++) { _wo_add(c, x0, y0, 1, 1, '#ffb060', .5 * flick + .2); x0 += Math.floor(_wo_h(i, s, 96) * 3) - 1; y0 += 1 + (_wo_h(i, s, 97) > .6 ? 1 : 0); if (y0 > 128) break; } }
        for (let i = 0; i < 5; i++) { let x0 = Math.floor(_wo_h(i, 98, 1) * 320), y0 = 130 + i * 5; for (let s = 0; s < 22; s++) { _wo_add(c, x0, y0, 2, 1, '#ffd870', .6 * flick); x0 += 3; y0 += Math.floor(_wo_h(i, s, 99) * 3) - 1; } }
        c.globalAlpha = .06 * (Math.sin(t * 17) > .8 ? 2 : 1); c.fillStyle = '#ff4020'; c.fillRect(0, 0, 320, 180); c.globalAlpha = 1;
      }
      if (p3) { for (let i = 0; i < 9; i++) { const rx = Math.round(((_wo_h(i, 61, 1) * 360 + t * (4 + i)) % 360)) - 20, ry = 20 + (i * 31) % 90 + Math.round(Math.sin(t + i) * 5), s = 3 + (i % 3) * 2; px(c, rx, ry, s * 2, s, '#3a1620'); px(c, rx, ry, s * 2, 1, '#ffd870'); px(c, rx + 1, ry + s, s * 2 - 2, 2, '#1a070b'); } }
    }
    if (o.collapse > 0) _wo_collapse(c, bg, t, clamp(o.collapse, 0, 1), ph);
    if (o.shift > 0) _wo_shiftFx(c, t, clamp(o.shift, 0, 1));
  } catch (e) { }
}

// ============================================================
// icons (12x12), cached
// ============================================================
function _wo_shape(c, spans, o) {
  const set = {}; for (const s of spans) for (let x = s[1]; x <= s[2]; x++) set[x + ',' + s[0]] = 1;
  const has = (x, y) => !!set[x + ',' + y], edge = {};
  for (const k in set) { const p = k.split(','), x = +p[0], y = +p[1]; if (!(has(x - 1, y) && has(x + 1, y) && has(x, y - 1) && has(x, y + 1))) edge[k] = 1; }
  for (const k in set) {
    const p = k.split(','), x = +p[0], y = +p[1]; let col;
    if (edge[k]) col = o.o; else { const tl = edge[(x - 1) + ',' + y] || edge[x + ',' + (y - 1)], br = edge[(x + 1) + ',' + y] || edge[x + ',' + (y + 1)]; col = tl && !br ? (o.h || o.f) : br && !tl ? (o.d || o.f) : o.f; }
    c.fillStyle = col; c.fillRect(x, y, 1, 1);
  }
}
const _wo_K = '#1a1228';
function _wo_circ(r) { const s = []; const rows = [[4, 7], [2, 9], [1, 10], [0, 11], [0, 11], [0, 11], [0, 11], [0, 11], [0, 11], [1, 10], [2, 9], [4, 7]]; rows.forEach((v, i) => s.push([i, v[0], v[1]])); return s; }
function _wo_rr(x0, y0, x1, y1) { const s = []; for (let y = y0; y <= y1; y++) s.push([y, x0, x1]); return s; }
const _wo_ICN = {
  attack(c) {
    _wo_line(c, 10, 1, 4, 7, _wo_K); _wo_line(c, 11, 1, 5, 7, _wo_K); _wo_line(c, 9, 1, 3, 7, _wo_K); _wo_line(c, 10, 0, 4, 6, _wo_K); _wo_line(c, 10, 2, 4, 8, _wo_K);
    _wo_line(c, 10, 1, 4, 7, '#f4f8ff'); _wo_line(c, 9, 1, 3, 7, '#9aa8c0'); _wo_line(c, 10, 2, 4, 8, '#6a7a98');
    px(c, 10, 0, 1, 1, '#fff');
    _wo_line(c, 2, 5, 6, 9, _wo_K); _wo_line(c, 2, 6, 6, 10, _wo_K); _wo_line(c, 2, 5, 6, 9, '#ffd77a'); _wo_line(c, 3, 5, 7, 9, '#c8902a');
    _wo_line(c, 2, 8, 0, 10, _wo_K); _wo_line(c, 3, 8, 1, 10, _wo_K); _wo_line(c, 3, 7, 1, 9, '#8a4a28'); px(c, 0, 10, 2, 2, _wo_K); px(c, 0, 10, 1, 1, '#ffd77a');
  },
  special(c) {
    _wo_shape(c, [[0, 5, 6], [1, 5, 6], [2, 5, 6], [3, 4, 7], [4, 0, 11], [5, 0, 11], [6, 0, 11], [7, 0, 11], [8, 4, 7], [9, 5, 6], [10, 5, 6], [11, 5, 6]].map(v => v), { o: _wo_K, f: '#ffd77a', h: '#fff2c0', d: '#e0a830' });
    _wo_shape(c, [[2, 2, 3], [3, 1, 4], [3, 8, 10], [2, 8, 9], [8, 1, 3], [9, 2, 3], [8, 8, 10], [9, 8, 9]], { o: '#c8902a', f: '#ffe9a0' });
    px(c, 5, 5, 2, 2, '#fff'); px(c, 4, 4, 1, 1, '#fff6d0'); px(c, 7, 7, 1, 1, '#fff6d0');
  },
  defend(c) {
    _wo_shape(c, [[0, 1, 10], [1, 1, 10], [2, 1, 10], [3, 1, 10], [4, 1, 10], [5, 1, 10], [6, 1, 10], [7, 2, 9], [8, 2, 9], [9, 3, 8], [10, 4, 7], [11, 5, 6]], { o: _wo_K, f: '#4a8ae8', h: '#8ac0ff', d: '#2a4a9a' });
    px(c, 5, 2, 2, 7, '#f4ecd8'); px(c, 3, 4, 6, 2, '#f4ecd8'); px(c, 5, 2, 1, 7, '#fff'); px(c, 3, 4, 3, 1, '#fff'); px(c, 6, 5, 3, 1, '#c8c0a8'); px(c, 6, 8, 1, 1, '#c8c0a8');
  },
  item(c) {
    _wo_shape(c, _wo_rr(1, 4, 10, 10).concat([[3, 3, 8], [2, 4, 7]]), { o: _wo_K, f: '#b0743c', h: '#d8a064', d: '#7a4a24' });
    px(c, 2, 5, 8, 1, '#6a3a18'); px(c, 5, 5, 2, 3, '#ffd77a'); px(c, 5, 5, 2, 1, '#fff2c0'); px(c, 5, 7, 2, 1, '#c8902a'); px(c, 4, 1, 4, 1, _wo_K); px(c, 3, 2, 1, 1, _wo_K); px(c, 8, 2, 1, 1, _wo_K); px(c, 4, 2, 4, 1, '#d8a064');
  },
  tea(c) {
    _wo_shape(c, _wo_rr(1, 4, 8, 9).concat([[10, 2, 7]]), { o: _wo_K, f: '#f4ecd8', h: '#fff', d: '#b8b0a0' });
    _wo_shape(c, [[4, 9, 11], [5, 10, 11], [6, 10, 11], [7, 10, 11], [8, 9, 10]], { o: _wo_K, f: '#f4ecd8' }); px(c, 10, 6, 1, 1, '#1a1228'); px(c, 9, 5, 1, 1, '#1a1228'); px(c, 9, 7, 1, 1, '#1a1228');
    px(c, 2, 5, 6, 1, '#8a4a20'); px(c, 3, 5, 3, 1, '#b8682c'); px(c, 3, 8, 4, 1, '#d8a0a0');
    px(c, 3, 2, 1, 2, '#e8e8f0'); px(c, 4, 1, 1, 2, '#c8c8d8'); px(c, 6, 1, 1, 2, '#e8e8f0'); px(c, 5, 0, 1, 2, '#c8c8d8');
  },
  biscuit(c) {
    _wo_shape(c, _wo_circ(), { o: _wo_K, f: '#d89a4a', h: '#f0c070', d: '#a8682c' });
    px(c, 8, 1, 3, 2, 0); c.clearRect(9, 0, 3, 3); px(c, 9, 3, 1, 1, _wo_K); px(c, 8, 2, 1, 1, _wo_K); px(c, 10, 2, 1, 1, '#d89a4a');
    for (const p of [[3, 4], [6, 3], [4, 7], [7, 6], [8, 9], [2, 9], [6, 9]]) px(c, p[0], p[1], 1, 1, '#6a3a18');
    px(c, 3, 3, 2, 1, '#f8d890');
  },
  hamper(c) {
    px(c, 4, 0, 4, 1, _wo_K); px(c, 3, 1, 1, 3, _wo_K); px(c, 8, 1, 1, 3, _wo_K); px(c, 4, 1, 4, 1, '#e8b878'); px(c, 4, 2, 1, 1, '#8a5a28'); px(c, 7, 2, 1, 1, '#8a5a28');
    _wo_shape(c, [[3, 2, 9], [4, 1, 10], [5, 1, 10], [6, 1, 10], [7, 1, 10], [8, 1, 10], [9, 1, 10], [10, 2, 9]], { o: _wo_K, f: '#c08848', h: '#e8b878', d: '#8a5a28' });
    px(c, 3, 3, 7, 1, '#e04848'); for (let i = 3; i < 10; i += 2) px(c, i, 3, 1, 1, '#f4ecd8');
    for (let i = 2; i < 10; i += 2) { px(c, i, 5, 1, 1, '#8a5a28'); px(c, i + 1, 7, 1, 1, '#8a5a28'); } px(c, 2, 6, 8, 1, '#6a4018'); px(c, 2, 8, 8, 1, '#6a4018'); px(c, 5, 5, 2, 2, '#ffd77a');
  },
  restore(c) {
    px(c, 4, 0, 4, 2, _wo_K); px(c, 5, 0, 2, 1, '#b8844a'); _wo_shape(c, [[2, 5, 6], [3, 5, 6], [4, 4, 7], [5, 3, 8], [6, 2, 9], [7, 1, 10], [8, 1, 10], [9, 1, 10], [10, 2, 9], [11, 3, 8]], { o: _wo_K, f: '#58e8f0', h: '#d8ffff', d: '#2a98b0' });
    px(c, 5, 3, 2, 1, '#d8ffff'); px(c, 4, 4, 1, 1, '#d8ffff'); px(c, 3, 6, 6, 1, '#e8f8ff'); px(c, 2, 7, 8, 1, '#58e8f0');
    px(c, 5, 8, 2, 1, '#fff'); px(c, 4, 9, 4, 1, '#c8fff0'); px(c, 5, 7, 2, 3, '#fff'); px(c, 4, 8, 4, 1, '#fff'); px(c, 5, 6, 2, 1, '#c8fff0');
  },
  shard(c) {
    _wo_shape(c, [[0, 5, 6], [1, 4, 7], [2, 3, 8], [3, 2, 9], [4, 1, 10], [5, 1, 10], [6, 1, 10], [7, 2, 9], [8, 3, 8], [9, 4, 7], [10, 5, 6], [11, 5, 6]], { o: _wo_K, f: '#58e8f0', h: '#d8ffff', d: '#2a98b0' });
    px(c, 5, 3, 1, 4, '#fff'); px(c, 4, 5, 1, 1, '#fff'); px(c, 7, 4, 1, 4, '#2a98b0'); px(c, 6, 8, 1, 2, '#2a98b0');
  },
  file(c) {
    _wo_shape(c, [[1, 1, 4], [2, 1, 4], [3, 1, 10], [4, 1, 10], [5, 1, 10], [6, 1, 10], [7, 1, 10], [8, 1, 10], [9, 1, 10], [10, 1, 10]], { o: _wo_K, f: '#e8c870', h: '#fff0b0', d: '#b8984c' });
    px(c, 2, 4, 8, 1, '#fff0b0'); px(c, 2, 6, 8, 2, '#d03030'); px(c, 3, 6, 6, 1, '#ff7070'); px(c, 3, 9, 4, 1, '#8a6a28'); px(c, 8, 9, 1, 1, '#8a6a28');
  },
  heart(c) {
    _wo_shape(c, [[1, 2, 4], [1, 7, 9], [2, 1, 5], [2, 6, 10], [3, 1, 10], [4, 1, 10], [5, 2, 9], [6, 3, 8], [7, 4, 7], [8, 5, 6]], { o: _wo_K, f: '#e84858', h: '#ff9098', d: '#a02038' });
    px(c, 3, 2, 1, 1, '#fff'); px(c, 2, 3, 1, 1, '#ffd0d4');
  },
  sp(c) {
    _wo_shape(c, [[0, 7, 9], [1, 6, 9], [2, 5, 8], [3, 4, 8], [4, 3, 7], [5, 2, 10], [6, 2, 10], [7, 4, 8], [8, 3, 7], [9, 3, 6], [10, 2, 5], [11, 2, 4]], { o: _wo_K, f: '#58a8ff', h: '#d0ecff', d: '#2a58c0' });
    px(c, 7, 1, 1, 1, '#fff'); px(c, 6, 2, 1, 1, '#fff'); px(c, 5, 3, 1, 1, '#d0ecff'); px(c, 4, 5, 3, 1, '#fff');
  },
  btnA(c) { c.drawImage(_gl_round('A', '#3a74e0', '#7aaaf8', '#2450a8'), 0, 0); },
  btnB(c) { c.drawImage(_gl_round('B', '#e04848', '#ff9090', '#9a2030'), 0, 0); },
  swap(c) {
    _wo_shape(c, [[1, 7, 8], [2, 1, 9], [3, 1, 10], [4, 1, 9], [5, 7, 8]], { o: _wo_K, f: '#ffd77a', h: '#fff2c0', d: '#c8902a' });
    _wo_shape(c, [[6, 3, 4], [7, 2, 10], [8, 1, 10], [9, 2, 10], [10, 3, 4]], { o: _wo_K, f: '#58e8f0', h: '#d8ffff', d: '#2a98b0' });
  },
  run(c) {
    for (let i = 0; i < 2; i++) { const ox = i * 4; _wo_shape(c, [[2, 1 + ox, 3 + ox], [3, 2 + ox, 4 + ox], [4, 3 + ox, 5 + ox], [5, 4 + ox, 6 + ox], [6, 4 + ox, 6 + ox], [7, 3 + ox, 5 + ox], [8, 2 + ox, 4 + ox], [9, 1 + ox, 3 + ox]], { o: _wo_K, f: i ? '#ffd77a' : '#e0a830', h: '#fff2c0', d: '#c8902a' }); }
    px(c, 0, 5, 3, 1, '#9aa8c0'); px(c, 0, 7, 2, 1, '#9aa8c0');
  },
  back(c) {
    _wo_shape(c, [[1, 4, 5], [2, 3, 5], [3, 2, 5], [4, 1, 11], [5, 0, 11], [6, 0, 11], [7, 1, 11], [8, 2, 5], [9, 3, 5], [10, 4, 5]], { o: _wo_K, f: '#f4ecd8', h: '#fff', d: '#b8b0a0' });
  },
  team(c) {
    _wo_shape(c, [[1, 1, 4], [2, 0, 5], [3, 0, 5], [4, 0, 5], [5, 1, 4], [6, 0, 5], [7, 0, 6], [8, 0, 6], [9, 0, 6], [10, 0, 6]].map(v => v), { o: _wo_K, f: '#4a8ae8', h: '#8ac0ff', d: '#2a4a9a' });
    _wo_shape(c, [[1, 7, 10], [2, 6, 11], [3, 6, 11], [4, 6, 11], [5, 7, 10], [6, 6, 11], [7, 5, 11], [8, 5, 11], [9, 5, 11], [10, 5, 11]], { o: _wo_K, f: '#e04848', h: '#ff9090', d: '#9a2030' });
    px(c, 4, 0, 1, 1, '#fff'); px(c, 2, 0, 0, 0, '#fff'); px(c, 5, 5, 2, 2, '#fff2c0'); px(c, 5, 4, 2, 1, '#ffd77a'); px(c, 4, 5, 4, 1, '#ffd77a');
  },
  recorder(c) {
    for (let i = 0; i < 10; i++) { const x0 = 1 + i, y0 = 10 - Math.round(i * .9); px(c, x0 - 1, y0 - 1, 4, 4, _wo_K); }
    for (let i = 0; i < 10; i++) { const x0 = 1 + i, y0 = 10 - Math.round(i * .9); px(c, x0, y0, 2, 2, i < 2 ? '#f4ecd8' : i > 8 ? '#6a3a18' : '#a8682c'); px(c, x0, y0, 2, 1, i < 2 ? '#fff' : '#d8a064'); }
    for (const i of [3, 5, 7]) { const x0 = 1 + i, y0 = 10 - Math.round(i * .9); px(c, x0, y0, 1, 1, _wo_K); }
    px(c, 9, 0, 1, 1, '#ffd77a'); px(c, 10, 1, 1, 1, '#ffd77a');
  }
};
const _wo_ICC = {};
function drawIcon(c, name, x, y) {
  try {
    let ic = _wo_ICC[name];
    if (!ic) { const f = _wo_ICN[name]; if (typeof f !== 'function' || !Object.prototype.hasOwnProperty.call(_wo_ICN, name)) return; ic = _wo_cv(12, 12); f(ic.getContext('2d')); _wo_ICC[name] = ic; }
    c.drawImage(ic, Math.round(x), Math.round(y));
  } catch (e) { }
}

// ============================================================
// title: time-vortex tunnel
// ============================================================
let _wo_TV = null;
function _wo_tvInit() {
  const cv = _wo_cv(W, H), x = cv.getContext('2d'), img = x.createImageData(W, H), A = new Float32Array(W * H), D = new Float32Array(W * H), Sh = new Uint8Array(W * H);
  const cx = 160, cy = 88;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const dx = i - cx + .5, dy = (j - cy + .5) * 1.25, r = Math.sqrt(dx * dx + dy * dy) + .5, k = j * W + i;
    A[k] = Math.atan2(dy, dx) / 6.2832 + .5; D[k] = 22 / (r + 6) + Math.log(r + 6) * .0;
    // shade 0..15 : bright core, vignette at far edges
    const core = Math.max(0, 1 - r / 26), vig = clamp(1.15 - r / 215, .25, 1);
    Sh[k] = Math.round(clamp(vig * 11 + core * 8, 1, 15));
  }
  const pal = ['#0a0630', '#16105e', '#2430a8', '#3e78e8', '#9ad8ff', '#f4fcff', '#7a3ad0', '#3a1a90'];
  const lut = new Uint32Array(16 * 8);
  for (let s = 0; s < 16; s++) for (let b = 0; b < 8; b++) { const n = parseInt(pal[b].slice(1), 16); let r = n >> 16, g2 = (n >> 8) & 255, bl = n & 255; const f = s / 11; r = Math.min(255, Math.round(r * f)); g2 = Math.min(255, Math.round(g2 * f)); bl = Math.min(255, Math.round(bl * f)); lut[s * 8 + b] = (255 << 24) | (bl << 16) | (g2 << 8) | r; }
  _wo_TV = { cv, x, img, u32: new Uint32Array(img.data.buffer), A, D, Sh, lut };
}
function drawTitleBG(c, t) {
  try {
    t = t || 0; if (!_wo_TV) _wo_tvInit();
    const V = _wo_TV, u = V.u32, A = V.A, D = V.D, Sh = V.Sh, lut = V.lut, n = W * H;
    const arms = 3, tw = t * .35, sp = t * 1.1;
    for (let k = 0; k < n; k++) {
      let s = A[k] * arms + D[k] * 1.6 + sp + Math.sin(D[k] * 6 - t * 1.5) * .12 + tw * 0; s -= Math.floor(s);
      const b = (s * 8) | 0; u[k] = lut[Sh[k] * 8 + b];
    }
    V.x.putImageData(V.img, 0, 0); c.drawImage(V.cv, 0, 0);
    // radial star streaks
    const m = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {
      const a = _wo_h(i, 1, 9) * 6.2832, ph = (t * (.18 + _wo_h(i, 2, 9) * .25) + _wo_h(i, 3, 9)) % 1, r0 = 6 + ph * ph * 190, len = 2 + ph * 14;
      c.globalAlpha = Math.min(1, ph * 2.2) * (1 - ph * .3); c.fillStyle = i % 3 ? '#cfe8ff' : '#ffffff';
      const x0 = 160 + Math.cos(a) * r0, y0 = 88 + Math.sin(a) * r0 * .8;
      for (let s = 0; s < len; s += 2) c.fillRect(Math.round(x0 - Math.cos(a) * s), Math.round(y0 - Math.sin(a) * s * .8), ph > .6 ? 2 : 1, ph > .6 ? 2 : 1);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = m;
    _wo_glow(c, 160, 88, 26 + Math.round(Math.sin(t * 3) * 2), '#e8f4ff', .8);
  } catch (e) { }
}

// ============================================================
// title logo
// ============================================================
const _wo_BIG = {
  T: ['#######', '#######', '..###..', '..###..', '..###..', '..###..', '..###..', '..###..', '..###..'],
  H: ['###.###', '###.###', '###.###', '#######', '#######', '###.###', '###.###', '###.###', '###.###'],
  E: ['#######', '#######', '###....', '#####..', '#####..', '###....', '###....', '#######', '#######'],
  O: ['.#####.', '#######', '###.###', '###.###', '###.###', '###.###', '###.###', '#######', '.#####.'],
  M: ['##...##', '###.###', '#######', '#######', '##.#.##', '##.#.##', '##...##', '##...##', '##...##'],
  G: ['.#####.', '#######', '###....', '###....', '###.###', '###.###', '###.###', '#######', '.#####.'],
  A: ['..###..', '.#####.', '###.###', '###.###', '#######', '#######', '###.###', '###.###', '###.###'],
  P: ['######.', '#######', '###.###', '###.###', '######.', '###....', '###....', '###....', '###....'],
  R: ['######.', '#######', '###.###', '###.###', '######.', '#####..', '###.###', '###.###', '###.###'],
  D: ['######.', '#######', '###.###', '###.###', '###.###', '###.###', '###.###', '#######', '######.'],
  X: ['###.###', '###.###', '.#####.', '..###..', '..###..', '.#####.', '###.###', '###.###', '###.###']
};
const _wo_TINY = {
  D: ['##.', '#.#', '#.#', '#.#', '##.'], O: ['.#.', '#.#', '#.#', '#.#', '.#.'], C: ['.##', '#..', '#..', '#..', '.##'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'], W: ['#.#', '#.#', '#.#', '###', '#.#'], H: ['#.#', '#.#', '###', '#.#', '#.#']
};
function _wo_bigLine(str, s, gap, space) { // returns list of {g, x} and total width
  const out = []; let x = 0;
  for (const ch of str) { if (ch === ' ') { x += space; continue; } out.push({ g: _wo_BIG[ch], x }); x += 7 * s + gap; }
  return { list: out, w: x - gap };
}
function _wo_buildLogo() {
  const cv = _wo_cv(320, 92), c = cv.getContext('2d'), s = 3;
  const gradCol = r => ['#fff6c8', '#ffe27a', '#ffc23a', '#f09a28', '#d8701c', '#b84c18', '#8a3014', '#8a3014', '#6a2410'][r] || '#6a2410';
  const drawLine = (L, ox, oy) => {
    const lit = []; for (const e of L.list) for (let j = 0; j < 9; j++) for (let i = 0; i < 7; i++) if (e.g[j][i] === '#') lit.push([ox + e.x + i * s, oy + j * s, j, e.g, i]);
    // extrusion + outline
    for (let d = 4; d >= 1; d--) for (const p of lit) { c.fillStyle = d > 2 ? '#2a0a1c' : '#5a1a28'; c.fillRect(p[0] + d, p[1] + d, s, s); }
    for (const p of lit) { c.fillStyle = '#10050c'; c.fillRect(p[0] - 1, p[1] - 1, s + 2, s + 2); }
    for (const p of lit) { c.fillStyle = '#10050c'; c.fillRect(p[0] + 1, p[1] + 1, s + 2, s + 2); }
    for (const p of lit) {
      const g = p[3], i = p[4], j = p[2], on = (ii, jj) => ii >= 0 && ii < 7 && jj >= 0 && jj < 9 && g[jj][ii] === '#';
      for (let sy = 0; sy < s; sy++) { c.fillStyle = gradCol(Math.min(8, Math.floor(((j * s + sy) / 27) * 9))); c.fillRect(p[0], p[1] + sy, s, 1); }
      if (!on(i, j - 1)) { c.fillStyle = '#fffbe6'; c.fillRect(p[0], p[1], s, 1); }
      if (!on(i - 1, j)) { c.fillStyle = '#fff0a8'; c.fillRect(p[0], p[1], 1, s); }
      if (!on(i, j + 1)) { c.fillStyle = '#7a2810'; c.fillRect(p[0], p[1] + s - 1, s, 1); }
      if (!on(i + 1, j)) { c.fillStyle = '#9a3a14'; c.fillRect(p[0] + s - 1, p[1], 1, s); }
    }
  };
  const l1 = _wo_bigLine('THE OMEGA', s, 3, 14), l2 = _wo_bigLine('PARADOX', s, 3, 14);
  const y1 = 14, y2 = y1 + 9 * s + 4;
  drawLine(l1, Math.round(160 - l1.w / 2) - 2, y1); drawLine(l2, Math.round(160 - l2.w / 2) - 2, y2);
  // tiny "DOCTOR WHO" on top, own 3x5 glyphs at scale 2
  const str = 'DOCTOR WHO'; let tw = 0; for (const ch of str) tw += ch === ' ' ? 6 : 8; tw -= 2;
  let x = Math.round(160 - tw / 2); const ty = 1;
  const items = []; for (const ch of str) { if (ch === ' ') { x += 6; continue; } items.push([ch, x]); x += 8; }
  for (const [ch, ox] of items) { const gl = _wo_TINY[ch]; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (gl[j][i] === '#') { c.fillStyle = '#10050c'; c.fillRect(ox + i * 2 - 1, ty + j * 2 - 1, 4, 4); } }
  for (const [ch, ox] of items) { const gl = _wo_TINY[ch]; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (gl[j][i] === '#') { c.fillStyle = j < 2 ? '#ffffff' : '#9ad8ff'; c.fillRect(ox + i * 2, ty + j * 2, 2, 2); c.fillStyle = '#3a78d8'; c.fillRect(ox + i * 2, ty + j * 2 + 1, 2, 1); } }
  // flanking rules
  px(c, Math.round(160 - tw / 2) - 34, ty + 4, 26, 1, '#9ad8ff'); px(c, Math.round(160 - tw / 2) - 34, ty + 6, 18, 1, '#3a78d8');
  px(c, Math.round(160 + tw / 2) + 8, ty + 4, 26, 1, '#9ad8ff'); px(c, Math.round(160 + tw / 2) + 16, ty + 6, 18, 1, '#3a78d8');
  // underline flourish
  const uy = y2 + 9 * s + 6; px(c, 160 - 66, uy, 132, 1, '#ffc23a'); px(c, 160 - 50, uy + 1, 100, 1, '#b84c18'); px(c, 158, uy - 1, 4, 3, '#fff6c8');
  return cv;
}
let _wo_LOGO = null, _wo_LTMP = null;
function drawLogo(c, x, y, t) {
  try {
    if (!_wo_LOGO) { _wo_LOGO = _wo_buildLogo(); _wo_LTMP = _wo_cv(320, 92); }
    t = t || 0; x = Math.round(x); y = Math.round(y);
    const tc = _wo_LTMP.getContext('2d'); tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, 320, 92); tc.drawImage(_wo_LOGO, 0, 0);
    // travelling shine (clipped to lettering by source-atop)
    tc.globalCompositeOperation = 'source-atop';
    const sx = ((t * 70) % 520) - 100; tc.globalAlpha = .55; tc.fillStyle = '#fff';
    for (let j = 0; j < 92; j += 2) tc.fillRect(Math.round(sx - j * .6), j, 10, 2);
    tc.globalAlpha = .25 + .15 * Math.sin(t * 3); tc.fillStyle = '#ffe27a'; tc.fillRect(0, 14 + 27 - 3, 320, 2);
    tc.globalAlpha = 1; tc.globalCompositeOperation = 'source-over';
    c.drawImage(_wo_LTMP, x - 160, y);
    _wo_glow(c, x, y + 36, 70, '#ff9a30', .08 + .04 * Math.sin(t * 2));
    for (let i = 0; i < 4; i++) { const u = (t * .7 + i * .25) % 1, sxx = x - 90 + ((i * 53 + 17) % 180), syy = y + 14 + ((i * 29) % 56); if (u < .3) _wo_sparkle(c, sxx, syy, '#fff', Math.sin(u / .3 * 3.14) * .9); }
  } catch (e) { }
}
