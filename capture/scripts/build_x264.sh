#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC_DIR="${X264_SRC:-$ROOT/.cache/x264}"
BUILD_DIR="$ROOT/.cache/x264-build"
X264_COMMIT="${X264_COMMIT:-b35605ace3ddf7c1a5d67a2eb553f034aef41d55}"

if [[ ! -d "$SRC_DIR/.git" ]]; then
  mkdir -p "$(dirname "$SRC_DIR")"
  git clone --depth 1 --branch stable https://code.videolan.org/videolan/x264.git "$SRC_DIR"
fi

cd "$SRC_DIR"
current="$(git rev-parse HEAD)"
if [[ "$current" != "$X264_COMMIT" ]]; then
  git fetch --depth 1 origin "$X264_COMMIT" 2>/dev/null || git fetch --unshallow || true
  git checkout "$X264_COMMIT"
fi

python3 "$ROOT/scripts/integrate_mbtrace.py" "$SRC_DIR"

./configure --prefix="$BUILD_DIR" --enable-static --disable-opencl --disable-lavf --disable-ffms --disable-gpac
make -j"$(nproc)"
mkdir -p "$BUILD_DIR/bin"
cp x264 "$BUILD_DIR/bin/x264"

echo "Built instrumented x264: $BUILD_DIR/bin/x264"
"$BUILD_DIR/bin/x264" --version | head -1
