import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { prescriptionsApi, medicationsApi } from '../services/api';
import toast from 'react-hot-toast';

interface ParsedMedication {
  name: string;
  dosage: string;
  frequency: string;
  times: string[];
  instructions?: string;
}

export function ScanPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<{ parsed?: { medications: ParsedMedication[] }; ocrText?: string } | null>(null);
  const [adding, setAdding] = useState(false);

  const scanMutation = useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData();
      fd.append('image', file);
      return prescriptionsApi.scan(fd);
    },
    onSuccess: (data) => {
      setResult(data.data);
    },
    onError: () => toast.error('Failed to process image'),
  });

  function handleFile(file: File) {
    const url = URL.createObjectURL(file);
    setPreview(url);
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
      } catch {
        // skip failed ones
      }
    }
    queryClient.invalidateQueries({ queryKey: ['medications'] });
    queryClient.invalidateQueries({ queryKey: ['schedule-today'] });
    toast.success(`Added ${added} medication${added !== 1 ? 's' : ''}!`);
    navigate('/medications');
    setAdding(false);
  }

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="bg-white border-b border-gray-100 px-6 py-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-blue-600 text-lg min-h-0">← Back</button>
          <h1 className="text-xl font-bold text-gray-900">Scan Prescription</h1>
        </div>
      </div>

      <div className="px-6 py-6 space-y-5">
        {!preview ? (
          <div
            className="border-2 border-dashed border-gray-300 rounded-2xl p-10 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            <div className="text-5xl mb-3">📷</div>
            <p className="text-xl font-medium text-gray-700">Take or upload photo</p>
            <p className="text-gray-400 mt-2">Prescription, medication bottle, or label</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative">
              <img src={preview} alt="Prescription" className="w-full rounded-2xl object-cover max-h-64" />
              <button
                onClick={() => { setPreview(null); setResult(null); }}
                className="absolute top-2 right-2 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow min-h-0 text-sm"
              >
                ✕
              </button>
            </div>

            {scanMutation.isPending && (
              <div className="card text-center py-6">
                <div className="text-4xl mb-3 animate-pulse">🔍</div>
                <p className="text-lg font-medium text-gray-700">Reading prescription...</p>
                <p className="text-gray-400 text-sm mt-1">This may take a moment</p>
              </div>
            )}

            {result && !scanMutation.isPending && (
              <div className="space-y-4">
                {result.parsed?.medications && result.parsed.medications.length > 0 ? (
                  <>
                    <h2 className="text-xl font-bold text-gray-900">
                      Found {result.parsed.medications.length} medication{result.parsed.medications.length !== 1 ? 's' : ''}
                    </h2>
                    <div className="space-y-3">
                      {result.parsed.medications.map((med, i) => (
                        <div key={i} className="card">
                          <p className="text-lg font-bold text-gray-900">{med.name}</p>
                          <p className="text-gray-600">{med.dosage} · {med.frequency}</p>
                          {med.instructions && (
                            <p className="text-sm text-amber-700 mt-1">{med.instructions}</p>
                          )}
                        </div>
                      ))}
                    </div>
                    <button className="btn-primary" onClick={addAllMedications} disabled={adding}>
                      {adding ? 'Adding...' : 'Add All to My Medications'}
                    </button>
                  </>
                ) : (
                  <div className="card text-center py-6">
                    <p className="text-5xl mb-3">😕</p>
                    <p className="text-lg font-medium text-gray-700">Couldn't read medications</p>
                    <p className="text-gray-400 text-sm mt-1">Try a clearer image or add manually</p>
                    <button className="btn-outline mt-4" onClick={() => navigate('/medications/new')}>
                      Add Manually
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={e => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
      </div>
    </div>
  );
}
