import { Outlet, useNavigate, useParams } from 'react-router-dom';
import { useEffect } from 'react';
import { EvidencePanel } from './EvidencePanel';
import { PipelineRail } from './PipelineRail';
import { getStop, parseStopParam } from '../lib/routes';
import { useJourneyStore } from '../store/journeyStore';

export function JourneyShell() {
  const { stopId: stopParam } = useParams();
  const navigate = useNavigate();
  const bundleError = useJourneyStore((s) => s.bundleError);
  const deviated = useJourneyStore((s) => s.deviatedFromCanonical);
  const resetToCanonical = useJourneyStore((s) => s.resetToCanonical);

  const stopId = parseStopParam(stopParam);
  const stop = stopId !== null ? getStop(stopId) : undefined;

  useEffect(() => {
    if (stop) {
      document.title = `${stop.question} — Inside H.264`;
    }
  }, [stop]);

  if (stopId === null) {
    return (
      <main className="journey-shell">
        <p>Unknown stop.</p>
        <button type="button" onClick={() => navigate('/journey/0')}>
          Start at Stop 0
        </button>
      </main>
    );
  }

  return (
    <div className="journey-shell">
      <header className="journey-header">
        <PipelineRail />
        <EvidencePanel />
      </header>
      {bundleError && (
        <div className="bundle-error" role="alert">
          {bundleError}
        </div>
      )}
      {deviated && (
        <div className="deviation-banner">
          <span>You are exploring away from the canonical encode.</span>
          <button type="button" onClick={resetToCanonical}>
            Return to real encode
          </button>
        </div>
      )}
      <Outlet />
    </div>
  );
}
