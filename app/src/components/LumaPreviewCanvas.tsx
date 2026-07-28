import { useEffect, useRef } from 'react';

interface LumaPreviewCanvasProps {
  preview: { width: number; height: number; samples: number[] };
  mbX: number;
  mbY: number;
  frameWidth: number;
  frameHeight: number;
  showGrid?: boolean;
  highlightMb?: boolean;
  className?: string;
}

export function LumaPreviewCanvas({
  preview,
  mbX,
  mbY,
  frameWidth,
  frameHeight,
  showGrid = false,
  highlightMb = false,
  className,
}: LumaPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height, samples } = preview;
    const imageData = ctx.createImageData(width, height);
    for (let i = 0; i < samples.length; i++) {
      const v = samples[i] ?? 0;
      const o = i * 4;
      imageData.data[o] = v;
      imageData.data[o + 1] = v;
      imageData.data[o + 2] = v;
      imageData.data[o + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);

    if (showGrid || highlightMb) {
      const scaleX = width / frameWidth;
      const scaleY = height / frameHeight;
      const mbW = 16 * scaleX;
      const mbH = 16 * scaleY;
      const x = mbX * scaleX;
      const y = mbY * scaleY;

      if (showGrid) {
        ctx.strokeStyle = 'rgba(255, 220, 80, 0.35)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx <= frameWidth; gx += 16) {
          const px = gx * scaleX;
          ctx.beginPath();
          ctx.moveTo(px, 0);
          ctx.lineTo(px, height);
          ctx.stroke();
        }
        for (let gy = 0; gy <= frameHeight; gy += 16) {
          const py = gy * scaleY;
          ctx.beginPath();
          ctx.moveTo(0, py);
          ctx.lineTo(width, py);
          ctx.stroke();
        }
      }

      if (highlightMb) {
        ctx.strokeStyle = '#ffcc00';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, mbW, mbH);
      }
    }
  }, [preview, mbX, mbY, frameWidth, frameHeight, showGrid, highlightMb]);

  return (
  <canvas
    ref={canvasRef}
    className={className}
    width={preview.width}
    height={preview.height}
    role="img"
    aria-label="Frame luma preview with macroblock grid"
  />
  );
}
