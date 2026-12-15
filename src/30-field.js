// ============================================================
// FIELD (30-field.js): exploration scene, cutscene API (F), UI screens, battle wrapper
// ============================================================
const _FD_TERRAIN = '#.,_o~v=w';
const _FD_DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const _FD_JT = 0.42, _FD_SPD = { s2: 74, s3: 64 };
const _fd_tmp = document.createElement('canvas'); _fd_tmp.width = _fd_tmp.height = 128;
const _fd_tcx = _fd_tmp.getContext('2d'); _fd_tcx.imageSmoothingEnabled = false;

function _fd_actor(id) {
  return { id, x: 0, y: 0, z: 0, jt: -1, dir: 'down', animT: 0, mv: 0, run: false, alpha: 1, inv: 0, hurtT: 0, fall: -1, safe: null, safeT: 0, landT: 0, jbuf: 0, forceAnim: null, forceT: 0, emote: null, spin: 0, kx: 0, ky: 0, kt: 0, manual: 0, pitT: 0, skillCd: 0 };
}

const F = {
  map: null, name: null, mw: 0, mh: 0, grid: null, ents: [], tileCv: null, tileCx: null, phaseMap: {}, solids: [],
  A: { s2: _fd_actor('s2'), s3: _fd_actor('s3') },
  together: true, split: false, waiter: null, trail: [],
  camX: 0, camY: 0, camLock: null, camPan: null,
  cs: null, queue: [], partyVis: true, hud: true,
  parts: new Particles(), fx: [], banner: null, swirl: null, menu: null, time: 0, mapT: 0, grace: 0, prompt: null, exitCd: 0, spawnN: 0,

  isLocked() { return !!this.cs || this.queue.length > 0 || Dlg.active || !!this.swirl; },

  // ---- map loading ----
  enter(name, tx, ty, dir) {
    try { _fd_enter(name, tx, ty, dir); F.wantSave = true; } catch (e) { console.error(e); }
  },
  *goto(name, tx, ty, dir) {
    yield* fadeOut(.35);
    F.enter(name, tx, ty, dir);
    yield* fadeIn(.4);
  },

  // ---- cutscene runner ----
  run(script) {
    const gen = _fd_gen(script);
    if (!gen) return;
    this.queue.push(new Co(gen));
  },

  // ---- references ----
  get(id) { return _fd_ref(id); },
  set(id, props) {
    if (!props) return;
    const a = _fd_ref(id);
    if (!a) return;
    if (a.type !== undefined && a.def) {
      for (const e of F.ents) if (e.id === id || e.baseId === id) _fd_setEnt(e, props);
    } else Object.assign(a, props);
  },
  spawn(def) {
    if (!def) return null;
    const type = def.t || def.type;
    const id = def.id || ('spawn' + (++this.spawnN));
    const tx = Math.floor(def.x || 0), ty = Math.floor(def.y || 0);
    const e = _fd_mkEnt(def, tx, ty, id, id);
    const mover = type === 'npc' || type === 'foe';
    e.x = (def.x || 0) * 16 + 8; e.y = (def.y || 0) * 16 + (mover ? 14 : 16);
    if (type === 'foe') { e.hx = e.x; e.hy = e.y; }
    this.ents.push(e);
    return e;
  },
  remove(id) {
    for (let i = this.ents.length - 1; i >= 0; i--) { const e = this.ents[i]; if (e.id === id || e.baseId === id) this.ents.splice(i, 1); }
  },
  *tween(id, prop, to, time) {
    const e = _fd_ref(id); if (!e) return;
    const from = typeof e[prop] === 'number' ? e[prop] : (prop === 'alpha' ? 1 : 0);
    let t = 0; time = Math.max(.001, time || .5);
    yield dt => { t += dt; e[prop] = lerp(from, to, clamp(t / time, 0, 1)); return t >= time; };
    e[prop] = to;
  },

  // ---- actors ----
  *walk(ref, tx, ty, speed) { yield* F.walkTo(ref, tx * 16 + 8, ty * 16 + 14, speed); },
  *walkTo(ref, x, y, speed) {
    const a = _fd_ref(ref); if (!a) return;
    const isActor = a.id === 's2' || a.id === 's3';
    let sp = speed || (isActor ? _FD_SPD[a.id] : 44);
    if (speed && speed <= 4) sp = (isActor ? _FD_SPD[a.id] : 44) * speed;
    const follower = isActor && F.together && a.id !== S.lead;
    if (follower) a.manual++;
    yield dt => {
      const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy);
      if (d <= .6) { a.x = x; a.y = y; return true; }
      const st = Math.min(d, sp * dt);
      a.x += dx / d * st; a.y += dy / d * st;
      a.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      a.mv = .1; a.run = sp > 95;
      return false;
    };
    if (follower) { a.manual = Math.max(0, a.manual - 1); if (a.manual === 0) _fd_trailReset(a); }
  },
  face(ref, dir) {
    const a = _fd_ref(ref); if (!a) return;
    if (_FD_DIRV[dir]) { a.dir = dir; return; }
    const b = _fd_ref(dir); if (b) a.dir = _fd_dirTo(a, b);
  },
  anim(ref, anim, dur) {
    const a = _fd_ref(ref); if (!a) return;
    a.forceAnim = anim || null; a.animT = 0;
    a.forceT = anim ? (dur === undefined ? 1.2 : (dur <= 0 ? 1e9 : dur)) : 0;
  },
  emote(ref, ch) { const a = _fd_ref(ref); if (a) a.emote = { ch: String(ch || '!'), t: 1.2, t0: 1.2 }; },

  // ---- camera ----
  cam(tx, ty) { this.camLock = { x: tx * 16 + 8, y: ty * 16 + 8 }; this.camPan = null; },
  camFollow() { this.camLock = null; this.camPan = null; },
  *pan(tx, ty, time) {
    const x1 = tx * 16 + 8, y1 = ty * 16 + 8, x0 = F.camX + W / 2, y0 = F.camY + H / 2;
    time = Math.max(.01, time || 1); let t = 0;
    this.camPan = true; this.camLock = { x: x0, y: y0 };
    yield dt => { t += dt; const k = ease(clamp(t / time, 0, 1)); F.camLock = { x: lerp(x0, x1, k), y: lerp(y0, y1, k) }; return t >= time; };
    this.camLock = { x: x1, y: y1 }; this.camPan = null;
  },
  shakeMap(m, t) { Fx.shake(m, t); },

  // ---- party ----
  join(tx, ty) {
    const a = F.A.s2; S.party.s2.joined = true;
    a.x = tx * 16 + 8; a.y = ty * 16 + 14; a.z = 0; a.jt = -1; a.fall = -1; a.alpha = 1;
    if (S.lead === 's2') S.lead = 's3';
    F.together = true; F.split = false; F.waiter = null;
    _fd_trailReset(a);
    _fd_sparkle(a.x, a.y - 8);
    Sfx('switch');
  },
  setLead(id) {
    if (id !== 's2' && id !== 's3') return;
    if (id === 's2' && !S.party.s2.joined) return;
    S.lead = id;
    if (F.together) _fd_trailReset(F.A[id === 's2' ? 's3' : 's2']);
  },
  flag(name, v) { S.flags[name] = v === undefined ? true : v; _fd_updateDoors(true); },
  has(name) { return !!S.flags[name]; },
  heal() {
    for (const id of ['s2', 's3']) { const p = S.party[id]; p.hp = p.maxhp; p.sp = p.maxsp; }
    _fd_sparkle(F.A[S.lead].x, F.A[S.lead].y - 10);
  },
  party(v) { this.partyVis = v !== false; }
};

function _fd_gen(script) {
  try {
    let f = script;
    if (typeof f === 'string') f = (typeof STORY !== 'undefined' && STORY) ? STORY[f] : null;
    if (typeof f === 'function') f = f();
    if (f && typeof f.next === 'function') return f;
  } catch (e) { console.error(e); }
  return null;
}
function _fd_ref(ref) {
  if (ref === 'lead') return F.A[S.lead];
  if (ref === 'follow') return F.A[S.lead === 's2' ? 's3' : 's2'];
  if (ref === 's2' || ref === 's3') return F.A[ref];
  if (ref && typeof ref === 'object') return ref;
  for (const e of F.ents) if (e.id === ref || e.baseId === ref) return e;
  return null;
}
function _fd_setEnt(e, props) {
  Object.assign(e, props);
  if ('tx' in props || 'ty' in props) {
    const mover = e.type === 'npc' || e.type === 'foe';
    if ('tx' in props) e.x = props.tx * 16 + 8;
    if ('ty' in props) e.y = props.ty * 16 + (mover ? 14 : 16);
  }
  if ('open' in props) e.forceOpen = props.open;
}
function _fd_dirTo(a, b) {
  const dx = b.x - a.x, dy = (b.y - (b.type && b.type !== 'npc' && b.type !== 'foe' ? 8 : 0)) - a.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
}
function _fd_sparkle(x, y) { F.parts.burst(x, y, 12, ['#fff6b0', '#a8e0ff', '#ffffff', '#ffd77a'], 60, { life: .6, glow: true }); }
function _fd_tileOf(a) { return { tx: Math.floor(a.x / 16), ty: Math.floor((a.y - 3) / 16) }; }
function _fd_syncS() {
  const L = F.A[S.lead]; if (!L) return;
  S.x = Math.floor(L.x / 16); S.y = Math.floor((L.y - 3) / 16);
  S.area = F.name || S.area;
}

// ---------- terrain queries ----------
function _fd_ch(tx, ty) { if (!F.grid || tx < 0 || ty < 0 || tx >= F.mw || ty >= F.mh) return '#'; return F.grid[ty][tx]; }
function _fd_phaseVoid(e) { const p = e.def.period || 2, o = e.def.offset || 0; return Math.floor((F.mapT + o) / p) % 2 === 1; }
function _fd_phaseWarn(e) { const p = e.def.period || 2, o = e.def.offset || 0, ph = (F.mapT + o) % (2 * p); return ph < p && p - ph < .4; }
function _fd_eff(tx, ty) {
  const c = _fd_ch(tx, ty);
  const p = F.phaseMap[ty * F.mw + tx];
  if (p) return _fd_phaseVoid(p) ? 'o' : '.';
  return c;
}
function _fd_solidTile(tx, ty, who) {
  const c = _fd_eff(tx, ty);
  if (c === '#' || c === '=' || c === 'w') return true;
  if (c === 'v') return who === 's3' || who === 'foe' || who === 'npc';
  if (who === 'foe' || who === 'npc') return c === 'o' || c === '~';
  return false;
}
function _fd_blocked(x, y, who, self) {
  const x0 = x - 5, x1 = x + 5, y0 = y - 6, y1 = y;
  const ax = Math.floor(x0 / 16), bx = Math.floor((x1 - .01) / 16), ay = Math.floor(y0 / 16), by = Math.floor((y1 - .01) / 16);
  for (let ty = ay; ty <= by; ty++) for (let tx = ax; tx <= bx; tx++) if (_fd_solidTile(tx, ty, who)) return true;
  const s = F.solids;
  for (let i = 0; i < s.length; i++) { const r = s[i]; if (r.e !== self && x0 < r.x1 && x1 > r.x0 && y0 < r.y1 && y1 > r.y0) return true; }
  return false;
}
function _fd_move(a, dx, dy) {
  const who = a.type === 'foe' ? 'foe' : (a.type === 'npc' ? 'npc' : a.id);
  const stuck = _fd_blocked(a.x, a.y, who, a);
  const lim = (v, hi) => clamp(v, 6, hi - 6);
  if (dx) {
    const n = Math.max(1, Math.ceil(Math.abs(dx) / 2)), sx = dx / n;
    for (let i = 0; i < n; i++) {
      if (stuck || !_fd_blocked(a.x + sx, a.y, who, a)) a.x = lim(a.x + sx, F.mw * 16);
      else { let nud = 0; for (let k = 1; k <= 4 && !nud; k++) { if (!_fd_blocked(a.x + sx, a.y - k, who, a)) nud = -1; else if (!_fd_blocked(a.x + sx, a.y + k, who, a)) nud = 1; } if (nud) a.y += nud * Math.min(1, Math.abs(sx) * 2); else break; }
    }
  }
  if (dy) {
    const n = Math.max(1, Math.ceil(Math.abs(dy) / 2)), sy = dy / n;
    for (let i = 0; i < n; i++) {
      if (stuck || !_fd_blocked(a.x, a.y + sy, who, a)) a.y = lim(a.y + sy, F.mh * 16 + 6);
      else { let nud = 0; for (let k = 1; k <= 4 && !nud; k++) { if (!_fd_blocked(a.x - k, a.y + sy, who, a)) nud = -1; else if (!_fd_blocked(a.x + k, a.y + sy, who, a)) nud = 1; } if (nud) a.x += nud * Math.min(1, Math.abs(sy) * 2); else break; }
    }
  }
}

// ---------- entities ----------
function _fd_present(e) {
  const d = e.def, t = e.type;
  if (t === 'door' || t === 'exit' || t === 'trig' || t === 'cage') return true;
  if (d.need && !S.flags[d.need]) return false;
  if (d.hide && S.flags[d.hide]) return false;
  return true;
}
function _fd_caged(e) { return e.type === 'cage' && !(e.def.need && S.flags[e.def.need]); }
function _fd_doorCond(e) {
  const d = e.def;
  if (d.needAll && d.needAll.length) return d.needAll.every(f => !!S.flags[f]);
  if (d.need) return !!S.flags[d.need];
  return false;
}
function _fd_mkEnt(def, tx, ty, id, baseId) {
  const type = def.t || def.type;
  const mover = type === 'npc' || type === 'foe';
  const e = { id, baseId: baseId || id, def, type, tx, ty, x: tx * 16 + 8, y: ty * 16 + (mover ? 14 : 16), alpha: 1, dir: def.dir || 'down', tm: rnd(0, 6), emote: null, forceAnim: null, forceT: 0, animT: 0, mv: 0 };
  if (type === 'foe') { e.hx = e.x; e.hy = e.y; e.lure = 0; e.lx = 0; e.ly = 0; e.roamT = rnd(.3, 2); e.rx = e.x; e.ry = e.y; e.fd = -1; e.dance = 0; }
  else if (type === 'door') e.open = false;
  else if (type === 'console' || type === 'mech') e.on = def.sets ? !!S.flags[def.sets] : !!S.taken[id];
  else if (type === 'plate') { e.pressed = false; e.latched = !!(def.latch && def.sets && S.flags[def.sets]); }
  else if (type === 'cube') { e.used = !!S.taken[id]; e.bump = 0; }
  else if (type === 'chest') e.open = !!S.taken[id];
  else if (type === 'beacon') e.used = false;
  else if (type === 'screen') e.on = true;
  else if (type === 'cage') e.freed = false;
  else if (type === 'npc') { e.hx = e.x; e.hy = e.y; e.wT = rnd(1, 3); e.wx = 0; e.wy = 0; e.wL = 0; }
  return e;
}
function _fd_entSolid(e) {
  if (!_fd_present(e)) return null;
  const t = e.type;
  if (t === 'npc') return { e, x0: e.x - 5, y0: e.y - 6, x1: e.x + 5, y1: e.y };
  if (t === 'cage') return { e, x0: e.tx * 16, y0: e.ty * 16, x1: e.tx * 16 + 16, y1: e.ty * 16 + 16 };
  if (t === 'door' ? !e.open : (t === 'console' || t === 'mech' || t === 'chest' || t === 'beacon' || t === 'rock' || t === 'screen' || (t === 'prop' && e.def.solid))) return { e, x0: e.tx * 16, y0: e.ty * 16, x1: e.tx * 16 + 16, y1: e.ty * 16 + 16 };
  return null;
}
function _fd_buildSolids() {
  const s = F.solids; s.length = 0;
  for (const e of F.ents) { const r = _fd_entSolid(e); if (r) s.push(r); }
}
function _fd_updateDoors(silent) {
  for (const e of F.ents) {
    if (e.type !== 'door') continue;
    const op = e.forceOpen === undefined ? _fd_doorCond(e) : !!e.forceOpen;
    if (e.open !== op) {
      if (!silent && e.seen) { Sfx('door'); const c = F.A[S.lead]; if (c && dist(e.x, e.y, c.x, c.y) < 200) _fd_sparkle(e.x, e.y - 8); }
      e.open = op;
    }
    e.seen = true;
  }
}
function _fd_syncPlates() {
  const groups = {}; let any = false;
  for (const e of F.ents) {
    if (e.type !== 'plate' || !e.def.sets) continue;
    let pr = false;
    for (const id of ['s2', 's3']) {
      const a = F.A[id]; if (id === 's2' && !S.party.s2.joined) continue;
      if (a.z < 4 && a.fall < 0 && Math.floor(a.x / 16) === e.tx && Math.floor((a.y - 3) / 16) === e.ty) pr = true;
    }
    e.pressed = pr; if (pr && e.def.latch) e.latched = true;
    groups[e.def.sets] = !!(groups[e.def.sets] || pr || e.latched);
    any = true;
  }
  if (!any) return;
  for (const k in groups) if (!!S.flags[k] !== groups[k]) { S.flags[k] = groups[k]; Sfx('plate'); }
}
function _fd_onPlate(a) {
  const tx = Math.floor(a.x / 16), ty = Math.floor((a.y - 3) / 16);
  for (const e of F.ents) if (e.type === 'plate' && e.tx === tx && e.ty === ty && _fd_present(e)) return e;
  return null;
}

// ---------- map building ----------
function _fd_enter(name, tx, ty, dir) {
  if (typeof MAPS === 'undefined' || !MAPS || !MAPS[name]) { toast('Unknown area: ' + name); return; }
  const m = MAPS[name];
  const rows = Array.isArray(m.tiles) ? m.tiles : ['#'];
  F.name = name; F.map = m; S.area = name;
  F.mh = rows.length; F.mw = 1; for (const r of rows) F.mw = Math.max(F.mw, String(r).length);
  F.grid = []; F.ents = []; F.phaseMap = {}; F.solids = [];
  const legend = m.legend || {}, cnt = {}, groups = {};
  const uid = (base) => { const n = cnt[base] || 0; cnt[base] = n + 1; return n === 0 ? base : base + '_' + n; };
  for (let y = 0; y < F.mh; y++) {
    const row = String(rows[y]), line = [];
    for (let x = 0; x < F.mw; x++) {
      let ch = x < row.length ? row[x] : '#';
      if (_FD_TERRAIN.indexOf(ch) >= 0) { line.push(ch); continue; }
      if (ch === ' ') { line.push('#'); continue; }
      const def = legend[ch];
      if (!def || typeof def !== 'object') { line.push('.'); continue; }
      const type = def.t || def.type;
      const base = def.id || (name + '_' + ch);
      line.push(def.floor || (type === 'hidden' ? '#' : '.'));
      F.grid[y] = line; // allow nb lookups later
      if (type === 'trig') {
        const gk = ch + '|' + (def.w || '') + (def.h || '');
        if (!def.w && !def.h) { if (!groups[ch]) groups[ch] = { def, base, x0: x, y0: y, x1: x, y1: y }; const gr = groups[ch]; gr.x0 = Math.min(gr.x0, x); gr.y0 = Math.min(gr.y0, y); gr.x1 = Math.max(gr.x1, x); gr.y1 = Math.max(gr.y1, y); continue; }
        const id = uid(base); if (!S.taken[id]) { const e = _fd_mkEnt(def, x, y, id, base); e.rw = def.w || 1; e.rh = def.h || 1; F.ents.push(e); }
        continue;
      }
      const id = uid(base);
      if (type === 'hidden') { if (S.taken[id]) line[x] = def.floor2 || '.'; else { const e = _fd_mkEnt(def, x, y, id, base); F.ents.push(e); } continue; }
      if ((type === 'shard' || type === 'file' || type === 'rock') && S.taken[id]) continue;
      if (type === 'foe' && S.beaten[id]) continue;
      if (type === 'phase') { const e = _fd_mkEnt(def, x, y, id, base); F.ents.push(e); F.phaseMap[y * F.mw + x] = e; continue; }
      if (type === 'door' || type === 'exit' || type === 'npc' || type === 'foe' || type === 'console' || type === 'mech' || type === 'plate' || type === 'rock' || type === 'cube' || type === 'shard' || type === 'file' || type === 'chest' || type === 'screen' || type === 'beacon' || type === 'prop' || type === 'cage') {
        F.ents.push(_fd_mkEnt(def, x, y, id, base));
      }
    }
    F.grid[y] = line;
  }
  for (const ch in groups) {
    const gr = groups[ch], id = uid(gr.base);
    if (S.taken[id]) continue;
    const e = _fd_mkEnt(gr.def, gr.x0, gr.y0, id, gr.base); e.rw = gr.x1 - gr.x0 + 1; e.rh = gr.y1 - gr.y0 + 1; F.ents.push(e);
  }
  _fd_prerender();
  // party placement
  const st = m.start || [2, 2];
  if (typeof tx !== 'number' || typeof ty !== 'number' || isNaN(tx) || isNaN(ty)) { tx = st[0]; ty = st[1]; }
  if (S.lead === 's2' && !S.party.s2.joined) S.lead = 's3';
  dir = _FD_DIRV[dir] ? dir : 'down';
  for (const id of ['s2', 's3']) {
    const a = F.A[id]; a.x = tx * 16 + 8; a.y = ty * 16 + 14; a.z = 0; a.jt = -1; a.fall = -1; a.dir = dir; a.inv = 0; a.kt = 0; a.manual = 0; a.alpha = 1;
    a.forceAnim = null; a.forceT = 0; a.emote = null; a.spin = 0; a.safe = { x: a.x, y: a.y }; a.pitT = 0; a.jbuf = 0; a.mv = 0;
  }
  const v = _FD_DIRV[dir], F2 = F.A[S.lead === 's2' ? 's3' : 's2'];
  _fd_buildSolids();
  for (const o of [[-v[0], -v[1]], [0, 1], [0, -1], [-1, 0], [1, 0]]) {
    const bx = F2.x + o[0] * 16, by = F2.y + o[1] * 16;
    if (!_fd_blocked(bx, by, F2.id)) { F2.x = bx; F2.y = by; break; }
  }
  F.together = true; F.split = false; F.waiter = null;
  _fd_trailReset(F2);
  F.mapT = 0; F.time = F.time || 0; F.fx = []; F.parts.list.length = 0; F.swirl = null; F.menu = null; F.prompt = null; F.grace = .6; F.exitCd = 1;
  F.camLock = null; F.camPan = null;
  _fd_updateDoors(true);
  _fd_snapCam();
  F.banner = { t: 0, text: m.name || name };
  if (scene === CardScene && Fx.fade < .5) { Fx.fade = 1; F.autoFade = .7; }
  _fd_syncS();
  Music(m.music);
  setScene(FieldScene);
  if (m.onEnter) F.run(m.onEnter);
}
function _fd_prerender() {
  const c2 = document.createElement('canvas'); c2.width = F.mw * 16; c2.height = F.mh * 16;
  F.tileCv = c2; F.tileCx = c2.getContext('2d'); F.tileCx.imageSmoothingEnabled = false;
  for (let y = 0; y < F.mh; y++) for (let x = 0; x < F.mw; x++) _fd_drawTileTo(x, y);
}
function _fd_drawTileTo(tx, ty) {
  if (tx < 0 || ty < 0 || tx >= F.mw || ty >= F.mh || F.phaseMap[ty * F.mw + tx]) return;
  try { drawTile(F.tileCx, F.map.area || F.name, F.grid[ty][tx], tx * 16, ty * 16, (dx, dy) => _fd_ch(tx + dx, ty + dy)); } catch (e) { }
}
function _fd_redrawTile(tx, ty) {
  for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) {
    if (x < 0 || y < 0 || x >= F.mw || y >= F.mh) continue;
    F.tileCx.clearRect(x * 16, y * 16, 16, 16); _fd_drawTileTo(x, y);
  }
}

// ---------- trail ----------
function _fd_trailReset(follower) {
  const L = F.A[S.lead];
  F.trail = [{ x: follower.x, y: follower.y, z: follower.z || 0 }];
  if (L) F.trail.push({ x: L.x, y: L.y, z: L.z });
}
function _fd_trailPush(L) {
  const t = F.trail, last = t[t.length - 1];
  if (!last || Math.abs(L.x - last.x) + Math.abs(L.y - last.y) >= 1.5 || Math.abs(L.z - last.z) > 1) {
    t.push({ x: L.x, y: L.y, z: L.z }); if (t.length > 120) t.shift();
  }
}
function _fd_trailTarget(L, D) {
  const t = F.trail; let px = L.x, py = L.y, pz = L.z, rem = D;
  for (let i = t.length - 1; i >= 0; i--) {
    const p = t[i], d = Math.hypot(px - p.x, py - p.y);
    if (d >= rem && d > 0) { const k = rem / d; return { x: px + (p.x - px) * k, y: py + (p.y - py) * k, z: pz + (p.z - pz) * k }; }
    rem -= d; px = p.x; py = p.y; pz = p.z;
  }
  return { x: px, y: py, z: pz };
}

// ---------- cutscene tick ----------
function _fd_tickCs(dt) {
  let guard = 0;
  while (guard++ < 8) {
    if (!F.cs) { if (!F.queue.length) return; F.cs = F.queue.shift(); }
    F.cs.update(dt); dt = 0;
    if (F.cs && F.cs.done) {
      F.cs = null; F.wantSave = true;
      if (!F.queue.length) { F.camFollow(); F.partyVis = true; return; }
    } else return;
  }
}

// ---------- party physics ----------
function _fd_timers(a, dt) {
  a.animT += dt;
  if (a.inv > 0) a.inv -= dt;
  if (a.hurtT > 0) a.hurtT -= dt;
  if (a.landT > 0) a.landT -= dt;
  if (a.mv > 0) a.mv -= dt;
  if (a.skillCd > 0) a.skillCd -= dt;
  if (a.spin > 0) a.spin -= dt;
  if (a.forceT > 0) { a.forceT -= dt; if (a.forceT <= 0) a.forceAnim = null; }
  if (a.emote) { a.emote.t -= dt; if (a.emote.t <= 0) a.emote = null; }
}
function _fd_jumpPhys(a, dt) {
  if (a.fall >= 0) { a.fall += dt; if (a.fall >= .55) _fd_respawn(a); return; }
  if (a.jt >= 0) {
    a.jt += dt; const u = a.jt / _FD_JT;
    if (u >= 1) { a.jt = -1; a.z = 0; a.landT = .12; if (a.id === S.lead) Sfx('land'); _fd_dust(a); }
    else a.z = 64 * u * (1 - u);
  }
  if (a.kt > 0) { a.kt -= dt; _fd_move(a, a.kx * dt, a.ky * dt); }
}
function _fd_dust(a) { F.parts.burst(a.x, a.y - 1, 4, ['#cfc6b0', '#9a9080'], 22, { life: .3, g: 0 }); }
function _fd_startJump(a) {
  if (a.jt >= 0 || a.fall >= 0) return false;
  a.jt = 0; a.z = 0; a.pitT = 0; a.landT = 0; a.jbuf = 0; Sfx('jump'); return true;
}
function _fd_pitAt(x, y) { return _fd_eff(Math.floor(x / 16), Math.floor(y / 16)) === 'o'; }
function _fd_overPit(a) { return _fd_pitAt(a.x, a.y - 2) && _fd_pitAt(a.x - 3, a.y - 2) && _fd_pitAt(a.x + 3, a.y - 2); }
function _fd_safeAt(a) {
  const pts = [[0, -2], [-5, -1], [5, -1], [-5, -6], [5, -6]];
  for (const p of pts) {
    const tx = Math.floor((a.x + p[0]) / 16), ty = Math.floor((a.y + p[1]) / 16), c = _fd_ch(tx, ty);
    if (c === 'o' || c === '~' || c === '#' || c === '=' || c === 'w' || F.phaseMap[ty * F.mw + tx]) return false;
  }
  return !_fd_blocked(a.x, a.y, a.id, a);
}
function _fd_hurt(id, n) { const p = S.party[id]; if (p && p.hp > 1) p.hp = Math.max(1, p.hp - n); }
function _fd_hazards(a, dt, isFollower) {
  if (F.cs || a.fall >= 0 || a.jt >= 0 && a.z > 4) { a.pitT = 0; return; }
  if (a.jt < 0 && !isFollower) {
    if (_fd_overPit(a)) { a.pitT += dt; if (a.pitT > .06) { a.fall = 0; a.pitT = 0; Sfx('fall'); a.jbuf = 0; return; } }
    else a.pitT = 0;
    if (a.inv <= 0 && _fd_eff(Math.floor(a.x / 16), Math.floor((a.y - 3) / 16)) === '~') {
      _fd_hurt(a.id, 3); a.inv = 1; a.hurtT = .35; Sfx('hurt'); Fx.shake(2, .15); Fx.flash('#ff6a3a', .12);
      const v = _FD_DIRV[a.dir] || [0, 1]; a.kx = -v[0] * 120; a.ky = -v[1] * 120; a.kt = .12;
      F.parts.burst(a.x, a.y - 6, 8, ['#ffb04a', '#ff6a3a', '#fff'], 70, { life: .4 });
    }
    a.safeT += dt;
    if (a.safeT > .12 && a.kt <= 0 && _fd_safeAt(a)) { a.safeT = 0; a.safe = { x: a.x, y: a.y }; }
  }
}
function _fd_respawn(a) {
  _fd_hurt(a.id, 2);
  let sp = a.safe || { x: a.x, y: a.y };
  const tcx = Math.floor(sp.x / 16) * 16 + 8, tcy = Math.floor((sp.y - 3) / 16) * 16 + 14;
  const t = { x: tcx, y: tcy, id: a.id };
  if (!_fd_blocked(tcx, tcy, a.id, a) && _fd_safeAt({ x: tcx, y: tcy, id: a.id })) sp = t;
  a.x = sp.x; a.y = sp.y; a.z = 0; a.jt = -1; a.fall = -1; a.inv = 1.2; a.hurtT = .4; a.kt = 0; a.pitT = 0;
  _fd_sparkle(a.x, a.y - 8);
  if (F.together && a.id === S.lead) {
    const o = F.A[a.id === 's2' ? 's3' : 's2']; o.x = a.x; o.y = a.y; o.z = 0; _fd_trailReset(o);
  }
}

// ---------- leader control ----------
function _fd_control(L, dt) {
  const d = In.dir(); let vx = d.x, vy = d.y;
  if (vx && vy) { vx *= .7071; vy *= .7071; }
  if (vx || vy) {
    const run = In.running(), sp = _FD_SPD[L.id] * (run ? 1.65 : 1);
    if (d.x && !d.y) L.dir = d.x < 0 ? 'left' : 'right';
    else if (d.y && !d.x) L.dir = d.y < 0 ? 'up' : 'down';
    else { const c = _FD_DIRV[L.dir] || [0, 0]; if (!((c[0] && c[0] === d.x) || (c[1] && c[1] === d.y))) L.dir = d.x < 0 ? 'left' : 'right'; }
    const ox = L.x, oy = L.y;
    _fd_move(L, vx * sp * dt, vy * sp * dt);
    if (L.x !== ox || L.y !== oy) { L.mv = .1; L.run = run; }
  }
  if (L.jbuf > 0) { L.jbuf -= dt; if (L.jt < 0 && L.fall < 0) _fd_startJump(L); }
}

// ---------- follower ----------
function _fd_follow(O, L, dt) {
  if (O.manual > 0) return;
  const tg = _fd_trailTarget(L, 16);
  const ttx = Math.floor(tg.x / 16), tty = Math.floor((tg.y - 3) / 16);
  if (_fd_eff(ttx, tty) === 'v' && O.id === 's3' && !F.cs && !Dlg.active) {
    F.together = false; F.split = true; F.waiter = O.id; O.mv = 0; O.z = 0;
    _fd_bubble(O, "Too narrow for me!", 1.8); F.swapHint = 3; Sfx('bump');
    return;
  }
  const dx = tg.x - O.x, dy = tg.y - O.y, d = Math.hypot(dx, dy);
  if (d > 48) { _fd_sparkle(O.x, O.y - 8); O.x = tg.x; O.y = tg.y; _fd_sparkle(O.x, O.y - 8); }
  else if (d > .01) {
    const st = Math.min(d, 170 * dt); O.x += dx / d * st; O.y += dy / d * st;
    if (d > .35) { O.mv = .1; O.run = d > 3.2 || L.run; O.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); }
  }
  O.z = tg.z; O.jt = -1; O.fall = -1;
}

function _fd_rejoinCheck() {
  const L = F.A[S.lead], W2 = F.A[F.waiter];
  if (!W2 || L.fall >= 0 || W2.fall >= 0 || L.z > 2 || W2.z > 2) return;
  if (dist(L.x, L.y, W2.x, W2.y) >= 12 || _fd_onPlate(W2)) return;
  const lt = _fd_tileOf(L), wt = _fd_tileOf(W2);
  if (_fd_solidTile(lt.tx, lt.ty, W2.id) || _fd_solidTile(wt.tx, wt.ty, L.id)) return;
  F.together = true; F.split = false; F.waiter = null;
  _fd_trailReset(W2); Sfx('blip'); _fd_sparkle((L.x + W2.x) / 2, L.y - 8);
}

function _fd_swap() {
  if (!S.party.s2.joined) return;
  const L = F.A[S.lead], oid = S.lead === 's2' ? 's3' : 's2', O = F.A[oid];
  if (L.jt >= 0 || L.fall >= 0 || O.fall >= 0 || O.jt >= 0 || L.manual > 0) return;
  Sfx('switch');
  if (F.together) {
    if (_fd_onPlate(L)) {
      F.together = false; F.split = true; F.waiter = L.id; S.lead = oid; L.mv = 0;
      _fd_sparkle(O.x, O.y - 10); F.swapHint = 0;
      return;
    }
    const x = L.x, y = L.y, dr = L.dir;
    L.x = O.x; L.y = O.y; O.x = x; O.y = y; L.dir = O.dir; O.dir = dr;
    S.lead = oid; L.spin = O.spin = .3;
    _fd_sparkle(L.x, L.y - 10); _fd_sparkle(O.x, O.y - 10);
    _fd_trailReset(L);
  } else {
    F.waiter = L.id; S.lead = oid; O.spin = .3; _fd_sparkle(O.x, O.y - 10); O.mv = 0;
    _fd_rejoinCheck();
  }
}

// ---------- interaction ----------
function _fd_canUse(e) {
  if (!_fd_present(e)) return null;
  const d = e.def;
  switch (e.type) {
    case 'npc': return d.talk ? 'any' : null;
    case 'screen': return d.talk ? 'any' : null;
    case 'cage': return !_fd_caged(e) && d.talk ? 'any' : null;
    case 'console': return e.on ? null : 's3';
    case 'mech': return e.on ? null : 's2';
    case 'rock': return 's3';
    case 'chest': return e.open ? null : 'any';
    case 'beacon': return 'any';
  }
  return null;
}
function _fd_probe(a) {
  const v = _FD_DIRV[a.dir] || [0, 1];
  const cx = a.x + v[0] * 9, cy = a.y - 5 + v[1] * 9;
  let best = null, bd = 1e9;
  for (const e of F.ents) {
    const use = _fd_canUse(e); if (!use && !(e.type === 'cage' && _fd_present(e) && _fd_caged(e))) continue;
    let x0, y0, x1, y1;
    if (e.type === 'npc') { x0 = e.x - 8; x1 = e.x + 8; y0 = e.y - 16; y1 = e.y + 2; }
    else { x0 = e.tx * 16 - 1; x1 = e.tx * 16 + 17; y0 = e.ty * 16 - 1; y1 = e.ty * 16 + 17; }
    if (cx - 5 < x1 && cx + 5 > x0 && cy - 5 < y1 && cy + 5 > y0) {
      const d = dist(cx, cy, (x0 + x1) / 2, (y0 + y1) / 2);
      if (d < bd) { bd = d; best = e; }
    }
  }
  return best;
}
function _fd_need(who) { return who === 's3' ? "This needs the Third Doctor's know-how." : "This needs the Second Doctor's nimble touch."; }
function _fd_button(id) {
  if (id === 's2' && !S.party.s2.joined) return;
  const a = F.A[id];
  if (S.lead === id) {
    if (a.fall >= 0) return;
    const e = a.jt < 0 ? _fd_probe(a) : null;
    if (e && _fd_interact(e, id)) return;
    if (a.jt >= 0) { a.jbuf = .1; return; }
    _fd_startJump(a);
  } else _fd_skill(id);
}
function _fd_gname(give) { const it = ITEMS[give]; return it ? it.name : String(give); }
function _fd_give(give, n) {
  n = n || 1;
  if (give === 'shard') { S.shards += n; Sfx('coin'); return n + (n > 1 ? ' Chronon Shards' : ' Chronon Shard'); }
  if (S.items[give] !== undefined) { S.items[give] += n; Sfx('item'); return (n > 1 ? n + ' x ' : '') + _fd_gname(give); }
  return null;
}
function _fd_interact(e, id) {
  const need = _fd_canUse(e), a = F.A[id], d = e.def;
  if (e.type === 'cage' && _fd_caged(e)) { _fd_bubble(a, 'Hmm... ?', 1.6); Sfx('bump'); return true; }
  if (!need) return false;
  if (need !== 'any' && need !== id) { _fd_bubble(a, id === 's2' ? '? Beyond me, old chap!' : '? Too fiddly for me!', 1.8); F.swapHint = 3; Sfx('bump'); return true; }
  switch (e.type) {
    case 'npc': case 'screen': case 'cage':
      if (e.type !== 'screen') e.dir = _fd_dirTo(e, a);
      F.run(d.talk); return true;
    case 'console': F.run(_fd_doDevice(e, id, 'console')); return true;
    case 'mech': F.run(_fd_doDevice(e, id, 'mech')); return true;
    case 'rock': F.run(_fd_doRock(e, id)); return true;
    case 'chest': F.run(_fd_doChest(e, id)); return true;
    case 'beacon': F.run(_fd_doBeacon(e, id)); return true;
  }
  return false;
}
function* _fd_doDevice(e, id, kind) {
  const a = F.A[id], d = e.def;
  a.dir = _fd_dirTo(a, e);
  F.anim(id, kind === 'mech' ? 'crawl' : 'special', .9);
  Sfx(kind); yield .55;
  if (kind === 'mech') { F.anim(id, 'special', .5); Sfx('mech'); yield .35; }
  e.on = true;
  if (d.sets) F.flag(d.sets, true); else S.taken[e.id] = true;
  Fx.flash('#bfe8ff', .15); _fd_sparkle(e.x, e.y - 10);
  yield .2;
  if (d.script) { const gen = _fd_gen(d.script); if (gen) yield* gen; }
}
function* _fd_doRock(e, id) {
  const a = F.A[id], d = e.def;
  a.dir = _fd_dirTo(a, e);
  F.anim(id, 'attack', .45); yield .25;
  Sfx('break'); Fx.shake(2, .2);
  F.parts.burst(e.x, e.y - 8, 16, d.style === 'crystal' ? ['#a8e0ff', '#fff', '#7a6bd0'] : ['#8a7a6a', '#b8a890', '#5a4a3a'], 90, { life: .6, g: 160, up: 40 });
  S.taken[e.id] = true; F.remove(e.id);
  if (d.sets) F.flag(d.sets, true);
  yield .3;
  if (d.script) { const gen = _fd_gen(d.script); if (gen) yield* gen; }
}
function* _fd_doChest(e, id) {
  const d = e.def;
  e.open = true; S.taken[e.id] = true; Sfx('door'); yield .3;
  const msg = _fd_give(d.give || 'tea', d.n || 1);
  if (msg) { _fd_sparkle(e.x, e.y - 12); toast('Found ' + msg + '!', 2.5); }
  yield .4;
  if (d.script) { const gen = _fd_gen(d.script); if (gen) yield* gen; }
}
function* _fd_doBeacon(e, id) {
  Sfx('save'); e.used = true; F.heal(); Fx.flash('#bfe8ff', .25);
  yield* say('narrator', 'The time beacon hums. Both Doctors feel completely restored.');
  const i = yield* ask('narrator', 'Save your progress?', ['Save', 'Not now']);
  if (i === 0) { _fd_syncS(); const ok = Save.write(); Sfx('save'); toast(ok ? 'Progress saved.' : 'Could not save.', 2); }
}

// ---------- field skills ----------
function _fd_skill(id) {
  const a = F.A[id]; if (a.skillCd > 0 || a.fall >= 0) return;
  a.skillCd = .8;
  if (id === 's2') {
    Sfx('recorder'); F.anim(id, 'special', .8);
    for (let i = 0; i < 6; i++) F.fx.push({ k: 'note', x: a.x + rnd(-10, 10), y: a.y - 20, vx: rnd(-14, 14), vy: rnd(-26, -14), t: -i * .1, life: .9 });
    let n = 0;
    for (const e of F.ents) if (e.type === 'foe' && _fd_present(e) && dist(e.x, e.y, a.x, a.y) < 96) { e.lure = 5; e.lx = a.x; e.ly = a.y; n++; e.exc = 1; }
  } else {
    Sfx('scan'); F.anim(id, 'special', .7);
    F.fx.push({ k: 'ring', x: a.x, y: a.y - 6, t: 0, life: .7, r: 72 });
    let found = 0;
    for (const e of F.ents) if (e.type === 'hidden' && !S.taken[e.id] && dist(e.x, e.y - 8, a.x, a.y) < 72) { _fd_reveal(e); found++; }
    let best = null, bd = 72;
    for (const e of F.ents) if ((e.type === 'console' || e.type === 'mech' || e.type === 'rock') && _fd_present(e) && !(e.on) && dist(e.x, e.y - 8, a.x, a.y) < bd) { bd = dist(e.x, e.y - 8, a.x, a.y); best = e; }
    if (best) { _fd_bubble(a, '! Aha!', 1.4); F.fx.push({ k: 'ring', x: best.x, y: best.y - 8, t: 0, life: .6, r: 14 }); }
    else if (found) _fd_bubble(a, '! A way through!', 1.6);
    else _fd_bubble(a, '...', 1);
  }
}
function _fd_reveal(e) {
  S.taken[e.id] = true; F.remove(e.id);
  F.grid[e.ty][e.tx] = e.def.floor2 || '.'; _fd_redrawTile(e.tx, e.ty);
  Sfx('confirm'); _fd_sparkle(e.x, e.y - 8); Fx.shake(1.5, .2);
}

// ---------- entity updates ----------
function _fd_updateEnts(dt, free) {
  const L = F.A[S.lead];
  for (const e of F.ents) {
    e.tm += dt; e.animT += dt;
    if (e.forceT > 0) { e.forceT -= dt; if (e.forceT <= 0) e.forceAnim = null; }
    if (e.emote) { e.emote.t -= dt; if (e.emote.t <= 0) e.emote = null; }
    if (e.bump > 0) e.bump = Math.max(0, e.bump - dt * 3);
    if ((e.type === 'console' || e.type === 'mech') && e.def.sets && !e.on && S.flags[e.def.sets]) e.on = true;
    if (e.mv > 0) e.mv -= dt;
    if (e.type === 'cage' && !e.freed && !_fd_caged(e)) { e.freed = true; Sfx('break'); F.parts.burst(e.x, e.y - 12, 16, ['#a8e0ff', '#fff', '#7a6bd0'], 80, { life: .6, glow: true }); }
    if (e.type === 'foe' && free && _fd_present(e)) _fd_foeUpdate(e, dt, L);
    else if (e.type === 'foe') { e.lure = Math.max(0, e.lure - dt); e.dance = 0; }
    if ((e.type === 'npc' || (e.type === 'cage' && e.freed)) && e.def.wander && free && !Dlg.active) _fd_wander(e, dt);
  }
}
function _fd_wander(e, dt) {
  if (e.type === 'cage') return;
  e.wT -= dt;
  if (e.wT <= 0) { e.wT = rnd(1.5, 4); const a = Math.random() * Math.PI * 2, r = rnd(0, 28); e.wx = e.hx + Math.cos(a) * r; e.wy = e.hy + Math.sin(a) * r; }
  const dx = e.wx - e.x, dy = e.wy - e.y, d = Math.hypot(dx, dy);
  if (d > 2) { const st = Math.min(d, 20 * dt); const ox = e.x, oy = e.y; _fd_move(e, dx / d * st, dy / d * st); if (e.x !== ox || e.y !== oy) { e.mv = .1; e.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); } }
}
function _fd_foeUpdate(e, dt, L) {
  const d = e.def;
  let tx = null, ty = null, sp = 0;
  if (e.lure > 0) {
    e.lure -= dt;
    if (dist(e.x, e.y, e.lx, e.ly) > 16) { tx = e.lx; ty = e.ly; sp = 46; e.dance = 0; } else e.dance = 1;
  } else {
    e.dance = 0;
    const dl = dist(e.x, e.y, L.x, L.y);
    if (!d.guard && dl < 64 && L.fall < 0 && F.grace <= 0 && Math.abs(L.z) < 12) { tx = L.x; ty = L.y; sp = 38; }
    else if (d.guard || d.roam === false) { if (dist(e.x, e.y, e.hx, e.hy) > 3) { tx = e.hx; ty = e.hy; sp = 26; } }
    else {
      if (dist(e.x, e.y, e.hx, e.hy) > 40) { tx = e.hx; ty = e.hy; sp = 22; }
      else {
        e.roamT -= dt;
        if (e.roamT <= 0) { e.roamT = rnd(1.5, 3.5); const a = Math.random() * Math.PI * 2, r = rnd(6, 30); e.rx = e.hx + Math.cos(a) * r; e.ry = e.hy + Math.sin(a) * r; }
        if (dist(e.x, e.y, e.rx, e.ry) > 3) { tx = e.rx; ty = e.ry; sp = 16; }
      }
    }
  }
  if (sp > 0) {
    const dx = tx - e.x, dy = ty - e.y, dd = Math.hypot(dx, dy);
    if (dd > .5) {
      const st = Math.min(dd, sp * dt), ox = e.x, oy = e.y;
      _fd_move(e, dx / dd * st, dy / dd * st);
      if (e.x !== ox || e.y !== oy) { e.mv = .12; if (Math.abs(dx) > 1) e.fd = dx > 0 ? 1 : -1; }
      else if (e.lure <= 0) e.roamT = 0;
    }
  }
  if (e.dance && Math.random() < dt * 3) F.fx.push({ k: 'note', x: e.x, y: e.y - 18, vx: rnd(-8, 8), vy: -18, t: 0, life: .8 });
}
function _fd_checkContacts() {
  if (F.grace > 0 || F.isLocked()) return;
  const who = [F.A[S.lead]]; if (F.split && F.waiter) who.push(F.A[F.waiter]);
  for (const e of F.ents) {
    if (e.type !== 'foe' || !_fd_present(e)) continue;
    for (const a of who) {
      if (a.fall >= 0 || a.z > 10) continue;
      if (Math.abs(e.x - a.x) < 9 && Math.abs(e.y - a.y) < 8) {
        let first = null;
        if (a.jt >= 0 && a.jt > _FD_JT * .5) first = 'player';
        else { const v = _FD_DIRV[a.dir] || [0, 1], dx = e.x - a.x, dy = e.y - a.y, m = Math.hypot(dx, dy) || 1; if ((dx * v[0] + dy * v[1]) / m < -.25) first = 'enemy'; }
        F.run(_fd_foeEncounter(e, first));
        return;
      }
    }
  }
}
function* _fd_foeEncounter(e, first) {
  const d = e.def, m = F.map || {};
  const cfg = { foes: (d.party && d.party.length ? d.party.slice() : [d.kind || 'wisp']), boss: !!d.boss, music: d.music || (d.boss ? 'boss' : 'battle'), bg: m.bg || m.area || F.name, first, noFlee: !!d.noFlee };
  const res = yield* battle(cfg);
  if (res === 'win' || res === undefined) {
    S.beaten[e.id] = true; F.remove(e.id);
    F.parts.burst(e.x, e.y - 8, 14, ['#fff', '#ffd77a', '#a8e0ff'], 80, { life: .6, glow: true });
    F.grace = 1.2;
  } else F.grace = 2;
}
function* battle(cfg) {
  cfg = cfg || {};
  const tid = F.curTrig; if (tid) delete S.taken[tid]; // a lost boss fight must re-arm its trigger on retry
  F.swirl = { t: 0, dur: .75 }; Sfx('warp'); Fx.flash('#ffffff', .2);
  yield () => !F.swirl || F.swirl.t >= F.swirl.dur;
  let res = null;
  try {
    if (typeof Battle === 'undefined' || !Battle || typeof Battle.start !== 'function') res = 'win';
    else Battle.start(cfg, r => { res = r || 'win'; });
  } catch (err) { console.error(err); res = 'win'; }
  F.swirl = null;
  yield () => res !== null;
  F.swirl = null; F.grace = 1.2;
  if (tid) S.taken[tid] = true;
  try { if (typeof MAPS !== 'undefined' && MAPS[S.area]) Music(MAPS[S.area].music); } catch (err) { }
  return res === 'win' ? 'win' : res;
}

// ---------- per-frame world checks ----------
function _fd_pickups(free) {
  const L = F.A[S.lead];
  const acts = [L]; if (F.split && F.waiter) acts.push(F.A[F.waiter]);
  for (const e of F.ents) {
    if (!_fd_present(e)) continue;
    const t = e.type;
    if (t === 'shard' || t === 'file') {
      for (const a of acts) {
        if (dist(e.x, e.y - 8, a.x, a.y - 6) < 11) {
          if (t === 'shard') { S.shards++; Sfx('coin'); toast('Chronon Shard ' + S.shards, 1.2); } else { S.files++; Sfx('item'); toast('Secret UNIT file found! (' + S.files + ')', 2.5); }
          S.taken[e.id] = true; F.remove(e.id);
          F.parts.burst(e.x, e.y - 8, 10, t === 'shard' ? ['#a8e0ff', '#fff', '#c8a0ff'] : ['#ffd77a', '#fff'], 70, { life: .5, glow: true });
          break;
        }
      }
    } else if (t === 'cube' && !e.used) {
      if (L.jt >= 0 && L.z >= 10 && Math.abs(L.x - e.x) < 9 && Math.abs((L.y - 3) - (e.ty * 16 + 8)) < 9) {
        e.used = true; e.bump = 1; S.taken[e.id] = true; L.jt = Math.max(L.jt, _FD_JT * .5);
        const msg = _fd_give(e.def.give || 'shard', e.def.n || 1);
        if (msg) { toast('Got ' + msg + '!', 2); Sfx('item'); }
        F.parts.burst(e.x, e.y - 14, 10, ['#ffd77a', '#fff'], 60, { life: .5, glow: true });
        Fx.shake(1, .1);
      }
    }
  }
  if (!free) return;
  const lt = _fd_tileOf(L);
  F.exitCd -= 0;
  for (const e of F.ents) {
    if (e.type === 'exit') {
      if (!(e.tx === lt.tx && e.ty === lt.ty)) { e.armed = true; continue; }
      if (e.armed && L.fall < 0 && L.z < 6) {
        const ok = !e.def.need || S.flags[e.def.need];
        if (ok && F.exitCd <= 0 && e.def.to) {
          F.exitCd = 5; const d = e.def;
          F.run(function* () { yield* F.goto(d.to, d.at ? d.at[0] : undefined, d.at ? d.at[1] : undefined, d.dir); });
          return;
        } else if (!ok && !e.warn) { e.warn = 2; toast(e.def.msg || "It's locked.", 2); Sfx('bump'); }
      }
    } else if (e.type === 'trig') {
      const d = e.def;
      if (S.taken[e.id] || (d.need && !S.flags[d.need]) || (d.hide && S.flags[d.hide])) continue;
      if (lt.tx >= e.tx && lt.tx < e.tx + (e.rw || 1) && lt.ty >= e.ty && lt.ty < e.ty + (e.rh || 1)) {
        S.taken[e.id] = true; const tid = e.id, sc = d.script;
        F.run(function* () { F.curTrig = tid; const g = _fd_gen(sc); if (g) yield* g; F.curTrig = null; }); return;
      }
    }
  }
}
function _fd_computePrompt(free) {
  F.prompt = null;
  if (!free) return;
  const L = F.A[S.lead]; if (L.jt >= 0 || L.fall >= 0) return;
  const e = _fd_probe(L); if (!e) return;
  const u = _fd_canUse(e); if (!u) return;
  F.prompt = { e, who: u === 'any' ? S.lead : u, ok: u === 'any' || u === S.lead };
}
function _fd_updateFx(dt) {
  for (let i = F.fx.length - 1; i >= 0; i--) {
    const f = F.fx[i]; f.t += dt;
    if (f.k === 'note') { if (f.t > 0) { f.x += f.vx * dt; f.y += f.vy * dt; } }
    if (f.t >= f.life) F.fx.splice(i, 1);
  }
  for (const e of F.ents) if (e.warn > 0) e.warn -= dt;
}
function _fd_snapCam() {
  const L = F.A[S.lead]; F.camX = L.x - W / 2; F.camY = L.y - 10 - H / 2;
}
function _fd_updateCam(dt) {
  let tx, ty;
  if (F.camLock) { tx = F.camLock.x - W / 2; ty = F.camLock.y - H / 2; }
  else { const L = F.A[S.lead]; tx = L.x - W / 2; ty = L.y - 10 - H / 2 - L.z * .3; }
  if (F.camPan) { F.camX = tx; F.camY = ty; return; }
  const k = 1 - Math.exp(-8 * dt);
  F.camX += (tx - F.camX) * k; F.camY += (ty - F.camY) * k;
  if (Math.abs(F.camX - tx) < .05) F.camX = tx;
  if (Math.abs(F.camY - ty) < .05) F.camY = ty;
}
function _fd_camPos() {
  const mw = F.mw * 16, mh = F.mh * 16;
  let cx = mw <= W ? -(W - mw) / 2 : clamp(F.camX, 0, mw - W);
  let cy = mh <= H ? -(H - mh) / 2 : clamp(F.camY, 0, mh - H);
  return { x: Math.round(cx) - Fx.sx, y: Math.round(cy) - Fx.sy };
}

// ---------- the scene ----------
const FieldScene = {
  update(dt) {
    if (!F.map) return;
    if (F.menu) { _fd_menuUpdate(dt); return; }
    F.time += dt; F.mapT += dt; S.playTime += dt; if (F.swapHint > 0) F.swapHint -= dt;
    if (F.banner) { F.banner.t += dt; if (F.banner.t > 3) F.banner = null; }
    if (F.autoFade > 0) { F.autoFade -= dt; Fx.fade = clamp(F.autoFade / .7, 0, 1); }
    if (F.grace > 0) F.grace -= dt;
    if (F.exitCd > 0) F.exitCd -= dt;
    const lockedBefore = F.isLocked();
    _fd_tickCs(dt);
    if (F.swirl) F.swirl.t += dt;
    const free = !lockedBefore && !F.isLocked();
    _fd_updateDoors(false);
    _fd_buildSolids();
    _fd_updateEnts(dt, free);
    const L = F.A[S.lead], O = F.A[S.lead === 's2' ? 's3' : 's2'], oAct = S.party.s2.joined;
    // ---- autosave: after map changes, cutscenes and battles, plus every 45s ----
    F.asT = (F.asT || 0) + dt; if (F.saveIco > 0) F.saveIco -= dt;
    if (free && F.together && (F.wantSave || F.asT > 45) && L && L.jt < 0 && L.fall < 0 && L.z <= 0 && !Dlg.active) {
      const tt = _fd_tileOf(L), c = _fd_eff(tt.tx, tt.ty);
      if (c !== 'o' && c !== '~' && c !== 'v' && !(F.phaseMap && F.phaseMap[tt.ty * F.mw + tt.tx])) {
        _fd_syncS(); if (Save.write()) F.saveIco = 1.4; F.wantSave = false; F.asT = 0;
      }
    }
    if (free) {
      if (In.pressed('menu')) { F.menu = { scr: 'main', sel: 0, isel: 0, tsel: 0, ssel: 0, qsel: 1, item: null, msg: '', msgT: 0 }; Sfx('menu'); return; }
      if (In.pressed('switch')) _fd_swap();
      if (In.pressed('a')) _fd_button('s2');
      if (In.pressed('b')) _fd_button('s3');
    }
    _fd_timers(L, dt); _fd_jumpPhys(L, dt);
    if (free && L.fall < 0 && L.manual === 0) _fd_control(L, dt);
    _fd_hazards(L, dt, false);
    if (oAct) {
      _fd_timers(O, dt);
      if (F.together) { _fd_follow(O, L, dt); _fd_hazards(O, dt, true); }
      else { _fd_jumpPhys(O, dt); _fd_hazards(O, dt, false); if (!F.waiter || F.waiter === S.lead) F.waiter = O.id; if (!F.cs) _fd_rejoinCheck(); }
    }
    if (F.together) _fd_trailPush(L);
    _fd_syncPlates();
    _fd_pickups(free);
    if (free) _fd_checkContacts();
    _fd_computePrompt(free);
    F.parts.update(dt); _fd_updateFx(dt);
    _fd_updateCam(dt);
    if (Math.floor(F.time) !== Math.floor(F.time - dt)) _fd_syncS();
  },
  draw() {
    _fd_drawField();
    if (F.saveIco > 0 && !F.menu) { g.globalAlpha = clamp(F.saveIco * 2, 0, 1); const t = F.time * 8; px(g, W - 44, H - 14, 40, 11, 'rgba(10,8,20,.7)'); for (let i = 0; i < 3; i++) px(g, W - 41 + i * 3, H - 10 + (Math.floor(t + i) % 3 === 0 ? -1 : 0), 2, 2, '#ffd77a'); text('Saved', W - 30, H - 12, '#f4ecd8', { shadow: false }); g.globalAlpha = 1; }
    if (F.menu) _fd_menuDraw();
  }
};

// ---------- drawing ----------
function _fd_scaled(drawFn, x, y, sx, sy, alpha) {
  _fd_tcx.clearRect(0, 0, 128, 128);
  drawFn(_fd_tcx, 64, 110);
  g.globalAlpha = alpha == null ? 1 : clamp(alpha, 0, 1);
  const w = Math.max(1, Math.round(128 * sx)), h = Math.max(1, Math.round(128 * sy));
  g.drawImage(_fd_tmp, 0, 0, 128, 128, Math.round(x - 64 * sx), Math.round(y - 110 * sy), w, h);
  g.globalAlpha = 1;
}
function _fd_doctorAnim(a) {
  if (a.forceAnim) return a.forceAnim;
  if (a.fall >= 0) return 'jump';
  if (a.z > .5) return 'jump';
  if (a.landT > 0 && a.id === S.lead) return 'land';
  if (a.hurtT > 0) return 'hurt';
  if (a.id === 's2' && _fd_eff(Math.floor(a.x / 16), Math.floor((a.y - 3) / 16)) === 'v') return 'crawl';
  if (a.mv > 0) return a.run ? 'run' : 'walk';
  return 'idle';
}
function _fd_drawActor(a, cx, cy) {
  const sx = Math.round(a.x - cx), sy = Math.round(a.y - cy);
  const anim = _fd_doctorAnim(a);
  let alpha = a.alpha;
  if (a.inv > 0 && a.hurtT <= 0 && Math.floor(F.time * 14) % 2) alpha *= .45;
  const o = { dir: a.dir, anim, t: anim === 'crawl' && a.mv <= 0 ? 0 : a.animT, z: Math.max(0, a.z), active: a.id === S.lead && S.party.s2.joined, flash: a.hurtT > 0 && Math.floor(F.time * 20) % 2 === 0, alpha };
  let kx = 1, ky = 1;
  if (a.fall >= 0) { const k = 1 - a.fall / .55; kx = ky = Math.max(.05, k); o.alpha = alpha * Math.max(.2, k); }
  if (a.spin > 0) kx = Math.max(.12, Math.abs(Math.cos((1 - a.spin / .3) * Math.PI * 2)));
  if (kx !== 1 || ky !== 1) _fd_scaled((c, x, y) => drawDoctor(c, a.id, x, y, o), sx, sy, kx, ky, 1);
  else drawDoctor(g, a.id, sx, sy, o);
  _fd_drawEmote(a, sx, sy - (a.id === 's3' ? 34 : 30) - a.z);
}
function _fd_bubble(a, str, t) { if (a) a.emote = { ch: String(str), t: t || 1.8, t0: t || 1.8 }; }
function _fd_drawEmote(a, sx, sy) {
  if (!a.emote) return;
  const ch = a.emote.ch, w = Math.max(13, textW(ch) + 8), pop = clamp((a.emote.t0 - a.emote.t) * 8, 0, 1);
  const x = sx - Math.floor(w / 2), y = Math.round(sy - 12 - (1 - pop) * 4 - Math.sin(F.time * 8) * 1);
  px(g, x + 1, y, w - 2, 12, '#fff'); px(g, x, y + 1, w, 10, '#fff'); px(g, sx - 1, y + 12, 3, 1, '#fff'); px(g, sx, y + 13, 1, 1, '#fff');
  px(g, x + 1, y + 1, w - 2, 10, '#fff');
  if (ch === '...') { for (let i = 0; i < 3; i++) px(g, sx - 5 + i * 4, y + 7, 2, 2, '#222'); }
  else text(ch, sx, y + 2, ch === '!' ? '#c01818' : ch === '~' ? '#d02060' : '#222', { align: 'center', shadow: false });
}
function _fd_drawNPCEnt(e, sx, sy) {
  const who = e.def.who, dlgOn = Dlg.active && Dlg.who === who;
  const anim = e.forceAnim || (dlgOn ? 'talk' : (e.mv > 0 ? 'walk' : 'idle'));
  px(g, sx - 5, sy - 2, 10, 3, 'rgba(0,0,0,.25)');
  if (who === 's2' || who === 's3') drawDoctor(g, who, sx, sy, { dir: e.dir, anim: anim === 'talk' ? 'idle' : anim, t: e.animT, z: 0, alpha: e.alpha });
  else { g.globalAlpha = e.alpha; drawNPC(g, who, sx, sy, { dir: e.dir, anim, t: e.animT }); g.globalAlpha = 1; }
}
function _fd_drawFoe(e, sx, sy) {
  const d = e.def, kind = d.kind || (d.party && d.party[0]) || 'wisp';
  let sz = { w: 16, h: 16 }; try { sz = enemySize(kind) || sz; } catch (er) { }
  const m = Math.max(sz.w, sz.h), s = m > 34 ? 34 / m : 1;
  const hop = e.dance ? -Math.abs(Math.sin(e.tm * 9)) * 4 : 0;
  px(g, sx - 6, sy - 2, 12, 3, 'rgba(0,0,0,.28)');
  const o = { anim: e.mv > 0 ? 'move' : 'idle', t: e.tm, dir: e.fd, alpha: e.alpha };
  if (s === 1) drawEnemy(g, kind, sx, sy + hop, o);
  else _fd_scaled((c, x, y) => drawEnemy(c, kind, x, y, o), sx, sy + hop, s, s, e.alpha);
  if (e.lure > 0) text('$', sx - 2, sy - sz.h * s - 8 + hop, '#ffd77a', { shadow: false });
}
function _fd_drawEntity(e, sx, sy) {
  const t = e.type, d = e.def;
  g.globalAlpha = e.alpha === undefined ? 1 : clamp(e.alpha, 0, 1);
  switch (t) {
    case 'npc': g.globalAlpha = 1; _fd_drawNPCEnt(e, sx, sy); break;
    case 'foe': g.globalAlpha = 1; _fd_drawFoe(e, sx, sy); break;
    case 'door': drawProp(g, 'door', sx, sy, { open: e.open, style: d.style || 'hq', vertical: !!d.vertical, t: e.tm }); break;
    case 'plate': drawProp(g, 'plate', sx, sy, { on: e.pressed || e.latched }); break;
    case 'console': drawProp(g, 'console', sx, sy, { on: e.on, t: e.tm }); break;
    case 'mech': drawProp(g, 'mech', sx, sy, { on: e.on, t: e.tm }); break;
    case 'screen': drawProp(g, 'screen', sx, sy, { on: e.on, t: e.tm }); if (e.face) { g.globalAlpha = 1; try { drawPortrait(g, e.face, sx - 16, sy - 50, { mood: 'normal', t: e.tm, talking: Dlg.active }); } catch (er) { } } break;
    case 'rock': drawProp(g, 'rock', sx, sy, { style: d.style || 'rock' }); break;
    case 'cube': drawProp(g, 'cube', sx, sy, { t: e.tm, used: e.used, bump: e.bump }); break;
    case 'shard': drawProp(g, 'shard', sx, sy, { t: e.tm }); break;
    case 'file': drawProp(g, 'file', sx, sy, { t: e.tm }); break;
    case 'chest': drawProp(g, 'chest', sx, sy, { open: e.open }); break;
    case 'beacon': drawProp(g, 'beacon', sx, sy, { t: e.tm, used: e.used }); break;
    case 'prop': drawProp(g, d.kind, sx, sy, Object.assign({ t: e.tm }, d.o || {})); break;
    case 'cage': {
      if (d.who) { g.globalAlpha = 1; _fd_drawNPCEnt({ def: d, dir: e.dir, forceAnim: e.forceAnim || (_fd_caged(e) ? 'scared' : null), mv: e.mv, animT: e.animT, alpha: 1 }, sx, sy - 2); }
      if (_fd_caged(e)) drawProp(g, 'cage', sx, sy, { t: e.tm, on: true });
      break;
    }
  }
  g.globalAlpha = 1;
  if (e.emote) _fd_drawEmote(e, sx, sy - 30);
}
function _fd_drawField() {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  if (!F.map) return;
  const c = _fd_camPos(), cx = c.x, cy = c.y, area = F.map.area || F.name;
  try { drawParallax(g, area, cx, cy, F.time); } catch (e) { }
  // tiles
  const mw = F.mw * 16, mh = F.mh * 16;
  const sx0 = Math.max(0, cx), sy0 = Math.max(0, cy), sx1 = Math.min(mw, cx + W), sy1 = Math.min(mh, cy + H);
  if (sx1 > sx0 && sy1 > sy0) g.drawImage(F.tileCv, sx0, sy0, sx1 - sx0, sy1 - sy0, sx0 - cx, sy0 - cy, sx1 - sx0, sy1 - sy0);
  // animated tile overlays
  const tx0 = Math.max(0, Math.floor(cx / 16)), ty0 = Math.max(0, Math.floor(cy / 16)), tx1 = Math.min(F.mw - 1, Math.floor((cx + W) / 16)), ty1 = Math.min(F.mh - 1, Math.floor((cy + H) / 16));
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const ch = F.grid[ty][tx], ph = F.phaseMap[ty * F.mw + tx], x = tx * 16 - cx, y = ty * 16 - cy;
    try {
      if (ph) {
        const v = _fd_phaseVoid(ph), warn = !v && _fd_phaseWarn(ph);
        let showVoid = v; if (warn) showVoid = Math.floor(F.time * 16) % 2 === 0;
        const nb = (dx, dy) => _fd_ch(tx + dx, ty + dy);
        drawTile(g, area, showVoid ? 'o' : '.', x, y, nb);
        if (showVoid) drawTileAnim(g, area, 'o', x, y, F.time);
        if (warn) { g.globalAlpha = .35; px(g, x, y, 16, 16, '#ff5a5a'); g.globalAlpha = 1; }
      } else if (ch === '~' || ch === 'o' || ch === '=') drawTileAnim(g, area, ch, x, y, F.time);
    } catch (e) { }
  }
  // ground-level entities
  const list = [];
  for (const e of F.ents) {
    if (!_fd_present(e)) continue;
    const sx = Math.round(e.x - cx), sy = Math.round(e.y - cy);
    if (sx < -40 || sx > W + 40 || sy < -20 || sy > H + 70) continue;
    if (e.type === 'plate') { try { _fd_drawEntity(e, sx, sy); } catch (er) { } continue; }
    if (e.type === 'trig' || e.type === 'exit' || e.type === 'hidden' || e.type === 'phase') continue;
    list.push({ y: e.y + (e.type === 'cube' ? 0 : 0), e });
  }
  for (const id of ['s2', 's3']) { if (id === 's2' && !S.party.s2.joined) continue; if (!F.partyVis) continue; list.push({ y: F.A[id].y + .1, a: F.A[id] }); }
  list.sort((p, q) => p.y - q.y);
  for (const it of list) {
    try { if (it.a) _fd_drawActor(it.a, cx, cy); else _fd_drawEntity(it.e, Math.round(it.e.x - cx), Math.round(it.e.y - cy)); } catch (er) { if (!_fd_warned) { _fd_warned = true; console.error(er); } }
  }
  // prompts
  if (F.prompt) {
    const e = F.prompt.e, sx = Math.round(e.x - cx), top = (e.type === 'npc' ? e.y - 36 : e.type === 'beacon' ? e.y - 44 : e.y - 26) - cy, by = Math.round(Math.sin(F.time * 6) * 1.5);
    g.globalAlpha = F.prompt.ok ? 1 : .6;
    try { btnGlyph(g, F.prompt.who === 's2' ? 'a' : 'b', sx - 6, top + by); } catch (er) { }
    g.globalAlpha = 1;
  }
  F.parts.draw(g, cx, cy);
  for (const f of F.fx) {
    if (f.t < 0) continue;
    if (f.k === 'ring') { const r = easeOut(f.t / f.life) * f.r, n = Math.max(16, Math.floor(r * 1.1)); g.globalAlpha = 1 - f.t / f.life; for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2; px(g, f.x - cx + Math.cos(an) * r, f.y - cy + Math.sin(an) * r * .8, 2, 2, i % 3 ? '#a8e0ff' : '#ffffff'); } g.globalAlpha = 1; }
    else if (f.k === 'note') { g.globalAlpha = 1 - f.t / f.life; text('$', f.x - cx, f.y - cy, '#ffd77a', { shadow: false }); g.globalAlpha = 1; }
  }
  // split indicator: waiting Doctor off-screen
  if (F.split && F.waiter) {
    const w = F.A[F.waiter], wx = w.x - cx, wy = w.y - cy - 10;
    if (wx < 4 || wx > W - 4 || wy < 4 || wy > H - 4) {
      const ix = clamp(wx, 10, W - 22), iy = clamp(wy, 24, H - 16);
      try { btnGlyph(g, w.id === 's2' ? 'a' : 'b', Math.round(ix), Math.round(iy)); } catch (er) { }
    }
  }
  _fd_drawHud();
  if (F.banner && !F.menu) _fd_drawBanner();
  if (F.swirl) _fd_drawSwirl();
}
let _fd_warned = false;
function _fd_ventAhead(L) {
  const v = _FD_DIRV[L.dir] || [0, 0];
  return _fd_eff(Math.floor((L.x + v[0] * 12) / 16), Math.floor((L.y - 3 + v[1] * 10) / 16)) === 'v';
}
function _fd_drawBanner() {
  const b = F.banner, a = b.t < .4 ? b.t / .4 : b.t > 2.5 ? Math.max(0, (3 - b.t) / .5) : 1;
  const w = textW(b.text) + 28, y = Math.round(lerp(-20, 130, easeOut(Math.min(1, b.t / .5))));
  g.globalAlpha = a; px(g, W / 2 - w / 2, 150, w, 15, 'rgba(10,8,22,.8)'); px(g, W / 2 - w / 2, 150, w, 1, '#ffd77a'); px(g, W / 2 - w / 2, 164, w, 1, '#ffd77a');
  text(b.text, W / 2, 154, '#fff3c8', { align: 'center' }); g.globalAlpha = 1;
}
function _fd_drawSwirl() {
  const p = clamp(F.swirl.t / F.swirl.dur, 0, 1);
  const cxs = W / 2, cys = H / 2;
  g.save(); g.translate(cxs, cys); g.rotate(p * 7);
  const n = 14;
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? '#2a1a6a' : '#7a4ae0'; g.globalAlpha = Math.min(.85, p * 1.6);
    g.beginPath(); g.moveTo(0, 0); const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2; g.lineTo(Math.cos(a0) * 260, Math.sin(a0) * 260); g.lineTo(Math.cos(a1) * 260, Math.sin(a1) * 260); g.closePath(); g.fill();
  }
  g.restore(); g.globalAlpha = 1;
  if (p < .25) { g.globalAlpha = (1 - p / .25) * .8; px(g, 0, 0, W, H, '#fff'); g.globalAlpha = 1; }
  const r = (1 - easeIn(p)) * 200;
  g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, W, H); g.arc(cxs, cys, Math.max(0, r), 0, Math.PI * 2, true); g.fill();
}
function _fd_drawHud() {
  if (!F.hud || F.cs || F.queue.length || Dlg.active) return;
  const ids = S.party.s2.joined ? ['s2', 's3'] : ['s3'];
  ids.forEach((id, i) => {
    const p = S.party[id], y = 3 + i * 15, act = S.lead === id && ids.length > 1;
    g.globalAlpha = act ? 1 : .75;
    px(g, 3, y, 58, 13, 'rgba(10,8,22,.7)');
    if (act) { px(g, 2, y, 60, 1, '#ffd77a'); px(g, 2, y + 12, 60, 1, '#ffd77a'); px(g, 2, y, 1, 13, '#ffd77a'); px(g, 61, y, 1, 13, '#ffd77a'); }
    px(g, 3, y, 2, 13, id === 's2' ? '#3a74e0' : '#e04848');
    try { btnGlyph(g, id === 's2' ? 'a' : 'b', 6, y + 1); } catch (e) { }
    bar(19, y + 3, 38, 3, p.hp, p.maxhp, p.hp / p.maxhp < .3 ? '#e04a4a' : '#6ee07a');
    bar(19, y + 8, 38, 2, p.sp, p.maxsp, '#5aa8ff');
    g.globalAlpha = 1;
  });
  try { drawIcon(g, 'shard', W - 40, 2); } catch (e) { }
  text(String(S.shards), W - 26, 5, '#e8f4ff');
  if (F.split) { try { g.globalAlpha = .8; drawIcon(g, 'swap', 4, 3 + ids.length * 15); g.globalAlpha = 1; } catch (e) { } }
  if (ids.length > 1) {
    const L = F.A[S.lead], hint = F.swapHint > 0 || (F.together && L && S.lead === 's3' && _fd_ventAhead(L)) || (F.together && L && _fd_onPlate(L));
    if (hint) { const pu = Math.sin(F.time * 8) * .5 + .5; g.globalAlpha = .45 + pu * .55; try { drawIcon(g, 'swap', 66, 4 - Math.round(pu)); } catch (e) { } g.globalAlpha = 1; }
    const run = L && L.mv > 0 && L.run; g.globalAlpha = run ? 1 : .25; try { drawIcon(g, 'run', hint ? 80 : 66, 4); } catch (e) { } g.globalAlpha = 1;
  } else { const L = F.A[S.lead]; const run = L && L.mv > 0 && L.run; g.globalAlpha = run ? 1 : .25; try { drawIcon(g, 'run', 66, 4); } catch (e) { } g.globalAlpha = 1; }
}

// ---------- menus (pause, settings) ----------
function _fd_rowAt(x0, y0, rw, rh, n) {
  if (!In.tapped) return -1;
  const tx = In.tapX, ty = In.tapY;
  if (tx < x0 || tx >= x0 + rw) return -1;
  const i = Math.floor((ty - y0) / rh);
  return i >= 0 && i < n ? i : -1;
}
function _fd_nav(o, key, n, x0, y0, rw, rh) {
  if (In.pressed('up')) { o[key] = (o[key] + n - 1) % n; Sfx('blip'); }
  if (In.pressed('down')) { o[key] = (o[key] + 1) % n; Sfx('blip'); }
  const t = _fd_rowAt(x0, y0, rw, rh, n);
  if (t >= 0) { o[key] = t; return 'ok'; }
  if (In.pressed('a')) return 'ok';
  if (In.pressed('b') || In.pressed('menu')) return 'back';
  return null;
}
const _FD_SET_X = 116, _FD_SET_Y = 36, _FD_SET_W = 190, _FD_SET_RH = 18, _FD_BAR_X = 196, _FD_BAR_W = 80;
function _fd_settingsUpdate(st, x0, y0, rw, rh, barX, barW) {
  if (In.pressed('up')) { st.sel = (st.sel + 3) % 4; Sfx('blip'); }
  if (In.pressed('down')) { st.sel = (st.sel + 1) % 4; Sfx('blip'); }
  const keys = ['music', 'sfx'];
  const adj = d => { const k = keys[st.sel]; SETTINGS[k] = clamp(Math.round((SETTINGS[k] + d) * 10) / 10, 0, 1); Save.saveSettings(); Sfx('blip'); };
  if (st.sel < 2) { if (In.pressed('left')) adj(-.1); if (In.pressed('right')) adj(.1); }
  const t = _fd_rowAt(x0, y0, rw, rh, 4);
  if (t >= 0) {
    st.sel = t;
    if (t < 2) { if (In.tapX >= barX - 4) { SETTINGS[keys[t]] = clamp(Math.round((In.tapX - barX) / barW * 10) / 10, 0, 1); Save.saveSettings(); Sfx('blip'); } }
    else return t === 2 ? 'controls' : 'back';
  }
  const okp = In.pressed('a') || In.pressed('ok');
  if (okp && st.sel === 2) return 'controls';
  if (okp && st.sel === 3) return 'back';
  if (In.pressed('b') || In.pressed('esc') || (In.pressed('menu') && !okp)) return 'back';
  return null;
}
function _fd_settingsDraw(st, x0, y0, rw, rh, barX, barW) {
  const rows = [['Music', SETTINGS.music], ['SFX', SETTINGS.sfx]];
  rows.forEach((r, i) => {
    const y = y0 + i * rh, sel = st.sel === i;
    if (sel) px(g, x0 + 2, y, rw - 4, rh - 2, 'rgba(255,215,122,.16)');
    text(r[0], x0 + 14, y + 3, sel ? '#ffd77a' : '#f4ecd8'); if (sel) text('}', x0 + 5, y + 3, '#ffd77a');
    bar(barX, y + 4, barW, 5, r[1], 1, '#6aa8ff', '#2a2440');
    px(g, barX + Math.round(barW * r[1]) - 1, y + 2, 3, 9, '#fff3c8');
    text(String(Math.round(r[1] * 100)), barX + barW + 6, y + 3, '#c8c0e0');
  });
  ['Controls', 'Back'].forEach((lab, k) => {
    const y = y0 + (2 + k) * rh, sel = st.sel === 2 + k;
    if (sel) px(g, x0 + 2, y, rw - 4, rh - 2, 'rgba(255,215,122,.16)');
    text(lab, x0 + 14, y + 3, sel ? '#ffd77a' : '#f4ecd8'); if (sel) text('}', x0 + 5, y + 3, '#ffd77a');
  });
}
// ---- controls screen ----
const _FD_DEVN = { key: 'Keyboard', pad: 'Gamepad', touch: 'Touch' }, _FD_DEVS = ['key', 'pad', 'touch'];
const _FD_SIZEN = ['Small', 'Medium', 'Large'];
function _fd_ctlNew() { return { sel: 0, scroll: 0, dev: In.method, bind: null, msg: '', msgT: 0, t: 0 }; }
function _fd_ctlRows(st) {
  const r = ['dev'];
  if (st.dev === 'touch') r.push('swap', 'left', 'size');
  else (st.dev === 'pad' ? ['a', 'b', 'switch', 'run', 'menu'] : CTL_ACTIONS).forEach(n => r.push(n));
  r.push('reset', 'back');
  return r;
}
const _FD_CTL = { x: 12, y0: 28, rh: 17, vis: 7 };
function _fd_ctlLabel(r) {
  if (r === 'dev') return 'Input device';
  if (r === 'a') return 'Second Doctor action'; if (r === 'b') return 'Third Doctor action';
  if (r === 'swap') return 'Swap A / B buttons'; if (r === 'left') return 'Left-handed layout'; if (r === 'size') return 'Button size';
  if (r === 'reset') return 'Reset to defaults'; if (r === 'back') return 'Back';
  return CTL_LABELS[r];
}
function _fd_ctlUpdate(st, dt) {
  st.t += dt; if (st.msgT > 0) st.msgT -= dt;
  const rows = _fd_ctlRows(st), n = rows.length, C = _FD_CTL;
  if (st.sel >= n) st.sel = n - 1;
  if (st.bind) {
    In.captureUntil = performance.now() + 400;
    if (In.tapped && st.bindT > .25) { st.bind = null; In.capture = null; Sfx('cancel'); }
    st.bindT += dt;
    return null;
  }
  const doDev = d => { st.dev = _FD_DEVS[(_FD_DEVS.indexOf(st.dev) + d + 3) % 3]; st.sel = 0; st.scroll = 0; Sfx('blip'); };
  const activate = () => {
    const r = rows[st.sel];
    if (r === 'dev') doDev(1);
    else if (r === 'back') return 'back';
    else if (r === 'reset') { ctlReset(st.dev); st.msg = 'Defaults restored.'; st.msgT = 1.6; Sfx('confirm'); }
    else if (r === 'swap') { SETTINGS.touch.swap = !SETTINGS.touch.swap; Save.saveSettings(); layout(); Sfx('confirm'); }
    else if (r === 'left') { SETTINGS.touch.left = !SETTINGS.touch.left; Save.saveSettings(); layout(); Sfx('confirm'); }
    else if (r === 'size') { SETTINGS.touch.size = (SETTINGS.touch.size + 1) % 3; Save.saveSettings(); layout(); Sfx('confirm'); }
    else {
      const dev = st.dev === 'pad' ? 'pad' : 'kb';
      st.bind = r; st.bindT = 0; Sfx('confirm');
      In.captureUntil = performance.now() + 400;
      In.capture = ev => {
        if (!st.bind) { In.capture = null; return; }
        if (ev.type === 'key' && ev.code === 'Escape') { st.bind = null; In.capture = null; Sfx('cancel'); return; }
        if (ev.type === 'pad' && ev.btn === 9) { st.bind = null; In.capture = null; Sfx('cancel'); return; }
        if ((ev.type === 'key') !== (dev === 'kb')) return;
        const ok = ctlBind(dev, r, ev.type === 'key' ? ev.code : ev.btn);
        if (ok) { st.bind = null; In.capture = null; Sfx('confirm'); st.msg = 'Bound to ' + ctlSpec(r, st.dev).txt + '.'; st.msgT = 1.5; }
        else { st.msg = 'That control is reserved.'; st.msgT = 1.5; Sfx('bump'); }
      };
    }
    return null;
  };
  if (In.pressed('up')) { st.sel = (st.sel + n - 1) % n; Sfx('blip'); }
  if (In.pressed('down')) { st.sel = (st.sel + 1) % n; Sfx('blip'); }
  const r = rows[st.sel];
  if (In.pressed('left') || In.pressed('right')) {
    const d = In.pressed('right') ? 1 : -1;
    if (r === 'dev') doDev(d); else if (r === 'size') { SETTINGS.touch.size = clamp(SETTINGS.touch.size + d, 0, 2); Save.saveSettings(); layout(); Sfx('blip'); }
  }
  if (st.sel < st.scroll) st.scroll = st.sel; if (st.sel >= st.scroll + C.vis) st.scroll = st.sel - C.vis + 1;
  if (In.tapped) {
    const i = Math.floor((In.tapY - C.y0) / C.rh);
    if (In.tapX >= C.x && In.tapX < C.x + 296 && i >= 0 && i < C.vis && st.scroll + i < n) { st.sel = st.scroll + i; return activate(); }
    if (In.tapX > 292 && In.tapY < C.y0) { st.scroll = Math.max(0, st.scroll - 1); }
  }
  const okp = In.pressed('a') || In.pressed('ok');
  if (okp) return activate();
  if (In.pressed('b') || In.pressed('esc') || In.pressed('menu')) return 'back';
  return null;
}
function _fd_ctlDraw(st) {
  const C = _FD_CTL, rows = _fd_ctlRows(st);
  box(C.x - 2, 6, 312, 168); text('CONTROLS', 160, 12, '#ffd77a', { align: 'center' });
  for (let i = 0; i < C.vis; i++) {
    const k = st.scroll + i; if (k >= rows.length) break;
    const r = rows[k], y = C.y0 + i * C.rh, sel = st.sel === k, cap = st.bind === r;
    if (sel) px(g, C.x + 4, y, 284, C.rh - 2, 'rgba(255,215,122,.16)');
    text(_fd_ctlLabel(r), C.x + 18, y + 4, sel ? '#ffd77a' : '#f4ecd8'); if (sel) text('}', C.x + 9, y + 4, '#ffd77a');
    const vx = C.x + 276;
    if (r === 'dev') text('{ ' + _FD_DEVN[st.dev] + ' }', vx + 6, y + 4, '#9ad8ff', { align: 'right' });
    else if (r === 'swap') text(SETTINGS.touch.swap ? 'On' : 'Off', vx + 6, y + 4, SETTINGS.touch.swap ? '#7fff9a' : '#9a90c0', { align: 'right' });
    else if (r === 'left') text(SETTINGS.touch.left ? 'On' : 'Off', vx + 6, y + 4, SETTINGS.touch.left ? '#7fff9a' : '#9a90c0', { align: 'right' });
    else if (r === 'size') text('{ ' + _FD_SIZEN[SETTINGS.touch.size] + ' }', vx + 6, y + 4, '#9ad8ff', { align: 'right' });
    else if (r !== 'reset' && r !== 'back') {
      if (cap) { if (Math.floor(st.t * 3) % 2) text(st.dev === 'pad' ? 'press a button...' : 'press a key...', vx + 6, y + 4, '#ffd77a', { align: 'right' }); }
      else btnGlyph(g, r, vx - 6, y + 2, st.dev);
    }
  }
  if (st.scroll > 0) text('^', C.x + 296, C.y0 - 8, '#ffd77a', { align: 'right' });
  if (st.scroll + C.vis < rows.length) text('|', C.x + 296, C.y0 + C.vis * C.rh - 2, '#ffd77a', { align: 'right' });
  const hint = st.bind ? 'Esc or tap to cancel' : st.dev === 'touch' ? 'A = Second Doctor, B = Third Doctor' : 'Pick a row, then press the new ' + (st.dev === 'pad' ? 'button' : 'key');
  text(st.msgT > 0 ? st.msg : hint, 160, 152, st.msgT > 0 ? '#7fff9a' : '#9a90c0', { align: 'center' });
  text('Arrows + Enter / Esc always work', 160, 161, '#6a6090', { align: 'center', shadow: false });
}
const _FD_MAIN = ['Resume', 'Items', 'Status', 'Save', 'Settings', 'Quit to Title'];
const _FD_ITEMS = ['tea', 'biscuit', 'hamper', 'restore'];
function _fd_menuDoctors() { return S.party.s2.joined ? ['s2', 's3'] : ['s3']; }
function _fd_useItem(k, id) {
  const it = ITEMS[k], p = S.party[id]; if (!it || !p) return null;
  if (S.items[k] <= 0) return 'None left.';
  if (it.heal) { if (p.hp <= 0) return 'No effect.'; if (p.hp >= p.maxhp) return 'HP is already full.'; p.hp = Math.min(p.maxhp, p.hp + it.heal); }
  else if (it.sp) { if (p.hp <= 0) return 'No effect.'; if (p.sp >= p.maxsp) return 'SP is already full.'; p.sp = Math.min(p.maxsp, p.sp + it.sp); }
  else if (it.healAll) { let any = false; for (const d of _fd_menuDoctors()) { const q = S.party[d]; if (q.hp > 0 && q.hp < q.maxhp) { q.hp = Math.min(q.maxhp, q.hp + it.healAll); any = true; } } if (!any) return 'HP is already full.'; }
  else if (it.revive) { if (p.hp > 0) return 'Not knocked out.'; p.hp = Math.max(1, Math.ceil(p.maxhp * it.revive)); }
  S.items[k]--; Sfx('heal');
  return 'Used ' + it.name + '.';
}
function _fd_closeMenu() { F.menu = null; Sfx('cancel'); }
function _fd_menuUpdate(dt) {
  const m = F.menu; if (m.msgT > 0) m.msgT -= dt;
  F.time += dt; S.playTime += dt;
  switch (m.scr) {
    case 'main': {
      const r = _fd_nav(m, 'sel', _FD_MAIN.length, 10, 36, 92, 14);
      if (r === 'back') { _fd_closeMenu(); break; }
      if (r === 'ok') {
        Sfx('confirm');
        switch (m.sel) {
          case 0: F.menu = null; break;
          case 1: m.scr = 'items'; m.isel = 0; break;
          case 2: m.scr = 'status'; break;
          case 3: _fd_syncS(); m.msg = Save.write() ? 'Progress saved.' : 'Could not save.'; m.msgT = 2; Sfx('save'); break;
          case 4: m.scr = 'settings'; m.ssel = 0; m.st = { sel: 0 }; break;
          case 5: m.scr = 'quit'; m.qsel = 1; break;
        }
      }
      break;
    }
    case 'items': {
      const r = _fd_nav(m, 'isel', 4, 114, 34, 196, 16);
      if (r === 'back') { m.scr = 'main'; Sfx('cancel'); break; }
      if (r === 'ok') {
        const k = _FD_ITEMS[m.isel];
        if (S.items[k] <= 0) { Sfx('bump'); m.msg = 'None left.'; m.msgT = 1.5; break; }
        Sfx('confirm');
        if (k === 'hamper') { m.msg = _fd_useItem(k, 's3') || ''; m.msgT = 2; } else { m.item = k; m.scr = 'target'; m.tsel = 0; }
      }
      break;
    }
    case 'target': {
      const docs = _fd_menuDoctors();
      const r = _fd_nav(m, 'tsel', docs.length, 114, 134, 196, 18);
      if (r === 'back') { m.scr = 'items'; Sfx('cancel'); break; }
      if (r === 'ok') { m.msg = _fd_useItem(m.item, docs[m.tsel]) || ''; m.msgT = 2; if (S.items[m.item] <= 0) m.scr = 'items'; else if (m.msg.indexOf('Used') !== 0) Sfx('bump'); }
      break;
    }
    case 'status':
      if (In.pressed('a') || In.pressed('b') || In.pressed('menu') || In.tapped) { m.scr = 'main'; Sfx('cancel'); }
      break;
    case 'settings':
      { const r = _fd_settingsUpdate(m.st, _FD_SET_X, _FD_SET_Y, _FD_SET_W, _FD_SET_RH, _FD_BAR_X, _FD_BAR_W); if (r === 'back') { m.scr = 'main'; Sfx('cancel'); } else if (r === 'controls') { m.scr = 'controls'; m.cs = _fd_ctlNew(); Sfx('confirm'); } }
      break;
    case 'controls':
      if (_fd_ctlUpdate(m.cs, dt) === 'back') { m.scr = 'settings'; Sfx('cancel'); }
      break;
    case 'quit': {
      const r = _fd_nav(m, 'qsel', 2, 114, 68, 100, 16);
      if (r === 'back') { m.scr = 'main'; Sfx('cancel'); }
      else if (r === 'ok') { if (m.qsel === 0) { Sfx('confirm'); F.menu = null; UI.title(); } else { m.scr = 'main'; Sfx('cancel'); } }
      break;
    }
  }
}
function _fd_menuRows(x0, y0, rw, rh, labels, sel, disabled) {
  labels.forEach((l, i) => {
    const y = y0 + i * rh, s = sel === i, dis = disabled && disabled[i];
    if (s) px(g, x0 + 1, y, rw - 2, rh - 1, 'rgba(255,215,122,.16)');
    text(l, x0 + 12, y + Math.floor((rh - 8) / 2), dis ? '#7a7490' : s ? '#ffd77a' : '#f4ecd8');
    if (s) text('}', x0 + 3, y + Math.floor((rh - 8) / 2), '#ffd77a');
  });
}
function _fd_statCard(id, x, y, w) {
  const p = S.party[id];
  box(x, y, w, 62);
  try { btnGlyph(g, id === 's2' ? 'a' : 'b', x + 6, y + 6); } catch (e) { }
  text(p.name, x + 22, y + 8, '#ffd77a'); text('Lv ' + p.lvl, x + w - 8, y + 8, '#f4ecd8', { align: 'right' });
  text('HP', x + 8, y + 22, '#c8c0e0'); bar(x + 26, y + 23, 54, 5, p.hp, p.maxhp, '#6ee07a'); text(p.hp + '/' + p.maxhp, x + 86, y + 22, '#f4ecd8');
  text('SP', x + 8, y + 33, '#c8c0e0'); bar(x + 26, y + 34, 54, 5, p.sp, p.maxsp, '#5aa8ff'); text(p.sp + '/' + p.maxsp, x + 86, y + 33, '#f4ecd8');
  text('POW ' + p.pow, x + 8, y + 46, '#f4ecd8'); text('DEF ' + p.def, x + 52, y + 46, '#f4ecd8'); text('XP ' + p.xp, x + 96, y + 46, '#f4ecd8');
}
function _fd_fmtTime(s) { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return h + ':' + (m < 10 ? '0' : '') + m + ':' + (ss < 10 ? '0' : '') + ss; }
function _fd_menuDraw() {
  const m = F.menu;
  g.globalAlpha = .6; px(g, 0, 0, W, H, '#05040a'); g.globalAlpha = 1;
  box(8, 22, 96, 100);
  text('PAUSED', 56, 27, '#ffd77a', { align: 'center' });
  _fd_menuRows(10, 36, 92, 14, _FD_MAIN, m.scr === 'main' ? m.sel : -1);
  box(8, 126, 96, 46);
  const mp = F.map || {};
  text(mp.name || '', 14, 131, '#c8c0e0'); text('Time ' + _fd_fmtTime(S.playTime), 14, 142, '#f4ecd8');
  try { drawIcon(g, 'shard', 12, 153); } catch (e) { }
  text(String(S.shards), 28, 156, '#f4ecd8'); try { drawIcon(g, 'file', 50, 153); } catch (e) { } text(String(S.files), 66, 156, '#f4ecd8');
  const sc = m.scr;
  if (sc === 'items' || sc === 'target') {
    box(110, 22, 202, 148);
    text('ITEMS', 211, 27, '#ffd77a', { align: 'center' });
    _fd_menuRows(114, 34, 196, 16, _FD_ITEMS.map(k => ITEMS[k].name + '  x' + S.items[k]), sc === 'items' ? m.isel : -1, _FD_ITEMS.map(k => S.items[k] <= 0));
    const k = _FD_ITEMS[m.isel];
    const lines = wrap((ITEMS[k] || {}).desc || '', 190);
    lines.slice(0, 2).forEach((l, i) => text(l, 116, 101 + i * 9, '#c8c0e0'));
    if (sc === 'target') {
      box(110, 120, 202, 50);
      text('Use ' + ITEMS[m.item].name + ' on:', 116, 123, '#ffd77a');
      _fd_menuDoctors().forEach((id, i) => {
        const p = S.party[id], y = 134 + i * 18, s = m.tsel === i;
        if (s) px(g, 115, y, 192, 17, 'rgba(255,215,122,.16)');
        try { btnGlyph(g, id === 's2' ? 'a' : 'b', 118, y + 2); } catch (e) { }
        text(p.name, 132, y + 1, s ? '#ffd77a' : '#f4ecd8');
        bar(132, y + 12, 50, 3, p.hp, p.maxhp, '#6ee07a'); text(p.hp + '/' + p.maxhp, 186, y + 9, '#f4ecd8');
        bar(232, y + 12, 36, 3, p.sp, p.maxsp, '#5aa8ff'); text(p.sp + '/' + p.maxsp, 272, y + 9, '#f4ecd8');
      });
    }
  } else if (sc === 'status') {
    const docs = _fd_menuDoctors();
    docs.forEach((id, i) => _fd_statCard(id, 112, 22 + i * 66, 198));
    text('Shards ' + S.shards + '   Files ' + S.files + '/' + _fd_totals().files, 120, 156, '#f4ecd8');
  } else if (sc === 'settings') {
    box(110, 22, 202, 92); text('SETTINGS', 211, 27, '#ffd77a', { align: 'center' });
    _fd_settingsDraw(m.st, _FD_SET_X, _FD_SET_Y, _FD_SET_W, _FD_SET_RH, _FD_BAR_X, _FD_BAR_W);
  } else if (sc === 'controls') {
    _fd_ctlDraw(m.cs);
  } else if (sc === 'quit') {
    box(110, 40, 202, 62); text('Quit to the title screen?', 211, 46, '#ffd77a', { align: 'center' });
    text('Unsaved progress is lost.', 211, 56, '#c8c0e0', { align: 'center' });
    _fd_menuRows(114, 68, 100, 16, ['Yes', 'No'], m.qsel);
  }
  if (m.msgT > 0) { const w = textW(m.msg) + 14; box(W / 2 - w / 2, 4, w, 15); text(m.msg, W / 2, 8, '#ffd77a', { align: 'center' }); }
}

// ============================================================
// UI: title, cards, game over, victory
// ============================================================
function _fd_totals() {
  let shards = 0, files = 0;
  try {
    for (const k in MAPS) {
      const m = MAPS[k]; if (!m || !m.tiles || !m.legend) continue;
      for (const row of m.tiles) for (const ch of String(row)) {
        const d = m.legend[ch]; if (!d || typeof d !== 'object') continue;
        const t = d.t || d.type;
        if (t === 'shard') shards++; else if (t === 'file') files++;
        else if ((t === 'cube' || t === 'chest') && d.give === 'shard') shards += d.n || 1;
      }
    }
  } catch (e) { }
  return { shards, files };
}
function _fd_resetRun() { F.curTrig = null; F.cs = null; F.queue = []; F.menu = null; F.swirl = null; F.camLock = null; F.camPan = null; F.partyVis = true; Dlg.active = false; Dlg.top = false; Fx.fade = 0; Fx.flashT = 0; F.fx = []; }
function _fd_menuList(x, y0, rh, labels, sel, w, center) {
  labels.forEach((l, i) => {
    const y = y0 + i * rh, s = i === sel;
    if (s) { px(g, x - w / 2, y - 2, w, rh - 1, 'rgba(255,215,122,.18)'); text('}', x - w / 2 + 6, y + 1, '#ffd77a'); text('{', x + w / 2 - 12, y + 1, '#ffd77a'); }
    text(l, x, y + 1, s ? '#ffd77a' : '#f4ecd8', { align: 'center' });
  });
}
function _fd_hitList(x, y0, rh, n, w) {
  if (!In.tapped) return -1;
  if (In.tapX < x - w / 2 || In.tapX > x + w / 2) return -1;
  const i = Math.floor((In.tapY - (y0 - 2)) / rh);
  return i >= 0 && i < n ? i : -1;
}

// ---- title ----
const TitleScene = {
  t: 0, sel: 0, sub: null, st: { sel: 0 }, musicOn: false,
  items() { return Save.exists() ? ['New Game', 'Continue', 'Settings'] : ['New Game', 'Settings']; },
  update(dt) {
    this.t += dt;
    if (!this.musicOn && In.anyHit) { this.musicOn = true; Music('title'); }
    if (this.sub === 'settings') {
      const r = _fd_settingsUpdate(this.st, 70, 92, 180, 15, 150, 80); if (r === 'back') { this.sub = null; Sfx('cancel'); } else if (r === 'controls') { this.sub = 'controls'; this.cs = _fd_ctlNew(); Sfx('confirm'); }
      return;
    }
    if (this.sub === 'controls') { if (_fd_ctlUpdate(this.cs, dt) === 'back') { this.sub = 'settings'; Sfx('cancel'); } return; }
    const its = this.items(), n = its.length;
    if (this.sel >= n) this.sel = 0;
    if (In.pressed('up')) { this.sel = (this.sel + n - 1) % n; Sfx('blip'); }
    if (In.pressed('down')) { this.sel = (this.sel + 1) % n; Sfx('blip'); }
    const tp = _fd_hitList(160, 108, 14, n, 120);
    let ok = In.pressed('a') || In.pressed('b') || In.pressed('menu');
    if (tp >= 0) { this.sel = tp; ok = true; }
    if (ok && this.t > .25) {
      Sfx('confirm');
      const it = its[this.sel];
      if (it === 'New Game') _fd_newGame();
      else if (it === 'Continue') _fd_continue();
      else { this.sub = 'settings'; this.st = { sel: 0 }; }
    }
  },
  draw() {
    try { drawTitleBG(g, this.t); } catch (e) { px(g, 0, 0, W, H, '#10082a'); }
    try { drawLogo(g, 160, 18, this.t); } catch (e) { }
    if (this.sub === 'settings') {
      box(60, 70, 200, 90); text('SETTINGS', 160, 76, '#ffd77a', { align: 'center' });
      _fd_settingsDraw(this.st, 70, 92, 180, 15, 150, 80);
      return;
    }
    if (this.sub === 'controls') { _fd_ctlDraw(this.cs); return; }
    const its = this.items();
    px(g, 100, 104, 120, its.length * 14 + 6, 'rgba(8,5,20,.55)');
    _fd_menuList(160, 108, 14, its, this.sel, 116);
    if (Math.floor(this.t * 2) % 2) { btnGlyph(g, 'a', 160 - 52, 158); text('/ tap to select', 160 - 34, 160, '#9a90c0'); }
    text('Fan tribute to The Three Doctors (1972-73)', 160, 171, '#6a6090', { align: 'center', shadow: false });
  }
};
function _fd_newGame() {
  S = newGameState(); _fd_resetRun(); F.map = null;
  _fd_card = { bg: 'black', lines: [], t: 0 };
  setScene(CardScene);
  if (typeof STORY !== 'undefined' && STORY && typeof STORY.intro === 'function') F.run('intro');
  else F.run(function* () { F.enter('hq'); });
}
function _fd_continue() {
  if (!Save.load()) { _fd_newGame(); return; }
  _fd_resetRun(); F.map = null;
  if (!S.party.s2.joined && S.lead === 's2') S.lead = 's3';
  Fx.fade = 1; const tx = S.x, ty = S.y;
  setScene(CardScene); _fd_card = { bg: 'black', lines: [], t: 0 };
  F.run(function* () { F.enter(S.area, tx, ty); yield* fadeIn(.6); });
}

// ---- cards ----
let _fd_card = null;
const _fd_stars = (() => { const a = []; let s = 12345; const r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; for (let i = 0; i < 80; i++) a.push({ x: r() * W, y: r() * H, s: r() < .2 ? 2 : 1, ph: r() * 6, sp: .5 + r() }); return a; })();
function _fd_drawCardBG(bg, t) {
  if (bg === 'vortex') { try { drawTitleBG(g, t); } catch (e) { px(g, 0, 0, W, H, '#10082a'); } g.globalAlpha = .55; px(g, 0, 0, W, H, '#000'); g.globalAlpha = 1; return; }
  if (bg === 'gallifrey') {
    const bands = ['#1a0a1e', '#2a0f26', '#40142a', '#5c1c2a', '#7a2a28', '#a04a2a'];
    for (let i = 0; i < bands.length; i++) px(g, 0, i * 20, W, 21, bands[i]);
    for (const s of _fd_stars) if (s.y < 70) { g.globalAlpha = .4 + .4 * Math.sin(t * s.sp + s.ph); px(g, s.x, s.y, s.s, s.s, '#ffe8c0'); } g.globalAlpha = 1;
    px(g, 0, 120, W, 60, '#14060e');
    for (let i = 0; i < 12; i++) { const x = i * 28 + 4, h = 20 + ((i * 37) % 30); px(g, x, 120 - h, 14, h, '#1e0a16'); px(g, x + 5, 120 - h - 6, 4, 6, '#1e0a16'); if (i % 2) px(g, x + 4, 128 - h, 2, 3, '#ffcf70'); }
    const dx = 160, dy = 120; for (let r = 30; r > 0; r -= 2) { const w = Math.round(Math.sqrt(30 * 30 - (30 - r) * (30 - r)) * 1.2); px(g, dx - w, dy - r, w * 2, 2, r % 4 ? '#2a1020' : '#3a1a30'); }
    px(g, 130, 120, 60, 60, '#0e040a'); return;
  }
  px(g, 0, 0, W, H, bg === 'stars' ? '#04030c' : '#000');
  if (bg === 'stars') for (const s of _fd_stars) { g.globalAlpha = .35 + .55 * Math.abs(Math.sin(t * s.sp + s.ph)); px(g, (s.x - t * 3 * s.sp + W * 4) % W, s.y, s.s, s.s, '#dfe8ff'); } g.globalAlpha = 1;
}
const CardScene = {
  update(dt) {
    _fd_tickCs(dt);
    const c = _fd_card; if (!c) return;
    c.t += dt;
    if (c.lines.length && !c.done && c.t > .3 && !c.out && In.confirm()) { if (c.t < c.reveal) c.t = c.reveal; else c.done = true; }
    if (c.lines.length && !c.done && c.auto && c.t > c.reveal + c.auto) c.done = true;
  },
  draw() {
    const c = _fd_card; if (!c) { px(g, 0, 0, W, H, '#000'); return; }
    _fd_drawCardBG(c.bg, c.t + F.time);
    if (!c.lines.length) return;
    const lh = 12, total = c.lines.length * lh, y0 = Math.round(H / 2 - total / 2) - 4;
    const fadeOut = c.out ? clamp(1 - (c.t - c.outT) / .35, 0, 1) : 1;
    c.lines.forEach((l, i) => {
      const a = clamp((c.t - i * .55) / .7, 0, 1) * fadeOut; if (a <= 0 || l === '') return;
      g.globalAlpha = a;
      const gold = l[0] === '*'; const s = gold ? l.slice(1) : l;
      text(s, W / 2, y0 + i * lh, gold ? '#ffd77a' : (c.col || '#f4ecd8'), { align: 'center', shadow: '#000' });
    });
    g.globalAlpha = 1;
    if (c.t > c.reveal && !c.out && Math.floor(c.t * 2.5) % 2) text('|', W / 2, H - 16, '#ffd77a', { align: 'center', shadow: false });
  }
};

const UI = {
  title() {
    _fd_resetRun(); F.map = null;
    TitleScene.t = 0; TitleScene.sel = 0; TitleScene.sub = null; TitleScene.musicOn = false;
    setScene(TitleScene); Music('title');
  },
  *card(lines, opts) {
    opts = opts || {};
    if (typeof lines === 'string') lines = [lines];
    const out = [];
    for (const l of (lines || [])) { if (l === '') out.push(''); else for (const w of wrap(String(l).replace(/^\*/, ''), 280)) out.push(String(l)[0] === '*' ? '*' + w : w); }
    const prev = scene, inCard = prev === CardScene, bg = opts.bg || 'black';
    if (opts.music) Music(opts.music);
    if (!inCard) { yield* fadeOut(.35); setScene(CardScene); _fd_card = { bg, lines: [], t: 0 }; }
    else if (_fd_card && _fd_card.bg !== bg && _fd_card.bg !== undefined) { yield* fadeOut(.3); }
    _fd_card = { bg, lines: out, t: 0, done: false, out: false, reveal: out.length * .55 + .3, auto: opts.auto || 0, col: opts.color || opts.col };
    const c = _fd_card;
    yield* fadeIn(.35);
    yield () => c.done;
    c.out = true; c.outT = c.t;
    yield .4;
    if (!inCard) { yield* fadeOut(.3); if (scene === CardScene) setScene(prev); yield* fadeIn(.3); }
    else c.lines = [];
  },
  gameOver() {
    _fd_resetRun();
    GameOverScene.t = 0; GameOverScene.sel = 0;
    setScene(GameOverScene); Music('gameover');
  },
  victory() {
    _fd_resetRun();
    VictoryScene.init();
    setScene(VictoryScene); Music('ending');
  }
};

const GameOverScene = {
  t: 0, sel: 0,
  update(dt) {
    this.t += dt;
    if (this.t < 1.8) return;
    if (In.pressed('up') || In.pressed('down') || In.pressed('left') || In.pressed('right')) { this.sel = 1 - this.sel; Sfx('blip'); }
    const tp = _fd_hitList(160, 112, 16, 2, 120);
    let ok = In.pressed('a') || In.pressed('b') || In.pressed('menu');
    if (tp >= 0) { this.sel = tp; ok = true; }
    if (!ok) return;
    Sfx('confirm');
    if (this.sel === 1) { UI.title(); return; }
    // Continue
    let name = S.area;
    if (Save.exists() && Save.load()) { _fd_resetRun(); F.map = null; Fx.fade = 1; const tx = S.x, ty = S.y; setScene(CardScene); _fd_card = { bg: 'black', lines: [], t: 0 }; F.run(function* () { F.enter(S.area, tx, ty); yield* fadeIn(.6); }); }
    else {
      _fd_resetRun(); F.map = null;
      for (const id of ['s2', 's3']) { const p = S.party[id]; p.hp = p.maxhp; p.sp = p.maxsp; }
      if (!name || !(typeof MAPS !== 'undefined' && MAPS[name])) name = 'hq';
      Fx.fade = 1; setScene(CardScene); _fd_card = { bg: 'black', lines: [], t: 0 };
      F.run(function* () { F.enter(name); yield* fadeIn(.6); });
    }
  },
  draw() {
    px(g, 0, 0, W, H, '#05030a');
    for (const s of _fd_stars) { g.globalAlpha = .25 + .3 * Math.abs(Math.sin(this.t * s.sp + s.ph)); px(g, (s.x + this.t * 4 * s.sp) % W, (s.y + this.t * 2) % H, s.s, s.s, '#8a6a9a'); }
    g.globalAlpha = 1;
    const a = clamp(this.t / 1.2, 0, 1);
    g.globalAlpha = a;
    text('GAME OVER', 160, 50, '#e04a4a', { align: 'center', shadow: '#300' });
    text('The Doctors are lost in time...', 160, 70, '#f4ecd8', { align: 'center' });
    g.globalAlpha = 1;
    if (this.t >= 1.8) _fd_menuList(160, 112, 16, [Save.exists() ? 'Continue' : 'Retry area', 'Title'], this.sel, 116);
  }
};

const VictoryScene = {
  t: 0, lines: [], stats: null, y: 0, done: false,
  init() {
    this.t = 0; this.done = false; this.y = H + 10;
    const tot = _fd_totals();
    this.lines = [
      '*THE OMEGA PARADOX', '', 'A fan retelling of', 'THE THREE DOCTORS', '', '',
      '*Two Doctors, one plan.', '',
      'The Second Doctor and the Third Doctor', 'stood against the will of Omega,', 'and found that the bravest thing', 'is to listen to each other.', '', '',
      '*Thank you for playing!', '', '', '*YOUR JOURNEY', ''
    ];
    const pl = S.party;
    this.stats = [
      ['Play time', _fd_fmtTime(S.playTime)],
      ['Doctor levels', pl.s2.lvl + '  /  ' + pl.s3.lvl],
      ['Chronon Shards', S.shards + ' / ' + tot.shards],
      ['Secret UNIT files', S.files + ' / ' + tot.files]
    ];
  },
  update(dt) {
    this.t += dt;
    const end = this.lines.length * 11 + 4 * 14 + 40;
    if (!this.done) {
      this.y -= dt * (In.down('a') || In.down('b') ? 50 : 16);
      if (this.y < H - end + 10) { this.y = H - end + 10; this.done = true; this.doneT = 0; }
    } else this.doneT += dt;
    if (this.done && this.doneT > 1.5 && (In.pressed('a') || In.pressed('b') || In.pressed('menu') || In.tapped)) { Sfx('confirm'); UI.title(); }
  },
  draw() {
    px(g, 0, 0, W, H, '#04030c');
    for (const s of _fd_stars) { g.globalAlpha = .3 + .5 * Math.abs(Math.sin(this.t * s.sp + s.ph)); px(g, (s.x - this.t * 6 * s.sp + W * 4) % W, s.y, s.s, s.s, '#dfe8ff'); }
    g.globalAlpha = 1;
    this.lines.forEach((l, i) => {
      const y = Math.round(this.y + i * 11); if (y < -10 || y > H) return;
      const gold = l[0] === '*'; text(gold ? l.slice(1) : l, 160, y, gold ? '#ffd77a' : '#f4ecd8', { align: 'center' });
    });
    const sy = this.y + this.lines.length * 11 + 4;
    this.stats.forEach((s, i) => { const y = Math.round(sy + i * 14); if (y < -10 || y > H) return; text(s[0], 70, y, '#c8c0e0'); text(s[1], 250, y, '#fff3c8', { align: 'right' }); });
    if (this.done && this.doneT > 1.5 && Math.floor(this.t * 2) % 2) { try { btnGlyph(g, 'a', 154, H - 16); } catch (e) { } }
  }
};
