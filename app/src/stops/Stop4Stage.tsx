import { useMemo } from 'react';
import { useRefPlanes } from '../hooks/useRefPlanes';
import { TOY_RATE_MODEL_NOTE, resolveRdCandidateTable } from '../lib/rdCandidates';
import { useJourneyStore } from '../store/journeyStore';
import { ProtagonistPanel } from '../shell/ProtagonistPanel';
import { ProvenanceBadge } from '../shell/ProvenanceBadge';
import type { RdCandidateRow } from '../types/journey';

function formatMetric(value: number | null): string {
  return value === null ? '—' : value.toLocaleString();
}

function statusLabel(status: RdCandidateRow['status']): string {
  switch (status) {
    case 'selected':
      return 'Selected';
    case 'evaluated':
      return 'Evaluated';
    case 'pruned':
      return 'Pruned';
  }
}

export function Stop4Stage() {
  const bundle = useJourneyStore((s) => s.bundle);
  const { planes, error, loading } = useRefPlanes();

  const table = useMemo(() => {
    if (!bundle || !planes) return null;
    try {
      return resolveRdCandidateTable(bundle, planes.refLuma, planes.refCb, planes.refCr);
    } catch {
      return null;
    }
  }, [bundle, planes]);

  if (!bundle) return <p>Loading…</p>;

  if (!bundle.protagonist.mv || !bundle.protagonist.mvp) {
    return (
      <ProtagonistPanel label="Rate–distortion candidates">
        <p className="visually-muted">Requires captured bundle with motion vectors.</p>
      </ProtagonistPanel>
    );
  }

  return (
    <ProtagonistPanel label="What else could the encoder try?">
      <div className="stop4-layout">
        <section className="stop4-intro">
          <p>
            Before committing coefficients, the encoder scores macroblock <strong>modes</strong>: skip, inter
            partitions, intra fallbacks. Each candidate has a distortion (how wrong the prediction is) and a rate
            estimate (how expensive it is to signal).
          </p>
          <p className="surface-note">
            J = D + λR combines distortion D with rate R using Lagrange multiplier λ. x264 picked the row marked{' '}
            <strong>Selected</strong> — not necessarily the lowest teaching J, because the real encoder also models
            coefficient bits and search heuristics we have not captured yet.
            <ProvenanceBadge origin={table?.origin ?? 'reproduced'} />
          </p>
        </section>

        {loading && <p className="visually-muted">Loading reference for live distortion…</p>}
        {error && <p className="bundle-error">{error}</p>}

        {table ? (
          <>
            <div className="stop4-meta">
              <dl className="stop2-readout">
                <div>
                  <dt>λ (teaching scale)</dt>
                  <dd>
                    {table.lambda} <span className="visually-muted">— {table.lambdaNote}</span>
                    <ProvenanceBadge origin="reproduced" />
                  </dd>
                </div>
                <div>
                  <dt>Rate model</dt>
                  <dd className="stop4-rate-note">{table.rateModelNote}</dd>
                </div>
              </dl>
            </div>

            <div className="stop4-table-wrap">
              <table className="stop4-table">
                <caption className="visually-hidden">Rate–distortion candidates for this macroblock</caption>
                <thead>
                  <tr>
                    <th scope="col">Candidate</th>
                    <th scope="col">SAD</th>
                    <th scope="col">SATD</th>
                    <th scope="col">Rate est.</th>
                    <th scope="col">J = D + λR</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {table.candidates.map((row) => (
                    <tr
                      key={row.id}
                      className={[
                        row.status === 'selected' ? 'stop4-selected-row' : '',
                        row.status === 'pruned' ? 'stop4-pruned-row' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <td>
                        <strong>{row.label}</strong>
                        {row.detail && <div className="stop4-row-detail">{row.detail}</div>}
                      </td>
                      <td>
                        {formatMetric(row.sad)}
                        {row.sad !== null && row.status !== 'pruned' && (
                          <ProvenanceBadge origin={row.id === 'winner' ? 'captured' : 'reproduced'} />
                        )}
                      </td>
                      <td>
                        {formatMetric(row.satd)}
                        {row.satd !== null && row.status !== 'pruned' && (
                          <ProvenanceBadge origin={row.id === 'winner' ? 'captured' : 'reproduced'} />
                        )}
                      </td>
                      <td>
                        {row.rateEstimate}
                        <span className="visually-muted"> bits</span>
                        <div className="stop4-rate-breakdown">
                          syntax {row.syntaxRate} + residual proxy {row.residualRateEst}
                        </div>
                      </td>
                      <td>{row.satd !== null ? row.rdCost.toLocaleString() : '—'}</td>
                      <td>
                        <span className={`stop4-status stop4-status-${row.status}`}>{statusLabel(row.status)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="stage-caption">{TOY_RATE_MODEL_NOTE}</p>
          </>
        ) : (
          <p className="visually-muted">Could not build RD candidate table — reference planes required.</p>
        )}
      </div>
    </ProtagonistPanel>
  );
}
