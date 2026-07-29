import { useEffect, useRef } from 'react';

interface ResidualBlockCanvasProps {
  residual: number[];
  amplification: number;
  className?: string;
}

export function ResidualBlockCanvas({ residual, amplification, className }: ResidualBlockCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = 160;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cell = size / 16;
    ctx.fillStyle = '#12151c';
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = residual[y * 16 + x] ?? 0;
        const v = Math.max(0, Math.min(255, Math.round(128 + r * amplification)));
        ctx.fillStyle = `rgb(${v}, ${v}, ${v})`;
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }

    ctx.strokeStyle = 'rgba(255, 220, 80, 0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, size, size);
  }, [residual, amplification, size]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      width={size}
      height={size}
      role="img"
      aria-label={`Residual block at ${amplification}× amplification; mid-gray is zero`}
    />
  );
}
