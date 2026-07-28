# Agent log

Handoff notes only. Product/technical spec lives in `.cursor/plans/`.

## Current state

- **Branch:** `main` (uncommitted initial implementation)
- **Milestone:** M1 shell + Act I (Stops 0–1) on fixture data
- **Blocking on human:** canonical macroblock pick (fixture MB 247 @ 160,112 used)
- **Blocking on capture:** M0 not started — `capture/` is schema + README only

## Milestones

| ID | Status | Notes |
|----|--------|-------|
| schema-v1 | done | `capture/schema/journey-v1.schema.json` |
| fixture-bundle | done | `app/public/data/fixture/journey.json` |
| m1-shell | done | routing, shell, evidence panel, provenance badges |
| act-i (0–1) | done | frame/grid/block + plane decomposition |
| m0-capture | not started | |
| m2a-codec-math | not started | |
| act-ii (2–5) | not started | placeholders render |
| deploy | done | CI + Pages workflows; enable Pages in repo Settings |

## Open issues

1. **Fixture data** — provenance `fixture`; swap after capture parity.
2. **Macroblock 247** — provisional; run scout when capture exists.
3. **Foreman license** — verify before public release.
4. **Ajv in browser** — removed; validation is build-time only (`npm run validate:data`).
5. **Bundle chunk** — ~160KB gzip after Ajv removal; acceptable for now.

## Decisions made during build

- Pages base: `/compressor-visualize/` (remote: `ombhandankar/compressor-visualize`)
- Deep links: `dist/journey/<0-11>/index.html` stubs via Vite `closeBundle` hook
- Evidence panel (not shrinking ledger) per audited plan

## Commands

```bash
cd app && npm ci && npm run validate:data && npm test -- --run && VITE_BASE_PATH=/compressor-visualize/ npm run build && npm run verify:dist
cd app && npm run dev
```

## Next agent

1. M0 capture pipeline (Docker, x264 trace, foreman 2-frame encode)
2. `m2a-codec-math` + prediction parity tests
3. Stops 2–5 (Act II / Part 1 completion)
4. Playwright e2e with Pages-prefix static server
