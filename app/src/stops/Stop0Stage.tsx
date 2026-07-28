import { useState } from 'react';
import { LumaPreviewCanvas } from '../components/LumaPreviewCanvas';
import { ProtagonistPanel } from '../shell/ProtagonistPanel';
import { useJourneyStore } from '../store/journeyStore';

export function Stop0Stage() {
  const bundle = useJourneyStore((s) => s.bundle);
  const [phase, setPhase] = useState<'frame' | 'grid' | 'block'>('frame');

  if (!bundle) return <p>Loading…</p>;

  const { p, idr } = bundle.frames;
  const { mbX, mbY } = bundle.protagonist;
  const frame = p;

  return (
    <ProtagonistPanel label="Frame and macroblock location">
      <div className="stop0-controls">
        <button type="button" onClick={() => setPhase('frame')} aria-pressed={phase === 'frame'}>
          Full frame
        </button>
        <button type="button" onClick={() => setPhase('grid')} aria-pressed={phase === 'grid'}>
          Grid overlay
        </button>
        <button type="button" onClick={() => setPhase('block')} aria-pressed={phase === 'block'}>
          Our block
        </button>
      </div>
      <LumaPreviewCanvas
        preview={frame.lumaPreview}
        mbX={mbX}
        mbY={mbY}
        frameWidth={frame.width}
        frameHeight={frame.height}
        showGrid={phase !== 'frame'}
        highlightMb={phase === 'block'}
        className="stage-canvas"
      />
      <p className="stage-caption">
        P-frame {bundle.frames.pIndex} · macroblock at ({mbX}, {mbY}) · address {bundle.protagonist.mbAddress}
      </p>
      <p className="visually-muted">Reference frame (IDR) is frame {idr.width}×{idr.height} — shown in Stop 2.</p>
    </ProtagonistPanel>
  );
}
