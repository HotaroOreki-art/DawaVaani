import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { CapturePage } from '../features/capture/CapturePage';
import { DeliveryPage } from '../features/delivery/DeliveryPage';
import { GuidesPage } from '../features/guides/GuidesPage';
import { HistoryPage } from '../features/history/HistoryPage';
import { OverviewPage } from '../features/overview/OverviewPage';
import { PatientMobilePage } from '../features/patient/PatientMobilePage';
import { RxPatientPage } from '../features/patient/RxPatientPage';
import { ReviewPage } from '../features/review/ReviewPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { DemoStoreProvider } from '../hooks/useDemoStore';

export function AppRouter() {
  return (
    <DemoStoreProvider>
      <BrowserRouter>
        <Routes>
          {/* Patient Mobile Route - standalone accessible view */}
          <Route path="/rx/:rxId" element={<RxPatientPage />} />
          <Route path="/patient/:token" element={<PatientMobilePage />} />
          <Route path="/patient" element={<PatientMobilePage />} />

          {/* Clinician Workspace Shell */}
          <Route element={<AppShell />}>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/capture" element={<CapturePage />} />
            <Route path="/review" element={<ReviewPage />} />
            <Route path="/deliver" element={<DeliveryPage />} />
            <Route path="/guides" element={<GuidesPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<OverviewPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </DemoStoreProvider>
  );
}
