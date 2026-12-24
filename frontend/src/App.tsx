import { Navigate, Route, Routes } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { AppShell, ProtectedRoute } from '@/components/layout';
import { EmptyState } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import type { NavLabelKey } from '@/components/layout/navItems';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { HomePage } from '@/pages/HomePage';

function RoutePlaceholder({ labelKey }: { labelKey: NavLabelKey }) {
  const { t } = useApp();
  return (
    <EmptyState
      icon={<Sparkles className="h-5 w-5" />}
      title={t.nav[labelKey]}
      description="This module route is wired inside the protected Style 11 AppShell and will be implemented in Phase 5."
    />
  );
}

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
        <Route path="/services" element={<RoutePlaceholder labelKey="services" />} />
        <Route path="/schemes" element={<RoutePlaceholder labelKey="schemes" />} />
        <Route path="/voice" element={<RoutePlaceholder labelKey="voice" />} />
        <Route path="/docscan" element={<RoutePlaceholder labelKey="docscan" />} />
        <Route path="/office-ready" element={<RoutePlaceholder labelKey="officeReady" />} />
        <Route path="/form-helper" element={<RoutePlaceholder labelKey="formHelper" />} />
        <Route path="/copilot" element={<RoutePlaceholder labelKey="copilot" />} />
        <Route path="/tracker" element={<RoutePlaceholder labelKey="tracker" />} />
        <Route path="/insights" element={<RoutePlaceholder labelKey="insights" />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
