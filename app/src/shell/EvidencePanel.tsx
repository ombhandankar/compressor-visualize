import { useMemo } from 'react';
import { useRefPlanes } from '../hooks/useRefPlanes';
import { computeQuantizationStats, computeTransformStats } from '../lib/transformStats';
import { useJourneyStore } from '../store/journeyStore';
import { ProvenanceBadge } from './ProvenanceBadge';

export function EvidencePanel() {
  const bundle = useJourneyStore((s) => s.bundle);
  const sandboxQp = useJourneyStore((s) => s.getStop7Sandbox().qp);
  const { planes } = useRefPlanes();
  const payloadBits = bundle?.evidence?.uncompressedPayloadBits ?? 3072;
  const protagonist = bundle?.protagonist;
  const encodeQp = bundle?.encode.qp ?? 28;
  const activeQp = sandboxQp ?? encodeQp;
  const transformStats = useMemo(
    () => (bundle && planes ? computeTransformStats(bundle, planes) : null),
    [bundle, planes],
  );
  const quantStats = useMemo(
    () => (bundle && planes ? computeQuantizationStats(bundle, planes, activeQp) : null),
    [bundle, planes, activeQp],
  );

  if (!bundle) return null;

  return (
    <aside className="evidence-panel" aria-label="Evidence measures">
      <h2 className="evidence-title">Evidence</h2>
      <dl className="evidence-list">
        <div>
          <dt>Sample payload</dt>
          <dd>
            {payloadBits.toLocaleString()} bits
            <ProvenanceBadge origin={bundle.provenance.origin} />
          </dd>
          <dd className="evidence-hint">Uncompressed 8-bit 4:2:0 for this macroblock — not bitstream size</dd>
        </div>
        {protagonist?.residualSad !== undefined && (
          <div>
            <dt>Residual SAD</dt>
            <dd>
              {protagonist.residualSad.toLocaleString()}
              <ProvenanceBadge origin="captured" />
            </dd>
            <dd className="evidence-hint">Luma prediction error after winner MV — separate from payload bits</dd>
          </div>
        )}
        {protagonist?.satd !== undefined && (
          <div>
            <dt>Residual SATD</dt>
            <dd>
              {protagonist.satd.toLocaleString()}
              <ProvenanceBadge origin="captured" />
            </dd>
          </div>
        )}
        {protagonist?.maxAbsResidual !== undefined && (
          <div>
            <dt>Max |residual|</dt>
            <dd>
              {protagonist.maxAbsResidual}
              <ProvenanceBadge origin="captured" />
            </dd>
            <dd className="evidence-hint">Peak signed sample correction before transform</dd>
          </div>
        )}
        {transformStats && (
          <div>
            <dt>Nonzero coefficients</dt>
            <dd>
              {transformStats.nonzeroCoeffs} / {transformStats.totalCoeffs}
              <ProvenanceBadge origin="live" />
            </dd>
            <dd className="evidence-hint">Pre-quantization transform output — separate from payload bits</dd>
          </div>
        )}
        {quantStats && (
          <div>
            <dt>Nonzero levels (QP {activeQp})</dt>
            <dd>
              {quantStats.nonzeroLevels} / {quantStats.totalCoeffs}
              <ProvenanceBadge origin="live" />
            </dd>
            <dd className="evidence-hint">Post-quantization levels — separate from payload bits</dd>
          </div>
        )}
        <div>
          <dt>Bundle</dt>
          <dd>{bundle.bundleId}</dd>
        </div>
        <div>
          <dt>QP</dt>
          <dd>{bundle.encode.qp}</dd>
        </div>
      </dl>
    </aside>
  );
}
