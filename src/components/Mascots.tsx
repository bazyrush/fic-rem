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
 * Features wheaten coat, floppy ears, dorsal ridge detail, and an ICU-teal collar.
 */
export const RemiAvatar: React.FC<RemiProps> = ({ mood = 'happy', size = 64, className = '' }) => {
  const isCelebrating = mood === 'celebrating';
  const isSleepy = mood === 'sleepy';
  const isFocused = mood === 'focused';

  return (
    <svg
      role="img"
      aria-label={`Remi the Rhodesian Ridgeback looking ${mood}`}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
    >
      {/* Warm circular badge */}
      <circle cx="60" cy="60" r="56" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />

      {/* Celebratory sparkles */}
      {isCelebrating && (
        <g fill="#0F766E">
          <path d="M22 26 L24 20 L26 26 L32 28 L26 30 L24 36 L22 30 L16 28 Z" />
          <path d="M96 22 L97.5 17 L99 22 L104 23.5 L99 25 L97.5 30 L96 25 L91 23.5 Z" />
        </g>
      )}

      {/* Subtle Ridgeback neck/chest with dorsal crest accent */}
      <path d="M36 98 C38 78 82 78 84 98 Z" fill="#C26D32" />
      <path d="M56 76 L60 66 L64 76 Z" fill="#8C4519" />

      {/* Floppy Ridgeback ears */}
      <path
        d={
          isCelebrating
            ? 'M32 45 C20 48 18 68 28 74 C34 73 38 60 36 48 Z'
            : 'M34 48 C23 53 21 74 30 82 C37 80 40 66 38 52 Z'
        }
        fill="#9A4E1F"
      />
      <path
        d={
          isCelebrating
            ? 'M88 45 C100 48 102 68 92 74 C86 73 82 60 84 48 Z'
            : 'M86 48 C97 53 99 74 90 82 C83 80 80 66 82 52 Z'
        }
        fill="#9A4E1F"
      />

      {/* Head */}
      <ellipse cx="60" cy="58" rx="26" ry="27" fill="#D47E3E" />

      {/* Forehead ridge stripe (signature Ridgeback) */}
      <path d="M57 34 L60 25 L63 34 L61.5 46 L58.5 46 Z" fill="#8C4519" />

      {/* Focused glasses when studying */}
      {isFocused && (
        <g stroke="#0F766E" strokeWidth="2.2" fill="rgba(255,255,255,0.22)">
          <circle cx="49" cy="53" r="7.5" />
          <circle cx="71" cy="53" r="7.5" />
          <line x1="56.5" y1="53" x2="63.5" y2="53" />
        </g>
      )}

      {/* Muzzle */}
      <ellipse cx="60" cy="69" rx="14" ry="11" fill="#F0BA88" />
      {/* Dark liver/black nose */}
      <ellipse cx="60" cy="64.5" rx="6.5" ry="4.5" fill="#291A11" />

      {/* Mouth / Happy tongue */}
      {isCelebrating || mood === 'happy' ? (
        <g>
          <path d="M53 71 Q60 77 67 71" fill="none" stroke="#291A11" strokeWidth="2.2" strokeLinecap="round" />
          {isCelebrating && <path d="M57 73 Q60 82 63 73 Z" fill="#FB7185" />}
        </g>
      ) : (
        <path d="M54 72 Q60 75 66 72" fill="none" stroke="#291A11" strokeWidth="2" strokeLinecap="round" />
      )}

      {/* Eyes */}
      {isSleepy ? (
        <g stroke="#291A11" strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d="M44 53 Q49 56 54 53" />
          <path d="M66 53 Q71 56 76 53" />
        </g>
      ) : (
        <g>
          <circle cx="49" cy="53" r="3.6" fill="#291A11" />
          <circle cx="71" cy="53" r="3.6" fill="#291A11" />
          <circle cx="50.2" cy="51.8" r="1.3" fill="#FFFFFF" />
          <circle cx="72.2" cy="51.8" r="1.3" fill="#FFFFFF" />
          {/* Gentle amber eyebrows */}
          <path d="M44 46 Q49 44 53 46" stroke="#8C4519" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M67 46 Q71 44 76 46" stroke="#8C4519" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      )}

      {/* Teal ICU Collar + Gold Tag ("Remi") */}
      <path d="M41 84 Q60 93 79 84" stroke="#0F766E" strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="60" cy="91" r="5" fill="#FCD34D" stroke="#B45309" strokeWidth="1.3" />
    </svg>
  );
};

interface ByronProps {
  mood?: ByronMood;
  size?: number;
  className?: string;
}

/**
 * Byron — Grace's cheeky Border Terrier (occasional cameo appearance!).
 * Scruffy otter-head, grizzle-and-tan beard, V-shaped drop ears.
 */
export const ByronAvatar: React.FC<ByronProps> = ({
  mood = 'supervising',
  size = 48,
  className = '',
}) => {
  return (
    <svg
      role="img"
      aria-label={`Byron the Border Terrier (${mood})`}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
    >
      <circle cx="60" cy="60" r="56" fill="#E7E5E4" stroke="#78716C" strokeWidth="2.5" />

      {/* Scruffy grizzle-tan neck */}
      <path d="M38 98 C40 80 80 80 82 98 Z" fill="#8C7355" />

      {/* V-shaped drop ears */}
      <polygon points="34,42 20,56 36,64" fill="#574738" />
      <polygon points="86,42 100,56 84,64" fill="#574738" />

      {/* Broad otter-shaped scruffy head */}
      <path
        d="M36 52 Q36 33 60 33 Q84 33 84 52 Q88 68 78 78 Q60 88 42 78 Q32 68 36 52 Z"
        fill="#9B7E5E"
      />
      {/* Scruffy tan beard/muzzle */}
      <path
        d="M44 62 Q60 56 76 62 Q80 78 60 84 Q40 78 44 62 Z"
        fill="#C9A87C"
      />
      {/* Shaggy brows */}
      <path d="M41 49 Q48 45 54 49" stroke="#574738" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M66 49 Q72 45 79 49" stroke="#574738" strokeWidth="3.2" fill="none" strokeLinecap="round" />

      {/* Eyes — slightly judgmental / supervising */}
      <circle cx="48" cy="54" r="3.4" fill="#1C1917" />
      <circle cx="72" cy="54" r="3.4" fill="#1C1917" />
      <circle cx="49" cy="53" r="1.1" fill="#FFF" />
      <circle cx="73" cy="53" r="1.1" fill="#FFF" />

      {/* Nose */}
      <ellipse cx="60" cy="64" rx="5.5" ry="4" fill="#1C1917" />
      <path
        d={mood === 'mildly-impressed' ? 'M54 72 Q60 75 66 72' : 'M55 73 L65 72'}
        stroke="#292524"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />

      {/* Little terracotta collar */}
      <path d="M44 85 Q60 92 76 85" stroke="#B45309" strokeWidth="4.5" fill="none" strokeLinecap="round" />
    </svg>
  );
};

export const REMI_QUIPS = [
  "Remi's Titration: steady micro-boluses of revision, zero bolus guilt.",
  'Steady infusion beats heroic boluses — 5 SBAs is a solid win, Grace.',
  'Remi says: tick off one FICM-unique bullet and take a stretch break!',
  'On-call brain? Keep it short: 5 questions, review the logic, done.',
];

export const BYRON_QUIPS = [
  'Byron is supervising quietly from the sofa (mildly impressed).',
  'Byron insists you deserve a brew after this sprint.',
  'Byron checked your FRCA pass and agrees you can skip the volatile gas revision.',
];
