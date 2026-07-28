/*****************************************************************************
 * mbtrace.h — optional per-macroblock JSONL trace for compressor-visualize
 *****************************************************************************/
#ifndef X264_MBTRACE_H
#define X264_MBTRACE_H

#include "common/common.h"

void x264_mbtrace_init( x264_t *h );
void x264_mbtrace_close( x264_t *h );
void x264_mbtrace_capture_prediction( x264_t *h );
void x264_mbtrace_write_mb( x264_t *h );

#endif
