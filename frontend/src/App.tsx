import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell, ProtectedRoute } from '@/components/layout';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { HomePage } from '@/pages/HomePage';
import { ServicesPage } from '@/pages/ServicesPage';
import { SchemesPage } from '@/pages/SchemesPage';
import { VoicePage } from '@/pages/VoicePage';
import { DocScanPage } from '@/pages/DocScanPage';
import { OfficeReadyPage } from '@/pages/OfficeReadyPage';
import { FormHelperPage } from '@/pages/FormHelperPage';
import { CoPilotPage } from '@/pages/CoPilotPage';
import { TrackerPage } from '@/pages/TrackerPage';
import { InsightsPage } from '@/pages/InsightsPage';

export default function App() {
  return (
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
  );
}
