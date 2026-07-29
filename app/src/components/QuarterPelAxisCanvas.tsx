import { useEffect, useRef } from 'react';

interface QuarterPelAxisCanvasProps {
  /** Integer sample values along one axis (length ≥ 2). */
  samples: number[];
  /** Fractional offset in quarter-pel units (0–3). */
  qpelFrac: number;
  axisLabel: string;
  className?: string;
}

export function QuarterPelAxisCanvas({
  samples,
  qpelFrac,
  axisLabel,
  className,
}: QuarterPelAxisCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = 280;
  const height = 100;
  const margin = 28;
  const plotW = width - margin * 2;
  const plotH = height - margin - 12;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || samples.length < 2) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#12151c';
    ctx.fillRect(0, 0, width, height);

    const n = samples.length;
    const cellW = plotW / (n - 1);
    const maxV = Math.max(...samples, 1);
    const minV = Math.min(...samples, 0);
    const span = Math.max(1, maxV - minV);

    const yOf = (v: number) => margin + plotH - ((v - minV) / span) * plotH;

    for (let i = 0; i < n; i++) {
      const x = margin + i * cellW;
      ctx.strokeStyle = '#2d3348';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, margin);
      ctx.lineTo(x, margin + plotH);
      ctx.stroke();

      ctx.fillStyle = '#9aa3b8';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText(String(i), x - 3, margin + plotH + 12);

      const v = samples[i] ?? 0;
      ctx.fillStyle = '#6eb5ff';
      ctx.beginPath();
      ctx.arc(x, yOf(v), 4, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let q = 1; q < 4; q++) {
      const tickX = margin + q * (cellW / 4);
      ctx.strokeStyle = 'rgba(154, 163, 184, 0.35)';
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(tickX, margin);
      ctx.lineTo(tickX, margin + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const winnerX = margin + (qpelFrac / 4) * cellW;
    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(winnerX, margin - 4);
    ctx.lineTo(winnerX, margin + plotH + 4);
    ctx.stroke();

    ctx.fillStyle = '#e8eaef';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(axisLabel, margin, 12);
    ctx.fillStyle = '#ffcc00';
    ctx.fillText(`¼-pel +${qpelFrac}/4`, winnerX + 4, margin + 8);
  }, [samples, qpelFrac, axisLabel, plotW, plotH, margin, width, height]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      width={width}
      height={height}
      role="img"
      aria-label={`${axisLabel}: integer samples with quarter-pel offset ${qpelFrac} of 4`}
    />
  );
}
