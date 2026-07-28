# Agent log

Handoff notes only. Product/technical spec lives in `.cursor/plans/`.

## Current state

- **Branch:** `feat/m0-distortion-surface-and-codec-math`
- **Milestone:** M0 capture scaffold + distortion surface done; M2a codec-math complete; captured bundle committed (MB 189)
- **Blocking on human:** canonical macroblock pick — scout provisional **MB 189 @ (208,128)** (fixture still MB 247)
- **Next:** Act II stops 2–5 (cost surface UI), x264 search path + RD trace capture, Playwright e2e

## Milestones

| ID | Status | Notes |
|----|--------|-------|
| schema-v1 | done | `capture/schema/journey-v1.schema.json` (+ `offlineDistortionSurface`) |
| fixture-bundle | done | `app/public/data/fixture/journey.json` (dev fallback) |
| m0-capture | in progress | encode/trace/scout/decoder parity done; **distortion surface done**; search path + RD + JM open |
| m0-bundle | done | `app/public/data/captured/journey.json` with surface + PNG assets |
| m1-shell | done | routing, shell, evidence panel, provenance badges |
| act-i (0–1) | done | frame/grid/block + plane decomposition |
| m2a-codec-math | done | `app/src/codec/` + CI fixtures + parity tests (MB 189 P-frame) |
| act-ii (2–5) | not started | placeholders; cost surface data in captured bundle |
| deploy | done | CI + Pages workflows |

## Scout results (foreman P-frame, QP 28)

| rank | MB | pos | MV | residual SAD | notes |
|------|-----|-----|-----|--------------|-------|
| 1 | **189** | (208,128) | (-32,3) | 758 | skip neighbor 188 |
| 2 | 316 | (128,224) | (-3,3) | 2133 | skip neighbor 315 |
| 3 | 145 | (208,96) | (-34,3) | 567 | skip neighbor 144 |

Full table: `capture/output/scout.md`

## Parity gates (M0 / M2a)

| Gate | Status |
|------|--------|
| Decoder (x264 dump vs FFmpeg) | **pass** — 0 luma diff both frames |
| Residual identity (winner MB) | **pass** — max abs residual 13 |
| Prediction parity (browser codec-math) | **pass** — exact luma match MB 189; SAD 758 |
| Offline distortion surface (winner cell) | **pass** — SAD 758, SATD 935 at MVP-centered grid |

## Decisions made

- Pages base: `/compressor-visualize/`
- Prediction reference = post-deblock x264 reconstructed frame
- App loads `data/captured/journey.json` with fixture fallback
- x264 trace via `X264_MBTRACE_PATH` env + `capture/third_party/x264-mbtrace/`
- Foreman source: `https://media.xiph.org/video/derf/y4m/foreman_cif.y4m`
- Codec parity fixtures under `app/src/codec/fixtures/`
- Distortion surface: 129×129 quarter-pel SAD/SATD, MVP-anchored ±16 px, `origin: reproduced`

## Open issues

1. **Foreman license** — verify Xiph notices before public release
2. **Protagonist MB 189** — human editorial confirmation needed
3. **M0 gaps** — x264 search path, RD candidates, JM validation
4. **Scout dedupe** — trace JSONL may contain re-encode duplicates; scout keeps last row per MB
5. **Surface generation perf** — full 129×129 grid ~4 min offline; CI tests winner cell only

## Commands

```bash
# Full capture (local)
cd capture && pip install -r requirements.txt && make capture

# Distortion surface only (after capture/output/run/ exists)
python3 capture/scripts/distortion_surface.py capture/output/run

# App verify
cd app && npm ci && npm run validate:data && npm run typecheck && npm test -- --run && VITE_BASE_PATH=/compressor-visualize/ npm run build && npm run verify:dist
```

## Next agent

1. Act II stops 2–5 — drag-to-search cost surface UI, quarter-pel stop, RD table, residual histograms
2. M0 — x264 search path capture, RD candidate trace
3. Playwright e2e with Pages-prefix static server
