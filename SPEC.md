# Doctor Who: The Omega Paradox — build spec (shared by all modules)

A complete, mobile-first 2D pixel-art RPG in ONE self-contained HTML file (vanilla JS, Canvas 2D, Web Audio; no libraries, no external files, no network). It retells the 1972–73 serial *The Three Doctors*: the Second and Third Doctors team up against Omega. Genre inspiration: two-character handheld RPGs (explore together, one button per character, turn-based battles with timed presses, team attacks). **All art, music, names of mechanics must be original.** Nothing copied from any existing game. Prefer smaller, finished, polished over big and unfinished. **No placeholders, no TODOs.**

## Build layout

Files in `/home/user/omega/src/` are concatenated in filename order into one `<script>` (plain globals, `'use strict'`, no modules, no `import`). So:
- Use plain top-level `function` declarations and `const` objects. Do NOT redeclare any global name owned by another module (see list below). Prefix private helpers with your module letter (e.g. `_ch_`, `_wo_`, `_au_`, `_bt_`, `_fd_`, `_st_`) to avoid collisions.
- Code must pass `node --check yourfile.js`.
- Never call anything at top level that needs another module that loads later. Just define things. `99-main.js` boots the game.
- Do not touch other modules' files. Only write your own file(s).

| File | Owner | Purpose |
|---|---|---|
| 00-head.html | lead (done) | HTML, CSS, touch controls |
| 01-core.js | lead (done) | canvas, loop, input, coroutines, font, dialogue, fx, particles, state, save |
| 10-audio.js | Audio agent | music + sfx |
| 20-chars.js | Character-art agent | Doctors, NPCs, portraits, enemies, Omega |
| 21-world.js | World-art agent | tiles, props, parallax, battle backgrounds, icons, title art |
| 30-field.js | Field agent | field scene, title, menus, game over, victory, cards, transitions |
| 40-battle.js | Battle agent | battle scene, enemies' stats & AI, team attacks, Omega fight |
| 60-maps.js | Story agent | the five area maps |
| 61-story.js | Story agent | all cutscene/dialogue scripts |
| 99-main.js | lead | boot |

Read `src/01-core.js` fully before writing code: it is the API you build on.

## Core API (01-core.js) — summary

- Resolution: `W=320, H=180`, tile `TS=16`. Draw everything onto the low-res context **`g`** (global). Integer coordinates only (use `Math.round`). Nearest-neighbour scaling is automatic.
- `px(ctx,x,y,w,h,col)` integer pixel rect. `clamp, lerp, rnd(a,b), irnd(a,b), choice, dist, ease, easeOut, easeIn`.
- Text: `text([ctx,] str, x, y, col, {align:'left'|'center'|'right', shadow:false|col, outline:col})`, 5×7 font, 6px advance, line height ~10. `textW(str)`, `wrap(str, maxW)` → lines. Special glyphs: `^` up arrow, `|` down arrow, `{` left arrow, `}` right arrow, `~` heart, `@` star, `$` music note.
- UI: `box(x,y,w,h,{bg,edge,mid})` handheld-style framed panel. `bar(x,y,w,h,val,max,col,back)`.
- Input `In`: logical keys `'up','down','left','right','a','b','run','switch','menu'`. `In.down(k)` held, `In.pressed(k)` pressed this frame, `In.confirm()` = a or b or canvas tap, `In.running()` run toggle/shift, `In.dir()` → {x,y} in -1..1, `In.tapped/In.tapX/In.tapY` canvas tap in game pixels. **Button `a` = the Second Doctor's button (labelled II, blue). Button `b` = the Third Doctor's button (labelled III, red).** Keyboard: arrows/WASD, Z=II, X=III, Shift=run (R toggles), Space/C=Swap, Esc/Enter=Menu.
- Coroutines: class `Co(generator)` with `.update(dt)`, `.done`, `.result`. Inside a generator, `yield 0.5` waits seconds; `yield fn` where `fn(dt)` returns falsy while waiting and `true` or `{r:value}` when done (value becomes the yield expression's result); `yield null` waits one frame; `yield otherGenerator` or `yield* otherGenerator` runs a sub-generator; `yield* all(genA, genB)` runs in parallel. `waitT(t)`, `until(fn)`.
- Dialogue: `yield* say(who, text, mood)`, `const i = yield* ask(who, text, ['Yes','No'], mood)`. `who` ∈ `s1 s2 s3 jo brig benton tyler omega timelord president soldier narrator`. `NAMES` maps ids to display names. Mood ∈ `normal happy angry worried shock smug sad`. `Dlg.active` is true while a box is open (scenes must not move the player then). `Dlg.top=true` puts the box at the top of the screen (battle uses this). The core draws `Dlg` and `Fx` on top of every scene automatically.
- Fx: `Fx.shake(mag,t)`, `Fx.flash(col,t)`, `Fx.sx/Fx.sy` (add to your camera offset), `yield* fadeOut(t,col)`, `yield* fadeIn(t)`, `yield* fadeTo(alpha,t,col)`, `toast(msg,t)` short banner.
- Particles: `new Particles()` → `.add({x,y,vx,vy,life,col,size,g,drag,glow})`, `.burst(x,y,n,col|[cols],speed,{up,g,life,size,glow})`, `.update(dt)`, `.draw(ctx, camX, camY)`.
- Audio wrappers (safe to call any time): `Sfx(name, opts)`, `Music(name)`.
- State: global `S` (replace via `S = newGameState()`; it is a `let`). Fields: `area, x, y, lead ('s2'|'s3'), flags{}, items{tea,biscuit,hamper,restore}, shards, files, beaten{id:true}, taken{id:true}, playTime, onePlan(bool), party.s2/party.s3 {id,name,lvl,xp,hp,maxhp,sp,maxsp,pow,def,spd,joined}`. `ITEMS` table (tea, biscuit, hamper, restore). `SETTINGS {music, sfx}` 0..1. `Save.exists()`, `Save.write()`, `Save.load()`, `Save.saveSettings()`.
- Scenes: `setScene(obj)` where obj has `update(dt)` and `draw()`. setScene does NOT call any init; a scene can be swapped out and swapped back in with its state intact.

## Global names owned by each module (must exist exactly with these signatures)

### Audio (10-audio.js)
- `AudioInit()` create AudioContext (called on first user gesture by core). Must not throw if Web Audio is missing.
- `AudioUpdate(dt)` called every frame (music scheduler with lookahead).
- `AudioSfx(name, opts)` and `AudioMusic(name)` (core wraps these as `Sfx`/`Music`). `AudioMusic(null)` or `'none'` stops music. Calling with the track already playing does nothing. Crossfade/quick fade between tracks.
- Volumes read live from `SETTINGS.music` / `SETTINGS.sfx`.
- Music tracks: `title, tardis, hq, wastes, palace, void, chamber, battle, boss, omega, omega3, victory, fanfare (short battle win jingle, not looping), gameover (not looping), ending`. All original compositions in a classic late-80s/90s handheld sci-fi adventure style.
- Sfx names: `blip, confirm, cancel, text (opts.who for pitch per speaker), step, jump, land, bump, switch, hit, crit, miss, dodge, counter, hurt, ko, heal, sp, levelup, coin (shard), item, door, break (rock smash), console, mech, plate, vent, sonic (sonic screwdriver warble), recorder (short original tune on a recorder-like tone), scan (analysis sweep), confuse, special, team, timing (cue tick), great (perfect timing chime), tardis (original dematerialisation-style wheeze, ~3s), explosion, antimatter, omega (low growl/voice sting), shield, warp, fall, save, menu, alarm`.

### Character art (20-chars.js)
All drawn with integer `px`/`fillRect` pixels on the given ctx (real pixel art: hand-placed shapes, outlines, shading; no anti-aliasing, no emoji, no text). Sprites are original. x,y = **feet/ground point** (bottom-centre).
- `drawDoctor(c, who, x, y, o)` who `'s2'|'s3'`. o: `{dir:'down'|'up'|'left'|'right', anim:'idle'|'walk'|'run'|'jump'|'land'|'attack'|'hurt'|'special'|'victory'|'ko'|'crawl', t:seconds into anim, z:height above ground (draw body raised by z, shadow stays on ground), active:bool (subtle 1px outline + small marker), flash:bool (draw all-white for hit flash), alpha}`.
  - Second Doctor: ~14×22 px. Messy dark mop of hair, expressive face, baggy black frock coat, white shirt, bow tie, check trousers, short and slightly hunched.
  - Third Doctor: ~14×26 px. Curly grey-white bouffant hair, crimson/burgundy velvet smoking jacket, frilled white shirt, bow tie, black cape with red lining, tall and upright.
  - Both must be instantly distinguishable even at this size. Walk/run cycles ≥4 frames; idle breathing/blink; jump/land squash; attack lunge; hurt recoil; special (S2 waves sonic/recorder, S3 aims sonic with a beam glint); victory pose; ko lying down.
- `drawNPC(c, who, x, y, o)` who `jo|brig|benton|tyler|soldier|timelord`. o `{dir, anim:'idle'|'walk'|'talk'|'scared'|'salute', t}`. Jo: blonde, colourful 70s outfit. Brigadier: khaki uniform, peaked cap, moustache. Benton: UNIT sergeant, beret. Tyler: scientist with glasses, tweed. Soldier: UNIT khaki, beret. Time Lord: high collared robes.
- `drawPortrait(c, who, x, y, o)` 32×32 bust including its own small frame/background. who: `s1 s2 s3 jo brig benton tyler omega timelord president soldier`. o `{mood, t, talking}` (blink, mouth moves while talking). s1 = First Doctor: white hair, stern old man, shown with a slight blue scanner-screen tint and scanlines (he only appears on screens). Omega: his mask cannot change expression: show mood via glow colour and eye-slit light (angry = red-orange glare, normal = gold, sad = dim blue). Unknown `who` → draw a neutral silhouette, never throw.
- `drawEnemy(c, kind, x, y, o)` and `enemySize(kind)` → `{w,h}`. kinds:
  - `wisp` energy fragment of the organism (~12×12, pulsing, crackling)
  - `organism` the energy blob that attacks UNIT (boss, ~48×40, amorphous, glowing, tendrils)
  - `gell` Gell Guard: Omega's lumpy blob creature, orange-brown lumpy body, one big glowing eye-bulb on top, claw arm (~20×26)
  - `mote` antimatter mote, small floating dark star with a ring (~12×12)
  - `sentinel` armoured bigger Gell with crystal plates (~26×32)
  - `shade` singularity shade, flickering silhouette of warped space (~18×28)
  - `colossus` Gell Colossus, huge Gell Guard (boss, ~64×64)
  - `darkside` the dark side of Omega's mind: a shadow-beast with Omega-like crest (boss, ~48×56)
  - o: `{anim:'idle'|'move'|'windup'|'attack'|'hurt'|'ko'|'confused', t, dir:-1 (faces left, default) | 1 (faces right), flash:bool, alpha}`. Each kind must animate distinctly (idle bob, windup anticipation, attack stretch, hurt squash, ko melt/fade, confused stars/spin).
- `drawOmega(c, x, y, o)` ~32×56, tall. o: `{pose:'idle'|'float'|'raise'|'cast'|'point'|'hurt'|'rage'|'stagger'|'kneel'|'unmask'|'vanish', t, glow:'#hex' (aura colour), phase:1|2|3, masked:true|false, alpha}`. Classic look: humanoid silhouette, ornate helmet with crest, smooth metallic face mask with dark eye-slits, dark imposing robes/cape, glowing energy. Mask fixed: emotion through glow, posture and effects. `masked:false` (unmask pose) shows the helmet open with **nothing inside**: empty darkness, maybe a few fading sparks. Phase 2: cracks of light, unstable flicker. Phase 3: brighter, larger aura, floating.

### World art (21-world.js)
- `drawTile(c, area, ch, x, y, nb)` draws one 16×16 static tile at pixel x,y. `area` ∈ `hq wastes palace void chamber`. `nb(dx,dy)` returns the neighbouring tile char (or '#' outside the map) for autotiling. Tile chars: `#` wall (3/4 view: draw a top cap; if the tile below is not a wall, draw a front face in the lower part), `.` floor, `,` floor variant (decor), `_` path/carpet, `o` pit/void (draw transparent or dark edge so the parallax shows through; draw a lip on the top edge when the tile above is floor), `~` energy hazard base, `v` vent floor (narrow crawlspace with grille edges), `=` machinery (solid), `w` decorative wall (windows/monitors/banners).
  - Area looks: **hq** UNIT HQ, early-70s military lab/office: lino floors, olive walls, filing cabinets, lab benches. **wastes** antimatter quarry: cracked pale rock, purple sky. **palace** Omega's palace: dark obsidian with gold circuitry and glowing conduits. **void** singularity's heart: unstable geometric floating tiles, inverted colours. **chamber** Omega's chamber: grand dark hall with red-gold glow.
- `drawTileAnim(c, area, ch, x, y, t)` per-frame overlay for animated tiles (`~` crackling energy; `o` faint drifting sparks; `=` blinking lights). May draw nothing for others.
- `drawParallax(c, area, camX, camY, t)` fills the whole 320×180 screen with a layered parallax background (≥2 layers moving at different rates with camX/camY), shown behind the map and through `o` tiles. hq: night sky over UNIT grounds; wastes: purple antimatter sky, distant floating rocks; palace: dark with swirling energy; void: starfield + warping grid; chamber: deep red void with singularity.
- `drawProp(c, kind, x, y, o)` x,y = bottom-centre of the prop's tile (i.e. tile pixel x+8, y+16). Kinds and o:
  - `tardis` police-box shaped time machine (original pixel art), o `{alpha, t, light}`
  - `console` control panel, o `{on, t}`; `mech` small wall mechanism/lever box, o `{on}`; `screen` wall-mounted scanner, o `{on, t}` (static noise when on, the First Doctor's face is drawn by field via drawPortrait if needed)
  - `beacon` checkpoint (a glowing time beacon pylon), o `{t, used}`; `chest` o `{open}`; `cube` floating mystery block hovering ~12px above its tile with shadow below, o `{t, used, bump (0..1 bounce)}`; `shard` collectible chronon shard (spinning crystal), o `{t}`; `file` secret UNIT file folder, o `{t}`
  - `plate` pressure plate, o `{on}`; `door` o `{open, style:'hq'|'palace'|'barrier'|'gate', vertical}` (barrier = shimmering energy wall); `cage` energy cage, o `{t, on}`; `rock` breakable boulder / crystal, o `{style:'rock'|'crystal'}`; `sign`; `recorder` small recorder pickup; `forcefield` generator pedestal with dome, o `{t, on}`; `lamp`; `crate`; `desk`; `cabinet`; `bench`; `pillar`; `jeep` (UNIT vehicle); `blackhole` swirling singularity, o `{t, r}`.
  - Unknown kind → draw nothing, never throw.
- `drawBattleBG(c, bg, t, o)` full 320×180 side-view battle backdrop with a ground band (ground line around y=150). bg ∈ `hq wastes palace void chamber omega`. o `{phase:1|2|3, collapse:0..1 (cracks, falling debris, holes in floor), shift:0..1 (phase-3 shifting battlefield: colour inversion bands, drifting geometry)}`.
- `drawIcon(c, name, x, y)` 12×12: `attack special defend item tea biscuit hamper restore shard file heart sp btnA btnB swap run back team recorder`. btnA is a small blue circle with "II" feel, btnB red with "III" feel (draw tiny pixel numerals, not text()).
- `drawTitleBG(c, t)` animated time-vortex tunnel (spiralling blue/purple bands, stars) filling 320×180.
- `drawLogo(c, x, y, t)` pixel-art title lockup centred at x: "DOCTOR WHO" small above, big "THE OMEGA PARADOX" in chunky custom pixel letters (draw your own big letterforms; do not use text()). Do not imitate any official logo.

### Field (30-field.js) — owns: `F`, `UI`, `battle` (generator), `FieldScene`
Top-down (slightly angled 3/4) exploration. Smooth camera follow (lerp, clamped to map bounds, + `Fx.sx/sy`). Y-sorted entities. Map data from `MAPS` (see Map format). Static tiles prerendered once per map into an offscreen canvas via `drawTile`; animated overlays via `drawTileAnim` for visible tiles; `drawParallax` behind.

Party:
- Two Doctors `s2`, `s3` (only s3 until `S.party.s2.joined`). One is the leader (`S.lead`), controlled with the d-pad. Speeds: s2 74 px/s, s3 64 px/s; ×1.65 when running (`In.running()`). 8-directional, frame-rate independent, collision box ~10×6 at the feet against solid tiles/entities, sliding along walls.
- The follower walks the leader's trail (record leader positions incl. z; follower stays ~16px of path behind and copies the trail's z so it hops the same gaps).
- **Swap** button: when together, swaps leader/follower with a short spin + sparkle + `Sfx('switch')`; the active Doctor gets the outline (`active:true`) and a HUD indicator.
- **Split**: if the leader enters a tile the follower can't pass (vents `v` are s2-only), the follower waits at the edge → split mode (toast "The Third Doctor can't fit in there!"). Also, if the leader is standing on a pressure plate and Swap is pressed, the leader stays on the plate and control passes to the other Doctor (split). In split mode Swap toggles control between them (camera pans). They rejoin automatically when the active Doctor walks within ~12px of the waiting one and the waiting one is not on a plate.
- Each Doctor's button acts for that Doctor:
  - If that Doctor is the one being controlled: **interact** with the entity/tile in front (within ~12px in facing dir) if there is one, otherwise **jump**.
  - If that Doctor is not being controlled (follower, or the waiting one in split mode): his **field skill** from where he stands. s2: **Recorder** (`Sfx('recorder')`, music-note particles): field foes within 96px are lured: they walk toward him and dance in place for 5s (don't chase); guards leave their post. s3: **Analyse** (`Sfx('scan')`, expanding ring 72px): reveals `hidden` walls in range (turn to floor, sparkle), and shows a one-line hint toast for the nearest console/mech/rock in range.
  - Interactions needing a specific Doctor (console/rock = s3, mech = s2): with the wrong Doctor show a toast like "This needs the Third Doctor's know-how." Doctor-specific interaction animations (s3 'special' for consoles; Venusian aikido chop 'attack' for rocks; s2 'crawl'/'special' for mechs).
- Jump: z arc (~0.42 s, peak ~16px). While z>4: ignore hazards and pits. Running jump crosses 2-tile gaps; walking jump crosses 1 tile. Landing on a pit (`o`, or a phase tile in its void state) → fall: shrink + `Sfx('fall')`, respawn at last safe tile with 2 HP lost (not below 1). Energy hazard `~` while grounded: 3 damage (not below 1), knockback, flash, 1s invulnerability.
- Overhead: standing under a `cube` and jumping (z near peak) hits it: bump animation, gives its item (`give`, `n`), toast, `Sfx('item')`, marks `S.taken[id]`.
- Pickups (`shard`, `file`) collect on touch: `S.shards++` / `S.files++`, `S.taken[id]=true`, `Sfx('coin')`.
- Field foes: drawn with `drawEnemy` at small scale (they are already small sprites). Roam near spawn; chase the leader within 64px; if `guard:true` stay at post. Touching a foe starts a battle. If the leader lands on a foe from a jump (z falling) → `first:'player'`; if the foe touches the player from behind → `first:'enemy'`; else null. Brief encounter transition (screen swirl/flash + `Sfx('warp')`), then `Battle.start(...)`. After a win: foe removed, `S.beaten[id]=true`. Foes respawn never.
- Interaction prompt: when something interactable is in front, show a small bobbing button icon (`drawIcon btnA/btnB`) above it for whichever Doctor can use it.
- HUD (field): top-left both Doctors' tiny portraits/initials with HP bars (II / III), active one highlighted; top-right shard count. Small, unobtrusive. Area name banner on entering a map.
- Pause menu (Menu button): Resume, Items (use tea/biscuit/hamper/restore on a Doctor in the field), Status (levels, HP, SP, POW, DEF, XP, shards, files found), Save, Settings (Music / SFX volume sliders with left/right, saved via `Save.saveSettings()`), Quit to Title. Navigate up/down, confirm with II (a) or tap, back with III (b) or Menu.
- Checkpoint `beacon`: interact → both Doctors fully healed (HP & SP), "Save your progress?" → `Save.write()` with `S.area,S.x,S.y` updated, `Sfx('save')`.
- `S.playTime += dt` while in the field.

`F` API used by story scripts (all positions in **tile coordinates** unless noted; entity refs are `'s2'`, `'s3'`, `'lead'`, `'follow'`, or an entity `id`):
- `F.enter(mapName, tx, ty, dir)` load a map immediately (no fade), place party, set music `MAPS[map].music`, show area banner, run `MAPS[map].onEnter` script (if any) **every time** (scripts guard themselves with flags). Sets `S.area`.
- `yield* F.goto(mapName, tx, ty, dir)` fade out, `F.enter`, fade in.
- `F.run(scriptName)` start a story script (from `STORY`) as the active cutscene; while a cutscene runs, player input is disabled. Returns nothing. Only one cutscene at a time (queue others).
- `yield* F.walk(ref, tx, ty, speed?)` walk an actor to tile centre (animated). `yield* F.walkTo(ref, px, py, speed?)` same in pixels.
- `F.face(ref, dir)`, `F.anim(ref, anim, dur?)` set a temporary animation, `F.emote(ref, ch)` show a speech-bubble glyph (`'!'`, `'?'`, `'$'`, `'~'`, `'...'`) for 1.2s.
- `F.spawn(def)` add an entity (same shape as a legend entry plus `x,y` in tiles and `id`), returns it. `F.remove(id)`. `F.get(id)` → entity (has `x,y` pixels, `def`, etc.). `F.set(id, props)` merge props into the entity (e.g. `{alpha:0.5}`, `{open:true}`).
- `yield* F.tween(id, prop, to, time)` numeric tween of an entity property (e.g. `'alpha'`).
- `F.cam(tx,ty)` lock camera centre on tile; `yield* F.pan(tx,ty,time)`; `F.camFollow()` release.
- `F.join(tx,ty)` the Second Doctor joins the party at that tile (`S.party.s2.joined=true`), becomes follower. `F.setLead('s2'|'s3')`.
- `F.flag(name, v=true)` set `S.flags[name]` and refresh doors/barriers immediately. `F.has(name)`.
- `F.heal()` full HP/SP both.
- `F.party(visible)` hide/show the party sprites (for scenes where they are elsewhere).
- `F.shakeMap(m,t)` → Fx.shake.
- `yield* battle(cfg)` (global generator, defined in 30-field.js) wraps `Battle.start(cfg, onEnd)` and returns `'win'`. (If the battle is lost, the game-over screen appears and the script never resumes.)
- `UI.title()` show title screen (animated `drawTitleBG` + `drawLogo`, menu: New Game, Continue (only if `Save.exists()`), Settings). New Game: `S=newGameState()`, then run `STORY.intro` in a card scene, then `F.enter('hq', start)` etc. (see Story).  Continue: `Save.load()` then `F.enter(S.area, S.x, S.y)` (x,y stored in tiles).
- `yield* UI.card(lines, opts)` full-screen narration card: dark backdrop (`opts.bg`: 'stars'|'gallifrey'|'black'|'vortex'), centered text lines fading in, advance with confirm. Usable from any script.
- `UI.gameOver()` game-over scene: "The Doctors are lost in time..." Continue (reload last save, or restart area start if none) / Title. `Music('gameover')`.
- `UI.victory()` final credits + victory screen: thanks, stats (play time, level, shards found / total, files found / total), then back to title. `Music('ending')`.

### Battle (40-battle.js) — owns: `Battle`, `ENEMIES`
- `Battle.start(cfg, onEnd)`: cfg `{foes:['gell','mote'], boss:bool, music:'battle'|'boss'|'omega', bg:'hq'|'wastes'|..., first:'player'|'enemy'|null, noFlee}`. Stores the previous scene, `setScene(battleScene)`; on win: rewards, then `setScene(previous)`, `onEnd('win')`. On loss: `UI.gameOver()`.
- `'omega'` as a foe kind triggers the 3-phase Omega fight (see below).
- Side view (see `drawBattleBG`), Doctors on the left facing right (s2 front-right at ~(92,148), s3 back-left at ~(60,140)), enemies on the right facing left. If `!S.party.s2.joined` the battle is solo with the Third Doctor (team attacks hidden).
- HUD: Dlg.top is used for battle text; bottom strip shows each Doctor's name, HP bar, SP bar, numbers; enemy HP bar shown above enemy after it's been Analysed (else just name).
- Turn order: each round, each living Doctor chooses and performs an action (Second Doctor first, then Third), then each enemy acts. Command menu appears above the acting Doctor: four icon blocks **Attack, Special, Defend, Item** (`drawIcon`), choose with left/right (or up/down) or tap, confirm with **that Doctor's own button** (II for s2 = `a`, III for s3 = `b`), the other button goes back. Then target select (left/right, confirm).
- Damage: `max(1, round((POW*mult - DEF) * rnd(.9,1.1)))`. Defend: halve damage taken until that Doctor's next turn, +2 SP.
- **Timed attacks**: Attack = the Doctor runs to the enemy and strikes; a shrinking ring cue closes on the target; pressing **that Doctor's button** as the ring closes gives "Great!" (×1.5 + extra hit), early/late "OK". s2 attack: hop-and-bop with his recorder-case... (original: a scrambling leap and bonk). s3 attack: Venusian Aikido chop.
- **Specials** (SP):
  - s2 **Cosmic Trickery** (3 SP): mash II during a 2s gauge; more presses → enemy *confused* for 1–3 turns (confused enemies skip turns or hit each other; s3 deals +50% to them). Uses `drawEnemy` anim 'confused'.
  - s3 **Scientific Analysis** (2 SP): timed press; on success reveals enemy HP, weakness text in Dlg, and DEF −50% ("exposed") for 3 rounds.
  - Team **Sonic Confusion** (s2, 5 SP): s2 dazzles with the sonic screwdriver (press II on cue), then s3 lands a heavy strike (press III on cue). Big flash + particles.
  - Team **Temporal Engineering** (s3, 5 SP): s3 destabilises the enemy's time energy (mash III), then s2 finishes it (press II on cue). Time-distortion effect (afterimages, colour shift).
  - Team **Two Doctors, One Plan** (either, 8 SP, only when `S.onePlan` is true): a chain of alternating II / III cues that speed up; each hit adds damage; miss ends the chain. Most spectacular.
  - Team attacks need the partner conscious. Effects must look spectacular (flashes, particles, screen shake, sfx `team`, `sonic`, `special`).
- **Items**: tea/biscuit/hamper/restore from `S.items` (restore only on a KO'd Doctor).
- **Enemy attacks** are telegraphed: windup anim + an arrow and a button icon above the targeted Doctor. The targeted Doctor's button **jumps** to dodge; perfect timing on a dash/hop attack = **counter** (stomp for small damage, "Counter!"). Attack types to mix per enemy: dash, hop (lands on you), projectile, ground wave (hits both Doctors in turn: both must jump), rain (shadows mark impact points), fake-out (pause before striking). Each enemy kind has ≥2 attacks and its own timing personality.
- KO: Doctor at 0 HP lies down (`anim:'ko'`), skips turns, can be revived with Restorative. Both KO → loss.
- Win: XP and shards gained, level-ups (+HP/SP/POW/DEF, `Sfx('levelup')`, message), `Music('fanfare')`, the Doctors' victory poses. After win restore field music (the field handles music on return: call `Music(MAPS[S.area].music)` if MAPS exists).
- **Omega fight** (`foes:['omega']`, music 'omega', bg 'omega'): use `drawOmega`. Phase 1 *The Creator* (antimatter projectiles, temporary hazards on the floor that must be jumped). Phase 2 *The Prisoner* (unstable, arena collapses via `collapse`, falling debris; after his big overcharge attack, if both Doctors dodged, he is *Exposed*: double damage next round). Phase 3 *God of His Own Universe* (music 'omega3', `shift` battlefield, he floats; his HP cannot drop below 1). Short in-battle dialogue between phases (`Dlg.top=true; yield* say(...)`), First Doctor hint from a screen. Phase-3 puzzle: the Second Doctor's recorder is inside the force field generator (draw with `drawProp forcefield` + `recorder`). New commands appear: s3 Special **Scan Force Field** (0 SP, timed press → field down), then s2 Special **Fetch Recorder** (0 SP, mash → recorder retrieved; Omega may re-seal the field if you wait). Then a Team command **The Recorder Gambit** (requires recorder and Omega's will ≤ 50%): s3 taunts Omega (press III on cue), s2 tosses the recorder (press II on cue), finally both press together as Omega reaches for it. Success → matter meets antimatter: huge white explosion, battle ends with `onEnd('win')` (no rewards screen needed; story continues). Failure → retry later. Omega phases have distinct attack animations and he shows emotion via `glow`/pose.
- Battles must be short and snappy: animations ~0.3–0.8 s, no long waits.

### Map format (60-maps.js) — owns: `MAPS`
```js
MAPS.hq = {
  name: 'UNIT HQ', area: 'hq', music: 'hq', bg: 'hq',  // area = tile art set, bg = battle background
  start: [5, 7],              // default tile when entering without coords
  onEnter: 'hq_enter',        // optional STORY script run on every entry (guard with flags)
  tiles: [                    // all rows equal length; 1 char = 1 tile (16px)
    '##########',
    '#..a.....#', ...
  ],
  legend: {                   // any char not in the terrain set is an entity placed on that tile
    a: { t: 'npc', id: 'jo1', who: 'jo', dir: 'down', talk: 'hq_jo' },
    ...
  }
};
```
Terrain chars: `# . , _ o ~ v = w` (meanings above). Entity tiles have floor `.` under them unless the entity has `floor:'_'` etc.

Entity types (`t`): every entity has a unique `id` within the map (taken/beaten/flags use it).
- `npc` {who, dir, talk:script, wander?} solid; interact → `F.run(talk)`. Optional `need:'flag'` (only present when flag set) / `hide:'flag'` (removed when flag set).
- `foe` {party:[kinds], kind?: field sprite kind (default party[0]), boss?, music?, guard?:bool, roam?:bool, need/hide} touch → battle with `{foes:party, boss, music, bg:MAPS[map].bg}`.
- `door` {need:'flag' | needAll:['f1','f2'], style:'hq'|'palace'|'barrier'|'gate', vertical?} solid until condition true (re-evaluated every frame; plates count while held).
- `console` {sets:'flag', script?, hint:'...'} s3 only. `mech` {sets, script?, hint} s2 only. Interact once: set flag `sets`, `Sfx('console'|'mech')`, run `script` if given.
- `plate` {sets:'flag', latch?:bool} flag true while a Doctor stands on it (latch → stays true once pressed). Field keeps `S.flags[sets]` in sync.
- `rock` {style:'rock'|'crystal', hint} s3 only: smashed → removed, `S.taken[id]=true`.
- `hidden` looks like a wall until revealed by s3's Analyse (`S.taken[id]=true`), then floor.
- `cube` {give:'shard'|'tea'|'biscuit'|'hamper'|'restore', n} hit from below by jumping.
- `shard`, `file` pickups. `chest` {give, n} interact (either Doctor).
- `screen` {talk:script} wall screen; interact → script (First Doctor appears on it).
- `beacon` checkpoint.
- `trig` {script, w?, h?, need?, hide?} invisible trigger area (tiles) run once (`S.taken[id]`) when the leader steps in.
- `exit` {to:'mapName', at:[tx,ty], dir, need?:'flag', msg?:'locked message'} step → `F.goto`.
- `prop` {kind, solid?:bool, o?:{...}} decoration via `drawProp`.
- `cage` {who, need:'flag'} an NPC inside an energy cage; cage vanishes when flag set (then behaves like npc with `talk`).
- `phase` {period:2, offset:0} void-reality tile alternating floor ↔ pit every `period` s (with warning flicker 0.4s before turning to void).
- `lure` (no visual) — not needed; recorder luring works on any foe.

### Story (61-story.js) — owns: `STORY`
`STORY.name = function* () { ... }` generators using the F API, say/ask, battle, UI.card, Music, Sfx, Fx. Required scripts (names are referenced by the field):
- `STORY.intro` — runs at New Game (field calls `UI.card` scenes then `F.enter('hq')`): Gallifrey losing power to a black hole; the Time Lords break the Laws of Time; then hand over. The intro script itself must end with `F.enter('hq', ...)` (or `yield* F.goto`).
- `STORY.ending` — after the Omega fight win: explosion, escape through the collapsing singularity, the Time Lords' reward (they end the Third Doctor's exile, giving back his TARDIS's dematerialisation knowledge), farewells, then `UI.victory()`.
- plus all area scripts referenced from maps.

## Story outline (The Three Doctors, retold)
Tone: humour from the Doctors' rivalry that slowly turns into respect. Second Doctor: playful, mischievous, hides his cleverness, recorder-playing, "Oh my giddy aunt!", calls the Third "my dear fellow"/"Fancypants". Third Doctor: analytical, vain, impatient, proud of his science and Venusian aikido, calls the Second "a clown"/"scarecrow". First Doctor: stuck in a time eddy, appears only on screens, crotchety, calls them "my dear boys"/"a dandy and a clown" and settles arguments. Brigadier: unflappable, insists they are near Cromer. Jo: brave, quick, kind. Benton: loyal, practical. Dr Tyler: cosmic-ray scientist swept up in it.

1. **UNIT HQ** (tutorial; music hq). A strange energy blob has landed and is attacking UNIT. Third Doctor (alone) with Jo and the Brigadier. Tutorial: move, jump a collapsed floor, energy hazard, first battle (wisp fragments). The Time Lords send the Second Doctor: TARDIS wheeze, he steps out; immediate bickering. Learn Swap. The First Doctor appears on the TARDIS scanner screen. Two-Doctor tutorial puzzle (s2 crawls through a vent to work a mechanism that opens a jammed door). Boss: the **Organism** (blob). After it's beaten, it is revealed as a bridge: UNIT HQ is engulfed and dragged through the black hole. → Wastes.
2. **The Antimatter Wastes** (music wastes): quarry landscape where UNIT HQ has landed; Brigadier thinks it's near Cromer. Gell Guards. Energy hazards, gaps, rocks for Venusian aikido, a two-plate door (each Doctor holds a plate), a hidden passage revealed by Analyse with a secret file. Rescue **Jo** and **Dr Tyler** from energy cages (console). Benton holds the fort. Exit to Omega's palace.
3. **Omega's Palace** (music palace): machine puzzles, harder Gell Guards (sentinels), hidden rooms, a guard blocking a console that must be lured away by the Second Doctor's recorder while the Third Doctor (split) uses the console. The First Doctor helps from screens. Omega appears (first meeting): reveals he is the legendary stellar engineer who gave Gallifrey time travel and was abandoned; he wants revenge and wants the Doctors to take his place. During the palace the Second Doctor's recorder is lost (falls into Omega's force field generator). Boss: **Gell Colossus**. After this battle set `S.onePlan=true` (the Doctors learn Two Doctors, One Plan — their respect is growing; the First Doctor suggests it).
4. **The Singularity's Heart** (music void): reality bends to Omega's will: phase tiles, hardest two-Doctor puzzles (plates + vents + consoles together). Omega's will manifests as his **Dark Side** (boss, mental duel). Then the revelation: the Doctors pull off Omega's mask — **there's nothing underneath**. Omega's body was destroyed by antimatter; only his will remains, which is why he can never leave. Omega in despair and rage.
5. **Omega's Chamber** (music chamber): short final approach with a beacon and last banter, then the 3-phase **Omega** battle. Ending: the recorder trick (matter meets antimatter), explosion, the Doctors and UNIT escape through the collapsing singularity, the Time Lords reward the Third Doctor by ending his exile on Earth. Farewells ("a dandy and a clown"), then victory.

Each area: 1 map (about 30–50 tiles wide, 18–30 tall), several NPC conversations, 4–8 shards, 1 secret file (5 total) in a hidden spot, 1 beacon, field foes, at least one two-Doctor puzzle from area 2 on, all puzzles solvable with the mechanics above. Total play length ~30–45 min.

## Quality bar
Tight controls, personality in every line of dialogue and animation, smart readable puzzles, snappy combat. Everything must actually work end-to-end. Never throw: guard against missing data (unknown kinds draw nothing / fall back). Mobile performance: avoid per-frame allocation storms, prerender static things to offscreen canvases.
