import { useEffect, useRef } from 'react';

interface MacroblockPairPreviewProps {
  source: number[];
  prediction: number[] | null;
  labelSource?: string;
  labelPrediction?: string;
  className?: string;
}

function drawBlock(ctx: CanvasRenderingContext2D, samples: number[], x0: number, y0: number, size: number) {
  const cell = size / 16;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const v = samples[y * 16 + x] ?? 0;
      ctx.fillStyle = `rgb(${v}, ${v}, ${v})`;
      ctx.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
    }
  }
  ctx.strokeStyle = 'rgba(255, 220, 80, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, size, size);
}

export function MacroblockPairPreview({
  source,
  prediction,
  labelSource = 'Current block',
  labelPrediction = 'Prediction',
  className,
}: MacroblockPairPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const blockSize = 128;
  const gap = 16;
  const width = blockSize * 2 + gap;
  const height = blockSize + 24;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#12151c';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#9aa3b8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(labelSource, 0, 12);
    ctx.fillText(labelPrediction, blockSize + gap, 12);

    drawBlock(ctx, source, 0, 20, blockSize);

    if (prediction) {
      drawBlock(ctx, prediction, blockSize + gap, 20, blockSize);
    } else {
      ctx.fillStyle = '#2d3348';
      ctx.fillRect(blockSize + gap, 20, blockSize, blockSize);
      ctx.fillStyle = '#9aa3b8';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText('—', blockSize + gap + blockSize / 2 - 4, 20 + blockSize / 2);
    }
  }, [source, prediction, labelSource, labelPrediction, blockSize, gap, width, height]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      width={width}
      height={height}
      role="img"
      aria-label={`${labelSource} beside ${prediction ? labelPrediction : 'empty prediction'}`}
    />
  );
}
