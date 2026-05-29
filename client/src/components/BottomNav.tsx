import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Home, Pill, Zap, BarChart2, Settings } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', key: 'home', Icon: Home, end: true },
  { to: '/medications', key: 'medications', Icon: Pill, end: false },
  { to: '/interactions', key: 'interactions', Icon: Zap, end: false },
  { to: '/analytics', key: 'analytics', Icon: BarChart2, end: false },
  { to: '/settings', key: 'settings', Icon: Settings, end: false },
];

export function BottomNav() {
  const { t } = useTranslation();
  const location = useLocation();

  return (
    <nav
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        maxWidth: 480,
        margin: '0 auto',
        zIndex: 50,
        background: 'rgba(10,14,26,0.92)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderTop: '1px solid var(--border-subtle)',
        // Home indicator (Dynamic Island bottom safe area)
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <div style={{ display: 'flex', height: 64 }}>
        {NAV_ITEMS.map(({ to, key, Icon, end }) => {
          const isActive = end
            ? location.pathname === to
            : location.pathname.startsWith(to);

          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, textDecoration: 'none', position: 'relative' }}
            >
              <AnimatePresence>
                {isActive && (
                  <motion.div
                    layoutId="nav-pill"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    style={{
                      position: 'absolute',
                      top: 8,
                      width: 44,
                      height: 28,
                      borderRadius: 'var(--radius-pill)',
                      background: 'rgba(79,195,247,0.15)',
                      border: '1px solid rgba(79,195,247,0.25)',
                    }}
                  />
                )}
              </AnimatePresence>

              <motion.div
                animate={{
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-tertiary)',
                  scale: isActive ? 1.1 : 1,
                }}
                transition={{ duration: 0.15 }}
                style={{ position: 'relative', zIndex: 1, lineHeight: 1 }}
              >
                <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
              </motion.div>

              <motion.span
                animate={{
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-tertiary)',
                  fontWeight: isActive ? 600 : 400,
                }}
                style={{ fontSize: 10, letterSpacing: '0.02em', position: 'relative', zIndex: 1 }}
              >
                {t(`nav.${key}`)}
              </motion.span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
