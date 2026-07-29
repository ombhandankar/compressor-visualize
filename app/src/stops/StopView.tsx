import { Link, useNavigate, useParams } from 'react-router-dom';
import { NarratorColumn } from '../shell/NarratorColumn';
import { ThenNowStrip } from '../shell/ThenNowStrip';
import { getStop } from '../lib/routes';
import { useJourneyStore, bundleOrigin } from '../store/journeyStore';
import { Stop0Stage } from './Stop0Stage';
import { Stop1Stage } from './Stop1Stage';
import { Stop2Stage } from './Stop2Stage';
import { Stop3Stage } from './Stop3Stage';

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
  2: {
    paragraphs: [
      'The encoder already decoded the previous frame. That reconstruction — not the original camera pixels — is the reference for motion search.',
      'For each candidate motion vector, it copies a 16×16 patch from the reference and measures how wrong the guess is. Lower distortion means a better match.',
    ],
    takeaway:
      'Motion estimation is a search over “where did this block come from?” — measured as distortion against the current block, not as bits saved yet.',
    previous: 'Y / Cb / Cr sample arrays for our macroblock',
  },
  3: {
    paragraphs: [
      'Motion vectors are stored in quarter-pel units — four steps per integer pixel. The encoder can point between the samples of the decoded reference frame.',
      'For our block, x264’s winner lands on an integer column but a fractional row. Snapping to the nearest integer-pel position would worsen the match.',
    ],
    takeaway:
      'Sub-pixel interpolation lets the predictor copy blended reference values, not just whole pixels — at the cost of more search positions and filtering.',
    previous: 'Cost surface search and x264’s chosen motion vector',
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
    stopId === 0
      ? Stop0Stage
      : stopId === 1
        ? Stop1Stage
        : stopId === 2
          ? Stop2Stage
          : stopId === 3
            ? Stop3Stage
            : () => <PlaceholderStage stopId={stopId} />;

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
          ) : stopId === 2 ? (
            <p className="interaction-hint">
              Drag the cost surface or use arrow keys (Shift for faster steps). Lock in a vector, then reveal x264&apos;s
              choice.
            </p>
          ) : stopId === 3 ? (
            <p className="interaction-hint">
              Compare integer-pel rounding vs x264&apos;s fractional winner. Inspect the sub-pixel axis diagram.
            </p>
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
