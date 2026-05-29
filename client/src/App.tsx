import { lazy, Suspense, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence } from 'framer-motion';
import { useAuthStore } from './store/authStore';
import { BottomNav } from './components/BottomNav';
import { LeylaBubble } from './components/Leyla/LeylaBubble';
import { InstallPrompt } from './components/InstallPrompt';
import { RatingModal } from './components/RatingModal';
import { useNotifications } from './hooks/useNotifications';
import { useAccessibility } from './hooks/useAccessibility';

const HomePage = lazy(() => import('./pages/HomePage').then(m => ({ default: m.HomePage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then(m => ({ default: m.AuthPage })));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage').then(m => ({ default: m.OnboardingPage })));
const MedicationsPage = lazy(() => import('./pages/MedicationsPage').then(m => ({ default: m.MedicationsPage })));
const AddMedicationPage = lazy(() => import('./pages/AddMedicationPage').then(m => ({ default: m.AddMedicationPage })));
const InteractionsPage = lazy(() => import('./pages/InteractionsPage').then(m => ({ default: m.InteractionsPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then(m => ({ default: m.AnalyticsPage })));
const ScanPage = lazy(() => import('./pages/ScanPage').then(m => ({ default: m.ScanPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const EmergencyPage = lazy(() => import('./pages/EmergencyPage').then(m => ({ default: m.EmergencyPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

function PageLoader() {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      minHeight: '100svh', background: 'var(--bg-base)',
    }}>
      <div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} />
    </div>
  );
}

const AdminPage = lazy(() => import('./pages/AdminPage').then(m => ({ default: m.AdminPage })));
const EmergencyCardPage = lazy(() => import('./pages/EmergencyCardPage').then(m => ({ default: m.EmergencyCardPage })));
const CarePartnerPage = lazy(() => import('./pages/CarePartnerPage').then(m => ({ default: m.CarePartnerPage })));

function AuthenticatedApp() {
  const { token } = useAuthStore();
  const [ratingTrigger, setRatingTrigger] = useState<string | null>(null);
  useNotifications(!!token);
  useAccessibility();

  useEffect(() => {
    function onShowRating(e: Event) {
      const trigger = (e as CustomEvent).detail?.trigger || 'leyla_messages';
      setRatingTrigger(trigger);
    }
    window.addEventListener('qaygi:show-rating', onShowRating);
    return () => window.removeEventListener('qaygi:show-rating', onShowRating);
  }, []);

  if (!token) return <Navigate to="/login" replace />;

  return (
    <>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/medications" element={<MedicationsPage />} />
          <Route path="/medications/new" element={<AddMedicationPage />} />
          <Route path="/interactions" element={<InteractionsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/scan" element={<ScanPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/emergency" element={<EmergencyPage />} />
          <Route path="/emergency-card" element={<EmergencyCardPage />} />
          <Route path="/care-partners" element={<CarePartnerPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <BottomNav />
      <LeylaBubble />
      <InstallPrompt />
      <AnimatePresence>
        {ratingTrigger && (
          <RatingModal trigger={ratingTrigger} onClose={() => setRatingTrigger(null)} />
        )}
      </AnimatePresence>
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename="/app">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route path="/setup" element={<Navigate to="/login" replace />} />
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/admin/*" element={<AdminPage />} />
            <Route path="/*" element={<AuthenticatedApp />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            fontSize: '14px',
            borderRadius: '14px',
            padding: '12px 18px',
            background: '#1a2235',
            color: '#F0F4FF',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          },
          duration: 4000,
        }}
      />
    </QueryClientProvider>
  );
}
