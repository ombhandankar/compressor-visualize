import { Link, useNavigate, useParams } from 'react-router-dom';
import { NarratorColumn } from '../shell/NarratorColumn';
import { ThenNowStrip } from '../shell/ThenNowStrip';
import { getStop } from '../lib/routes';
import { useJourneyStore, bundleOrigin } from '../store/journeyStore';
import { Stop0Stage } from './Stop0Stage';
import { Stop1Stage } from './Stop1Stage';

const STOP_CONTENT: Record<number, { paragraphs: string[]; takeaway: string; previous?: string }> = {
  0: {
    paragraphs: [
      'A video frame is a grid of macroblocks — 16×16 regions of luma, with associated chroma.',
      'We will follow one block through a real H.264 encode. First, find it in the frame.',
    ],
    takeaway: 'Compression works on small, local regions of the image — not on the whole frame at once.',
  },
  1: {
    paragraphs: [
      'A macroblock is just numbers: brightness (Y) and color (Cb, Cr) samples.',
      'This encode starts from a 4:2:0 source. If it came from fuller-resolution color, chroma was discarded upstream — not by the H.264 steps we are about to trace.',
    ],
    takeaway: 'Before any prediction or transform, the block is already a structured array of samples.',
    previous: 'One 16×16 region highlighted in the frame',
  },
};

function PlaceholderStage({ stopId }: { stopId: number }) {
  return (
    <section className="placeholder-stage" aria-label={`Stop ${stopId} placeholder`}>
      <p>Stop {stopId} — coming in a later milestone.</p>
    </section>
  );
}

export function StopView() {
  const { stopId: param } = useParams();
  const navigate = useNavigate();
  const stopId = Number(param);
  const stop = getStop(stopId);
  const bundle = useJourneyStore((s) => s.bundle);
  const content = STOP_CONTENT[stopId];

  if (!stop || !content) {
    return (
      <main>
        <p>Stop not found.</p>
        <Link to="/journey/0">Start over</Link>
      </main>
    );
  }

  const Stage =
    stopId === 0 ? Stop0Stage : stopId === 1 ? Stop1Stage : () => <PlaceholderStage stopId={stopId} />;

  return (
    <main className="stop-layout">
      <div className="stop-stage">
        <Stage />
      </div>
      <NarratorColumn
        question={stop.question}
        paragraphs={content.paragraphs}
        takeaway={content.takeaway}
        provenance={bundle ? bundleOrigin(bundle) : 'fixture'}
        interaction={
          stopId === 1 ? (
            <p className="interaction-hint">Toggle Y, Cb, Cr and hover or tab through the 4×4 detail tile.</p>
          ) : stopId === 0 ? (
            <p className="interaction-hint">Use the view buttons to move from frame → grid → our block.</p>
          ) : undefined
        }
      />
      <ThenNowStrip
        previousLabel={content.previous}
        nextQuestion={stop.nextQuestion}
        nextStopId={stopId < 11 ? stopId + 1 : undefined}
      />
      {stopId === 0 && (
        <p className="resume-hint">
          <button type="button" onClick={() => navigate('/journey/0')}>
            Journey root
          </button>
        </p>
      )}
    </main>
  );
}
