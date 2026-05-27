import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

const LANGS = [
  { code: 'en', flag: '🇬🇧', label: 'EN' },
  { code: 'ru', flag: '🇷🇺', label: 'RU' },
  { code: 'az', flag: '🇦🇿', label: 'AZ' },
];

export function LanguageSwitcher() {
  const { i18n } = useTranslation();

  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      {LANGS.map(({ code, flag, label }) => {
        const active = i18n.language === code;
        return (
          <motion.button
            key={code}
            onClick={() => i18n.changeLanguage(code)}
            whileTap={{ scale: 0.88 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '6px 10px',
              borderRadius: 'var(--radius-pill)',
              border: active
                ? '1px solid var(--border-active)'
                : '1px solid var(--border-subtle)',
              background: active
                ? 'rgba(79,195,247,0.12)'
                : 'var(--bg-elevated)',
              color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              letterSpacing: '0.03em',
            }}
            aria-pressed={active}
            aria-label={`Switch to ${label}`}
          >
            <span style={{ fontSize: 14 }}>{flag}</span>
            <span>{label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
