import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Share } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const STORAGE_KEY = 'medigard_install_dismissed';
const DELAY_MS = 30_000;

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isInStandaloneMode() {
  return window.matchMedia('(display-mode: standalone)').matches
    || ('standalone' in navigator && (navigator as { standalone?: boolean }).standalone === true);
}

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isIOSDevice] = useState(isIOS);

  useEffect(() => {
    // Don't show if already installed, dismissed recently, or not on mobile
    if (isInStandaloneMode()) return;
    const dismissed = localStorage.getItem(STORAGE_KEY);
    if (dismissed && Date.now() - parseInt(dismissed) < 7 * 24 * 60 * 60 * 1000) return;

    // Android/Chrome: capture the native install prompt
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);

    // Show banner after 30s
    const timer = setTimeout(() => {
      // Show for Android (has deferredPrompt) OR iOS (manual instructions)
      setShowBanner(true);
    }, DELAY_MS);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      clearTimeout(timer);
    };
  }, []);

  // Hide if no prompt available and not iOS
  if (!showBanner) return null;
  if (!deferredPrompt && !isIOSDevice) return null;

  function dismiss() {
    localStorage.setItem(STORAGE_KEY, Date.now().toString());
    setShowBanner(false);
  }

  async function install() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      localStorage.setItem(STORAGE_KEY, Date.now().toString());
    }
    setShowBanner(false);
    setDeferredPrompt(null);
  }

  return (
    <AnimatePresence>
      {showBanner && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 35 }}
          style={{
            position: 'fixed',
            bottom: 'max(84px, calc(80px + env(safe-area-inset-bottom, 0px)))',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'calc(100% - 32px)',
            maxWidth: 448,
            zIndex: 100,
          }}
        >
          <div style={{
            background: 'linear-gradient(135deg, #1a2235, #1e2d4a)',
            border: '1px solid rgba(124,106,247,0.4)',
            borderRadius: 20,
            padding: '16px 18px',
            boxShadow: '0 8px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(79,195,247,0.1)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 14,
          }}>
            {/* App icon */}
            <img
              src="/icons/icon-192.png"
              alt="MediGuard"
              style={{ width: 52, height: 52, borderRadius: 14, flexShrink: 0 }}
            />

            <div style={{ flex: 1 }}>
              <p style={{
                fontFamily: 'Outfit, sans-serif',
                fontSize: 15, fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: 3,
              }}>
                Install MediGuard AI
              </p>

              {isIOSDevice ? (
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Tap <Share size={12} style={{ display: 'inline', verticalAlign: 'middle' }} /> then
                  {' '}<strong style={{ color: 'var(--text-primary)' }}>Add to Home Screen</strong>{' '}
                  for the full app experience.
                </p>
              ) : (
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Install for offline access, push notifications, and faster loading.
                </p>
              )}

              {!isIOSDevice && (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={install}
                  style={{
                    marginTop: 10,
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '8px 16px',
                    borderRadius: 10,
                    border: 'none',
                    background: 'linear-gradient(135deg, #7C6AF7, #4FC3F7)',
                    color: '#fff',
                    fontSize: 13, fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Download size={14} />
                  Install App
                </motion.button>
              )}
            </div>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={dismiss}
              style={{
                width: 28, height: 28, borderRadius: '50%',
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.1)',
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <X size={14} color="var(--text-tertiary)" />
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
