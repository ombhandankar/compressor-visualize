import { Link } from 'react-router-dom';

interface ThenNowStripProps {
  previousLabel?: string;
  nextQuestion?: string;
  nextStopId?: number;
}

export function ThenNowStrip({ previousLabel, nextQuestion, nextStopId }: ThenNowStripProps) {
  return (
    <footer className="then-now-strip">
      {previousLabel && <p className="then-label">Then: {previousLabel}</p>}
      {nextQuestion && nextStopId !== undefined && (
        <Link className="next-stop-link" to={`/journey/${nextStopId}`}>
          Next: {nextQuestion}
        </Link>
      )}
    </footer>
  );
}
