import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '../services/api';

interface AdherenceData {
  overall_rate: number;
  total_doses: number;
  taken_doses: number;
  by_medication: Array<{ medication_id: number; name: string; rate: number; taken: number; total: number }>;
  period_days: number;
}

interface StreakData {
  current_streak: number;
  longest_streak: number;
}

function getEncouragement(rate: number): string {
  if (rate >= 90) return "Excellent work! Keep it up!";
  if (rate >= 75) return "Good job! You're doing well.";
  if (rate >= 60) return "You're making progress. Try to take all doses on time.";
  return "Don't give up! Every dose counts for your health.";
}

export function AnalyticsPage() {
  const { data: adherence, isLoading: loadingAdherence } = useQuery<AdherenceData>({
    queryKey: ['adherence-30'],
    queryFn: () => analyticsApi.adherence(30).then(r => r.data),
  });

  const { data: streaks } = useQuery<StreakData>({
    queryKey: ['streaks'],
    queryFn: () => analyticsApi.streaks().then(r => r.data),
  });

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="bg-white border-b border-gray-100 px-6 py-4">
        <h1 className="text-2xl font-bold text-gray-900">My Progress</h1>
        <p className="text-gray-500 text-base mt-1">Last 30 days</p>
      </div>

      <div className="px-6 py-5 space-y-5">
        {/* Overall adherence */}
        <div className="card text-center">
          <p className="text-5xl font-bold text-blue-600 mb-1">
            {loadingAdherence ? '--' : `${adherence?.overall_rate ?? 0}%`}
          </p>
          <p className="text-gray-600 text-lg">Overall Adherence</p>
          <p className="text-gray-400 text-sm mt-1">
            {adherence?.taken_doses || 0} of {adherence?.total_doses || 0} doses taken
          </p>
          {adherence && (
            <p className="mt-3 text-blue-700 font-medium">
              {getEncouragement(adherence.overall_rate)}
            </p>
          )}
        </div>

        {/* Streaks */}
        <div className="grid grid-cols-2 gap-3">
          <div className="card text-center">
            <p className="text-4xl font-bold text-emerald-600">{streaks?.current_streak ?? 0}</p>
            <p className="text-gray-600 mt-1">Day Streak</p>
            <p className="text-xs text-gray-400">Current</p>
          </div>
          <div className="card text-center">
            <p className="text-4xl font-bold text-blue-600">{streaks?.longest_streak ?? 0}</p>
            <p className="text-gray-600 mt-1">Best Streak</p>
            <p className="text-xs text-gray-400">All time</p>
          </div>
        </div>

        {/* Per-medication adherence */}
        {adherence?.by_medication && adherence.by_medication.length > 0 && (
          <div className="card">
            <h2 className="text-xl font-bold text-gray-900 mb-4">By Medication</h2>
            <div className="space-y-4">
              {adherence.by_medication.map(med => (
                <div key={med.medication_id}>
                  <div className="flex justify-between mb-1">
                    <span className="text-base font-medium text-gray-800">{med.name}</span>
                    <span className="text-base font-bold" style={{
                      color: med.rate >= 80 ? '#00A86B' : med.rate >= 60 ? '#FF8C00' : '#FF4444'
                    }}>{med.rate}%</span>
                  </div>
                  <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${med.rate}%`,
                        backgroundColor: med.rate >= 80 ? '#00A86B' : med.rate >= 60 ? '#FF8C00' : '#FF4444',
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{med.taken} of {med.total} doses</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {(!adherence?.by_medication?.length) && !loadingAdherence && (
          <div className="text-center py-8">
            <p className="text-5xl mb-3">📊</p>
            <p className="text-xl text-gray-600">No data yet</p>
            <p className="text-gray-400 mt-2">Start taking your medications to see stats</p>
          </div>
        )}
      </div>
    </div>
  );
}
