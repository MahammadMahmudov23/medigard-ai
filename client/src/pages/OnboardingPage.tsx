import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { LeylaAvatar } from '../components/Leyla/LeylaAvatar';

const SLIDES = ['slide1', 'slide2', 'slide3'] as const;

type SlideKey = typeof SLIDES[number];

interface SlideIllustrationProps {
  slide: SlideKey;
}

function Slide1Illustration() {
  return (
    <div style={{ position: 'relative', width: 200, height: 160, margin: '0 auto' }}>
      {[
        { top: 0, left: 20, color: '#7C6AF7', label: '08:00', delay: 0 },
        { top: 40, left: 60, color: '#34D399', label: '13:00', delay: 0.1 },
        { top: 80, left: 30, color: '#F59E0B', label: '21:00', delay: 0.2 },
      ].map(({ top, left, color, label, delay }) => (
        <motion.div
          key={label}
          initial={{ opacity: 0, scale: 0.7, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay, duration: 0.4, type: 'spring' }}
          style={{
            position: 'absolute', top, left: left + 20,
            background: 'var(--bg-surface)',
            border: `2px solid ${color}`,
            borderRadius: 16,
            padding: '8px 16px',
            display: 'flex', alignItems: 'center', gap: 8,
            boxShadow: `0 4px 20px ${color}30`,
            width: 140,
          }}
        >
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: color, flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)' }}>
              {label === '08:00' ? 'Aspirin 100mg' : label === '13:00' ? 'Vitamin D3' : 'Metformin'}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>{label}</div>
          </div>
        </motion.div>
      ))}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.4, type: 'spring', stiffness: 500 }}
        style={{
          position: 'absolute', bottom: 0, right: 20,
          width: 40, height: 40, borderRadius: '50%',
          background: 'linear-gradient(135deg, #7C6AF7, #34D399)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 20,
        }}
      >
        ✓
      </motion.div>
    </div>
  );
}

function Slide2Illustration() {
  return (
    <div style={{ position: 'relative', width: 200, height: 160, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {/* Streak counter */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, delay: 0.1 }}
        style={{
          background: 'linear-gradient(135deg, #FF6B35, #F59E0B)',
          borderRadius: 24,
          padding: '20px 36px',
          textAlign: 'center',
          boxShadow: '0 8px 32px rgba(255,107,53,0.4)',
        }}
      >
        <div style={{ fontSize: 48, lineHeight: 1 }}>🔥</div>
        <div style={{ fontSize: 32, fontWeight: 800, color: '#fff', fontFamily: 'Outfit, sans-serif', lineHeight: 1.2 }}>14</div>
        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>day streak</div>
      </motion.div>
      {/* Check circles */}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <motion.div
          key={i}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2 + i * 0.05, type: 'spring' }}
          style={{
            position: 'absolute',
            top: i < 4 ? -10 : 'auto',
            bottom: i >= 4 ? -10 : 'auto',
            left: `${(i % 4) * 46 + 8}px`,
            width: 28, height: 28, borderRadius: '50%',
            background: i < 6 ? '#34D399' : 'var(--bg-elevated)',
            border: '2px solid ' + (i < 6 ? '#34D399' : 'var(--border-subtle)'),
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, color: '#fff',
          }}
        >
          {i < 6 ? '✓' : ''}
        </motion.div>
      ))}
    </div>
  );
}

function Slide3Illustration() {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 20, height: 160 }}>
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        style={{
          background: 'var(--bg-surface)',
          borderRadius: 20,
          padding: '12px 16px',
          maxWidth: 180,
          border: '1px solid var(--border-subtle)',
          alignSelf: 'flex-start',
          marginTop: 20,
        }}
      >
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are Aspirin and Ibuprofen safe to take together?
        </p>
      </motion.div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <LeylaAvatar mood="happy" size={72} speaking />
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          style={{
            background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-mint))',
            borderRadius: 16,
            padding: '10px 14px',
            maxWidth: 160,
          }}
        >
          <p style={{ fontSize: 11, color: '#fff', lineHeight: 1.5 }}>
            Caution! Those two can increase bleeding risk. Take them at least 4h apart. 💊
          </p>
        </motion.div>
      </div>
    </div>
  );
}

function SlideIllustration({ slide }: SlideIllustrationProps) {
  if (slide === 'slide1') return <Slide1Illustration />;
  if (slide === 'slide2') return <Slide2Illustration />;
  return <Slide3Illustration />;
}

export function OnboardingPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [current, setCurrent] = useState(0);
  const [dir, setDir] = useState(1);

  function goTo(idx: number) {
    setDir(idx > current ? 1 : -1);
    setCurrent(idx);
  }

  function next() {
    if (current < SLIDES.length - 1) {
      goTo(current + 1);
    } else {
      finish();
    }
  }

  function finish() {
    localStorage.setItem('medigard_onboarding_done', '1');
    navigate('/', { replace: true });
  }

  const slideKey = SLIDES[current];

  return (
    <div style={{
      minHeight: '100svh',
      display: 'flex', flexDirection: 'column',
      background: 'var(--bg-base)',
      maxWidth: 480,
      margin: '0 auto',
      width: '100%',
      padding: '0 24px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Skip */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 20 }}>
        <button
          onClick={finish}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-tertiary)', fontSize: 14, fontWeight: 500,
          }}
        >
          {t('onboarding.skip')}
        </button>
      </div>

      {/* Slide content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingBottom: 80 }}>
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={current}
            custom={dir}
            variants={{
              initial: (d: number) => ({ opacity: 0, x: d * 60 }),
              animate: { opacity: 1, x: 0 },
              exit: (d: number) => ({ opacity: 0, x: -d * 60 }),
            }}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.3, ease: 'easeOut' }}
            style={{ display: 'flex', flexDirection: 'column', gap: 36, alignItems: 'center' }}
          >
            {/* Illustration */}
            <div style={{ width: '100%', padding: '20px 0' }}>
              <SlideIllustration slide={slideKey} />
            </div>

            {/* Text */}
            <div style={{ textAlign: 'center', maxWidth: 320 }}>
              <h2 style={{
                fontFamily: 'Outfit, sans-serif',
                fontSize: 26, fontWeight: 700,
                marginBottom: 12,
                background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-mint))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}>
                {t(`onboarding.${slideKey}.title`)}
              </h2>
              <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {t(`onboarding.${slideKey}.subtitle`)}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom controls */}
      <div style={{
        position: 'fixed',
        bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: 480,
        padding: '20px 24px',
        paddingBottom: 'max(20px, env(safe-area-inset-bottom, 20px))',
        background: 'linear-gradient(to top, var(--bg-base) 80%, transparent)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
      }}>
        {/* Dots */}
        <div style={{ display: 'flex', gap: 8 }}>
          {SLIDES.map((_, i) => (
            <motion.button
              key={i}
              onClick={() => goTo(i)}
              animate={{ width: i === current ? 20 : 8, opacity: i === current ? 1 : 0.4 }}
              style={{
                height: 8, borderRadius: 4,
                background: 'var(--accent-primary)',
                border: 'none', cursor: 'pointer', padding: 0,
              }}
            />
          ))}
        </div>

        {/* CTA */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={next}
          className="btn-primary"
          style={{ width: '100%' }}
        >
          {current < SLIDES.length - 1 ? t('onboarding.next') : t('onboarding.getStarted')}
        </motion.button>
      </div>
    </div>
  );
}
