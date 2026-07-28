"""Raw YUV 4:2:0 helpers for capture pipeline."""

from __future__ import annotations

from pathlib import Path

import numpy as np


def yuv420_frame_size(width: int, height: int) -> int:
    return width * height * 3 // 2


def read_yuv420(path: Path, width: int, height: int, frame_count: int) -> dict[str, np.ndarray]:
    expected = yuv420_frame_size(width, height) * frame_count
    data = path.read_bytes()
    if len(data) < expected:
        raise ValueError(f"{path}: need {expected} bytes, got {len(data)}")
    y_size = width * height
    uv_size = y_size // 4
    frames_y: list[np.ndarray] = []
    frames_u: list[np.ndarray] = []
    frames_v: list[np.ndarray] = []
    offset = 0
    for _ in range(frame_count):
        y = np.frombuffer(data, dtype=np.uint8, count=y_size, offset=offset)
        offset += y_size
        u = np.frombuffer(data, dtype=np.uint8, count=uv_size, offset=offset)
        offset += uv_size
        v = np.frombuffer(data, dtype=np.uint8, count=uv_size, offset=offset)
        offset += uv_size
        frames_y.append(y.reshape(height, width).copy())
        frames_u.append(u.reshape(height // 2, width // 2).copy())
        frames_v.append(v.reshape(height // 2, width // 2).copy())
    return {"y": np.stack(frames_y), "u": np.stack(frames_u), "v": np.stack(frames_v)}


def write_yuv420(path: Path, y: np.ndarray, u: np.ndarray, v: np.ndarray) -> None:
    path.write_bytes(y.tobytes() + u.tobytes() + v.tobytes())


def downsample_luma_preview(luma: np.ndarray, out_w: int, out_h: int) -> list[int]:
    h, w = luma.shape
    step_y = h / out_h
    step_x = w / out_w
    samples: list[int] = []
    for row in range(out_h):
        sy = min(int(row * step_y), h - 1)
        for col in range(out_w):
            sx = min(int(col * step_x), w - 1)
            samples.append(int(luma[sy, sx]))
    return samples


def extract_mb_luma(luma: np.ndarray, mb_x: int, mb_y: int, block: int = 16) -> list[int]:
    patch = luma[mb_y : mb_y + block, mb_x : mb_x + block]
    return patch.reshape(-1).tolist()


def extract_mb_chroma(cb: np.ndarray, cr: np.ndarray, mb_x: int, mb_y: int, block: int = 8) -> dict[str, list[int]]:
    cx = mb_x // 2
    cy = mb_y // 2
    return {
        "cb": cb[cy : cy + block, cx : cx + block].reshape(-1).tolist(),
        "cr": cr[cy : cy + block, cx : cx + block].reshape(-1).tolist(),
    }
