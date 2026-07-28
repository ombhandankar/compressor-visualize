#!/usr/bin/env bash
# Generate offline distortion surface JSON via validated codec-math (vitest).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="${1:?usage: generate-distortion-surface.sh <output.json> <input.json> <ref-luma.bin>}"
INPUT_JSON="$(cd "$(dirname "$2")" && pwd)/$(basename "$2")"
REF_LUMA="$(cd "$(dirname "$3")" && pwd)/$(basename "$3")"
OUT_ABS="$(cd "$(dirname "$OUT")" && pwd)/$(basename "$OUT")"
cd "$ROOT/app"
GENERATE_SURFACE_OUT="$OUT_ABS" SURFACE_INPUT_JSON="$INPUT_JSON" SURFACE_REF_LUMA="$REF_LUMA" \
  npm test -- --run src/codec/distortion-surface.test.ts
echo "Wrote $OUT_ABS"
