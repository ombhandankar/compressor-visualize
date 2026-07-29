import { Link, useNavigate, useParams } from 'react-router-dom';
import { NarratorColumn } from '../shell/NarratorColumn';
import { ThenNowStrip } from '../shell/ThenNowStrip';
import { getStop } from '../lib/routes';
import { useJourneyStore, bundleOrigin } from '../store/journeyStore';
import { Stop0Stage } from './Stop0Stage';
import { Stop1Stage } from './Stop1Stage';
import { Stop2Stage } from './Stop2Stage';
import { Stop3Stage } from './Stop3Stage';
import { Stop4Stage } from './Stop4Stage';
import { Stop5Stage } from './Stop5Stage';
import { Stop6Stage } from './Stop6Stage';
import { Stop7Stage } from './Stop7Stage';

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
  4: {
    paragraphs: [
      'A macroblock is not only “which motion vector?” — the encoder first chooses a mode: skip, an inter partition, or intra.',
      'Each candidate gets a distortion score and a rate estimate. Lagrange cost J = D + λR trades match quality against bits to signal the choice.',
    ],
    takeaway:
      'Mode decision is rate–distortion optimization over a small menu of candidates — x264 picked P_L0_16x16 here, not skip and not a finer partition.',
    previous: 'Quarter-pel winner vs integer-pel rounding',
  },
  5: {
    paragraphs: [
      'Subtract the prediction from the current block and you get the residual — the correction motion compensation did not explain.',
      'Those values are often small and clustered near zero. That is what later transform and quantization stages compress — but nothing has been discarded yet.',
    ],
    takeaway:
      'Prediction hands off a structured residual correction. It does not emit final bits or shrink the evidence ledger.',
    previous: 'RD candidate table and x264’s mode choice',
  },
  6: {
    paragraphs: [
      'The residual is still in the pixel domain — sixteen numbers per 4×4 patch, signed corrections on a grid.',
      'H.264 applies a fixed 4×4 integer transform on each patch, rewriting those samples as coefficients on sixteen basis patterns. Same information, different coordinates.',
    ],
    takeaway:
      'Transform is a change of basis, not compression yet — coefficients are still full-precision integers until quantization.',
    previous: 'Amplified residual and Part 1 recap',
  },
  7: {
    paragraphs: [
      'Quantization maps each transform coefficient to a small integer level — dividing by a step size and rounding.',
      'Coefficients smaller than half a step become zero. That is irreversible loss: the encoder deliberately throws away detail it thinks the eye will not miss.',
    ],
    takeaway:
      'Quantization is the first lossy stage — fewer nonzero levels mean less to encode later, at the cost of reconstruction error.',
    previous: 'Transform basis and coefficient tiles',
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
            : stopId === 4
              ? Stop4Stage
              : stopId === 5
                ? Stop5Stage
                : stopId === 6
                  ? Stop6Stage
                  : stopId === 7
                    ? Stop7Stage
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
          ) : stopId === 4 ? (
            <p className="interaction-hint">
              Compare evaluated vs pruned rows. Rate estimates use a labeled toy model — not CABAC bit counts.
            </p>
          ) : stopId === 5 ? (
            <p className="interaction-hint">
              Drag the amplification slider to visualize the residual. Compare source vs residual histograms.
            </p>
          ) : stopId === 6 ? (
            <p className="interaction-hint">
              Select a 4×4 residual block and inspect its coefficient tile. Explore the basis pattern gallery.
            </p>
          ) : stopId === 7 ? (
            <p className="interaction-hint">
              Drag the QP slider and watch levels go to zero. Compare residual, reconstruction, and quantization error.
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
