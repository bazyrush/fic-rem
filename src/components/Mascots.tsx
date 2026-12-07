import React from 'react';

export type RemiMood = 'happy' | 'focused' | 'celebrating' | 'sleepy';
export type ByronMood = 'supervising' | 'mildly-impressed';

interface RemiProps {
  mood?: RemiMood;
  size?: number;
  className?: string;
}

/**
 * Remi — Dr Grace Monnery's Rhodesian Ridgeback (short for remifentanil!).
 * Uses custom cartoony portraits generated from Grace's reference photos.
 */
export const RemiAvatar: React.FC<RemiProps> = ({ mood = 'happy', size = 64, className = '' }) => {
  const src = mood === 'sleepy' ? './mascots/remi-cozy.png' : './mascots/remi-happy.png';
  const label =
    mood === 'sleepy'
      ? 'Remi the Rhodesian Ridgeback snoozling cosily in blankies'
      : 'Remi the Rhodesian Ridgeback wearing her teal rope collar and navy harness';

  return (
    <img
      src={src}
      alt={label}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`rounded-full border-2 border-amber-500/80 bg-amber-50 object-cover shadow-xs ${className}`}
    />
  );
};

interface ByronProps {
  mood?: ByronMood;
  size?: number;
  className?: string;
}

/**
 * Byron — Grace's cheeky, weatherproof Border Terrier.
 * Uses custom cartoony portraits generated from Grace's reference photos.
 */
export const ByronAvatar: React.FC<ByronProps> = ({
  mood = 'supervising',
  size = 48,
  className = '',
}) => {
  const src =
    mood === 'mildly-impressed' ? './mascots/byron-happy.png' : './mascots/byron-supervising.png';
  const label =
    mood === 'mildly-impressed'
      ? 'Byron the Border Terrier grinning happily in his red harness'
      : 'Byron the Border Terrier earnestly supervising in his red harness';

  return (
    <img
      src={src}
      alt={label}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`rounded-full border-2 border-rose-500/70 bg-stone-100 object-cover shadow-xs ${className}`}
    />
  );
};

export const REMI_DASHBOARD_QUIPS = [
  "Remi's Titration: steady micro-boluses of revision, zero bolus guilt.",
  'Log fire roaring, blankies piled high, and zero rain on her paws — Remi declares this peak FFICM revision weather.',
  "Remi's TCI Mode: target-controlled revision — smooth effect-site concentration, no heroic cramming spikes.",
  'Reminder from Remi: every completed topic requires immediate payment of the cheese tax (blueberries and watermelon also accepted).',
  "Remi's Context-Sensitive Half-Time: rapid onset, zero guilt hangover — 5 SBAs and straight back to sofa cuddles.",
  'Remi is watching the kitchen door very innocently. The second you leave the room, whatever is on the worktop is hers.',
  "Remi's Esterase Clearance: organ-independent progress — even post-nights, one Case Pearl clears cleanly.",
  'Remi did 30 seconds of high-speed lounge zoomies and is now toasted flat in front of the log fire. You got this, Grace.',
  "Remi's Syringe Driver: continuous low-dose FICM pearls beat frantic last-minute boluses every time.",
  'Sausages, chicken, cheese, watermelon, blueberries — Remi has a very detailed post-sprint menu prepared for you both.',
  "Remi's Infusion Protocol: keep the background rate gentle, titrate to energy, and protect your blankie breaks.",
  'Channel your inner Remi: keep an eagle eye out for squirrels… and sneaky SBA distractors.',
  "Remi's Effect-Site Equilibrium: slow, cosy consistency beats panic cramming — especially next to a warm fire.",
  'It is cold and damp outside, so Princess Remi refuses to move from her blankies — prime sofa-revision conditions!',
  'Remi says 5 SBAs earns one imaginary chicken nugget, a cube of cheddar, or an unsupervised kitchen worktop raid.',
  "Remi's Maintenance Rate: one quick Case of the Month pearl today keeps the whole syllabus ticking over nicely.",
  'Rain forecast? Remi votes strictly for indoor blankets, cuddles with Byron, and 10 minutes of Case Pearls.',
  'Remi checked the worktops twice after you left the kitchen: tragically clear, so we might as well smash a 5-Q micro-sprint.',
  'Remi loves Byron, comfy beds, log fires, and watching you tick off FICM-unique topics without touching a single puddle.',
  'Cuddled up warm with extra blankies and a snack? Remi gives this exact ICU revision posture 10/10.',
];

export const BYRON_DASHBOARD_QUIPS = [
  'Byron is standing directly under your feet in the kitchen, scruffy beard glistening, quietly cheering you on.',
  'Byron has wandered 200 yards ahead to sniff an extremely important bush — terrible recall, elite focus.',
  'Sideways Scottish drizzle? Scruffy Byron is completely unfazed — rugged Border-country grit activated!',
  'Byron is happily chomping his favourite chew toy beside your chair while you knock out a quick sprint.',
  'You called Byron three times on the walk; he heard you, considered it, and kept pottering around sniffing. Do your own thing at your own pace too, Grace.',
  'Byron loves muddy runs AND sofa cuddles equally, and has an awkward quiet love for you and Remi.',
  'Byron says: indestructible scruffy terriers do not fear CRRT citrate questions (especially if there are treatos after).',
  'Peak Border Terrier energy: potter through the syllabus, sniff out the weak spots, ignore the noise.',
  'Byron is mildly impressed from the kitchen tiles — keep those treatos… I mean marks… coming.',
  'Wet, windy, or post-nights? Scruffy Byron is weatherproof and ready when you are, zero pressure.',
  'Byron dropped a soggy chew toy on your shoe to remind you: check the Examiner Red Flags!',
  'Far off in the distance on a walk, Byron is thoroughly investigating a hedgerow — just like you investigating tricky FICM cases.',
  'Byron accidentally bumped your shin in the kitchen just to make sure you know he is quietly proud of you.',
  'Selective recall when called for baths, 100% instant recall for treatos — Byron backs your high-yield FRCA-smart filtering.',
  'Scruffy, muddy, chew-toy secured: Byron says even one ticked topic today counts as a proper win.',
  'Quietly supervising with slightly awkward Border Terrier devotion — great work, Grace.',
];

export const REMI_CHEER_QUIPS = [
  'Remi gives that a full-body Ridgeback wiggle — the cheese tax is officially due!',
  'Zoomies around the living room! Remi says that deserves extra sofa blankies and a blueberry.',
  'Remi paused her kitchen worktop surveillance to celebrate — another FICM pearl locked in!',
  'Cosy log-fire snoozle energy: smooth, calm, and clinically spot on.',
  'Sausage-tier clinical reasoning! Remi is thumping her tail on the blanket for you.',
  'Remi says that answer was fresher than a cold slice of watermelon on a sunny afternoon.',
  'Chicken nugget jackpot! Remi approves wholeheartedly from her warm spot by the fire.',
  'Not even an unattended plate on the kitchen worktop could distract Remi from how good that was.',
  'Pure remifentanil smoothness — rapid, clean, and right on target!',
  'Remi nudged Byron awake by the fireplace just to tell him you nailed that one.',
];

export const BYRON_CHEER_QUIPS = [
  'Byron did an awkward happy hop under your feet in the kitchen — treato-worthy work!',
  'Indestructible Border-country precision! Scruffy Byron is genuinely impressed (and hoping for a snack).',
  'Byron actually came back on the first whistle to celebrate that one — historic recall!',
  'Victorious squeaky-chew-toy chomp from Byron! Another mark safely in the bag.',
  'Byron trotted straight through a muddy puddle to bring you a virtual treato for that effort.',
  'Byron paused his far-off bush-sniffing expedition to give you a scruffy nod of respect.',
  'Quiet, loyal Border Terrier approval from right behind your ankles.',
  'Scruffy eyebrows raised in genuine admiration — Byron says you can have his second-best chew toy.',
  'Rainproof, mudproof, exam-proof! Byron rates that clinical judgement 10/10.',
  'Byron pottered all the way back from the far side of the field just to bump your knee in celebration.',
];

export const REMI_MISS_QUIPS = [
  'Remi says: even princesses miss a squirrel sometimes — read the pearl, grab a blanket, onwards!',
  'Remi insists that question was definitely rigged like an empty worktop — lock in the takeaway and move on!',
  'Zero guilt, Grace. Remi prescribes one imaginary cube of cheese, a cosy log fire, and the next question.',
  'Remi caught a whiff of a tricky distractor too — now you have banked that pearl for exam day.',
  'Even a master worktop-raider occasionally gets caught out. Read the logic, smile, and keep rolling!',
  'Cold rain outside, tricky SBA inside — curl into the blankies with Remi and bank this learning point.',
  'Remi says missing one in practice is just paying the exam-day cheese tax early so you get the real mark.',
  'Zero bolus guilt — steady titration means every missed pearl makes your next sprint stronger.',
];

export const BYRON_MISS_QUIPS = [
  'Byron is totally unfazed by rough weather (and tricky SBAs). Now you know this one for the real exam!',
  'Even Byron wanders off the footpath sniffing the wrong bush sometimes — potter back, grab the pearl, carry on.',
  'Byron grabbed his chew toy to shake off that sneaky distractor for you. Next one is yours!',
  'Zero shame, Grace — scruffy Border Terriers never let one muddy puddle slow down the walk.',
  'Byron has selective recall on walks too — reading the explanation now locks it in for exam day.',
  'Indestructible mindset: shrug off the miss like sideways drizzle and pocket the extra exam mark.',
  'Byron quietly bumped your shin in the kitchen — awkward terrier solidarity, you have totally got this.',
  'Pottering through the tricky corners of the syllabus is how you find the hidden marks. Good spot!',
];

export const MISS_ENCOURAGEMENT_QUIPS = [...REMI_MISS_QUIPS, ...BYRON_MISS_QUIPS];

export const BREAK_QUIPS = [
  'Nice work, Grace — stretch, hydrate, and go fuss Remi by the log fire (watch your cheese and nuggets)!',
  'Sprint done! Scruffy Byron is waiting by your feet in the kitchen with a chew toy and quiet devotion.',
  'Timer complete — shake off the screen fatigue, pay the cheese tax, and grab a brew.',
  'Break time! Remi is guarding the kitchen worktops suspiciously closely — maybe go check on your snacks.',
  'Great shift! Take five minutes to potter around like Byron on a walk (no recall required).',
];
