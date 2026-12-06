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
  'It is cold and damp outside, so Remi refuses to move from her blankies — prime sofa-revision weather!',
  "Remi's TCI Mode: target-controlled revision — smooth effect-site concentration, no heroic cramming spikes.",
  'Remi did 30 seconds of high-speed lounge zoomies and is now snoozling by the fireplace. You got this, Grace.',
  "Remi's Context-Sensitive Half-Time: rapid onset, zero guilt hangover — 5 SBAs and straight back to sofa cuddles.",
  'Channel your inner Remi: keep an eagle eye out for squirrels… and sneaky SBA distractors.',
  "Remi's Esterase Clearance: organ-independent progress — even post-nights, one Case Pearl clears cleanly.",
  'Remi says 5 SBAs earns one imaginary chicken nugget (or an actual kitchen worktop raid).',
  "Remi's Syringe Driver: continuous low-dose FICM pearls beat frantic last-minute boluses every time.",
  'Rain forecast? Princess Remi votes strictly for indoor blankets, cuddles, and 10 minutes of Case Pearls.',
  "Remi's Infusion Protocol: keep the background rate gentle, titrate to energy, and protect your blankie breaks.",
  'Remi checked the worktop: no unattended human food, so we might as well smash a 5-Q micro-sprint.',
  'Remi loves Byron, comfy beds, and watching you tick off FICM-unique topics without touching a puddle.',
  'Cuddled up warm with extra blankies? Remi approves of this exact ICU revision posture.',
];

export const BYRON_DASHBOARD_QUIPS = [
  'Byron is standing directly under your feet in the kitchen, quietly cheering you on.',
  'Sideways Scottish drizzle? Byron is completely unfazed — rugged Border-country focus activated!',
  'Byron loves muddy runs AND sofa cuddles equally, and has an awkward quiet love for you and Remi.',
  'Byron says: indestructible terriers do not fear CRRT citrate questions (especially if there are treatos after).',
  'Byron is mildly impressed from the kitchen tiles — keep those treatos… I mean marks… coming.',
  'Wet, windy, or post-nights? Byron is weatherproof and ready when you are, zero pressure.',
  'Byron accidentally bumped your shin in the kitchen to remind you: check the Examiner Red Flags!',
  'Quietly supervising with slightly awkward Border Terrier devotion — great work, Grace.',
];

export const REMI_CHEER_QUIPS = [
  'Remi gives that a full-body Ridgeback wiggle and demands chicken nuggets for both of you!',
  'Zoomies around the living room! Remi says that deserves extra sofa blankies.',
  'Remi paused her worktop patrol to celebrate — another FICM pearl locked in!',
  'Cosy fireplace snoozle energy: smooth, calm, and clinically spot on.',
];

export const BYRON_CHEER_QUIPS = [
  'Byron did an awkward happy hop under your feet in the kitchen — treato-worthy work!',
  'Indestructible Border-country precision! Byron is genuinely impressed (and hoping for a snack).',
  'Byron trotted straight through a puddle to bring you a virtual treato for that effort.',
  'Quiet, loyal Border Terrier approval from right behind your ankles.',
];

export const MISS_ENCOURAGEMENT_QUIPS = [
  'Remi says: even princesses miss a squirrel sometimes — read the pearl, grab a blanket, onwards!',
  'Byron is totally unfazed by rough weather (and tricky SBAs). Now you know this one for the real exam!',
  'Zero shame, Grace — missing an SBA in practice is literally how you steal an extra mark on exam day.',
  'Remi insists that question was definitely rigged like an empty worktop — lock in the takeaway and move on!',
];

export const BREAK_QUIPS = [
  'Nice work, Grace — stretch, hydrate, and go fuss Remi under her blankies (watch your nuggets)!',
  'Sprint done! Byron is waiting by your feet in the kitchen for a quick cuddle or weatherproof walk.',
  'Timer complete — shake off the screen fatigue, pet Remi & Byron, and grab a brew.',
];
