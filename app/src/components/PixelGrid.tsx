interface PixelGridProps {
  values: number[];
  size: number;
  title: string;
  onHover?: (index: number, value: number) => void;
}

export function PixelGrid({ values, size, title, onHover }: PixelGridProps) {
  return (
    <div className="pixel-grid-wrap">
      <p className="pixel-grid-title">{title}</p>
      <div
        className="pixel-grid"
        style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
        role="grid"
        aria-label={title}
      >
        {values.map((v, i) => (
          <div
            key={i}
            className="pixel-cell"
            role="gridcell"
            tabIndex={0}
            onFocus={() => onHover?.(i, v)}
            onMouseEnter={() => onHover?.(i, v)}
            aria-label={`Sample ${i}: ${v}`}
          >
            <span className="pixel-value">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
