import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { PINPad } from '../components/PINPad';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { authApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

type Step = 'welcome' | 'name' | 'pin' | 'pin-confirm' | 'dob' | 'emergency';

const STEPS: Step[] = ['welcome', 'name', 'pin', 'pin-confirm', 'dob', 'emergency'];

function ProgressBar({ current }: { current: number; total: number }) {
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {STEPS.slice(1).map((_, i) => (
        <motion.div
          key={i}
          animate={{ background: i < current ? 'var(--accent-primary)' : 'var(--bg-elevated)' }}
          style={{ flex: 1, height: 3, borderRadius: 2 }}
        />
      ))}
    </div>
  );
}

export function SetupPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>('welcome');
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [dob, setDob] = useState('');
  const [emergency, setEmergency] = useState('');
  const [loading, setLoading] = useState(false);

  const stepIndex = STEPS.indexOf(step);

  async function finish() {
    setLoading(true);
    try {
      const res = await authApi.register({
        name, pin,
        date_of_birth: dob || undefined,
        emergency_contact: emergency || undefined,
      });
      setAuth({ id: res.data.userId, name: res.data.name }, res.data.token);
      toast.success('Welcome to MediGuard AI!');
      navigate('/');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } }).response?.data?.error || 'Registration failed';
      toast.error(msg);
      setStep('name');
    } finally {
      setLoading(false);
    }
  }

  function goBack() {
    const prev = STEPS[stepIndex - 1];
    if (prev) setStep(prev);
  }

  const pageVariants = {
    initial: { opacity: 0, x: 30 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -30 },
  };

  return (
    <div style={{
      minHeight: '100svh',
      display: 'flex', flexDirection: 'column',
      padding: '0 24px 40px',
      background: 'var(--bg-base)',
    }}>
      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 20 }}>
        {step !== 'welcome' ? (
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={goBack}
            style={{
              display: 'flex', alignItems: 'center', gap: 4,
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-secondary)', fontSize: 14,
            }}
          >
            <ArrowLeft size={16} />
            {t('common.back')}
          </motion.button>
        ) : <div />}
        <LanguageSwitcher />
      </div>

      {step !== 'welcome' && (
        <div style={{ marginTop: 16, marginBottom: 28 }}>
          <ProgressBar current={stepIndex} total={STEPS.length - 1} />
        </div>
      )}

      <AnimatePresence mode="wait">
        {step === 'welcome' && (
          <motion.div
            key="welcome"
            {...pageVariants}
            style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28, paddingTop: 40 }}
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              style={{ fontSize: 64 }}
            >
              💊
            </motion.div>
            <div style={{ textAlign: 'center' }}>
              <h1 style={{
                fontFamily: 'Outfit, sans-serif', fontSize: 32, fontWeight: 700, marginBottom: 8,
                background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-mint))',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              }}>
                MediGuard AI
              </h1>
              <p style={{ fontSize: 16, color: 'var(--text-secondary)' }}>
                {t('app.tagline')}
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%', maxWidth: 300 }}>
              {[
                { icon: '⏰', text: 'Get reminders for every pill' },
                { icon: '🔬', text: 'Check for drug interactions' },
                { icon: '📷', text: 'Scan prescriptions automatically' },
              ].map(({ icon, text }) => (
                <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 12,
                    background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 18, flexShrink: 0,
                  }}>
                    {icon}
                  </div>
                  <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{text}</p>
                </div>
              ))}
            </div>
            <motion.button
              whileTap={{ scale: 0.97 }}
              className="btn-primary"
              onClick={() => setStep('name')}
              style={{ width: '100%', maxWidth: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              Get Started
              <ArrowRight size={18} />
            </motion.button>
            <button
              onClick={() => navigate('/login')}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--accent-primary)', fontSize: 14,
              }}
            >
              {t('setup.alreadyHave')}
            </button>
          </motion.div>
        )}

        {step === 'name' && (
          <motion.div key="name" {...pageVariants} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 700 }}>
              What's your name?
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text-tertiary)', marginTop: -12 }}>
              This appears on your profile
            </p>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && name.trim() && setStep('pin')}
              placeholder={t('setup.namePlaceholder')}
              className="input-field"
              autoFocus
              style={{ fontSize: 18 }}
            />
            <motion.button
              whileTap={{ scale: 0.97 }}
              className="btn-primary"
              onClick={() => setStep('pin')}
              disabled={!name.trim()}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 'auto' }}
            >
              {t('common.next')}
              <ArrowRight size={18} />
            </motion.button>
          </motion.div>
        )}

        {(step === 'pin' || step === 'pin-confirm') && (
          <motion.div key={step} {...pageVariants} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div>
              <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 700, marginBottom: 6 }}>
                {step === 'pin' ? t('setup.createPin') : t('setup.confirmPin')}
              </h2>
              <p style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>
                Keeps your health data private
              </p>
            </div>
            <PINPad
              label={step === 'pin' ? 'Choose 4 digits' : 'Re-enter PIN to confirm'}
              onComplete={(p) => {
                if (step === 'pin') {
                  setPin(p);
                  setStep('pin-confirm');
                } else {
                  if (p !== pin) {
                    toast.error(t('setup.pinMismatch'));
                    setStep('pin');
                  } else {
                    setStep('dob');
                  }
                }
              }}
            />
          </motion.div>
        )}

        {step === 'dob' && (
          <motion.div key="dob" {...pageVariants} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 700, marginBottom: 6 }}>
                Date of Birth
              </h2>
              <p style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>
                Optional — shown in emergency info
              </p>
            </div>
            <input
              type="date"
              value={dob}
              onChange={e => setDob(e.target.value)}
              className="input-field"
              style={{ colorScheme: 'dark' }}
            />
            <div style={{ display: 'flex', gap: 12, marginTop: 'auto' }}>
              <motion.button
                whileTap={{ scale: 0.97 }}
                className="btn-secondary"
                onClick={() => setStep('emergency')}
              >
                Skip
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                className="btn-primary"
                onClick={() => setStep('emergency')}
              >
                {t('common.next')}
              </motion.button>
            </div>
          </motion.div>
        )}

        {step === 'emergency' && (
          <motion.div key="emergency" {...pageVariants} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 700, marginBottom: 6 }}>
                Emergency Contact
              </h2>
              <p style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>
                Optional — for emergencies
              </p>
            </div>
            <textarea
              value={emergency}
              onChange={e => setEmergency(e.target.value)}
              placeholder="Jane Doe: +1 555-123-4567"
              className="input-field"
              style={{ minHeight: 100, resize: 'none', lineHeight: 1.5 }}
            />
            <div style={{ display: 'flex', gap: 12, marginTop: 'auto' }}>
              <motion.button
                whileTap={{ scale: 0.97 }}
                className="btn-secondary"
                onClick={finish}
                disabled={loading}
              >
                Skip
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                className="btn-primary"
                onClick={finish}
                disabled={loading}
              >
                {loading ? '...' : t('setup.submit')}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
