import { useMemo } from 'react';

interface Block4x4GridProps {
  /** Sixteen 4×4 blocks in raster order, each length 16 row-major. */
  blocks: number[][];
  /** Optional per-block highlight (e.g. selected index). */
  selectedIndex?: number | null;
  onSelectBlock?: (index: number) => void;
  /** Maps sample value to display intensity 0–255. */
  valueToIntensity: (value: number) => number;
  /** Optional numeric overlay for coefficient tiles. */
  showValues?: boolean;
  className?: string;
  label: string;
}

function blockLabel(index: number): string {
  return `4×4 block ${index + 1} of 16`;
}

export function Block4x4Grid({
  blocks,
  selectedIndex = null,
  onSelectBlock,
  valueToIntensity,
  showValues = false,
  className,
  label,
}: Block4x4GridProps) {
  const cellSize = showValues ? 18 : 10;

  const grid = useMemo(
    () =>
      blocks.map((block, blockIndex) => (
        <g key={blockIndex} transform={`translate(${(blockIndex % 4) * (cellSize * 4 + 4)}, ${Math.floor(blockIndex / 4) * (cellSize * 4 + 4)})`}>
          <rect
            x={-1}
            y={-1}
            width={cellSize * 4 + 2}
            height={cellSize * 4 + 2}
            fill="none"
            stroke={selectedIndex === blockIndex ? 'var(--highlight)' : 'rgba(255,255,255,0.15)'}
            strokeWidth={selectedIndex === blockIndex ? 2 : 1}
            rx={2}
          />
          {onSelectBlock ? (
            <rect
              x={0}
              y={0}
              width={cellSize * 4}
              height={cellSize * 4}
              fill="transparent"
              role="button"
              tabIndex={0}
              aria-label={blockLabel(blockIndex)}
              onClick={() => onSelectBlock(blockIndex)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectBlock(blockIndex);
                }
              }}
            />
          ) : null}
          {block.map((value, i) => {
            const x = (i % 4) * cellSize;
            const y = Math.floor(i / 4) * cellSize;
            const intensity = valueToIntensity(value);
            return (
              <g key={i}>
                <rect x={x} y={y} width={cellSize} height={cellSize} fill={`rgb(${intensity}, ${intensity}, ${intensity})`} />
                {showValues ? (
                  <text
                    x={x + cellSize / 2}
                    y={y + cellSize / 2 + 4}
                    textAnchor="middle"
                    fontSize="9"
                    fill={intensity > 140 ? '#111' : '#eee'}
                  >
                    {value}
                  </text>
                ) : null}
              </g>
            );
          })}
        </g>
      )),
    [blocks, cellSize, onSelectBlock, selectedIndex, showValues, valueToIntensity],
  );

  const width = 4 * (cellSize * 4 + 4) - 4;
  const height = width;

  return (
    <svg
      className={className}
      width={width}
      height={height}
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
    >
      {grid}
    </svg>
  );
}
