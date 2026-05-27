import React from 'react';

interface PillCardProps {
  name: string;
  dosage: string;
  form: string;
  color?: string;
  timeOfDay: string;
  withFood?: boolean;
  status: 'pending' | 'taken' | 'skipped' | 'missed';
  onTake?: () => void;
  onSkip?: () => void;
  instructions?: string;
}

const STATUS_STYLES = {
  pending: 'bg-blue-50 border-blue-200',
  taken: 'bg-green-50 border-green-200',
  skipped: 'bg-gray-50 border-gray-200',
  missed: 'bg-red-50 border-red-200',
};

const STATUS_BADGES = {
  pending: 'bg-blue-100 text-blue-700',
  taken: 'bg-green-100 text-green-700',
  skipped: 'bg-gray-100 text-gray-600',
  missed: 'bg-red-100 text-red-700',
};

const FORM_ICONS: Record<string, string> = {
  tablet: '💊',
  capsule: '💊',
  liquid: '🧴',
  injection: '💉',
  other: '💊',
};

export function PillCard({ name, dosage, form, color, timeOfDay, withFood, status, onTake, onSkip, instructions }: PillCardProps) {
  return (
    <div className={`rounded-2xl border-2 p-4 ${STATUS_STYLES[status]} transition-all`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-2xl flex-shrink-0"
            style={{ backgroundColor: color ? `${color}33` : '#e0f0ff' }}
          >
            {FORM_ICONS[form] || '💊'}
          </div>
          <div>
            <p className="text-lg font-bold text-gray-900">{name}</p>
            <p className="text-base text-gray-600">{dosage} · {timeOfDay}</p>
            {withFood && <p className="text-sm text-amber-600 mt-0.5">Take with food</p>}
            {instructions && <p className="text-sm text-gray-500 mt-0.5">{instructions}</p>}
          </div>
        </div>
        <span className={`px-2 py-1 rounded-full text-sm font-medium flex-shrink-0 ${STATUS_BADGES[status]}`}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      </div>

      {status === 'pending' && (
        <div className="flex gap-2 mt-3">
          <button onClick={onTake} className="btn-success py-3 text-base">
            Take Now
          </button>
          <button
            onClick={onSkip}
            className="flex-1 border-2 border-gray-300 text-gray-600 font-semibold rounded-2xl py-3 text-base min-h-[48px] active:bg-gray-50"
          >
            Skip
          </button>
        </div>
      )}
    </div>
  );
}
