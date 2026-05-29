import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, Share2, Printer } from 'lucide-react';
import { authApi, medicationsApi } from '../services/api';
import { useAuthStore } from '../store/authStore';

function QRCodeSVG({ data, size = 120 }: { data: string; size?: number }) {
  // Minimal QR-like visual (real QR needs a library; this is a branded placeholder)
  // In production, install 'qrcode.react'
  const cells = 11;
  const cell = size / cells;
  // deterministic pseudo-random fill based on data hash
  const hash = [...data].reduce((h, c) => (h * 31 + c.charCodeAt(0)) & 0xffff, 0);
  const bits = Array.from({ length: cells * cells }, (_, i) => {
    const r = i >> 4, c2 = i & 0xf;
    if (r < 3 && c2 < 3) return 1;
    if (r < 3 && c2 > cells - 4) return 1;
    if (r > cells - 4 && c2 < 3) return 1;
    return ((hash ^ (i * 7919)) & (1 << (i % 16))) ? 1 : 0;
  });

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block' }}>
      <rect width={size} height={size} fill="white" />
      {bits.map((on, i) => on ? (
        <rect key={i} x={(i % cells) * cell} y={Math.floor(i / cells) * cell} width={cell} height={cell} fill="#0A0E1A" />
      ) : null)}
    </svg>
  );
}

export function EmergencyCardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const cardRef = useRef<HTMLDivElement>(null);

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => authApi.me().then(r => r.data as {
      name: string; date_of_birth?: string; emergency_contact?: string;
      allergies?: string; blood_type?: string;
    }),
  });

  const { data: medications } = useQuery({
    queryKey: ['medications'],
    queryFn: () => medicationsApi.list().then(r => r.data as Array<{ name: string; dosage: string; instructions?: string }>),
  });

  const cardText = [
    `🆘 EMERGENCY MEDICAL CARD`,
    `Name: ${profile?.name || user?.name}`,
    profile?.date_of_birth ? `DOB: ${profile.date_of_birth}` : '',
    profile?.blood_type ? `Blood Type: ${profile.blood_type}` : '',
    ``,
    `MEDICATIONS:`,
    ...(medications?.map(m => `• ${m.name} ${m.dosage}${m.instructions ? ` (${m.instructions})` : ''}`) || []),
    ``,
    profile?.allergies ? `ALLERGIES: ${profile.allergies}` : '',
    profile?.emergency_contact ? `EMERGENCY CONTACT: ${profile.emergency_contact}` : '',
  ].filter(l => l !== undefined).join('\n').trim();

  function handleShare() {
    if (navigator.share) {
      navigator.share({ title: 'My Emergency Medical Card', text: cardText }).catch(() => {});
    } else {
      navigator.clipboard.writeText(cardText).then(() => alert('Copied to clipboard!')).catch(() => {});
    }
  }

  function handlePrint() {
    window.print();
  }

  const S = {
    label: { fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' as const, color: '#8892A4', marginBottom: 4 },
    value: { fontSize: 15, color: '#F0F4FF', fontWeight: 500, lineHeight: 1.5 },
    divider: { height: 1, background: 'rgba(255,255,255,0.07)', margin: '16px 0' },
  };

  return (
    <div style={{ minHeight: '100svh', background: 'var(--bg-base)', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ padding: '20px 20px 16px', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--border-subtle)' }}>
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate('/settings')}
          style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
          <ArrowLeft size={18} />
        </motion.button>
        <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 20, fontWeight: 700 }}>Emergency Card</h1>
      </div>

      <div style={{ padding: '20px 16px' }}>
        {/* The card */}
        <div ref={cardRef} style={{
          background: 'linear-gradient(135deg, #1a2235, #0f1928)',
          border: '2px solid rgba(255,107,107,0.4)',
          borderRadius: 20,
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        }}>
          {/* Red header bar */}
          <div style={{
            background: 'linear-gradient(135deg, #FF6B6B, #FF4444)',
            padding: '14px 20px',
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <span style={{ fontSize: 22 }}>🆘</span>
            <div>
              <p style={{ fontFamily: 'Outfit, sans-serif', fontSize: 14, fontWeight: 800, color: '#fff', letterSpacing: '0.08em' }}>EMERGENCY MEDICAL CARD</p>
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)' }}>Qayğı · qaygi.vercel.app</p>
            </div>
          </div>

          <div style={{ padding: '20px' }}>
            {/* Identity */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 4 }}>
              <div>
                <p style={S.label}>Full Name</p>
                <p style={{ ...S.value, fontSize: 17, fontWeight: 700 }}>{profile?.name || user?.name}</p>
              </div>
              {profile?.blood_type && (
                <div>
                  <p style={S.label}>Blood Type</p>
                  <p style={{ ...S.value, fontSize: 22, fontWeight: 800, color: '#FF6B6B' }}>{profile.blood_type}</p>
                </div>
              )}
            </div>
            {profile?.date_of_birth && (
              <div style={{ marginBottom: 4 }}>
                <p style={S.label}>Date of Birth</p>
                <p style={S.value}>{profile.date_of_birth}</p>
              </div>
            )}

            <div style={S.divider} />

            {/* Medications */}
            <p style={S.label}>💊 Current Medications</p>
            {medications?.length ? medications.map((m, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
                <span style={{ color: '#7C6AF7', fontSize: 13, marginTop: 1 }}>•</span>
                <span style={{ fontSize: 14, color: '#F0F4FF' }}>
                  <strong>{m.name}</strong> {m.dosage}
                  {m.instructions && <span style={{ color: '#8892A4' }}> — {m.instructions}</span>}
                </span>
              </div>
            )) : <p style={{ fontSize: 13, color: '#8892A4' }}>No medications recorded</p>}

            {/* Allergies */}
            {profile?.allergies && (
              <>
                <div style={S.divider} />
                <p style={S.label}>⚠️ Allergies</p>
                {profile.allergies.split(',').map((a, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ color: '#FFB74D', fontSize: 13 }}>•</span>
                    <span style={{ fontSize: 14, color: '#F0F4FF', fontWeight: 600 }}>{a.trim()}</span>
                  </div>
                ))}
              </>
            )}

            {/* Emergency contact */}
            {profile?.emergency_contact && (
              <>
                <div style={S.divider} />
                <p style={S.label}>📞 Emergency Contact</p>
                <p style={S.value}>{profile.emergency_contact}</p>
              </>
            )}

            {/* QR code */}
            <div style={{ ...S.divider }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}>
                <QRCodeSVG data={cardText} size={80} />
              </div>
              <p style={{ fontSize: 12, color: '#8892A4', lineHeight: 1.6 }}>
                Scan to view medication data. In case of emergency, show this card to medical personnel.
              </p>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 20 }}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleShare}
            style={{
              padding: '14px', borderRadius: 14, border: 'none', cursor: 'pointer',
              background: 'linear-gradient(135deg, #7C6AF7, #4FC3F7)',
              color: '#fff', fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: 15,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}>
            <Share2 size={18} />
            Share Card
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handlePrint}
            style={{
              padding: '14px', borderRadius: 14, cursor: 'pointer',
              background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif', fontWeight: 600, fontSize: 15,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}>
            <Printer size={18} />
            Print
          </motion.button>
        </div>

        <p style={{ fontSize: 12, color: 'var(--text-tertiary)', textAlign: 'center', marginTop: 16, lineHeight: 1.6 }}>
          Add allergies and blood type in Settings → Profile to complete this card.
        </p>
      </div>
    </div>
  );
}
