#!/usr/bin/env python3
"""Run the M0 capture pipeline: encode, trace, scout, parity, bundle."""
from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parent
SCRIPTS = ROOT / "scripts"
OUTPUT = ROOT / "output"
CACHE = ROOT / ".cache"
CONFIG_PATH = ROOT / "config" / "encode.json"

sys.path.insert(0, str(SCRIPTS))
from bundle import build_web_projection  # noqa: E402
from parity import decode_with_ffmpeg, gate_decoder_parity, gate_residual_identity, sha256_file, write_parity_report  # noqa: E402
from scout import rank_candidates, write_scout_report  # noqa: E402
from yuv_io import read_yuv420, write_yuv420, yuv420_frame_size  # noqa: E402


def load_config() -> dict:
    return json.loads(CONFIG_PATH.read_text())


def ensure_source(config: dict) -> Path:
    ext = ".y4m" if config["source"].get("format") == "y4m" else ".yuv"
    src = CACHE / f"foreman_cif{ext}"
    if src.exists():
        return src
    CACHE.mkdir(parents=True, exist_ok=True)
    url = config["source"]["url"]
    print(f"Downloading {url} ...")
    urllib.request.urlretrieve(url, src)
    return src


def prepare_input(full_path: Path, config: dict, out_yuv: Path) -> Path:
    """Return path suitable for x264 (y4m native or sliced raw yuv)."""
    if config["source"].get("format") == "y4m":
        return full_path
    slice_source(full_path, config, out_yuv)
    return out_yuv


def slice_source(full_yuv: Path, config: dict, out_yuv: Path) -> None:
    w, h, n = config["source"]["width"], config["source"]["height"], config["source"]["frameCount"]
    y, cb, cr = read_yuv420(full_yuv, w, h, n)
    write_yuv420(out_yuv, y, cb, cr)


def build_x264() -> Path:
    x264 = CACHE / "x264-build" / "bin" / "x264"
    if x264.exists():
        return x264
    build_script = SCRIPTS / "build_x264.sh"
    subprocess.run(["bash", str(build_script)], check=True, cwd=ROOT)
    if not x264.exists():
        raise FileNotFoundError(f"x264 binary not found at {x264}")
    return x264


def run_encode(x264: Path, config: dict, input_path: Path, out_dir: Path) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    bitstream = out_dir / "canonical.264"
    recon = out_dir / "recon.yuv"
    trace = out_dir / "mbtrace.jsonl"
    params_log = out_dir / "x264-params.txt"

    x = config["x264"]
    cmd = [
        str(x264),
        "--profile",
        x["profile"],
        "--qp",
        str(x["qp"]),
        "--preset",
        x["preset"],
        "--tune",
        x.get("tune", "psnr"),
        "--bframes",
        str(x["bframes"]),
        "--weightp",
        str(x["weightp"]),
        "--threads",
        str(x["threads"]),
        "--keyint",
        str(x["keyint"]),
        "--merange",
        str(x["merange"]),
        "--subme",
        str(x["subme"]),
        "--no-scenecut",
        "--cabac",
        "--dump-yuv",
        str(recon),
        "--frames",
        str(config["source"]["frameCount"]),
        "-o",
        str(bitstream),
        str(input_path),
    ]
    if config["source"].get("format") != "y4m":
        cmd.append(f"{config['source']['width']}x{config['source']['height']}")

    env = os.environ.copy()
    env["X264_MBTRACE_PATH"] = str(trace)
    print("Running:", " ".join(cmd))
    result = subprocess.run(cmd, check=True, capture_output=True, text=True, env=env)
    params_log.write_text(result.stderr)

    return {
        "bitstream": bitstream,
        "recon": recon,
        "trace": trace,
        "commandLine": " ".join(cmd),
        "normalizedParams": result.stderr,
    }


def main() -> None:
    config = load_config()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    work = OUTPUT / "run"
    if work.exists():
        shutil.rmtree(work)
    work.mkdir(parents=True)

    full = ensure_source(config)
    input_yuv = work / "input_2f.yuv"
    input_path = prepare_input(full, config, input_yuv)

    x264 = build_x264()
    enc = run_encode(x264, config, input_path, work)

    ffmpeg_yuv = work / "ffmpeg-decoded.yuv"
    decode_with_ffmpeg(
        enc["bitstream"],
        config["source"]["width"],
        config["source"]["height"],
        config["source"]["frameCount"],
        ffmpeg_yuv,
    )

    parity = {
        "decoder": gate_decoder_parity(
            enc["recon"],
            ffmpeg_yuv,
            config["source"]["width"],
            config["source"]["height"],
            config["source"]["frameCount"],
        )
    }

    candidates = rank_candidates(enc["trace"], mb_width=config["source"]["width"] // 16)
    scout_path = work / "scout.md"
    winner = write_scout_report(candidates, scout_path)
    print(f"Scout provisional winner: MB {winner.mb_address} @ ({winner.mb_x},{winner.mb_y})")

    # Load winner trace row for residual gate
    winner_row = None
    with enc["trace"].open() as f:
        for line in f:
            row = json.loads(line)
            if row.get("mbAddress") == winner.mb_address and row.get("frame") == 1:
                winner_row = row
                break
    if winner_row:
        parity["residual"] = gate_residual_identity(winner_row)

    bundle_source = input_yuv
    if config["source"].get("format") == "y4m":
        bundle_source = work / "source_2f.yuv"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(full),
                "-pix_fmt",
                "yuv420p",
                "-frames:v",
                str(config["source"]["frameCount"]),
                "-f",
                "rawvideo",
                str(bundle_source),
            ],
            check=True,
            capture_output=True,
        )

    manifest = {
        "sourceSha256": sha256_file(full),
        "inputSha256": sha256_file(bundle_source),
        "bitstreamSha256": sha256_file(enc["bitstream"]),
        "x264Commit": config["x264"]["commit"],
        "commandLine": enc["commandLine"],
        "normalizedParams": enc["normalizedParams"],
        "protagonistProvisional": {
            "mbAddress": winner.mb_address,
            "mbX": winner.mb_x,
            "mbY": winner.mb_y,
            "partition": "P_L0_16x16",
            "skippedNeighborAddress": winner.skipped_neighbor,
        },
        "notes": "Protagonist is provisional pending human editorial confirmation.",
    }
    (work / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    write_parity_report(parity, work / "parity.json")

    bundle_id = f"foreman-p1-mb-{winner.mb_address}"
    web_dir = work / "web-projection"
    journey_json = build_web_projection(
        bundle_id=bundle_id,
        config=config,
        manifest=manifest,
        source_yuv=bundle_source,
        recon_yuv=enc["recon"],
        protagonist=manifest["protagonistProvisional"],
        out_dir=web_dir,
    )

    schema = json.loads((ROOT / "schema" / "journey-v1.schema.json").read_text())
    validated = json.loads(journey_json.read_text())
    import jsonschema

    jsonschema.validate(validated, schema)
    print(f"Validated bundle: {bundle_id}")

    # Copy scout report to output root for AGENT_LOG reference
    shutil.copy2(scout_path, OUTPUT / "scout.md")
    shutil.copy2(work / "parity.json", OUTPUT / "parity.json")
    shutil.copy2(work / "manifest.json", OUTPUT / "manifest.json")

    dest = REPO_ROOT / "app" / "public" / "data" / "captured"
    if dest.exists():
        shutil.rmtree(dest)
    shutil.copytree(web_dir, dest)
    print(f"Copied web projection to {dest}")

    print("Capture complete.")
    print(f"  Bitstream: {enc['bitstream']}")
    print(f"  Parity passed: {parity['decoder']['passed']}")
    print(f"  Scout report: {OUTPUT / 'scout.md'}")


if __name__ == "__main__":
    main()
