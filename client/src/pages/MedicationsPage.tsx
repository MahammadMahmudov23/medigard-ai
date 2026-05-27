import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2, Clock } from 'lucide-react';
import { medicationsApi } from '../services/api';
import toast from 'react-hot-toast';

interface Medication {
  id: number;
  name: string;
  dosage: string;
  form: string;
  color?: string;
  instructions?: string;
  is_active: number;
  schedules?: Array<{ time_of_day: string }>;
}

const FORM_ICONS: Record<string, string> = {
  tablet: '💊', capsule: '💊', liquid: '🧴',
  injection: '💉', patch: '🩹', inhaler: '🫁',
  drops: '💧', cream: '🧴',
};

export function MedicationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const { data: meds, isLoading } = useQuery<Medication[]>({
    queryKey: ['medications'],
    queryFn: () => medicationsApi.list().then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => medicationsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      toast.success(t('errors.deletedMed'));
    },
  });

  function confirmDelete(med: Medication) {
    if (window.confirm(t('medications.deleteConfirm', { name: med.name }))) {
      deleteMutation.mutate(med.id);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100svh', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{
        padding: '20px 24px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div>
          <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 700 }}>
            {t('medications.title')}
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
            {meds?.length || 0} active medications
          </p>
        </div>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/medications/new')}
          style={{
            width: 40, height: 40, borderRadius: '50%',
            background: 'var(--accent-primary)',
            border: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 4px 16px rgba(79,195,247,0.35)',
          }}
        >
          <Plus size={20} color="var(--bg-base)" strokeWidth={2.5} />
        </motion.button>
      </div>

      <div style={{ flex: 1, padding: 16 }}>
        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3].map(i => (
              <div key={i} className="skeleton" style={{ height: 88, borderRadius: 20 }} />
            ))}
          </div>
        ) : !meds?.length ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ textAlign: 'center', padding: '60px 24px' }}
          >
            <div style={{ fontSize: 56, marginBottom: 16 }}>💊</div>
            <p style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
              {t('medications.empty')}
            </p>
            <p style={{ fontSize: 14, color: 'var(--text-tertiary)', marginBottom: 28 }}>
              {t('medications.emptySubtitle')}
            </p>
            <motion.button
              whileTap={{ scale: 0.97 }}
              className="btn-primary"
              onClick={() => navigate('/medications/new')}
              style={{ maxWidth: 220, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              <Plus size={16} />
              {t('medications.add')}
            </motion.button>
          </motion.div>
        ) : (
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.05 } }, hidden: {} }}
            style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
          >
            {meds.map(med => (
              <motion.div
                key={med.id}
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 380, damping: 28 } },
                }}
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 20,
                  padding: '14px 16px',
                  display: 'flex', alignItems: 'center', gap: 14,
                }}
              >
                <div style={{
                  width: 48, height: 48, borderRadius: 14,
                  background: med.color ? `${med.color}18` : 'rgba(79,195,247,0.1)',
                  border: `1px solid ${med.color ? `${med.color}30` : 'rgba(79,195,247,0.2)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 20, flexShrink: 0,
                }}>
                  {FORM_ICONS[med.form] || '💊'}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>
                    {med.name}
                  </p>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    {med.dosage} · {med.form}
                  </p>
                  {med.schedules && med.schedules.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                      <Clock size={11} color="var(--accent-primary)" />
                      <span style={{ fontSize: 12, color: 'var(--accent-primary)' }}>
                        {med.schedules.map(s => s.time_of_day).join(', ')}
                      </span>
                    </div>
                  )}
                  {med.instructions && (
                    <p style={{
                      fontSize: 12, color: 'var(--accent-amber)',
                      marginTop: 6, padding: '4px 8px',
                      background: 'rgba(255,183,77,0.1)',
                      borderRadius: 8,
                    }}>
                      {med.instructions}
                    </p>
                  )}
                </div>

                <motion.button
                  whileTap={{ scale: 0.88 }}
                  onClick={e => { e.stopPropagation(); confirmDelete(med); }}
                  style={{
                    width: 34, height: 34, borderRadius: 10,
                    background: 'rgba(255,107,107,0.1)',
                    border: '1px solid rgba(255,107,107,0.2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', flexShrink: 0,
                  }}
                  aria-label={t('medications.delete')}
                >
                  <Trash2 size={14} color="var(--accent-coral)" />
                </motion.button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
