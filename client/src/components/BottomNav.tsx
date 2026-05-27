import React from 'react';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: '🏠' },
  { to: '/medications', label: 'Meds', icon: '💊' },
  { to: '/interactions', label: 'Safety', icon: '⚠️' },
  { to: '/analytics', label: 'Stats', icon: '📊' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
];

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-[480px] mx-auto bg-white border-t border-gray-200 safe-area-bottom z-50">
      <div className="flex">
        {NAV_ITEMS.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center py-2 min-h-[60px] transition-colors
              ${isActive ? 'text-blue-600' : 'text-gray-500'}`
            }
          >
            <span className="text-2xl">{item.icon}</span>
            <span className="text-xs mt-0.5 font-medium">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
