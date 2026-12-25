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
const SchemesPage = lazy(() =>
  import('@/pages/SchemesPage').then((m) => ({ default: m.SchemesPage }))
);
const VoicePage = lazy(() => import('@/pages/VoicePage').then((m) => ({ default: m.VoicePage })));
const DocScanPage = lazy(() =>
  import('@/pages/DocScanPage').then((m) => ({ default: m.DocScanPage }))
);
const OfficeReadyPage = lazy(() =>
  import('@/pages/OfficeReadyPage').then((m) => ({ default: m.OfficeReadyPage }))
);
const FormHelperPage = lazy(() =>
  import('@/pages/FormHelperPage').then((m) => ({ default: m.FormHelperPage }))
);
const CoPilotPage = lazy(() =>
  import('@/pages/CoPilotPage').then((m) => ({ default: m.CoPilotPage }))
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
          <Route path="/schemes" element={<SchemesPage />} />
          <Route path="/voice" element={<VoicePage />} />
          <Route path="/docscan" element={<DocScanPage />} />
          <Route path="/office-ready" element={<OfficeReadyPage />} />
          <Route path="/form-helper" element={<FormHelperPage />} />
          <Route path="/copilot" element={<CoPilotPage />} />
          <Route path="/tracker" element={<TrackerPage />} />
          <Route path="/insights" element={<InsightsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
