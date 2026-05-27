import React from 'react';

type Severity = 'none' | 'mild' | 'moderate' | 'severe' | 'contraindicated';

interface InteractionBadgeProps {
  severity: Severity;
  showLabel?: boolean;
}

const SEVERITY_STYLES: Record<Severity, string> = {
  none: 'bg-green-100 text-green-700',
  mild: 'bg-yellow-100 text-yellow-700',
  moderate: 'bg-orange-100 text-orange-700',
  severe: 'bg-red-100 text-red-700',
  contraindicated: 'bg-red-900 text-white',
};

const SEVERITY_ICONS: Record<Severity, string> = {
  none: '✓',
  mild: '!',
  moderate: '!!',
  severe: '!!!',
  contraindicated: '⛔',
};

export function InteractionBadge({ severity, showLabel = true }: InteractionBadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm font-semibold ${SEVERITY_STYLES[severity]}`}>
      <span>{SEVERITY_ICONS[severity]}</span>
      {showLabel && <span className="capitalize">{severity}</span>}
    </span>
  );
}
