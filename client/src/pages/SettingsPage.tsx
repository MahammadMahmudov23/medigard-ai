import { useState, type ElementType, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  User, Eye, Globe, Shield, Info, Bot, BookOpen, Share2, Star, MessageSquare,
  LogOut, ChevronRight, ChevronDown, ArrowLeft, Trash2, Heart,
} from 'lucide-react';
import { authApi, feedbackApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { PINPad } from '../components/PINPad';
import { HowItWorks } from '../components/HowItWorks';
import { RatingModal } from '../components/RatingModal';
import { StoryModal } from '../components/StoryModal';
import toast from 'react-hot-toast';

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <motion.button
      onClick={onToggle}
      animate={{ backgroundColor: on ? 'var(--accent-primary)' : 'var(--bg-elevated)' }}
      transition={{ duration: 0.2 }}
      style={{
        position: 'relative',
        width: 48, height: 26,
        borderRadius: 13,
        border: `1px solid ${on ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
        cursor: 'pointer',
        flexShrink: 0,
      }}
      aria-pressed={on}
    >
      <motion.span
        animate={{ x: on ? 23 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        style={{
          position: 'absolute', top: 2,
          width: 20, height: 20, borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
        }}
      />
    </motion.button>
  );
}

function Section({ icon: Icon, title, children, defaultOpen = true }: {
  icon: ElementType;
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div style={{
      background: 'var(--bg-surface)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 20,
      overflow: 'hidden',
    }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: '100%', textAlign: 'left',
          padding: '16px 20px',
          display: 'flex', alignItems: 'center', gap: 12,
          background: 'none', border: 'none', cursor: 'pointer',
        }}
      >
        <div style={{
          width: 34, height: 34, borderRadius: 10,
          background: 'var(--bg-elevated)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Icon size={16} color="var(--text-secondary)" />
        </div>
        <span style={{ flex: 1, fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{title}</span>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown size={16} color="var(--text-tertiary)" />
        </motion.div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{
              padding: '0 20px 20px',
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: 16,
            }}>
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Row({ label, sublabel, right }: { label: string; sublabel?: string; right: ReactNode }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: 12, paddingBottom: 14,
    }}>
      <div>
        <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{label}</p>
        {sublabel && <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>{sublabel}</p>}
      </div>
      {right}
    </div>
  );
}

function ProfileFieldRow({ field, label, placeholder }: { field: 'blood_type' | 'allergies'; label: string; placeholder: string }) {
  const { user } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const currentValue = (user as unknown as Record<string, string>)?.[field];

  async function save() {
    try {
      const { authApi: api } = await import('../services/api');
      await api.updateProfile({ [field]: value });
      // optimistic update to store
      const store = await import('../store/authStore');
      const s = store.useAuthStore.getState();
      s.setAuth({ ...(s.user as object), [field]: value } as Parameters<typeof s.setAuth>[0], s.token!);
      setEditing(false);
    } catch { /* silent */ }
  }

  return (
    <div style={{ paddingBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{label}</p>
        {!editing && (
          <button onClick={() => { setValue(currentValue || ''); setEditing(true); }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: 'var(--accent-primary)', fontWeight: 600 }}>
            {currentValue ? 'Edit' : '+ Add'}
          </button>
        )}
      </div>
      {editing ? (
        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
          <input value={value} onChange={e => setValue(e.target.value)} placeholder={placeholder} className="input-field" style={{ flex: 1, fontSize: 14, padding: '8px 12px' }} autoFocus />
          <button onClick={save} style={{ padding: '8px 14px', borderRadius: 10, border: 'none', background: 'var(--accent-primary)', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Save</button>
          <button onClick={() => setEditing(false)} style={{ padding: '8px 10px', borderRadius: 10, border: '1px solid var(--border-subtle)', background: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', fontSize: 13 }}>✕</button>
        </div>
      ) : currentValue ? (
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{currentValue}</p>
      ) : (
        <p style={{ fontSize: 13, color: 'var(--text-tertiary)', marginTop: 2 }}>{placeholder}</p>
      )}
    </div>
  );
}

export function SettingsPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, clearAuth, isLargeText, isHighContrast, toggleLargeText, toggleHighContrast } = useAuthStore();
  const [pinStep, setPinStep] = useState<'idle' | 'current' | 'new'>('idle');
  const [currentPin, setCurrentPin] = useState('');
  const [leylaEnabled, setLeylaEnabled] = useState(() => localStorage.getItem('leyla_enabled') !== 'false');
  const [leylaProactive, setLeylaProactive] = useState(() => localStorage.getItem('leyla_proactive') !== 'false');
  const [showGuide, setShowGuide] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [showStory, setShowStory] = useState(false);

  function handleShare() {
    const { i18n } = { i18n: { language: localStorage.getItem('i18nextLng') || 'en' } };
    const shareTexts: Record<string, string> = {
      en: `I use Qayğı to never miss my medications. It has an AI nurse Leyla who finds pharmacies in Baku! Try it free 👇 ${window.location.origin}`,
      ru: `Я использую Qayğı чтобы не забывать таблетки. AI медсестра Лейла находит аптеки в Баку! Попробуй бесплатно 👇 ${window.location.origin}`,
      az: `Dərmanlarımı unutmamaq üçün Qayğı istifadə edirəm. Leyla adlı AI tibb bacısı Bakıda apteklər tapır! Pulsuz sınayın 👇 ${window.location.origin}`,
    };
    const text = shareTexts[i18n.language] || shareTexts.en;
    feedbackApi.logEvent('app_shared', { trigger: 'settings' });
    if (navigator.share) {
      navigator.share({ title: 'Qayğı', text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text).then(() => toast.success('Link copied!')).catch(() => {});
    }
  }

  const changePinMutation = useMutation({
    mutationFn: ({ current_pin, new_pin }: { current_pin: string; new_pin: string }) =>
      authApi.updateProfile({ current_pin, new_pin }),
    onSuccess: () => {
      toast.success('PIN changed');
      setPinStep('idle');
      setCurrentPin('');
    },
    onError: () => toast.error('Failed — check current PIN'),
  });

  if (pinStep !== 'idle') {
    return (
      <div style={{ padding: 24, minHeight: '100svh', display: 'flex', flexDirection: 'column' }}>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setPinStep(pinStep === 'new' ? 'current' : 'idle')}
          style={{
            alignSelf: 'flex-start',
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-secondary)', fontSize: 14, marginBottom: 32,
          }}
        >
          <ArrowLeft size={16} />
          {t('common.cancel')}
        </motion.button>
        <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 700, marginBottom: 32, textAlign: 'center' }}>
          {pinStep === 'current' ? 'Current PIN' : 'New PIN'}
        </h2>
        <PINPad
          label={pinStep === 'current' ? 'Enter your current PIN' : 'Choose a new 4-digit PIN'}
          onComplete={(pin) => {
            if (pinStep === 'current') {
              setCurrentPin(pin);
              setPinStep('new');
            } else {
              changePinMutation.mutate({ current_pin: currentPin, new_pin: pin });
            }
          }}
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100svh', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{
        padding: '20px 24px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-subtle)',
      }}>
        <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 700 }}>
          {t('settings.title')}
        </h1>
      </div>

      <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Profile */}
        <Section icon={User} title={t('settings.profile')}>
          <Row
            label={t('login.nameLabel')}
            right={<span style={{ fontSize: 14, color: 'var(--text-secondary)', fontWeight: 500 }}>{user?.name}</span>}
          />
          {(user as unknown as { date_of_birth?: string })?.date_of_birth && (
            <Row
              label="Date of Birth"
              right={<span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{(user as unknown as { date_of_birth: string }).date_of_birth}</span>}
            />
          )}
          <ProfileFieldRow field="blood_type" label="Blood Type" placeholder="e.g. A+" />
          <ProfileFieldRow field="allergies" label="Allergies" placeholder="e.g. Penicillin, Aspirin" />
        </Section>

        {/* Language */}
        <Section icon={Globe} title={t('settings.language')}>
          <div style={{ paddingBottom: 4 }}>
            <LanguageSwitcher />
          </div>
        </Section>

        {/* Accessibility */}
        <Section icon={Eye} title={t('settings.accessibility')}>
          <Row
            label={t('settings.largeText')}
            sublabel="Increase text size by 20%"
            right={<Toggle on={!!isLargeText} onToggle={toggleLargeText} />}
          />
          <Row
            label={t('settings.highContrast')}
            sublabel="Stronger borders and text"
            right={<Toggle on={!!isHighContrast} onToggle={toggleHighContrast} />}
          />
        </Section>

        {/* Security */}
        <Section icon={Shield} title={t('settings.security')}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setPinStep('current')}
            style={{
              width: '100%',
              padding: '12px 16px',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 14,
              cursor: 'pointer',
            }}
          >
            <span style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 500 }}>Change PIN</span>
            <ChevronRight size={16} color="var(--text-tertiary)" />
          </motion.button>
        </Section>

        {/* Emergency */}
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate('/emergency')}
          style={{
            width: '100%', textAlign: 'left',
            padding: '16px 20px',
            background: 'rgba(255,107,107,0.08)',
            border: '1px solid rgba(255,107,107,0.25)',
            borderRadius: 20,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 20 }}>🆘</span>
            <div>
              <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--accent-coral)' }}>
                {t('emergency.title')}
              </p>
              <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>
                Quick access for emergencies
              </p>
            </div>
          </div>
          <ChevronRight size={16} color="var(--accent-coral)" />
        </motion.button>

        {/* Leyla AI */}
        <Section icon={Bot} title="Leyla AI" defaultOpen={false}>
          <Row
            label="Enable Leyla"
            sublabel="AI nurse floating on every screen"
            right={
              <Toggle
                on={leylaEnabled}
                onToggle={() => {
                  const next = !leylaEnabled;
                  setLeylaEnabled(next);
                  localStorage.setItem('leyla_enabled', String(next));
                }}
              />
            }
          />
          <Row
            label="Proactive reminders"
            sublabel="Leyla notifies before doses"
            right={
              <Toggle
                on={leylaProactive}
                onToggle={() => {
                  const next = !leylaProactive;
                  setLeylaProactive(next);
                  localStorage.setItem('leyla_proactive', String(next));
                }}
              />
            }
          />
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              localStorage.removeItem('leyla_introduced');
              toast.success('Chat history cleared');
            }}
            style={{
              width: '100%', padding: '10px 14px',
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'rgba(255,107,107,0.08)',
              border: '1px solid rgba(255,107,107,0.2)',
              borderRadius: 12, cursor: 'pointer',
              color: 'var(--accent-coral)', fontSize: 13, fontWeight: 500,
            }}
          >
            <Trash2 size={14} />
            Clear chat history
          </motion.button>
        </Section>

        {/* Guide */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setShowGuide(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: 14,
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 18, padding: '16px 18px',
            cursor: 'pointer', width: '100%', textAlign: 'left',
          }}
        >
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: 'rgba(124,106,247,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <BookOpen size={18} color="#9D8EF5" />
          </div>
          <span style={{ flex: 1, fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
            {t('settings.guide')}
          </span>
          <ChevronRight size={16} style={{ color: 'var(--text-tertiary)' }} />
        </motion.button>

        {/* Health Features */}
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 20, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,107,107,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Heart size={16} color="#FF6B6B" />
            </div>
            <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Health Features</span>
          </div>
          {([
            { icon: '🆘', bg: 'rgba(255,107,107,0.12)', label: 'Emergency Medical Card', sub: 'Share all medications + contacts', onClick: () => navigate('/emergency-card') },
            { icon: '👨‍👩‍👧', bg: 'rgba(79,195,247,0.12)', label: 'Care Partners', sub: 'Let family monitor your adherence', onClick: () => navigate('/care-partners') },
          ] as Array<{ icon: string; bg: string; label: string; sub: string; onClick: () => void }>).map((item, i, arr) => (
            <motion.button key={item.label} whileTap={{ scale: 0.98 }} onClick={item.onClick}
              style={{ width: '100%', textAlign: 'left', padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 14, background: 'none', border: 'none', cursor: 'pointer', borderBottom: i < arr.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: item.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>{item.icon}</div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{item.label}</p>
                <p style={{ fontSize: 12, color: 'var(--text-tertiary)', margin: '2px 0 0' }}>{item.sub}</p>
              </div>
              <ChevronRight size={16} color="var(--text-tertiary)" />
            </motion.button>
          ))}
        </div>

        {/* Share Experience */}
        <div style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 20, overflow: 'hidden',
        }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,183,77,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Star size={16} color="#FFB74D" />
            </div>
            <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{t('settings.share_experience')}</span>
          </div>
          {([
            { icon: '⭐', bg: 'rgba(255,183,77,0.12)', label: t('settings.rate_title'), sub: t('settings.rate_subtitle'), onClick: () => setShowRating(true) },
            { icon: '💬', bg: 'rgba(77,208,161,0.12)', label: t('settings.story_title'), sub: t('settings.story_subtitle'), onClick: () => setShowStory(true) },
            { icon: '📤', bg: 'rgba(79,195,247,0.12)', label: t('settings.share_title'), sub: t('settings.share_subtitle'), onClick: handleShare },
          ] as Array<{ icon: string; bg: string; label: string; sub: string; onClick: () => void }>).map((item, i, arr) => (
            <motion.button
              key={item.label}
              whileTap={{ scale: 0.98 }}
              onClick={item.onClick}
              style={{
                width: '100%', textAlign: 'left', padding: '14px 20px',
                display: 'flex', alignItems: 'center', gap: 14,
                background: 'none', border: 'none', cursor: 'pointer',
                borderBottom: i < arr.length - 1 ? '1px solid var(--border-subtle)' : 'none',
              }}
            >
              <div style={{ width: 40, height: 40, borderRadius: 12, background: item.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>
                {item.icon}
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{item.label}</p>
                <p style={{ fontSize: 12, color: 'var(--text-tertiary)', margin: '2px 0 0' }}>{item.sub}</p>
              </div>
              <ChevronRight size={16} color="var(--text-tertiary)" />
            </motion.button>
          ))}
        </div>

        {/* About */}
        <Section icon={Info} title={t('settings.about')} defaultOpen={false}>
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <p style={{ fontSize: 28, marginBottom: 8 }}>💊</p>
            <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>Qayğı</p>
            <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 4 }}>Version 1.0.0</p>
            <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>AI-powered medication management</p>
          </div>
        </Section>

        {/* Logout */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          className="btn-danger"
          onClick={() => {
            if (window.confirm(t('settings.logoutConfirm'))) {
              clearAuth();
              navigate('/login');
            }
          }}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          <LogOut size={16} />
          {t('settings.logout')}
        </motion.button>
      </div>

      <AnimatePresence>
        {showGuide && <HowItWorks onClose={() => setShowGuide(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {showRating && <RatingModal trigger="settings" onClose={() => setShowRating(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {showStory && <StoryModal onClose={() => setShowStory(false)} />}
      </AnimatePresence>
    </div>
  );
}
