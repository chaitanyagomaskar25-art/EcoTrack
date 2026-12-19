import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import AppShell from './components/layout/AppShell.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoadingSpinner from './components/ui/LoadingSpinner.jsx';

const LoginPage = lazy(() => import('./pages/auth/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage.jsx'));
const DashboardPage = lazy(() => import('./pages/app/DashboardPage.jsx'));
const CalculatorPage = lazy(() => import('./pages/app/CalculatorPage.jsx'));
const ActivitiesPage = lazy(() => import('./pages/app/ActivitiesPage.jsx'));
const WastePage = lazy(() => import('./pages/app/WastePage.jsx'));
const SimulatorPage = lazy(() => import('./pages/app/SimulatorPage.jsx'));
const CoachPage = lazy(() => import('./pages/app/CoachPage.jsx'));
const GoalsPage = lazy(() => import('./pages/app/GoalsPage.jsx'));
const ChallengesPage = lazy(() => import('./pages/app/ChallengesPage.jsx'));
const SettingsPage = lazy(() => import('./pages/app/SettingsPage.jsx'));

function RouteFallback() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center">
      <LoadingSpinner size="md" label="Loading workspace..." />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route path="/app" element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route index element={<Navigate to="/app/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="calculator" element={<CalculatorPage />} />
                <Route path="activities" element={<ActivitiesPage />} />
                <Route path="waste" element={<WastePage />} />
                <Route path="simulator" element={<SimulatorPage />} />
                <Route path="coach" element={<CoachPage />} />
                <Route path="goals" element={<GoalsPage />} />
                <Route path="challenges" element={<ChallengesPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
