import { useJourneyStore } from '../store/journeyStore';
import { ProvenanceBadge } from './ProvenanceBadge';

export function EvidencePanel() {
  const bundle = useJourneyStore((s) => s.bundle);
  const payloadBits = bundle?.evidence?.uncompressedPayloadBits ?? 3072;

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
