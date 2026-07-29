import { useMemo } from 'react';
import { predictInter16x16, sad16x16 } from '../codec';
import { useRefPlanes } from '../hooks/useRefPlanes';
import {
  formatMv,
  formatMvPixels,
  isIntegerPelMv,
  nearestIntegerPelMv,
  qpelFraction,
  surfaceMetricValue,
  surfaceOffsetFromMv,
} from '../lib/distortionSurface';
import { useJourneyStore } from '../store/journeyStore';
import { MacroblockPairPreview } from '../components/MacroblockPairPreview';
import { QuarterPelAxisCanvas } from '../components/QuarterPelAxisCanvas';
import { ProtagonistPanel } from '../shell/ProtagonistPanel';
import { ProvenanceBadge } from '../shell/ProvenanceBadge';

export function Stop3Stage() {
  const bundle = useJourneyStore((s) => s.bundle);
  const { planes, error, loading } = useRefPlanes();

  const surface = bundle?.offlineDistortionSurface;
  const protagonist = bundle?.protagonist;
  const winnerMv = protagonist?.mv ?? surface?.winnerMv;
  const mvp = protagonist?.mvp ?? surface?.anchorMv;

  const integerMv = useMemo(
    () => (winnerMv ? nearestIntegerPelMv(winnerMv) : null),
    [winnerMv],
  );

  const predictions = useMemo(() => {
    if (!planes || !protagonist || !winnerMv || !integerMv) return null;
    const { refLuma, refCb, refCr } = planes;
    const base = {
      refLuma,
      refCb,
      refCr,
      pixelX: protagonist.mbX,
      pixelY: protagonist.mbY,
    };
    const winner = predictInter16x16(refLuma, refCb, refCr, base.pixelX, base.pixelY, {
      x: winnerMv[0],
      y: winnerMv[1],
    });
    const integer = predictInter16x16(refLuma, refCb, refCr, base.pixelX, base.pixelY, {
      x: integerMv[0],
      y: integerMv[1],
    });
    return { winner: winner.luma, integer: integer.luma };
  }, [planes, protagonist, winnerMv, integerMv]);

  if (!bundle) return <p>Loading…</p>;

  if (!winnerMv || !mvp || !surface) {
    return (
      <ProtagonistPanel label="Quarter-pel precision">
        <p className="visually-muted">Requires captured bundle with motion vector and distortion surface.</p>
      </ProtagonistPanel>
    );
  }

  const frac = qpelFraction(winnerMv);
  const winnerSad =
    protagonist?.residualSad ??
    surfaceMetricValue(
      surface,
      'sad',
      surfaceOffsetFromMv(mvp, winnerMv).dx,
      surfaceOffsetFromMv(mvp, winnerMv).dy,
    );
  const intOffset = surfaceOffsetFromMv(mvp, integerMv!);
  const integerSad = surfaceMetricValue(surface, 'sad', intOffset.dx, intOffset.dy);
  const liveIntegerSad =
    predictions && protagonist ? sad16x16(protagonist.luma, predictions.integer) : null;

  const refSamplesY = planes
    ? (() => {
        const { samples, stride, pad } = planes.refLuma;
        const ox = protagonist!.mbX + (winnerMv[0] >> 2);
        const oy = protagonist!.mbY + (winnerMv[1] >> 2);
        const row = (oy + pad) * stride + (ox + pad);
        return [samples[row] ?? 0, samples[row + 1] ?? 0];
      })()
    : [0, 0];

  return (
    <ProtagonistPanel label="Quarter-pel motion vectors">
      <div className="stop3-layout">
        <section className="stop3-mv-breakdown">
          <h3 className="stop2-heading">x264 winner</h3>
          <dl className="stop2-readout">
            <div>
              <dt>Motion vector (¼-pel units)</dt>
              <dd>
                {formatMv(winnerMv)}
                <ProvenanceBadge origin="captured" />
              </dd>
            </div>
            <div>
              <dt>In pixel units</dt>
              <dd>{formatMvPixels(winnerMv)}</dd>
            </div>
            <div>
              <dt>Fractional parts</dt>
              <dd>
                X: {frac.x === 0 ? 'on grid' : `+${frac.x}/4 px`} · Y:{' '}
                {frac.y === 0 ? 'on grid' : `+${frac.y}/4 px`}
              </dd>
            </div>
          </dl>
          {!isIntegerPelMv(winnerMv) && (
            <p className="surface-note">
              The best match lands between integer pixel positions — H.264 searches at quarter-pel
              precision using filtered reference samples.
            </p>
          )}
        </section>

        <section className="stop3-compare">
          <h3 className="stop2-heading">Integer-pel vs quarter-pel</h3>
          {loading && <p className="visually-muted">Loading reference…</p>}
          {error && <p className="bundle-error">{error}</p>}
          <table className="stop3-table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>MV (¼-pel)</th>
                <th>SAD</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Nearest integer-pel</td>
                <td>{formatMv(integerMv!)}</td>
                <td>
                  {integerSad.toLocaleString()}
                  {liveIntegerSad !== null && liveIntegerSad !== integerSad && (
                    <span className="visually-muted"> (live {liveIntegerSad})</span>
                  )}
                  <ProvenanceBadge origin="reproduced" />
                </td>
              </tr>
              <tr className="stop3-winner-row">
                <td>x264 winner</td>
                <td>{formatMv(winnerMv)}</td>
                <td>
                  {winnerSad.toLocaleString()}
                  <ProvenanceBadge origin="captured" />
                </td>
              </tr>
            </tbody>
          </table>
          <p className="stage-caption">
            Rounding to integer-pel costs +{(integerSad - winnerSad).toLocaleString()} SAD for this block.
          </p>
        </section>

        <section className="stop3-axis-demo">
          <h3 className="stop2-heading">Sub-pixel on the Y axis</h3>
          <QuarterPelAxisCanvas
            samples={refSamplesY}
            qpelFrac={frac.y}
            axisLabel="Reference samples (first row, fractional Y)"
            className="quarter-pel-axis-canvas"
          />
          <p className="surface-note">
            Normative interpolation builds half-pel planes with a 6-tap filter, then averages for quarter-pel
            positions (<code>codec/interpolate.ts</code>, <code>codec/motion.ts</code>).
            <ProvenanceBadge origin="live" />
          </p>
        </section>

        <section className="stop3-previews">
          <h3 className="stop2-heading">What the extra precision buys</h3>
          <div className="stop3-preview-grid">
            <MacroblockPairPreview
              source={protagonist!.luma}
              prediction={predictions?.integer ?? null}
              labelSource="Current"
              labelPrediction={`Integer ${formatMv(integerMv!)}`}
            />
            <MacroblockPairPreview
              source={protagonist!.luma}
              prediction={predictions?.winner ?? null}
              labelSource="Current"
              labelPrediction={`Winner ${formatMv(winnerMv)}`}
            />
          </div>
        </section>
      </div>
    </ProtagonistPanel>
  );
}
