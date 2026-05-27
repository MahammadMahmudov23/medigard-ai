import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore';
import { BottomNav } from './components/BottomNav';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { SetupPage } from './pages/SetupPage';
import { MedicationsPage } from './pages/MedicationsPage';
import { AddMedicationPage } from './pages/AddMedicationPage';
import { InteractionsPage } from './pages/InteractionsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ScanPage } from './pages/ScanPage';
import { SettingsPage } from './pages/SettingsPage';
import { EmergencyPage } from './pages/EmergencyPage';
import { useNotifications } from './hooks/useNotifications';
import { useAccessibility } from './hooks/useAccessibility';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

function AuthenticatedApp() {
  const { token } = useAuthStore();
  useNotifications(!!token);
  useAccessibility();

  if (!token) return <Navigate to="/login" replace />;

  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/medications" element={<MedicationsPage />} />
        <Route path="/medications/new" element={<AddMedicationPage />} />
        <Route path="/interactions" element={<InteractionsPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/scan" element={<ScanPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/emergency" element={<EmergencyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <BottomNav />
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/setup" element={<SetupPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/*" element={<AuthenticatedApp />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          style: { fontSize: '16px', borderRadius: '16px', padding: '14px 18px' },
          duration: 4000,
        }}
      />
    </QueryClientProvider>
  );
}
