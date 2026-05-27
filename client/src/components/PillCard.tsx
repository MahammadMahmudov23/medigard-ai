import { useRef, useCallback, useState } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, SkipForward, Utensils, Clock } from 'lucide-react';

interface PillCardProps {
  name: string;
  dosage: string;
  form: string;
  color?: string;
  timeOfDay: string;
  withFood?: boolean;
  status: 'pending' | 'taken' | 'skipped' | 'missed';
  onTake?: () => void;
  onSkip?: () => void;
  instructions?: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'var(--accent-primary)',
  taken: 'var(--accent-mint)',
  skipped: 'var(--text-tertiary)',
  missed: 'var(--accent-coral)',
};

const FORM_ICONS: Record<string, string> = {
  tablet: '💊', capsule: '💊', liquid: '🧴',
  injection: '💉', patch: '🩹', inhaler: '🫁',
  drops: '💧', cream: '🧴', other: '💊',
};

const CONFETTI_COLORS = ['#4FC3F7', '#4DD0A1', '#FFB74D', '#FF6B6B', '#B39DDB'];

function Confetti({ x, y }: { x: number; y: number }) {
  return (
    <div style={{ position: 'fixed', left: x, top: y, pointerEvents: 'none', zIndex: 999 }}>
      {Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * 360;
        const dist = 40 + (i % 3) * 15;
        const tx = Math.cos((angle * Math.PI) / 180) * dist;
        const ty = Math.sin((angle * Math.PI) / 180) * dist - 30;
        return (
          <motion.div
            key={i}
            initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
            animate={{ x: tx, y: ty, scale: 0, opacity: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              width: 7, height: 7,
              borderRadius: i % 2 === 0 ? '50%' : 2,
              background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            }}
          />
        );
      })}
    </div>
  );
}

export function PillCard({ name, dosage, form, color, timeOfDay, withFood, status, onTake, onSkip, instructions }: PillCardProps) {
  const { t } = useTranslation();
  const accentColor = color || STATUS_COLORS[status];
  const cardRef = useRef<HTMLDivElement>(null);
  const confettiRef = useRef<{ x: number; y: number } | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const x = useMotionValue(0);
  const opacity = useTransform(x, [-80, 0, 80], [0.65, 1, 0.65]);
  const takeOpacity = useTransform(x, [0, 50, 80], [0, 0.5, 1]);
  const skipOpacity = useTransform(x, [-80, -50, 0], [1, 0.5, 0]);

  const handleDragEnd = useCallback((_: unknown, info: { offset: { x: number } }) => {
    if (status !== 'pending') return;
    if (info.offset.x > 60) {
      const rect = cardRef.current?.getBoundingClientRect();
      if (rect) confettiRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 800);
      onTake?.();
    } else if (info.offset.x < -60) {
      onSkip?.();
    }
    animate(x, 0, { type: 'spring', stiffness: 500, damping: 35 });
  }, [status, onTake, onSkip, x]);

  const statusIcon = status === 'taken' ? '✓' : status === 'missed' ? '!' : null;

  return (
    <>
      {showConfetti && confettiRef.current && (
        <Confetti x={confettiRef.current.x} y={confettiRef.current.y} />
      )}

      <div ref={cardRef} style={{ position: 'relative', userSelect: 'none' }}>
        {status === 'pending' && (
          <>
            <motion.div
              style={{
                position: 'absolute', inset: 0, borderRadius: 20,
                background: 'rgba(77,208,161,0.2)',
                border: '1px solid rgba(77,208,161,0.3)',
                opacity: takeOpacity,
                display: 'flex', alignItems: 'center', paddingLeft: 20,
              }}
            >
              <CheckCircle2 size={24} color="var(--accent-mint)" />
            </motion.div>
            <motion.div
              style={{
                position: 'absolute', inset: 0, borderRadius: 20,
                background: 'rgba(74,85,104,0.2)',
                border: '1px solid rgba(74,85,104,0.3)',
                opacity: skipOpacity,
                display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 20,
              }}
            >
              <SkipForward size={24} color="var(--text-tertiary)" />
            </motion.div>
          </>
        )}

        <motion.div
          drag={status === 'pending' ? 'x' : false}
          dragConstraints={{ left: -100, right: 100 }}
          dragElastic={0.3}
          onDragEnd={handleDragEnd}
          style={{
            x, opacity,
            position: 'relative',
            background: 'var(--bg-surface)',
            border: `1px solid ${status === 'taken' ? 'rgba(77,208,161,0.25)' : status === 'missed' ? 'rgba(255,107,107,0.25)' : 'var(--border-subtle)'}`,
            borderRadius: 20,
            padding: '16px',
            cursor: status === 'pending' ? 'grab' : 'default',
            touchAction: 'pan-y',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
            <div style={{
              width: 50, height: 50, borderRadius: 16,
              background: `${accentColor}18`,
              border: `1px solid ${accentColor}30`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, flexShrink: 0, position: 'relative',
            }}>
              {FORM_ICONS[form] || '💊'}
              {statusIcon && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  style={{
                    position: 'absolute', bottom: -6, right: -6,
                    width: 20, height: 20, borderRadius: '50%',
                    background: status === 'taken' ? 'var(--accent-mint)' : 'var(--accent-coral)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 10, fontWeight: 700, color: '#fff',
                    border: '2px solid var(--bg-surface)',
                  }}
                >
                  {statusIcon}
                </motion.div>
              )}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>
                {name}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{dosage}</span>
                <span style={{ color: 'var(--text-tertiary)', fontSize: 10 }}>•</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 13, color: 'var(--text-secondary)' }}>
                  <Clock size={11} />
                  {timeOfDay}
                </span>
                {withFood && (
                  <>
                    <span style={{ color: 'var(--text-tertiary)', fontSize: 10 }}>•</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 12, color: 'var(--accent-amber)' }}>
                      <Utensils size={10} />
                      {t('pill.withFood')}
                    </span>
                  </>
                )}
              </div>
              {instructions && (
                <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 4 }}>{instructions}</p>
              )}
            </div>

            <div style={{
              flexShrink: 0,
              padding: '4px 10px',
              borderRadius: 'var(--radius-pill)',
              background: `${STATUS_COLORS[status]}15`,
              border: `1px solid ${STATUS_COLORS[status]}30`,
              fontSize: 11, fontWeight: 600,
              color: STATUS_COLORS[status],
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}>
              {t(`pill.${status}`)}
            </div>
          </div>

          {status === 'pending' && (
            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={onTake}
                style={{
                  flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  padding: '12px',
                  background: 'var(--accent-primary)',
                  color: 'var(--bg-base)',
                  border: 'none', borderRadius: 14,
                  fontSize: 14, fontWeight: 600, cursor: 'pointer',
                  boxShadow: '0 4px 16px rgba(79,195,247,0.3)',
                }}
              >
                <CheckCircle2 size={16} />
                {t('pill.take')}
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={onSkip}
                style={{
                  flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  padding: '12px',
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 14,
                  fontSize: 14, fontWeight: 500, cursor: 'pointer',
                }}
              >
                <SkipForward size={14} />
                {t('pill.skip')}
              </motion.button>
            </div>
          )}
        </motion.div>
      </div>
    </>
  );
}
