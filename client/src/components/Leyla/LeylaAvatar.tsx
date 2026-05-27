import { motion } from 'framer-motion';

export type LeylaMood = 'idle' | 'thinking' | 'talking' | 'happy' | 'sad';

interface LeylaAvatarProps {
  mood?: LeylaMood;
  size?: number;
  speaking?: boolean;
}

// Eye positions per mood
const EYE_OFFSETS: Record<LeylaMood, { dx: number; dy: number }> = {
  idle:     { dx: 0, dy: 0 },
  thinking: { dx: -1, dy: -1.5 },
  talking:  { dx: 0, dy: 0 },
  happy:    { dx: 0, dy: 0.5 },
  sad:      { dx: 0, dy: 1 },
};

// Mouth paths per mood
const MOUTH_PATHS: Record<LeylaMood, string> = {
  idle:     'M 42 56 Q 50 62 58 56',
  thinking: 'M 43 57 Q 50 60 57 57',
  talking:  'M 42 55 Q 50 62 58 55',
  happy:    'M 40 55 Q 50 65 60 55',
  sad:      'M 42 60 Q 50 55 58 60',
};

// Blink animation — eye pupils scale to 0 and back
const blinkTransition = {
  duration: 0.1,
  repeat: Infinity,
  repeatDelay: 3.5,
  repeatType: 'mirror' as const,
};

export function LeylaAvatar({ mood = 'idle', size = 80, speaking = false }: LeylaAvatarProps) {
  const { dx, dy } = EYE_OFFSETS[mood];
  const mouthPath = MOUTH_PATHS[mood];

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={{ overflow: 'visible' }}>
      {/* ── Body / Uniform ── */}
      <ellipse cx="50" cy="82" rx="30" ry="22" fill="#E8F8F5" />
      {/* Collar detail */}
      <path d="M 38 68 L 50 76 L 62 68" fill="none" stroke="#B2DFDB" strokeWidth="1.5" />

      {/* Red cross on uniform */}
      <rect x="47" y="71" width="6" height="14" rx="2" fill="#FF6B6B" opacity="0.9" />
      <rect x="43" y="75" width="14" height="6" rx="2" fill="#FF6B6B" opacity="0.9" />

      {/* ── Neck ── */}
      <rect x="44" y="58" width="12" height="14" rx="5" fill="#F4C5A0" />

      {/* ── Head ── */}
      <circle cx="50" cy="46" r="25" fill="#F4C5A0" />

      {/* ── Hair ── */}
      <ellipse cx="50" cy="28" rx="25" ry="13" fill="#3D2B1F" />
      {/* Side hair */}
      <ellipse cx="27" cy="44" rx="7" ry="15" fill="#3D2B1F" />
      <ellipse cx="73" cy="44" rx="7" ry="15" fill="#3D2B1F" />
      {/* Hair bottom curve */}
      <path d="M 27 55 Q 30 62 36 64" fill="#3D2B1F" />
      <path d="M 73 55 Q 70 62 64 64" fill="#3D2B1F" />

      {/* ── Nurse Cap ── */}
      <rect x="30" y="22" width="40" height="11" rx="4" fill="white" />
      <rect x="28" y="19" width="44" height="7" rx="3" fill="white" />
      {/* Red cross on cap */}
      <rect x="47" y="18" width="6" height="12" rx="1.5" fill="#FF6B6B" opacity="0.85" />
      <rect x="44" y="21" width="12" height="6" rx="1.5" fill="#FF6B6B" opacity="0.85" />

      {/* ── Ears ── */}
      <ellipse cx="25" cy="47" rx="5" ry="7" fill="#F4C5A0" />
      <ellipse cx="75" cy="47" rx="5" ry="7" fill="#F4C5A0" />

      {/* ── Eyes (whites) ── */}
      <ellipse cx="41" cy="46" rx="5.5" ry="5" fill="white" />
      <ellipse cx="59" cy="46" rx="5.5" ry="5" fill="white" />

      {/* ── Pupils (animated) ── */}
      <motion.circle
        cx={41 + dx} cy={46 + dy} r={3}
        fill="#2C3E50"
        animate={mood === 'happy' ? { scaleY: [1, 0.4, 1], y: [0, 1, 0] } : {}}
        transition={{ duration: 0.4, repeat: mood === 'happy' ? 2 : 0 }}
      />
      <motion.circle
        cx={59 + dx} cy={46 + dy} r={3}
        fill="#2C3E50"
        animate={mood === 'happy' ? { scaleY: [1, 0.4, 1], y: [0, 1, 0] } : {}}
        transition={{ duration: 0.4, repeat: mood === 'happy' ? 2 : 0 }}
      />
      {/* Eye shine */}
      <circle cx={42 + dx} cy={44.5 + dy} r={1} fill="white" opacity="0.8" />
      <circle cx={60 + dx} cy={44.5 + dy} r={1} fill="white" opacity="0.8" />

      {/* ── Blink overlay ── */}
      <motion.ellipse
        cx="41" cy="46" rx="5.5" ry="5"
        fill="#F4C5A0"
        animate={{ scaleY: [0, 0, 0, 1, 0] }}
        transition={{ ...blinkTransition, times: [0, 0.9, 0.92, 0.96, 1] }}
        style={{ transformOrigin: '41px 46px' }}
      />
      <motion.ellipse
        cx="59" cy="46" rx="5.5" ry="5"
        fill="#F4C5A0"
        animate={{ scaleY: [0, 0, 0, 1, 0] }}
        transition={{ ...blinkTransition, times: [0, 0.9, 0.92, 0.96, 1] }}
        style={{ transformOrigin: '59px 46px' }}
      />

      {/* ── Nose ── */}
      <ellipse cx="50" cy="52" rx="2" ry="1.5" fill="#E8A882" opacity="0.6" />

      {/* ── Cheek blush ── */}
      <ellipse cx="36" cy="52" rx="5" ry="3" fill="#FFB3B3" opacity="0.35" />
      <ellipse cx="64" cy="52" rx="5" ry="3" fill="#FFB3B3" opacity="0.35" />

      {/* ── Mouth (animated path) ── */}
      <motion.path
        d={mouthPath}
        stroke="#C0765A"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        animate={{ d: mouthPath }}
        transition={{ duration: 0.3 }}
      />

      {/* ── Speaking sound bars ── */}
      {speaking && (
        <g transform="translate(72, 60)">
          {[0, 1, 2].map((i) => (
            <motion.rect
              key={i}
              x={i * 5}
              y={0}
              width={3}
              rx={1.5}
              fill="var(--accent-mint, #4DD0A1)"
              animate={{ height: [4, 12, 4], y: [0, -8, 0] }}
              transition={{
                duration: 0.5,
                repeat: Infinity,
                delay: i * 0.12,
                ease: 'easeInOut',
              }}
            />
          ))}
        </g>
      )}
    </svg>
  );
}
