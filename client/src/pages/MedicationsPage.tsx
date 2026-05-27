import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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

export function MedicationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: meds, isLoading } = useQuery<Medication[]>({
    queryKey: ['medications'],
    queryFn: () => medicationsApi.list().then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => medicationsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      toast.success('Medication removed');
    },
  });

  function confirmDelete(med: Medication) {
    if (window.confirm(`Remove ${med.name} from your medications?`)) {
      deleteMutation.mutate(med.id);
    }
  }

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="bg-white border-b border-gray-100 px-6 py-4">
        <h1 className="text-2xl font-bold text-gray-900">My Medications</h1>
        <p className="text-gray-500 text-base mt-1">{meds?.length || 0} active medications</p>
      </div>

      <div className="px-6 py-5 flex-1">
        <button className="btn-primary mb-5" onClick={() => navigate('/medications/new')}>
          + Add New Medication
        </button>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2].map(i => <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />)}
          </div>
        ) : meds?.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-4">💊</div>
            <p className="text-xl text-gray-600">No medications yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {meds?.map(med => (
              <div key={med.id} className="card" onClick={() => navigate(`/medications/${med.id}`)}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center text-xl flex-shrink-0"
                      style={{ backgroundColor: med.color ? `${med.color}33` : '#e0f0ff' }}
                    >
                      💊
                    </div>
                    <div>
                      <p className="text-lg font-bold text-gray-900">{med.name}</p>
                      <p className="text-base text-gray-600">{med.dosage} · {med.form}</p>
                      {med.schedules && med.schedules.length > 0 && (
                        <p className="text-sm text-blue-600 mt-0.5">
                          {med.schedules.map(s => s.time_of_day).join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); confirmDelete(med); }}
                    className="text-red-400 hover:text-red-600 p-2 min-h-0 w-auto"
                    aria-label="Remove medication"
                  >
                    ✕
                  </button>
                </div>
                {med.instructions && (
                  <p className="text-sm text-amber-700 mt-2 bg-amber-50 rounded-xl px-3 py-2">
                    {med.instructions}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
