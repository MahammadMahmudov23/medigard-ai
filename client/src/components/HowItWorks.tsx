import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { X, ChevronDown, PlusCircle, CheckCircle2, MessageCircle } from 'lucide-react';

interface HowItWorksProps {
  onClose: () => void;
}

const SECTIONS = [
  { key: 'section1', icon: PlusCircle, color: '#7C6AF7' },
  { key: 'section2', icon: CheckCircle2, color: '#34D399' },
  { key: 'section3', icon: MessageCircle, color: '#F59E0B' },
] as const;

export function HowItWorks({ onClose }: HowItWorksProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<string | null>('section1');

  function toggle(key: string) {
    setOpen(prev => prev === key ? null : key);
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        backdropFilter: 'blur(4px)',
      }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 400, damping: 40 }}
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--bg-base)',
          borderRadius: '24px 24px 0 0',
          width: '100%',
          maxWidth: 480,
          padding: '0 0 max(24px, env(safe-area-inset-bottom, 24px))',
          maxHeight: '85svh',
          overflowY: 'auto',
        }}
      >
        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 12, paddingBottom: 4 }}>
          <div style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--border-subtle)' }} />
        </div>

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px 20px',
          borderBottom: '1px solid var(--border-subtle)',
        }}>
          <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 20, fontWeight: 700 }}>
            {t('guide.title')}
          </h2>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            style={{
              width: 36, height: 36, borderRadius: '50%',
              background: 'var(--bg-elevated)', border: 'none',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-secondary)',
            }}
          >
            <X size={18} />
          </motion.button>
        </div>

        {/* Sections */}
        <div style={{ padding: '12px 0' }}>
          {SECTIONS.map(({ key, icon: Icon, color }) => (
            <div key={key} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <motion.button
                whileTap={{ scale: 0.99 }}
                onClick={() => toggle(key)}
                style={{
                  width: '100%', padding: '16px 20px',
                  background: 'none', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left',
                }}
              >
                <div style={{
                  width: 40, height: 40, borderRadius: 12, flexShrink: 0,
                  background: `${color}18`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon size={20} style={{ color }} />
                </div>
                <span style={{
                  flex: 1, fontSize: 15, fontWeight: 600,
                  color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif',
                }}>
                  {t(`guide.${key}.title`)}
                </span>
                <motion.div
                  animate={{ rotate: open === key ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronDown size={18} style={{ color: 'var(--text-tertiary)' }} />
                </motion.div>
              </motion.button>

              <AnimatePresence>
                {open === key && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    style={{ overflow: 'hidden' }}
                  >
                    <div style={{
                      padding: '0 20px 20px 74px',
                      borderLeft: `3px solid ${color}`,
                      marginLeft: 20,
                      marginBottom: 4,
                    }}>
                      <p style={{
                        fontSize: 14, color: 'var(--text-secondary)',
                        lineHeight: 1.65,
                      }}>
                        {t(`guide.${key}.body`)}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
