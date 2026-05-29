import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { PINPad } from '../components/PINPad';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { authApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

type Tab = 'signin' | 'signup';
type SignUpStep = 'name' | 'pin' | 'pin-confirm' | 'dob' | 'emergency';

const SIGN_UP_STEPS: SignUpStep[] = ['name', 'pin', 'pin-confirm', 'dob', 'emergency'];

const slide = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
  transition: { duration: 0.22 },
};

const shake = {
  animate: { x: [0, -10, 10, -8, 8, -4, 4, 0] },
  transition: { duration: 0.45 },
};

export function AuthPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const { t } = useTranslation();

  const [tab, setTab] = useState<Tab>('signin');

  // Sign-in state — single screen with name + password
  const [siName, setSiName] = useState('');
  const [siPassword, setSiPassword] = useState('');
  const [siShowPw, setSiShowPw] = useState(false);
  const [siLoading, setSiLoading] = useState(false);
  const [siError, setSiError] = useState(false);
  const [siShake, setSiShake] = useState(0);
  const pwRef = useRef<HTMLInputElement>(null);

  // Keep the old siShowPin var unused but harmless — Sign Up still needs none of it
  const siShowPin = false;

  // Sign-up state
  const [suStep, setSuStep] = useState<SignUpStep>('name');
  const [suName, setSuName] = useState('');
  const [suPin, setSuPin] = useState('');
  const [suDob, setSuDob] = useState('');
  const [suEmergency, setSuEmergency] = useState('');
  const [suLoading, setSuLoading] = useState(false);

  // Default tab: sign-up if no users exist yet
  useEffect(() => {
    authApi.hasUsers()
      .then(res => setTab(res.data.hasUsers ? 'signin' : 'signup'))
      .catch(() => setTab('signin'));
  }, []);

  async function handleSignIn() {
    if (!siName.trim() || !siPassword.trim() || siLoading) return;
    setSiLoading(true);
    setSiError(false);
    try {
      const res = await authApi.login({ name: siName, pin: siPassword });
      setAuth(res.data.user, res.data.token);
      navigate('/');
    } catch {
      setSiError(true);
      setSiShake(k => k + 1);
      toast.error(t('auth.wrongPin'));
    } finally {
      setSiLoading(false);
    }
  }

  async function handleSignUp() {
    setSuLoading(true);
    try {
      const res = await authApi.register({
        name: suName,
        pin: suPin,
        date_of_birth: suDob || undefined,
        emergency_contact: suEmergency || undefined,
      });
      setAuth({ id: res.data.userId, name: res.data.name }, res.data.token);
      localStorage.removeItem('qaygi_onboarding_done');
      navigate('/onboarding');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } }).response?.data?.error || 'Registration failed';
      toast.error(msg);
      setSuStep('name');
    } finally {
      setSuLoading(false);
    }
  }

  function suBack() {
    const idx = SIGN_UP_STEPS.indexOf(suStep);
    if (idx > 0) setSuStep(SIGN_UP_STEPS[idx - 1]);
  }

  const suStepIndex = SIGN_UP_STEPS.indexOf(suStep);

  return (
    <div style={{
      minHeight: '100svh',
      display: 'flex',
      flexDirection: 'column',
      padding: '0 24px 40px',
      background: 'var(--bg-base)',
      maxWidth: 480,
      margin: '0 auto',
      width: '100%',
    }}>
      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 20, minHeight: 52 }}>
        {tab === 'signup' && suStep !== 'name' ? (
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={suBack}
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

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ textAlign: 'center', paddingTop: 20, paddingBottom: 28 }}
      >
        <motion.div
          animate={{ rotate: [0, -5, 5, 0] }}
          transition={{ delay: 0.4, duration: 0.6 }}
          style={{ fontSize: 44, marginBottom: 10 }}
        >
          💊
        </motion.div>
        <h1 style={{
          fontFamily: 'Outfit, sans-serif',
          fontSize: 26, fontWeight: 700,
          background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-mint))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}>
          Qayğı
        </h1>
        <p style={{ fontSize: 13, color: 'var(--text-tertiary)', marginTop: 4 }}>
          {t('app.tagline')}
        </p>
      </motion.div>

      {/* Tab switcher */}
      <div style={{
        display: 'flex',
        background: 'var(--bg-surface)',
        borderRadius: 16,
        padding: 4,
        marginBottom: 28,
        position: 'relative',
      }}>
        {(['signin', 'signup'] as Tab[]).map(t2 => (
          <motion.button
            key={t2}
            onClick={() => { setTab(t2); setSiShowPin(false); setSuStep('name'); }}
            style={{
              flex: 1, padding: '10px 0', borderRadius: 12,
              border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600,
              fontFamily: 'Outfit, sans-serif',
              position: 'relative', zIndex: 1,
              background: 'none',
              color: tab === t2 ? 'var(--text-primary)' : 'var(--text-tertiary)',
              transition: 'color 0.2s',
            }}
          >
            {t2 === 'signin' ? t('auth.signIn') : t('auth.signUp')}
            {tab === t2 && (
              <motion.div
                layoutId="tab-bg"
                style={{
                  position: 'absolute', inset: 0, borderRadius: 12,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  zIndex: -1,
                }}
                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              />
            )}
          </motion.button>
        ))}
      </div>

      {/* Content area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <AnimatePresence mode="wait">
          {tab === 'signin' ? (
            <motion.div key="signin" {...slide} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <motion.div
                key={siShake}
                {...(siShake > 0 ? shake : {})}
                style={{ display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}
              >
                <div style={{ marginBottom: 4 }}>
                  <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
                    {t('auth.welcomeBack')}
                  </h2>
                  <p style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>
                    {t('auth.signIn')}
                  </p>
                </div>

                {/* Name */}
                <input
                  type="text"
                  value={siName}
                  onChange={e => { setSiName(e.target.value); setSiError(false); }}
                  onKeyDown={e => e.key === 'Enter' && siName.trim() && pwRef.current?.focus()}
                  placeholder={t('auth.namePlaceholder')}
                  className="input-field"
                  autoFocus
                  autoComplete="name"
                  style={{ fontSize: 18 }}
                />

                {/* Password with show/hide */}
                <div style={{ position: 'relative' }}>
                  <input
                    ref={pwRef}
                    type={siShowPw ? 'text' : 'password'}
                    value={siPassword}
                    onChange={e => { setSiPassword(e.target.value); setSiError(false); }}
                    onKeyDown={e => e.key === 'Enter' && handleSignIn()}
                    placeholder={t('auth.passwordPlaceholder')}
                    className="input-field"
                    autoComplete="current-password"
                    style={{
                      fontSize: 18,
                      paddingRight: 52,
                      borderColor: siError ? 'var(--accent-coral)' : undefined,
                      boxShadow: siError ? '0 0 0 2px rgba(255,107,107,0.25)' : undefined,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setSiShowPw(v => !v)}
                    style={{
                      position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', cursor: 'pointer', padding: 4,
                      color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center',
                    }}
                    tabIndex={-1}
                  >
                    {siShowPw ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {siError && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{ fontSize: 13, color: 'var(--accent-coral)', margin: '-4px 0 0', paddingLeft: 4 }}
                  >
                    {t('auth.wrongPin')}
                  </motion.p>
                )}

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  className="btn-primary"
                  onClick={handleSignIn}
                  disabled={!siName.trim() || !siPassword.trim() || siLoading}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 }}
                >
                  {siLoading ? t('common.loading') : t('auth.signIn')}
                  {!siLoading && <ArrowRight size={18} />}
                </motion.button>
              </motion.div>
            </motion.div>
          ) : (
            <motion.div key="signup" {...slide} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              {/* Progress dots */}
              <div style={{ display: 'flex', gap: 6, marginBottom: 24, justifyContent: 'center' }}>
                {SIGN_UP_STEPS.map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{
                      width: i === suStepIndex ? 20 : 6,
                      background: i <= suStepIndex ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                    }}
                    style={{ height: 6, borderRadius: 3 }}
                    transition={{ duration: 0.3 }}
                  />
                ))}
              </div>

              <AnimatePresence mode="wait">
                {suStep === 'name' && (
                  <motion.div key="su-name" {...slide} style={{ display: 'flex', flexDirection: 'column', gap: 20, flex: 1 }}>
                    <div>
                      <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
                        {t('auth.createAccount')}
                      </h2>
                      <p style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>
                        {t('auth.namePlaceholder')}
                      </p>
                    </div>
                    <input
                      type="text"
                      value={suName}
                      onChange={e => setSuName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && suName.trim() && setSuStep('pin')}
                      placeholder={t('auth.namePlaceholder')}
                      className="input-field"
                      autoFocus
                      autoComplete="name"
                      style={{ fontSize: 18 }}
                    />
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      className="btn-primary"
                      onClick={() => setSuStep('pin')}
                      disabled={!suName.trim()}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                    >
                      {t('common.next')}
                      <ArrowRight size={18} />
                    </motion.button>
                  </motion.div>
                )}

                {(suStep === 'pin' || suStep === 'pin-confirm') && (
                  <motion.div key={suStep} {...slide} style={{ display: 'flex', flexDirection: 'column', gap: 24, flex: 1 }}>
                    <div>
                      <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
                        {suStep === 'pin' ? t('auth.createPin') : t('auth.confirmPin')}
                      </h2>
                      <p style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>
                        {t('auth.pinHint')}
                      </p>
                    </div>
                    <PINPad
                      label={suStep === 'pin' ? t('auth.createPin') : t('auth.confirmPin')}
                      onComplete={(p) => {
                        if (suStep === 'pin') {
                          setSuPin(p);
                          setSuStep('pin-confirm');
                        } else {
                          if (p !== suPin) {
                            toast.error(t('auth.pinMismatch'));
                            setSuStep('pin');
                            setSuPin('');
                          } else {
                            setSuStep('dob');
                          }
                        }
                      }}
                    />
                  </motion.div>
                )}

                {suStep === 'dob' && (
                  <motion.div key="su-dob" {...slide} style={{ display: 'flex', flexDirection: 'column', gap: 20, flex: 1 }}>
                    <div>
                      <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
                        {t('auth.dobLabel')}
                      </h2>
                      <p style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>{t('auth.dobHint')}</p>
                    </div>
                    <input
                      type="date"
                      value={suDob}
                      onChange={e => setSuDob(e.target.value)}
                      className="input-field"
                      style={{ colorScheme: 'dark' }}
                    />
                    <div style={{ display: 'flex', gap: 12, marginTop: 'auto' }}>
                      <motion.button whileTap={{ scale: 0.97 }} className="btn-secondary" onClick={() => setSuStep('emergency')}>
                        {t('auth.skip')}
                      </motion.button>
                      <motion.button whileTap={{ scale: 0.97 }} className="btn-primary" onClick={() => setSuStep('emergency')}
                        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                        {t('common.next')} <ArrowRight size={16} />
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {suStep === 'emergency' && (
                  <motion.div key="su-emergency" {...slide} style={{ display: 'flex', flexDirection: 'column', gap: 20, flex: 1 }}>
                    <div>
                      <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
                        {t('auth.emergencyLabel')}
                      </h2>
                      <p style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>{t('auth.emergencyHint')}</p>
                    </div>
                    <textarea
                      value={suEmergency}
                      onChange={e => setSuEmergency(e.target.value)}
                      placeholder="Jane Doe: +994 55 123-45-67"
                      className="input-field"
                      style={{ minHeight: 90, resize: 'none', lineHeight: 1.5 }}
                    />
                    <div style={{ display: 'flex', gap: 12, marginTop: 'auto' }}>
                      <motion.button whileTap={{ scale: 0.97 }} className="btn-secondary" onClick={handleSignUp} disabled={suLoading}>
                        {t('auth.skip')}
                      </motion.button>
                      <motion.button whileTap={{ scale: 0.97 }} className="btn-primary" onClick={handleSignUp} disabled={suLoading}
                        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                        {suLoading ? t('auth.registering') : t('common.done')}
                        {!suLoading && <ArrowRight size={16} />}
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
