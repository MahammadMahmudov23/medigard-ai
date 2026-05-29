import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { LeylaAvatar, type LeylaMood } from './Leyla/LeylaAvatar';
import { feedbackApi } from '../services/api';
import { markRated, markDismissed } from '../services/ratingService';

interface Props {
  trigger?: string;
  onClose: () => void;
}

type Stage = 'initial' | 'low' | 'high' | 'share';

// Minimal canvas-based confetti burst
function burstConfetti(x: number, y: number) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:9999`;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;
  const particles = Array.from({ length: 80 }, () => ({
    x, y,
    vx: (Math.random() - 0.5) * 18,
    vy: (Math.random() - 0.5) * 18 - 6,
    color: ['#7C6AF7','#4FC3F7','#34D399','#F59E0B','#FF6B6B','#FFB347'][Math.floor(Math.random()*6)],
    size: Math.random() * 6 + 4,
    alpha: 1,
    rot: Math.random() * 360,
    rotV: (Math.random()-0.5)*10,
  }));
  let frame = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.5;
      p.alpha -= 0.013; p.rot += p.rotV;
      if (p.alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * Math.PI / 180);
      ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size * 0.5);
      ctx.restore();
    });
    frame++;
    if (frame < 90) requestAnimationFrame(draw);
    else canvas.remove();
  }
  requestAnimationFrame(draw);
}

function StarRating({ value, onChange, size = 52 }: { value: number; onChange: (s: number) => void; size?: number }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
      {[1,2,3,4,5].map(star => (
        <motion.button
          key={star}
          onHoverStart={() => setHovered(star)}
          onHoverEnd={() => setHovered(0)}
          onTouchStart={() => setHovered(star)}
          onClick={() => onChange(star)}
          whileTap={{ scale: 1.4 }}
          animate={{ scale: (hovered >= star || value >= star) ? 1.15 : 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 15, delay: (star-1)*0.04 }}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontSize: size, lineHeight: 1, padding: 4,
            filter: (hovered >= star || value >= star)
              ? 'drop-shadow(0 0 10px rgba(255,183,77,0.7))' : 'none',
          }}
        >
          {(hovered >= star || value >= star) ? '⭐' : '☆'}
        </motion.button>
      ))}
    </div>
  );
}

const slideVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

export function RatingModal({ trigger = 'manual', onClose }: Props) {
  const { t, i18n } = useTranslation();
  const [stage, setStage] = useState<Stage>('initial');
  const [stars, setStars] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const leylaMood: LeylaMood = stars === 0 ? 'idle' : stars >= 3 ? 'happy' : 'sad';

  function handleDismiss() {
    if (!submitted) markDismissed();
    onClose();
  }

  function handleStarSelect(s: number) {
    setStars(s);
    setTimeout(() => setStage(s >= 3 ? 'high' : 'low'), 300);
  }

  async function handleSubmit(comment: string) {
    setSubmitted(true);
    try {
      await feedbackApi.submitRating(stars, comment, trigger);
    } catch { /* silent */ }
    markRated();

    if (stars >= 3) {
      burstConfetti(window.innerWidth / 2, window.innerHeight * 0.6);
      toast.success(t('rating.toast_high'));
      if (stars === 5) {
        setTimeout(() => setStage('share'), 1200);
      } else {
        setTimeout(onClose, 1800);
      }
    } else {
      toast(t('rating.toast_low'), { icon: '🙏' });
      setTimeout(onClose, 1200);
    }
  }

  function handleShare() {
    const shareTexts: Record<string, string> = {
      en: `I use Qayğı to never miss my medications. It has an AI nurse Leyla who finds pharmacies in Baku! Try it free 👇 ${window.location.origin}`,
      ru: `Я использую Qayğı чтобы не забывать таблетки. AI медсестра Лейла находит аптеки в Баку! Попробуй бесплатно 👇 ${window.location.origin}`,
      az: `Dərmanlarımı unutmamaq üçün Qayğı istifadə edirəm. Leyla adlı AI tibb bacısı Bakıda apteklər tapır! Pulsuz sınayın 👇 ${window.location.origin}`,
    };
    const text = shareTexts[i18n.language] || shareTexts.en;
    if (navigator.share) {
      navigator.share({ title: 'Qayğı', text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text).then(() => toast.success('Link copied!')).catch(() => {});
    }
    feedbackApi.logEvent('app_shared', { trigger: 'rating_flow' });
    onClose();
  }

  return (
    <AnimatePresence>
      {/* Backdrop */}
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={handleDismiss}
        style={{
          position: 'fixed', inset: 0, zIndex: 998,
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
        }}
      />

      {/* Sheet */}
      <motion.div
        key="sheet"
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          zIndex: 999,
          background: 'var(--bg-elevated)',
          borderRadius: '28px 28px 0 0',
          padding: '0 24px max(40px, env(safe-area-inset-bottom, 40px))',
          maxWidth: 480, margin: '0 auto',
        }}
      >
        {/* Leyla avatar overlapping top edge */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: -40 }}>
          <LeylaAvatar mood={leylaMood} size={80} />
        </div>

        <AnimatePresence mode="wait">
          {stage === 'initial' && (
            <motion.div key="initial" variants={slideVariants} initial="initial" animate="animate" exit="exit" style={{ textAlign: 'center', paddingTop: 8 }}>
              <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 8px' }}>
                {t('rating.title')}
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 15, lineHeight: 1.6, margin: '0 0 28px' }}>
                {t('rating.subtitle')}
              </p>
              <StarRating value={stars} onChange={handleStarSelect} size={52} />
              <p style={{ color: 'var(--text-tertiary)', fontSize: 13, marginTop: 12 }}>
                {t('rating.hint')}
              </p>
              <button onClick={handleDismiss} style={{
                marginTop: 20, background: 'none', border: 'none',
                color: 'var(--text-tertiary)', fontSize: 14, cursor: 'pointer', padding: '8px 16px',
              }}>
                {t('rating.not_now')}
              </button>
            </motion.div>
          )}

          {stage === 'low' && (
            <LowStage key="low" stars={stars} onSubmit={handleSubmit} onBack={() => setStage('initial')} t={t} />
          )}

          {stage === 'high' && (
            <HighStage key="high" stars={stars} onSubmit={handleSubmit} onSkip={() => handleSubmit('')} t={t} />
          )}

          {stage === 'share' && (
            <motion.div key="share" variants={slideVariants} initial="initial" animate="animate" exit="exit" style={{ textAlign: 'center', paddingTop: 8 }}>
              <p style={{ fontSize: 32, margin: '8px 0' }}>🎉</p>
              <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 8px' }}>
                {t('rating.share_title')}
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, margin: '0 0 24px' }}>
                {t('rating.share_subtitle')}
              </p>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleShare}
                style={{
                  width: '100%', padding: 16,
                  background: 'linear-gradient(135deg, #7C6AF7, #4FC3F7)',
                  color: '#fff', border: 'none', borderRadius: 14,
                  fontSize: 16, fontFamily: 'Outfit, sans-serif', fontWeight: 600, cursor: 'pointer',
                }}
              >
                {t('rating.share_cta')}
              </motion.button>
              <button onClick={onClose} style={{
                width: '100%', marginTop: 10, padding: 12,
                background: 'none', border: 'none', color: 'var(--text-tertiary)',
                fontSize: 14, cursor: 'pointer',
              }}>
                {t('rating.maybe_later')}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  );
}

// ── Low rating stage ──────────────────────────────────────────────────────────
function LowStage({ stars, onSubmit, onBack, t }: {
  stars: number;
  onSubmit: (c: string) => void;
  onBack: () => void;
  t: ReturnType<typeof useTranslation>['t'];
}) {
  const [comment, setComment] = useState('');
  const isValid = comment.trim().length >= 20;
  const charsLeft = 20 - comment.trim().length;

  return (
    <motion.div variants={slideVariants} initial="initial" animate="animate" exit="exit">
      <div style={{ display: 'flex', justifyContent: 'center', gap: 4, marginBottom: 12 }}>
        {[1,2,3,4,5].map(s => (
          <span key={s} style={{ fontSize: 20, opacity: s <= stars ? 1 : 0.2 }}>⭐</span>
        ))}
      </div>
      <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700, textAlign: 'center', color: 'var(--text-primary)', margin: '0 0 8px' }}>
        {t('rating.low_title')} 😔
      </h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: 14, textAlign: 'center', lineHeight: 1.6, margin: '0 0 20px' }}>
        {t('rating.low_subtitle')}
      </p>
      <textarea
        value={comment}
        onChange={e => setComment(e.target.value)}
        placeholder={t('rating.low_placeholder')}
        maxLength={300}
        rows={4}
        style={{
          width: '100%', padding: 14,
          background: 'var(--bg-surface)',
          border: `1px solid ${isValid ? 'var(--accent-mint)' : 'var(--border-subtle)'}`,
          borderRadius: 12, color: 'var(--text-primary)', fontSize: 15,
          resize: 'none', outline: 'none', boxSizing: 'border-box',
          transition: 'border-color 0.2s', fontFamily: 'DM Sans, sans-serif',
        }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, marginBottom: 16 }}>
        <span style={{ fontSize: 12, color: isValid ? 'var(--accent-mint)' : 'var(--accent-coral)' }}>
          {isValid ? `✓ ${t('rating.required')}` : `${charsLeft} ${t('rating.chars_left')}`}
        </span>
        <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{comment.length}/300</span>
      </div>
      <motion.button
        onClick={() => onSubmit(comment)}
        disabled={!isValid}
        whileTap={isValid ? { scale: 0.97 } : {}}
        style={{
          width: '100%', padding: 16,
          background: isValid ? 'var(--accent-coral)' : 'var(--bg-surface)',
          color: isValid ? '#fff' : 'var(--text-tertiary)',
          border: 'none', borderRadius: 14, fontSize: 16,
          fontFamily: 'Outfit, sans-serif', fontWeight: 600,
          cursor: isValid ? 'pointer' : 'not-allowed', transition: 'all 0.2s',
        }}
      >
        {isValid ? t('rating.submit_feedback') : `${t('rating.required_hint')} (${Math.max(0, charsLeft)} ${t('rating.more')})`}
      </motion.button>
      <button onClick={onBack} style={{
        width: '100%', marginTop: 10, padding: 12,
        background: 'none', border: 'none', color: 'var(--text-tertiary)',
        fontSize: 14, cursor: 'pointer',
      }}>
        ← {t('rating.go_back')}
      </button>
    </motion.div>
  );
}

// ── High rating stage ─────────────────────────────────────────────────────────
function HighStage({ stars, onSubmit, onSkip, t }: {
  stars: number;
  onSubmit: (c: string) => void;
  onSkip: () => void;
  t: ReturnType<typeof useTranslation>['t'];
}) {
  const [comment, setComment] = useState('');

  useEffect(() => {
    burstConfetti(window.innerWidth / 2, window.innerHeight * 0.6);
  }, []);

  return (
    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 12 }}>
        {[1,2,3,4,5].map(s => (
          <motion.span
            key={s}
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: s * 0.08, type: 'spring', stiffness: 400 }}
            style={{ fontSize: 28, filter: s <= stars ? 'drop-shadow(0 0 8px rgba(255,183,77,0.8))' : 'none' }}
          >
            {s <= stars ? '⭐' : '☆'}
          </motion.span>
        ))}
      </div>
      <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700, textAlign: 'center', color: 'var(--text-primary)', margin: '0 0 8px' }}>
        {t('rating.high_title')} 🎉
      </h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: 14, textAlign: 'center', lineHeight: 1.6, margin: '0 0 20px' }}>
        {t('rating.high_subtitle')}
      </p>
      <textarea
        value={comment}
        onChange={e => setComment(e.target.value)}
        placeholder={t('rating.high_placeholder')}
        maxLength={300}
        rows={3}
        style={{
          width: '100%', padding: 14,
          background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)',
          borderRadius: 12, color: 'var(--text-primary)', fontSize: 15,
          resize: 'none', outline: 'none', boxSizing: 'border-box',
          fontFamily: 'DM Sans, sans-serif',
        }}
      />
      <p style={{ fontSize: 12, color: 'var(--text-tertiary)', textAlign: 'right', margin: '4px 0 16px' }}>
        {t('rating.optional')}
      </p>
      <motion.button
        onClick={() => onSubmit(comment)}
        whileTap={{ scale: 0.97 }}
        style={{
          width: '100%', padding: 16,
          background: 'linear-gradient(135deg, var(--accent-mint), var(--accent-primary))',
          color: '#fff', border: 'none', borderRadius: 14,
          fontSize: 16, fontFamily: 'Outfit, sans-serif', fontWeight: 600, cursor: 'pointer',
        }}
      >
        {t('rating.submit_share')} ⭐
      </motion.button>
      <button onClick={onSkip} style={{
        width: '100%', marginTop: 10, padding: 12,
        background: 'none', border: 'none', color: 'var(--text-tertiary)',
        fontSize: 14, cursor: 'pointer',
      }}>
        {t('rating.skip_for_now')}
      </button>
    </motion.div>
  );
}
