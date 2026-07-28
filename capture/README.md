# Capture pipeline

Offline tooling that produces versioned bundles consumed by `app/`. See `.cursor/plans/macroblock_journey_implementation_f6048747.plan.md`.

## Status

M0 scaffold implemented: pinned x264 with MB trace extension, foreman 2-frame encode, scout, decoder parity gate, web-projection bundle.

## Quick start

```bash
cd capture
pip install -r requirements.txt
make capture
```

Outputs land in `capture/output/` and a validated bundle is copied to `app/public/data/captured/`.

## Docker (recommended for reproducibility)

```bash
cd capture
make docker-capture
```

Requires Docker. Builds pinned x264 inside the image.

## Artifacts

| Path | Description |
|------|-------------|
| `output/run/canonical.264` | Annex B bitstream (2 frames) |
| `output/run/recon.yuv` | x264 `--dump-yuv` post-deblock reconstruction |
| `output/run/mbtrace.jsonl` | Per-MB encoder trace (JSONL) |
| `output/scout.md` | Ranked P_L0_16x16 protagonist candidates |
| `output/parity.json` | Staged parity gate results |
| `output/run/web-projection/journey.json` | Schema-validated web bundle |

## Encode settings

Pinned in `config/encode.json`: foreman CIF, 2 frames, Main profile, QP 28, CABAC, no B-frames, `--weightp 0`, `--threads 1`, `merange=16`.

## x264 instrumentation

`third_party/x264-mbtrace/` adds JSONL tracing via `X264_MBTRACE_PATH`. Integrated at build time by `scripts/integrate_mbtrace.py`.

## Human gate

Scout emits a deterministic provisional winner; canonical protagonist copy requires editorial confirmation before locking.
