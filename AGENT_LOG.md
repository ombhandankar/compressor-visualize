# Agent log

Handoff notes only. Product/technical spec lives in `.cursor/plans/`.

## Current state

- **Branch:** `feat/m0-distortion-surface-and-codec-math` (Act II work in progress)
- **Milestone:** M0 capture + M2a codec-math done; **Act II Stop 2** — cost surface heatmap + drag-to-search + live prediction preview
- **Blocking on human:** canonical macroblock pick — scout provisional **MB 189 @ (208,128)** (fixture still MB 247)
- **Next:** Act II stops 4–5 (RD table, residual histograms), merge feature branch, x264 search path capture, Playwright e2e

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
| act-ii (2–5) | in progress | **Stops 2–3 done** — cost surface + quarter-pel integer vs fractional comparison; stops 4–5 open |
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

- Stop 2 loads reference luma from bundle PNG (`assets/ref-luma.png`) for live `predictInter16x16`; chroma uses dummy planes (luma-only distortion surface)
- Cost surface interaction state persisted per-stop in Zustand (`stop2` sandbox)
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

1. Act II stops 3–5 — quarter-pel stop, RD table, residual histograms
2. M0 — x264 search path capture, RD candidate trace
3. Playwright e2e with Pages-prefix static server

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
- **M0 capture scaffold (PR #2):** `capture/` — encode, scout, decoder parity, `bundle.py` → `app/public/data/captured/`
- **M2a codec-math (PR #3, branch `feat/m0-distortion-surface-and-codec-math`):** `app/src/codec/` — normative luma/chroma quarter-pel interpolation, prediction, residual, SAD/SATD; parity tests
- **M0 distortion surface:** 129×129 MVP-anchored SAD/SATD grid in `offlineDistortionSurface`
- **Captured bundle:** `app/public/data/captured/journey.json` — MB 189, motion fields, distortion surface, PNG assets
- **Act II Stop 2–3 (uncommitted):** cost surface; quarter-pel comparison with `useRefPlanes` hook
- **CI/deploy:** `.github/workflows/ci.yml` and `deploy.yml`

### M2a codec API (use in Act II)

Key exports from `app/src/codec/index.ts`:

- `predictInter16x16(refLuma, refCb, refCr, pixelX, pixelY, mv)` — P_L0 16×16 inter prediction
- `residualBlock(source, prediction)`, `maxAbsResidual()`, `sad16x16()`, `satd16x16()`
- `buildOfflineDistortionSurface(...)`, `winnerSurfaceIndex(anchorMv, winnerMv)`
- `paddedPlaneFromRaw()`, `buildPaddedPlane()`

Bundle field: `bundle.offlineDistortionSurface` — 129×129 `sad`/`satd`, `anchorMv` (MVP), `winnerMv`, `origin: "reproduced"`.

Shared app libs from Stop 2:

- `app/src/lib/bundleAssets.ts` — `bundleAssetUrl`, `loadLumaPlaneFromPng`, `refFrameAssetPath`
- `app/src/lib/distortionSurface.ts` — grid index ↔ MV offset helpers, `surfaceMetricValue`
- `app/src/components/CostSurfaceCanvas.tsx`, `MacroblockPairPreview.tsx`
- Zustand `stop2Sandbox` (persist v2), `bundleRoot` on load

### What's NOT done (priority order)

1. **Act II Stop 3** — ~~quarter-pel teaching~~ **done**
2. **Act II Stop 4** — RD candidate table: evaluated/pruned modes with distortion + rate estimate; use captured trace when available, else **reproduced** fallback table with provenance badge
3. **Act II Stop 5** — residual after winner prediction: `residualBlock`, paired histograms (source vs residual), amplification slider; recap that Part 1 ends here — no final bits yet
4. **M0 analysis (remaining)** — x264 search path capture, RD candidate capture from mbtrace
5. **Playwright e2e** — Pages-prefix static server, deep-link reload tests
6. **Merge PR** — Stop 2+ work on `feat/m0-distortion-surface-and-codec-math` is local/uncommitted; land before or with Act II continuation

Stops 6–11 remain placeholders until Acts III–IV.

---

### Hard constraints (do not violate)

- Prediction reference = **post-deblock x264 reconstructed frame**, not source YUV
- **No exact per-syntax-element CABAC bit claims**
- **Evidence panel** tracks distinct measures — never pretend prediction shrinks the bitstream
- Distortion surface is **`origin: reproduced`** — teaching grid, not x264's actual search sequence
- Bundle validation is **build-time only** (`npm run validate:data`)
- Pages base path: `/compressor-visualize/` — use `import.meta.env.BASE_URL` / `assetUrl()`
- **Do not commit** `.cursor/plans/`, `capture/output/`, or regenerate codec fixture binaries unnecessarily

---

### Stop 3 design notes (next task)

- MB 189 winner MV: **(-32, 3)** qpel = **(-8.00, +0.75) px** — integer on X, fractional on Y
- Compare nearest integer-pel MV **(-32, 4)** (or both axes rounded) using precomputed surface SAD + live `predictInter16x16`
- Explain normative 6-tap half-pel filtering + quarter-pel averaging (see `codec/interpolate.ts`, `codec/motion.ts`)
- Reuse ref-luma PNG loader; extract shared `useRefLumaPlane` hook if Stop 2 and 3 duplicate loading logic

### Stop 4 design notes

- Schema slot: `rdCandidates` (not in bundle yet) — capture work or ship reproduced table for P_L0_16x16 vs skipped neighbor / other partitions
- Table columns: candidate, distortion, rate estimate, J = D + λR, selected/pruned status; label `origin: reproduced` until mbtrace lands

### Stop 5 design notes

- Use captured `protagonist.residualSad`, `maxAbsResidual`; compute residual live via `residualBlock(protagonist.luma, prediction.luma)`
- Histogram of residual sample values + source; amplification control for visualizing small residuals
- Evidence panel: add residual stats as **separate** line items (not bitstream savings)

---

### Scout / protagonist

Captured bundle uses **MB 189 @ (208,128)**, MV **(-32, 3)**, residual SAD **758**. Fixture fallback MB 247 lacks distortion surface.

### Parity gates

| Gate | Status |
|------|--------|
| Decoder | pass |
| Residual identity | pass — max abs 13 |
| Prediction parity | pass — SAD 758 |
| Offline surface winner cell | pass — SAD 758, SATD 935 |

### Verify before you finish

```bash
cd app && npm ci && npm run validate:data && npm run typecheck && npm test -- --run
VITE_BASE_PATH=/compressor-visualize/ npm run build && npm run verify:dist
```

Expected: 12+ tests, both bundles validate.

### Suggested first task

**Stop 4** — RD candidate table with reproduced fallback until mbtrace capture lands.
