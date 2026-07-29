import { useMemo, useState } from 'react';
import { Block4x4Grid } from '../components/Block4x4Grid';
import { ResidualBlockCanvas } from '../components/ResidualBlockCanvas';
import { useRefPlanes } from '../hooks/useRefPlanes';
import { analyzeQuantization } from '../lib/transformStats';
import { useJourneyStore } from '../store/journeyStore';
import { ProtagonistPanel } from '../shell/ProtagonistPanel';
import { ProvenanceBadge } from '../shell/ProvenanceBadge';

function levelIntensity(value: number, maxAbs: number): number {
  if (value === 0) return 32;
  const scale = maxAbs > 0 ? 100 / maxAbs : 1;
  const signed = value > 0 ? 180 + value * scale : 75 - Math.abs(value) * scale;
  return Math.max(0, Math.min(255, Math.round(signed)));
}

export function Stop7Stage() {
  const bundle = useJourneyStore((s) => s.bundle);
  const sandboxQp = useJourneyStore((s) => s.getStop7Sandbox().qp);
  const setStop7Sandbox = useJourneyStore((s) => s.setStop7Sandbox);
  const { planes, error, loading } = useRefPlanes();
  const [selectedBlock, setSelectedBlock] = useState(0);

  const encodeQp = bundle?.encode.qp ?? 28;
  const qp = sandboxQp ?? encodeQp;

  const analysis = useMemo(() => {
    if (!bundle || !planes) return null;
    return analyzeQuantization(bundle, planes, qp);
  }, [bundle, planes, qp]);

  if (!bundle) return <p>Loading…</p>;

  if (!bundle.protagonist.mv && !bundle.offlineDistortionSurface?.winnerMv) {
    return (
      <ProtagonistPanel label="Quantization sandbox">
        <p className="visually-muted">Requires captured bundle with winner motion vector.</p>
      </ProtagonistPanel>
    );
  }

  return (
    <ProtagonistPanel label="Throwing information away — on purpose">
      <div className="stop7-layout">
        <section className="stop7-intro">
          <p>
            Quantization divides transform coefficients and rounds to integers called <strong>levels</strong>. Small
            values snap to zero — that is the first real lossy step.
          </p>
          <p className="surface-note">
            Forward quant here uses normative H.264 scaling tables in the browser. x264 may pick different levels
            (deadzone, trellis, RDO) — this sandbox is labeled <strong>live</strong>, not captured parity.
            <ProvenanceBadge origin="live" />
          </p>
        </section>

        <section className="stop7-qp-control">
          <label htmlFor="sandbox-qp">
            Sandbox QP <span className="visually-muted">(encode used QP {encodeQp})</span>
          </label>
          <div className="stop7-qp-row">
            <input
              id="sandbox-qp"
              type="range"
              min={10}
              max={51}
              step={1}
              value={qp}
              onChange={(e) => setStop7Sandbox({ qp: Number(e.target.value) })}
            />
            <output htmlFor="sandbox-qp">{qp}</output>
            {qp !== encodeQp && (
              <button type="button" className="stop7-reset-qp" onClick={() => setStop7Sandbox({ qp: encodeQp })}>
                Reset to encode QP
              </button>
            )}
          </div>
          <p className="stage-caption">
            Higher QP → coarser steps → more zeros, more reconstruction error. Drag and watch sparsity grow.
          </p>
        </section>

        {loading && <p className="visually-muted">Loading reference…</p>}
        {error && <p className="bundle-error">{error}</p>}

        {analysis && (
          <>
            <section className="stop7-levels">
              <h3 className="stop2-heading">Quantized levels</h3>
              <Block4x4Grid
                blocks={analysis.levelBlocks}
                selectedIndex={selectedBlock}
                onSelectBlock={setSelectedBlock}
                showValues
                valueToIntensity={(value) => levelIntensity(value, analysis.maxLevelAbs)}
                label={`Quantized levels at QP ${qp}`}
                className="stop7-level-grid"
              />
              <p className="stage-caption">
                {analysis.nonzeroLevels} / 256 levels nonzero at QP {qp}
                {qp === encodeQp ? ' (encode QP)' : ''}.
              </p>
            </section>

            <section className="stop7-recon">
              <h3 className="stop2-heading">Residual vs quantized reconstruction</h3>
              <div className="stop7-recon-row">
                <div>
                  <p className="stop7-panel-label">Original residual</p>
                  <ResidualBlockCanvas
                    residual={analysis.residual}
                    amplification={8}
                    className="residual-block-canvas"
                  />
                </div>
                <div>
                  <p className="stop7-panel-label">After IQ + inverse transform</p>
                  <ResidualBlockCanvas
                    residual={analysis.reconstructed}
                    amplification={8}
                    className="residual-block-canvas"
                  />
                </div>
                <div>
                  <p className="stop7-panel-label">Quantization error</p>
                  <ResidualBlockCanvas
                    residual={analysis.quantError}
                    amplification={8}
                    className="residual-block-canvas"
                  />
                </div>
              </div>
            </section>

            <section className="stop7-stats">
              <h3 className="stop2-heading">Quantization measures</h3>
              <dl className="stop2-readout">
                <div>
                  <dt>Nonzero levels (QP {qp})</dt>
                  <dd>
                    {analysis.nonzeroLevels} / 256
                    <ProvenanceBadge origin="live" />
                  </dd>
                </div>
                <div>
                  <dt>Pre-quant nonzero coeffs</dt>
                  <dd>
                    {analysis.nonzeroCoeffs} / 256
                    <ProvenanceBadge origin="live" />
                  </dd>
                </div>
                <div>
                  <dt>Quant error SAD</dt>
                  <dd>
                    {analysis.quantErrorSad.toLocaleString()}
                    <ProvenanceBadge origin="live" />
                  </dd>
                </div>
                <div>
                  <dt>Max |quant error|</dt>
                  <dd>
                    {analysis.maxQuantError}
                    <ProvenanceBadge origin="live" />
                  </dd>
                </div>
              </dl>
              <p className="surface-note">
                Information is lost when coefficients round to zero — the residual can no longer be recovered exactly.
                This is intentional distortion traded for fewer symbols to encode later; it is still not bitstream size.
              </p>
            </section>
          </>
        )}
      </div>
    </ProtagonistPanel>
  );
}
