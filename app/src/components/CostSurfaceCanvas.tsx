import { useCallback, useEffect, useRef } from 'react';
import { DISTORTION_SURFACE_GRID } from '../codec';
import type { OfflineDistortionSurface } from '../types/journey';
import {
  clampSurfaceOffset,
  offsetFromSurfaceIndex,
  surfaceIndexFromOffset,
  surfaceMinMax,
  type DistortionMetric,
} from '../lib/distortionSurface';

const GRID = DISTORTION_SURFACE_GRID;

interface CostSurfaceCanvasProps {
  surface: OfflineDistortionSurface;
  metric: DistortionMetric;
  cursorOffset: { dx: number; dy: number };
  winnerOffset?: { dx: number; dy: number };
  showWinner: boolean;
  onCursorOffsetChange: (offset: { dx: number; dy: number }) => void;
  className?: string;
}

function heatColor(t: number): [number, number, number] {
  const v = Math.max(0, Math.min(1, t));
  const r = Math.round(24 + v * 210);
  const g = Math.round(36 + v * 170);
  const b = Math.round(110 - v * 85);
  return [r, g, b];
}

function offsetFromPointer(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
): { dx: number; dy: number } {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * GRID;
  const y = ((clientY - rect.top) / rect.height) * GRID;
  const col = Math.max(0, Math.min(GRID - 1, Math.floor(x)));
  const row = Math.max(0, Math.min(GRID - 1, Math.floor(y)));
  return offsetFromSurfaceIndex(row * GRID + col);
}

export function CostSurfaceCanvas({
  surface,
  metric,
  cursorOffset,
  winnerOffset,
  showWinner,
  onCursorOffsetChange,
  className,
}: CostSurfaceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragging = useRef(false);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const values = metric === 'sad' ? surface.sad : surface.satd;
    const { min, max } = surfaceMinMax(surface, metric);
    const span = Math.max(1, max - min);
    const image = ctx.createImageData(GRID, GRID);

    for (let row = 0; row < GRID; row++) {
      for (let col = 0; col < GRID; col++) {
        const idx = row * GRID + col;
        const v = values[idx] ?? max;
        const t = 1 - (v - min) / span;
        const [r, g, b] = heatColor(t);
        const o = idx * 4;
        image.data[o] = r;
        image.data[o + 1] = g;
        image.data[o + 2] = b;
        image.data[o + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);

    const center = (GRID - 1) / 2;
    const drawMarker = (dx: number, dy: number, color: string, lineWidth: number) => {
      const x = center + dx + 0.5;
      const y = center + dy + 0.5;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.stroke();
    };

    drawMarker(0, 0, '#9aa3b8', 1.5);

    if (showWinner && winnerOffset) {
      drawMarker(winnerOffset.dx, winnerOffset.dy, '#ffcc00', 2.5);
    }

    const cx = center + cursorOffset.dx + 0.5;
    const cy = center + cursorOffset.dy + 0.5;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy);
    ctx.lineTo(cx + 6, cy);
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx, cy + 6);
    ctx.stroke();
  }, [surface, metric, cursorOffset, winnerOffset, showWinner]);

  useEffect(() => {
    paint();
  }, [paint]);

  const handlePointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const offset = clampSurfaceOffset(
      offsetFromPointer(canvas, clientX, clientY).dx,
      offsetFromPointer(canvas, clientX, clientY).dy,
    );
    onCursorOffsetChange(offset);
  };

  return (
    <canvas
      ref={canvasRef}
      className={className}
      width={GRID}
      height={GRID}
      role="img"
      aria-label={`${metric.toUpperCase()} cost surface. Drag to explore motion vectors around MVP.`}
      tabIndex={0}
      onPointerDown={(e) => {
        dragging.current = true;
        canvasRef.current?.setPointerCapture(e.pointerId);
        handlePointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (!dragging.current) return;
        handlePointer(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        dragging.current = false;
        canvasRef.current?.releasePointerCapture(e.pointerId);
      }}
      onPointerLeave={() => {
        dragging.current = false;
      }}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 4 : 1;
        let { dx, dy } = cursorOffset;
        if (e.key === 'ArrowLeft') dx -= step;
        else if (e.key === 'ArrowRight') dx += step;
        else if (e.key === 'ArrowUp') dy -= step;
        else if (e.key === 'ArrowDown') dy += step;
        else return;
        e.preventDefault();
        onCursorOffsetChange(clampSurfaceOffset(dx, dy));
      }}
    />
  );
}

export { surfaceIndexFromOffset };
