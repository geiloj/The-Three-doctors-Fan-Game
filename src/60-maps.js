'use strict';
// ============================================================
// MAPS: the five areas. Rows are generated with a tiny builder so
// every row has equal length; the result is plain data (see SPEC).
// ============================================================
const MAPS = {};

function _mp_build(w, h) {
  const t = []; for (let y = 0; y < h; y++) t.push(new Array(w).fill('#'));
  const legend = {};
  const pool = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnpqrstuxyz0123456789!@$%^&*+?:;<>/-';
  let n = 0;
  const api = {
    w, h, legend,
    rect(x, y, ww, hh, ch) { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (j >= 0 && j < h && i >= 0 && i < w) t[j][i] = ch; return api; },
    set(x, y, ch) { t[y][x] = ch; return api; },
    get(x, y) { return (t[y] && t[y][x]) || '#'; },
    // sprinkle floor variants and decorative wall faces (deterministic)
    decor(floorCh) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const c = t[y][x], hsh = (x * 7 + y * 13 + x * y) % 11;
        if (c === '.' && hsh === 0) t[y][x] = floorCh || ',';
        if (c === '#' && y + 1 < h && t[y + 1][x] === '.' && (x * 5 + y * 3) % 6 === 0) t[y][x] = 'w';
      }
      return api;
    },
    put(x, y, def) { const c = pool[n++]; if (!c) throw new Error('legend pool exhausted'); legend[c] = def; t[y][x] = c; return c; },
    shards(prefix, list) { list.forEach((p, i) => api.put(p[0], p[1], { t: 'shard', id: prefix + (i + 1) })); return api; },
    rows() { return t.map(r => r.join('')); }
  };
  return api;
}

// ------------------------------------------------------------
// 1. UNIT HQ  (44 x 26)
// ------------------------------------------------------------
(function () {
  const b = _mp_build(44, 26);
  b.rect(2, 16, 9, 7, '.');            // A: briefing room
  b.rect(11, 19, 3, 2, '.');           // corridor A-B
  b.rect(14, 14, 11, 10, '.');         // B: collapsed floor
  b.rect(19, 14, 1, 10, 'o');          // 1-wide chasm (walking jump)
  b.rect(25, 19, 2, 2, '.');           // corridor B-C
  b.rect(27, 19, 2, 2, 'o');           // 2-wide chasm (running jump)
  b.rect(29, 19, 2, 2, '.');
  b.rect(31, 14, 11, 10, '.');         // D: the leak room
  b.rect(35, 14, 1, 10, '~');          // 1-wide energy leak
  b.rect(40, 10, 2, 4, '.');           // passage north
  b.rect(30, 3, 12, 7, '.');           // E: TARDIS bay
  b.rect(30, 2, 4, 1, 'v');            // vent over the door (x30..33)
  b.rect(29, 2, 1, 1, 'v'); b.rect(26, 2, 3, 1, 'v');
  b.rect(17, 3, 12, 7, '.');           // F: lab
  b.rect(16, 3, 1, 2, '.');            // opening to G
  b.rect(2, 3, 14, 7, '.');            // G: containment lab (boss)
  b.rect(20, 11, 5, 2, '.');           // secret closet
  // decoration inside G
  b.rect(3, 3, 2, 1, '='); b.rect(7, 3, 2, 1, '='); b.rect(13, 3, 2, 1, '=');
  b.decor();
  b.set(29, 4, 'w'); b.set(29, 5, 'w');   // window: the relay is visible from the bay
  // A
  b.put(2, 16, { t: 'prop', id: 'hq_cab1', kind: 'cabinet', solid: true });
  b.put(10, 16, { t: 'prop', id: 'hq_cab2', kind: 'cabinet', solid: true });
  b.put(2, 22, { t: 'prop', id: 'hq_lamp1', kind: 'lamp', solid: true });
  b.put(9, 22, { t: 'prop', id: 'hq_desk1', kind: 'desk', solid: true });
  b.put(8, 19, { t: 'npc', id: 'hq_brig', who: 'brig', dir: 'left', talk: 'hq_brig' });
  b.put(7, 21, { t: 'npc', id: 'hq_jo', who: 'jo', dir: 'up', talk: 'hq_jo' });
  // B
  b.put(18, 19, { t: 'cube', id: 'hq_cube1', give: 'tea', n: 1 });
  b.put(17, 14, { t: 'trig', id: 'hq_gapcall', script: 'hq_gapcall', w: 1, h: 10 });
  b.put(26, 19, { t: 'trig', id: 'hq_runcall', script: 'hq_runcall', w: 1, h: 2 });
  b.put(16, 21, { t: 'foe', id: 'hq_wisp1', party: ['wisp'], kind: 'wisp', roam: true });
  b.put(23, 21, { t: 'foe', id: 'hq_wisp2', party: ['wisp'], kind: 'wisp', roam: true });
  b.put(24, 14, { t: 'prop', id: 'hq_crate1', kind: 'crate', solid: true });
  b.put(29, 19, { t: 'shard', id: 'hq_sh3' });
  b.put(30, 20, { t: 'shard', id: 'hq_sh4' });
  b.put(21, 15, { t: 'shard', id: 'hq_sh1' });
  b.put(23, 22, { t: 'shard', id: 'hq_sh2' });
  // D
  b.put(33, 14, { t: 'trig', id: 'hq_leakcall', script: 'hq_leakcall', w: 1, h: 10 });
  b.put(33, 18, { t: 'foe', id: 'hq_wisp3', party: ['wisp'], kind: 'wisp', roam: true });
  b.put(38, 21, { t: 'foe', id: 'hq_wisp4', party: ['wisp', 'wisp'], kind: 'wisp', roam: true });
  b.put(38, 17, { t: 'cube', id: 'hq_cube2', give: 'biscuit', n: 1 });
  b.put(39, 15, { t: 'npc', id: 'hq_benton', who: 'benton', dir: 'down', talk: 'hq_benton' });
  b.put(41, 11, { t: 'shard', id: 'hq_sh5' });
  // E
  b.put(40, 10, { t: 'trig', id: 'hq_tardis', script: 'hq_tardis', w: 2, h: 1 });
  b.put(38, 3, { t: 'screen', id: 'hq_scan', talk: 'hq_scanner' });
  b.put(31, 8, { t: 'prop', id: 'hq_crate2', kind: 'crate', solid: true });
  b.put(41, 8, { t: 'prop', id: 'hq_lamp2', kind: 'lamp', solid: true });
  // F
  b.put(29, 6, { t: 'door', id: 'hq_labdoor', need: 'lab_open', style: 'hq', vertical: true });
  b.put(27, 3, { t: 'mech', id: 'hq_mech', sets: 'lab_open', script: 'hq_mech', hint: 'A jammed relay. Rather a small job, for small hands.' });
  b.put(21, 6, { t: 'npc', id: 'hq_tyler', who: 'tyler', dir: 'right', talk: 'hq_tyler' });
  b.put(20, 8, { t: 'prop', id: 'hq_bench1', kind: 'bench', solid: true });
  b.put(21, 8, { t: 'prop', id: 'hq_bench2', kind: 'bench', solid: true });
  b.put(25, 5, { t: 'foe', id: 'hq_wisp5', party: ['wisp'], kind: 'wisp', roam: true });
  b.put(28, 8, { t: 'chest', id: 'hq_chest', give: 'hamper', n: 1 });
  b.put(18, 8, { t: 'shard', id: 'hq_sh6' });
  b.put(18, 5, { t: 'beacon', id: 'hq_beacon' });
  // secret: two odd wall panels flank the hidden one
  b.set(21, 10, 'w'); b.set(23, 10, 'w');
  b.put(21, 9, { t: 'trig', id: 'hq_wallhm', script: 'hq_wallhm', w: 3, h: 1 });
  b.put(22, 10, { t: 'hidden', id: 'hq_hid' });
  b.put(22, 12, { t: 'file', id: 'hq_file' });
  b.put(20, 11, { t: 'shard', id: 'hq_sh7' });
  // G (boss)
  b.put(12, 3, { t: 'trig', id: 'hq_boss', script: 'hq_boss', w: 1, h: 7 });
  MAPS.hq = { name: 'UNIT HQ', area: 'hq', music: 'hq', bg: 'hq', start: [4, 19], onEnter: 'hq_enter', tiles: b.rows(), legend: b.legend };
})();

// ------------------------------------------------------------
// 2. The Antimatter Wastes  (48 x 26)
// ------------------------------------------------------------
(function () {
  const b = _mp_build(48, 26);
  b.rect(1, 17, 9, 7, '.');            // camp
  b.rect(10, 20, 5, 2, '.');           // corridor to the rocks
  b.rect(16, 16, 12, 8, '.');          // Q1
  b.rect(21, 16, 2, 8, 'o');           // 2-wide chasm
  b.rect(17, 18, 2, 2, '~');           // energy pool
  b.rect(25, 11, 2, 5, '.');           // corridor north
  b.rect(20, 5, 13, 6, '.');           // Q2: plate room
  b.rect(26, 2, 1, 3, '.');            // up to the alcove (gate at 26,4)
  b.rect(26, 2, 13, 1, '.');           // alcove corridor y2
  b.rect(38, 3, 1, 1, '.');
  b.rect(34, 4, 10, 9, '.');           // Q3: cages
  b.rect(40, 4, 1, 9, 'o');            // 1-wide chasm
  b.rect(45, 7, 2, 3, '.');            // vestibule
  b.rect(15, 6, 4, 3, '.');            // secret closet
  b.decor();
  // camp
  b.put(8, 17, { t: 'screen', id: 'w_radio', talk: 'wastes_radio' });
  b.put(3, 18, { t: 'prop', id: 'w_jeep', kind: 'jeep', solid: true });
  b.put(2, 22, { t: 'prop', id: 'w_crate1', kind: 'crate', solid: true });
  b.put(3, 22, { t: 'prop', id: 'w_crate2', kind: 'crate', solid: true });
  b.put(9, 19, { t: 'prop', id: 'w_lamp1', kind: 'lamp', solid: true });
  b.put(6, 19, { t: 'npc', id: 'w_brig', who: 'brig', dir: 'left', talk: 'wastes_brig' });
  b.put(7, 22, { t: 'npc', id: 'w_benton', who: 'benton', dir: 'up', talk: 'wastes_benton' });
  b.put(9, 23, { t: 'shard', id: 'w_sh1' });
  // the blockade
  b.put(15, 20, { t: 'rock', id: 'w_rock1', style: 'rock', hint: 'Loose boulder. One properly placed chop would shift it.' });
  b.put(15, 21, { t: 'rock', id: 'w_rock2', style: 'rock', hint: 'Cracked rock. Needs a precise blow.' });
  // Q1
  b.put(17, 17, { t: 'shard', id: 'w_sh2' });
  b.put(18, 22, { t: 'foe', id: 'w_mote1', party: ['mote'], kind: 'mote', roam: true });
  b.put(24, 20, { t: 'foe', id: 'w_gell1', party: ['gell'], kind: 'gell', roam: true });
  b.put(24, 17, { t: 'shard', id: 'w_sh3' });
  b.put(26, 22, { t: 'shard', id: 'w_sh4' });
  b.put(20, 19, { t: 'cube', id: 'w_cube1', give: 'tea', n: 1 });
  b.put(19, 16, { t: 'trig', id: 'w_gapcall', script: 'wastes_gapcall', w: 1, h: 8 });
  // Q2
  b.put(24, 6, { t: 'plate', id: 'w_plateA', sets: 'w_pA' });
  b.put(26, 4, { t: 'door', id: 'w_gate1', need: 'w_pA', style: 'barrier', vertical: false });
  b.put(26, 2, { t: 'plate', id: 'w_plateB', sets: 'w_pB', latch: true });
  b.put(33, 7, { t: 'door', id: 'w_door2', need: 'w_pB', style: 'hq', vertical: true });
  b.put(28, 8, { t: 'foe', id: 'w_gell2', party: ['gell', 'mote'], kind: 'gell', roam: true });
  b.put(30, 6, { t: 'cube', id: 'w_cube2', give: 'biscuit', n: 1 });
  b.put(31, 10, { t: 'shard', id: 'w_sh5' });
  b.put(22, 8, { t: 'foe', id: 'w_mote2', party: ['mote'], kind: 'mote', roam: true });
  // secret
  b.set(19, 6, 'w'); b.set(19, 8, 'w');
  b.put(20, 6, { t: 'trig', id: 'w_wallhm', script: 'wastes_wallhm', w: 1, h: 3 });
  b.put(19, 7, { t: 'hidden', id: 'w_hid' });
  b.put(16, 7, { t: 'file', id: 'w_file' });
  b.put(15, 6, { t: 'shard', id: 'w_sh6' });
  // Q3
  b.put(35, 5, { t: 'cage', id: 'w_cagejo', who: 'jo', need: 'jo_free', talk: 'wastes_jo' });
  b.put(37, 5, { t: 'cage', id: 'w_cagety', who: 'tyler', need: 'ty_free', talk: 'wastes_tyler' });
  b.put(36, 11, { t: 'console', id: 'w_conjo', sets: 'jo_free', script: 'wastes_con_jo', hint: 'Cage controls. Crude, but the logic is Gell-simple.' });
  b.put(42, 11, { t: 'console', id: 'w_conty', sets: 'ty_free', script: 'wastes_con_ty', hint: 'A second cage console, guarded.' });
  b.put(42, 9, { t: 'foe', id: 'w_guard', party: ['gell'], kind: 'gell', guard: true });
  b.put(36, 8, { t: 'foe', id: 'w_mote3', party: ['mote', 'mote'], kind: 'mote', roam: true });
  b.put(43, 5, { t: 'shard', id: 'w_sh7' });
  b.put(44, 8, { t: 'door', id: 'w_gate3', needAll: ['jo_free', 'ty_free'], style: 'gate', vertical: true });
  b.put(45, 7, { t: 'beacon', id: 'w_beacon' });
  b.put(46, 8, { t: 'exit', id: 'w_exit', to: 'palace', at: [2, 17], dir: 'right', msg: 'Not yet. Free the prisoners first.' });
  MAPS.wastes = { name: 'THE ANTIMATTER WASTES', area: 'wastes', music: 'wastes', bg: 'wastes', start: [3, 20], onEnter: 'wastes_enter', tiles: b.rows(), legend: b.legend };
})();

// ------------------------------------------------------------
// 3. Omega's Palace  (50 x 27)
// ------------------------------------------------------------
(function () {
  const b = _mp_build(50, 27);
  b.rect(1, 13, 10, 9, '.');
  b.rect(6, 13, 1, 9, '~');            // hazard strip
  b.rect(11, 17, 1, 1, '.');           // door tile
  b.rect(12, 13, 21, 9, '.');          // Z2 gallery
  b.rect(20, 13, 2, 9, 'o');           // 2-wide chasm
  b.rect(14, 12, 12, 1, 'v');          // vent bridge over the chasm
  b.rect(25, 23, 5, 2, '.');           // closet
  b.rect(34, 16, 15, 9, '.');          // Z3 guard room
  b.rect(35, 15, 4, 1, 'v');           // vent strip (recorder pulpit)
  b.rect(39, 15, 1, 1, '.');           // nook beside the corridor mouth: the lured guard steps aside here
  b.rect(40, 11, 1, 5, '.');           // console corridor
  b.rect(47, 10, 1, 5, '.');           // corridor north
  b.rect(38, 3, 11, 7, '.');           // Z4 vestibule
  b.rect(2, 2, 28, 9, '.');            // throne room
  b.rect(2, 5, 36, 2, '_');            // carpet + corridor to throne
  b.decor();
  // Z1
  b.put(4, 13, { t: 'screen', id: 'p_s1a', talk: 'palace_s1a' });
  b.put(9, 13, { t: 'console', id: 'p_c1', sets: 'pal_c1', script: 'palace_c1', hint: 'Door control. Crystal logic, nothing sinister.' });
  b.put(11, 17, { t: 'door', id: 'p_d1', need: 'pal_c1', style: 'palace', vertical: true });
  b.put(8, 19, { t: 'foe', id: 'p_gell1', party: ['gell'], kind: 'gell', roam: true });
  b.put(2, 21, { t: 'shard', id: 'p_sh1' });
  b.put(2, 14, { t: 'prop', id: 'p_lamp1', kind: 'lamp', solid: true });
  b.put(9, 21, { t: 'prop', id: 'p_pil1', kind: 'pillar', solid: true });
  // Z2
  b.put(13, 13, { t: 'trig', id: 'p_banter1', script: 'palace_banter1', w: 1, h: 3 });
  b.put(24, 13, { t: 'mech', id: 'p_m1', sets: 'pal_m1', script: 'palace_m1', hint: 'A mechanism in a very small niche.' });
  b.put(30, 13, { t: 'console', id: 'p_c2', sets: 'pal_c2', script: 'palace_c2', hint: 'Gate logic. Wants a steady hand.' });
  b.put(33, 17, { t: 'door', id: 'p_d2', needAll: ['pal_m1', 'pal_c2'], style: 'palace', vertical: true });
  b.put(15, 18, { t: 'foe', id: 'p_gell2', party: ['gell'], kind: 'gell', roam: true });
  b.put(28, 16, { t: 'foe', id: 'p_mote1', party: ['mote'], kind: 'mote', roam: true });
  b.put(25, 19, { t: 'foe', id: 'p_sent1', party: ['sentinel'], kind: 'sentinel', roam: true });
  b.put(15, 20, { t: 'shard', id: 'p_sh2' });
  b.put(31, 20, { t: 'shard', id: 'p_sh3' });
  b.put(23, 16, { t: 'cube', id: 'p_cube1', give: 'restore', n: 1 });
  b.put(18, 14, { t: 'screen', id: 'p_s1b', talk: 'palace_s1b' });
  // secret
  b.set(26, 22, 'w'); b.set(28, 22, 'w');
  b.put(26, 21, { t: 'trig', id: 'p_wallhm', script: 'palace_wallhm', w: 3, h: 1 });
  b.put(27, 22, { t: 'hidden', id: 'p_hid' });
  b.put(27, 24, { t: 'file', id: 'p_file' });
  b.put(25, 23, { t: 'shard', id: 'p_sh4' });
  // Z3
  b.put(40, 11, { t: 'console', id: 'p_c3', sets: 'pal_c3', script: 'palace_c3', hint: 'The throne-road lock. Something is guarding it.' });
  b.put(40, 14, { t: 'foe', id: 'p_guard', party: ['gell'], kind: 'gell', guard: true });
  b.put(47, 15, { t: 'door', id: 'p_d3', need: 'pal_c3', style: 'palace', vertical: false });
  b.put(35, 17, { t: 'screen', id: 'p_s1c', talk: 'palace_s1c' });
  b.put(44, 20, { t: 'foe', id: 'p_sent2', party: ['sentinel', 'mote'], kind: 'sentinel', roam: true });
  b.put(37, 22, { t: 'foe', id: 'p_mote2', party: ['mote'], kind: 'mote', roam: true });
  b.put(46, 23, { t: 'shard', id: 'p_sh5' });
  b.put(42, 18, { t: 'cube', id: 'p_cube2', give: 'tea', n: 1 });
  // Z4 and throne
  b.put(46, 9, { t: 'trig', id: 'p_meet', script: 'palace_meet', w: 3, h: 1 });
  b.put(41, 4, { t: 'shard', id: 'p_sh6' });
  b.put(34, 5, { t: 'beacon', id: 'p_beacon' });
  b.put(27, 3, { t: 'shard', id: 'p_sh7' });
  b.put(22, 2, { t: 'trig', id: 'p_boss', script: 'palace_boss', w: 1, h: 9 });
  for (const [x, y] of [[8, 3], [8, 9], [14, 3], [14, 9], [20, 3], [20, 9]]) b.put(x, y, { t: 'prop', id: 'p_tp' + x + '_' + y, kind: 'pillar', solid: true });
  MAPS.palace = { name: "OMEGA'S PALACE", area: 'palace', music: 'palace', bg: 'palace', start: [3, 17], onEnter: 'palace_enter', tiles: b.rows(), legend: b.legend };
})();

// ------------------------------------------------------------
// 4. The Singularity's Heart  (44 x 28)
// ------------------------------------------------------------
(function () {
  const b = _mp_build(44, 28);
  b.rect(1, 20, 10, 7, '.');           // V1
  b.rect(11, 22, 5, 3, 'o');           // void under bridge 1
  b.rect(16, 16, 12, 11, '.');         // V2
  b.rect(24, 10, 2, 5, 'v');           // vent shaft
  b.rect(24, 10, 1, 1, '.'); b.rect(25, 10, 1, 1, '.');
  b.rect(28, 21, 1, 1, '.');           // door gap
  b.rect(29, 20, 6, 3, 'o');           // void under bridge 2
  b.rect(31, 21, 1, 1, '.');           // island
  b.rect(34, 12, 4, 14, '.');          // V3 west
  b.rect(38, 12, 3, 14, 'o');          // wide chasm
  b.rect(38, 14, 3, 1, 'v');           // vent bridge
  b.rect(41, 12, 2, 14, '.');          // V3 east
  b.rect(30, 2, 13, 9, '.');           // V4 arena
  b.rect(4, 16, 3, 3, '.');            // secret closet
  b.decor();
  // V1
  b.put(3, 20, { t: 'screen', id: 'v_s1', talk: 'void_s1' });
  b.put(9, 25, { t: 'shard', id: 'v_sh1' });
  b.put(6, 24, { t: 'foe', id: 'v_shade1', party: ['shade'], kind: 'shade', roam: true });
  b.set(4, 19, 'w'); b.set(6, 19, 'w');
  b.put(4, 20, { t: 'trig', id: 'v_wallhm', script: 'void_wallhm', w: 3, h: 1 });
  b.put(5, 19, { t: 'hidden', id: 'v_hid' });
  b.put(5, 17, { t: 'file', id: 'v_file' });
  b.put(4, 16, { t: 'shard', id: 'v_sh2' });
  // bridge 1 (all together)
  for (let x = 11; x <= 15; x++) b.put(x, 23, { t: 'phase', id: 'v_ph1_' + x, period: 2, offset: 0 });
  // V2
  b.put(17, 17, { t: 'shard', id: 'v_sh3' });
  b.put(18, 24, { t: 'plate', id: 'v_pl1', sets: 'v_pA' });
  b.put(24, 15, { t: 'door', id: 'v_bar1', need: 'v_pA', style: 'barrier', vertical: false });
  b.put(25, 10, { t: 'mech', id: 'v_mech1', sets: 'v_m1', script: 'void_m1', hint: 'A will-forged lever in a pocket of space.' });
  b.put(26, 24, { t: 'console', id: 'v_con1', sets: 'v_c1', script: 'void_c1', hint: 'A console humming in the wrong key.' });
  b.put(28, 21, { t: 'door', id: 'v_g1', needAll: ['v_m1', 'v_c1'], style: 'gate', vertical: true });
  b.put(21, 20, { t: 'foe', id: 'v_shade2', party: ['shade'], kind: 'shade', roam: true });
  b.put(23, 18, { t: 'cube', id: 'v_cube1', give: 'tea', n: 1 });
  b.put(26, 17, { t: 'screen', id: 'v_s1b', talk: 'void_s1b' });
  // bridge 2: three tiles, island, two tiles in opposite phase
  b.put(29, 21, { t: 'phase', id: 'v_ph2_1', period: 2, offset: 0 });
  b.put(30, 21, { t: 'phase', id: 'v_ph2_2', period: 2, offset: 0 });
  b.put(32, 21, { t: 'phase', id: 'v_ph2_3', period: 2, offset: 2 });
  b.put(33, 21, { t: 'phase', id: 'v_ph2_4', period: 2, offset: 2 });
  // V3
  b.put(35, 16, { t: 'foe', id: 'v_sent1', party: ['sentinel'], kind: 'sentinel', roam: true });
  b.put(36, 22, { t: 'foe', id: 'v_shade3', party: ['shade', 'shade'], kind: 'shade', roam: true });
  b.put(42, 13, { t: 'mech', id: 'v_mech2', sets: 'v_m2', script: 'void_m2', hint: 'Another lever, across the chasm.' });
  b.put(42, 23, { t: 'console', id: 'v_con2', sets: 'v_c2', script: 'void_c2', hint: 'The last lock. It hums a sad tune.' });
  b.put(42, 16, { t: 'shard', id: 'v_sh4' });
  b.put(41, 24, { t: 'shard', id: 'v_sh5' });
  b.put(36, 11, { t: 'door', id: 'v_g3', needAll: ['v_m2', 'v_c2'], style: 'gate', vertical: false });
  for (let x = 38; x <= 40; x++) b.put(x, 22, { t: 'phase', id: 'v_ph3_' + x, period: 2, offset: 0 });
  // V4
  b.put(34, 10, { t: 'prop', id: 'v_lamp', kind: 'lamp', solid: true });
  b.put(33, 9, { t: 'beacon', id: 'v_beacon' });
  b.put(40, 9, { t: 'shard', id: 'v_sh6' });
  b.put(31, 7, { t: 'trig', id: 'v_boss', script: 'void_boss', w: 11, h: 1 });
  MAPS.void = { name: "THE SINGULARITY'S HEART", area: 'void', music: 'void', bg: 'void', start: [3, 23], onEnter: 'void_enter', tiles: b.rows(), legend: b.legend };
})();

// ------------------------------------------------------------
// 5. Omega's Chamber  (36 x 20)
// ------------------------------------------------------------
(function () {
  const b = _mp_build(36, 20);
  b.rect(1, 5, 32, 11, '.');
  b.rect(1, 9, 32, 3, '_');           // carpet
  b.rect(16, 5, 2, 11, 'o');          // 2-wide chasm across the hall
  b.rect(22, 5, 1, 11, '#');          // wall with the lock door
  b.rect(11, 2, 5, 2, '.');           // secret closet
  b.decor();
  b.put(2, 8, { t: 'screen', id: 'c_s1', talk: 'chamber_s1' });
  b.put(3, 6, { t: 'shard', id: 'c_sh1' });
  b.put(3, 14, { t: 'shard', id: 'c_sh2' });
  b.put(8, 8, { t: 'console', id: 'c_con', sets: 'ch_c1', script: 'chamber_con', hint: 'A lock. Humming sadly.' });
  b.put(11, 5, { t: 'trig', id: 'c_banter', script: 'chamber_banter', w: 1, h: 11 });
  b.put(12, 14, { t: 'shard', id: 'c_sh3' });
  b.put(22, 10, { t: 'door', id: 'c_door', need: 'ch_c1', style: 'palace', vertical: true });
  b.put(24, 10, { t: 'beacon', id: 'c_beacon' });
  b.put(21, 14, { t: 'shard', id: 'c_sh4' });
  b.set(12, 4, 'w'); b.set(14, 4, 'w');
  b.put(12, 5, { t: 'trig', id: 'c_wallhm', script: 'chamber_wallhm', w: 3, h: 1 });
  b.put(13, 4, { t: 'hidden', id: 'c_hid' });
  b.put(13, 2, { t: 'file', id: 'c_file' });
  b.put(28, 5, { t: 'trig', id: 'c_boss', script: 'chamber_boss', w: 1, h: 11 });
  for (const y of [6, 14]) b.put(26, y, { t: 'prop', id: 'c_pil' + y, kind: 'pillar', solid: true });
  MAPS.chamber = { name: "OMEGA'S CHAMBER", area: 'chamber', music: 'chamber', bg: 'chamber', start: [3, 10], onEnter: 'chamber_enter', tiles: b.rows(), legend: b.legend };
})();
