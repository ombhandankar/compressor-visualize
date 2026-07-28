# Agent log

Handoff notes only. Product/technical spec lives in `.cursor/plans/`.

## Current state

- **Branch:** `main`
- **Milestone:** M0 distortion surface done; M2a codec-math complete; captured bundle committed (MB 189)
- **Blocking on human:** canonical macroblock pick — scout provisional **MB 189 @ (208,128)** (fixture still MB 247)
- **Next:** Act II stops 2–5 (cost surface UI), x264 search path + RD trace capture, Playwright e2e

## Milestones

| ID | Status | Notes |
|----|--------|-------|
| schema-v1 | done | `capture/schema/journey-v1.schema.json` (+ `offlineDistortionSurface`) |
| fixture-bundle | done | `app/public/data/fixture/journey.json` |
| m0-capture | in progress | encode/trace/scout/decoder+residual gates done locally; **distortion surface done**; x264 search path + RD trace open |
| m0-bundle | in progress | `app/public/data/captured/journey.json` committed with surface; PNG assets included |
| m1-shell | done | routing, shell, evidence panel, provenance badges |
| act-i (0–1) | done | frame/grid/block + plane decomposition |
| m2a-codec-math | done | `app/src/codec/` + CI fixtures + parity tests (MB 189 P-frame) |
| act-ii (2–5) | not started | placeholders; cost surface data now in captured bundle |
| deploy | done | CI + Pages workflows |

## Parity gates (M0 / M2a)

| Gate | Status |
|------|--------|
| Decoder (x264 dump vs FFmpeg) | pass (local capture) |
| Residual identity (winner MB) | pass — max abs residual 13 |
| Prediction parity (browser codec-math) | **pass** — exact luma match MB 189; SAD 758 |
| Offline distortion surface (winner cell) | **pass** — SAD 758, SATD 935 at MVP-centered grid |

## Scout (foreman P-frame, local capture)

Provisional winner: **MB 189** @ (208,128), MV (-32,3), residual SAD 758. See `capture/output/scout.md` when capture is run.

## Decisions made

- Pages base: `/compressor-visualize/`
- Prediction reference = post-deblock x264 reconstructed frame
- Codec parity fixtures committed under `app/src/codec/fixtures/` (ref frame 0 planes + MB 189 golden row)
- Distortion surface: 129×129 quarter-pel SAD/SATD, MVP-anchored ±16 px, `origin: reproduced`; generated via `app/src/codec/distortion-surface.ts`
- App loads `data/captured/journey.json` when present, else fixture

## Open issues

1. **Foreman license** — verify Xiph notices before public release
2. **Protagonist MB 189** — human editorial confirmation needed
3. **M0 gaps** — x264 search path, RD candidates (surface done)
4. **Surface generation perf** — full 129×129 grid ~4 min offline; acceptable for capture, not for CI (CI tests single winner cell only)

## Commands

```bash
# Distortion surface (after local encode in capture/output/run/)
python3 capture/scripts/distortion_surface.py capture/output/run

# App verify
cd app && npm ci && npm run validate:data && npm run typecheck && npm test -- --run && VITE_BASE_PATH=/compressor-visualize/ npm run build && npm run verify:dist
```

## Next agent

1. Act II stops 2–5 — drag-to-search cost surface UI, quarter-pel stop, RD table (stub or captured), residual histograms
2. M0 — x264 search path capture, RD candidate trace
3. Playwright e2e with Pages-prefix static server
