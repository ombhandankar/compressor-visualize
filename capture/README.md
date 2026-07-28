# Capture pipeline

Offline tooling that produces versioned bundles consumed by `app/`. See the implementation plan in `.cursor/plans/`.

## Status

Local capture artifacts live under `capture/output/` (gitignored). Committed web data:

- `app/public/data/fixture/journey.json` — shell/Act I fallback
- `app/public/data/captured/journey.json` — MB 189 capture + offline distortion surface

## Scripts

| Script | Purpose |
|--------|---------|
| `scripts/yuv_io.py` | Raw YUV 4:2:0 helpers |
| `scripts/distortion_surface.py` | Generate 129×129 SAD/SATD surface via `app` codec-math |
| `scripts/generate-distortion-surface.sh` | Shell wrapper (vitest + `GENERATE_SURFACE_OUT`) |

## Distortion surface

Exhaustive luma SAD/SATD over a **±16 px** window at quarter-pel precision (129×129), anchored at MVP. Generated with the same codec-math validated in `app/src/codec/parity.test.ts`. Labeled `origin: reproduced` — a teaching surface, not x264's search sequence.

```bash
# After a local encode in capture/output/run/
python3 capture/scripts/distortion_surface.py capture/output/run
```

## Intended outputs (full pipeline)

- `manifest.json` — provenance, hashes, tool versions
- `canonical.264` — Annex B bitstream
- Raw YUV planes and x264 `--dump-yuv` reconstruction
- x264 encoder trace (prediction, residual, RD, search path)
- `offline-distortion-surface.json` — Act II cost surface
- `web-projection/journey.json` — validated against `schema/journey-v1.schema.json`
