import { useEffect, useState } from 'react';
import { predictInter16x16 } from '../codec';
import { useRefPlanes } from '../hooks/useRefPlanes';
import {
  formatMv,
  formatMvPixels,
  mvFromSurfaceOffset,
  surfaceMetricValue,
  surfaceOffsetFromMv,
} from '../lib/distortionSurface';
import { useJourneyStore } from '../store/journeyStore';
import { CostSurfaceCanvas } from '../components/CostSurfaceCanvas';
import { MacroblockPairPreview } from '../components/MacroblockPairPreview';
import { LumaPreviewCanvas } from '../components/LumaPreviewCanvas';
import { ProtagonistPanel } from '../shell/ProtagonistPanel';
import { ProvenanceBadge } from '../shell/ProvenanceBadge';

export function Stop2Stage() {
  const bundle = useJourneyStore((s) => s.bundle);
  const sandbox = useJourneyStore((s) => s.getStop2Sandbox());
  const setStop2Sandbox = useJourneyStore((s) => s.setStop2Sandbox);
  const markCheckpoint = useJourneyStore((s) => s.markCheckpoint);
  const setDeviated = useJourneyStore((s) => s.setDeviated);
  const { planes, error: refError, loading: refLoading } = useRefPlanes();

  const [prediction, setPrediction] = useState<number[] | null>(null);

  const surface = bundle?.offlineDistortionSurface;
  const protagonist = bundle?.protagonist;
  const mvp = protagonist?.mvp ?? surface?.anchorMv;
  const winnerMv = protagonist?.mv ?? surface?.winnerMv;

  useEffect(() => {
    if (!bundle || !planes || !surface || !mvp || !protagonist) return;

    const cursorMv =
      sandbox.cursorMv ??
      (winnerMv ? ([winnerMv[0], winnerMv[1]] as [number, number]) : ([mvp[0], mvp[1]] as [number, number]));

    if (!sandbox.cursorMv) {
      setStop2Sandbox({ cursorMv });
    }

    const offset = surfaceOffsetFromMv(mvp, cursorMv);
    const mv = mvFromSurfaceOffset(mvp, offset.dx, offset.dy);
    const pred = predictInter16x16(
      planes.refLuma,
      planes.refCb,
      planes.refCr,
      protagonist.mbX,
      protagonist.mbY,
      { x: mv[0], y: mv[1] },
    );
    setPrediction(pred.luma);
  }, [bundle, planes, surface, mvp, protagonist, sandbox.cursorMv, winnerMv, setStop2Sandbox]);

  if (!bundle) return <p>Loading…</p>;

  if (!surface || !mvp) {
    return (
      <ProtagonistPanel label="Motion search">
        <p className="visually-muted">
          The offline distortion surface requires the captured bundle. Load{' '}
          <code>data/captured/journey.json</code> to explore motion search here.
        </p>
      </ProtagonistPanel>
    );
  }

  const cursorMv = sandbox.cursorMv ?? mvp;
  const cursorOffset = surfaceOffsetFromMv(mvp, cursorMv);
  const winnerOffset = winnerMv ? surfaceOffsetFromMv(mvp, winnerMv) : undefined;
  const metricValue = surfaceMetricValue(surface, sandbox.metric, cursorOffset.dx, cursorOffset.dy);
  const idr = bundle.frames.idr;

  const handleOffsetChange = (offset: { dx: number; dy: number }) => {
    const mv = mvFromSurfaceOffset(mvp, offset.dx, offset.dy);
    setStop2Sandbox({ cursorMv: mv });
    setDeviated(true);
  };

  const handleCommit = () => {
    setStop2Sandbox({ committedMv: cursorMv, revealed: true });
    markCheckpoint('stop2-revealed');
  };

  const handleRevealOnly = () => {
    if (winnerMv) {
      setStop2Sandbox({ cursorMv: winnerMv, revealed: true, committedMv: sandbox.committedMv ?? cursorMv });
      markCheckpoint('stop2-revealed');
    }
  };

  const userMatchesWinner =
    sandbox.revealed &&
    winnerMv &&
    sandbox.committedMv &&
    sandbox.committedMv[0] === winnerMv[0] &&
    sandbox.committedMv[1] === winnerMv[1];

  return (
    <ProtagonistPanel label="Motion search over reference frame">
      <div className="stop2-layout">
        <div className="stop2-reference">
          <h3 className="stop2-heading">Reference (post-deblock recon)</h3>
          <LumaPreviewCanvas
            preview={idr.lumaPreview}
            mbX={protagonist!.mbX}
            mbY={protagonist!.mbY}
            frameWidth={idr.width}
            frameHeight={idr.height}
            showGrid
            highlightMb
            className="stage-canvas stop2-ref-canvas"
          />
          <p className="stage-caption">IDR frame 0 — what the encoder remembers</p>
        </div>

        <div className="stop2-surface">
          <div className="stop2-controls" role="group" aria-label="Distortion metric">
            <button
              type="button"
              aria-pressed={sandbox.metric === 'sad'}
              onClick={() => setStop2Sandbox({ metric: 'sad' })}
            >
              SAD
            </button>
            <button
              type="button"
              aria-pressed={sandbox.metric === 'satd'}
              onClick={() => setStop2Sandbox({ metric: 'satd' })}
            >
              SATD
            </button>
          </div>

          <CostSurfaceCanvas
            surface={surface}
            metric={sandbox.metric}
            cursorOffset={cursorOffset}
            winnerOffset={winnerOffset}
            showWinner={sandbox.revealed}
            onCursorOffsetChange={handleOffsetChange}
            className="cost-surface-canvas"
          />

          <dl className="stop2-readout">
            <div>
              <dt>Cursor MV (¼-pel)</dt>
              <dd>
                {formatMv(cursorMv)} <span className="visually-muted">{formatMvPixels(cursorMv)}</span>
                <ProvenanceBadge origin="live" />
              </dd>
            </div>
            <div>
              <dt>MVP (surface center)</dt>
              <dd>
                {formatMv(mvp)} <ProvenanceBadge origin="captured" />
              </dd>
            </div>
            <div>
              <dt>{sandbox.metric.toUpperCase()} at cursor</dt>
              <dd>
                {metricValue.toLocaleString()}
                <ProvenanceBadge origin="reproduced" />
              </dd>
            </div>
          </dl>

          <p className="surface-note">
            Teaching grid — exhaustive ±16 px search at quarter-pel precision. Not x264&apos;s actual search path.
            <ProvenanceBadge origin="reproduced" />
          </p>

          <div className="stop2-actions">
            <button type="button" onClick={handleCommit}>
              Lock in this vector
            </button>
            <button type="button" onClick={handleRevealOnly} disabled={!winnerMv}>
              Reveal x264 choice
            </button>
          </div>

          {sandbox.revealed && winnerMv && (
            <div className="stop2-reveal" role="status">
              <p>
                x264 chose <strong>{formatMv(winnerMv)}</strong> ({formatMvPixels(winnerMv)}) with SAD{' '}
                {protagonist?.residualSad?.toLocaleString() ?? '—'}
                <ProvenanceBadge origin="captured" />
              </p>
              {sandbox.committedMv && (
                <p>
                  You locked in <strong>{formatMv(sandbox.committedMv)}</strong>
                  {userMatchesWinner
                    ? ' — same as x264.'
                    : ` — SAD ${surfaceMetricValue(surface, 'sad', surfaceOffsetFromMv(mvp, sandbox.committedMv).dx, surfaceOffsetFromMv(mvp, sandbox.committedMv).dy).toLocaleString()} vs x264’s ${protagonist?.residualSad?.toLocaleString() ?? '—'}.`}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="stop2-preview">
          <h3 className="stop2-heading">Predict, then compare</h3>
          {refLoading && <p className="visually-muted">Loading reference…</p>}
          {refError && <p className="bundle-error">{refError}</p>}
          <MacroblockPairPreview source={protagonist!.luma} prediction={prediction} />
          <p className="stage-caption">
            Live prediction from post-deblock reference
            <ProvenanceBadge origin="live" />
          </p>
        </div>
      </div>
    </ProtagonistPanel>
  );
}
