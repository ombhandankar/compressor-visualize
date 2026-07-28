import { Link, useParams } from 'react-router-dom';
import { ACTS, getStop } from '../lib/routes';

export function PipelineRail() {
  const { stopId } = useParams();
  const current = getStop(Number(stopId));
  const currentAct = current?.act ?? 1;

  return (
    <nav className="pipeline-rail" aria-label="Journey progress">
      <ol className="pipeline-acts">
        {ACTS.map((act) => {
          const expanded = act.id === currentAct;
          return (
            <li key={act.id} className={expanded ? 'act act-expanded' : 'act'}>
              <span className="act-label">Act {act.id}: {act.title}</span>
              {expanded && (
                <ol className="pipeline-stops">
                  {act.stopIds.map((id) => {
                    const stop = getStop(id)!;
                    const isCurrent = id === current?.id;
                    return (
                      <li key={id}>
                        <Link
                          to={`/journey/${id}`}
                          className={isCurrent ? 'stop-link stop-current' : 'stop-link'}
                          aria-current={isCurrent ? 'step' : undefined}
                        >
                          {id}. {stop.question}
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
