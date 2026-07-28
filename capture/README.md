# Capture pipeline

Offline tooling that produces versioned bundles consumed by `app/`. See the implementation plan in `.cursor/plans/`.

## Status

Not yet implemented. The app currently loads `app/public/data/fixture/journey.json`.

## Intended outputs

- `manifest.json` — provenance, hashes, tool versions
- `canonical.264` — Annex B bitstream
- Raw YUV planes and x264 `--dump-yuv` reconstruction
- x264 encoder trace (prediction, residual, RD, search path)
- `web-projection/journey.json` — validated against `schema/journey-v1.schema.json`

## Next steps

1. Dockerfile with pinned x264, FFmpeg, JM/CoFFEE
2. Two-frame foreman encode with deterministic settings
3. Scout script for P_L0_16x16 protagonist candidates
4. Parity report (decoder → prediction → residual gates)
