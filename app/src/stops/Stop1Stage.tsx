import { useState } from 'react';
import { PixelGrid } from '../components/PixelGrid';
import { ProtagonistPanel } from '../shell/ProtagonistPanel';
import { useJourneyStore } from '../store/journeyStore';

export function Stop1Stage() {
  const bundle = useJourneyStore((s) => s.bundle);
  const sandbox = useJourneyStore((s) => s.getSandbox(1));
  const setSandbox = useJourneyStore((s) => s.setSandbox);
  const [hovered, setHovered] = useState<string | null>(null);

  if (!bundle) return <p>Loading…</p>;

  const { protagonist } = bundle;
  const plane = sandbox.activePlane;
  const values =
    plane === 'y'
      ? protagonist.luma.slice(0, 16)
      : plane === 'cb'
        ? protagonist.chroma.cb.slice(0, 16)
        : protagonist.chroma.cr.slice(0, 16);
  const gridSize = plane === 'y' ? 4 : 4;

  return (
    <ProtagonistPanel label="Macroblock planes">
      <div className="plane-toggle" role="group" aria-label="Color plane">
        {(['y', 'cb', 'cr'] as const).map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={plane === p}
            onClick={() => setSandbox(1, { activePlane: p })}
          >
            {p === 'y' ? 'Y (luma)' : p === 'cb' ? 'Cb' : 'Cr'}
          </button>
        ))}
      </div>
      <PixelGrid
        values={values}
        size={gridSize}
        title={`4×4 detail — ${plane.toUpperCase()} (top-left of macroblock)`}
        onHover={(_, v) => setHovered(String(v))}
      />
      {hovered !== null && (
        <p className="hover-readout" aria-live="polite">
          Selected sample value: {hovered}
        </p>
      )}
      {plane !== 'y' && (
        <p className="chroma-note">
          Chroma samples cover 8×8 in a 16×16 macroblock — half the luma resolution in each axis.
        </p>
      )}
    </ProtagonistPanel>
  );
}
