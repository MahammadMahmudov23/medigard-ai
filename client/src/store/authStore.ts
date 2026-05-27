import { create } from 'zustand';

interface User {
  id: number;
  name: string;
  date_of_birth?: string;
  emergency_contact?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLargeText: boolean;
  isHighContrast: boolean;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;
  toggleLargeText: () => void;
  toggleHighContrast: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: (() => {
    try {
      const stored = localStorage.getItem('medigard_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  })(),
  token: localStorage.getItem('medigard_token'),
  isLargeText: localStorage.getItem('medigard_large_text') === 'true',
  isHighContrast: localStorage.getItem('medigard_high_contrast') === 'true',

  setAuth: (user, token) => {
    localStorage.setItem('medigard_token', token);
    localStorage.setItem('medigard_user', JSON.stringify(user));
    set({ user, token });
  },

  clearAuth: () => {
    localStorage.removeItem('medigard_token');
    localStorage.removeItem('medigard_user');
    set({ user: null, token: null });
  },

  toggleLargeText: () =>
    set((state) => {
      const next = !state.isLargeText;
      localStorage.setItem('medigard_large_text', String(next));
      document.documentElement.classList.toggle('large-text', next);
      return { isLargeText: next };
    }),

  toggleHighContrast: () =>
    set((state) => {
      const next = !state.isHighContrast;
      localStorage.setItem('medigard_high_contrast', String(next));
      document.documentElement.classList.toggle('high-contrast', next);
      return { isHighContrast: next };
    }),
}));
