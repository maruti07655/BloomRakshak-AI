import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { ThemeProvider } from './contexts/ThemeContext.jsx';
import { ToastProvider } from './contexts/ToastContext.jsx';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { PublicLayout } from './layouts/PublicLayout.jsx';
import { DashboardLayout } from './layouts/DashboardLayout.jsx';
import { SmartShellLayout } from './layouts/SmartShellLayout.jsx';
import { ProtectedRoute } from './components/common/ProtectedRoute.jsx';
import { SkeletonCard } from './components/common/SkeletonLoader.jsx';

const LandingPage = lazy(() => import('./pages/LandingPage.jsx').then((m) => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx').then((m) => ({ default: m.ForgotPasswordPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx').then((m) => ({ default: m.DashboardPage })));
const ScannerPage = lazy(() => import('./pages/ScannerPage.jsx').then((m) => ({ default: m.ScannerPage })));
const AssistantPage = lazy(() => import('./pages/AssistantPage.jsx').then((m) => ({ default: m.AssistantPage })));
const WeatherRiskPage = lazy(() => import('./pages/WeatherRiskPage.jsx').then((m) => ({ default: m.WeatherRiskPage })));
const RegionalMapPage = lazy(() => import('./pages/RegionalMapPage.jsx').then((m) => ({ default: m.RegionalMapPage })));
const CropsPage = lazy(() => import('./pages/CropsPage.jsx').then((m) => ({ default: m.CropsPage })));
const HistoryPage = lazy(() => import('./pages/HistoryPage.jsx').then((m) => ({ default: m.HistoryPage })));
const ScanDetailPage = lazy(() => import('./pages/ScanDetailPage.jsx').then((m) => ({ default: m.ScanDetailPage })));
const EconomicEstimatorPage = lazy(() => import('./pages/EconomicEstimatorPage.jsx').then((m) => ({ default: m.EconomicEstimatorPage })));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage.jsx').then((m) => ({ default: m.NotificationsPage })));
const ExpertReviewPage = lazy(() => import('./pages/ExpertReviewPage.jsx').then((m) => ({ default: m.ExpertReviewPage })));
const KnowledgeCenterPage = lazy(() => import('./pages/KnowledgeCenterPage.jsx').then((m) => ({ default: m.KnowledgeCenterPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx').then((m) => ({ default: m.SettingsPage })));
const ServiceStatusPage = lazy(() => import('./pages/ServiceStatusPage.jsx').then((m) => ({ default: m.ServiceStatusPage })));
const PresentationModePage = lazy(() => import('./pages/PresentationModePage.jsx').then((m) => ({ default: m.PresentationModePage })));

function RouteFallback() {
  return (
    <div className="max-w-4xl mx-auto p-6 space-y-4">
      <SkeletonCard lines={4} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  {/* Public Routes */}
                  <Route element={<PublicLayout />}>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  </Route>

                  {/* Shared Routes (Public header when logged out, Workspace sidebar when logged in/demo) */}
                  <Route element={<SmartShellLayout />}>
                    <Route path="/knowledge" element={<KnowledgeCenterPage />} />
                    <Route path="/status" element={<ServiceStatusPage />} />
                    <Route path="/map" element={<RegionalMapPage />} />
                  </Route>

                  {/* Protected / Demo Workspace Routes */}
                  <Route
                    element={
                      <ProtectedRoute>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/scanner" element={<ScannerPage />} />
                    <Route path="/assistant" element={<AssistantPage />} />
                    <Route path="/weather-risk" element={<WeatherRiskPage />} />
                    <Route path="/crops" element={<CropsPage />} />
                    <Route path="/history" element={<HistoryPage />} />
                    <Route path="/history/:scanId" element={<ScanDetailPage />} />
                    <Route path="/economic" element={<EconomicEstimatorPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                    <Route path="/expert-review" element={<ExpertReviewPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/presentation" element={<PresentationModePage />} />
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
