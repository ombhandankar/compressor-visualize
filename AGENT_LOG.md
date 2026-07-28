# Agent log

Handoff notes only. Product/technical spec lives in `.cursor/plans/`.

## Current state

- **Branch:** `main`
- **Milestone:** M0 capture scaffold complete; M1 shell + Act I on real foreman data (captured bundle)
- **Blocking on human:** canonical macroblock pick — scout provisional winner **MB 189 @ (208,128)** (was fixture MB 247)
- **Next:** m2a-codec-math parity tests, Act II stops 2–5, Playwright e2e

## Milestones

| ID | Status | Notes |
|----|--------|-------|
| schema-v1 | done | `capture/schema/journey-v1.schema.json` |
| fixture-bundle | done | `app/public/data/fixture/journey.json` (dev fallback) |
| m0-capture | in progress | encode + trace + scout + decoder parity gate done; distortion surface + RD trace + JM still open |
| m1-shell | done | routing, shell, evidence panel, provenance badges |
| act-i (0–1) | done | frame/grid/block + plane decomposition |
| m2a-codec-math | not started | |
| act-ii (2–5) | not started | placeholders render |
| deploy | done | CI + Pages workflows |

## Scout results (2026-07-28)

Provisional P_L0_16x16 winner from foreman CIF P-frame (QP 28, x264 `b35605a`):

| rank | MB | pos | MV | residual SAD | notes |
|------|-----|-----|-----|--------------|-------|
| 1 | **189** | (208,128) | (-32,3) | 758 | skip neighbor 188 |
| 2 | 316 | (128,224) | (-3,3) | 2133 | skip neighbor 315 |
| 3 | 145 | (208,96) | (-34,3) | 567 | skip neighbor 144 |

Full table: `capture/output/scout.md`

## Parity gates (M0)

| Gate | Status |
|------|--------|
| Decoder (x264 dump vs FFmpeg) | **pass** — 0 luma diff both frames |
| Residual identity (winner MB) | **pass** — max abs residual 13 |
| Prediction parity (browser codec-math) | not started — needs m2a |

## Decisions made

- Pages base: `/compressor-visualize/`
- App loads `data/captured/journey.json` with fixture fallback
- x264 trace via `X264_MBTRACE_PATH` env + `capture/third_party/x264-mbtrace/`
- Foreman source: `https://media.xiph.org/video/derf/y4m/foreman_cif.y4m` (y4m, not raw yuv)
- Evidence panel (not shrinking ledger) per audited plan

## Open issues

1. **Foreman license** — verify Xiph notices before public release
2. **Protagonist MB 189** — human editorial confirmation needed
3. **M0 gaps** — 129×129 distortion surface, x264 search path, RD candidates, JM validation
4. **Scout dedupe** — trace JSONL may contain re-encode duplicates; scout keeps last row per MB

## Commands

```bash
# Capture (local)
cd capture && pip install -r requirements.txt && make capture

# App verify
cd app && npm ci && npm run validate:data && npm run typecheck && npm test -- --run && VITE_BASE_PATH=/compressor-visualize/ npm run build && npm run verify:dist
```

## Next agent

1. `m2a-codec-math` — quarter-pel interpolation, prediction, residual, SAD/SATD + parity tests against `capture/output/run/mbtrace.jsonl`
2. M0 analysis — offline distortion surface, search path capture
3. Act II stops 2–5
4. Playwright e2e with Pages-prefix static server
