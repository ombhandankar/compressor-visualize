#!/usr/bin/env python3
"""Integrate mbtrace into a pinned x264 checkout (idempotent)."""
from __future__ import annotations

import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
PATCH_DIR = ROOT / "third_party" / "x264-mbtrace"


def reset_sources(src: pathlib.Path) -> None:
    subprocess.run(["git", "checkout", "HEAD", "--", "encoder/macroblock.c", "encoder/encoder.c", "Makefile"], cwd=src, check=True)


def patch_macroblock(path: pathlib.Path) -> None:
    text = path.read_text()

    if '#include "mbtrace.h"' not in text:
        text = text.replace('#include "macroblock.h"', '#include "macroblock.h"\n#include "mbtrace.h"', 1)

    if "macroblock_encode_finish" not in text:
        text = text.replace(
            "static ALWAYS_INLINE void macroblock_encode_internal( x264_t *h, int plane_count, int chroma )",
            "static ALWAYS_INLINE void macroblock_encode_finish( x264_t *h )\n"
            "{\n"
            "    x264_mbtrace_write_mb( h );\n"
            "}\n\n"
            "static ALWAYS_INLINE void macroblock_encode_internal( x264_t *h, int plane_count, int chroma )",
            1,
        )

    # Early return: I_PCM
    text = text.replace(
        "            h->mc.copy[PIXEL_8x8]  ( h->mb.pic.p_fdec[2], FDEC_STRIDE, h->mb.pic.p_fenc[2], FENC_STRIDE, height );\n"
        "        }\n"
        "        return;\n"
        "    }\n\n"
        "    if( !h->mb.b_allow_skip )",
        "            h->mc.copy[PIXEL_8x8]  ( h->mb.pic.p_fdec[2], FDEC_STRIDE, h->mb.pic.p_fenc[2], FENC_STRIDE, height );\n"
        "        }\n"
        "        macroblock_encode_finish( h );\n"
        "        return;\n"
        "    }\n\n"
        "    if( !h->mb.b_allow_skip )",
        1,
    )

    # P_SKIP path
    text = text.replace(
        "        macroblock_encode_skip( h );\n"
        "        return;\n"
        "    }\n"
        "    if( h->mb.i_type == B_SKIP )",
        "        x264_mbtrace_capture_prediction( h );\n"
        "        macroblock_encode_skip( h );\n"
        "        macroblock_encode_finish( h );\n"
        "        return;\n"
        "    }\n"
        "    if( h->mb.i_type == B_SKIP )",
        1,
    )

    # B_SKIP path
    text = text.replace(
        "        if( !h->mb.b_skip_mc )\n"
        "            x264_mb_mc( h );\n"
        "        macroblock_encode_skip( h );\n"
        "        return;\n"
        "    }\n\n"
        "    if( h->mb.i_type == I_16x16 )",
        "        if( !h->mb.b_skip_mc )\n"
        "            x264_mb_mc( h );\n"
        "        x264_mbtrace_capture_prediction( h );\n"
        "        macroblock_encode_skip( h );\n"
        "        macroblock_encode_finish( h );\n"
        "        return;\n"
        "    }\n\n"
        "    if( h->mb.i_type == I_16x16 )",
        1,
    )

    # Inter MB: capture prediction after motion compensation
    text = text.replace(
        "        if( !h->mb.b_skip_mc )\n"
        "            x264_mb_mc( h );\n\n"
        "        if( h->mb.b_lossless )",
        "        if( !h->mb.b_skip_mc )\n"
        "            x264_mb_mc( h );\n\n"
        "        x264_mbtrace_capture_prediction( h );\n\n"
        "        if( h->mb.b_lossless )",
        1,
    )

    # Normal function exit
    if "macroblock_encode_finish( h );\n}\n\nvoid x264_macroblock_encode" not in text:
        text = text.replace(
            "        if( h->mb.i_type == B_DIRECT && !(h->mb.i_cbp_luma | h->mb.i_cbp_chroma) )\n"
            "        {\n"
            "            h->mb.i_type = B_SKIP;\n"
            "        }\n"
            "    }\n"
            "}\n\n"
            "void x264_macroblock_encode( x264_t *h )",
            "        if( h->mb.i_type == B_DIRECT && !(h->mb.i_cbp_luma | h->mb.i_cbp_chroma) )\n"
            "        {\n"
            "            h->mb.i_type = B_SKIP;\n"
            "        }\n"
            "    }\n"
            "    macroblock_encode_finish( h );\n"
            "}\n\n"
            "void x264_macroblock_encode( x264_t *h )",
            1,
        )

    path.write_text(text)


def patch_encoder(path: pathlib.Path) -> None:
    text = path.read_text()
    if '#include "mbtrace.h"' not in text:
        text = text.replace('#include "encoder.h"', '#include "encoder.h"\n#include "mbtrace.h"', 1)
    if "x264_mbtrace_init( h );" not in text:
        text = text.replace(
            "    if( h->param.psz_dump_yuv )\n    {",
            "    x264_mbtrace_init( h );\n\n    if( h->param.psz_dump_yuv )\n    {",
            1,
        )
    if "x264_mbtrace_close( h );" not in text:
        text = text.replace(
            "static void x264_encoder_close( x264_t *h )\n{",
            "static void x264_encoder_close( x264_t *h )\n{\n    x264_mbtrace_close( h );",
            1,
        )
    path.write_text(text)


def patch_makefile(path: pathlib.Path) -> None:
    text = path.read_text()
    if "encoder/mbtrace.c" not in text:
        text = text.replace("encoder/lookahead.c", "encoder/lookahead.c encoder/mbtrace.c", 1)
        path.write_text(text)


def main() -> None:
    src = pathlib.Path(sys.argv[1])
    reset_sources(src)
    shutil.copy2(PATCH_DIR / "mbtrace.c", src / "encoder/mbtrace.c")
    shutil.copy2(PATCH_DIR / "mbtrace.h", src / "encoder/mbtrace.h")
    patch_macroblock(src / "encoder/macroblock.c")
    patch_encoder(src / "encoder/encoder.c")
    patch_makefile(src / "Makefile")


if __name__ == "__main__":
    main()
