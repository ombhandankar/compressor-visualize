"""Emit validated web-projection journey.json from capture artifacts."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from PIL import Image

from yuv_io import downsample_luma_preview, extract_mb_chroma, extract_mb_luma, read_yuv420


def _write_luma_png(y_plane, path: Path) -> None:
    Image.fromarray(y_plane, mode="L").save(path)


def build_web_projection(
    *,
    bundle_id: str,
    config: dict[str, Any],
    manifest: dict[str, Any],
    source_yuv: Path,
    recon_yuv: Path,
    protagonist: dict[str, Any],
    out_dir: Path,
) -> Path:
    width = config["source"]["width"]
    height = config["source"]["height"]
    frames = config["source"]["frameCount"]

    y, cb, cr = read_yuv420(source_yuv, width, height, frames)
    ry, _, _ = read_yuv420(recon_yuv, width, height, frames)

    assets_dir = out_dir / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)

    idr_png = assets_dir / "idr-luma.png"
    p_png = assets_dir / "p-luma.png"
    ref_png = assets_dir / "ref-luma.png"
    _write_luma_png(y[0], idr_png)
    _write_luma_png(y[1], p_png)
    _write_luma_png(ry[0], ref_png)

    preview_w, preview_h = 44, 36
    mb_x = protagonist["mbX"]
    mb_y = protagonist["mbY"]

    bundle: dict[str, Any] = {
        "schemaVersion": "1",
        "bundleId": bundle_id,
        "provenance": {
            "origin": "captured",
            "sourceUrl": config["source"]["url"],
            "sourceSha256": manifest["sourceSha256"],
            "bitstreamSha256": manifest["bitstreamSha256"],
            "x264Commit": manifest["x264Commit"],
            "notes": manifest.get("notes", "Captured via capture/ pipeline"),
        },
        "encode": {
            "profile": config["x264"]["profile"],
            "qp": config["x264"]["qp"],
            "width": width,
            "height": height,
            "chromaFormat": config["source"]["chromaFormat"],
            "commandLine": manifest["commandLine"],
            "normalizedParams": manifest.get("normalizedParams", ""),
        },
        "frames": {
            "idrIndex": 0,
            "pIndex": 1,
            "idr": {
                "width": width,
                "height": height,
                "lumaPreview": {
                    "width": preview_w,
                    "height": preview_h,
                    "samples": downsample_luma_preview(y[0], preview_w, preview_h),
                },
                "assetPath": "assets/idr-luma.png",
            },
            "p": {
                "width": width,
                "height": height,
                "lumaPreview": {
                    "width": preview_w,
                    "height": preview_h,
                    "samples": downsample_luma_preview(y[1], preview_w, preview_h),
                },
                "assetPath": "assets/p-luma.png",
            },
        },
        "protagonist": {
            "mbAddress": protagonist["mbAddress"],
            "mbX": mb_x,
            "mbY": mb_y,
            "partition": protagonist.get("partition", "P_L0_16x16"),
            "luma": extract_mb_luma(y[1], mb_x, mb_y),
            "chroma": {
                "cb": extract_mb_chroma(cb[1], cr[1], mb_x, mb_y)[0],
                "cr": extract_mb_chroma(cb[1], cr[1], mb_x, mb_y)[1],
            },
        },
        "evidence": {"uncompressedPayloadBits": 3072},
        "assets": {
            "refFrame": "assets/ref-luma.png",
        },
    }

    if protagonist.get("skippedNeighborAddress") is not None:
        bundle["protagonist"]["skippedNeighborAddress"] = protagonist["skippedNeighborAddress"]

    out_json = out_dir / "journey.json"
    out_json.write_text(json.dumps(bundle, indent=2) + "\n")
    return out_json
