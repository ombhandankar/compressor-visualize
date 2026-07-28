import type { ProvenanceOrigin } from '../types/journey';

const LABELS: Record<ProvenanceOrigin | 'live', string> = {
  fixture: 'Fixture data',
  captured: 'Captured from encode',
  reproduced: 'Reproduced offline',
  live: 'Computed live',
};

interface ProvenanceBadgeProps {
  origin: ProvenanceOrigin | 'live';
}

export function ProvenanceBadge({ origin }: ProvenanceBadgeProps) {
  return (
    <span className={`provenance-badge provenance-${origin}`} title={LABELS[origin]}>
      {LABELS[origin]}
    </span>
  );
}
