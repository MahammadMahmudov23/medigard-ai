import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { medicationsApi } from '../services/api';
import { useAuthStore } from '../store/authStore';

interface Medication {
  id: number;
  name: string;
  dosage: string;
  form: string;
  instructions?: string;
  schedules?: Array<{ time_of_day: string }>;
}

export function EmergencyPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const { data: meds } = useQuery<Medication[]>({
    queryKey: ['medications'],
    queryFn: () => medicationsApi.list().then(r => r.data),
  });

  function readAloud() {
    if (!window.speechSynthesis) return;
    const text = [
      `This is ${user?.name}.`,
      `Current medications:`,
      ...(meds?.map(m => `${m.name}, ${m.dosage}`) || ['None']),
      user?.emergency_contact ? `Emergency contact: ${user.emergency_contact}` : '',
    ].filter(Boolean).join('. ');

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="flex flex-col min-h-screen bg-red-50">
      <div className="bg-red-600 text-white px-6 py-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-white text-lg min-h-0">← Back</button>
          <h1 className="text-xl font-bold">🆘 Emergency Info</h1>
        </div>
      </div>

      <div className="px-6 py-5 space-y-5">
        <div className="bg-red-100 border-2 border-red-300 rounded-2xl p-4 text-center">
          <p className="text-red-700 font-bold text-lg">Show this screen to emergency responders</p>
        </div>

        {/* Patient info */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-3">Patient</h2>
          <p className="text-2xl font-bold text-blue-700">{user?.name}</p>
          {user?.date_of_birth && (
            <p className="text-gray-600 mt-1">Born: {user.date_of_birth}</p>
          )}
        </div>

        {/* Medications list */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-3">Current Medications</h2>
          {meds?.length === 0 ? (
            <p className="text-gray-500">No medications on file</p>
          ) : (
            <div className="space-y-3">
              {meds?.map(med => (
                <div key={med.id} className="border-b pb-3 last:border-b-0">
                  <p className="text-lg font-bold text-gray-900">{med.name}</p>
                  <p className="text-gray-600">{med.dosage} · {med.form}</p>
                  {med.instructions && (
                    <p className="text-sm text-amber-700 mt-0.5">{med.instructions}</p>
                  )}
                  {med.schedules && med.schedules.length > 0 && (
                    <p className="text-sm text-gray-500 mt-0.5">
                      Times: {med.schedules.map(s => s.time_of_day).join(', ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Emergency contact */}
        {user?.emergency_contact && (
          <div className="card">
            <h2 className="text-xl font-bold text-gray-900 mb-2">Emergency Contact</h2>
            <p className="text-lg text-gray-800">{user.emergency_contact}</p>
          </div>
        )}

        {/* Read aloud button */}
        {window.speechSynthesis && (
          <button className="btn-primary bg-red-600 active:bg-red-700" onClick={readAloud}>
            🔊 Read Aloud
          </button>
        )}
      </div>
    </div>
  );
}
