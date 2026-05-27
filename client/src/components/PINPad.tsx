import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Delete } from 'lucide-react';

interface PINPadProps {
  onComplete: (pin: string) => void;
  label?: string;
  error?: boolean;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];

export function PINPad({ onComplete, label = 'Enter PIN', error = false }: PINPadProps) {
  const [pin, setPin] = useState('');
  const [shake, setShake] = useState(false);

  function press(digit: string) {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    if (next.length === 4) {
      setTimeout(() => {
        onComplete(next);
        setPin('');
      }, 160);
    }
  }

  function backspace() {
    setPin(p => p.slice(0, -1));
  }

  if (error && !shake) {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28 }}>
      {/* Label */}
      <p style={{ fontSize: 16, color: 'var(--text-secondary)', fontWeight: 500, letterSpacing: '0.02em' }}>
        {label}
      </p>

      {/* Dot indicators */}
      <motion.div
        animate={shake ? { x: [-8, 8, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.5 }}
        style={{ display: 'flex', gap: 16 }}
      >
        {[0, 1, 2, 3].map(i => (
          <motion.div
            key={i}
            animate={{
              scale: i < pin.length ? 1.15 : 1,
              backgroundColor: i < pin.length ? 'var(--accent-primary)' : 'transparent',
              borderColor: i < pin.length ? 'var(--accent-primary)' : error ? 'var(--accent-coral)' : 'var(--text-tertiary)',
            }}
            transition={{ type: 'spring', stiffness: 600, damping: 30 }}
            style={{
              width: 14, height: 14, borderRadius: '50%',
              border: '2px solid var(--text-tertiary)',
            }}
          />
        ))}
      </motion.div>

      {/* Number pad */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 12,
        width: '100%',
        maxWidth: 280,
      }}>
        {DIGITS.map((d, i) => {
          if (!d) return <div key={i} />;

          const isBack = d === 'back';

          return (
            <motion.button
              key={i}
              whileTap={{ scale: 0.88 }}
              onClick={() => isBack ? backspace() : press(d)}
              style={{
                height: 68,
                borderRadius: 20,
                border: '1px solid var(--border-subtle)',
                background: isBack ? 'transparent' : 'var(--bg-surface)',
                color: isBack ? 'var(--text-tertiary)' : 'var(--text-primary)',
                fontSize: 22,
                fontWeight: 600,
                fontFamily: 'Outfit, sans-serif',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background 0.1s ease',
              }}
              aria-label={isBack ? 'Delete' : d}
            >
              <AnimatePresence mode="wait">
                {isBack ? (
                  <Delete size={20} />
                ) : (
                  <motion.span
                    key={d}
                    initial={{ opacity: 0.5 }}
                    animate={{ opacity: 1 }}
                  >
                    {d}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
