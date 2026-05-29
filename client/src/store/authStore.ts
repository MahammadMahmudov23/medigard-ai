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
      const stored = localStorage.getItem('qaygi_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  })(),
  token: localStorage.getItem('qaygi_token'),
  isLargeText: localStorage.getItem('qaygi_large_text') === 'true',
  isHighContrast: localStorage.getItem('qaygi_high_contrast') === 'true',

  setAuth: (user, token) => {
    localStorage.setItem('qaygi_token', token);
    localStorage.setItem('qaygi_user', JSON.stringify(user));
    set({ user, token });
  },

  clearAuth: () => {
    localStorage.removeItem('qaygi_token');
    localStorage.removeItem('qaygi_user');
    set({ user: null, token: null });
  },

  toggleLargeText: () =>
    set((state) => {
      const next = !state.isLargeText;
      localStorage.setItem('qaygi_large_text', String(next));
      document.documentElement.classList.toggle('large-text', next);
      return { isLargeText: next };
    }),

  toggleHighContrast: () =>
    set((state) => {
      const next = !state.isHighContrast;
      localStorage.setItem('qaygi_high_contrast', String(next));
      document.documentElement.classList.toggle('high-contrast', next);
      return { isHighContrast: next };
    }),
}));
