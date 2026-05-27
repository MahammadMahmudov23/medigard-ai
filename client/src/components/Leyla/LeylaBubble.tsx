import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LeylaAvatar } from './LeylaAvatar';
import { LeylaChat } from './LeylaChat';

export function LeylaBubble() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasNotif, setHasNotif] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  // Show notification badge + tooltip after 3 seconds on first visit
  useEffect(() => {
    const seen = localStorage.getItem('leyla_introduced');
    if (!seen) {
      const t1 = setTimeout(() => {
        setHasNotif(true);
        setShowTooltip(true);
      }, 3000);
      const t2 = setTimeout(() => setShowTooltip(false), 8000);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
  }, []);

  function open() {
    setIsOpen(true);
    setHasNotif(false);
    setShowTooltip(false);
    localStorage.setItem('leyla_introduced', '1');
  }

  return (
    <>
      {/* Floating bubble */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            style={{
              position: 'fixed',
              bottom: 'calc(80px + env(safe-area-inset-bottom, 0px) + 16px)',
              right: 16,
              zIndex: 100,
            }}
          >
            {/* Tooltip */}
            <AnimatePresence>
              {showTooltip && (
                <motion.div
                  initial={{ opacity: 0, x: 10, scale: 0.9 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 10, scale: 0.9 }}
                  style={{
                    position: 'absolute', right: 72, bottom: 8,
                    background: 'var(--bg-elevated)',
                    border: '1px solid rgba(77,208,161,0.3)',
                    borderRadius: 14, padding: '8px 12px',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
                  }}
                >
                  <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent-mint)' }}>👋 Hi! I'm Leyla</p>
                  <p style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 2 }}>Find pharmacies in Baku</p>
                  {/* Arrow */}
                  <div style={{
                    position: 'absolute', right: -7, top: '50%', transform: 'translateY(-50%)',
                    width: 0, height: 0,
                    borderTop: '6px solid transparent',
                    borderBottom: '6px solid transparent',
                    borderLeft: '7px solid var(--bg-elevated)',
                  }} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Notification badge */}
            <AnimatePresence>
              {hasNotif && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  style={{
                    position: 'absolute', top: -4, right: -4, zIndex: 2,
                    width: 20, height: 20, borderRadius: '50%',
                    background: '#FF6B6B',
                    border: '2px solid var(--bg-base)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, color: 'white', fontWeight: 700,
                  }}
                >
                  <motion.span
                    animate={{ scale: [1, 1.3, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                  >
                    1
                  </motion.span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Pulse ring */}
            <motion.div
              style={{
                position: 'absolute', inset: -4, borderRadius: '50%',
                pointerEvents: 'none',
              }}
              animate={{
                boxShadow: [
                  '0 0 0 0 rgba(77,208,161,0.45)',
                  '0 0 0 18px rgba(77,208,161,0)',
                  '0 0 0 0 rgba(77,208,161,0)',
                ],
              }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
            />

            {/* Avatar button — floats */}
            <motion.button
              onClick={open}
              whileTap={{ scale: 0.88 }}
              animate={{ y: [0, -8, 0], rotate: [-2, 2, -2] }}
              transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                width: 64, height: 64, borderRadius: '50%',
                background: 'linear-gradient(135deg, #1a2235, #0A0E1A)',
                border: '2.5px solid rgba(77,208,161,0.45)',
                cursor: 'pointer', overflow: 'hidden',
                boxShadow: '0 8px 32px rgba(0,0,0,0.45), 0 0 24px rgba(77,208,161,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                position: 'relative', zIndex: 1,
              }}
              aria-label="Open Leyla AI Nurse"
            >
              <LeylaAvatar mood="idle" size={64} />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-screen chat */}
      <AnimatePresence>
        {isOpen && <LeylaChat onClose={() => setIsOpen(false)} />}
      </AnimatePresence>
    </>
  );
}
