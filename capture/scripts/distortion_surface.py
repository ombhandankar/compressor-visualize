"""Generate offline distortion surface via validated browser codec-math."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
GENERATOR = ROOT / "capture" / "scripts" / "generate-distortion-surface.sh"


def generate_surface(
    *,
    ref_luma_path: Path,
    width: int,
    height: int,
    mb_pixel_x: int,
    mb_pixel_y: int,
    luma_source: list[int],
    anchor_mv: tuple[int, int],
    winner_mv: tuple[int, int],
    out_path: Path,
    residual_sad: int | None = None,
    satd: int | None = None,
) -> dict[str, Any]:
    input_bundle = {
        "width": width,
        "height": height,
        "mbPixelX": mb_pixel_x,
        "mbPixelY": mb_pixel_y,
        "mv": list(winner_mv),
        "mvp": list(anchor_mv),
        "lumaSource": luma_source,
    }
    if residual_sad is not None:
        input_bundle["residualSad"] = residual_sad
    if satd is not None:
        input_bundle["satd"] = satd

    input_path = out_path.parent / ".surface-input.json"
    input_path.write_text(json.dumps(input_bundle))
    subprocess.run(
        [str(GENERATOR), str(out_path), str(input_path), str(ref_luma_path)],
        cwd=ROOT,
        check=True,
    )
    surface = json.loads(out_path.read_text())
    input_path.unlink(missing_ok=True)
    return surface


def load_protagonist_trace(trace_path: Path, mb_address: int, p_frame: int = 1) -> dict[str, Any]:
    for line in trace_path.read_text().splitlines():
        row = json.loads(line)
        if row.get("frame") != p_frame or row.get("mbAddress") != mb_address:
            continue
        if row.get("partitionName") != "D_16x16":
            continue
        return row
    raise ValueError(f"No D_16x16 trace row for MB {mb_address} on frame {p_frame}")


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: distortion_surface.py <capture/run/dir>", file=sys.stderr)
        raise SystemExit(2)
    run_dir = Path(sys.argv[1])
    manifest_path = run_dir / "manifest.json"
    if not manifest_path.exists():
        manifest_path = run_dir.parent / "manifest.json"
    manifest = json.loads(manifest_path.read_text())
    mb = manifest["protagonistProvisional"]
    trace = load_protagonist_trace(run_dir / "mbtrace.jsonl", mb["mbAddress"])
    width = 352
    height = 288
    recon = run_dir / "recon.yuv"
    ref_path = run_dir / "ref-frame0-luma.bin"
    ref_path.write_bytes(recon.read_bytes()[: width * height])
    out_path = run_dir / "offline-distortion-surface.json"
    surface = generate_surface(
        ref_luma_path=ref_path,
        width=width,
        height=height,
        mb_pixel_x=mb["mbX"],
        mb_pixel_y=mb["mbY"],
        luma_source=trace["lumaSource"],
        anchor_mv=(trace["mvp"][0], trace["mvp"][1]),
        winner_mv=(trace["mv"][0], trace["mv"][1]),
        out_path=out_path,
    )
    idx = (surface["winnerMv"][1] - surface["anchorMv"][1] + 64) * 129 + (
        surface["winnerMv"][0] - surface["anchorMv"][0] + 64
    )
    print(json.dumps({"path": str(out_path), "winnerSad": surface["sad"][idx]}))


if __name__ == "__main__":
    main()
