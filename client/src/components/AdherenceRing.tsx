import React from 'react';

interface AdherenceRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
}

export function AdherenceRing({ percentage, size = 120, strokeWidth = 12 }: AdherenceRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;

  const color = percentage >= 80 ? '#00A86B' : percentage >= 60 ? '#FF8C00' : '#FF4444';

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div className="absolute" style={{ marginTop: size / 2 - 20 }}>
        {/* centered label below handled by parent */}
      </div>
      <p className="text-2xl font-bold mt-1" style={{ color }}>{percentage}%</p>
      <p className="text-sm text-gray-500">Today</p>
    </div>
  );
}
