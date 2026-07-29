import { transformBasis4x4 } from '../codec';
import { Block4x4Grid } from './Block4x4Grid';

const BASIS_LABELS = [
  'DC — average',
  'Vertical detail (low)',
  'Vertical detail (mid)',
  'Vertical detail (high)',
  'Horizontal detail (low)',
  'Diagonal mix',
  'Diagonal mix',
  'Diagonal mix',
  'Horizontal detail (mid)',
  'Diagonal mix',
  'Diagonal mix',
  'Diagonal mix',
  'Horizontal detail (high)',
  'Diagonal mix',
  'Diagonal mix',
  'Diagonal mix',
];

interface BasisGalleryProps {
  selectedIndex?: number | null;
  onSelectBasis?: (index: number) => void;
  className?: string;
}

export function BasisGallery({ selectedIndex = null, onSelectBasis, className }: BasisGalleryProps) {
  const patterns = Array.from({ length: 16 }, (_, index) => {
    const row = Math.floor(index / 4);
    const col = index % 4;
    return transformBasis4x4(row, col);
  });

  return (
    <div className={className}>
      <Block4x4Grid
        blocks={patterns}
        selectedIndex={selectedIndex}
        onSelectBlock={onSelectBasis}
        valueToIntensity={(value) => {
          const scaled = 128 + value * 12;
          return Math.max(0, Math.min(255, Math.round(scaled)));
        }}
        label="H.264 4×4 transform basis patterns"
      />
      {selectedIndex !== null && selectedIndex !== undefined ? (
        <p className="stage-caption">
          Basis {selectedIndex + 1}: {BASIS_LABELS[selectedIndex] ?? 'frequency component'}
        </p>
      ) : (
        <p className="stage-caption">
          Sixteen fixed patterns — the encoder expresses each 4×4 residual as a weighted sum of these.
        </p>
      )}
    </div>
  );
}
