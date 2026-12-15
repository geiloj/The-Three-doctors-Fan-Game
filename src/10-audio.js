// ===== Audio (10-audio.js): synthesised music + sfx, Web Audio only =====
// Private helpers are prefixed _au_ / _AU_. Public: AudioInit, AudioUpdate, AudioSfx, AudioMusic.

const _au = { ctx: null, master: null, comp: null, musicG: null, sfxG: null, noise: null, waves: {}, curve: null,
  M: null, old: [], want: undefined, lastSfx: {}, vm: -1, vs: -1, resumeT: 0, dead: false };

// ---------- note helpers ----------
const _AU_NB = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function _au_midi(tok) {
  const m = /^([a-g])([#b]?)(-?\d)$/.exec(tok);
  return m ? (+m[3] + 1) * 12 + _AU_NB[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : null;
}
function _au_hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function _au_n(name) { return _au_hz(_au_midi(name)); }
const _AU_Q = { '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8], sus: [0, 5, 7], '5': [0, 7, 12], '7': [0, 4, 7], m7: [0, 3, 7] };
function _au_chord(nm) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(nm || 'C') || ['', 'C', '', ''];
  const pc = (_AU_NB[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
  return { pc, iv: _AU_Q[m[3]] || _AU_Q[''] };
}
function _au_tones(ch, base) { // 6 chord tones: root 3rd 5th oct 3rd+ 5th+
  const r = ch.pc + base, v = ch.iv;
  return [r + v[0], r + v[1], r + v[2], r + 12, r + v[1] + 12, r + v[2] + 12];
}

// ---------- drum / bass / arp pattern libraries ----------
const _AU_DR = {
  none: {},
  soft: { k: 'x-------', t: '----x---' },
  tick: { h: '--x---x-', k: 'x-------' },
  sparse: { k: 'x-------', s: '------x-', h: '----x---' },
  march: { k: 'x---x---', s: '--x-x-xx', h: 'x-x-x-x-' },
  rock: { k: 'x---x-x-', s: '--x---x-', h: 'xxxxxxxx' },
  drive: { k: 'x-x-x-x-', s: '--x---x-', h: '-x-x-x-x' },
  heavy: { k: 'x-x-xx--', s: '--x---x-', t: '-------x', h: 'x-x-x-x-' },
  timp: { k: 'x-------', t: '----x-x-', s: '-------x' },
  clank: { k: 'x-x---x-', s: '--x---x-', m: '-x---x-x', h: 'x-x-x-x-' },
  broken: { k: 'x--x--x-', s: '----x---', h: '-x-x-x-x' },
  heart: { k: 'x-x-----', t: '----x---', m: '------x-' },
  blast: { k: 'x-xxx-xx', s: '--x-x-x-', h: 'xxxxxxxx' }
};
const _AU_BP = {
  root: '0 - - - 0 - - -', pulse: '0 0 0 0 0 0 0 0', gallop: '0 - 0 3 0 - 0 3', walk: '0 - 1 - 2 - 1 -',
  long: '0 _ _ _ _ _ _ _', drive: '0 0 3 0 0 3 0 3', off: '- 0 - 0 - 0 - 3', fifth: '0 - - 2 0 - - 2',
  heavy: '0 _ 0 _ 0 0 3 -', oom: '0 - 2 - 0 - 2 -', warm: '0 _ _ 2 3 _ 2 _'
};
const _AU_AP = {
  slow: '0 - - - 1 - - - 2 - - - 1 - - -', tight: '0 - 2 - 1 - 2 - 0 - 2 - 1 - 2 -',
  up: '0 1 2 4 5 4 2 1 0 1 2 4 5 4 2 1', bounce: '0 2 3 2 0 2 3 2 1 2 3 2 1 2 3 2',
  sixt: '0 2 1 2 0 2 1 2 0 2 1 2 0 2 1 2', ping: '0 - - 2 - - 3 - - 2 - - 1 - - -',
  trem: '2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2', wide: '0 - 4 - 2 - 5 - 0 - 4 - 2 - 5 -'
};
const _AU_DEF = {
  lead: { w: 'p25', v: .17, vib: 10, vr: 5.5, a: .01, s: .65, r: .06 },
  arp: { w: 'p12', v: .05, s: .3, r: .03 },
  bass: { w: 'tri', v: .38, s: .85, r: .04 },
  pad: { v: .05, cut: 1100 },
  dv: .5, echo: { w: .25, fb: .35, t: .75 }, d: 'none', a: 'none', b: 'long'
};

// ---------- the compositions ----------
// Each bar: 8 eighth-note tokens (note | '-' rest | '_' hold). Sections are 4 bars; bars separated by '|'.
// c: chord per bar, l: lead, d: drum style, a: arp pattern, b: bass pattern, pd:0 mutes pad.
const _AU_TRACKS = {
  title: { bpm: 76, form: 'ABACBC', loop: true, lead: { w: 'p25', v: .16, vib: 14, vr: 4.8 }, arp: { w: 'sin', v: .09 }, bass: { w: 'tri', v: .32 },
    pad: { v: .075, cut: 1400 }, echo: { w: .38, fb: .45 }, a: 'slow', b: 'long', dv: .42,
    sec: {
      A: { c: 'Dm Bb Gm A', d: 'none', l: 'd5 _ _ _ f5 _ a5 _ | g5 _ _ _ f5 _ d5 _ | bb4 _ _ _ d5 _ g5 _ | a4 _ c#5 _ e5 _ a5 _' },
      B: { c: 'Bb F C A', d: 'soft', l: 'f5 _ g5 a5 bb5 _ a5 _ | a5 _ g5 f5 a5 _ c6 _ | g5 _ e5 g5 c6 _ g5 _ | c#6 _ b5 a5 e5 _ _ _' },
      C: { c: 'Dm Gm Bb A', d: 'timp', b: 'root', l: 'a5 _ _ _ f5 _ d5 _ | d5 _ f5 g5 bb5 _ _ _ | d6 _ c6 bb5 a5 _ g5 _ | e5 _ a5 _ c#6 _ _ _' } } },
  tardis: { bpm: 66, form: 'ABAC', loop: true, wheeze: true, pulse: 0.45, lead: { w: 'bell', v: .13, vib: 4, a: .02, s: .3, r: .5 }, arp: { w: 'sin', v: .06, s: .4 },
    bass: { w: 'sin', v: .3 }, pad: { v: .085, cut: 700 }, echo: { w: .5, fb: .55, t: 1.5 }, a: 'ping', b: 'long', d: 'none',
    sec: {
      A: { c: 'Am Am F Em', l: 'e5 _ _ _ _ _ _ _ | - - - - a4 _ _ _ | c5 _ _ _ _ _ b4 _ | a4 _ _ _ _ _ _ _' },
      B: { c: 'Dm Dm Am E', l: 'f5 _ _ _ e5 _ _ _ | d5 _ _ _ _ _ a4 _ | c5 _ e5 _ _ _ _ _ | g#4 _ _ _ b4 _ _ _' },
      C: { c: 'F Em Dm Am', a: 'wide', l: 'a5 _ _ _ _ _ g5 _ | e5 _ _ _ _ _ _ _ | f5 _ _ _ d5 _ _ _ | c5 _ _ _ _ _ a4 _' } } },
  hq: { bpm: 120, form: 'AABACCBA', loop: true, lead: { w: 'p25', v: .17, vib: 8 }, arp: { w: 'p12', v: .045 }, bass: { w: 'tri', v: .4 },
    pad: { v: .03, cut: 1500 }, echo: { w: .15, fb: .25 }, a: 'tight', b: 'oom', d: 'march',
    sec: {
      A: { c: 'C Am F G', l: 'e5 _ e5 g5 e5 _ c5 _ | a4 _ c5 e5 a5 _ g5 _ | f5 _ f5 a5 g5 f5 e5 d5 | d5 _ g4 b4 d5 _ - -' },
      B: { c: 'F G Em Am', l: 'a5 _ f5 a5 c6 _ a5 _ | b5 _ g5 b5 d6 _ b5 _ | g5 _ e5 g5 b5 _ g5 _ | a5 g5 e5 c5 a4 _ _ _' },
      C: { c: 'C G Am F', a: 'bounce', l: 'c6 _ g5 _ e5 _ g5 _ | d6 _ b5 _ g5 _ b5 _ | c6 _ a5 _ e5 _ a5 _ | f5 a5 c6 a5 g5 _ _ _' } } },
  wastes: { bpm: 72, form: 'ABACBA', loop: true, lead: { w: 'p12', v: .13, vib: 18, vr: 4 }, arp: { w: 'tri', v: .06, s: .2 }, bass: { w: 'sin', v: .32 },
    pad: { v: .07, cut: 800 }, echo: { w: .5, fb: .5, t: 1.5 }, a: 'ping', b: 'long', d: 'tick',
    sec: {
      A: { c: 'Em C Am B', d: 'none', l: 'b5 _ _ _ _ _ _ _ | - - g5 _ f#5 _ _ _ | e5 _ _ _ c5 _ _ _ | d#5 _ _ _ _ _ - -' },
      B: { c: 'Am B C B', d: 'tick', l: 'e5 _ _ g5 _ _ b5 _ | d#5 _ _ f#5 _ _ b5 _ | e5 _ _ g5 _ _ c6 _ | b5 _ _ _ f#5 _ _ _' },
      C: { c: 'Em B Em C', d: 'sparse', a: 'slow', l: 'g6 _ _ _ _ _ f#6 _ | _ _ _ _ d#6 _ _ _ | e6 _ _ _ _ _ b5 _ | c6 _ _ _ _ _ _ _' } } },
  palace: { bpm: 100, form: 'AABACBAC', loop: true, lead: { w: 'sq', v: .14, vib: 0, s: .5 }, arp: { w: 'saw', v: .035, s: .2 }, bass: { w: 'saw', v: .24, cut: 600 },
    pad: { v: .05, cut: 700 }, echo: { w: .2, fb: .3, t: .5 }, a: 'tight', b: 'gallop', d: 'clank',
    sec: {
      A: { c: 'Cm Cm Ab G', l: 'c5 - c5 - eb5 - c5 - | c5 - c5 - eb5 - g5 - | ab5 - g5 - eb5 - c5 - | g4 - b4 - d5 - g5 -' },
      B: { c: 'Cm Fm Ab G', b: 'drive', l: 'g5 _ f5 _ eb5 _ d5 _ | c5 _ eb5 _ f5 _ ab5 _ | ab5 _ g5 _ eb5 _ c5 _ | b4 _ d5 _ g5 _ _ _' },
      C: { c: 'Fm Cm Db G', a: 'up', l: 'c6 - c6 - bb5 - ab5 - | g5 - g5 - ab5 - bb5 - | ab5 - ab5 - g5 - f5 - | g5 b5 d6 b5 g5 - - -' } } },
  void: { bpm: 90, form: 'ABACBA', loop: true, lead: { w: 'saw', v: .1, vib: 45, vr: 0.7, det: 28, cut: 3200 }, arp: { w: 'sq', v: .04, s: .2 }, bass: { w: 'saw', v: .2, cut: 400 },
    pad: { v: .07, cut: 900 }, echo: { w: .45, fb: .55, t: .5 }, a: 'wide', b: 'off', d: 'broken', dv: .38,
    sec: {
      A: { c: 'Cdim Gbsus Ebaug Bdim', d: 'none', l: 'c5 _ _ f#5 _ _ b4 _ | g#5 _ _ d5 _ _ f#5 _ | bb4 _ _ e5 _ _ a5 _ | f#5 _ _ _ _ _ _ _' },
      B: { c: 'Cdim Fdim Gbaug Bdim', d: 'broken', l: 'a4 bb4 b4 c5 db5 d5 eb5 e5 | f5 gb5 g5 ab5 a5 bb5 b5 c6 | b5 bb5 a5 ab5 g5 gb5 f5 e5 | eb5 d5 db5 c5 b4 bb4 a4 _' },
      C: { c: 'Cdim Cdim Gbsus Gbsus', d: 'heart', l: 'c5 _ _ _ c5 _ f#5 _ | c5 _ _ _ c6 _ f#5 _ | f#5 _ _ _ f#5 _ c5 _ | b4 _ _ _ _ _ f5 _' } } },
  chamber: { bpm: 96, form: 'ABACBC', loop: true, lead: { w: 'p25', v: .14, vib: 12, vr: 6 }, arp: { w: 'p12', v: .05 }, bass: { w: 'saw', v: .26, cut: 500 },
    pad: { v: .06, cut: 800 }, echo: { w: .3, fb: .4 }, a: 'tight', b: 'pulse', d: 'heart', dv: .55,
    sec: {
      A: { c: 'Dm Dm Bb A', l: 'a4 _ _ _ d5 _ f5 _ | e5 _ _ _ d5 _ a4 _ | bb4 _ _ _ d5 _ f5 _ | c#5 _ e5 _ a5 _ _ _' },
      B: { c: 'Gm A Bb A', d: 'broken', a: 'sixt', l: 'g5 _ f5 _ d5 _ f5 _ | e5 _ c#5 _ e5 _ a5 _ | bb5 _ a5 _ f5 _ d5 _ | e5 _ c#5 _ a4 _ - -' },
      C: { c: 'Dm Dm Gm A', d: 'heavy', b: 'drive', l: 'd6 _ _ c6 bb5 _ a5 _ | a5 _ _ g5 f5 _ d5 _ | g5 _ bb5 _ d6 _ c6 bb5 | a5 _ e5 _ c#6 _ _ _' } } },
  battle: { bpm: 150, form: 'AABACCBA', loop: true, lead: { w: 'p25', v: .16, vib: 7, vr: 6.5 }, arp: { w: 'p12', v: .05 }, bass: { w: 'tri', v: .4 },
    pad: { v: .03, cut: 1500 }, echo: { w: .18, fb: .3 }, a: 'bounce', b: 'drive', d: 'drive',
    sec: {
      A: { c: 'Am Am F G', l: 'a5 _ a5 c6 b5 _ a5 g5 | a5 _ a5 c6 e6 _ d6 _ | c6 _ c6 a5 c6 _ b5 a5 | b5 _ g5 b5 d6 _ - -' },
      B: { c: 'F C G Am', l: 'f5 _ a5 c6 f6 _ e6 c6 | e6 _ g5 c6 e6 _ d6 c6 | d6 _ b5 g5 d6 _ b5 g5 | a5 c6 e6 a6 e6 _ c6 _' },
      C: { c: 'Dm Dm E E', d: 'blast', a: 'up', l: 'd6 _ _ d6 c6 _ a5 _ | d6 _ f6 d6 a5 _ - - | e6 _ _ e6 d6 _ b5 _ | e6 _ g#5 b5 e6 _ - -' } } },
  boss: { bpm: 138, form: 'AABACCBA', loop: true, lead: { w: 'saw', v: .12, vib: 8, cut: 4000 }, arp: { w: 'p12', v: .055 }, bass: { w: 'saw', v: .27, cut: 700 },
    pad: { v: .05, cut: 900 }, echo: { w: .2, fb: .3 }, a: 'sixt', b: 'heavy', d: 'heavy', dv: .6,
    sec: {
      A: { c: 'Dm Dm Bb C', l: 'd5 d5 _ f5 d5 _ a5 _ | d5 d5 _ f5 d5 _ c6 _ | bb4 bb4 _ d5 f5 _ bb5 _ | c5 c5 _ e5 g5 _ c6 _' },
      B: { c: 'Gm A Bb A', d: 'blast', l: 'g5 _ _ bb5 d6 _ c6 bb5 | a5 _ _ c#6 e6 _ d6 c#6 | bb5 _ _ d6 f6 _ e6 d6 | c#6 _ e6 a5 c#6 _ _ _' },
      C: { c: 'Dm Dm F C', a: 'up', l: 'a5 a5 d6 d6 f6 f6 e6 d6 | c6 c6 f6 f6 e6 _ d6 c6 | a5 a5 c6 c6 f6 f6 e6 c6 | g5 _ e5 g5 c6 _ _ _' } } },
  omega: { bpm: 96, form: 'ABACBCAB', loop: true, lead: { w: 'organ', v: .15, vib: 6, vr: 5, a: .03, s: .85, r: .12 }, arp: { w: 'organ', v: .04, s: .3 },
    bass: { w: 'saw', v: .26, cut: 500 }, pad: { v: .08, cut: 1300 }, echo: { w: .4, fb: .5, t: 1.5 }, a: 'wide', b: 'warm', d: 'timp', dv: .6,
    sec: {
      A: { c: 'Fm Db Bbm C', l: 'c5 _ _ _ f5 _ ab5 _ | f5 _ _ _ db5 _ f5 _ | bb5 _ _ _ ab5 _ f5 _ | e5 _ g5 _ c6 _ _ _' },
      B: { c: 'Fm Ab Eb C', d: 'heavy', l: 'ab5 _ g5 ab5 c6 _ bb5 ab5 | c6 _ eb6 _ c6 _ ab5 _ | g5 _ bb5 _ eb6 _ bb5 _ | g5 _ c6 _ e6 _ g6 _' },
      C: { c: 'Db C Bbm C', d: 'blast', a: 'up', b: 'drive', l: 'db6 _ c6 db6 f6 _ db6 _ | c6 _ e6 g6 e6 _ c6 _ | bb5 _ db6 f6 db6 _ bb5 _ | c6 e6 g6 e6 c6 _ - -' } } },
  fanfare: { bpm: 132, form: 'A', loop: false, lead: { w: 'p25', v: .18, vib: 8 }, arp: { w: 'p12', v: .06 }, bass: { w: 'tri', v: .4 },
    pad: { v: .05, cut: 1800 }, echo: { w: .2, fb: .3 }, a: 'bounce', b: 'oom', d: 'march',
    sec: { A: { c: 'C F G C', l: 'c5 - c5 - c5 e5 g5 _ | a5 _ f5 a5 c6 _ - - | b5 _ g5 b5 d6 _ - - | c6 _ _ _ _ _ _ _' } } },
  victory: { bpm: 120, form: 'AB', loop: false, lead: { w: 'p25', v: .18, vib: 9 }, arp: { w: 'p12', v: .06 }, bass: { w: 'tri', v: .4 },
    pad: { v: .05, cut: 1800 }, echo: { w: .3, fb: .35 }, a: 'up', b: 'walk', d: 'rock',
    sec: {
      A: { c: 'G C D G', l: 'd5 g5 b5 d6 _ _ b5 _ | c6 _ _ _ e6 _ c6 _ | d6 _ f#5 a5 d6 _ c6 b5 | b5 _ g5 _ g5 _ - -' },
      B: { c: 'C D Em G', l: 'e6 _ e6 d6 c6 _ b5 _ | a5 _ a5 b5 c#6 d6 f#6 _ | g6 _ e6 _ b5 _ e6 _ | g6 _ _ _ _ _ _ _' } } },
  gameover: { bpm: 60, form: 'A', loop: false, lead: { w: 'tri', v: .22, vib: 16, vr: 4.5, a: .03, s: .6, r: .3 }, arp: { w: 'sin', v: .05 },
    bass: { w: 'sin', v: .32 }, pad: { v: .08, cut: 600 }, echo: { w: .4, fb: .5, t: 1.5 }, a: 'slow', b: 'long', d: 'none',
    sec: { A: { c: 'Dm Gm A Dm', l: 'a5 _ _ _ f5 _ _ _ | bb5 _ _ _ g5 _ _ _ | e5 _ _ _ c#5 _ a4 _ | d5 _ _ _ _ _ _ _' } } },
  ending: { bpm: 108, form: 'ABACBCAB', loop: true, lead: { w: 'p25', v: .17, vib: 12, vr: 5 }, arp: { w: 'sin', v: .07 }, bass: { w: 'tri', v: .38 },
    pad: { v: .07, cut: 1600 }, echo: { w: .35, fb: .4 }, a: 'up', b: 'walk', d: 'sparse',
    sec: {
      A: { c: 'G D Em C', d: 'none', l: 'b4 _ d5 _ g5 _ _ _ | a5 _ f#5 _ d5 _ _ _ | e5 _ g5 _ b5 _ a5 g5 | e5 _ g5 _ c6 _ - -' },
      B: { c: 'C G D G', d: 'rock', l: 'c6 _ b5 _ a5 _ g5 _ | g5 _ b5 _ d6 _ _ _ | d6 _ c6 b5 a5 _ f#5 _ | g5 _ _ _ b5 _ d6 _' },
      C: { c: 'Em C G D', d: 'rock', b: 'drive', l: 'e6 _ _ d6 b5 _ g5 _ | g5 _ c6 _ e6 _ _ _ | d6 _ b5 _ g5 _ b5 d6 | a5 _ _ _ f#5 _ a5 _' } } }
};
// omega3: faster, desperate variation of omega (up a semitone, blasting drums, running arp)
_AU_TRACKS.omega3 = Object.assign({}, _AU_TRACKS.omega, { bpm: 172, form: 'CACBCACB', tr: 1, a: 'up', b: 'drive', d: 'blast', dv: .62,
  lead: { w: 'organ', v: .15, vib: 12, vr: 7, a: .02, s: .8, r: .08 }, echo: { w: .3, fb: .45, t: .75 } });

// Validate a track definition (used by tests): returns array of problems.
function _au_check(def) {
  const bad = [], cnt = (s, n, w) => { if (s && String(s).trim().split(/\s+/).length !== n) bad.push(w + ' has ' + String(s).trim().split(/\s+/).length + ' tokens, want ' + n + ': ' + s); };
  for (const ch of def.form) {
    const sec = def.sec[ch]; if (!sec) { bad.push('missing section ' + ch); continue; }
    if (sec.c.split(/\s+/).length !== 4) bad.push('chords ' + sec.c);
    const ls = sec.l.split('|'); if (ls.length !== 4) bad.push('lead bars ' + ls.length);
    ls.forEach(b => { cnt(b, 8, 'lead'); b.trim().split(/\s+/).forEach(t => { if (t !== '-' && t !== '_' && _au_midi(t) == null) bad.push('bad token ' + t); }); });
    const a = sec.a || def.a, b = sec.b || def.b;
    if (a && a !== 'none') cnt(_AU_AP[a] || a, 16, 'arp'); if (b) cnt(_AU_BP[b] || b, 8, 'bass');
    if (sec.d && !_AU_DR[sec.d]) bad.push('drum ' + sec.d);
  }
  return bad;
}

// compile a definition into per-step event arrays (cached)
function _au_compile(def) {
  if (def._c) return def._c;
  const SPB = 8, tr = def.tr || 0, bars = [];
  for (const ch of def.form) for (let b = 0; b < 4; b++) bars.push({ s: def.sec[ch], b, ch });
  const total = bars.length * SPB, lead = new Array(total).fill(null), bass = new Array(total).fill(null),
    arp = new Array(total * 2).fill(null), drum = new Array(total).fill(null), pad = [], chords = [];
  let ll = null, bl = null;
  bars.forEach((B, bi) => {
    const sec = B.s, ch = _au_chord(sec.c.split(/\s+/)[B.b]); chords.push(ch);
    const lt = (sec.l.split('|')[B.b] || '').trim().split(/\s+/);
    for (let i = 0; i < SPB; i++) {
      const tk = lt[i] || '-', at = bi * SPB + i;
      if (tk === '_') { if (ll) ll.d++; } else if (tk === '-') ll = null; else { const m = _au_midi(tk); ll = m == null ? null : { m: m + tr, d: 1 }; lead[at] = ll; }
    }
    const bt = (_AU_BP[sec.b || def.b] || sec.b || def.b || '').trim().split(/\s+/), bn = _au_tones(ch, 36);
    for (let i = 0; i < SPB; i++) {
      const tk = bt[i] || '-', at = bi * SPB + i;
      if (tk === '_') { if (bl) bl.d++; } else if (tk === '-') bl = null; else { bl = { m: bn[+tk | 0] + tr, d: 1 }; bass[at] = bl; }
    }
    const an = sec.a != null ? sec.a : def.a;
    if (an && an !== 'none' && an !== 0) {
      const at = (_AU_AP[an] || an).trim().split(/\s+/), tn = _au_tones(ch, 48);
      for (let i = 0; i < 16; i++) if (at[i] && at[i] !== '-') arp[bi * 16 + i] = tn[+at[i] | 0] + tr;
    }
    pad.push(sec.pd === 0 ? null : _au_tones(ch, 48).slice(0, 3).map(n => n + tr));
    const dn = sec.d || def.d, ds = _AU_DR[dn] || {};
    for (let i = 0; i < SPB; i++) {
      const e = {}; let any = false;
      for (const k in ds) if (ds[k][i] === 'x') { e[k] = 1; any = true; }
      if (B.b === 3 && dn !== 'none' && !def.nofill && i >= 5) { if (i === 5) e.t = 1; else e.s = 1; any = true; }
      if (any) drum[bi * SPB + i] = e;
    }
  });
  return (def._c = { total, bars: bars.length, lead, bass, arp, drum, pad, chords });
}

// ---------- context / waves / noise ----------
function _au_vol(k, d) { try { const v = SETTINGS[k]; return typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(1, v)) : d; } catch (e) { return d; } }
function _au_wave(osc, w) {
  const c = _au.ctx;
  const builtin = { sq: 'square', saw: 'sawtooth', tri: 'triangle', sin: 'sine' }[w];
  if (builtin) { osc.type = builtin; return; }
  try {
    let pw = _au.waves[w];
    if (!pw) {
      const N = 32, re = new Float32Array(N), im = new Float32Array(N);
      if (w === 'p25' || w === 'p12') { const d = w === 'p25' ? .25 : .125; for (let k = 1; k < N; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * d); }
      else if (w === 'organ') { [1, .7, .55, .4, 0, .25, 0, .15].forEach((a, k) => { im[k + 1] = a; }); }
      else if (w === 'bell') { im[1] = 1; im[2] = .35; im[3] = .2; im[5] = .25; im[7] = .12; }
      else im[1] = 1;
      pw = _au.waves[w] = c.createPeriodicWave(re, im);
    }
    osc.setPeriodicWave(pw);
  } catch (e) { osc.type = 'square'; }
}
function _au_curve() {
  if (!_au.curve) { const n = 256, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; a[i] = Math.tanh(x * 5) * .8; } _au.curve = a; }
  return _au.curve;
}

// one oscillator note: o {w,v,a,s,r,sl,det,cut,vibG,lv:[rate,cents],fm:[rate,depthHz]}
function _au_tone(dest, t, hz, dur, o) {
  const c = _au.ctx, osc = c.createOscillator(), g = c.createGain();
  _au_wave(osc, o.w || 'sq');
  osc.frequency.setValueAtTime(hz, t);
  if (o.sl) osc.frequency.exponentialRampToValueAtTime(Math.max(10, o.sl), t + dur);
  if (o.det) osc.detune.setValueAtTime(o.det, t);
  const a = o.a || .004, v = o.v == null ? .2 : o.v, sus = o.s == null ? .7 : o.s, r = o.r || .04, end = t + dur;
  g.gain.setValueAtTime(.0001, t);
  g.gain.linearRampToValueAtTime(v, t + a);
  if (dur > a + .02) g.gain.exponentialRampToValueAtTime(Math.max(.0001, v * sus), end);
  g.gain.setTargetAtTime(0, end, r / 3);
  let node = osc, filt = null, lfo = null, lg = null;
  if (o.cut) { filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.setValueAtTime(o.cut, t); osc.connect(filt); node = filt; }
  node.connect(g); g.connect(dest);
  if (o.vibG) o.vibG.connect(osc.detune);
  if (o.lv) { lfo = c.createOscillator(); lg = c.createGain(); lfo.frequency.setValueAtTime(o.lv[0], t); lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(o.lv[1], t + .2); lfo.connect(lg); lg.connect(osc.detune); lfo.start(t); lfo.stop(end + r + .05); }
  if (o.fm) { lfo = c.createOscillator(); lg = c.createGain(); lfo.frequency.setValueAtTime(o.fm[0], t); lg.gain.setValueAtTime(o.fm[1], t);
    lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t); lfo.stop(end + r + .05); }
  osc.start(t); osc.stop(end + r + .05);
  osc.onended = () => { try { osc.disconnect(); g.disconnect(); if (filt) filt.disconnect(); if (o.vibG) o.vibG.disconnect(osc.detune); if (lg) lg.disconnect(); } catch (e) { } };
}
// filtered noise burst. type: filter type; f0->f1 sweep; ex.swell: rise then fall
function _au_noise(dest, t, dur, v, type, f0, f1, q, ex) {
  const c = _au.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = _au.noise; src.loop = true;
  f.type = type || 'lowpass'; f.frequency.setValueAtTime(f0 || 1000, t); if (q) f.Q.setValueAtTime(q, t);
  if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  if (ex && ex.swell) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * .5); g.gain.linearRampToValueAtTime(.0001, t + dur); }
  else { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur); }
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(t, Math.random() * 1.5); src.stop(t + dur + .05);
  src.onended = () => { try { src.disconnect(); f.disconnect(); g.disconnect(); } catch (e) { } };
}

// ---------- public: init ----------
function AudioInit() {
  try {
    if (_au.ctx) { if (_au.ctx.state === 'suspended') _au.ctx.resume(); return; }
    if (_au.dead) return;
    const AC = (typeof AudioContext !== 'undefined' && AudioContext) || (typeof webkitAudioContext !== 'undefined' && webkitAudioContext);
    if (!AC) { _au.dead = true; return; }
    const c = new AC();
    _au.master = c.createGain(); _au.master.gain.value = .9;
    _au.comp = c.createDynamicsCompressor();
    _au.comp.threshold.value = -14; _au.comp.knee.value = 12; _au.comp.ratio.value = 6; _au.comp.attack.value = .004; _au.comp.release.value = .2;
    _au.master.connect(_au.comp); _au.comp.connect(c.destination);
    _au.musicG = c.createGain(); _au.sfxG = c.createGain();
    _au.musicG.gain.value = _au_vol('music', .6) * .55; _au.sfxG.gain.value = _au_vol('sfx', .8);
    _au.musicG.connect(_au.master); _au.sfxG.connect(_au.master);
    const sr = c.sampleRate || 44100, n = sr * 2, buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    _au.noise = buf; _au.ctx = c;
    if (c.state === 'suspended') { const p = c.resume(); if (p && p.catch) p.catch(() => { }); }
    if (_au.want !== undefined) { const w = _au.want; _au.want = undefined; AudioMusic(w); }
  } catch (e) { _au.ctx = null; _au.dead = true; }
}

// ---------- music engine ----------
function _au_retire(M, fade) {
  try {
    const c = _au.ctx, now = c.currentTime;
    M.bus.fade.gain.cancelScheduledValues(now);
    M.bus.fade.gain.setValueAtTime(M.bus.fade.gain.value, now);
    M.bus.fade.gain.linearRampToValueAtTime(0, now + (fade || .25));
    _au.old.push({ t: now + (fade || .25) + (M.def.echo && M.def.echo.t ? 2.5 : 1.5), M });
  } catch (e) { }
}
function _au_mkbus(def, bpm) {
  const c = _au.ctx, now = c.currentTime, B = {}, ec = Object.assign({}, _AU_DEF.echo, def.echo || {});
  B.fade = c.createGain(); B.fade.gain.setValueAtTime(0.0001, now); B.fade.gain.linearRampToValueAtTime(1, now + .15); B.fade.connect(_au.musicG);
  B.lead = c.createGain(); B.lead.connect(B.fade);
  B.pad = c.createGain(); B.pad.connect(B.fade);
  B.bass = c.createGain(); B.bass.connect(B.fade);
  B.drum = c.createGain(); B.drum.gain.value = def.dv == null ? .5 : def.dv; B.drum.connect(B.fade);
  B.send = c.createGain(); B.send.gain.value = ec.w;
  B.dly = c.createDelay(3); B.dly.delayTime.value = Math.min(2.9, 60 / bpm * ec.t);
  B.fb = c.createGain(); B.fb.gain.value = ec.fb; B.lp = c.createBiquadFilter(); B.lp.type = 'lowpass'; B.lp.frequency.value = 2400;
  B.send.connect(B.dly); B.dly.connect(B.lp); B.lp.connect(B.fb); B.fb.connect(B.dly); B.lp.connect(B.fade);
  B.lead.connect(B.send);
  B.arp = c.createGain(); B.arp.connect(B.fade); B.arp.connect(B.send);
  B.vibG = c.createGain(); const lead = Object.assign({}, _AU_DEF.lead, def.lead || {});
  B.vibG.gain.value = lead.vib || 0;
  B.lfo = c.createOscillator(); B.lfo.frequency.value = lead.vr || 5.5; B.lfo.connect(B.vibG); B.lfo.start();
  B.stops = [B.lfo];
  if (def.pulse) { B.pulse = c.createGain(); B.pulse.gain.value = 1 - def.pulse * .5; const pl = c.createOscillator(), pg = c.createGain();
    pl.frequency.value = .42; pg.gain.value = def.pulse * .5; pl.connect(pg); pg.connect(B.pulse.gain); pl.start(); B.stops.push(pl); B.pad.disconnect(); B.pad.connect(B.pulse); B.pulse.connect(B.fade); }
  return B;
}
function _au_drum(M, e, t) {
  const c = _au.ctx, D = M.bus.drum;
  if (e.k) {
    _au_tone(D, t, 150, .2, { w: 'sin', v: .9, a: .002, s: .05, r: .04, sl: 42 });
    const pg = M.bus.pad.gain; pg.setValueAtTime(.45, t); pg.linearRampToValueAtTime(1, t + .2);
  }
  if (e.s) { _au_noise(D, t, .14, .5, 'bandpass', 2200, 1500, 0.8); _au_tone(D, t, 200, .09, { w: 'tri', v: .3, s: .1, sl: 120 }); }
  if (e.h) _au_noise(D, t, .035, .22, 'highpass', 7500);
  if (e.t) _au_tone(D, t, 210, .3, { w: 'sin', v: .6, s: .1, r: .08, sl: 85 });
  if (e.m) { _au_tone(D, t, 780, .07, { w: 'sq', v: .07, s: .1 }); _au_tone(D, t, 1170, .07, { w: 'sq', v: .05, s: .1 }); }
}
function _au_step(M) {
  const c = M.c, st = M.st, t = M.next, sd = M.sd, B = M.bus, def = M.def;
  const L = M.lead, ev = c.lead[st];
  if (ev) _au_tone(B.lead, t, _au_hz(ev.m), ev.d * sd * .95, { w: L.w, v: L.v, a: L.a, s: L.s, r: L.r, cut: L.cut, vibG: L.vib ? B.vibG : null,
    det: L.det ? (Math.random() * 2 - 1) * L.det : 0 });
  const bv = c.bass[st];
  if (bv) _au_tone(B.bass, t, _au_hz(bv.m), bv.d * sd * .92, { w: M.bassc.w, v: M.bassc.v, s: M.bassc.s, r: M.bassc.r, cut: M.bassc.cut });
  for (let h = 0; h < 2; h++) { const am = c.arp[st * 2 + h]; if (am != null) _au_tone(B.arp, t + h * sd / 2, _au_hz(am), sd * .42, { w: M.arpc.w, v: M.arpc.v, s: M.arpc.s, r: M.arpc.r }); }
  if (st % 8 === 0) {
    const bar = st / 8, pn = c.pad[bar];
    if (pn) { const pc = M.padc, len = sd * 8, f = _au.ctx.createBiquadFilter(), g = _au.ctx.createGain();
      f.type = 'lowpass'; f.frequency.setValueAtTime(pc.cut, t); f.frequency.linearRampToValueAtTime(pc.cut * 1.5, t + len * .5); f.frequency.linearRampToValueAtTime(pc.cut * .8, t + len);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pc.v, t + Math.min(.5, len * .3)); g.gain.setValueAtTime(pc.v, t + len * .75); g.gain.linearRampToValueAtTime(.0001, t + len + .15);
      f.connect(g); g.connect(B.pad);
      pn.forEach((n, i) => { const o = _au.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(_au_hz(n), t); o.detune.setValueAtTime((i - 1) * 9, t); o.connect(f); o.start(t); o.stop(t + len + .2);
        o.onended = () => { try { o.disconnect(); } catch (e) { } }; });
      setTimeout(() => { try { f.disconnect(); g.disconnect(); } catch (e) { } }, (len + 2) * 1000);
    }
    if (def.wheeze && bar % 2 === 0) _au_noise(B.pad, t, sd * 16, .09, 'bandpass', 350, 1400, 3, { swell: true });
  }
  const dr = c.drum[st]; if (dr) _au_drum(M, dr, t);
}

function AudioMusic(name) {
  try {
    if (name === 'none' || !name) name = null;
    if (!_au.ctx) { if (!_au.dead) _au.want = name; return; }
    const M0 = _au.M;
    if (M0 && M0.name === name) return;
    if (!name) { if (M0) _au_retire(M0, .3); _au.M = null; return; }
    const def = _AU_TRACKS[name];
    if (!def) return;
    if (M0) _au_retire(M0, .25);
    _au.M = null;
    const c = _au_compile(def), bus = _au_mkbus(def, def.bpm), now = _au.ctx.currentTime;
    _au.M = { name, def, c, bus, st: 0, next: now + .06, sd: 60 / def.bpm / 2, done: false, endT: 0,
      lead: Object.assign({}, _AU_DEF.lead, def.lead || {}), arpc: Object.assign({}, _AU_DEF.arp, def.arp || {}),
      bassc: Object.assign({}, _AU_DEF.bass, def.bass || {}), padc: Object.assign({}, _AU_DEF.pad, def.pad || {}) };
    _au.M.bus.stops.forEach(s => s);
  } catch (e) { }
}

function AudioUpdate(dt) {
  try {
    const c = _au.ctx; if (!c) return;
    const now = c.currentTime;
    const mv = _au_vol('music', .6) * .55, sv = _au_vol('sfx', .8);
    if (mv !== _au.vm) { _au.vm = mv; _au.musicG.gain.setTargetAtTime(mv, now, .03); }
    if (sv !== _au.vs) { _au.vs = sv; _au.sfxG.gain.setTargetAtTime(sv, now, .03); }
    if (c.state === 'suspended' || c.state === 'interrupted') { _au.resumeT -= dt || 0; if (_au.resumeT <= 0) { _au.resumeT = 1; const p = c.resume(); if (p && p.catch) p.catch(() => { }); } return; }
    // dispose faded-out tracks
    for (let i = _au.old.length - 1; i >= 0; i--) { const o = _au.old[i]; if (now > o.t) { _au.old.splice(i, 1);
      try { o.M.bus.stops.forEach(s => { try { s.stop(); } catch (e) { } }); o.M.bus.fade.disconnect(); o.M.bus.send.disconnect(); o.M.bus.lp.disconnect(); o.M.bus.dly.disconnect(); o.M.bus.fb.disconnect(); } catch (e) { } } }
    const M = _au.M; if (!M) return;
    if (M.done) { if (now > M.endT) { _au_retire(M, .05); _au.M = null; } return; }
    if (M.next < now - .3) M.next = now + .05; // hitch / tab switch: resync instead of bursting
    let n = 0;
    while (M.next < now + .35 && n++ < 48) {
      _au_step(M);
      M.next += M.sd; M.st++;
      if (M.st >= M.c.total) { if (M.def.loop) M.st = 0; else { M.done = true; M.endT = M.next + 1.5; break; } }
    }
  } catch (e) { }
}

// ---------- sfx ----------
const _AU_VOICE = { s1: [150, 'saw'], s2: [330, 'sq'], s3: [250, 'sq'], jo: [520, 'p25'], brig: [190, 'sq'], benton: [220, 'tri'], tyler: [390, 'p25'],
  omega: [85, 'saw'], timelord: [300, 'sin'], president: [260, 'tri'], soldier: [205, 'sq'], narrator: [280, 'tri'] };
function _au_T(t, f, d, w, v, sl, ex) { _au_tone(_au.sfxG, t, f, d, Object.assign({ w: w || 'sq', v: v == null ? .2 : v, sl: sl, s: .5, r: .03 }, ex || {})); }
function _au_N(t, d, v, type, f0, f1, q, ex) { _au_noise(_au.sfxG, t, d, v, type, f0, f1, q, ex); }
function _au_Q(t, notes, gap, d, w, v, ex) { notes.forEach((n, i) => _au_T(t + i * gap, typeof n === 'string' ? _au_n(n) : n, d, w, v, 0, ex)); }
const _AU_SFX = {
  blip(t) { _au_T(t, 880, .04, 'sq', .16); },
  confirm(t) { _au_T(t, 660, .05, 'sq', .17); _au_T(t + .05, 990, .09, 'sq', .17); },
  cancel(t) { _au_T(t, 440, .06, 'tri', .25); _au_T(t + .06, 294, .1, 'tri', .25); },
  text(t, o) { const v = _AU_VOICE[o && o.who] || [280, 'sq'], sc = [1, 1.122, 1.26, 1.5, 1.68, .89][Math.floor(Math.random() * 6)];
    _au_T(t, v[0] * sc, .04, v[1], v[1] === 'saw' ? .1 : .12, 0, { s: .8 }); },
  step(t) { _au_N(t, .045, .09, 'lowpass', 700 + Math.random() * 400, 250); },
  jump(t) { _au_T(t, 280, .15, 'sq', .15, 760); },
  land(t) { _au_N(t, .09, .22, 'lowpass', 600, 150); _au_T(t, 130, .09, 'sin', .3, 55); },
  bump(t) { _au_T(t, 170, .1, 'sin', .35, 70); _au_N(t, .05, .15, 'lowpass', 900, 300); },
  switch(t) { _au_T(t, 500, .12, 'tri', .2, 1000); _au_T(t + .08, 1000, .12, 'tri', .2, 500); _au_Q(t + .1, ['e6', 'b6', 'e7'], .045, .08, 'sin', .09); },
  hit(t) { _au_N(t, .12, .45, 'bandpass', 1800, 600, .9); _au_T(t, 230, .1, 'sq', .22, 70); },
  crit(t) { _au_N(t, .28, .5, 'bandpass', 2400, 400, .8); _au_T(t, 300, .16, 'sq', .25, 55); _au_T(t + .02, 1400, .18, 'p25', .13, 2400); _au_Q(t + .07, [1760, 2349], .06, .1, 'sin', .1); },
  miss(t) { _au_N(t, .18, .16, 'highpass', 2500, 5000, .6, { swell: true }); },
  dodge(t) { _au_T(t, 500, .13, 'sin', .22, 1500); _au_N(t, .1, .1, 'highpass', 3000, 6000, .5, { swell: true }); },
  counter(t) { _au_N(t, .1, .4, 'bandpass', 3000, 1500, 1); _au_T(t, 880, .06, 'sq', .17); _au_T(t + .06, 1320, .06, 'sq', .17); _au_T(t + .12, 1760, .14, 'sq', .17); },
  hurt(t) { _au_T(t, 330, .22, 'saw', .22, 90); _au_N(t, .12, .3, 'lowpass', 1500, 300); },
  ko(t) { [392, 330, 262, 196, 131].forEach((f, i) => _au_T(t + i * .12, f, .16, 'saw', .18, f * .85, { cut: 1500 })); _au_N(t + .5, .3, .15, 'lowpass', 600, 100); },
  heal(t) { _au_Q(t, ['c5', 'e5', 'g5', 'c6', 'e6'], .07, .2, 'sin', .17, { s: .3, r: .15 }); _au_Q(t + .02, ['c6', 'e6', 'g6'], .09, .22, 'tri', .05); },
  sp(t) { _au_Q(t, ['e6', 'g6', 'b6'], .05, .09, 'tri', .14); _au_T(t, 600, .2, 'sin', .09, 1800); },
  levelup(t) { _au_Q(t, ['c5', 'e5', 'g5', 'c6', 'e6', 'g6'], .075, .1, 'p25', .16); _au_Q(t + .5, ['c6', 'e6', 'g6', 'c7'], 0, .55, 'p25', .1, { s: .6, r: .2 }); _au_T(t + .5, 131, .55, 'tri', .25); },
  coin(t) { _au_T(t, 988, .05, 'sq', .14); _au_T(t + .05, 1319, .25, 'sq', .14, 0, { s: .2, r: .12 }); },
  item(t) { _au_Q(t, ['g5', 'c6', 'e6', 'g6'], .06, .16, 'sin', .17, { s: .3, r: .1 }); },
  door(t) { _au_N(t, .55, .3, 'lowpass', 500, 180, 2); _au_T(t, 90, .55, 'saw', .1, 55, { cut: 300 }); _au_T(t + .5, 160, .08, 'sq', .1, 100); },
  break(t) { _au_N(t, .45, .6, 'lowpass', 3000, 200); _au_N(t, .2, .35, 'bandpass', 1200, 500, 1); _au_T(t, 120, .2, 'sin', .4, 40);
    [.06, .14, .22].forEach(d => _au_N(t + d, .06, .22, 'bandpass', 2000 + d * 4000, 700, 2)); },
  console(t) { [1200, 1600, 900, 1400, 1800].forEach((f, i) => _au_T(t + i * .05, f * (1 + Math.random() * .1), .035, 'sq', .1)); _au_T(t + .26, 600, .12, 'tri', .16); },
  mech(t) { _au_T(t, 105, .08, 'sq', .3, 60); _au_N(t, .05, .3, 'bandpass', 1800, 900, 2); _au_T(t + .09, 190, .06, 'sq', .2, 120); _au_N(t + .14, .12, .22, 'lowpass', 900, 250); _au_T(t + .24, 1500, .03, 'sq', .08); },
  plate(t) { _au_T(t, 220, .09, 'sin', .35, 90); _au_T(t + .02, 440, .05, 'tri', .1); _au_N(t, .04, .12, 'bandpass', 1500, 800); },
  vent(t) { _au_N(t, .45, .22, 'bandpass', 3000, 1200, 1.5, { swell: true }); _au_T(t + .3, 180, .12, 'sq', .08, 120); },
  sonic(t) { _au_T(t, 1700, .8, 'sin', .15, 0, { fm: [13, 520], a: .02, s: .8, r: .1 }); _au_T(t, 3400, .8, 'sin', .05, 0, { fm: [9, 900], a: .02, s: .7, r: .1 }); },
  recorder(t) { [['d5', .2], ['f5', .2], ['a5', .28], ['g5', .2], ['e5', .55]].reduce((tt, n) => {
      const f = _au_n(n[0]); _au_T(tt, f, n[1], 'sin', .2, 0, { a: .05, s: .85, r: .07, lv: [5.2, 9] }); _au_T(tt, f * 2, n[1], 'tri', .03, 0, { a: .06, s: .8, r: .06 });
      _au_N(tt, n[1], .05, 'bandpass', f * 2.5, 0, 4, { swell: true }); return tt + n[1]; }, t); },
  scan(t) { _au_T(t, 300, .6, 'sin', .15, 2200, { a: .05 }); _au_T(t + .05, 600, .6, 'tri', .06, 4400, { a: .05 }); for (let i = 0; i < 5; i++) _au_T(t + .25 + i * .07, 2000 + i * 300, .03, 'sq', .06); },
  confuse(t) { _au_T(t, 700, .5, 'saw', .1, 0, { fm: [8, 400], cut: 2500, a: .02 }); _au_T(t, 300, .5, 'sin', .12, 900, { fm: [12, 150] }); _au_Q(t + .3, ['e6', 'c6', 'a5'], .07, .06, 'tri', .08); },
  special(t) { _au_T(t, 200, .45, 'saw', .1, 1600, { cut: 2500, a: .05 }); _au_Q(t + .3, ['c6', 'e6', 'g6', 'c7'], .04, .3, 'sin', .09, { s: .3 }); _au_N(t + .35, .25, .1, 'highpass', 4000, 8000, .5, { swell: true }); },
  team(t) { _au_N(t, .8, .4, 'bandpass', 400, 4000, .8, { swell: true }); [262, 330, 392, 523].forEach(f => _au_T(t + .35, f, .55, 'saw', .09, 0, { cut: 2500, s: .4, r: .2 }));
    _au_T(t + .35, 160, .4, 'sin', .5, 40); _au_N(t + .35, .4, .45, 'lowpass', 3000, 300); _au_Q(t + .4, ['c6', 'g6', 'c7'], .06, .3, 'p25', .1, { s: .3 }); },
  timing(t) { _au_T(t, 1500, .03, 'sq', .11); },
  great(t) { _au_T(t, 1319, .5, 'sin', .2, 0, { s: .2, r: .2 }); _au_T(t + .06, 1760, .5, 'sin', .14, 0, { s: .2, r: .2 }); _au_T(t + .12, 2637, .45, 'sin', .1, 0, { s: .2, r: .2 }); _au_T(t, 3951, .08, 'tri', .06); },
  tardis(t) {
    const c = _au.ctx, D = 3.2, out = c.createGain(), amp = c.createGain(), lp = c.createBiquadFilter();
    out.gain.setValueAtTime(.0001, t); out.gain.linearRampToValueAtTime(.34, t + .25); out.gain.setValueAtTime(.34, t + D - .5); out.gain.linearRampToValueAtTime(.0001, t + D);
    lp.type = 'lowpass'; lp.Q.setValueAtTime(5, t);
    lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(2400, t + 1.3); lp.frequency.exponentialRampToValueAtTime(400, t + 3);
    amp.gain.value = .65; lp.connect(amp); amp.connect(out); out.connect(_au.sfxG);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.type = 'sine'; lfo.frequency.setValueAtTime(4, t); lfo.frequency.linearRampToValueAtTime(13, t + 1.4); lfo.frequency.linearRampToValueAtTime(5, t + 3);
    lg.gain.value = .35; lfo.connect(lg); lg.connect(amp.gain); lfo.start(t); lfo.stop(t + D + .1);
    [[70, 380, 110, 'sawtooth', 1], [35, 190, 55, 'sawtooth', 1], [105, 570, 165, 'square', .4]].forEach((p, i) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = p[3]; o.frequency.setValueAtTime(p[0], t); o.frequency.exponentialRampToValueAtTime(p[1], t + 1.3);
      o.frequency.exponentialRampToValueAtTime(p[2], t + 3); o.detune.setValueAtTime(i * 7, t); g.gain.value = p[4] * .5; o.connect(g); g.connect(lp); o.start(t); o.stop(t + D + .1); });
    const ng = c.createGain(); ng.gain.value = .8; ng.connect(out); _au_noise(ng, t, D, .5, 'bandpass', 400, 2800, 1.8, { swell: true });
    _au_noise(ng, t + .2, 2.5, .25, 'highpass', 1500, 4000, .5, { swell: true });
    setTimeout(() => { try { out.disconnect(); amp.disconnect(); lp.disconnect(); lg.disconnect(); ng.disconnect(); } catch (e) { } }, (D + 1) * 1000);
  },
  explosion(t) { _au_N(t, 1.3, .8, 'lowpass', 4000, 80, .8); _au_T(t, 95, .8, 'sin', .8, 28); _au_N(t, .15, .5, 'bandpass', 2500, 800, 1); _au_N(t + .1, .6, .3, 'lowpass', 900, 100); },
  antimatter(t) { _au_T(t, 90, .7, 'saw', .12, 2400, { cut: 3000, a: .5 }); _au_N(t, .7, .35, 'bandpass', 200, 5000, 3, { swell: true });
    _au_T(t + .7, 140, .5, 'sin', .6, 30); _au_N(t + .7, .5, .5, 'lowpass', 3500, 100); _au_T(t + .7, 2600, .2, 'sin', .1, 300); },
  omega(t) { const c = _au.ctx, g = c.createGain(), sh = c.createWaveShaper(), lp = c.createBiquadFilter(), am = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    sh.curve = _au_curve(); lp.type = 'lowpass'; lp.Q.setValueAtTime(6, t); lp.frequency.setValueAtTime(260, t); lp.frequency.linearRampToValueAtTime(800, t + .5); lp.frequency.linearRampToValueAtTime(220, t + 1.4);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.55, t + .15); g.gain.setValueAtTime(.55, t + .9); g.gain.linearRampToValueAtTime(.0001, t + 1.4);
    am.gain.value = .7; lfo.frequency.value = 23; lg.gain.value = .3; lfo.connect(lg); lg.connect(am.gain); lfo.start(t); lfo.stop(t + 1.5);
    [52, 55.5, 78].forEach((f, i) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.2, t); o.frequency.exponentialRampToValueAtTime(f, t + .4);
      o.frequency.exponentialRampToValueAtTime(f * .8, t + 1.4); o.connect(sh); o.start(t); o.stop(t + 1.5); });
    sh.connect(lp); lp.connect(am); am.connect(g); g.connect(_au.sfxG); _au_N(t, 1.3, .12, 'bandpass', 300, 150, 4, { swell: true });
    setTimeout(() => { try { g.disconnect(); sh.disconnect(); lp.disconnect(); am.disconnect(); lg.disconnect(); } catch (e) { } }, 2200); },
  shield(t) { _au_T(t, 700, .45, 'sin', .13, 1100, { lv: [11, 25], a: .03 }); _au_T(t, 1050, .45, 'sin', .09, 1650, { lv: [9, 30], a: .03 }); _au_T(t + .05, 350, .4, 'tri', .1, 550); },
  warp(t) { _au_T(t, 200, .25, 'saw', .1, 1700, { cut: 3000 }); _au_T(t + .25, 1700, .3, 'saw', .1, 150, { cut: 3000 }); _au_N(t, .55, .22, 'bandpass', 500, 4000, 2, { swell: true }); _au_T(t, 600, .5, 'sin', .1, 0, { fm: [18, 300] }); },
  fall(t) { _au_T(t, 900, .9, 'sin', .22, 90, { fm: [9, 60] }); _au_T(t, 450, .9, 'tri', .08, 60); },
  save(t) { _au_Q(t, ['g5', 'c6', 'e6', 'g6'], .09, .22, 'p25', .13, { s: .3, r: .1 }); _au_T(t + .35, 1568 * 2, .3, 'sin', .05); },
  menu(t) { _au_T(t, 520, .035, 'tri', .22); _au_T(t + .035, 780, .05, 'tri', .18); },
  alarm(t) { for (let i = 0; i < 4; i++) { _au_T(t + i * .22, 880, .1, 'sq', .12); _au_T(t + i * .22 + .1, 660, .1, 'sq', .12); } }
};
const _AU_GAP = { text: .028, step: .08, blip: .035, timing: .03, plate: .05 };

function AudioSfx(name, opts) {
  try {
    const c = _au.ctx; if (!c) return;
    const fn = _AU_SFX[name]; if (!fn) return;
    const now = c.currentTime, last = _au.lastSfx[name] || -1;
    if (now - last < (_AU_GAP[name] || .02)) return;
    _au.lastSfx[name] = now;
    if (c.state === 'suspended') return;
    fn(now + .005, opts || {});
  } catch (e) { }
}
