import { useJourneyStore } from '../store/journeyStore';
import { ProvenanceBadge } from './ProvenanceBadge';

export function EvidencePanel() {
  const bundle = useJourneyStore((s) => s.bundle);
  const payloadBits = bundle?.evidence?.uncompressedPayloadBits ?? 3072;
  const protagonist = bundle?.protagonist;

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
