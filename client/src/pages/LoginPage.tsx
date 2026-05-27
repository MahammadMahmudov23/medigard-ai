import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { PINPad } from '../components/PINPad';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { authApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

export function LoginPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pinError, setPinError] = useState(false);

  async function handlePin(pin: string) {
    setLoading(true);
    setPinError(false);
    try {
      const res = await authApi.login({ name, pin });
      const { token, user } = res.data;
      setAuth(user, token);
      navigate('/');
    } catch {
      setPinError(true);
      toast.error(t('errors.wrongPin'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100svh',
      display: 'flex', flexDirection: 'column',
      padding: '0 24px',
      background: 'var(--bg-base)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 20 }}>
        <LanguageSwitcher />
      </div>

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ textAlign: 'center', paddingTop: 40, paddingBottom: 40 }}
      >
        <motion.div
          animate={{ rotate: [0, -5, 5, 0] }}
          transition={{ delay: 0.5, duration: 0.5 }}
          style={{ fontSize: 52, marginBottom: 12 }}
        >
          💊
        </motion.div>
        <h1 style={{
          fontFamily: 'Outfit, sans-serif',
          fontSize: 28, fontWeight: 700,
          background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-mint))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}>
          MediGuard AI
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-tertiary)', marginTop: 6 }}>
          {t('app.tagline')}
        </p>
      </motion.div>

      <AnimatePresence mode="wait">
        {!showPin ? (
          <motion.div
            key="name"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
          >
            <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700 }}>
              {t('login.welcome')}
            </h2>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && name.trim() && setShowPin(true)}
              placeholder={t('login.namePlaceholder')}
              className="input-field"
              autoFocus
              autoComplete="name"
              style={{ fontSize: 18 }}
            />
            <motion.button
              whileTap={{ scale: 0.97 }}
              className="btn-primary"
              onClick={() => setShowPin(true)}
              disabled={!name.trim()}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              {t('login.continue')}
              <ArrowRight size={18} />
            </motion.button>
            <button
              onClick={() => navigate('/setup')}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--accent-primary)', fontSize: 14, textDecoration: 'underline',
                textUnderlineOffset: 3,
              }}
            >
              {t('login.newUser')}
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="pin"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowPin(false)}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--text-secondary)', fontSize: 20, lineHeight: 1,
                }}
              >
                ←
              </motion.button>
              <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700 }}>
                {t('login.enterPin')}, {name}
              </h2>
            </div>
            <PINPad
              label={t('login.pinHint')}
              onComplete={handlePin}
              error={pinError}
            />
            {loading && (
              <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-tertiary)' }}>
                {t('common.loading')}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
