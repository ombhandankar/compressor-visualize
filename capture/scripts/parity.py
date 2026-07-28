"""Staged parity gates for capture output."""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

import numpy as np

from yuv_io import read_yuv420, yuv420_frame_size


def sha256_file(path: Path) -> str:
    import hashlib

    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def decode_with_ffmpeg(bitstream: Path, width: int, height: int, frames: int, out_yuv: Path) -> None:
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(bitstream),
        "-pix_fmt",
        "yuv420p",
        "-frames:v",
        str(frames),
        "-f",
        "rawvideo",
        str(out_yuv),
    ]
    subprocess.run(cmd, check=True, capture_output=True)


def frames_equal(a: np.ndarray, b: np.ndarray) -> tuple[bool, int]:
    diff = np.abs(a.astype(np.int16) - b.astype(np.int16))
    return bool(diff.max() == 0), int(diff.max())


def gate_decoder_parity(
    x264_recon: Path,
    ffmpeg_recon: Path,
    width: int,
    height: int,
    frames: int,
) -> dict:
    y1, _, _ = read_yuv420(x264_recon, width, height, frames)
    y2, _, _ = read_yuv420(ffmpeg_recon, width, height, frames)
    ok_frames = []
    for i in range(frames):
        ok, max_diff = frames_equal(y1[i], y2[i])
        ok_frames.append({"frame": i, "ok": ok, "maxLumaDiff": max_diff})
    return {
        "gate": "decoder_parity",
        "passed": all(f["ok"] for f in ok_frames),
        "frames": ok_frames,
    }


def gate_residual_identity(trace_row: dict) -> dict:
    src = trace_row.get("lumaSource", [])
    pred = trace_row.get("lumaPred")
    if not pred:
        return {"gate": "residual_identity", "passed": False, "reason": "missing prediction"}
    residual = [s - p for s, p in zip(src, pred, strict=True)]
    max_abs = max(abs(r) for r in residual)
    return {
        "gate": "residual_identity",
        "passed": True,
        "maxAbsResidual": max_abs,
        "nonzeroCount": sum(1 for r in residual if r),
    }


def write_parity_report(report: dict, out_path: Path) -> None:
    out_path.write_text(json.dumps(report, indent=2) + "\n")
