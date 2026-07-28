import type { ReactNode } from 'react';
import { ProvenanceBadge } from './ProvenanceBadge';
import type { ProvenanceOrigin } from '../types/journey';

interface NarratorColumnProps {
  question: string;
  paragraphs: string[];
  takeaway: string;
  interaction?: ReactNode;
  provenance?: ProvenanceOrigin | 'live';
}

export function NarratorColumn({
  question,
  paragraphs,
  takeaway,
  interaction,
  provenance,
}: NarratorColumnProps) {
  return (
    <aside className="narrator-column">
      <h1 className="stop-question" tabIndex={-1}>
        {question}
      </h1>
      {provenance && <ProvenanceBadge origin={provenance} />}
      {paragraphs.map((p) => (
        <p key={p.slice(0, 24)}>{p}</p>
      ))}
      {interaction && <div className="stop-interaction">{interaction}</div>}
      <p className="stop-takeaway">
        <strong>Takeaway:</strong> {takeaway}
      </p>
    </aside>
  );
}
