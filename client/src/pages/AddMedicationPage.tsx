import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { AnimatePresence } from 'framer-motion';
import { medicationsApi, interactionsApi, feedbackApi } from '../services/api';
import { incrementMedicationsAdded } from '../services/ratingService';
import { RatingModal } from '../components/RatingModal';
import toast from 'react-hot-toast';

const COMMON_DRUGS = [
  'Aspirin', 'Ibuprofen', 'Acetaminophen', 'Metformin', 'Lisinopril',
  'Atorvastatin', 'Amlodipine', 'Metoprolol', 'Omeprazole', 'Warfarin',
  'Levothyroxine', 'Amoxicillin', 'Losartan', 'Albuterol', 'Gabapentin',
  'Sertraline', 'Simvastatin', 'Hydrochlorothiazide', 'Furosemide', 'Prednisone',
];

const TIME_SLOTS = ['06:00', '07:00', '08:00', '09:00', '12:00', '13:00', '14:00', '18:00', '20:00', '21:00', '22:00'];

interface Schedule {
  time_of_day: string;
  days_of_week: string;
  with_food: boolean;
}

interface InteractionResult {
  interactions: Array<{ drug1: string; drug2: string; severity: string; effect: string; recommendation: string }>;
  summary: string;
  urgentAction?: string;
}

export function AddMedicationPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [genericName, setGenericName] = useState('');
  const [dosage, setDosage] = useState('');
  const [form, setForm] = useState('tablet');
  const [color, setColor] = useState('');
  const [instructions, setInstructions] = useState('');
  const [currentQuantity, setCurrentQuantity] = useState('');
  const [refillQuantity, setRefillQuantity] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [schedules, setSchedules] = useState<Schedule[]>([{ time_of_day: '08:00', days_of_week: '1,2,3,4,5,6,7', with_food: false }]);
  const [interactionResult, setInteractionResult] = useState<InteractionResult | null>(null);
  const [checkingInteractions, setCheckingInteractions] = useState(false);
  const [nameSuggestions, setNameSuggestions] = useState<string[]>([]);

  const { data: existingMeds } = useQuery({
    queryKey: ['medications'],
    queryFn: () => medicationsApi.list().then(r => r.data as Array<{ name: string }>),
  });

  const [showRating, setShowRating] = useState(false);

  const addMutation = useMutation({
    mutationFn: (data: object) => medicationsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      queryClient.invalidateQueries({ queryKey: ['schedule-today'] });
      feedbackApi.logEvent('medication_added');
      incrementMedicationsAdded(() => setShowRating(true));
      toast.success('Medication added!');
      navigate('/medications');
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { error?: string } }; message?: string };
      const msg = e?.response?.data?.error || e?.message || 'Failed to add medication';
      console.error('[AddMedication] error:', msg, e?.response?.data);
      toast.error(msg);
    },
  });

  function filterSuggestions(val: string) {
    setName(val);
    if (val.length >= 2) {
      setNameSuggestions(COMMON_DRUGS.filter(d => d.toLowerCase().startsWith(val.toLowerCase())).slice(0, 5));
    } else {
      setNameSuggestions([]);
    }
  }

  function addTime() {
    setSchedules(prev => [...prev, { time_of_day: '12:00', days_of_week: '1,2,3,4,5,6,7', with_food: false }]);
  }

  function removeTime(i: number) {
    setSchedules(prev => prev.filter((_, idx) => idx !== i));
  }

  function updateSchedule(i: number, field: keyof Schedule, value: string | boolean) {
    setSchedules(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: value } : s));
  }

  async function checkInteractions() {
    const names = [name, ...(existingMeds?.map(m => m.name) || [])];
    if (names.length < 2) {
      setStep(5);
      return;
    }
    setCheckingInteractions(true);
    try {
      const res = await interactionsApi.check(names);
      setInteractionResult(res.data);
    } catch {
      // proceed without interaction check
    }
    setCheckingInteractions(false);
    setStep(5);
  }

  async function submit() {
    addMutation.mutate({
      name, generic_name: genericName, dosage, form, color, instructions, start_date: startDate, schedules,
      current_quantity: currentQuantity ? parseInt(currentQuantity) : undefined,
      refill_quantity: refillQuantity ? parseInt(refillQuantity) : undefined,
    });
  }

  const SEVERITY_COLORS: Record<string, string> = {
    none: 'text-green-600', mild: 'text-yellow-600',
    moderate: 'text-orange-600', severe: 'text-red-600', contraindicated: 'text-red-800',
  };

  return (
    <>
    <AnimatePresence>
      {showRating && <RatingModal trigger="medication_added" onClose={() => setShowRating(false)} />}
    </AnimatePresence>
    <div className="flex flex-col min-h-screen pb-20">
      {/* Progress bar */}
      <div className="bg-white border-b border-gray-100 px-6 py-4">
        <div className="flex items-center justify-between mb-2">
          <button onClick={() => step > 1 ? setStep(step - 1) : navigate(-1)} className="text-blue-600 text-lg min-h-0">
            ← Back
          </button>
          <span className="text-gray-500 text-sm">Step {step} of 5</span>
        </div>
        <div className="flex gap-1">
          {[1,2,3,4,5].map(i => (
            <div key={i} className={`flex-1 h-2 rounded-full ${i <= step ? 'bg-blue-600' : 'bg-gray-200'}`} />
          ))}
        </div>
      </div>

      <div className="px-6 py-6 flex-1">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">What medication?</h2>
            <div className="relative">
              <input
                type="text"
                value={name}
                onChange={e => filterSuggestions(e.target.value)}
                placeholder="Medication name (e.g. Aspirin)"
                className="w-full border-2 border-gray-200 rounded-2xl px-4 py-4 text-xl focus:border-blue-500 focus:outline-none"
                autoFocus
              />
              {nameSuggestions.length > 0 && (
                <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-2xl mt-1 shadow-lg overflow-hidden">
                  {nameSuggestions.map(s => (
                    <button
                      key={s}
                      className="w-full text-left px-4 py-3 text-lg hover:bg-blue-50 min-h-0"
                      onClick={() => { setName(s); setNameSuggestions([]); }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <input
              type="text"
              value={genericName}
              onChange={e => setGenericName(e.target.value)}
              placeholder="Generic name (optional)"
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-4 text-lg focus:border-blue-500 focus:outline-none"
            />
            <button className="btn-primary mt-4" onClick={() => setStep(2)} disabled={!name.trim()}>
              Continue
            </button>
            <button className="btn-outline" onClick={() => navigate('/scan')}>
              📷 Scan Prescription Instead
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Dosage & Form</h2>
            <input
              type="text"
              value={dosage}
              onChange={e => setDosage(e.target.value)}
              placeholder="Dosage (e.g. 10mg, 500mg)"
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-4 text-xl focus:border-blue-500 focus:outline-none"
              autoFocus
            />
            <div className="grid grid-cols-2 gap-3">
              {['tablet', 'capsule', 'liquid', 'injection', 'other'].map(f => (
                <button
                  key={f}
                  onClick={() => setForm(f)}
                  className={`py-4 rounded-2xl text-lg font-medium border-2 capitalize transition-colors
                    ${form === f ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-700'}`}
                >
                  {f === 'tablet' ? '💊' : f === 'capsule' ? '💊' : f === 'liquid' ? '🧴' : f === 'injection' ? '💉' : '🔵'} {f}
                </button>
              ))}
            </div>
            <div>
              <label className="text-base font-medium text-gray-700 mb-2 block">Pill Color (optional)</label>
              <input
                type="color"
                value={color || '#0066CC'}
                onChange={e => setColor(e.target.value)}
                className="w-full h-14 rounded-2xl border-2 border-gray-200 cursor-pointer"
              />
            </div>
            <button className="btn-primary" onClick={() => setStep(3)} disabled={!dosage.trim()}>
              Continue
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Schedule</h2>
            <p className="text-gray-500">When should you take this?</p>
            {schedules.map((s, i) => (
              <div key={i} className="card space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-medium text-gray-700">Time {i + 1}</label>
                  {schedules.length > 1 && (
                    <button onClick={() => removeTime(i)} className="text-red-400 text-sm min-h-0 w-auto px-2">Remove</button>
                  )}
                </div>
                <select
                  value={s.time_of_day}
                  onChange={e => updateSchedule(i, 'time_of_day', e.target.value)}
                  className="w-full border-2 border-gray-200 rounded-xl px-3 py-3 text-lg focus:border-blue-500 focus:outline-none"
                >
                  {TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={s.with_food}
                    onChange={e => updateSchedule(i, 'with_food', e.target.checked)}
                    className="w-6 h-6 rounded"
                  />
                  <span className="text-base text-gray-700">Take with food</span>
                </label>
              </div>
            ))}
            <button onClick={addTime} className="btn-outline text-base py-3">+ Add Another Time</button>
            <div>
              <label className="text-base font-medium text-gray-700 mb-2 block">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full border-2 border-gray-200 rounded-2xl px-4 py-4 text-lg focus:border-blue-500 focus:outline-none"
              />
            </div>
            <button className="btn-primary" onClick={() => setStep(4)}>Continue</button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Instructions & Refill</h2>
            <p className="text-gray-500">Optional details for this medication</p>
            <textarea
              value={instructions}
              onChange={e => setInstructions(e.target.value)}
              placeholder="e.g. Take with food, avoid sunlight, do not crush"
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-4 text-lg focus:border-blue-500 focus:outline-none h-28"
            />
            {/* Quantity tracking */}
            <div>
              <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 8, color: 'var(--text-primary)' }}>
                💊 Refill Tracking <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-tertiary)' }}>(optional)</span>
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text-tertiary)', display: 'block', marginBottom: 4 }}>Current quantity</label>
                  <input type="number" min="0" value={currentQuantity} onChange={e => setCurrentQuantity(e.target.value)}
                    placeholder="e.g. 30" className="input-field" style={{ fontSize: 16 }} />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text-tertiary)', display: 'block', marginBottom: 4 }}>Refill at (days left)</label>
                  <input type="number" min="0" value={refillQuantity} onChange={e => setRefillQuantity(e.target.value)}
                    placeholder="e.g. 7" className="input-field" style={{ fontSize: 16 }} />
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button className="btn-outline" onClick={() => setStep(5)}>Skip</button>
              <button className="btn-primary" onClick={checkInteractions} disabled={checkingInteractions}>
                {checkingInteractions ? 'Checking...' : 'Check Interactions →'}
              </button>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <h2 className="text-2xl font-bold">Review & Add</h2>

            <div className="card space-y-2">
              <p className="text-lg font-bold text-gray-900">{name}</p>
              {genericName && <p className="text-gray-500">{genericName}</p>}
              <p className="text-gray-700">{dosage} · {form}</p>
              <p className="text-gray-700">{schedules.map(s => s.time_of_day).join(', ')}</p>
              {instructions && <p className="text-amber-700 bg-amber-50 rounded-xl px-3 py-2 text-sm">{instructions}</p>}
            </div>

            {interactionResult && interactionResult.interactions.length > 0 && (
              <div className="card">
                <h3 className="font-bold text-gray-900 mb-3">Interaction Check</h3>
                <p className="text-gray-600 text-sm mb-3">{interactionResult.summary}</p>
                {interactionResult.urgentAction && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-3">
                    <p className="text-red-700 font-medium">{interactionResult.urgentAction}</p>
                  </div>
                )}
                {interactionResult.interactions
                  .filter(i => i.severity !== 'none')
                  .map((int, i) => (
                    <div key={i} className="border-t pt-3 first:border-t-0">
                      <p className={`font-semibold text-sm capitalize ${SEVERITY_COLORS[int.severity] || 'text-gray-700'}`}>
                        {int.severity}: {int.drug1} + {int.drug2}
                      </p>
                      <p className="text-sm text-gray-600">{int.effect}</p>
                      <p className="text-sm text-gray-500 mt-1">{int.recommendation}</p>
                    </div>
                  ))}
              </div>
            )}

            <button className="btn-primary" onClick={submit} disabled={addMutation.isPending}>
              {addMutation.isPending ? 'Adding...' : 'Add Medication'}
            </button>
          </div>
        )}
      </div>
    </div>
    </>
  );
}
