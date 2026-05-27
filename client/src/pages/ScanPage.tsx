import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Camera, RotateCcw, CheckCircle2, Plus } from 'lucide-react';
import { prescriptionsApi, medicationsApi } from '../services/api';
import toast from 'react-hot-toast';

interface ParsedMedication {
  name: string;
  dosage: string;
  frequency: string;
  times: string[];
  instructions?: string;
}

function ScanFrame() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 300 200" style={{ position: 'absolute', inset: 0 }}>
      {/* Corner brackets */}
      {[
        ['M 20,50 L 20,20 L 50,20', ''],
        ['M 250,20 L 280,20 L 280,50', ''],
        ['M 280,150 L 280,180 L 250,180', ''],
        ['M 50,180 L 20,180 L 20,150', ''],
      ].map(([d], i) => (
        <path key={i} d={d} fill="none" stroke="var(--accent-primary)" strokeWidth="3" strokeLinecap="round" />
      ))}
      {/* Scan line */}
      <motion.line
        x1="20" y1="100" x2="280" y2="100"
        stroke="var(--accent-primary)"
        strokeWidth="1.5"
        strokeOpacity="0.8"
        animate={{ y1: [30, 170, 30], y2: [30, 170, 30] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
      />
    </svg>
  );
}

export function ScanPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation();
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<{ parsed?: { medications: ParsedMedication[] } } | null>(null);
  const [adding, setAdding] = useState(false);

  const scanMutation = useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData();
      fd.append('image', file);
      return prescriptionsApi.scan(fd);
    },
    onSuccess: (data) => setResult(data.data),
    onError: () => toast.error('Failed to process image'),
  });

  function handleFile(file: File) {
    setPreview(URL.createObjectURL(file));
    setResult(null);
    scanMutation.mutate(file);
  }

  async function addAllMedications() {
    if (!result?.parsed?.medications) return;
    setAdding(true);
    let added = 0;
    for (const med of result.parsed.medications) {
      try {
        const schedules = med.times?.map(t => ({
          time_of_day: t,
          days_of_week: '1,2,3,4,5,6,7',
          with_food: false,
        })) || [{ time_of_day: '08:00', days_of_week: '1,2,3,4,5,6,7', with_food: false }];
        await medicationsApi.create({
          name: med.name,
          dosage: med.dosage || 'see instructions',
          form: 'tablet',
          instructions: med.instructions,
          start_date: new Date().toISOString().split('T')[0],
          schedules,
        });
        added++;
      } catch { /* skip */ }
    }
    queryClient.invalidateQueries({ queryKey: ['medications'] });
    queryClient.invalidateQueries({ queryKey: ['schedule-today'] });
    toast.success(t('errors.addedMed') + ` (${added})`);
    navigate('/medications');
    setAdding(false);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100svh', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => navigate(-1)}
          style={{
            width: 36, height: 36, borderRadius: '50%',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={16} color="var(--text-primary)" />
        </motion.button>
        <div>
          <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 20, fontWeight: 700 }}>
            {t('scan.title')}
          </h1>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 1 }}>
            {t('scan.subtitle')}
          </p>
        </div>
      </div>

      <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <AnimatePresence mode="wait">
          {!preview ? (
            /* Camera viewfinder tap zone */
            <motion.div
              key="viewfinder"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={() => fileRef.current?.click()}
              style={{
                position: 'relative',
                width: '100%',
                paddingBottom: '67%',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 24,
                overflow: 'hidden',
                cursor: 'pointer',
              }}
            >
              {/* Dark vignette overlay */}
              <div style={{
                position: 'absolute', inset: 0,
                background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.5) 100%)',
              }} />

              <ScanFrame />

              {/* Center tap prompt */}
              <div style={{
                position: 'absolute', inset: 0,
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center', gap: 10,
              }}>
                <motion.div
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  style={{
                    width: 64, height: 64, borderRadius: '50%',
                    background: 'rgba(79,195,247,0.15)',
                    border: '2px solid rgba(79,195,247,0.5)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <Camera size={28} color="var(--accent-primary)" />
                </motion.div>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', fontWeight: 500 }}>
                  {t('scan.tapToCapture')}
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="preview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              {/* Image preview */}
              <div style={{ position: 'relative', borderRadius: 24, overflow: 'hidden' }}>
                <img
                  src={preview}
                  alt="Prescription"
                  style={{ width: '100%', maxHeight: 260, objectFit: 'cover', display: 'block' }}
                />
                {scanMutation.isPending && (
                  <div style={{
                    position: 'absolute', inset: 0,
                    background: 'rgba(10,14,26,0.7)',
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center', gap: 12,
                  }}>
                    <ScanFrame />
                    <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
                      <motion.div
                        animate={{ opacity: [1, 0.4, 1] }}
                        transition={{ duration: 1.2, repeat: Infinity }}
                        style={{ fontSize: 13, color: 'var(--accent-primary)', fontWeight: 600, letterSpacing: '0.1em' }}
                      >
                        {t('scan.processing').toUpperCase()}
                      </motion.div>
                    </div>
                  </div>
                )}
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => { setPreview(null); setResult(null); }}
                  style={{
                    position: 'absolute', top: 12, right: 12,
                    width: 32, height: 32, borderRadius: '50%',
                    background: 'rgba(10,14,26,0.7)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', color: 'var(--text-primary)', fontSize: 14,
                  }}
                >
                  ✕
                </motion.button>
              </div>

              {/* Results */}
              <AnimatePresence>
                {result && !scanMutation.isPending && (
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                  >
                    {result.parsed?.medications && result.parsed.medications.length > 0 ? (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <CheckCircle2 size={18} color="var(--accent-mint)" />
                          <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>
                            {t('scan.detected')} ({result.parsed.medications.length})
                          </p>
                        </div>

                        {result.parsed.medications.map((med, i) => (
                          <motion.div
                            key={i}
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.07 }}
                            style={{
                              background: 'var(--bg-surface)',
                              border: '1px solid var(--border-subtle)',
                              borderRadius: 16,
                              padding: '14px 16px',
                            }}
                          >
                            <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                              {med.name}
                            </p>
                            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                              {med.dosage} · {med.frequency}
                            </p>
                            {med.instructions && (
                              <p style={{ fontSize: 12, color: 'var(--accent-amber)', marginTop: 4 }}>{med.instructions}</p>
                            )}
                          </motion.div>
                        ))}

                        <motion.button
                          whileTap={{ scale: 0.97 }}
                          className="btn-primary"
                          onClick={addAllMedications}
                          disabled={adding}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                        >
                          <Plus size={16} />
                          {adding ? '...' : t('scan.addAll')}
                        </motion.button>
                      </>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '20px' }}>
                        <p style={{ fontSize: 32, marginBottom: 12 }}>😕</p>
                        <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
                          Couldn't read medications
                        </p>
                        <motion.button
                          whileTap={{ scale: 0.97 }}
                          className="btn-secondary"
                          onClick={() => { setPreview(null); setResult(null); }}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, margin: '0 auto', maxWidth: 200 }}
                        >
                          <RotateCcw size={14} />
                          {t('scan.retry')}
                        </motion.button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={e => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
    </div>
  );
}
