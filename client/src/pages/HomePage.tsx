import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Plus, ChevronRight, Clock, HelpCircle } from 'lucide-react';
import { scheduleApi, analyticsApi, medicationsApi } from '../services/api';
import { PillCard } from '../components/PillCard';
import { AdherenceRing } from '../components/AdherenceRing';
import { HowItWorks } from '../components/HowItWorks';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

interface ScheduleItem {
  schedule_id: number;
  medication_id: number;
  medication_name: string;
  dosage: string;
  form: string;
  color?: string;
  instructions?: string;
  time_of_day: string;
  with_food: number;
  dose_log_id?: number;
  status: 'pending' | 'taken' | 'skipped' | 'missed';
  taken_time?: string;
}

type TimeGroup = { label: string; emoji: string; items: ScheduleItem[] };

function getTimeGroup(time: string): 'morning' | 'afternoon' | 'evening' | 'night' {
  const [h] = time.split(':').map(Number);
  if (h >= 6 && h < 12) return 'morning';
  if (h >= 12 && h < 18) return 'afternoon';
  if (h >= 18 && h < 23) return 'evening';
  return 'night';
}

const GROUP_META = {
  morning:   { label: 'Morning',   emoji: '🌅' },
  afternoon: { label: 'Afternoon', emoji: '☀️'  },
  evening:   { label: 'Evening',   emoji: '🌙'  },
  night:     { label: 'Night',     emoji: '⭐'  },
} as const;

function TimeGroupedSchedule({
  schedule, onTake, onSkip,
}: {
  schedule: ScheduleItem[];
  onTake: (item: ScheduleItem) => void;
  onSkip: (id: number) => void;
}) {
  const order: Array<keyof typeof GROUP_META> = ['morning', 'afternoon', 'evening', 'night'];
  const groups: TimeGroup[] = order
    .map(key => ({
      label: GROUP_META[key].label,
      emoji: GROUP_META[key].emoji,
      items: schedule
        .filter(s => getTimeGroup(s.time_of_day) === key)
        .sort((a, b) => a.time_of_day.localeCompare(b.time_of_day)),
    }))
    .filter(g => g.items.length > 0);

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{ visible: { transition: { staggerChildren: 0.05 } }, hidden: {} }}
      style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
    >
      {groups.map(group => (
        <div key={group.label}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 7,
            marginBottom: 8, paddingLeft: 4,
          }}>
            <span style={{ fontSize: 16 }}>{group.emoji}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-tertiary)', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
              {group.label}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {group.items.map(item => (
              <motion.div
                key={item.schedule_id}
                variants={{
                  hidden: { opacity: 0, y: 14 },
                  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 420, damping: 30 } },
                }}
              >
                <PillCard
                  name={item.medication_name}
                  dosage={item.dosage}
                  form={item.form}
                  color={item.color}
                  timeOfDay={item.time_of_day}
                  withFood={!!item.with_food}
                  status={item.status}
                  instructions={item.instructions}
                  onTake={() => onTake(item)}
                  onSkip={() => item.dose_log_id && onSkip(item.dose_log_id)}
                />
              </motion.div>
            ))}
          </div>
        </div>
      ))}
    </motion.div>
  );
}

function useCountdown(targetTime: string | undefined) {
  const [label, setLabel] = useState('');
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!targetTime) { setLabel(''); return; }

    function tick() {
      const now = new Date();
      const [h, m] = targetTime!.split(':').map(Number);
      const target = new Date();
      target.setHours(h, m, 0, 0);
      const diffMs = target.getTime() - now.getTime();
      const diffMin = Math.round(diffMs / 60000);

      if (diffMin > 60) {
        const hrs = Math.floor(diffMin / 60);
        const mins = diffMin % 60;
        setLabel(`${hrs}h ${mins}m`);
      } else if (diffMin > 0) {
        setLabel(`${diffMin}m`);
      } else if (diffMin >= -5) {
        setLabel('NOW');
      } else {
        setLabel('overdue');
      }
      rafRef.current = window.setTimeout(tick, 30000);
    }

    tick();
    return () => clearTimeout(rafRef.current);
  }, [targetTime]);

  return label;
}

export function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation();
  const [confirmDose, setConfirmDose] = useState<ScheduleItem | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  // generateToday() is no longer called separately — GET /schedule/today
  // now auto-creates pending entries inline, eliminating the race condition.

  const { data: schedule, isLoading } = useQuery<ScheduleItem[]>({
    queryKey: ['schedule-today'],
    queryFn: () => scheduleApi.today().then(r => r.data),
    refetchInterval: 60000,
  });

  const { data: adherence } = useQuery({
    queryKey: ['adherence'],
    queryFn: () => analyticsApi.adherence(1).then(r => r.data),
  });

  const { data: streakData } = useQuery({
    queryKey: ['streaks'],
    queryFn: () => analyticsApi.streaks().then(r => r.data),
  });

  const { data: weekData } = useQuery({
    queryKey: ['adherence-week'],
    queryFn: () => analyticsApi.adherence(7).then(r => r.data),
  });

  const { data: medications } = useQuery({
    queryKey: ['medications'],
    queryFn: () => medicationsApi.list().then(r => r.data as Array<{
      id: number; name: string; dosage: string; current_quantity?: number; refill_quantity?: number;
    }>),
  });

  const runningLow = medications?.filter(m =>
    m.current_quantity != null && m.refill_quantity != null && m.current_quantity <= m.refill_quantity
  ) || [];

  const takeMutation = useMutation({
    mutationFn: (id: number) => scheduleApi.takeDose(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedule-today'] });
      queryClient.invalidateQueries({ queryKey: ['adherence'] });
      toast.success(t('errors.doseRecorded'));
      setConfirmDose(null);
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { error?: string; message?: string } } };
      if (e.response?.data?.error === 'overdose_warning') {
        toast.error(e.response.data.message || t('pill.overdoseWarning'));
      } else {
        toast.error(t('errors.doseFailed'));
      }
    },
  });

  const skipMutation = useMutation({
    mutationFn: (id: number) => scheduleApi.skipDose(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['schedule-today'] });
      if (data.data.advice) {
        toast(data.data.advice, { icon: 'ℹ️', duration: 6000 });
      }
    },
  });

  const now = new Date();
  const hour = now.getHours();
  const greetingKey = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  const dateStr = now.toLocaleDateString(i18n.language === 'ru' ? 'ru-RU' : i18n.language === 'az' ? 'az-AZ' : 'en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });

  const pending = schedule?.filter(s => s.status === 'pending') || [];
  const nextDose = [...pending].sort((a, b) => a.time_of_day.localeCompare(b.time_of_day))[0];
  const countdown = useCountdown(nextDose?.time_of_day);

  const total = schedule?.length || 0;
  const taken = schedule?.filter(s => s.status === 'taken').length || 0;
  const adherencePct = total > 0 ? Math.round((taken / total) * 100) : 0;

  function handleTake(item: ScheduleItem) {
    if (!item.dose_log_id) { toast.error('Dose log not found'); return; }
    setConfirmDose(item);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100svh', paddingBottom: 80 }}>
      {/* Hero header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{
          background: hour < 12
            ? 'linear-gradient(160deg, #1a2235 0%, #1e2d4a 100%)'
            : hour < 18
              ? 'linear-gradient(160deg, #1a2235 0%, #1a3040 100%)'
              : 'linear-gradient(160deg, #1a1a2e 0%, #16213e 100%)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '20px 24px 24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <p style={{ color: 'var(--text-tertiary)', fontSize: 13, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            {dateStr}
          </p>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowGuide(true)}
            style={{
              width: 34, height: 34, borderRadius: '50%',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.12)',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-tertiary)',
            }}
          >
            <HelpCircle size={16} />
          </motion.button>
        </div>
        <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 26, fontWeight: 700, marginTop: 4, color: 'var(--text-primary)' }}>
          {t(`greeting.${greetingKey}`)}, {user?.name?.split(' ')[0]}
        </h1>

        {/* Streak banner */}
        {streakData?.current_streak > 0 && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            style={{
              marginTop: 12,
              background: 'linear-gradient(135deg, rgba(255,107,53,0.18), rgba(245,158,11,0.12))',
              border: '1px solid rgba(255,107,53,0.3)',
              borderRadius: 12,
              padding: '8px 14px',
              display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            <span style={{ fontSize: 18 }}>🔥</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#FF8C42' }}>
              {t('home.streak', { count: streakData.current_streak, name: user?.name?.split(' ')[0] })}
            </span>
          </motion.div>
        )}

        {/* Stat pills */}
        <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          {[
            { label: t('home.statToday'), value: `${adherencePct}%`, color: 'var(--accent-primary)' },
            { label: t('home.statStreak'), value: `${streakData?.current_streak ?? 0}d`, color: '#FF8C42' },
            { label: t('home.statWeek'), value: `${weekData?.overall_rate ?? 0}%`, color: 'var(--accent-mint)' },
          ].map(({ label, value, color }) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.25 }}
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.10)',
                borderRadius: 20,
                padding: '6px 14px',
                display: 'flex', alignItems: 'center', gap: 6,
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 700, color, fontFamily: 'DM Mono, monospace' }}>
                {value}
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{label}</span>
            </motion.div>
          ))}
        </div>

        {/* Next dose countdown card */}
        <AnimatePresence>
          {nextDose && countdown && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: 0.15 }}
              style={{
                marginTop: 16,
                background: countdown === 'NOW'
                  ? 'linear-gradient(135deg, rgba(77,208,161,0.2), rgba(79,195,247,0.15))'
                  : 'var(--bg-glass)',
                border: countdown === 'NOW'
                  ? '1px solid rgba(77,208,161,0.4)'
                  : '1px solid var(--border-subtle)',
                borderRadius: 16,
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div style={{
                width: 36, height: 36, borderRadius: '50%',
                background: 'rgba(79,195,247,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Clock size={18} color="var(--accent-primary)" />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 2 }}>
                  {t('home.nextDose')}
                </p>
                <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {nextDose.medication_name} · {nextDose.dosage}
                </p>
              </div>
              <motion.span
                animate={countdown === 'NOW' ? { scale: [1, 1.08, 1] } : {}}
                transition={{ repeat: Infinity, duration: 1.5 }}
                style={{
                  fontSize: countdown === 'NOW' ? 15 : 18,
                  fontWeight: 700,
                  fontFamily: 'DM Mono, monospace',
                  color: countdown === 'NOW' ? 'var(--accent-mint)' : 'var(--accent-primary)',
                }}
              >
                {countdown === 'NOW' ? 'NOW' : countdown}
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Adherence + progress */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        style={{
          padding: '20px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>
            {t('home.todaySchedule')}
          </p>
          <p style={{ fontSize: 22, fontWeight: 700, fontFamily: 'Outfit, sans-serif', color: 'var(--text-primary)' }}>
            {taken} <span style={{ color: 'var(--text-tertiary)', fontSize: 16, fontWeight: 400 }}>/ {total}</span>
          </p>
          <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>
            {t('home.adherence')} — {adherencePct}%
          </p>
        </div>
        <AdherenceRing percentage={adherencePct} size={88} strokeWidth={9} />
      </motion.div>

      {/* Running Low banner */}
      <AnimatePresence>
        {runningLow.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            style={{ padding: '12px 16px 0' }}
          >
            <div style={{
              background: 'rgba(255,183,77,0.1)',
              border: '1px solid rgba(255,183,77,0.3)',
              borderRadius: 16, padding: '14px 16px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 16 }}>⚠️</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#FFB74D' }}>Running Low</span>
              </div>
              {runningLow.map(m => (
                <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    {m.name} — <strong style={{ color: '#FFB74D' }}>{m.current_quantity} left</strong>
                  </p>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => toast(`Reminder set to buy ${m.name}! 🛒`, { icon: '🔔' })}
                    style={{
                      padding: '4px 12px', borderRadius: 8, border: 'none', cursor: 'pointer',
                      background: 'rgba(255,183,77,0.2)', color: '#FFB74D',
                      fontSize: 12, fontWeight: 600,
                    }}
                  >
                    Remind me
                  </motion.button>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Schedule list */}
      <div style={{ flex: 1, padding: '16px 16px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, padding: '0 8px' }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            {t('home.todaySchedule')}
          </h2>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate('/medications/new')}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'rgba(79,195,247,0.12)',
              border: '1px solid rgba(79,195,247,0.25)',
              borderRadius: 'var(--radius-pill)',
              padding: '6px 14px',
              color: 'var(--accent-primary)',
              fontSize: 13, fontWeight: 600, cursor: 'pointer',
            }}
          >
            <Plus size={14} />
            {t('common.add')}
          </motion.button>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3].map(i => (
              <div key={i} className="skeleton" style={{ height: 88, borderRadius: 20 }} />
            ))}
          </div>
        ) : !schedule?.length && !medications?.length ? (
          /* No medications at all → prompt to add first */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ textAlign: 'center', padding: '60px 24px' }}
          >
            <div style={{ fontSize: 56, marginBottom: 16 }}>💊</div>
            <p style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
              {t('home.noSchedule')}
            </p>
            <p style={{ fontSize: 14, color: 'var(--text-tertiary)', marginBottom: 28 }}>
              {t('home.noScheduleSubtitle')}
            </p>
            <motion.button
              whileTap={{ scale: 0.97 }}
              className="btn-primary"
              onClick={() => navigate('/medications/new')}
              style={{ maxWidth: 240, margin: '0 auto' }}
            >
              {t('medications.add')}
            </motion.button>
          </motion.div>
        ) : !schedule?.length ? (
          /* Medications exist but nothing scheduled today */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ textAlign: 'center', padding: '48px 24px' }}
          >
            <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
            <p style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
              {t('home.noPending')}
            </p>
            <p style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>
              {t('home.noPendingSubtitle')}
            </p>
          </motion.div>
        ) : (
          <TimeGroupedSchedule
            schedule={schedule}
            onTake={handleTake}
            onSkip={(id) => skipMutation.mutate(id)}
          />
        )}
      </div>

      {/* Confirm dose bottom sheet */}
      <AnimatePresence>
        {confirmDose && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDose(null)}
              style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 49 }}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 400, damping: 35 }}
              onClick={e => e.stopPropagation()}
              style={{
                position: 'fixed', bottom: 0, left: 0, right: 0,
                maxWidth: 480, margin: '0 auto',
                background: 'var(--bg-elevated)',
                borderRadius: '24px 24px 0 0',
                border: '1px solid var(--border-subtle)',
                borderBottom: 'none',
                padding: '28px 24px 40px',
                zIndex: 50,
              }}
            >
              <div style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--border-subtle)', margin: '0 auto 20px' }} />
              <h3 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 20, fontWeight: 700, marginBottom: 8 }}>
                {t('pill.confirmTake')}
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 15, marginBottom: 28 }}>
                {t('pill.confirmMessage', { name: confirmDose.medication_name, dosage: confirmDose.dosage })}
              </p>
              <div style={{ display: 'flex', gap: 12 }}>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  className="btn-secondary"
                  onClick={() => setConfirmDose(null)}
                >
                  {t('common.cancel')}
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  className="btn-primary"
                  onClick={() => confirmDose.dose_log_id && takeMutation.mutate(confirmDose.dose_log_id)}
                  disabled={takeMutation.isPending}
                >
                  {takeMutation.isPending ? '...' : t('pill.confirm')}
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* How It Works modal */}
      <AnimatePresence>
        {showGuide && <HowItWorks onClose={() => setShowGuide(false)} />}
      </AnimatePresence>

      {/* All done floating banner — only when items exist AND all taken */}
      <AnimatePresence>
        {!isLoading && total > 0 && taken === total && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            style={{
              position: 'fixed', bottom: 'calc(90px + env(safe-area-inset-bottom, 0px))', left: 24, right: 24,
              maxWidth: 432, margin: '0 auto',
              background: 'linear-gradient(135deg, rgba(77,208,161,0.2), rgba(79,195,247,0.15))',
              border: '1px solid rgba(77,208,161,0.4)',
              borderRadius: 20,
              padding: '16px 20px',
              textAlign: 'center',
              zIndex: 10,
              display: 'flex', alignItems: 'center', gap: 12,
              justifyContent: 'center',
            }}
          >
            <span style={{ fontSize: 24 }}>🎉</span>
            <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--accent-mint)' }}>
              {t('home.allDone')}
            </span>
            <ChevronRight size={16} color="var(--accent-mint)" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
