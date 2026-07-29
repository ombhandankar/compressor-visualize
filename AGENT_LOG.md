# Agent log

Handoff notes only. Product/technical spec lives in `.cursor/plans/`.

## Current state

- **Branch:** `main` (Act II Stops 0–5 complete; **Stop 6** transform foundation local)
- **Milestone:** M2b codec-math started — 4×4 integer transform + inverse; **Act III Stop 6** implemented locally
- **Blocking on human:** canonical macroblock pick — scout provisional **MB 189 @ (208,128)** (fixture still MB 247)
- **Next:** Stop 8 scan/syntax, M0 mbtrace (search path + RD capture), Stops 9–11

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
| m2b-codec-math | in progress | 4×4 transform + H.264 forward/inverse quant; scan/IQ/deblock open |
| act-ii (2–5) | done | cost surface, quarter-pel, RD table, residual / Part 1 recap |
| act-iii (6–7) | in progress | Stop 6 transform basis; Stop 7 QP sandbox (`origin: live`) |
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
| Transform round-trip (4×4 / 16×16) | **pass** — integer rounding within H.264 bounds |
| Transform MB 189 stats (live) | **pass** — 249/256 nonzero pre-quant coeffs |
| Quant sparsity (QP 28 vs 40, live) | **pass** — fewer nonzero levels at higher QP |

## Decisions made

- Stop 2 loads reference luma from bundle PNG (`assets/ref-luma.png`) for live `predictInter16x16`; chroma uses dummy planes (luma-only distortion surface)
- Stop 4 RD table: `resolveRdCandidateTable()` uses `bundle.rdCandidates` when present, else `buildReproducedRdCandidates()` with `origin: reproduced` and toy syntax+residual rate model (`app/src/lib/rdCandidates.ts`)
- Stop 5 residual: `residualBlock` + paired histograms + amplification slider (`stop5Sandbox` persist); evidence panel shows residual SAD/SATD/max as separate lines — not bitstream savings
- Stop 6 transform: `forwardTransform4x4` / `inverseTransform4x4` in `app/src/codec/transform.ts`; live coeffs from captured residual (`origin: live`); evidence panel adds nonzero coefficient count — separate from payload bits
- Stop 7 quant: `forwardQuant4x4` / `inverseQuant4x4` in `app/src/codec/quant.ts` (normative H.264 tables, no trellis); `stop7Sandbox.qp` persists; evidence panel adds nonzero levels at active QP — not x264 parity
- Shared `useRefPlanes` hook (`app/src/hooks/useRefPlanes.ts`) for Stops 2–5 ref-plane loading
- Cost surface interaction state in Zustand `stop2Sandbox` (persist v2)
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

1. Stop 8 — scan order + syntax inventory (needs capture)
2. M0 — x264 search path capture, RD candidate trace (`rdCandidates` in bundle)
3. Stops 9–11 — CABAC bins, reconstruction loop

---

## Agent handoff prompt (copy from here)

You are continuing work on **Inside H.264 — The Journey of a Macroblock**, an interactive educational site that follows one real macroblock through an H.264 encode. Repo: `ombhandankar/compressor-visualize`.

### Read first (in order)

1. [`AGENT_LOG.md`](AGENT_LOG.md) — current status, blockers, commands (do not duplicate plans into the log)
2. [`.cursor/plans/macroblock_journey_implementation_f6048747.plan.md`](.cursor/plans/macroblock_journey_implementation_f6048747.plan.md) — technical implementation plan (source of truth for architecture)
3. [`.cursor/plans/macroblock_journey_experience_fa2643db.plan.md`](.cursor/plans/macroblock_journey_experience_fa2643db.plan.md) — experience/narrative plan (if present locally; not committed)

Update `AGENT_LOG.md` as you work: milestones, issues, decisions only — not plan content. **Do not commit `.cursor/plans/`.**

---

### What's already done

- **M1 shell:** Vite/React/TS app in `app/` — pipeline rail, evidence panel, protagonist panel, provenance badges, Zustand persistence, React Router with GitHub Pages deep-link stubs
- **Act I (Stops 0–1):** frame → grid → block; plane decomposition with 4:2:0 explanation
- **M0 capture scaffold (merged PR #2):** `capture/` — encode, scout, decoder parity, `bundle.py` → `app/public/data/captured/`
- **M2a codec-math (merged PR #3):** `app/src/codec/` — normative luma/chroma quarter-pel interpolation, prediction, residual, SAD/SATD; parity tests
- **M0 distortion surface:** 129×129 MVP-anchored SAD/SATD grid in `offlineDistortionSurface`
- **Captured bundle:** `app/public/data/captured/journey.json` — MB 189, motion fields, distortion surface, PNG assets
- **Act II Stop 2 (merged PR #4):** cost-surface Canvas heatmap, drag/keyboard search, live `predictInter16x16` preview, lock-in + reveal x264 winner MV
- **Act II Stop 3 (merged PR #4):** quarter-pel teaching — integer-pel vs fractional winner SAD comparison, sub-pixel axis diagram, side-by-side previews
- **Act II Stop 4 (local):** RD candidate table — skip / MVP inter / x264 winner / pruned partitions; reproduced fallback with provenance badge; schema slot `rdCandidates` ready for mbtrace
- **Act II Stop 5 (local):** residual block + amplification slider, paired histograms, Part 1 recap; evidence panel residual stats

### M2a codec API (use in Act II)

Key exports from `app/src/codec/index.ts`:

- `predictInter16x16(refLuma, refCb, refCr, pixelX, pixelY, mv)` — P_L0 16×16 inter prediction
- `residualBlock(source, prediction)`, `maxAbsResidual()`, `sad16x16()`, `satd16x16()`
- `buildOfflineDistortionSurface(...)`, `winnerSurfaceIndex(anchorMv, winnerMv)`
- `paddedPlaneFromRaw()`, `buildPaddedPlane()`

Bundle field: `bundle.offlineDistortionSurface` — 129×129 `sad`/`satd`, `anchorMv` (MVP), `winnerMv`, `origin: "reproduced"`.

Shared Act II app libs:

- `app/src/hooks/useRefPlanes.ts` — load post-deblock ref luma from bundle PNG
- `app/src/lib/bundleAssets.ts` — `bundleAssetUrl`, `loadLumaPlaneFromPng`, `refFrameAssetPath`
- `app/src/lib/distortionSurface.ts` — grid helpers, `surfaceMetricValue`, `nearestIntegerPelMv`, `qpelFraction`
- `app/src/components/CostSurfaceCanvas.tsx`, `MacroblockPairPreview.tsx`, `QuarterPelAxisCanvas.tsx`
- Zustand `stop2Sandbox` (persist v2), `bundleRoot` on load
- `app/src/lib/rdCandidates.ts` — `resolveRdCandidateTable()`, `buildReproducedRdCandidates()` (Stop 4)
- **CI/deploy:** `.github/workflows/ci.yml` and `deploy.yml`; live site at https://ombhandankar.github.io/compressor-visualize/journey/0

### What's NOT done (priority order)

1. **Playwright e2e** — Pages-prefix static server, deep-link reload tests
2. **M0 analysis (remaining)** — x264 search path capture, RD candidate capture from mbtrace
3. **Acts III–IV (Stops 6–11)** — transform, quantization, CABAC, reconstruction (placeholders)

Stops 6–11 remain placeholders until Acts III–IV. **Part 1: Prediction (Stops 0–5) is complete in the app.**

### Suggested first task

**Playwright e2e** — Pages-prefix static server and deep-link reload tests.

---

### Hard constraints (do not violate)

- Prediction reference = **post-deblock x264 reconstructed frame**, not source YUV
- **No exact per-syntax-element CABAC bit claims** — captured bins/estimates + labeled toy arithmetic model for intuition
- **Evidence panel** tracks distinct measures (3072-bit payload benchmark, residual stats, coder estimates, frame bytes) — never pretend prediction shrinks the bitstream
- Distortion surface is **`origin: reproduced`** — teaching grid, not x264's actual search sequence
- Bundle validation is **build-time only** (`npm run validate:data`); browser does not bundle Ajv
- Pages base path: `/compressor-visualize/` — use `import.meta.env.BASE_URL` / `assetUrl()`
- Human gate: macroblock selection needs editorial confirmation before locking canonical copy
- **Do not commit** `.cursor/plans/`, `capture/output/`, or regenerate codec fixture binaries unnecessarily

---

### Stop 4 design notes (next task)

- Schema slot: `rdCandidates` (not in bundle yet) — capture work or ship reproduced table
- Candidates: P_L0_16x16 winner vs skipped neighbor MB 188 / other plausible modes for MB 189
- Table columns: candidate, distortion (SAD/SATD), rate estimate, J = D + λR, selected/pruned status
- Label `origin: reproduced` until mbtrace lands

### Stop 5 design notes

- Use captured `protagonist.residualSad`, `maxAbsResidual`; compute residual via `residualBlock(protagonist.luma, prediction.luma)`
- Paired histograms (source vs residual); amplification control for small residuals
- Evidence panel: add residual stats as **separate** line items (not bitstream savings)
- End Part 1 recap: prediction produces a correction easier to encode — not final bits

---

### Scout / protagonist

Captured bundle uses **MB 189 @ (208,128)**, MV **(-32, 3)**, MVP **(-35, 4)**, residual SAD **758**, SATD **935**. Fixture fallback MB 247 lacks distortion surface.

### Parity gates

| Gate | Status |
|------|--------|
| Decoder (x264 dump vs FFmpeg) | pass |
| Residual identity (winner MB) | pass — max abs 13 |
| Prediction parity (browser codec-math) | pass — SAD 758 |
| Offline distortion surface (winner cell) | pass — SAD 758, SATD 935 |

### Verify before you finish

```bash
cd app && npm ci && npm run validate:data && npm run typecheck && npm test -- --run
VITE_BASE_PATH=/compressor-visualize/ npm run build && npm run verify:dist
```

Expected: 21 tests (routes + codec parity + distortion surface + coord helpers + RD + residual stats), both bundles validate.

### Suggested first task

**Playwright e2e** — Pages-prefix static server and deep-link reload tests.
