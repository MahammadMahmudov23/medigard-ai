import React, { useState } from 'react';

interface PINPadProps {
  onComplete: (pin: string) => void;
  label?: string;
}

export function PINPad({ onComplete, label = 'Enter PIN' }: PINPadProps) {
  const [pin, setPin] = useState('');

  function press(digit: string) {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    if (next.length === 4) {
      setTimeout(() => {
        onComplete(next);
        setPin('');
      }, 150);
    }
  }

  function backspace() {
    setPin(p => p.slice(0, -1));
  }

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-lg font-medium text-gray-600">{label}</p>
      <div className="flex gap-4">
        {[0, 1, 2, 3].map(i => (
          <div
            key={i}
            className={`w-5 h-5 rounded-full border-2 transition-colors ${
              i < pin.length ? 'bg-blue-600 border-blue-600' : 'border-gray-400'
            }`}
          />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3 w-full max-w-xs">
        {digits.map((d, i) => (
          <button
            key={i}
            onClick={() => d === '⌫' ? backspace() : d ? press(d) : undefined}
            disabled={!d}
            className={`h-16 text-2xl font-semibold rounded-2xl transition-all active:scale-95
              ${d === '⌫'
                ? 'bg-gray-100 text-gray-700 active:bg-gray-200'
                : d
                ? 'bg-blue-50 text-blue-800 active:bg-blue-100'
                : 'invisible'
              }`}
            aria-label={d === '⌫' ? 'Delete' : d}
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}
