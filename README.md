# Inside H.264 — The Journey of a Macroblock

Interactive educational experience following one macroblock through a real H.264 encode.

## Repository layout

- `app/` — Vite + React static site (GitHub Pages)
- `capture/` — offline encode/extract pipeline (not run at deploy time)
- `AGENT_LOG.md` — handoff notes for contributors/agents

## Development

```bash
cd app
npm ci
npm run dev
```

Production build (project Pages base path):

```bash
cd app
VITE_BASE_PATH=/compressor-visualize/ npm run build
npm run verify:dist
```

## Data

The app loads a journey bundle from `public/data/`. The current fixture is synthetic (`provenance.origin: fixture`) until the capture pipeline produces real x264 traces.
