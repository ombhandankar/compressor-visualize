import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { routerBasename } from './lib/assetUrl';
import { loadBundle } from './lib/loadBundle';
import { JourneyShell } from './shell/JourneyShell';
import { StopView } from './stops/StopView';
import { useJourneyStore } from './store/journeyStore';

function HomeRedirect() {
  return <Navigate to="/journey/0" replace />;
}

function AppRoutes() {
  const setBundle = useJourneyStore((s) => s.setBundle);
  const setBundleError = useJourneyStore((s) => s.setBundleError);

  useEffect(() => {
    loadBundle()
      .then(({ bundle, root }) => setBundle(bundle, root))
      .catch((err: unknown) => {
        setBundleError(err instanceof Error ? err.message : String(err));
      });
  }, [setBundle, setBundleError]);

  return (
    <Routes>
      <Route path="/" element={<JourneyShell />}>
        <Route index element={<HomeRedirect />} />
        <Route path="journey/:stopId" element={<StopView />} />
      </Route>
      <Route path="*" element={<Navigate to="/journey/0" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={routerBasename()}>
      <AppRoutes />
    </BrowserRouter>
  );
}
