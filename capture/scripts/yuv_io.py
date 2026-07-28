"""Raw YUV 4:2:0 helpers for capture pipeline."""
from __future__ import annotations

from pathlib import Path

import numpy as np


def yuv420_frame_size(width: int, height: int) -> int:
    return width * height * 3 // 2


def read_yuv420(path: Path, width: int, height: int, frame_count: int) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    frame_bytes = yuv420_frame_size(width, height)
    raw = path.read_bytes()
    expected = frame_bytes * frame_count
    if len(raw) < expected:
        raise ValueError(f"{path}: need {expected} bytes, got {len(raw)}")

    y_size = width * height
    uv_w, uv_h = width // 2, height // 2
    uv_size = uv_w * uv_h

    y = np.zeros((frame_count, height, width), dtype=np.uint8)
    cb = np.zeros((frame_count, uv_h, uv_w), dtype=np.uint8)
    cr = np.zeros((frame_count, uv_h, uv_w), dtype=np.uint8)

    offset = 0
    for f in range(frame_count):
        y[f] = np.frombuffer(raw, dtype=np.uint8, count=y_size, offset=offset).reshape(height, width)
        offset += y_size
        cb[f] = np.frombuffer(raw, dtype=np.uint8, count=uv_size, offset=offset).reshape(uv_h, uv_w)
        offset += uv_size
        cr[f] = np.frombuffer(raw, dtype=np.uint8, count=uv_size, offset=offset).reshape(uv_h, uv_w)
        offset += uv_size

    return y, cb, cr


def write_yuv420(path: Path, y: np.ndarray, cb: np.ndarray, cr: np.ndarray) -> None:
    frames = y.shape[0]
    with path.open("wb") as f:
        for i in range(frames):
            f.write(y[i].tobytes())
            f.write(cb[i].tobytes())
            f.write(cr[i].tobytes())


def downsample_luma_preview(y_plane: np.ndarray, out_w: int, out_h: int) -> list[int]:
    h, w = y_plane.shape
    ys = np.linspace(0, h - 1, out_h).astype(int)
    xs = np.linspace(0, w - 1, out_w).astype(int)
    return [int(y_plane[yy, xx]) for yy in ys for xx in xs]


def extract_mb_luma(y_plane: np.ndarray, mb_x: int, mb_y: int, block: int = 16) -> list[int]:
    patch = y_plane[mb_y : mb_y + block, mb_x : mb_x + block]
    return patch.reshape(-1).astype(int).tolist()


def extract_mb_chroma(cb: np.ndarray, cr: np.ndarray, mb_x: int, mb_y: int) -> tuple[list[int], list[int]]:
    cx, cy = mb_x // 2, mb_y // 2
    cb_patch = cb[cy : cy + 8, cx : cx + 8]
    cr_patch = cr[cy : cy + 8, cx : cx + 8]
    return cb_patch.reshape(-1).astype(int).tolist(), cr_patch.reshape(-1).astype(int).tolist()
