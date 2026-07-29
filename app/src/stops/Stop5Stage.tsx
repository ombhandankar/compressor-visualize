import { useMemo } from 'react';
import { maxAbsResidual, predictInter16x16, residualBlock, sad16x16, satd16x16 } from '../codec';
import { MacroblockPairPreview } from '../components/MacroblockPairPreview';
import { ResidualBlockCanvas } from '../components/ResidualBlockCanvas';
import { ResidualHistogramCanvas } from '../components/ResidualHistogramCanvas';
import { useRefPlanes } from '../hooks/useRefPlanes';
import { formatMv } from '../lib/distortionSurface';
import { nonzeroResidualCount, signedHistogram, unsignedHistogram } from '../lib/residualStats';
import { useJourneyStore } from '../store/journeyStore';
import { ProtagonistPanel } from '../shell/ProtagonistPanel';
import { ProvenanceBadge } from '../shell/ProvenanceBadge';

export function Stop5Stage() {
  const bundle = useJourneyStore((s) => s.bundle);
  const amplification = useJourneyStore((s) => s.getStop5Sandbox().amplification);
  const setStop5Sandbox = useJourneyStore((s) => s.setStop5Sandbox);
  const { planes, error, loading } = useRefPlanes();

  const analysis = useMemo(() => {
    if (!bundle || !planes) return null;
    const p = bundle.protagonist;
    const winnerMv = p.mv ?? bundle.offlineDistortionSurface?.winnerMv;
    if (!winnerMv) return null;

    const pred = predictInter16x16(
      planes.refLuma,
      planes.refCb,
      planes.refCr,
      p.mbX,
      p.mbY,
      { x: winnerMv[0], y: winnerMv[1] },
    );
    const residual = residualBlock(p.luma, pred.luma);
    const liveSad = sad16x16(p.luma, pred.luma);
    const liveSatd = satd16x16(p.luma, pred.luma);
    const liveMaxAbs = maxAbsResidual(residual);
    const maxAbs = Math.max(liveMaxAbs, p.maxAbsResidual ?? 0, 1);
    const hist = signedHistogram(residual, -maxAbs, maxAbs);

    return {
      prediction: pred.luma,
      residual,
      liveSad,
      liveSatd,
      liveMaxAbs,
      winnerMv,
      sourceHist: unsignedHistogram(p.luma),
      residualHist: hist.bins,
      residualMin: hist.min,
      residualMax: hist.max,
      nonzero: nonzeroResidualCount(residual),
    };
  }, [bundle, planes]);

  if (!bundle) return <p>Loading…</p>;

  if (!bundle.protagonist.mv && !bundle.offlineDistortionSurface?.winnerMv) {
    return (
      <ProtagonistPanel label="The residual">
        <p className="visually-muted">Requires captured bundle with winner motion vector.</p>
      </ProtagonistPanel>
    );
  }

  return (
    <ProtagonistPanel label="What's left after prediction">
      <div className="stop5-layout">
        <section className="stop5-equation">
          <p className="stop5-formula">
            <strong>residual</strong> = current − prediction
          </p>
          <p className="surface-note">
            Each sample is a signed correction. Mid-gray in the amplified view means zero — brighter is positive,
            darker is negative.
          </p>
        </section>

        {loading && <p className="visually-muted">Loading reference…</p>}
        {error && <p className="bundle-error">{error}</p>}

        {analysis && (
          <>
            <section className="stop5-previews">
              <h3 className="stop2-heading">Source vs prediction</h3>
              <MacroblockPairPreview
                source={bundle.protagonist.luma}
                prediction={analysis.prediction}
                labelSource="Current"
                labelPrediction={`Prediction ${formatMv(analysis.winnerMv)}`}
              />
            </section>

            <section className="stop5-residual-view">
              <h3 className="stop2-heading">Residual block</h3>
              <div className="stop5-residual-row">
                <ResidualBlockCanvas
                  residual={analysis.residual}
                  amplification={amplification}
                  className="residual-block-canvas"
                />
                <div className="stop5-amp-control">
                  <label htmlFor="residual-amp">
                    Amplification <span className="visually-muted">(display only)</span>
                  </label>
                  <input
                    id="residual-amp"
                    type="range"
                    min={1}
                    max={20}
                    step={1}
                    value={amplification}
                    onChange={(e) => setStop5Sandbox({ amplification: Number(e.target.value) })}
                  />
                  <output htmlFor="residual-amp">{amplification}×</output>
                  <p className="stage-caption">
                    True max |residual| is {analysis.liveMaxAbs}
                    {bundle.protagonist.maxAbsResidual !== undefined && (
                      <>
                        {' '}
                        <ProvenanceBadge origin="captured" />
                      </>
                    )}
                    . Without amplification the block looks nearly flat.
                  </p>
                </div>
              </div>
            </section>

            <section className="stop5-histograms">
              <h3 className="stop2-heading">Sample distributions</h3>
              <ResidualHistogramCanvas
                sourceBins={analysis.sourceHist}
                sourceLabel="Source luma"
                residualBins={analysis.residualHist}
                residualLabel="Residual"
                residualMin={analysis.residualMin}
                residualMax={analysis.residualMax}
                className="residual-histogram-canvas"
              />
              <p className="stage-caption">
                Source samples cluster around brightness levels; residuals cluster near zero — easier for later
                transform stages to compact.
                <ProvenanceBadge origin="live" />
              </p>
            </section>

            <section className="stop5-stats">
              <h3 className="stop2-heading">Residual measures</h3>
              <dl className="stop2-readout">
                <div>
                  <dt>SAD (luma)</dt>
                  <dd>
                    {analysis.liveSad.toLocaleString()}
                    {bundle.protagonist.residualSad !== undefined && (
                      <>
                        {' '}
                        <span className="visually-muted">
                          (captured {bundle.protagonist.residualSad.toLocaleString()})
                        </span>
                        <ProvenanceBadge origin="captured" />
                      </>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>SATD</dt>
                  <dd>
                    {analysis.liveSatd.toLocaleString()}
                    {bundle.protagonist.satd !== undefined && (
                      <>
                        {' '}
                        <span className="visually-muted">
                          (captured {bundle.protagonist.satd.toLocaleString()})
                        </span>
                        <ProvenanceBadge origin="captured" />
                      </>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Nonzero samples</dt>
                  <dd>
                    {analysis.nonzero} / 256
                    <ProvenanceBadge origin="live" />
                  </dd>
                </div>
              </dl>
            </section>
          </>
        )}

        <section className="stop5-recap" aria-labelledby="part1-recap-heading">
          <h3 className="stop5-recap-heading" id="part1-recap-heading">
            Part 1 complete — Prediction
          </h3>
          <ul className="stop5-recap-list">
            <li>We followed one macroblock from raw samples through motion search, mode choice, and subtraction.</li>
            <li>
              Prediction used the <strong>post-deblock reference</strong> — not the original camera frame — and produced
              a small residual, not final bits.
            </li>
            <li>
              The evidence panel still shows <strong>3,072 bits</strong> of uncompressed sample payload. Nothing has
              been thrown away yet; Acts III–IV will trace transform, quantization, and entropy coding.
            </li>
          </ul>
        </section>
      </div>
    </ProtagonistPanel>
  );
}
