import { useMemo, useState } from 'react';
import {
  countNonzeroCoefficients,
  extract4x4Blocks,
  forwardTransform16x16,
  maxAbsCoefficient,
  predictInter16x16,
  residualBlock,
} from '../codec';
import { BasisGallery } from '../components/BasisGallery';
import { Block4x4Grid } from '../components/Block4x4Grid';
import { ResidualBlockCanvas } from '../components/ResidualBlockCanvas';
import { useRefPlanes } from '../hooks/useRefPlanes';
import { useJourneyStore } from '../store/journeyStore';
import { ProtagonistPanel } from '../shell/ProtagonistPanel';
import { ProvenanceBadge } from '../shell/ProvenanceBadge';

function residualIntensity(value: number, maxAbs: number): number {
  const scale = maxAbs > 0 ? 127 / maxAbs : 1;
  return Math.max(0, Math.min(255, Math.round(128 + value * scale)));
}

function coefficientIntensity(value: number, maxAbs: number): number {
  if (value === 0) return 32;
  const scale = maxAbs > 0 ? 100 / maxAbs : 1;
  const signed = value > 0 ? 180 + value * scale : 75 - Math.abs(value) * scale;
  return Math.max(0, Math.min(255, Math.round(signed)));
}

export function Stop6Stage() {
  const bundle = useJourneyStore((s) => s.bundle);
  const { planes, error, loading } = useRefPlanes();
  const [selectedBlock, setSelectedBlock] = useState(0);
  const [selectedBasis, setSelectedBasis] = useState<number | null>(null);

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
    const residualBlocks = extract4x4Blocks(residual);
    const coeffBlocks = forwardTransform16x16(residual);
    const maxResidualAbs = Math.max(...residual.map((v) => Math.abs(v)), 1);
    const maxCoeffAbs = maxAbsCoefficient(coeffBlocks);

    return {
      residual,
      residualBlocks,
      coeffBlocks,
      maxResidualAbs,
      maxCoeffAbs,
      nonzeroCoeffs: countNonzeroCoefficients(coeffBlocks),
    };
  }, [bundle, planes]);

  if (!bundle) return <p>Loading…</p>;

  if (!bundle.protagonist.mv && !bundle.offlineDistortionSurface?.winnerMv) {
    return (
      <ProtagonistPanel label="Transform basis">
        <p className="visually-muted">Requires captured bundle with winner motion vector.</p>
      </ProtagonistPanel>
    );
  }

  return (
    <ProtagonistPanel label="A better basis for the residual">
      <div className="stop6-layout">
        <section className="stop6-intro">
          <p>
            H.264 splits the 16×16 luma residual into sixteen 4×4 blocks, then applies a fixed integer transform on
            each. The result is <strong>coefficients</strong> — weights on sixteen basis patterns, not new pixels yet.
          </p>
          <p className="surface-note">
            This is a browser recomputation from the captured residual using normative H.264 integer transform math.
            Quantization and entropy coding come next; nothing has been discarded yet.
            <ProvenanceBadge origin="live" />
          </p>
        </section>

        {loading && <p className="visually-muted">Loading reference…</p>}
        {error && <p className="bundle-error">{error}</p>}

        {analysis && (
          <>
            <section className="stop6-residual">
              <h3 className="stop2-heading">Spatial residual (16×16)</h3>
              <ResidualBlockCanvas residual={analysis.residual} amplification={8} className="residual-block-canvas" />
            </section>

            <section className="stop6-blocks">
              <h3 className="stop2-heading">Sixteen 4×4 residual blocks</h3>
              <Block4x4Grid
                blocks={analysis.residualBlocks}
                selectedIndex={selectedBlock}
                onSelectBlock={setSelectedBlock}
                valueToIntensity={(value) => residualIntensity(value, analysis.maxResidualAbs)}
                label="4×4 residual sub-blocks"
                className="stop6-block-grid"
              />
              <p className="stage-caption">
                Selected block {selectedBlock + 1}. Brightness encodes signed residual samples around zero.
              </p>
            </section>

            <section className="stop6-basis">
              <h3 className="stop2-heading">The sixteen basis patterns</h3>
              <BasisGallery
                selectedIndex={selectedBasis}
                onSelectBasis={setSelectedBasis}
                className="stop6-basis-gallery"
              />
            </section>

            <section className="stop6-coeffs">
              <h3 className="stop2-heading">Transform coefficients</h3>
              <Block4x4Grid
                blocks={analysis.coeffBlocks}
                selectedIndex={selectedBlock}
                onSelectBlock={setSelectedBlock}
                showValues
                valueToIntensity={(value) => coefficientIntensity(value, analysis.maxCoeffAbs)}
                label="4×4 transform coefficient blocks"
                className="stop6-coeff-grid"
              />
              <p className="stage-caption">
                Each tile shows integer coefficients for one 4×4 block. Highlight follows your residual block selection.
              </p>
            </section>

            <section className="stop6-stats">
              <h3 className="stop2-heading">Transform measures</h3>
              <dl className="stop2-readout">
                <div>
                  <dt>Nonzero coefficients</dt>
                  <dd>
                    {analysis.nonzeroCoeffs} / 256
                    <ProvenanceBadge origin="live" />
                  </dd>
                </div>
                <div>
                  <dt>Max |coefficient|</dt>
                  <dd>
                    {analysis.maxCoeffAbs}
                    <ProvenanceBadge origin="live" />
                  </dd>
                </div>
                <div>
                  <dt>Selected block DC</dt>
                  <dd>
                    {analysis.coeffBlocks[selectedBlock]?.[0] ?? '—'}
                    <ProvenanceBadge origin="live" />
                  </dd>
                </div>
              </dl>
              <p className="surface-note">
                Before quantization, most coefficients are still nonzero — the shrink happens in the next stop. The evidence
                panel tracks coefficient sparsity separately from sample payload bits.
              </p>
            </section>
          </>
        )}
      </div>
    </ProtagonistPanel>
  );
}
