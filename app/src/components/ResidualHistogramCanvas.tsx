import { useEffect, useRef } from 'react';

interface ResidualHistogramCanvasProps {
  sourceBins: number[];
  sourceLabel: string;
  residualBins: number[];
  residualLabel: string;
  residualMin: number;
  residualMax: number;
  className?: string;
}

function drawBars(
  ctx: CanvasRenderingContext2D,
  bins: number[],
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  label: string,
  xLabel?: (index: number) => string,
) {
  const max = Math.max(1, ...bins);
  const barW = width / bins.length;

  ctx.fillStyle = '#9aa3b8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(label, x, y - 4);

  for (let i = 0; i < bins.length; i++) {
    const count = bins[i] ?? 0;
    const barH = (count / max) * height;
    ctx.fillStyle = color;
    ctx.fillRect(x + i * barW, y + height - barH, Math.max(1, barW - 1), barH);
  }

  ctx.strokeStyle = '#2d3348';
  ctx.strokeRect(x, y, width, height);

  if (xLabel && bins.length <= 32) {
    ctx.fillStyle = '#6b7280';
    ctx.font = '9px system-ui, sans-serif';
    const step = bins.length > 16 ? 4 : 2;
    for (let i = 0; i < bins.length; i += step) {
      ctx.fillText(xLabel(i), x + i * barW, y + height + 12);
    }
  }
}

export function ResidualHistogramCanvas({
  sourceBins,
  sourceLabel,
  residualBins,
  residualLabel,
  residualMin,
  residualMax,
  className,
}: ResidualHistogramCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gap = 24;
  const chartW = 200;
  const chartH = 100;
  const width = chartW * 2 + gap;
  const height = chartH + 36;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#12151c';
    ctx.fillRect(0, 0, width, height);

    // Downsample source to 32 bins for readability (luma clusters in ~80–130 for this block).
    const sourceStride = Math.max(1, Math.floor(sourceBins.length / 32));
    const sourceCompact: number[] = [];
    for (let i = 0; i < sourceBins.length; i += sourceStride) {
      let sum = 0;
      for (let j = 0; j < sourceStride && i + j < sourceBins.length; j++) {
        sum += sourceBins[i + j] ?? 0;
      }
      sourceCompact.push(sum);
    }

    drawBars(ctx, sourceCompact, 0, 20, chartW, chartH, '#6eb5ff', sourceLabel, (i) =>
      String(i * sourceStride),
    );

    drawBars(
      ctx,
      residualBins,
      chartW + gap,
      20,
      chartW,
      chartH,
      '#b388ff',
      residualLabel,
      (i) => String(residualMin + i),
    );
  }, [sourceBins, sourceLabel, residualBins, residualLabel, residualMin, residualMax, chartW, chartH, gap, width, height]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      width={width}
      height={height}
      role="img"
      aria-label={`${sourceLabel} and ${residualLabel} histograms`}
    />
  );
}
