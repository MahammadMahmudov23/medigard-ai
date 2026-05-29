import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { LeylaAvatar } from './Leyla/LeylaAvatar';
import { feedbackApi } from '../services/api';

interface Props {
  onClose: () => void;
}

function burstConfetti(x: number, y: number) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:9999`;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;
  const particles = Array.from({ length: 60 }, () => ({
    x, y,
    vx: (Math.random()-0.5)*14, vy: (Math.random()-0.5)*14-4,
    color: ['#7C6AF7','#4FC3F7','#34D399','#F59E0B','#FF6B6B'][Math.floor(Math.random()*5)],
    size: Math.random()*5+3, alpha: 1, rot: Math.random()*360, rotV: (Math.random()-0.5)*8,
  }));
  let frame = 0;
  function draw() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    particles.forEach(p => {
      p.x+=p.vx; p.y+=p.vy; p.vy+=0.4; p.alpha-=0.015; p.rot+=p.rotV;
      if (p.alpha<=0) return;
      ctx.save(); ctx.globalAlpha=p.alpha; ctx.fillStyle=p.color;
      ctx.translate(p.x,p.y); ctx.rotate(p.rot*Math.PI/180);
      ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size*0.5);
      ctx.restore();
    });
    if (++frame < 80) requestAnimationFrame(draw); else canvas.remove();
  }
  requestAnimationFrame(draw);
}

export function StoryModal({ onClose }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [story, setStory] = useState('');
  const [canUseAsTestimonial, setCanUseAsTestimonial] = useState(true);
  const [loading, setLoading] = useState(false);

  const isValid = story.trim().length >= 30;

  async function handleSubmit() {
    if (!isValid || loading) return;
    setLoading(true);
    try {
      await feedbackApi.submitStory(name, story, canUseAsTestimonial);
      burstConfetti(window.innerWidth / 2, window.innerHeight * 0.5);
      toast.success(t('story.toast'));
      setTimeout(onClose, 1500);
    } catch {
      toast.error(t('errors.generic'));
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        key="story-backdrop"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 998,
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
        }}
      />
      <motion.div
        key="story-sheet"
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
        onClick={e => e.stopPropagation()}
      >
        {/* Leyla avatar */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: -40 }}>
          <LeylaAvatar mood="happy" size={80} />
        </div>

        <div style={{ textAlign: 'center', padding: '8px 0 20px' }}>
          <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px' }}>
            {t('story.title')}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
            {t('story.subtitle')}
          </p>
        </div>

        {/* Name input */}
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={t('story.name_placeholder')}
          style={{
            width: '100%', padding: '12px 14px',
            background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)',
            borderRadius: 12, color: 'var(--text-primary)', fontSize: 15,
            outline: 'none', boxSizing: 'border-box', marginBottom: 12,
            fontFamily: 'DM Sans, sans-serif',
          }}
        />

        {/* Story textarea */}
        <div style={{ position: 'relative' }}>
          <textarea
            value={story}
            onChange={e => setStory(e.target.value)}
            placeholder={t('story.story_placeholder')}
            maxLength={300}
            rows={5}
            style={{
              width: '100%', padding: 14,
              background: 'var(--bg-surface)',
              border: `1px solid ${isValid ? 'rgba(77,208,161,0.5)' : 'var(--border-subtle)'}`,
              borderRadius: 12, color: 'var(--text-primary)', fontSize: 15,
              resize: 'none', outline: 'none', boxSizing: 'border-box',
              transition: 'border-color 0.2s', fontFamily: 'DM Sans, sans-serif',
            }}
          />
          <span style={{
            position: 'absolute', bottom: 8, right: 12,
            fontSize: 11, color: 'var(--text-tertiary)',
          }}>
            {story.length}/300
          </span>
        </div>
        <p style={{ fontSize: 12, color: isValid ? 'var(--accent-mint)' : 'var(--text-tertiary)', margin: '4px 0 16px' }}>
          {isValid ? '✓' : t('story.chars_hint')}
        </p>

        {/* Testimonial toggle */}
        <motion.button
          onClick={() => setCanUseAsTestimonial(v => !v)}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 12,
            padding: '10px 14px',
            background: canUseAsTestimonial ? 'rgba(77,208,161,0.08)' : 'var(--bg-surface)',
            border: `1px solid ${canUseAsTestimonial ? 'rgba(77,208,161,0.3)' : 'var(--border-subtle)'}`,
            borderRadius: 12, cursor: 'pointer', marginBottom: 16,
            transition: 'all 0.2s',
          }}
          whileTap={{ scale: 0.98 }}
        >
          <span style={{ fontSize: 18 }}>{canUseAsTestimonial ? '✅' : '⬜'}</span>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'left', flex: 1 }}>
            {t('story.testimonial_toggle')}
          </span>
        </motion.button>

        {/* Submit */}
        <motion.button
          onClick={handleSubmit}
          disabled={!isValid || loading}
          whileTap={isValid ? { scale: 0.97 } : {}}
          style={{
            width: '100%', padding: 16,
            background: isValid
              ? 'linear-gradient(135deg, rgba(77,208,161,0.9), rgba(79,195,247,0.9))'
              : 'var(--bg-surface)',
            color: isValid ? '#fff' : 'var(--text-tertiary)',
            border: 'none', borderRadius: 14,
            fontSize: 16, fontFamily: 'Outfit, sans-serif', fontWeight: 600,
            cursor: isValid ? 'pointer' : 'not-allowed', transition: 'all 0.2s',
          }}
        >
          {loading ? '...' : t('story.submit')}
        </motion.button>

        <button
          onClick={onClose}
          style={{
            width: '100%', marginTop: 10, padding: 12,
            background: 'none', border: 'none', color: 'var(--text-tertiary)',
            fontSize: 14, cursor: 'pointer',
          }}
        >
          {t('story.cancel')}
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
