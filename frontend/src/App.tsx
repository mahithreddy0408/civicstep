import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppShell, ProtectedRoute } from '@/components/layout';

const LoginPage = lazy(() => import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const SignupPage = lazy(() =>
  import('@/pages/SignupPage').then((m) => ({ default: m.SignupPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const HomePage = lazy(() => import('@/pages/HomePage').then((m) => ({ default: m.HomePage })));
const ServicesPage = lazy(() =>
  import('@/pages/ServicesPage').then((m) => ({ default: m.ServicesPage }))
);
const DocScanPage = lazy(() =>
  import('@/pages/DocScanPage').then((m) => ({ default: m.DocScanPage }))
);
const ChecklistPage = lazy(() =>
  import('@/pages/ChecklistPage').then((m) => ({ default: m.ChecklistPage }))
);
const RenewalAlertsPage = lazy(() =>
  import('@/pages/RenewalAlertsPage').then((m) => ({ default: m.RenewalAlertsPage }))
);
const OfficeLocatorPage = lazy(() =>
  import('@/pages/OfficeLocatorPage').then((m) => ({ default: m.OfficeLocatorPage }))
);
const FamilyProfilesPage = lazy(() =>
  import('@/pages/FamilyProfilesPage').then((m) => ({ default: m.FamilyProfilesPage }))
);
const DigiLockerGuidePage = lazy(() =>
  import('@/pages/DigiLockerGuidePage').then((m) => ({ default: m.DigiLockerGuidePage }))
);
const FormHelperPage = lazy(() =>
  import('@/pages/FormHelperPage').then((m) => ({ default: m.FormHelperPage }))
);
const TrackerPage = lazy(() =>
  import('@/pages/TrackerPage').then((m) => ({ default: m.TrackerPage }))
);
const InsightsPage = lazy(() =>
  import('@/pages/InsightsPage').then((m) => ({ default: m.InsightsPage }))
);

function RouteLoader() {
  return (
    <div className="flex min-h-[240px] items-center justify-center text-[var(--muted)]">
      <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-teal)]" />
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        {/* Protected App Routes */}
        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<HomePage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/docscan" element={<DocScanPage />} />
          <Route path="/checklist" element={<ChecklistPage />} />
          <Route path="/digilocker" element={<DigiLockerGuidePage />} />
          <Route path="/renewals" element={<RenewalAlertsPage />} />
          <Route path="/offices" element={<OfficeLocatorPage />} />
          <Route path="/family" element={<FamilyProfilesPage />} />
          <Route path="/form-helper" element={<FormHelperPage />} />
          <Route path="/tracker" element={<TrackerPage />} />
          <Route path="/insights" element={<InsightsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
