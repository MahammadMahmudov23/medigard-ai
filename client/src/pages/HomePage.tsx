import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { scheduleApi, analyticsApi } from '../services/api';
import { PillCard } from '../components/PillCard';
import { AdherenceRing } from '../components/AdherenceRing';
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

export function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [confirmDose, setConfirmDose] = useState<ScheduleItem | null>(null);

  // Generate today's dose logs on mount
  useEffect(() => {
    scheduleApi.generateToday().catch(() => {});
  }, []);

  const { data: schedule, isLoading } = useQuery<ScheduleItem[]>({
    queryKey: ['schedule-today'],
    queryFn: () => scheduleApi.today().then(r => r.data),
    refetchInterval: 60000,
  });

  const { data: adherence } = useQuery({
    queryKey: ['adherence'],
    queryFn: () => analyticsApi.adherence(1).then(r => r.data),
  });

  const takeMutation = useMutation({
    mutationFn: (id: number) => scheduleApi.takeDose(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedule-today'] });
      queryClient.invalidateQueries({ queryKey: ['adherence'] });
      toast.success('Dose recorded!');
      setConfirmDose(null);
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { error?: string; message?: string; requiresConfirmation?: boolean } } };
      if (e.response?.data?.error === 'overdose_warning') {
        toast.error(e.response.data.message || 'Warning: already taken recently');
      } else {
        toast.error('Failed to record dose');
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
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const pending = schedule?.filter(s => s.status === 'pending') || [];
  const nextDose = pending.sort((a, b) => a.time_of_day.localeCompare(b.time_of_day))[0];

  let nextDoseLabel = '';
  if (nextDose) {
    const [h, m] = nextDose.time_of_day.split(':').map(Number);
    const doseDate = new Date();
    doseDate.setHours(h, m, 0, 0);
    const diff = Math.round((doseDate.getTime() - now.getTime()) / 60000);
    if (diff > 0) nextDoseLabel = `${nextDose.medication_name} in ${diff} min`;
    else if (diff >= -30) nextDoseLabel = `${nextDose.medication_name} now!`;
  }

  const todayRate = adherence?.overall_rate ?? 0;
  const total = (schedule?.length || 0);
  const taken = schedule?.filter(s => s.status === 'taken').length || 0;

  function handleTake(item: ScheduleItem) {
    if (!item.dose_log_id) {
      toast.error('Dose log not found. Please refresh.');
      return;
    }
    setConfirmDose(item);
  }

  function confirmTake() {
    if (!confirmDose?.dose_log_id) return;
    takeMutation.mutate(confirmDose.dose_log_id);
  }

  return (
    <div className="flex flex-col min-h-screen pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
        <p className="text-base opacity-90">{dateStr}</p>
        <h1 className="text-2xl font-bold mt-1">{greeting}, {user?.name?.split(' ')[0]}!</h1>
        {nextDoseLabel && (
          <div className="mt-3 bg-white/20 rounded-xl px-4 py-2">
            <p className="text-base">⏰ {nextDoseLabel}</p>
          </div>
        )}
      </div>

      {/* Adherence Ring */}
      <div className="px-6 pt-5 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Today's Progress</h2>
          <p className="text-gray-500 text-base">{taken} of {total} doses taken</p>
        </div>
        <AdherenceRing percentage={total > 0 ? Math.round((taken / total) * 100) : 0} size={90} strokeWidth={10} />
      </div>

      {/* Schedule */}
      <div className="px-6 mt-5 flex-1">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-bold text-gray-900">Today's Schedule</h2>
          <button onClick={() => navigate('/medications/new')} className="bg-blue-600 text-white px-3 py-2 rounded-xl text-base font-medium">
            + Add
          </button>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : schedule?.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-4">💊</div>
            <p className="text-xl text-gray-600 font-medium">No medications today</p>
            <p className="text-gray-400 mt-2">Add your first medication to get started</p>
            <button className="btn-primary mt-6" onClick={() => navigate('/medications/new')}>
              Add Medication
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {schedule?.map(item => (
              <PillCard
                key={item.schedule_id}
                name={item.medication_name}
                dosage={item.dosage}
                form={item.form}
                color={item.color}
                timeOfDay={item.time_of_day}
                withFood={!!item.with_food}
                status={item.status}
                instructions={item.instructions}
                onTake={() => handleTake(item)}
                onSkip={() => item.dose_log_id && skipMutation.mutate(item.dose_log_id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Confirm dialog */}
      {confirmDose && (
        <div className="fixed inset-0 bg-black/50 flex items-end z-50" onClick={() => setConfirmDose(null)}>
          <div className="bg-white rounded-t-3xl p-6 w-full max-w-[480px] mx-auto" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Confirm Dose</h3>
            <p className="text-gray-600 text-base mb-6">
              Did you just take <strong>{confirmDose.medication_name}</strong> {confirmDose.dosage}?
            </p>
            <div className="flex gap-3">
              <button className="btn-outline" onClick={() => setConfirmDose(null)}>Cancel</button>
              <button className="btn-success" onClick={confirmTake} disabled={takeMutation.isPending}>
                {takeMutation.isPending ? 'Saving...' : 'Yes, I took it'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
