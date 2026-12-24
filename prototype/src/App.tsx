import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { Onboarding } from './components/features/Onboarding';
import { HomeHub } from './components/features/HomeHub';
import { ServiceDetail, ServiceExplorer } from './components/features/ServiceExplorer';
import { SchemeMatcher } from './components/features/SchemeMatcher';
import { VoiceAssist } from './components/features/VoiceAssist';
import { DocScanAI } from './components/features/DocScanAI';
import { OfficeReady } from './components/features/OfficeReady';
import { FlexiLangForm } from './components/features/FlexiLangForm';
import { TrustedCoPilot } from './components/features/TrustedCoPilot';
import { InsightsHub } from './components/features/InsightsHub';

const AppContent: React.FC = () => {
  const { onboarded, route } = useApp();
  const reducedMotion = useReducedMotion();

  if (!onboarded) {
    return <Onboarding />;
  }

  const renderRoute = () => {
    switch (route) {
      case 'home':
        return <HomeHub />;
      case 'services':
        return <ServiceExplorer />;
      case 'service-detail':
        return <ServiceDetail />;
      case 'schemes':
        return <SchemeMatcher />;
      case 'voice':
        return <VoiceAssist />;
      case 'scan':
        return <DocScanAI />;
      case 'office-ready':
        return <OfficeReady />;
      case 'form-helper':
        return <FlexiLangForm />;
      case 'copilot':
        return <TrustedCoPilot />;
      case 'insights':
        return <InsightsHub />;
      default:
        return <HomeHub />;
    }
  };

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={route}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: reducedMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
        >
          {renderRoute()}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
