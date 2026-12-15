'use strict';
// ============================================================
// STORY: every cutscene / conversation script. Generators only.
// Dialogue strings use backticks so apostrophes are painless.
// No tutorial text anywhere: the levels teach, the characters
// only ever hint in character and in the world.
// ============================================================
const STORY = {};

// ---------- small private helpers ----------
function _st_tardisProp(alpha) {
  if (F.get('hq_tardis_prop')) return;
  F.spawn({ t: 'prop', id: 'hq_tardis_prop', kind: 'tardis', x: 36, y: 5, solid: true, alpha: alpha === undefined ? 1 : alpha, o: { light: true } });
}
function _st_forcefield() {
  if (F.get('pal_ff')) return;
  F.spawn({ t: 'prop', id: 'pal_ff', kind: 'forcefield', x: 44, y: 5, solid: true, o: { on: true } });
}
// Omega's apparition: a prop entity drawn with drawOmega (see the hook at the end of this file).
function* _st_omegaIn(tx, ty, glow) {
  if (F.get('omega_fig')) F.remove('omega_fig');
  F.spawn({ t: 'prop', id: 'omega_fig', kind: 'omega', x: tx, y: ty, o: { pose: 'float', glow: glow || '#ffc040' } });
  F.set('omega_fig', { alpha: 0 });
  Sfx('omega'); Fx.flash('#ffd77a', 0.5); Fx.shake(3, 1.4);
  yield* F.tween('omega_fig', 'alpha', 1, 1.8);
}
function _st_omegaMood(pose, glow) {
  const e = F.get('omega_fig');
  if (e && e.def) e.def.o = Object.assign({}, e.def.o, { pose, glow: glow || e.def.o.glow });
}
function* _st_omegaOut() {
  const e = F.get('omega_fig');
  if (!e) return;
  Sfx('warp');
  e.def.o = Object.assign({}, e.def.o, { pose: 'vanish', t: 0 });
  let t = 0;
  yield dt => { t += dt; e.def.o.t = t; return t >= 1.5; };
  F.remove('omega_fig');
}

// ============================================================
// INTRO / ENDING
// ============================================================
STORY.intro = function* () {
  Music('tardis');
  yield* UI.card([
    `THE CITADEL OF GALLIFREY`,
    ``,
    `The lights of the Time Lords are dimming.`,
    `Far out in space, a black hole is drinking`,
    `their power, one dark second at a time.`
  ], { bg: 'gallifrey' });
  yield* UI.card([
    `LORD PRESIDENT: "The Laws of Time forbid`,
    `a Doctor to meet his own past self."`,
    ``,
    `"Break them. We have never needed`,
    `a scandal more than we need a miracle."`
  ], { bg: 'gallifrey' });
  yield* UI.card([
    `Earth, some time in the 1970s.`,
    ``,
    `At UNIT headquarters, a stranger is about`,
    `to land. It is made of hunger, and it is`,
    `very much not on the visitors' list.`
  ], { bg: 'stars' });
  yield* fadeOut(0.5);
  F.enter('hq', 4, 19, 'right');
  yield* fadeIn(0.8);
};

STORY.ending = function* () {
  Sfx('explosion'); Fx.flash('#ffffff', 1.4); Fx.shake(8, 2.5);
  yield 1.2;
  yield* say('s3', `That is what I call a reaction. Matter, antimatter, one very large bang.`, 'shock');
  yield* say('s2', `Oh my giddy aunt, the floor is leaving! When I say run, run! RUN!`, 'shock');
  Music('ending');
  F.party(true);
  Fx.shake(4, 3);
  yield* F.walk('lead', 4, 10, 140);
  yield* fadeOut(0.6, '#ffffff');
  yield* UI.card([
    `The singularity folds in on itself.`,
    ``,
    `A tide of light carries the Doctors,`,
    `the UNIT soldiers, and one extremely`,
    `confused jeep back toward Earth.`
  ], { bg: 'vortex' });
  F.flag('ending');
  F.enter('hq', 5, 19, 'right');
  yield* fadeIn(1);
  yield 0.5;
  yield* say('brig', `Doctor! Both of you! Splendid. I never doubted it. We were in Cromer the whole time, you know.`, 'happy');
  yield* say('jo', `Cromer. Sure we were. Are you two all right? You look like you've fought a star.`, 'happy');
  yield* say('s2', `Only a small one, Jo. Nothing a cup of tea and a very long sit-down won't fix.`, 'happy');
  yield* say('s3', `Speak for yourself. My jacket is singed, and my hair has been exposed to antimatter.`, 'worried');
  yield* say('s2', `It looks wonderful, Fancypants. Very... explosive.`, 'smug');
  // the Time Lords
  Sfx('warp'); Fx.flash('#bfe6ff', 0.6);
  F.spawn({ t: 'npc', id: 'end_tl', who: 'timelord', dir: 'left', x: 8, y: 20, talk: 'hq_jo' });
  yield 0.8;
  yield* say('brig', `Good heavens. Another one. Does this chap have an appointment? Benton, five rounds rapid.`, 'shock');
  yield* say('timelord', `That will not be necessary. We watched. We argued. Then we stopped arguing, which is rarer than you think.`, 'normal');
  yield* say('timelord', `Omega's engine will hold our power now. For that, the Council has reached a decision.`, 'normal');
  yield* say('timelord', `Third Doctor. Your exile on Earth is over. The dematerialisation circuit is yours again.`, 'happy');
  yield* say('s3', `Over? After all this time? Why, that's... handsome of them. About time, frankly.`, 'happy');
  yield* say('jo', `Doctor, that's wonderful! Wait. Does that mean you'll leave?`, 'sad');
  yield* say('s3', `It means I may leave, Jo. It does not mean I must. I shall visit. Often. Unannounced.`, 'happy');
  _st_endTardis();
  Sfx('tardis');
  yield* say('s3', `And there she is. Listen to her hum. Even the old girl missed me.`, 'happy');
  yield* say('s1', `Well, my dear boys. A dandy and a clown. And, I must say, the clown was right more often than I expected.`, 'normal');
  yield* say('s2', `Did you hear that, Fancypants? I'm a vindicated clown!`, 'happy');
  yield* say('s3', `A dandy, he said. Dandies are rare. I accept the title with dignity.`, 'smug');
  yield* say('s1', `Do not let it go to your heads. Either of them. Now, I have an eddy to climb out of. Hmm? Goodbye.`, 'normal');
  yield* say('s2', `I must be off, too. A lot of time out there to be late for. Look after him, Jo.`, 'happy');
  yield* say('s2', `And watch out for a girl with a notebook, and a tin dog. Very good at fetch. You'll see.`, 'smug');
  yield* say('jo', `A tin dog? What does that mean?`, 'normal');
  yield* say('s2', `Oh, nothing! Spoilers. Is that a word? It ought to be.`, 'happy');
  yield* say('s2', `Thank you, Doctor. You're still stuffy. But I'd have you in my corner any day.`, 'happy');
  yield* say('s3', `And you are still a scarecrow. Still, the best one I know. Mind that recorder.`, 'happy');
  yield* say('s2', `Oh, I will. I always get it back in the end. Cheerio!`, 'happy');
  yield* fadeOut(1.2, '#000');
  Sfx('tardis');
  yield 3;
  yield* UI.card([
    `The Second Doctor walks back into the`,
    `folds of time, humming to himself.`,
    ``,
    `The Third Doctor, no longer grounded,`,
    `looks at the sky for a long while.`,
    ``,
    `Then he goes back to the lab. There is`,
    `tea. And somebody has to fix the jeep.`
  ], { bg: 'stars' });
  const r = UI.victory();
  if (r && typeof r.next === 'function') yield* r;
};
function _st_endTardis() {
  F.spawn({ t: 'prop', id: 'end_tardis', kind: 'tardis', x: 4, y: 17, solid: true, alpha: 1, o: { light: true } });
}

// ============================================================
// 1. UNIT HQ
// ============================================================
STORY.hq_enter = function* () {
  if (F.has('ending')) return;
  if (F.has('tardis_here')) _st_tardisProp(1);
  if (F.has('hq_intro')) return;
  F.flag('hq_intro');
  yield 0.3;
  yield* say('brig', `Doctor! A glowing thing came through the roof ten minutes ago, and it's been frightfully rude to the men.`, 'worried');
  yield* say('s3', `Rude? Brigadier, how rude can a ball of energy be?`, 'normal');
  yield* say('jo', `It zaps people, Doctor. And Benton's hiding in the east wing. He calls it "tactical lingering".`, 'worried');
  Sfx('alarm'); Fx.shake(3, 0.8);
  yield* say('brig', `That's the generators going. Do something scientific, Doctor. Before the Minister rings.`, 'angry');
  yield* say('s3', `Naturally. I shall simply reverse the polarity of the neutron flow and see what it makes of that.`, 'smug');
  yield* say('brig', `Do. And mind the floor. It's gone rather soft in places.`, 'normal');
};

// Voices from along the corridor: the level itself does the teaching.
STORY.hq_gapcall = function* () {
  yield* say('soldier', `Mind the floor, Doctor! A big chunk went when that thing landed. Hop across, sir!`, 'worried');
};
STORY.hq_runcall = function* () {
  yield* say('soldier', `That one's a proper gap, sir! You'll want a good run at it!`, 'worried');
};
STORY.hq_leakcall = function* () {
  yield* say('benton', `Doctor! Mind the leak, sir! Stings like a wasp in a bad mood. Hop over it!`, 'worried');
};
STORY.hq_wallhm = function* () {
  yield* say('s3', `Hmm. That wall's readings are off. Rather like the BBC schedule.`, 'worried');
};

STORY.hq_brig = function* () {
  if (F.has('lab_open')) {
    yield* say('brig', `The lab door's open? Splendid. Whatever that blob is, it's in the containment lab. Don't shake hands with it.`, 'normal');
  } else if (S.party.s2.joined) {
    yield* say('brig', `Two of you, Doctor? Another trick of the light. I did say it was a long shift.`, 'worried');
    yield* say('s2', `Not a trick, Brigadier. Merely a family resemblance. Awfully inconvenient.`, 'smug');
    yield* say('brig', `Quite. Has the Ministry been told?`, 'normal');
    yield* say('s2', `Oh, I shouldn't. They'd want a form.`, 'happy');
  } else {
    yield* say('brig', `The creature went north, towards the lab. Stay clear of the glowing strips, Doctor. They don't like us.`, 'normal');
    yield* say('brig', `And if you see a UNIT sandwich, return it. Rations are tight.`, 'normal');
  }
};
STORY.hq_jo = function* () {
  if (S.party.s2.joined) {
    yield* say('jo', `There are two of you. Either I'm dreaming, or the Doctor's finally learned to multi-task.`, 'happy');
    yield* say('s2', `Dreaming, I expect. Would you like to wake up? I recommend tea.`, 'happy');
    yield* say('s3', `He is the cheeky one, Jo. Do not encourage him.`, 'smug');
  } else {
    yield* say('jo', `Careful, Doctor. Those little sparks follow you about. They're cheeky, but they bite.`, 'worried');
    yield* say('s3', `Then I shall bite back. With science.`, 'smug');
  }
};
STORY.hq_benton = function* () {
  yield* say('benton', `Not hiding, sir. Tactically lingering. Those sparks are nasty, though.`, 'normal');
  yield* say('benton', `I jumped for one of those floating cubes earlier. Best biscuit of my life. Don't tell the Brigadier.`, 'happy');
};
STORY.hq_tyler = function* () {
  if (F.has('lab_open') || S.party.s2.joined) {
    yield* say('tyler', `The thing in the containment lab isn't alive in any way I understand. It's a bridge. A very hungry bridge.`, 'worried');
    yield* say('tyler', `Cosmic ray patterns, yes, but pointed. At us. Fascinating. Also deeply upsetting.`, 'worried');
  } else {
    yield* say('tyler', `Dr Tyler. Cosmic rays, Imperial College. That creature isn't a creature. Those sparks are bits of one big thing.`, 'normal');
    yield* say('s3', `Then I shall need to speak to the big thing. Politely, while I'm hitting it.`, 'smug');
  }
};

STORY.hq_tardis = function* () {
  if (F.has('tardis_here')) return;
  yield* F.walk('s3', 38, 6);
  F.face('s3', 'right');
  yield* say('s3', `That reading's strange. Something is tuning itself to my own signature. Hmm.`, 'worried');
  Sfx('tardis'); Fx.shake(2, 3);
  _st_tardisProp(0);
  yield* F.tween('hq_tardis_prop', 'alpha', 1, 2.8);
  F.flag('tardis_here');
  Sfx('door'); yield 0.6;
  F.join(36, 6);
  yield 0.5;
  F.face('s3', 'left');
  yield* say('s2', `Ah! Just a little bumpy. Hello! Are you a Doctor, by any chance? I seem to be one.`, 'happy');
  yield* say('s3', `You. Impossible. The Time Lords promised they'd never send me... me.`, 'shock');
  yield* say('s2', `Oh, how rude. Look at you! That cape! Are you in a cabaret?`, 'smug');
  yield* say('s3', `It's a velvet jacket, and I'm a scientist. You look like a scarecrow who lost a fight with a hedge.`, 'angry');
  yield* say('s2', `A hedge! This coat's vintage, my dear fellow. Slightly bent, but vintage.`, 'smug');
  yield* say('s3', `A cosmic hobo in a borrowed frock coat. And is that a recorder? Heaven help us all.`, 'angry');
  Sfx('blip'); Fx.flash('#aee4ff', 0.3);
  yield* say('s1', `Boys. BOYS. Stop that at once. I am speaking to you from a time eddy, and my patience is older than both of you.`, 'angry');
  yield* say('s2', `Oh, hello! It's... me. Only older. Or younger. Whichever way round it goes.`, 'happy');
  yield* say('s3', `He is the first one. Already unimpressed. Marvellous.`, 'worried');
  yield* say('s1', `Hmm? A dandy and a clown. The Time Lords sent for you because Omega's power is draining their world.`, 'normal');
  yield* say('s1', `The beast in the lab is only a door. Go through it. And try not to bicker in front of me.`, 'normal');
  yield* say('s3', `We shall try. We shall fail. We shall, however, do it politely.`, 'smug');
  yield* say('s3', `One thing. Where on earth did you park that box? There is hardly room in here.`, 'normal');
  yield* say('s2', `Oh, it's bigger on the inside. Everyone says so. I think it's rather the point.`, 'smug');
};

STORY.hq_scanner = function* () {
  Sfx('blip');
  if (!F.has('tardis_here')) {
    yield* say('narrator', `A scanner screen. Static, mostly. You get the feeling it's waiting for somebody.`);
  } else if (!F.has('lab_open')) {
    yield* say('s1', `That jammed door, my boys. Look through the window: there's a relay beyond it. And that grille in the north wall.`, 'normal');
    yield* say('s2', `Ooh, a grille! Just my size. Somebody has to be useful.`, 'happy');
    yield* say('s3', `It's the draught I'll miss, scarecrow. Do mind your coat.`, 'smug');
  } else {
    yield* say('s1', `The blob is no pushover. Have a cup of tea at that beacon in the corridor, then go. Hmm?`, 'normal');
  }
};
STORY.hq_mech = function* () {
  yield* say('s2', `There you are, you stubborn little relay. Click! Open sesame, as they say.`, 'smug');
  Sfx('door');
  yield* say('s2', `The door's open, Doctor! You can stop looking up my vent.`, 'happy');
  yield* say('s3', `I was admiring the draught. Do come out, you have a monster to scold.`, 'normal');
};

STORY.hq_boss = function* () {
  yield* say('s3', `That glow's coming from the middle of the lab. And it is very fond of the lights.`, 'worried');
  yield* say('s2', `It's not a creature, you know. It's a tunnel with a temper.`, 'normal');
  yield* say('s3', `Then it has a lot to learn about doors. Ready, scarecrow?`, 'smug');
  yield* say('s2', `Always, Fancypants.`, 'happy');
  Sfx('alarm'); Fx.shake(4, 1.2);
  const r = yield* battle({ foes: ['organism'], boss: true, music: 'boss', bg: 'hq' });
  F.flag('hq_done');
  Music('hq');
  Fx.flash('#ffffff', 0.6); Fx.shake(6, 2);
  yield* say('tyler', `Doctor! The readings have flipped. It isn't dying. It's opening. Everything is going to...`, 'shock');
  yield* say('brig', `All hands! Brace for... for... I don't know what, but brace!`, 'shock');
  yield* say('jo', `The whole building's leaving the ground! Hold on to something!`, 'shock');
  yield* say('s2', `Oh dear. Oh my giddy aunt. We're being posted somewhere, aren't we?`, 'worried');
  yield* say('s3', `Down a black hole, with a stamp on it. This is what it was for. Hang on!`, 'shock');
  Sfx('warp');
  yield* fadeOut(1.5, '#ffffff');
  yield* F.goto('wastes', 3, 20, 'right');
};

// ============================================================
// 2. THE ANTIMATTER WASTES  (Omega reveals himself here)
// ============================================================
STORY.wastes_enter = function* () {
  if (F.has('w_intro')) return;
  F.flag('w_intro');
  yield 0.4;
  yield* say('brig', `Not a scratch on HQ. Nor on the men. I told the Minister the building was solid.`, 'normal');
  yield* say('s3', `Brigadier, the sky is purple. That hill is floating.`, 'normal');
  yield* say('brig', `Cromer, I'd say. It's the weather that gives Cromer its character.`, 'normal');
  yield* say('s2', `We're inside a black hole, Brigadier. Close to the middle, in fact. Sorry.`, 'worried');
  yield* say('brig', `I've fought Daleks on the Embankment, Doctor. I can manage a purple sky.`, 'normal');
  yield* say('benton', `Sir! Bad news, sir. Miss Grant and Dr Tyler are gone. Lumpy things took them up the quarry.`, 'worried');
  // the reveal: first a voice, then a figure
  F.party(true);
  Music(null);
  Sfx('omega'); Fx.shake(4, 2); Fx.flash('#3a0a5a', 0.8);
  yield 0.8;
  yield* say('omega', `Doctors.`, 'normal');
  yield* say('omega', `Two of you. I asked for one, and the Time Lords sent two. How very like them.`, 'normal');
  F.cam(9, 20);
  yield* _st_omegaIn(11, 20, '#ffc040');
  Music('omega');
  F.emote('s2', '!'); F.emote('s3', '!');
  yield 1;
  yield* say('s2', `Oh my giddy aunt. He's very tall, isn't he? And he's glowing.`, 'shock');
  yield* say('omega', `I am Omega. I made the star that taught your people to cross time. Do you know what they gave me?`, 'angry');
  _st_omegaMood('rage', '#ff6a3a');
  Fx.shake(3, 0.8);
  yield* say('omega', `A grave. A hole in space, in the dark. I have had a long time to think about them.`, 'sad');
  _st_omegaMood('point', '#ffc040');
  yield* say('s3', `Omega? The stellar engineer? Nonsense. He's a Time Lord legend, a bedtime story for cadets.`, 'shock');
  yield* say('omega', `Then come to my palace and be corrected. Your friends are my guests, and the quarry is full of my guards.`, 'normal');
  yield* say('omega', `Do hurry. I have waited so long that I have forgotten how to be patient.`, 'normal');
  yield* _st_omegaOut();
  F.camFollow();
  Music('wastes');
  yield 0.4;
  yield* say('brig', `Who was that chap? Does he have clearance? Benton, did he sign in?`, 'worried');
  yield* say('benton', `Not that I saw, sir. Rather a lot of shoulder, though.`, 'normal');
  yield* say('s3', `Right, scarecrow. We find Jo and Dr Tyler first, and then we meet our host.`, 'angry');
  yield* say('s2', `Gladly. A splendid plan, if we ignore the rocks, the pits, the lumpy things and the purple lightning.`, 'smug');
};
STORY.wastes_gapcall = function* () {
  yield* say('s2', `Oh, that's a wide one. When I say run, run!`, 'worried');
  yield* say('s3', `Run, boy, run. Gracefully, if you can manage it.`, 'smug');
};
STORY.wastes_wallhm = function* () {
  yield* say('s3', `Hmm. That bit of cliff isn't reading right. Solid outside, hollow within, like a Ministry man.`, 'worried');
};
STORY.wastes_brig = function* () {
  if (F.has('jo_free') && F.has('ty_free')) {
    yield* say('brig', `You have them both? Splendid. Then the way to the palace is open. Take care, gentlemen. And do try to behave.`, 'happy');
  } else if (F.has('w_pA')) {
    yield* say('brig', `Plates? Excellent. I knew the quarry had hidden layers. Probably left behind by the Army.`, 'normal');
  } else {
    yield* say('brig', `Benton and I will hold the camp. The Gell Guards seem to prefer prisoners to soldiers, which is something.`, 'normal');
    yield* say('brig', `Should anything with wings turn up, I shall order five rounds rapid. Dry powder, Doctors.`, 'normal');
  }
};
STORY.wastes_benton = function* () {
  yield* say('benton', `Sir, those rocks look loose, but I had a go and nearly lost a finger. Might need something with karate.`, 'normal');
  yield* say('s3', `Venusian aikido, Sergeant. It's not karate. It's considerably more refined.`, 'smug');
  yield* say('s2', `Can't your sonic screwdriver do it?`, 'normal');
  yield* say('s3', `It doesn't do boulders. It barely does wood.`, 'angry');
  yield* say('benton', `I'll tell the rocks, Doctor.`, 'happy');
};
STORY.wastes_radio = function* () {
  Sfx('blip');
  yield* say('s1', `Boys. I've found your jeep radio. Lovely little thing. About these Gell Guards: lumpy, slow, easily distracted.`, 'normal');
  yield* say('s1', `They're drawn to music, you know. The small one's recorder would send one off to dance. Hmm.`, 'normal');
  yield* say('s2', `Dance! They dance? Oh, that's lovely. I didn't know they had it in them.`, 'happy');
  yield* say('s3', `It's not a ball, scarecrow. It's a quarry.`, 'smug');
};
STORY.wastes_con_jo = function* () {
  F.flag('jo_free');
  yield* say('s3', `Control crystals, simple Gell wiring. If I reverse this... there. Kindly release the lady.`, 'smug');
  Sfx('door');
  yield* say('jo', `Doctor! You came! Honestly, I was about to pick the lock with a hairpin. This is much better.`, 'happy');
  if (F.has('ty_free')) yield* say('s2', `Both cages open. The palace gate is free. Shall we?`, 'happy');
};
STORY.wastes_con_ty = function* () {
  F.flag('ty_free');
  yield* say('s3', `Another cage, another lock. The Gell aren't very imaginative.`, 'smug');
  Sfx('door');
  yield* say('tyler', `Thank goodness. Those creatures have no sense of scale. I tried to measure one, and it tried to eat my ruler.`, 'happy');
  if (F.has('jo_free')) yield* say('s2', `Both cages open. The palace gate is free. Shall we?`, 'happy');
};
STORY.wastes_jo = function* () {
  if (F.has('jo_free') && F.has('ty_free')) {
    yield* say('jo', `Go on, you two. And please, no arguing in front of Omega. He looks like he has a headache already.`, 'normal');
  } else {
    yield* say('jo', `I'm fine! Go and free Dr Tyler. He keeps trying to explain physics to the guards.`, 'happy');
  }
};
STORY.wastes_tyler = function* () {
  yield* say('tyler', `Omega, the stellar engineer. A legend in the old texts. Taking us was his idea, and a bad one.`, 'worried');
  yield* say('tyler', `Be careful. In the old stories, he was a good man. Whatever he is now, he's stranger.`, 'normal');
};

// ============================================================
// 3. OMEGA'S PALACE
// ============================================================
STORY.palace_enter = function* () {
  if (F.has('recorder_lost')) _st_forcefield();
  if (F.has('p_intro')) return;
  F.flag('p_intro');
  yield 0.4;
  yield* say('s2', `Gold wire, obsidian floors, glowing conduits. Very tasteful, for a tyrant.`, 'smug');
  yield* say('s3', `It's also deeply wrong. Look at how those lines move. A place built by a mind, not a hand.`, 'normal');
  yield* say('s2', `Do you know, I rather like it. I shall wear a bow tie for the occasion. Bow ties are cool.`, 'smug');
  yield* say('s3', `They are not cool, they are absurd. Come on.`, 'angry');
};
STORY.palace_s1a = function* () {
  Sfx('blip');
  yield* say('s1', `Doors in this place run on crystal logic. Third Doctor, find the console. And do look sharp.`, 'normal');
  yield* say('s3', `Is that a compliment, or a lecture?`, 'normal');
  yield* say('s1', `Yes. I've seen Cybermen with better locks, but we'll make do.`, 'normal');
};
STORY.palace_s1b = function* () {
  Sfx('blip');
  yield* say('s1', `Pits too wide? Then the little one can go over the top, through the grilles. Clown, you finally have a use.`, 'smug');
  yield* say('s2', `Cheeky. I'm the one with clever hands.`, 'smug');
};
STORY.palace_s1c = function* () {
  Sfx('blip');
  yield* say('s1', `A guard on the console. One could fight it. One could also be clever. Hmm.`, 'normal');
  yield* say('s1', `The little one's recorder, from the vent in the north wall. The dandy slips in while the Gell dances.`, 'normal');
  yield* say('s3', `He's giving us a plan. I don't know whether to be insulted or grateful.`, 'worried');
};
STORY.palace_banter1 = function* () {
  yield* say('s2', `Oh, a gap. A big one. Doctor, you're tall. Can you jump it?`, 'worried');
  yield* say('s3', `With a run-up, yes. You, on the other hand, can crawl over the top like a cat.`, 'smug');
  yield* say('s2', `Cats are respected animals. And I'm so hungry I'd eat fish fingers and custard.`, 'happy');
  yield* say('s3', `Fish fingers and custard? That is the most disgusting thing I have ever heard.`, 'angry');
};
STORY.palace_wallhm = function* () {
  yield* say('s3', `Hmm. That panel's readings are off. Somebody has hidden something in the wall.`, 'worried');
};
STORY.palace_c1 = function* () {
  yield* say('s3', `A pure geometry lock. Child's play, if the child were a very precise architect.`, 'smug');
  Sfx('door');
};
STORY.palace_m1 = function* () {
  yield* say('s2', `Oh, this is lovely. A little lever behind a little panel. Click and clack.`, 'happy');
  if (!F.has('pal_c2')) yield* say('s2', `That's half the lock. The other half wants a tall man with a dramatic cape.`, 'smug');
};
STORY.palace_c2 = function* () {
  yield* say('s3', `The other half of the lock. It wants a steady, scientific hand.`, 'smug');
  if (!F.has('pal_m1')) yield* say('s3', `There's a second element somewhere. Something small and mechanical. I wonder who that's for.`, 'normal');
  else Sfx('door');
};
STORY.palace_c3 = function* () {
  yield* say('s3', `The Gell is dancing, and I am working. Teamwork. I can hear the word as I say it.`, 'happy');
  Sfx('door');
  yield* say('s2', `Quick, quick! The tune's nearly over! Go on, be clever!`, 'happy');
  // keep the guard mesmerised long enough for the Third Doctor to walk back out of the corridor
  const g = F.get('p_guard');
  if (g && g.lx) g.lure = Math.max(g.lure || 0, 5);
};

// The Doctors confront Omega in his own palace.
STORY.palace_meet = function* () {
  yield* F.walk('lead', 47, 6);
  yield* say('s3', `A big room, an empty floor, and a feeling of being watched. Very theatrical.`, 'worried');
  yield* _st_omegaIn(42, 4, '#ffc040');
  yield* say('omega', `You came. Good. I was beginning to think the Time Lords had sent me a pair of cowards.`, 'normal');
  yield* say('s3', `Omega. If you're half what the legends say, you'll know what you're doing to their world.`, 'angry');
  yield* say('omega', `The legends are very kind to me. Hayoth, they called me. Omega the Great. They worshipped my star, and then they forgot me.`, 'sad');
  yield* say('s2', `You made the supernova. You gave Gallifrey time travel. And they left you in a hole. Oh, how dreadfully rude.`, 'sad');
  yield* say('omega', `Rude. Yes. The word is wonderfully small. I have a larger word. It is called revenge.`, 'angry');
  _st_omegaMood('cast', '#ff6a3a');
  yield* say('s3', `Revenge never fixed anything. Release the Time Lords' power, and release my friends.`, 'angry');
  yield* say('omega', `Release? I want an exchange. One of you will stay here and hold this universe together. The other may go home.`, 'normal');
  yield* say('s2', `Oh. So that's it. He wants a replacement. A very large, very glowing job swap.`, 'worried');
  yield* say('s3', `We decline. With thanks. Politely.`, 'smug');
  yield* say('omega', `Impertinent. Then I shall take something you value, to teach you manners. That little pipe, I think.`, 'angry');
  Sfx('recorder');
  _st_forcefield();
  F.flag('recorder_lost');
  Fx.flash('#ff7a3a', 0.4);
  yield* say('s2', `My recorder! Where... oh no, it's in that glowing thing. In the force field. I rather liked it.`, 'sad');
  yield* say('s3', `We'll get it back. I promise you that, however clownish you are.`, 'normal');
  yield* say('s2', `Oh. Thank you, Doctor. That's the nicest thing you've ever said to me.`, 'happy');
  yield* say('s3', `It was a promise, not a compliment. Walk on, scarecrow.`, 'smug');
  yield* _st_omegaOut();
};

STORY.palace_boss = function* () {
  yield* say('omega', `Impressive. But my palace has a guard older than your pride. Colossus. Greet our guests.`, 'angry');
  Sfx('alarm'); Fx.shake(5, 1.6);
  yield* say('s2', `Oh my giddy aunt. That's a very large Gell.`, 'shock');
  yield* say('s3', `A very large lump. We've fought small ones. This is the same fight, with more fight in it.`, 'normal');
  yield* say('s1', `Boys! Do not fight it in turn. Together. The little one dazzles, the tall one strikes. One plan, two Doctors.`, 'angry');
  yield* say('s2', `We can do that. Can we do that, Fancypants?`, 'worried');
  yield* say('s3', `I suppose I could. If I must. Just try to keep up.`, 'smug');
  yield* say('s2', `Geronimo!`, 'happy');
  const r = yield* battle({ foes: ['colossus'], boss: true, music: 'boss', bg: 'palace' });
  S.onePlan = true;
  F.flag('p_done');
  Music('palace');
  yield* say('s3', `That was... well. That was actually quite good. The two of us, working as one, and I did not hate it.`, 'happy');
  yield* say('s2', `Fantastic! Er, did I just say that? It felt right. I shall say it again someday.`, 'happy');
  yield* say('s1', `Two Doctors, one plan. Remember it. It will be the one thing that beats him. Hmm.`, 'normal');
  Sfx('levelup');
  toast('New team move: Two Doctors, One Plan', 3);
  yield* say('omega', `You broke my guard, and learned something from it. Not bad. Now come into the Heart. See what I've made.`, 'normal');
  Sfx('warp');
  yield* F.goto('void', 3, 23, 'right');
};

// ============================================================
// 4. THE SINGULARITY'S HEART
// ============================================================
STORY.void_enter = function* () {
  if (F.has('v_intro')) return;
  F.flag('v_intro');
  yield 0.4;
  yield* say('s2', `The floor's flickering. It's both there and not there. Very rude of it.`, 'worried');
  yield* say('s3', `It's not a floor. It's a thought of a floor. Omega's will is rewriting the rules around us.`, 'worried');
  yield* say('s2', `Then let's rewrite them back. Allons-y, as someone will say one day. After you.`, 'smug');
  yield* say('s3', `Allons-what? Do try to speak English, scarecrow.`, 'angry');
};
STORY.void_wallhm = function* () {
  yield* say('s3', `Hmm. That wall's readings are off again. Suspicious, in a place where nothing is quite on.`, 'worried');
};
STORY.void_s1 = function* () {
  Sfx('blip');
  yield* say('s1', `That floor is dreaming, my boys. Watch it a while before you trust it. Hmm.`, 'normal');
  yield* say('s3', `Watch, then cross. Even I can manage that.`, 'smug');
  yield* say('s2', `I'll be right behind you. Some way behind you.`, 'worried');
};
STORY.void_s1b = function* () {
  Sfx('blip');
  yield* say('s1', `One stays, one goes. Same as the quarry, clown. Someone must hold the way open for the other.`, 'normal');
  yield* say('s2', `I love it when he explains things I already know.`, 'smug');
};
STORY.void_m1 = function* () {
  yield* say('s2', `A lever in a pocket of space. Very private. I feel I'm trespassing.`, 'happy');
};
STORY.void_c1 = function* () {
  yield* say('s3', `A lock humming in the wrong key. Let me retune it. There. Now it hums in the correct, slightly smug key.`, 'smug');
  Sfx('door');
};
STORY.void_m2 = function* () {
  yield* say('s2', `Another lever. Two sides of the chasm, two levers. A clever man designed this. A tidy man.`, 'happy');
};
STORY.void_c2 = function* () {
  yield* say('s3', `The last lock. It's... sad. The lines are in a minor key. Whatever he built this out of, it wasn't hatred first.`, 'sad');
  yield* say('s2', `Quite. Still, he wants one of us to stay in his place. Which is rather a lot to ask.`, 'worried');
  Sfx('door');
};

STORY.void_boss = function* () {
  yield* say('s3', `Something is standing at the top of the stairs. Something with a crest. Something a lot like him.`, 'worried');
  Sfx('omega'); Fx.shake(5, 1.5); Fx.flash('#8a2be2', 0.5);
  yield* say('omega', `That is not me. That is the part of me that did what I did not dare. My dark side. Meet him.`, 'angry');
  yield* say('s2', `A dark side! Two of those would be unbearable. Doctor, I have an idea.`, 'worried');
  yield* say('s3', `Please tell me it isn't a hat.`, 'normal');
  yield* say('s2', `It's not a hat. It's Two Doctors, One Plan.`, 'happy');
  const r = yield* battle({ foes: ['darkside'], boss: true, music: 'boss', bg: 'void' });
  F.flag('v_done');
  Music('void');
  Fx.flash('#ffffff', 0.6);
  yield* say('omega', `You cut him out of me. My dark half. My bitter half. He was all that was left of my pride.`, 'sad');
  yield* say('s3', `Omega, listen. We came to end this, but we needn't end you. Let us talk.`, 'normal');
  yield* say('omega', `Talk? To a Doctor? Come close, then. Look at me. See what I am.`, 'angry');
  Sfx('omega');
  yield* UI.card([
    `The Doctors reach up.`,
    `They lift the great mask away.`,
    ``,
    `Beneath it is nothing.`,
    `Not a face. Not a shadow.`,
    `Only an empty dark, and a few last sparks.`
  ], { bg: 'black' });
  yield* say('s2', `There's nobody in there. Just a space where a man was.`, 'sad');
  yield* say('s3', `Antimatter. It took his body when he fell into the star. All that's left is the will. The will, and the mask.`, 'sad');
  yield* say('omega', `Yes. Look well. The thing that built a universe, and cannot step out of it. That is why you stay. That is why I leave.`, 'sad');
  yield* say('s2', `Oh, Omega. We didn't know. I'm dreadfully sorry.`, 'sad');
  yield* say('omega', `Do not pity me! Come to my chamber. There I shall have what I am owed. Or I shall have you.`, 'angry');
  yield* say('s3', `He's hurt, scarecrow. And a hurt man with the power of a star is the most dangerous kind.`, 'worried');
  yield* say('s2', `Then we'll be dangerous too. Together, and politely.`, 'normal');
  Sfx('warp');
  yield* F.goto('chamber', 3, 10, 'right');
};

// ============================================================
// 5. OMEGA'S CHAMBER
// ============================================================
STORY.chamber_enter = function* () {
  if (F.has('c_intro')) return;
  F.flag('c_intro');
  yield 0.4;
  yield* say('s3', `A big hall. Red light. The walls are gently breathing.`, 'worried');
  yield* say('s2', `Not gently, you know. They're throbbing. In a most threatening way.`, 'worried');
  yield* say('s3', `I've dealt with Sontarans with better manners. Onward.`, 'smug');
};
STORY.chamber_wallhm = function* () {
  yield* say('s3', `Hmm. Those readings are off. Either that wall's lying to me, or it has something to hide.`, 'worried');
};
STORY.chamber_s1 = function* () {
  Sfx('blip');
  yield* say('s1', `Last advice, and I shall be brief. He cannot be beaten while the will stands. But will is not matter.`, 'normal');
  yield* say('s1', `The recorder is made of matter, boys. Matter and antimatter do not get along. Touch him with it.`, 'normal');
  yield* say('s2', `Recorder, matter, antimatter, bang. I think I have the shape of it.`, 'happy');
  yield* say('s3', `I have the shape too, and I don't like what happens to the audience.`, 'worried');
  yield* say('s1', `If we keep meeting like this, we shall need a bigger room. Five of us at least, hmm?`, 'smug');
};
STORY.chamber_con = function* () {
  yield* say('s3', `The last lock. One more door between us and a very upset god.`, 'normal');
  Sfx('door');
};
STORY.chamber_banter = function* () {
  yield* say('s2', `Doctor. You know that after this, we'll go our separate ways again.`, 'normal');
  yield* say('s3', `Obviously. You'll lose your recorder somewhere in the fifth century and I'll be stuck in Surrey.`, 'smug');
  yield* say('s2', `You've grown rather fond of me, haven't you.`, 'smug');
  yield* say('s3', `I've grown used to you. In a Time Lord, that counts as fondness.`, 'happy');
  yield* say('s2', `Oh, that's lovely. I hope my next face is less... beaky than yours, though.`, 'happy');
  yield* say('s3', `Your next face? Let us hope it comes with manners.`, 'angry');
};
STORY.chamber_boss = function* () {
  yield* say('s3', `He's waiting on the other side of this light.`, 'normal');
  yield* say('s2', `Right. One plan, two Doctors, and one very sad man at the end of it.`, 'normal');
  yield* _st_omegaIn(31, 10, '#ff4a2a');
  Fx.shake(6, 2);
  yield* say('omega', `At last. Come, Doctors. I have waited so long that I have forgotten what it feels like to win. Show me.`, 'angry');
  _st_omegaMood('rage', '#ff4a2a');
  yield 0.6;
  F.remove('omega_fig');
  const r = yield* battle({ foes: ['omega'], boss: true, music: 'omega', bg: 'omega' });
  F.flag('omega_done');
  Fx.flash('#ffffff', 1.2);
  Sfx('explosion');
  yield 1.2;
  yield* say('omega', `It touches me. Matter. After all this time... it's warm. It's so quiet. Thank you, Doctors.`, 'sad');
  yield* say('s2', `Goodbye, Omega. I'm sorry we couldn't save you.`, 'sad');
  yield* say('s3', `Rest well, old engineer. You were more than you thought you were.`, 'sad');
  yield* STORY.ending();
};

// ------------------------------------------------------------
// Omega's field sprite: the field draws 'prop' entities through
// drawProp, which has no 'omega' kind, so route it to drawOmega.
// o: { pose, glow, alpha, t, phase, masked }
// ------------------------------------------------------------
{
  const _st_origDrawProp = drawProp;
  drawProp = function (c, kind, x, y, o) {
    if (kind === 'omega') { try { drawOmega(c, Math.round(x), Math.round(y), o || {}); } catch (e) { } return; }
    return _st_origDrawProp(c, kind, x, y, o);
  };
}
