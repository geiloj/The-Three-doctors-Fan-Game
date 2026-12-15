// ============================================================
// BATTLE (40-battle.js): turn-based scene, enemies, team attacks, Omega
// ============================================================

// attack types: dash hop projectile salvo wave rain erupt overcharge orbs
const ENEMIES = {
  wisp: {
    name: 'Energy Wisp', lvl: 1, hp: 36, pow: 7, def: 1, xp: 3, shards: 1, w: 12, h: 12,
    weak: 'A scrap of the organism. Hit it twice and it scatters.', drop: { tea: .08 },
    attacks: [
      { type: 'dash', mult: 1, wind: .55, w: 3 },
      { type: 'projectile', mult: .8, wind: .5, w: 2, col: '#8cf' }
    ]
  },
  organism: {
    name: 'The Organism', lvl: 2, hp: 220, pow: 12, def: 2, xp: 32, shards: 8, w: 48, h: 40, boss: true, acts: 2,
    weak: 'Pure energy. It lashes out, then recoils: counter its tendrils.', drop: { hamper: .7, tea: 1 },
    attacks: [
      { type: 'dash', mult: 1, wind: .65, w: 3 },
      { type: 'salvo', n: 2, mult: .8, wind: .55, w: 2, col: '#7fe' },
      { type: 'rain', n: 3, mult: .8, w: 2 },
      { type: 'wave', mult: .9, wind: .6, w: 1 }
    ]
  },
  gell: {
    name: 'Gell Guard', lvl: 3, hp: 46, pow: 12, def: 3, xp: 8, shards: 2, w: 20, h: 26,
    weak: 'Slow and heavy. Its eye-bulb is the weak spot.', drop: { tea: .15, biscuit: .1 },
    attacks: [
      { type: 'dash', mult: 1.1, wind: .7, w: 2 },
      { type: 'hop', mult: 1.2, wind: .6, w: 2 },
      { type: 'dash', mult: 1.2, wind: .5, w: 1, fake: true }
    ]
  },
  mote: {
    name: 'Antimatter Mote', lvl: 3, hp: 36, pow: 13, def: 2, xp: 7, shards: 2, w: 12, h: 12,
    weak: 'Unstable. Confuse it and it blasts its own side.', drop: { biscuit: .15 },
    attacks: [
      { type: 'projectile', mult: .9, wind: .4, w: 3, col: '#c8f' },
      { type: 'rain', n: 2, mult: .8, w: 2 },
      { type: 'dash', mult: 1, wind: .4, w: 1 }
    ]
  },
  sentinel: {
    name: 'Gell Sentinel', lvl: 5, hp: 56, pow: 18, def: 5, xp: 16, shards: 4, w: 26, h: 32,
    weak: 'Crystal plates are thick. A scan exposes the seams.', drop: { tea: .2, hamper: .06 },
    attacks: [
      { type: 'dash', mult: 1.2, wind: .8, w: 2 },
      { type: 'wave', mult: 1, wind: .7, w: 2 },
      { type: 'hop', mult: 1.3, wind: .6, w: 2, fake: true }
    ]
  },
  shade: {
    name: 'Singularity Shade', lvl: 7, hp: 64, pow: 22, def: 5, xp: 22, shards: 5, w: 18, h: 28,
    weak: 'A tear in space. It likes to feint before it strikes.', drop: { biscuit: .2, tea: .15 },
    attacks: [
      { type: 'dash', mult: 1.1, wind: .4, w: 3, fake: true },
      { type: 'rain', n: 3, mult: .9, w: 2 },
      { type: 'salvo', n: 3, mult: .8, wind: .4, w: 2, col: '#a6f', irregular: true }
    ]
  },
  colossus: {
    name: 'Gell Colossus', lvl: 6, hp: 255, pow: 18, def: 6, xp: 110, shards: 14, w: 64, h: 64, boss: true, acts: 2,
    weak: 'Enormous and proud. Its slams leave it open: jump on it.', drop: { restore: 1, hamper: .5 },
    attacks: [
      { type: 'hop', mult: 1.2, wind: .7, w: 3 },
      { type: 'wave', mult: 1, wind: .7, w: 3 },
      { type: 'rain', n: 3, mult: .9, w: 2 },
      { type: 'dash', mult: 1.3, wind: .6, w: 1, fake: true }
    ]
  },
  darkside: {
    name: 'The Dark Side', lvl: 8, hp: 340, pow: 22, def: 7, xp: 170, shards: 20, w: 48, h: 56, boss: true, acts: 2,
    weak: "Omega's own rage given shape. It cannot be reasoned with.", drop: { hamper: 1, restore: .5 },
    attacks: [
      { type: 'dash', mult: 1.2, wind: .5, w: 3, fake: true },
      { type: 'salvo', n: 3, mult: .8, wind: .5, w: 2, col: '#f46', irregular: true },
      { type: 'rain', n: 3, mult: .9, w: 2 },
      { type: 'wave', mult: 1, wind: .6, w: 1 },
      { type: 'hop', mult: 1.2, wind: .6, w: 1 }
    ]
  },
  omega: {
    name: 'Omega', lvl: 10, hp: 230, pow: 20, def: 7, xp: 0, shards: 0, w: 32, h: 56, boss: true, omega: true,
    weak: 'His will is all that holds this place together.',
    phases: [
      { name: 'The Creator', hp: 230, acts: 2 },
      { name: 'The Prisoner', hp: 260, acts: 2 },
      { name: 'God of His Own Universe', hp: 280, acts: 2 }
    ],
    attacks: [
      [
        { type: 'salvo', n: 2, mult: .9, wind: .55, w: 3, col: '#fd6' },
        { type: 'erupt', n: 3, mult: .9, w: 3 },
        { type: 'dash', mult: 1.1, wind: .6, w: 2 }
      ],
      [
        { type: 'overcharge', mult: 2, w: 3, cd: 2 },
        { type: 'rain', n: 4, mult: .9, w: 3, debris: true },
        { type: 'salvo', n: 3, mult: 1, wind: .45, w: 2, col: '#f84', irregular: true },
        { type: 'dash', mult: 1.2, wind: .55, w: 2, fake: true }
      ],
      [
        { type: 'orbs', n: 4, mult: 1, wind: .5, w: 3, col: '#fff' },
        { type: 'erupt', n: 4, mult: 1, w: 2 },
        { type: 'wave', mult: 1.1, wind: .6, w: 2 },
        { type: 'dash', mult: 1.3, wind: .5, w: 2, fake: true }
      ]
    ]
  }
};

// ---------- small helpers ----------
let _bt_B = null;
const _bt_btn = a => a.id === 's2' ? 'a' : 'b';
const _bt_bk = a => a.id === 's2' ? 'b' : 'a';
const _bt_need = L => 14 + 10 * (L - 1) + 2 * (L - 1) * (L - 1);
const _bt_GROW = { s2: { hp: 5, sp: 1, pow: 1.1, def: .7 }, s3: { hp: 6, sp: 1, pow: 1.5, def: .8 } };
function* _bt_tween(dur, f) { let e = 0; yield dt => { e += dt; f(Math.min(1, e / dur)); return e >= dur; }; }
function* _bt_say(who, txt, mood) { yield* say(who, txt, mood); yield null; }
function _bt_anim(o, name, dur) { const B = _bt_B; o.anim = name; o.animStart = B.time; o.animUntil = B.time + (dur || .4); }
function _bt_pop(x, y, txt, col, big) { _bt_B.pops.push({ x, y, txt: String(txt), col: col || '#fff', t: 0, life: big ? 1 : .8, big }); }
function _bt_banner(txt, dur) { _bt_B.banner = { txt, t: 0, dur: dur || 1.4 }; }
function _bt_calc(pow, mult, df) { return Math.max(1, Math.round((pow * mult - df) * rnd(.9, 1.1))); }
function _bt_foeDef(e) { return e.exposed > 0 ? e.df * .5 : e.df; }
function _bt_ring(c, x, y, r, col) {
  c.fillStyle = col; const n = Math.max(10, Math.round(r * 5));
  for (let i = 0; i < n; i++) { const an = i / n * 6.2832; c.fillRect(Math.round(x + Math.cos(an) * r), Math.round(y + Math.sin(an) * r), 1, 1); }
}
function _bt_line(c, x1, y1, x2, y2, col, w) {
  const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 2)); c.fillStyle = col;
  for (let i = 0; i <= n; i++) c.fillRect(Math.round(lerp(x1, x2, i / n)), Math.round(lerp(y1, y2, i / n)), w || 2, w || 2);
}
function _bt_ghost(o, kind) { const B = _bt_B; B.ghosts.push({ kind, id: o.id || o.kind, x: o.x, y: o.y, z: o.z || 0, dir: o.dir, t0: B.time, life: .35, anim: o.curAnim || 'attack' }); }

// ---------- creation ----------
function _bt_mkActor(id, x, y) {
  return { id, st: S.party[id], x, y, hx: x, hy: y, z: 0, jz: 0, lz: 0, jumpT: -1, jumpCd: 0, anim: null, animStart: 0, animUntil: 0, flash: 0, alpha: 1, defend: false, tele: null, dir: 'right', curAnim: 'idle', skip: false, lastSel: 0 };
}
function _bt_mkFoe(kind, x, y) {
  const def = ENEMIES[kind] || ENEMIES.wisp; let sz = null;
  try { sz = enemySize(kind); } catch (e) { }
  if (!sz || !sz.w) sz = { w: def.w, h: def.h };
  const e = {
    kind, def, name: def.name, x, y, hx: x, hy: y, z: 0, w: sz.w, h: sz.h, hp: def.hp, maxhp: def.hp, pow: def.pow, df: def.def, lvl: def.lvl,
    boss: !!def.boss, omega: !!def.omega, confused: 0, exposed: 0, vuln: 0, analysed: false, dead: false, dying: false, anim: null, animStart: 0, animUntil: 0, flash: 0, alpha: 0, cd: {}, stunned: false, phase: 1, aura: 0, tele: null
  };
  if (e.omega) { e.hp = e.maxhp = def.phases[0].hp; e.name = def.phases[0].name; e.w = 32; e.h = 56; e.z = 6; }
  return e;
}
function _bt_make(cfg, onEnd) {
  const solo = !S.party.s2.joined;
  const B = {
    cfg, onEnd, time: 0, round: 0, party: [], foes: [], pops: [], ghosts: [], projs: [], haz: [], waves: [], beams: [], rings: [],
    pt: new Particles(), cue: null, gauge: null, ui: null, banner: null, turn: null, hi: null, tele: null, tint: null, white: 0, panel: null,
    evade: false, finished: false, gentle: !S.flags.fought && !cfg.omega && !(cfg.foes && cfg.foes.indexOf('omega') >= 0), solo, team: !solo, bg: cfg.bg || (cfg.foes && cfg.foes[0] === 'omega' ? 'omega' : 'hq'),
    phase: 1, collapse: 0, shift: 0, pz: { fieldDown: false, has: false, hintT: 0, gens: 0 }, rec: null, prevScene: null, co: null, bossBar: null, warn: false,
    alive() { return this.party.filter(a => a.st.hp > 0); },
    liveFoes() { return this.foes.filter(f => !f.dead && f.hp > 0 && !f.dying).sort((p, q) => p.x - q.x); },
    actor(id) { return this.party.find(a => a.id === id); }
  };
  if (!solo) B.party.push(_bt_mkActor('s2', 92, 148));
  B.party.push(_bt_mkActor('s3', solo ? 76 : 60, solo ? 146 : 140));
  const list = (cfg.foes && cfg.foes.length ? cfg.foes : ['wisp']).slice(0, 3);
  const xs = list.length === 1 ? [238] : list.length === 2 ? [206, 258] : [180, 224, 272], ys = [147, 142, 148];
  list.forEach((k, i) => {
    const big = (ENEMIES[k] || {}).w > 40;
    const e = _bt_mkFoe(k, big && list.length === 1 ? 242 : xs[i], k === 'omega' ? 150 : ys[i]);
    B.foes.push(e);
  });
  B.omega = B.foes.find(f => f.omega) || null;
  B.scene = {
    update(dt) { _bt_update(dt); },
    draw() { _bt_draw(); }
  };
  return B;
}

const Battle = {
  cur: null,
  start(cfg, onEnd) {
    cfg = cfg || {};
    const B = _bt_make(cfg, onEnd || function () { });
    _bt_B = B; Battle.cur = B;
    B.prevScene = (scene && scene !== B.scene) ? scene : null;
    Dlg.top = true; Dlg.active = false;
    Music(cfg.music || (B.omega ? 'omega' : cfg.boss ? 'boss' : 'battle'));
    B.co = new Co(_bt_main());
    setScene(B.scene);
  }
};

function _bt_leave(result, noMusic) {
  const B = _bt_B; if (!B || B.left) return; B.left = true; B.finished = true;
  Dlg.top = false; Dlg.active = false; Fx.sx = Fx.sy = 0;
  for (const a of B.party) if (a.st.hp <= 0) a.st.hp = Math.max(1, Math.round(a.st.maxhp * .2));
  if (B.prevScene) setScene(B.prevScene);
  if (!noMusic) { try { if (typeof MAPS !== 'undefined' && MAPS[S.area]) Music(MAPS[S.area].music); } catch (e) { } }
  Battle.cur = null;
  const cb = B.onEnd; try { cb(result); } catch (e) { console.error(e); }
}

// ---------- per-frame world update ----------
function _bt_update(dt) {
  const B = _bt_B; if (!B || B.left) return;
  B.time += dt;
  _bt_step(dt);
  if (B.co && !B.co.done) B.co.update(dt);
}
function _bt_step(dt) {
  const B = _bt_B;
  for (const a of B.party) {
    if (a.jumpCd > 0) a.jumpCd -= dt;
    if (a.flash > 0) a.flash -= dt;
    if (B.evade && a.st.hp > 0 && a.jumpT < 0 && a.jumpCd <= 0 && In.pressed(_bt_btn(a))) { a.jumpT = 0; Sfx('jump'); }
    if (a.jumpT >= 0) {
      a.jumpT += dt;
      if (a.jumpT >= .46) { a.jumpT = -1; a.jz = 0; a.jumpCd = .3; Sfx('land'); } else a.jz = Math.sin(a.jumpT / .46 * Math.PI) * 18;
    }
    if (a.st.hp <= 0) { a.jumpT = -1; a.jz = 0; }
    a.z = a.jz + a.lz;
  }
  for (const e of B.foes) {
    if (e.flash > 0) e.flash -= dt;
    if (e.alpha < 1 && !e.dying) e.alpha = Math.min(1, e.alpha + dt * 3);
  }
  for (let i = B.pops.length - 1; i >= 0; i--) { const p = B.pops[i]; p.t += dt; p.y -= dt * 14; if (p.t > p.life) B.pops.splice(i, 1); }
  B.ghosts = B.ghosts.filter(g2 => B.time - g2.t0 < g2.life);
  B.beams = B.beams.filter(b => (b.t += dt) < b.life);
  B.rings = B.rings.filter(r => (r.t += dt) < r.life);
  if (B.banner) { B.banner.t += dt; if (B.banner.t > B.banner.dur) B.banner = null; }
  B.pt.update(dt);
  // projectiles
  for (const p of B.projs) {
    p.t += dt; const k = Math.min(1, p.t / p.dur);
    p.x = lerp(p.sx, p.tx, k); p.y = lerp(p.sy, p.ty, k) - Math.sin(k * Math.PI) * (p.arc || 0);
    if (Math.random() < .5) B.pt.add({ x: p.x, y: p.y, vx: rnd(-10, 10), vy: rnd(-10, 10), life: .25, col: p.col, size: 1, glow: true });
    if (!p.done && p.t >= p.dur) {
      p.done = true;
      _bt_enemyHit(p.e, p.a, p.mult, 'proj', false);
      B.pt.burst(p.x, p.y, 8, p.col, 60, { glow: true });
      if (!B.projs.some(q => q !== p && !q.done && q.a === p.a)) p.a.tele = null;
    }
  }
  B.projs = B.projs.filter(p => !p.done);
  // ground waves
  for (const w of B.waves) {
    w.x -= w.v * dt;
    if (Math.random() < .8) B.pt.add({ x: w.x + rnd(-3, 3), y: 150 - rnd(0, 6), vx: rnd(-10, 20), vy: -rnd(20, 50), life: .3, col: w.col, size: 2, glow: true });
    for (const a of B.alive()) if (!w.hit[a.id] && w.x <= a.x + 4) { w.hit[a.id] = true; w.res[a.id] = _bt_enemyHit(w.e, a, w.mult, 'wave', false); a.tele = null; }
    if (w.x < 18) w.done = true;
  }
  B.waves = B.waves.filter(w => !w.done);
  // rain / eruptions
  for (const h of B.haz) {
    h.t += dt;
    if (!h.done && h.t >= h.dur) {
      h.done = true; h.fx = 0;
      for (const a of B.alive()) if (Math.abs(a.x - h.x) < 13) h.res = _bt_enemyHit(h.e, a, h.mult, 'haz', false);
      B.pt.burst(h.x, 148, 10, h.kind === 'erupt' ? ['#fd6', '#f84', '#fff'] : ['#ccc', '#889'], 70, { up: 40, g: 120, glow: h.kind === 'erupt' });
      Sfx(h.kind === 'erupt' ? 'antimatter' : 'break'); Fx.shake(2, .12);
      for (const a of B.party) if (a.tele && a.tele.haz === h) a.tele = null;
    }
    if (h.done) h.fx = (h.fx || 0) + dt;
  }
  B.haz = B.haz.filter(h => !h.done || h.fx < .35);
  if (B.tint) { B.tint.t += dt; if (B.tint.t > B.tint.life) B.tint = null; }
  // omega aura / arena
  if (B.omega) {
    const e = B.omega; e.aura = lerp(e.aura, e.auraT || 0, Math.min(1, dt * 3));
    const ct = B.collapseT === undefined ? B.collapse : B.collapseT; B.collapse = lerp(B.collapse, ct, Math.min(1, dt * 1.5));
    const st = B.shiftT || 0; B.shift = lerp(B.shift, st, Math.min(1, dt * 1.2));
  }
}

// ---------- drawing ----------
function _bt_drawDoc(a, o) {
  const B = _bt_B; let anim, t;
  if (a.anim && B.time < a.animUntil) { anim = a.anim; t = B.time - a.animStart; }
  else if (a.st.hp <= 0) { anim = 'ko'; t = B.time; }
  else if (a.jumpT >= 0) { anim = 'jump'; t = a.jumpT; }
  else { anim = 'idle'; t = B.time; }
  if (a.st.hp <= 0 && anim !== 'ko' && anim !== 'victory') anim = 'ko';
  a.curAnim = anim;
  const oo = o || { dir: a.dir, anim, t, z: a.z, active: B.turn === a, flash: a.flash > 0 && Math.floor(B.time * 30) % 2 === 0, alpha: a.alpha };
  try { drawDoctor(g, a.id, a.x, a.y, oo); } catch (e) { _bt_fail(e); px(g, a.x - 6, a.y - 22 - a.z, 12, 22, a.id === 's2' ? '#335' : '#a23'); }
}
function _bt_fail(e) { if (!_bt_fail.once) { _bt_fail.once = true; console.warn('battle draw:', e); } }
function _bt_omegaPose(e, anim) {
  const m = { idle: e.phase >= 3 ? 'float' : 'idle', windup: 'raise', attack: 'cast', hurt: 'hurt', confused: 'stagger', ko: 'vanish' };
  return m[anim] || anim;
}
function _bt_drawFoe(e, ghost) {
  const B = _bt_B; if (e.dead) return;
  let anim, t;
  if (e.anim && B.time < e.animUntil) { anim = e.anim; t = B.time - e.animStart; }
  else { anim = e.confused > 0 ? 'confused' : 'idle'; t = B.time + e.x; }
  if (e.dying) { anim = 'ko'; t = B.time - e.dieT; }
  const al = ghost ? ghost : e.alpha;
  const fl = e.flash > 0 && Math.floor(B.time * 30) % 2 === 0;
  try {
    if (e.omega) {
      const glow = e.glow || (e.phase === 1 ? '#ffd36a' : e.phase === 2 ? '#ff8a3a' : '#ffffff');
      if (e.aura > .05) { g.globalAlpha = Math.min(.5, e.aura * .5); for (let i = 0; i < 3; i++) _bt_ring(g, e.x, e.y - 30 - e.z, 18 + i * 8 + e.aura * 14 + Math.sin(B.time * 6 + i) * 2, glow); g.globalAlpha = 1; }
      drawOmega(g, e.x, e.y - e.z, { pose: _bt_omegaPose(e, anim), t, glow, phase: e.phase, masked: e.phase < 3, alpha: al });
    } else drawEnemy(g, e.kind, e.x, e.y - e.z, { anim, t, dir: -1, flash: fl, alpha: al });
  } catch (err) { _bt_fail(err); px(g, e.x - e.w / 2, e.y - e.h - e.z, e.w, e.h, '#a64'); }
}
function _bt_world() {
  const B = _bt_B;
  g.save(); g.translate(Fx.sx, Fx.sy);
  try { drawBattleBG(g, B.bg, B.time, { phase: B.phase, collapse: B.collapse, shift: B.shift }); }
  catch (e) { _bt_fail(e); px(g, 0, 0, W, H, '#1c1836'); px(g, 0, 150, W, 30, '#2e2848'); }
  // puzzle generator
  if (B.omega && B.phase === 3) {
    try { drawProp(g, 'forcefield', 150, 150, { t: B.time, on: !B.pz.fieldDown }); if (!B.pz.has && !B.rec) drawProp(g, 'recorder', 150, 142, {}); } catch (e) { _bt_fail(e); }
  }
  // hazards (under sprites)
  for (const h of B.haz) {
    const k = Math.min(1, h.t / h.dur);
    if (!h.done) {
      const r = 4 + k * 10; g.globalAlpha = .35 + .3 * k;
      px(g, h.x - r, 147, r * 2, 3, h.kind === 'erupt' ? '#f84' : '#000');
      if (h.kind === 'erupt') { px(g, h.x - r + 2, 148, r * 2 - 4, 1, '#fd6'); }
      g.globalAlpha = 1;
      if (h.kind !== 'erupt' && k > .55) { const yy = lerp(10, 144, (k - .55) / .45); px(g, h.x - 3, yy - 6, 6, 6, h.debris ? '#8a7a9a' : '#7ac'); px(g, h.x - 2, yy - 5, 3, 2, '#fff'); }
      if (h.kind === 'erupt' && Math.floor(B.time * 12) % 2) px(g, h.x - r, 146, 2, 2, '#fff');
    } else {
      const f = h.fx / .35; g.globalAlpha = 1 - f;
      if (h.kind === 'erupt') { const hh = 40 * (1 - f * .5); px(g, h.x - 5, 150 - hh, 10, hh, '#f84'); px(g, h.x - 2, 150 - hh, 4, hh, '#ffe'); }
      else px(g, h.x - 8, 146 - f * 4, 16, 4, '#ccd');
      g.globalAlpha = 1;
    }
  }
  // depth-sorted sprites
  const ents = [];
  for (const a of B.party) ents.push({ y: a.y, f: () => _bt_drawDoc(a) });
  for (const e of B.foes) ents.push({ y: e.y, f: () => _bt_drawFoe(e) });
  ents.sort((p, q) => p.y - q.y);
  // foe shadows when airborne
  for (const e of B.foes) if (!e.dead && e.z > 1) { g.globalAlpha = .35; px(g, e.x - e.w * .3, e.y - 1, e.w * .6, 3, '#000'); g.globalAlpha = 1; }
  // ghosts
  for (const gh of B.ghosts) {
    const age = (B.time - gh.t0) / gh.life; g.globalAlpha = .45 * (1 - age);
    try {
      if (gh.kind === 'doc') drawDoctor(g, gh.id, gh.x, gh.y, { dir: gh.dir, anim: gh.anim, t: B.time - gh.t0, z: gh.z, flash: true, alpha: .8 });
      else { const f = B.foes.find(q => q.kind === gh.id); if (f) drawEnemy(g, f.kind, gh.x, gh.y - gh.z, { anim: 'idle', t: B.time, dir: -1, flash: true, alpha: .8 }); }
    } catch (e) { _bt_fail(e); }
    g.globalAlpha = 1;
  }
  for (const en of ents) en.f();
  // thrown recorder
  if (B.rec) { try { drawProp(g, 'recorder', B.rec.x, B.rec.y, {}); } catch (e) { px(g, B.rec.x - 3, B.rec.y - 3, 6, 2, '#da6'); } }
  // waves
  for (const w of B.waves) { for (let i = 0; i < 4; i++) px(g, w.x + i * 2, 142 - i * 2 + (i % 2), 3, 8 + i * 2, i < 2 ? w.col : '#fff'); px(g, w.x - 4, 148, 14, 3, w.col); }
  // beams
  for (const b of B.beams) { g.globalAlpha = 1 - b.t / b.life; _bt_line(g, b.x1, b.y1, b.x2, b.y2, b.col, b.w || 2); _bt_line(g, b.x1, b.y1, b.x2, b.y2, '#fff', 1); g.globalAlpha = 1; }
  for (const r of B.rings) { g.globalAlpha = 1 - r.t / r.life; _bt_ring(g, r.x, r.y, r.r0 + (r.r1 - r.r0) * (r.t / r.life), r.col); g.globalAlpha = 1; }
  // projectiles
  for (const p of B.projs) { const s = p.size || 5; px(g, p.x - s / 2, p.y - s / 2, s, s, p.col); px(g, p.x - s / 2 + 1, p.y - s / 2 + 1, s - 2, s - 2, '#fff'); }
  B.pt.draw(g, 0, 0);
  // temporal tint
  if (B.tint) { const k = Math.sin(Math.min(1, B.tint.t / B.tint.life) * Math.PI); g.globalAlpha = k * B.tint.a; px(g, -4, -4, W + 8, H + 8, B.tint.col); g.globalAlpha = 1; }
  g.restore();
}
function _bt_foeBar(e) {
  const B = _bt_B; if (e.dead || e.dying) return;
  const hot = B.hi === e || B.foes.length === 1 || e.boss;
  const bw = e.boss ? 56 : 26, x = Math.round(e.x - bw / 2), y = Math.round(e.y - e.h - e.z - (e.omega ? 4 : 11));
  g.globalAlpha = e.alpha;
  if (hot) text(e.name, e.x, y - 9, B.hi === e ? '#ffd77a' : '#f4ecd8', { align: 'center', outline: '#000' });
  bar(x, y, bw, 3, e.hp, e.maxhp, e.omega && e.phase === 3 ? '#fff' : '#e04f5f', '#2a1520');
  if (e.omega && e.phase === 3) px(g, x + Math.round(bw / 2), y - 1, 1, 5, '#ffd77a');
  if (e.analysed || (e.omega && B.phase === 3 && B.pz.has)) text(e.hp + '/' + e.maxhp, e.x, y + 5, '#cfe', { align: 'center' });
  let sx = x;
  if (e.confused > 0) { text('@', sx, y + 12, '#ffe36a'); sx += 7; }
  if (e.exposed > 0) { text('|', sx, y + 12, '#ff6a6a'); sx += 7; }
  if (e.vuln > 0) text('EXPOSED', e.x, e.omega ? y - 19 : y + 12, '#ff6a6a', { align: 'center' });
  g.globalAlpha = 1;
}
function _bt_draw() {
  const B = _bt_B; if (!B || B.left) { px(g, 0, 0, W, H, '#000'); return; }
  _bt_world();
  g.save(); g.translate(Fx.sx, Fx.sy);
  for (const e of B.foes) _bt_foeBar(e);
  // telegraphs: pulsing button icon above the targeted Doctor; same icon above the Doctor whose turn it is
  for (const a of B.party) if (a.st.hp > 0) {
    const top = a.y - (a.id === 's3' ? 30 : 26) - a.z * .3, ic = a.id === 's2' ? 'a' : 'b';
    if (a.tele) {
      const fl = a.tele.fl && Math.floor(B.time * 14) % 2;
      if (!fl) {
        const bob = Math.round(Math.sin(B.time * 14) * 2), gen = B.gentle, pu = Math.sin(B.time * (gen ? 9 : 14)) * .5 + .5;
        if (gen) { g.globalAlpha = .35 + pu * .5; px(g, a.x - 11, top - 25 + bob, 22, 22, '#ff4a4a'); px(g, a.x - 9, top - 23 + bob, 18, 18, '#fff3c8'); g.globalAlpha = 1; }
        text('|', a.x, top - (gen ? 1 : 8) + bob, '#ff4a4a', { align: 'center', outline: '#000' });
        try { btnGlyph(g, ic, a.x - 6, top - 22 + bob); } catch (e) { _bt_fail(e); }
      }
    } else if (B.turn === a && B.ui && !B.cue) {
      const pu = Math.sin(B.time * 6) * .5 + .5, by = Math.round(pu * 2);
      g.globalAlpha = .55 + pu * .45;
      try { btnGlyph(g, ic, a.x - 6, top - 14 - by); } catch (e) { }
      g.globalAlpha = 1;
    }
  }
  // status icons above Doctors
  for (const a of B.party) if (a.st.hp > 0 && a.defend) { try { drawIcon(g, 'defend', a.x + 6, a.y - (a.id === 's3' ? 36 : 32)); } catch (e) { } }
  // pops
  for (const p of B.pops) { const a = p.t > p.life * .7 ? 1 - (p.t - p.life * .7) / (p.life * .3) : 1; g.globalAlpha = Math.max(0, a); text(p.txt, p.x, p.y, p.col, { align: 'center', outline: '#000' }); g.globalAlpha = 1; }
  g.restore();
  _bt_drawUI();
  _bt_hud();
  if (B.banner && !Dlg.active) { const w = textW(B.banner.txt) + 16; box(W / 2 - w / 2, 8, w, 17); text(B.banner.txt, W / 2, 13, '#ffd77a', { align: 'center' }); }
  if (B.panel) _bt_drawPanel();
  if (B.white > 0) { g.globalAlpha = Math.min(1, B.white); px(g, 0, 0, W, H, '#fff'); g.globalAlpha = 1; }
}
function _bt_hud() {
  const B = _bt_B, solo = B.party.length === 1;
  for (const a of B.party) {
    const x = solo ? 83 : (a.id === 's2' ? 4 : 162), y = 155, w = 154, active = B.turn === a, ko = a.st.hp <= 0;
    box(x, y, w, 24, { edge: active ? '#ffd77a' : '#f4ecd8', mid: active ? '#b08a30' : '#6b5f8a' });
    try { btnGlyph(g, a.id === 's2' ? 'a' : 'b', x + 4, y + 3); } catch (e) { }
    text('HP', x + 21, y + 3, '#ff9aa6'); bar(x + 35, y + 5, 54, 4, a.st.hp, a.st.maxhp, ko ? '#555' : '#e04f5f', '#2a1520');
    text(a.st.hp + '/' + a.st.maxhp, x + 93, y + 3, ko ? '#888' : '#f4ecd8');
    text('SP', x + 21, y + 13, '#9ac8ff'); bar(x + 35, y + 15, 54, 4, a.st.sp, a.st.maxsp, '#4f8fe0', '#152038');
    text(a.st.sp + '/' + a.st.maxsp, x + 93, y + 13, '#cfe0ff');
    text('Lv' + a.st.lvl, x + w - 5, y + 3, '#ffd77a', { align: 'right' });
    if (ko) text('KO', x + w - 5, y + 13, '#ff6a6a', { align: 'right' });
    else if (a.id === 's2' && B.pz.has) { try { drawIcon(g, 'recorder', x + w - 17, y + 10); } catch (e) { } }
  }
}
function _bt_rowGeom(a, n) {
  const y = a.id === 's3' ? 82 : 90, w = n * 19; const x = clamp(Math.round(a.x - w / 2), 4, W - 4 - w);
  return { x, y, step: 19 };
}
function _bt_drawUI() {
  const B = _bt_B, ui = B.ui;
  // cue ring
  if (B.cue) {
    const c = B.cue, k = clamp(c.t / c.dur, 0, 1), r = lerp(32, 8, k), late = c.t > c.dur;
    g.save(); g.translate(Fx.sx, Fx.sy);
    const nowOk = Math.abs(c.t - c.dur) < (B.gentle ? .16 : .11); g.globalAlpha = .28; px(g, c.x - 9, c.y - 9, 18, 18, nowOk ? '#7fff9a' : '#ffd77a'); g.globalAlpha = 1;
    for (const dr of [-.5, .5, 0]) { _bt_ring(g, c.x, c.y, 8 + dr, late ? '#ff6a6a' : '#ffd77a'); _bt_ring(g, c.x, c.y, r + dr, nowOk ? '#7fff9a' : '#fff'); }
    if (c.btn2) { try { btnGlyph(g, 'a', c.x - 13, c.y - 6); btnGlyph(g, 'b', c.x + 1, c.y - 6); } catch (e) { } }
    else { try { btnGlyph(g, c.btn === 'a' ? 'a' : 'b', c.x - 6, c.y - 6); } catch (e) { } }
    g.restore();
  }
  if (B.gauge) {
    const q = B.gauge, x = Math.round(q.x - 32), y = Math.round(q.y);
    box(x - 4, y - 14, 72, 28); text(q.label || 'MASH!', x + 32, y - 10, '#ffd77a', { align: 'center' });
    try { btnGlyph(g, q.btn === 'a' ? 'a' : 'b', x - 2, y + 1); } catch (e) { }
    bar(x + 12, y + 4, 50, 6, q.v, q.need, q.v >= q.need ? '#7fff9a' : '#ffd77a', '#222');
    px(g, x + 12 + 50 * .999 - 1, y + 3, 1, 8, '#fff');
    bar(x + 12, y + 12, 50, 1, q.dur - q.t, q.dur, '#888', '#222');
  }
  if (!ui) return;
  if (ui.kind === 'icons') {
    const a = ui.a, n = ui.cmds.length, G = _bt_rowGeom(a, n);
    box(G.x - 3, G.y - 3, n * G.step + 4, 22, { bg: '#120f26' });
    ui.cmds.forEach((c, i) => {
      const x = G.x + i * G.step, sel = i === ui.sel, y = G.y + (sel ? -1 : 0);
      px(g, x, y, 17, 17, sel ? '#ffd77a' : '#3b3358'); px(g, x + 1, y + 1, 15, 15, sel ? '#4a3d78' : '#221c3a');
      g.globalAlpha = c.ok ? 1 : .35;
      try { drawIcon(g, c.icon, x + 2, y + 2); } catch (e) { text(c.label[0], x + 8, y + 5, '#fff', { align: 'center' }); }
      g.globalAlpha = 1;
    });
    const c = ui.cmds[ui.sel];
    const lab = c.label + (c.cost ? ' ' + c.cost + 'SP' : '');
    const lw = Math.max(40, textW(lab) + 12) + 14;
    box(G.x - 3, G.y - 17, lw, 14, { bg: '#120f26' }); text(lab, G.x + 3, G.y - 13, c.ok ? '#ffd77a' : '#8a8a9a');
    try { btnGlyph(g, a.id === 's2' ? 'a' : 'b', G.x - 3 + lw - 14, G.y - 16); } catch (er) { }
  } else if (ui.kind === 'list') {
    const a = ui.a, n = ui.entries.length;
    let w = 90; for (const e of ui.entries) w = Math.max(w, textW(e.label) + textW(e.right || '') + 46);
    const h = n * 11 + 8, G = _bt_rowGeom(a, 5), x = clamp(G.x, 4, W - w - 4), y = G.y - h - 6;
    box(x, y, w, h, { bg: '#120f26' });
    ui.entries.forEach((e, i) => {
      const col = !e.ok ? '#6a6a7a' : i === ui.sel ? '#ffd77a' : '#f4ecd8';
      if (i === ui.sel) text('}', x + 5, y + 5 + i * 11, '#ffd77a');
      if (e.icon) { try { g.globalAlpha = e.ok ? 1 : .4; drawIcon(g, e.icon, x + w - 15, y + 3 + i * 11 - 1); g.globalAlpha = 1; } catch (er) { } }
      text(e.label, x + 14, y + 5 + i * 11, col);
      if (e.right) text(e.right, x + w - 8 - (e.icon ? 12 : 0), y + 5 + i * 11, col, { align: 'right' });
    });
    const cur = ui.entries[ui.sel];
    if (cur && cur.note) {
      let nx = x + w + 4, nw = W - 4 - nx, ls = wrap(cur.note, nw - 12), ny = Math.min(y, 28);
      const ls2 = wrap(cur.note, W - 20), nh2 = ls2.length * 10 + 8;
      if (y - nh2 - 3 >= 28) { nx = 4; nw = W - 8; ls = ls2; ny = y - nh2 - 3; }
      box(nx, ny, nw, ls.length * 10 + 8, { bg: '#120f26' });
      ls.forEach((l, i) => text(l, nx + 6, ny + 4 + i * 10, cur.ok ? '#cfe0ff' : '#ffb0a0'));
    }
  } else if (ui.kind === 'target') {
    const e = ui.foe; g.save(); g.translate(Fx.sx, Fx.sy);
    const bob = Math.round(Math.sin(B.time * 10) * 2);
    text('|', e.x, e.y - e.h - e.z - 34 + bob, '#ffd77a', { align: 'center', outline: '#000' });
    g.restore();
  } else if (ui.kind === 'ally') {
    const a = ui.who, bob = Math.round(Math.sin(B.time * 10) * 2);
    text('|', a.x, a.y - 40 + bob, '#7fff9a', { align: 'center', outline: '#000' });
    text(a.st.name, a.x, a.y - 52, '#7fff9a', { align: 'center' });
  }
}
function _bt_drawPanel() {
  const P = _bt_B.panel, n = Math.floor(P.shown), h = 16 + P.lines.length * 11;
  box(34, 14, 252, h);
  P.lines.forEach((l, i) => {
    if (i >= n) return;
    text(l.t, l.c === 'title' ? 160 : 44, 20 + i * 11, l.c === 'title' ? '#ffd77a' : (l.c || '#f4ecd8'), { align: l.c === 'title' ? 'center' : 'left' });
  });
  if (n >= P.lines.length && Math.floor(_bt_B.time * 3) % 2) text('|', 270, 14 + h - 12, '#ffd77a');
}

// ============================================================
// INPUT HELPERS (timed cues, mash gauges, menus)
// ============================================================
// shrinking-ring cue. returns 'great' | 'ok' | 'miss'
function* _bt_cue(a, x, y, dur, o) {
  o = o || {}; const B = _bt_B, btn = o.btn || _bt_btn(a), win = o.win || (B.gentle ? .16 : .11); if (B.gentle) dur *= 1.3;
  const c = B.cue = { x, y, t: 0, dur, btn };
  Sfx('timing');
  const res = yield dt => {
    c.t += dt;
    if (In.pressed(btn)) { const d = Math.abs(c.t - dur); if (o.strict && (c.t < dur - .38 || c.t > dur + .25)) return { r: 'miss' }; return { r: d <= win ? 'great' : 'ok' }; }
    if (o.strict && (In.pressed('a') || In.pressed('b'))) return { r: 'miss' };
    return c.t > dur + .28 ? { r: 'miss' } : false;
  };
  B.cue = null;
  if (res === 'great') { Sfx('great'); _bt_pop(x, y - 14, 'Great!', '#ffe36a', true); B.pt.burst(x, y, 26, ['#ffe36a', '#fff', '#7fff9a'], 130, { glow: true }); B.rings.push({ x, y, r0: 6, r1: 34, t: 0, life: .4, col: '#fff6c0' }); Fx.flash('#fff6c0', .12); Fx.shake(2, .12); }
  return res;
}
// both buttons at once on one ring (Recorder Gambit)
function* _bt_cueDual(x, y, dur) {
  const B = _bt_B, c = B.cue = { x, y, t: 0, dur, btn: 'a', btn2: true }; let ta = -9, tb = -9;
  Sfx('timing');
  const res = yield dt => {
    c.t += dt; if (In.pressed('a') && ta < 0) ta = c.t; if (In.pressed('b') && tb < 0) tb = c.t;
    if (ta >= 0 && tb >= 0) { const ok = Math.abs(ta - dur) < .4 && Math.abs(tb - dur) < .4 && Math.abs(ta - tb) < .3; return { r: !ok ? 'miss' : (Math.abs(ta - tb) < .12 && Math.abs(c.t - dur) < .25 ? 'great' : 'ok') }; }
    return c.t > dur + .5 ? { r: 'miss' } : false;
  };
  B.cue = null;
  if (res === 'great') { Sfx('great'); _bt_pop(x, y - 14, 'Great!', '#ffe36a', true); }
  return res;
}
// mash a doctor's button. returns number of presses
function* _bt_mash(a, dur, x, y, need, label) {
  const B = _bt_B, btn = _bt_btn(a), q = B.gauge = { x, y, v: 0, need, btn, t: 0, dur, label: label || 'MASH!' };
  Sfx('timing');
  yield dt => {
    q.t += dt;
    if (In.pressed(btn)) { q.v++; Sfx('blip'); B.pt.burst(x + rnd(-20, 20), y - 16, 2, ['#ffe36a', '#fff'], 50, { up: 30 }); }
    return q.t >= dur;
  };
  B.gauge = null;
  if (q.v >= need) Sfx('great');
  return q.v;
}
function _bt_iconAt(ui, tx, ty) {
  const G = _bt_rowGeom(ui.a, ui.cmds.length);
  for (let i = 0; i < ui.cmds.length; i++) { const x = G.x + i * G.step; if (tx >= x - 1 && tx < x + 18 && ty >= G.y - 3 && ty < G.y + 19) return i; }
  return -1;
}
function* _bt_iconMenu(a, cmds, sel) {
  const B = _bt_B, btn = _bt_btn(a), bk = _bt_bk(a), n = cmds.length, ui = B.ui = { kind: 'icons', a, cmds, sel };
  const r = yield dt => {
    if (In.pressed('left') || In.pressed('up')) { ui.sel = (ui.sel + n - 1) % n; Sfx('blip'); }
    if (In.pressed('right') || In.pressed('down')) { ui.sel = (ui.sel + 1) % n; Sfx('blip'); }
    if (In.tapped) { const i = _bt_iconAt(ui, In.tapX, In.tapY); if (i >= 0) { if (i === ui.sel) return { r: i }; ui.sel = i; Sfx('blip'); } }
    if (In.pressed(btn)) return { r: ui.sel };
    if (In.pressed(bk)) return { r: -1 };
    return false;
  };
  B.ui = null; yield null;
  return r;
}
// vertical list. entries {label,right,ok,note,icon}. returns index or -1
function* _bt_listMenu(a, entries) {
  const B = _bt_B, btn = _bt_btn(a), bk = _bt_bk(a), n = entries.length, ui = B.ui = { kind: 'list', a, entries, sel: Math.max(0, entries.findIndex(e => e.ok)) };
  let r;
  for (;;) {
    r = yield dt => {
      if (In.pressed('up') || In.pressed('left')) { ui.sel = (ui.sel + n - 1) % n; Sfx('blip'); }
      if (In.pressed('down') || In.pressed('right')) { ui.sel = (ui.sel + 1) % n; Sfx('blip'); }
      if (In.tapped) {
        const G = _bt_rowGeom(a, 5); let w = 90; for (const e of entries) w = Math.max(w, textW(e.label) + textW(e.right || '') + 46);
        const h = n * 11 + 8, x = clamp(G.x, 4, W - w - 4), y = G.y - h - 6, i = Math.floor((In.tapY - y - 3) / 11);
        if (In.tapX >= x && In.tapX < x + w && i >= 0 && i < n) { if (i === ui.sel) return { r: i }; ui.sel = i; Sfx('blip'); }
      }
      if (In.pressed(btn)) return { r: ui.sel };
      if (In.pressed(bk)) return { r: -1 };
      return false;
    };
    yield null;
    if (r >= 0 && !entries[r].ok) { Sfx('cancel'); _bt_banner(entries[r].why || 'Not available.', 1.2); continue; }
    break;
  }
  B.ui = null;
  return r;
}
function* _bt_pickFoe(a) {
  const B = _bt_B, foes = B.liveFoes();
  if (foes.length <= 1) return foes[0] || null;
  let i = Math.max(0, foes.indexOf(B.hi)); const btn = _bt_btn(a), bk = _bt_bk(a), ui = B.ui = { kind: 'target', a, foe: foes[i] };
  const r = yield dt => {
    if (In.pressed('left') || In.pressed('up')) { i = (i + foes.length - 1) % foes.length; Sfx('blip'); }
    if (In.pressed('right') || In.pressed('down')) { i = (i + 1) % foes.length; Sfx('blip'); }
    if (In.tapped) { const j = foes.findIndex(f => Math.abs(In.tapX - f.x) < f.w / 2 + 6 && In.tapY < f.y + 6 && In.tapY > f.y - f.h - 14); if (j >= 0) { if (j === i) return { r: foes[i] }; i = j; Sfx('blip'); } }
    ui.foe = B.hi = foes[i];
    if (In.pressed(btn)) return { r: foes[i] };
    if (In.pressed(bk)) return { r: null };
    return false;
  };
  B.ui = null; B.hi = null; yield null;
  return r;
}
function* _bt_pickAlly(a, cands) {
  const B = _bt_B; if (cands.length === 1 && false) return cands[0];
  let i = Math.max(0, cands.indexOf(a)); const btn = _bt_btn(a), bk = _bt_bk(a), ui = B.ui = { kind: 'ally', a, who: cands[i] };
  const r = yield dt => {
    if (In.pressed('left') || In.pressed('up') || In.pressed('right') || In.pressed('down')) { i = (i + 1) % cands.length; Sfx('blip'); }
    if (In.tapped) { const j = cands.findIndex(f => Math.abs(In.tapX - f.x) < 14 && In.tapY < f.y + 4 && In.tapY > f.y - 36); if (j >= 0) { if (j === i) return { r: cands[i] }; i = j; Sfx('blip'); } }
    ui.who = cands[i];
    if (In.pressed(btn)) return { r: cands[i] };
    if (In.pressed(bk)) return { r: null };
    return false;
  };
  B.ui = null; yield null;
  return r;
}

// ============================================================
// COMMAND TREE
// ============================================================
function _bt_cmds(a) {
  const B = _bt_B, c = [
    { id: 'attack', label: 'Attack', icon: 'attack', ok: true },
    { id: 'special', label: 'Special', icon: 'special', ok: true },
    { id: 'defend', label: 'Defend', icon: 'defend', ok: true },
    { id: 'item', label: 'Item', icon: 'item', ok: true }
  ];
  if (B.team && B.alive().length > 1) c.push({ id: 'team', label: 'Team', icon: 'team', ok: true });
  return c;
}
function _bt_specials(a) {
  const B = _bt_B, om = B.omega, p3 = om && B.phase === 3, L = [];
  if (a.id === 's2') {
    L.push({ id: 'cosmic', label: 'Cosmic Trickery', cost: 3, tgt: true, note: 'Mash ' + btnName('a') + ' to bamboozle a foe. Confused foes stumble about and take extra hits from the Third Doctor.' });
    if (p3 && B.team && !B.pz.has) L.push({ id: 'fetch', label: 'Fetch Recorder', cost: 0, ok2: B.pz.fieldDown, why: "The force field is up. The Third Doctor must scan it first.", note: 'Mash ' + btnName('a') + ' to pull the recorder out of the generator. The force field must be down.' });
  } else {
    L.push({ id: 'analyse', label: 'Scientific Analysis', cost: 2, tgt: true, note: 'Reveals HP and weakness, and lowers DEF for a few rounds.' });
    if (p3 && B.team && !B.pz.has) L.push({ id: 'scan', label: 'Scan Force Field', cost: 0, ok2: !B.pz.fieldDown, why: 'The field is already down. Quickly, fetch the recorder!', note: 'Drops the force field around the generator.' });
  }
  for (const s of L) { s.ok = a.st.sp >= s.cost && s.ok2 !== false; if (!s.why || a.st.sp < s.cost) s.why = a.st.sp < s.cost ? 'Not enough SP.' : s.why; s.right = s.cost ? s.cost + 'SP' : 'Free'; }
  return L;
}
function _bt_teams(a) {
  const B = _bt_B, om = B.omega, L = [];
  L.push({ id: 'sonic', label: 'Sonic Confusion', cost: 5, tgt: true, note: 'The Second Doctor dazzles with the sonic screwdriver, then the Third lands a heavy strike.' });
  L.push({ id: 'temporal', label: 'Temporal Engineering', cost: 5, tgt: true, note: 'Mash ' + btnName('b') + ' to destabilise time, then the Second Doctor finishes it.' });
  if (S.onePlan) L.push({ id: 'plan', label: 'Two Doctors One Plan', cost: 8, tgt: true, note: 'A chain of alternating cues, ' + btnName('a') + ' then ' + btnName('b') + '. Miss one and the chain ends.' });
  if (om && B.phase === 3) {
    const half = om.hp <= om.maxhp * .5;
    L.push({ id: 'gambit', label: 'Recorder Gambit', cost: 0, tgt: false, ok2: B.pz.has && half, why: !B.pz.has ? 'You need the Second Doctor\'s recorder first.' : "Omega's will must be at half or less.", note: "The Third Doctor taunts, the Second tosses the recorder, then both together as Omega reaches. Needs the recorder and Omega's will at half." });
  }
  for (const s of L) { s.ok = a.st.sp >= s.cost && s.ok2 !== false; s.right = s.cost ? s.cost + 'SP' : 'Free'; if (a.st.sp < s.cost) s.why = 'Not enough SP.'; }
  return L;
}
function* _bt_choose(a) {
  const B = _bt_B; B.turn = a;
  for (;;) {
    const cmds = _bt_cmds(a), i = yield* _bt_iconMenu(a, cmds, a.lastSel);
    if (i < 0) { Sfx('cancel'); continue; }
    a.lastSel = i; const c = cmds[i]; let act = null;
    if (c.id === 'attack') { const t = yield* _bt_pickFoe(a); if (t) act = { type: 'attack', t }; }
    else if (c.id === 'defend') act = { type: 'defend' };
    else if (c.id === 'special' || c.id === 'team') {
      const list = c.id === 'special' ? _bt_specials(a) : _bt_teams(a);
      const k = yield* _bt_listMenu(a, list);
      if (k >= 0) {
        const s = list[k]; let t = null, okk = true;
        if (s.tgt) { t = yield* _bt_pickFoe(a); okk = !!t; }
        if (okk) act = { type: c.id, id: s.id, cost: s.cost, t };
      }
    } else if (c.id === 'item') act = yield* _bt_itemMenu(a);
    if (act) return act;
  }
}
function* _bt_itemMenu(a) {
  const B = _bt_B, ids = Object.keys(ITEMS).filter(id => (S.items[id] || 0) > 0);
  if (!ids.length) { Sfx('cancel'); _bt_banner('No items left.', 1); return null; }
  const down = B.party.some(p => p.st.hp <= 0), hurtN = B.alive().length;
  const entries = ids.map(id => {
    const it = ITEMS[id]; let ok = true, why = '';
    if (id === 'restore') { ok = down; why = 'Nobody is knocked out.'; } else if (!hurtN) ok = false;
    return { id, label: it.name, right: 'x' + S.items[id], ok, why, note: it.desc, icon: id };
  });
  const k = yield* _bt_listMenu(a, entries); if (k < 0) return null;
  const id = ids[k], it = ITEMS[id]; let who = null;
  if (id !== 'hamper') {
    const cands = id === 'restore' ? B.party.filter(p => p.st.hp <= 0) : B.alive();
    who = cands.length === 1 && id === 'restore' ? cands[0] : yield* _bt_pickAlly(a, cands);
    if (!who) return null;
  }
  return { type: 'item', id, who };
}

// ============================================================
// DAMAGE
// ============================================================
function _bt_floor(e) {
  const B = _bt_B; if (!e.omega || e.phase !== 3 || !B.team) return false;
  const s2 = B.actor('s2'); if (s2 && s2.st.hp <= 0 && !(S.items.restore > 0)) return false;
  return true;
}
function _bt_hitFoe(e, dmg, o) {
  o = o || {}; const B = _bt_B; if (e.dead || e.dying) return 0;
  if (e.vuln > 0) dmg *= 2;
  dmg = Math.round(dmg);
  if (_bt_floor(e)) dmg = Math.min(dmg, Math.max(0, e.hp - 1));
  e.hp = Math.max(0, e.hp - dmg); e.flash = .2;
  if (!e.dying) _bt_anim(e, 'hurt', .3);
  const py = e.y - e.h * .8 - e.z;
  if (dmg > 0) _bt_pop(e.x + rnd(-6, 6), py, dmg, o.big ? '#ffe36a' : '#fff', o.big); else _bt_pop(e.x, py, 'Resists', '#aab');
  B.pt.burst(e.x, e.y - e.h * .5 - e.z, o.big ? 18 : 8, o.cols || ['#fff', '#ffd77a'], o.big ? 120 : 70, { glow: true });
  if (!o.quiet) Sfx(o.sfx || 'hit');
  Fx.shake(o.big ? 4 : 1.5, o.big ? .25 : .12);
  return dmg;
}
// returns 'hit' | 'dodge' | 'counter' | 'none'
function _bt_enemyHit(e, a, mult, kind, canCounter) {
  const B = _bt_B; if (a.st.hp <= 0) return 'none';
  if (a.z > 5) {
    if (canCounter && a.jumpT >= 0 && a.jumpT < .22) {
      const d = Math.max(1, Math.round((a.st.pow * .8 - _bt_foeDef(e)) * rnd(.9, 1.1)));
      Sfx('counter'); _bt_pop(a.x, a.y - 44, 'Counter!', '#ff9a3a', true);
      _bt_hitFoe(e, d, { quiet: true, big: true, cols: ['#ff9a3a', '#fff'] });
      e.stunned = true; a.jumpT = .06; Fx.flash('#ffd77a', .1);
      return 'counter';
    }
    Sfx('dodge'); _bt_pop(a.x, a.y - 36 - a.z, 'Miss', '#cfcfdf'); return 'dodge';
  }
  let d = Math.max(1, Math.round((e.pow * mult - a.st.def) * rnd(.9, 1.1)));
  if (a.defend) d = Math.max(1, Math.round(d / 2));
  a.st.hp = Math.max(0, a.st.hp - d); a.flash = .22; a.tele = null; _bt_anim(a, 'hurt', .4);
  _bt_pop(a.x, a.y - 30, d, '#ff6a6a', true); Sfx(a.st.hp <= 0 ? 'ko' : 'hurt'); Fx.shake(3, .2);
  B.pt.burst(a.x, a.y - 14, 8, ['#fff', '#ff6a6a'], 80, {});
  if (a.st.hp <= 0) { B.pt.burst(a.x, a.y - 12, 16, ['#fff', '#aab'], 100, {}); _bt_pop(a.x, a.y - 44, 'KO', '#ff6a6a', true); }
  return 'hit';
}
function* _bt_foeDie(e) {
  const B = _bt_B; e.dying = true; e.dieT = B.time; e.flash = .3; Sfx('ko');
  const cols = e.omega ? ['#fff', '#ffd36a'] : ['#fff', '#ffd77a', '#ff9a3a'];
  B.pt.burst(e.x, e.y - e.h * .5, e.boss ? 40 : 16, cols, e.boss ? 160 : 100, { glow: true, life: 1 });
  if (e.boss) { Fx.shake(5, 1); for (let i = 0; i < 3; i++) { yield .22; B.pt.burst(e.x + rnd(-e.w / 2, e.w / 2), e.y - rnd(0, e.h), 14, cols, 120, { glow: true }); Sfx('explosion'); } Fx.flash('#fff', .25); }
  const d = e.boss ? .7 : .5; yield* _bt_tween(d, k => { e.alpha = 1 - k; });
  e.dead = true;
}
function* _bt_reap() {
  const B = _bt_B, dying = B.foes.filter(f => f.hp <= 0 && !f.dying && !f.dead && !f.omega);
  if (dying.length) yield* all(...dying.map(f => _bt_foeDie(f)));
}

// ============================================================
// ENEMY ATTACKS
// ============================================================
function _bt_pickTarget() { const al = _bt_B.alive(); return al.length ? choice(al) : null; }
function _bt_pickAttack(e) {
  const list = (e.omega ? e.def.attacks[e.phase - 1] : e.def.attacks).filter(k => !(e.cd[k.type] > 0));
  let tot = 0; for (const k of list) tot += k.w; let r = Math.random() * tot;
  for (const k of list) { r -= k.w; if (r <= 0) return k; }
  return list[0];
}
function* _bt_goHome(e, dur) {
  const x0 = e.x, y0 = e.y; _bt_anim(e, 'idle', .01); e.anim = null;
  yield* _bt_tween(dur || .3, k => { e.x = lerp(x0, e.hx, ease(k)); e.y = lerp(y0, e.hy, ease(k)); });
}
function* _bt_foeAttack(e, atk) {
  if (_bt_B.gentle) atk = Object.assign({}, atk, { wind: (atk.wind || .5) * 2 + .7, fake: false, mult: atk.mult * .8 });
  switch (atk.type) {
    case 'dash': yield* _bt_atkDash(e, atk); break;
    case 'hop': yield* _bt_atkHop(e, atk); break;
    case 'projectile': case 'salvo': case 'orbs': yield* _bt_atkSalvo(e, atk); break;
    case 'wave': yield* _bt_atkWave(e, atk); break;
    case 'rain': case 'erupt': yield* _bt_atkRain(e, atk); break;
    case 'overcharge': yield* _bt_atkOvercharge(e, atk); break;
    default: yield* _bt_atkDash(e, atk);
  }
  if (atk.cd) e.cd[atk.type] = atk.cd + 1;
}
function* _bt_atkDash(e, atk) {
  const B = _bt_B, a = _bt_pickTarget(); if (!a) return;
  a.tele = {}; _bt_anim(e, 'windup', atk.wind + (atk.fake ? .6 : .1)); e.auraT = e.omega ? .6 : 0; Sfx('timing');
  yield atk.wind;
  if (atk.fake) { for (let i = 0; i < 5; i++) { a.tele.fl = i % 2 === 0; yield .09; } a.tele.fl = false; Sfx('timing'); }
  _bt_anim(e, 'attack', .7); Sfx('jump');
  const sx = e.x, tx = a.x + e.w * .5 + 4; let last = 0;
  yield* _bt_tween(.3, k => { e.x = lerp(sx, tx, k * k); if (B.time - last > .05) { last = B.time; _bt_ghost(e, 'foe'); } });
  const r = _bt_enemyHit(e, a, atk.mult, 'dash', true); a.tele = null;
  if (r === 'counter') { e.x += 14; yield .5; }
  else yield .25;
  yield* _bt_goHome(e);
}
function* _bt_atkHop(e, atk) {
  const B = _bt_B, a = _bt_pickTarget(); if (!a) return;
  a.tele = {}; _bt_anim(e, 'windup', atk.wind + .2); Sfx('timing'); yield atk.wind;
  const sx = e.x, tx = a.x + e.w * .3, z0 = e.z; _bt_anim(e, 'attack', 1.5); Sfx('jump');
  yield* _bt_tween(.35, k => { e.x = lerp(sx, tx, easeOut(k)); e.z = z0 + Math.sin(k * Math.PI / 2) * 44; });
  if (atk.fake) { for (let i = 0; i < 4; i++) { a.tele.fl = i % 2 === 0; yield .1; } a.tele.fl = false; Sfx('timing'); } else yield .08;
  yield* _bt_tween(.2, k => { e.z = z0 + (1 - k * k) * 44; });
  e.z = z0;
  const r = _bt_enemyHit(e, a, atk.mult, 'hop', true); a.tele = null;
  B.pt.burst(e.x, e.y, 10, ['#ccc', '#889'], 70, { up: 30, g: 120 }); Fx.shake(3, .2); Sfx('break');
  if (r === 'counter') { yield .5; } else yield .25;
  yield* _bt_goHome(e);
}
function* _bt_atkSalvo(e, atk) {
  const B = _bt_B, n = atk.n || 1; let al = B.alive(); if (!al.length) return;
  let who = Math.floor(Math.random() * al.length);
  for (let i = 0; i < n; i++) {
    al = B.alive(); if (!al.length) return;
    const a = al.length > 1 ? al[(who + i) % al.length] : al[0];
    a.tele = {}; _bt_anim(e, i === 0 ? 'windup' : 'windup', .5); Sfx('timing');
    yield i === 0 ? atk.wind : .3;
    _bt_anim(e, 'attack', .4); Sfx('antimatter');
    B.projs.push({ e, a, mult: atk.mult, col: atk.col || '#8cf', sx: e.x - 8, sy: e.y - e.h * .55 - e.z, tx: a.x, ty: a.y - 12, t: 0, dur: atk.irregular ? rnd(.42, .75) : .55, size: atk.type === 'orbs' ? 7 : 5, arc: atk.type === 'orbs' ? 18 : 0 });
    const gap = (al.length > 1 ? .5 : .85) * (atk.irregular ? rnd(.85, 1.4) : 1);
    if (i < n - 1) yield gap;
  }
  yield () => !B.projs.length;
  yield .25; e.anim = null;
}
function* _bt_atkWave(e, atk) {
  const B = _bt_B, al = B.alive(); if (!al.length) return;
  for (const a of al) a.tele = {};
  _bt_anim(e, 'windup', atk.wind + .2); Sfx('timing'); yield atk.wind;
  _bt_anim(e, 'attack', .6); Fx.shake(3, .25); Sfx('break');
  const w = { x: e.x - e.w * .4, v: 125, mult: atk.mult, e, hit: {}, res: {}, col: atk.col || '#ffb84a' }; B.waves.push(w);
  yield () => !B.waves.length;
  for (const a of B.party) a.tele = null;
  yield .3; e.anim = null;
}
function* _bt_atkRain(e, atk) {
  const B = _bt_B, al = B.alive(); if (!al.length) return;
  const erupt = atk.type === 'erupt', n = atk.n || 3, step = al.length > 1 ? .5 : .88;
  _bt_anim(e, 'windup', .7); e.auraT = e.omega ? .5 : 0; Sfx('timing'); if (erupt) Sfx('antimatter');
  yield .55; _bt_anim(e, 'attack', n * step + .6);
  const start = B.time; let first = true;
  for (let i = 0; i < n; i++) {
    const cur = B.alive(); if (!cur.length) break;
    const a = cur[(i + (first ? 0 : 0)) % cur.length], decoy = (i === 1 && cur.length === 1) || (i === 2 && cur.length > 1 && atk.debris);
    const x = decoy ? clamp(a.x + choice([-1, 1]) * irnd(26, 60), 24, 190) : a.x;
    const h = { e, x, t: 0, dur: .95, kind: erupt ? 'erupt' : 'fall', mult: atk.mult, debris: atk.debris };
    B.haz.push(h); if (!decoy) a.tele = { haz: h };
    Sfx('timing'); if (i < n - 1) yield step;
  }
  yield () => !B.haz.some(h => !h.done);
  for (const a of B.party) a.tele = null;
  yield .3; e.anim = null; e.auraT = 0;
}
function* _bt_atkOvercharge(e, atk) {
  const B = _bt_B, al = B.alive(); if (!al.length) return;
  e.auraT = 1.4; _bt_anim(e, 'windup', 2); e.glow = '#ff5a3a'; Sfx('omega');
  _bt_banner('Omega is overcharging!', 1.6);
  for (let i = 0; i < 8; i++) { Fx.shake(1 + i * .25, .2); B.pt.burst(e.x, e.y - 30, 6, ['#ff8a3a', '#fff'], 20 + i * 14, { glow: true }); yield .2; }
  for (const a of B.alive()) a.tele = {};
  Sfx('timing'); yield .35;
  _bt_anim(e, 'attack', .8); Fx.flash('#fff', .2); Fx.shake(5, .4); Sfx('antimatter');
  const w = { x: e.x - 20, v: 300, mult: atk.mult, e, hit: {}, res: {}, col: '#ff7a3a' }; B.waves.push(w);
  yield () => !B.waves.length;
  e.glow = null; e.auraT = 0;
  const rs = Object.values(w.res), all = rs.length && rs.every(r => r === 'dodge');
  if (all) {
    e.vuln = 1; e.skipRest = true; _bt_anim(e, 'confused', 1.4); _bt_banner('Omega is exposed! Double damage!', 2); Sfx('great');
    B.pt.burst(e.x, e.y - 30, 30, ['#fff', '#ffd77a'], 120, { glow: true }); yield 1.4;
  } else yield .4;
  e.anim = null;
}
function* _bt_enemyTurn(e) {
  const B = _bt_B; if (e.dead || e.hp <= 0 || e.dying) return;
  for (const k in e.cd) if (e.cd[k] > 0) e.cd[k]--;
  if (e.confused > 0) {
    e.confused--; _bt_pop(e.x, e.y - e.h - 6, 'Confused!', '#ffe36a');
    const others = B.liveFoes().filter(f => f !== e);
    if (others.length && Math.random() < .55) {
      const v = choice(others), sx = e.x; Sfx('confuse');
      yield* _bt_tween(.3, k => { e.x = lerp(sx, v.x + v.w * .5 + e.w * .4, k); });
      _bt_hitFoe(v, Math.max(2, Math.round(e.pow * .6 - v.df)), {});
      yield .35; yield* _bt_goHome(e);
    } else { _bt_anim(e, 'confused', .9); Sfx('confuse'); yield .9; }
    return;
  }
  const acts = e.omega ? e.def.phases[e.phase - 1].acts : (e.def.acts || 1);
  e.skipRest = false;
  for (let i = 0; i < acts; i++) {
    if (!B.alive().length || B.finished) return;
    if (i > 0) yield .25;
    const atk = _bt_pickAttack(e);
    yield* _bt_foeAttack(e, atk);
    e.auraT = 0;
    if (e.stunned) { e.stunned = false; break; }
    if (e.skipRest) break;
  }
}

// ============================================================
// PLAYER ACTIONS
// ============================================================
function* _bt_moveTo(o, x, y, dur, anim) {
  const x0 = o.x, y0 = o.y; if (anim) _bt_anim(o, anim, dur + .02);
  if (o.id) o.dir = x >= x0 ? 'right' : 'left';
  yield* _bt_tween(dur, k => { const q = ease(k); o.x = lerp(x0, x, q); o.y = lerp(y0, y, q); });
  if (o.id) o.dir = 'right';
}
function* _bt_home(a) { yield* _bt_moveTo(a, a.hx, a.hy, .25, 'run'); a.anim = null; a.dir = 'right'; }
function _bt_atkDmg(a, mult, t) {
  let d = _bt_calc(a.st.pow, mult, _bt_foeDef(t));
  if (a.id === 's3' && t.confused > 0) d = Math.round(d * 1.5);
  return d;
}
function* _bt_doAttack(a, t) {
  const B = _bt_B, s2 = a.id === 's2';
  const stX = t.x - t.w * .5 - (s2 ? 22 : 16), stY = t.y + (s2 ? 1 : 0);
  Sfx('step'); yield* _bt_moveTo(a, stX, stY, .3, 'run');
  const cy = t.y - t.h * .5 - t.z;
  const r = yield* _bt_cue(a, t.x, cy, .62);
  if (s2) { _bt_anim(a, 'jump', .2); Sfx('jump'); yield* _bt_tween(.16, k => { a.lz = Math.sin(k * Math.PI) * 13; a.x = stX + k * 10; }); a.lz = 0; }
  _bt_anim(a, 'attack', .4);
  const great = r === 'great'; let d = _bt_atkDmg(a, s2 ? 1.2 : 1.3, t);
  if (great) d = Math.round(d * 1.5); else if (r === 'miss') d = Math.max(1, Math.round(d * .8));
  _bt_hitFoe(t, d, { sfx: great ? 'crit' : 'hit', big: great });
  if (great) {
    a.st.sp = Math.min(a.st.maxsp, a.st.sp + 1); _bt_pop(a.x, a.y - 40, '+1 SP', '#9ac8ff');
    yield .16;
    if (!t.dead && t.hp > 0) { _bt_anim(a, 'attack', .3); _bt_hitFoe(t, Math.max(1, Math.round(_bt_atkDmg(a, .5, t))), { sfx: 'hit' }); }
  }
  yield .3; yield* _bt_home(a);
}
function* _bt_doDefend(a) {
  a.defend = true; a.st.sp = Math.min(a.st.maxsp, a.st.sp + 2);
  Sfx('shield'); _bt_pop(a.x, a.y - 34, 'Defend +2 SP', '#9ac8ff'); _bt_defRing(a);
  yield .55;
}
function _bt_defRing(a) { _bt_B.rings.push({ x: a.x, y: a.y - 12, r0: 6, r1: 26, t: 0, life: .5, col: '#9ac8ff' }); }
function* _bt_doAnalyse(a, t) {
  const B = _bt_B; a.st.sp = Math.max(0, a.st.sp - 2); _bt_anim(a, 'special', 1);
  const r = yield* _bt_cue(a, t.x, t.y - t.h * .5 - t.z, .6);
  Sfx('scan'); B.rings.push({ x: t.x, y: t.y - t.h * .5, r0: 4, r1: 40, t: 0, life: .5, col: '#7ff' });
  if (r === 'miss') { _bt_pop(t.x, t.y - t.h - 8, 'Fizzle', '#aab'); yield .4; return; }
  t.analysed = true; t.exposed = 4; yield .4;
  _bt_pop(t.x, t.y - t.h - 8, 'Exposed!', '#ff6a6a', true);
  B.seen = B.seen || {};
  if (!B.seen[t.kind]) { B.seen[t.kind] = true; yield* _bt_say('s3', 'Fascinating! ' + t.def.weak + ' Its defences are down for a few rounds.', 'happy'); }
  else _bt_banner('Defence down for 3 rounds.', 1.2);
}
function* _bt_doCosmic(a, t) {
  const B = _bt_B; a.st.sp = Math.max(0, a.st.sp - 3); _bt_anim(a, 'special', 2.2);
  const n = yield* _bt_mash(a, 2, a.x + 10, a.y - 58, 12, 'MASH ' + btnName('a') + '!');
  let turns = n >= 12 ? 3 : n >= 8 ? 2 : n >= 4 ? 1 : 0;
  if (t.boss) turns = Math.min(turns, 1);
  if (t.omega && t.phase === 3) turns = 0;
  Sfx('confuse'); B.pt.burst(t.x, t.y - t.h * .6, 14, ['#ffe36a', '#f8f', '#8ff'], 70, { glow: true });
  if (turns > 0) { t.confused = Math.max(t.confused, turns); _bt_pop(t.x, t.y - t.h - 8, 'Confused!', '#ffe36a', true); _bt_anim(t, 'confused', .8); }
  else _bt_pop(t.x, t.y - t.h - 8, t.omega && t.phase === 3 ? 'Unmoved' : 'Unimpressed', '#aab');
  yield .6;
}
function* _bt_doScan(a) {
  const B = _bt_B; _bt_anim(a, 'special', 1.4);
  const r = yield* _bt_cue(a, 150, 128, .6);
  Sfx('scan'); B.rings.push({ x: 150, y: 128, r0: 4, r1: 44, t: 0, life: .6, col: '#7ff' });
  if (r === 'miss') { _bt_pop(150, 110, 'Signal lost', '#aab'); yield .4; return; }
  B.pz.fieldDown = true; Sfx('shield'); B.pt.burst(150, 130, 24, ['#7ff', '#fff'], 90, { glow: true });
  _bt_pop(150, 108, 'Field down!', '#7fff9a', true); _bt_banner('Force field down! Now the Second Doctor can fetch it.', 2.2);
  yield .5;
}
function* _bt_doFetch(a) {
  const B = _bt_B; yield* _bt_moveTo(a, 128, 150, .3, 'run'); _bt_anim(a, 'special', 2.4);
  const n = yield* _bt_mash(a, 2, a.x + 10, a.y - 58, 9, 'MASH ' + btnName('a') + '!');
  if (n >= 9 && B.pz.fieldDown) {
    B.pz.has = true; Sfx('item'); Sfx('recorder'); _bt_pop(a.x, a.y - 40, 'Recorder!', '#ffe36a', true); B.pt.burst(150, 138, 16, ['#ffe36a', '#fff'], 80, { glow: true });
    yield .3; yield* _bt_say('s2', 'My recorder! I knew I had left it somewhere. Now, to make Omega a little curious...', 'happy');
  } else { Sfx('cancel'); _bt_pop(a.x, a.y - 40, 'Almost!', '#aab'); }
  yield .3; yield* _bt_home(a);
}
function* _bt_doItem(a, act) {
  const B = _bt_B, it = ITEMS[act.id]; S.items[act.id] = Math.max(0, (S.items[act.id] || 0) - 1);
  _bt_anim(a, 'special', .6); Sfx('item'); yield .35;
  const heal = (who, hp) => { const b = who.st.hp; who.st.hp = Math.min(who.st.maxhp, who.st.hp + hp); _bt_pop(who.x, who.y - 32, '+' + (who.st.hp - b), '#7fff9a', true); B.pt.burst(who.x, who.y - 14, 10, ['#7fff9a', '#fff'], 50, { up: 30 }); Sfx('heal'); };
  if (it.heal) heal(act.who, it.heal);
  if (it.sp) { const w = act.who; w.st.sp = Math.min(w.st.maxsp, w.st.sp + it.sp); _bt_pop(w.x, w.y - 32, '+' + it.sp + ' SP', '#9ac8ff', true); Sfx('sp'); }
  if (it.healAll) for (const w of B.alive()) heal(w, it.healAll);
  if (it.revive) { const w = act.who; w.st.hp = Math.max(1, Math.round(w.st.maxhp * it.revive)); _bt_pop(w.x, w.y - 32, 'Revived!', '#7fff9a', true); B.pt.burst(w.x, w.y - 14, 20, ['#fff', '#ffe36a'], 70, { up: 30, glow: true }); Sfx('heal'); }
  yield .4;
}

// ---------- team attacks ----------
function _bt_trail(o, last) { const B = _bt_B; if (B.time - last.t > .04) { last.t = B.time; _bt_ghost(o, 'doc'); } }
function* _bt_teamSonic(t) {
  const B = _bt_B, a2 = B.actor('s2'), a3 = B.actor('s3'), tx = t.x - t.w * .5;
  Sfx('team'); _bt_banner('Sonic Confusion!', 1.4); B.tint = { col: '#04102a', a: .55, t: 0, life: 2.6 };
  yield* all(_bt_moveTo(a2, tx - 56, t.y, .3, 'run'), _bt_moveTo(a3, tx - 96, t.y - 4, .3, 'run'));
  _bt_anim(a2, 'special', 1); Sfx('sonic');
  const r1 = yield* _bt_cue(a2, t.x, t.y - t.h * .5 - t.z, .6);
  B.beams.push({ x1: a2.x + 8, y1: a2.y - 14, x2: t.x, y2: t.y - t.h * .5, col: '#6ff', t: 0, life: .5, w: 3 });
  for (let i = 0; i < 3; i++) B.rings.push({ x: t.x, y: t.y - t.h * .5, r0: 3 + i * 4, r1: 30 + i * 8, t: 0, life: .5 + i * .1, col: '#aef' });
  Fx.flash('#aef', .2); Fx.shake(3, .3);
  if (r1 !== 'miss') {
    let turns = r1 === 'great' ? 2 : 1; if (t.boss) turns = 1; if (t.omega && t.phase === 3) turns = 0;
    if (turns) { t.confused = Math.max(t.confused, turns); _bt_pop(t.x, t.y - t.h - 8, 'Confused!', '#ffe36a', true); _bt_anim(t, 'confused', .7); }
  } else _bt_pop(t.x, t.y - t.h - 8, 'Miss', '#aab');
  yield .3;
  _bt_anim(a3, 'run', .3); Sfx('jump'); const x0 = a3.x, last = { t: 0 };
  yield* _bt_tween(.26, k => { a3.x = lerp(x0, tx - 18, k * k); a3.y = lerp(a3.y, t.y, .3); _bt_trail(a3, last); });
  const r2 = yield* _bt_cue(a3, t.x, t.y - t.h * .5 - t.z, .5);
  _bt_anim(a3, 'attack', .5);
  let d = _bt_atkDmg(a3, 2.0, t) * (r2 === 'great' ? 1.4 : r2 === 'miss' ? .6 : 1);
  Fx.flash('#fff', .35); Fx.shake(7, .45); Sfx('crit'); Sfx('explosion');
  B.beams.push({ x1: a3.x, y1: a3.y - 14, x2: t.x + 20, y2: t.y - t.h * .5, col: '#ffd77a', t: 0, life: .35, w: 4 });
  _bt_hitFoe(t, d, { big: true, sfx: 'crit', cols: ['#fff', '#6ff', '#ffd77a'] });
  B.pt.burst(t.x, t.y - t.h * .5, 40, ['#fff', '#6ff', '#ffd77a'], 160, { glow: true, life: .9 });
  yield .6; yield* all(_bt_home(a2), _bt_home(a3));
}
function* _bt_teamTemporal(t) {
  const B = _bt_B, a2 = B.actor('s2'), a3 = B.actor('s3'), tx = t.x - t.w * .5;
  Sfx('team'); _bt_banner('Temporal Engineering!', 1.4);
  yield* all(_bt_moveTo(a3, tx - 86, t.y - 4, .3, 'run'), _bt_moveTo(a2, tx - 46, t.y, .3, 'run'));
  _bt_anim(a3, 'special', 2.2); B.tint = { col: '#5a1aff', a: .4, t: 0, life: 3.2 }; Sfx('special');
  const n = yield* _bt_mash(a3, 1.8, a3.x + 10, a3.y - 62, 12, 'MASH ' + btnName('b') + '!');
  const ratio = Math.min(1, n / 12);
  for (const f of B.liveFoes()) for (let i = 1; i <= 3; i++) B.ghosts.push({ kind: 'foe', id: f.kind, x: f.x + i * 7 * (i % 2 ? 1 : -1), y: f.y, z: f.z, dir: -1, t0: B.time + i * .05, life: .6, anim: 'idle' });
  Sfx('warp'); Fx.flash('#9affff', .2);
  for (let i = 0; i < 3; i++) B.rings.push({ x: t.x, y: t.y - t.h * .5, r0: 4, r1: 46 + i * 10, t: 0, life: .5 + i * .12, col: i % 2 ? '#8af' : '#c8f' });
  yield .35; const x0 = a2.x, last = { t: 0 }; _bt_anim(a2, 'run', .3); Sfx('jump');
  yield* _bt_tween(.25, k => { a2.x = lerp(x0, tx - 20, k * k); _bt_trail(a2, last); });
  const r = yield* _bt_cue(a2, t.x, t.y - t.h * .5 - t.z, .5);
  _bt_anim(a2, 'attack', .5);
  const m = (1.4 + 1.2 * ratio) * (r === 'great' ? 1.3 : r === 'miss' ? .6 : 1);
  Fx.flash('#fff', .4); Fx.shake(7, .5); Sfx('crit'); Sfx('explosion');
  for (const f of B.liveFoes()) { const d = _bt_atkDmg(a2, f === t ? m : m * .5, f); _bt_hitFoe(f, d, { big: true, sfx: 'crit', cols: ['#c8f', '#8af', '#fff'] }); }
  B.pt.burst(t.x, t.y - t.h * .5, 40, ['#c8f', '#8af', '#fff'], 150, { glow: true, life: .9 });
  yield .6; yield* all(_bt_home(a2), _bt_home(a3));
}
function* _bt_teamPlan(t) {
  const B = _bt_B, a2 = B.actor('s2'), a3 = B.actor('s3'), tx = t.x - t.w * .5;
  Sfx('team'); _bt_banner('Two Doctors, One Plan!', 1.6); B.tint = { col: '#2a0a40', a: .45, t: 0, life: 6 };
  yield* all(_bt_moveTo(a2, tx - 40, t.y + 2, .3, 'run'), _bt_moveTo(a3, tx - 74, t.y - 3, .3, 'run'));
  yield .2; let hits = 0; const cy = t.y - t.h * .5 - t.z;
  for (let k = 0; k < 10 && !t.dead && t.hp > 0; k++) {
    const doc = k % 2 ? a3 : a2, dur = Math.max(.3, .62 - .035 * k);
    const r = yield* _bt_cue(doc, t.x, cy, dur, { strict: true, win: .1 });
    if (r === 'miss') { _bt_pop(t.x, t.y - t.h - 8, 'Chain broken', '#aab'); Sfx('cancel'); break; }
    const x0 = doc.x, last = { t: 0 }; _bt_anim(doc, 'attack', .3); Sfx('jump');
    yield* _bt_tween(.1, k2 => { doc.x = x0 + Math.sin(k2 * Math.PI) * 26; _bt_trail(doc, last); });
    let d = Math.max(1, _bt_calc(doc.st.pow, .55 + .08 * hits, _bt_foeDef(t) * .6)) * (r === 'great' ? 1.15 : 1);
    hits++; Sfx('crit'); _bt_hitFoe(t, d, { big: hits > 3, sfx: 'hit', cols: ['#fff', doc.id === 's2' ? '#7aa0ff' : '#ff7a8a'] });
    _bt_pop(doc.x, doc.y - 46, hits + ' HIT' + (hits > 1 ? 'S' : ''), '#ffd77a');
  }
  yield .15;
  if (hits >= 3 && !t.dead && t.hp > 0) {
    Sfx('special'); _bt_anim(a2, 'jump', .5); _bt_anim(a3, 'jump', .5);
    yield* _bt_tween(.3, k => { a2.lz = a3.lz = Math.sin(k * Math.PI) * 22; });
    a2.lz = a3.lz = 0; _bt_anim(a2, 'attack', .5); _bt_anim(a3, 'attack', .5);
    Fx.flash('#fff', .5); Fx.shake(9, .6); Sfx('explosion'); Sfx('crit');
    const d = Math.max(1, _bt_calc(a3.st.pow, 1 + .1 * hits, _bt_foeDef(t) * .6));
    _bt_hitFoe(t, d, { big: true, sfx: 'crit', cols: ['#fff', '#7aa0ff', '#ff7a8a', '#ffd77a'] });
    B.pt.burst(t.x, t.y - t.h * .5, 60, ['#fff', '#7aa0ff', '#ff7a8a', '#ffd77a'], 190, { glow: true, life: 1 });
    for (let i = 0; i < 3; i++) B.rings.push({ x: t.x, y: t.y - t.h * .5, r0: 4, r1: 50 + i * 14, t: 0, life: .5 + i * .15, col: '#fff' });
  }
  yield .5; yield* all(_bt_home(a2), _bt_home(a3));
}

// ---------- Recorder Gambit (Omega phase 3) ----------
function* _bt_gambitFail(a2, a3, msg) {
  const B = _bt_B, e = B.omega;
  B.rec = null; e.glow = null; e.anim = null; e.auraT = 0; Sfx('cancel'); _bt_banner(msg, 1.8);
  yield .5; yield* all(_bt_home(a2), _bt_home(a3));
}
function* _bt_teamGambit() {
  const B = _bt_B, a2 = B.actor('s2'), a3 = B.actor('s3'), e = B.omega;
  Sfx('team'); _bt_banner('The Recorder Gambit!', 1.4);
  yield* all(_bt_moveTo(a3, 112, 146, .3, 'run'), _bt_moveTo(a2, 90, 150, .3, 'run'));
  _bt_anim(a3, 'special', 1.2);
  yield* _bt_say('s3', 'Omega! Undone by a clown with a penny whistle? How terribly undignified for a god!', 'smug');
  const r1 = yield* _bt_cue(a3, e.x, e.y - e.h * .6 - e.z, .6, { strict: true });
  if (r1 === 'miss') { yield* _bt_gambitFail(a2, a3, 'Omega ignores the taunt.'); return; }
  e.glow = '#ff5a3a'; e.auraT = 1; _bt_anim(e, 'rage', 3); Fx.shake(4, .6); Sfx('omega');
  yield .4;
  _bt_anim(a2, 'attack', .5); Sfx('recorder');
  const r2 = yield* _bt_cue(a2, 170, 118, .55, { strict: true });
  if (r2 === 'miss') { yield* _bt_gambitFail(a2, a3, 'The recorder clatters back.'); return; }
  B.rec = { x: a2.x + 6, y: a2.y - 18 }; const rx = B.rec.x, ry = B.rec.y, tx = e.x - 22, ty = e.y - 34 - e.z;
  _bt_anim(e, 'raise', 3);
  yield* _bt_tween(.55, k => { B.rec.x = lerp(rx, tx, k); B.rec.y = lerp(ry, ty, k) - Math.sin(k * Math.PI) * 26; });
  _bt_banner('Both together!', 1.2);
  const r3 = yield* _bt_cueDual(tx, ty, .5);
  if (r3 === 'miss') { yield* _bt_gambitFail(a2, a3, 'Too slow! Not together.'); return; }
  yield* _bt_omegaFinale();
}
function* _bt_omegaFinale() {
  const B = _bt_B, e = B.omega; B.turn = null; B.finished = true; B.ui = null; B.cue = null;
  const wx = e.x - 18, wy = e.y - 34 - e.z; if (B.rec) { B.rec.x = wx; B.rec.y = wy; }
  _bt_anim(e, 'point', 3); Sfx('recorder'); Fx.flash('#fff', .2); yield .5;
  Sfx('antimatter'); Sfx('omega'); B.tint = { col: '#fff', a: .5, t: 0, life: 1.5 }; Fx.shake(6, 3);
  for (let i = 0; i < 4; i++) { B.rings.push({ x: e.x, y: e.y - 30, r0: 4, r1: 90 + i * 40, t: 0, life: .9 + i * .2, col: i % 2 ? '#fff' : '#ffd77a' }); B.pt.burst(e.x, e.y - 30, 30, ['#fff', '#ffd77a', '#f84'], 200, { glow: true, life: 1.2 }); Sfx('explosion'); yield .3; }
  _bt_anim(e, 'vanish', 3); e.glow = '#fff'; e.auraT = 3;
  let T = 0;
  yield dt => { T += dt; B.white = Math.max(0, (T - .2) / 1.8); if (Math.random() < .5) B.pt.burst(rnd(60, 280), rnd(40, 150), 4, ['#fff', '#ffd77a'], 120, { glow: true }); if (T > .4 && Math.floor(T * 10) % 3 === 0) Fx.shake(5, .1); return T > 2.1; };
  B.white = 1; yield .7;
  B.left = false; _bt_leave('win', true); Fx.flash('#fff', 1.4);
}

// ---------- Omega phases ----------
function* _bt_omegaIntro() {
  yield* _bt_say('omega', 'I am Omega! I gave Gallifrey the power of time, and they left me to rot in the dark!', 'angry');
  yield* _bt_say('s3', "A fascinating grievance. We'll discuss it after I've dismantled your little universe.", 'smug');
  yield* _bt_say('s2', "Oh my giddy aunt. Let's try not to make him any angrier, hm?", 'worried');
}
function _bt_refresh() {
  const B = _bt_B;
  for (const a of B.party) {
    if (a.st.hp <= 0) a.st.hp = Math.max(1, Math.round(a.st.maxhp * .25));
    a.st.hp = Math.min(a.st.maxhp, a.st.hp + Math.round(a.st.maxhp * .3)); a.st.sp = Math.min(a.st.maxsp, a.st.sp + 4);
    _bt_pop(a.x, a.y - 34, 'Second wind!', '#7fff9a'); B.pt.burst(a.x, a.y - 14, 10, ['#7fff9a', '#fff'], 50, { up: 30 });
  }
  Sfx('heal');
}
function* _bt_omegaCheck() {
  const B = _bt_B, e = B.omega; if (!e || e.hp > 0 || e.dying || B.finished) return;
  B.turn = null; B.ui = null; e.vuln = 0;
  if (e.phase >= 3) { yield* _bt_omegaFinale(); return; }
  Sfx('omega'); Fx.flash('#fff', .3); Fx.shake(7, .8); _bt_anim(e, 'stagger', 1.5); e.glow = '#ff5a3a';
  B.pt.burst(e.x, e.y - 30, 40, ['#fff', '#ffd36a', '#f84'], 160, { glow: true, life: 1 });
  yield 1.2;
  const ph = e.def.phases;
  if (e.phase === 1) {
    yield* _bt_say('omega', 'No! I will not be cast aside again! This universe answers to me alone!', 'angry');
    yield* _bt_say('s2', "The whole place is coming apart! Mind the floor, my dear fellow!", 'shock');
    yield* _bt_say('s3', "Watch for his overcharge. If we both dodge it, he'll be wide open.", 'normal');
    e.phase = 2; B.phase = 2; B.collapseT = .45; B.p2round = 0;
  } else {
    Music('omega3');
    yield* _bt_say('omega', 'I am the will that holds this world together! No body to break, no mask to lift!', 'angry');
    yield* _bt_say('s1', "Listen, my dear boys! His will can't be broken, only outwitted. The Second Doctor's recorder is trapped in that force field generator.", 'normal');
    yield* _bt_say('s1', "Third Doctor: Special, Scan Force Field. Second Doctor: Special, Fetch Recorder. Then wear him down and try Team, Recorder Gambit.", 'normal');
    yield* _bt_say('s2', 'My recorder! I wondered where I had left it.', 'happy');
    e.phase = 3; B.phase = 3; B.collapseT = .7; B.shiftT = 1; B.p3round = 0; B.pz.fieldDown = false;
  }
  e.hp = e.maxhp = ph[e.phase - 1].hp; e.name = ph[e.phase - 1].name; e.glow = null; e.anim = null; e.cd = {};
  _bt_refresh(); yield .5;
}
function* _bt_omegaRoundEnd() {
  const B = _bt_B, e = B.omega; if (!e) return;
  if (B.phase === 2) { B.p2round++; B.collapseT = Math.min(.95, .45 + B.p2round * .07); }
  if (B.phase === 3 && B.team) {
    B.p3round++;
    if (B.pz.fieldDown && !B.pz.has && Math.random() < .3) { B.pz.fieldDown = false; Sfx('shield'); _bt_banner('Omega re-seals the force field!', 2); yield .6; }
  }
}
function* _bt_omegaRoundStart() {
  const B = _bt_B, e = B.omega; if (!e || B.phase !== 3 || !B.team || B.p3round < 1) return;
  const pz = B.pz, half = e.hp <= e.maxhp * .5;
  if (!pz.has) {
    if (B.p3round === 3) yield* _bt_say('s1', pz.fieldDown ? 'The field is down, boys! Second Doctor, Special, Fetch Recorder!' : 'Third Doctor! Special, Scan Force Field. Second Doctor, Fetch Recorder after!', 'worried');
    else _bt_banner(pz.fieldDown ? 'Second Doctor: Special > Fetch Recorder' : 'Third Doctor: Special > Scan Force Field', 2.4);
  } else if (!half) _bt_banner('Wear down his will to half, then Team > Recorder Gambit.', 2.6);
  else _bt_banner('His will wavers! Team > Recorder Gambit!', 2.6);
}

// ---------- perform / victory / defeat ----------
function* _bt_perform(a, act) {
  const B = _bt_B; B.turn = a;
  switch (act.type) {
    case 'attack': yield* _bt_doAttack(a, act.t); break;
    case 'defend': yield* _bt_doDefend(a); break;
    case 'item': yield* _bt_doItem(a, act); break;
    case 'special':
      if (act.id === 'analyse') yield* _bt_doAnalyse(a, act.t);
      else if (act.id === 'cosmic') yield* _bt_doCosmic(a, act.t);
      else if (act.id === 'scan') yield* _bt_doScan(a);
      else if (act.id === 'fetch') yield* _bt_doFetch(a);
      break;
    case 'team': {
      a.st.sp = Math.max(0, a.st.sp - (act.cost || 0));
      const p = B.party.find(q => q !== a); if (p && B.party.indexOf(p) > B.party.indexOf(a)) p.skip = true;
      B.tint = null;
      if (act.id === 'sonic') yield* _bt_teamSonic(act.t);
      else if (act.id === 'temporal') yield* _bt_teamTemporal(act.t);
      else if (act.id === 'plan') yield* _bt_teamPlan(act.t);
      else if (act.id === 'gambit') yield* _bt_teamGambit();
      break;
    }
  }
  B.turn = null;
}
function _bt_levelUp(a) {
  const st = a.st, G = _bt_GROW[a.id], d = k => Math.floor(G[k] * st.lvl) - Math.floor(G[k] * (st.lvl - 1));
  st.lvl++; const gh = d('hp'), gs = d('sp'), gp = d('pow'), gd = d('def');
  st.maxhp += gh; st.hp += gh; st.maxsp += gs; st.sp += gs; st.pow += gp; st.def += gd;
  return 'HP+' + gh + ' SP+' + gs + ' POW+' + gp + ' DEF+' + gd;
}
function* _bt_victory() {
  const B = _bt_B; S.flags.fought = true; B.turn = null; B.ui = null; B.evade = false; Dlg.active = false;
  Music('fanfare');
  for (const a of B.party) { a.tele = null; if (a.st.hp > 0) _bt_anim(a, 'victory', 99); }
  const avg = B.party.reduce((s, a) => s + a.st.lvl, 0) / B.party.length;
  let xp = 0, shards = 0; const drops = [];
  for (const f of B.foes) {
    xp += Math.round(f.def.xp * clamp(1 + .25 * (f.lvl - avg), .5, 1.75)); shards += f.def.shards || 0;
    for (const id in (f.def.drop || {})) if (Math.random() < f.def.drop[id]) { drops.push(id); break; }
  }
  S.shards += shards; for (const id of drops) S.items[id] = (S.items[id] || 0) + 1;
  const lines = [{ t: 'VICTORY!', c: 'title' }, { t: 'XP +' + xp + '    Shards +' + shards }];
  if (drops.length) lines.push({ t: 'Found: ' + drops.map(id => ITEMS[id] ? ITEMS[id].name : id).join(', '), c: '#9ac8ff' });
  const s3lvl = (B.actor('s3') || B.party[0]).st.lvl; let lv = false;
  for (const a of B.party) {
    const st = a.st; let gain = xp; if (a.id === 's2' && st.lvl < s3lvl) gain = Math.round(xp * 1.5);
    st.xp += gain;
    while (st.lvl < 15 && st.xp >= _bt_need(st.lvl)) {
      st.xp -= _bt_need(st.lvl); const s = _bt_levelUp(a); lv = true;
      lines.push({ t: st.name + ' reached Lv ' + st.lvl + '!', c: '#7fff9a', lv: true }); lines.push({ t: '  ' + s, c: '#cfe' });
    }
  }
  yield .7;
  B.panel = { lines, shown: 0 }; let lvPlayed = false;
  yield null;
  yield dt => {
    const P = B.panel; P.shown = Math.min(P.lines.length, P.shown + dt * 7);
    if (!lvPlayed && lv && P.lines.findIndex(l => l.lv) < P.shown) { lvPlayed = true; Sfx('levelup'); }
    if (In.confirm()) { if (P.shown < P.lines.length) P.shown = P.lines.length; else return true; }
    return false;
  };
  B.panel = null; yield null;
  _bt_leave('win');
}
function* _bt_lose() {
  const B = _bt_B; B.turn = null; B.ui = null; B.evade = false; B.finished = true;
  for (const a of B.party) a.tele = null;
  Music(null); yield 1.4; Fx.flash('#000', .4); yield .3;
  Dlg.top = false; Dlg.active = false; Fx.sx = Fx.sy = 0; B.left = true; Battle.cur = null;
  if (typeof UI !== 'undefined' && UI && typeof UI.gameOver === 'function') UI.gameOver();
  else { for (const a of B.party) a.st.hp = a.st.maxhp; if (B.prevScene) setScene(B.prevScene); try { B.onEnd('lose'); } catch (e) { } }
}

// ---------- main ----------
function* _bt_main() {
  const B = _bt_B;
  yield .5;
  const names = B.foes.map(f => f.name), cnt = {}; names.forEach(n => cnt[n] = (cnt[n] || 0) + 1);
  _bt_banner(Object.keys(cnt).map(n => cnt[n] > 1 ? n + ' x' + cnt[n] : n).join(', ') + (B.foes.length > 1 || B.omega ? ' appear!' : ' appears!'), 1.6);
  if (B.omega) yield* _bt_omegaIntro();
  const first = B.cfg.first; let ambushed = first === 'enemy';
  if (first === 'player') {
    _bt_banner('Ambush! Free strike!', 1.4);
    const lead = B.actor(S.lead) || B.party[B.party.length - 1], t = choice(B.liveFoes());
    if (lead && lead.st.hp > 0 && t) { yield* _bt_doAttack(lead, t); yield* _bt_reap(); }
  } else if (ambushed) { _bt_banner('Ambushed!', 1.2); yield .5; }
  for (;;) {
    if (B.finished) return;
    yield* _bt_omegaCheck(); if (B.finished) return;
    if (!B.liveFoes().length) { yield* _bt_victory(); return; }
    B.round++;
    if (!ambushed) {
      yield* _bt_omegaRoundStart();
      for (const a of B.party) {
        if (a.st.hp <= 0) continue;
        if (a.skip) { a.skip = false; continue; }
        a.defend = false;
        const act = yield* _bt_choose(a);
        yield* _bt_perform(a, act);
        yield* _bt_reap(); if (B.finished) return;
        yield* _bt_omegaCheck(); if (B.finished) return;
        if (!B.liveFoes().length) break;
      }
      for (const a of B.party) a.skip = false;
      B.turn = null;
      if (!B.liveFoes().length) { yield* _bt_victory(); return; }
      for (const f of B.foes) { if (f.exposed > 0) f.exposed--; if (f.vuln > 0) f.vuln--; }
    }
    ambushed = false;
    yield .2;
    B.evade = true;
    for (const e of B.liveFoes()) {
      yield* _bt_enemyTurn(e); yield* _bt_reap();
      if (!B.alive().length || B.finished) break;
      yield* _bt_omegaCheck(); if (B.finished) return;
    }
    yield () => B.party.every(a => a.jumpT < 0);
    B.evade = false;
    if (!B.alive().length) { yield* _bt_lose(); return; }
    yield* _bt_omegaRoundEnd();
    yield .15;
  }
}
