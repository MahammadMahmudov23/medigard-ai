import { useEffect, useRef, useState, useId } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

interface AdherenceRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
}

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const from = 0;
    function tick() {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }, [target, duration]);
  return value;
}

export function AdherenceRing({ percentage, size = 120, strokeWidth = 12 }: AdherenceRingProps) {
  const id = useId().replace(/:/g, '');
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;

  const spring = useSpring(0, { stiffness: 60, damping: 18 });
  const dashOffset = useTransform(spring, v => circumference - (v / 100) * circumference);
  const displayValue = useCountUp(percentage);

  useEffect(() => {
    spring.set(percentage);
  }, [percentage, spring]);

  const isGood = percentage >= 80;
  const isMid = percentage >= 60;
  const gradientStart = isGood ? '#4DD0A1' : isMid ? '#FFB74D' : '#FF6B6B';
  const gradientEnd = isGood ? '#4FC3F7' : isMid ? '#FF8C42' : '#FF4444';
  const glowColor = isGood ? 'rgba(77,208,161,0.4)' : isMid ? 'rgba(255,183,77,0.4)' : 'rgba(255,107,107,0.4)';
  const textColor = isGood ? 'var(--accent-mint)' : isMid ? 'var(--accent-amber)' : 'var(--accent-coral)';

  const filterRef = useRef(`glow-${id}`);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', overflow: 'visible' }}>
        <defs>
          <linearGradient id={`grad-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={gradientStart} />
            <stop offset="100%" stopColor={gradientEnd} />
          </linearGradient>
          <filter id={filterRef.current}>
            <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor={glowColor} />
          </filter>
        </defs>

        {/* Track */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={strokeWidth}
        />

        {/* Progress */}
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke={`url(#grad-${id})`}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          filter={`url(#${filterRef.current})`}
        />
      </svg>

      {/* Center text overlay */}
      <div style={{
        position: 'absolute',
        top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        textAlign: 'center',
        pointerEvents: 'none',
      }}>
        <p style={{
          fontFamily: 'DM Mono, monospace',
          fontSize: size * 0.22,
          fontWeight: 700,
          color: textColor,
          lineHeight: 1,
        }}>
          {displayValue}%
        </p>
      </div>
    </div>
  );
}
