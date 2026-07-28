/*****************************************************************************
 * mbtrace.c — JSONL per-macroblock encoder trace (env: X264_MBTRACE_PATH)
 *****************************************************************************/
#include "mbtrace.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct
{
    FILE   *f;
    int     enabled;
    int     has_pred;
    pixel   pred_y[256];
    pixel   pred_cb[64];
    pixel   pred_cr[64];
} mbtrace_t;

static mbtrace_t g_mbtrace;

static const char *mb_type_name( int t )
{
    static const char *names[] = {
        "I_4x4", "I_8x8", "I_16x16", "I_PCM",
        "P_L0", "P_8x8", "P_SKIP",
        "B_DIRECT", "B_L0_L0", "B_L0_L1", "B_L0_BI", "B_L1_L0", "B_L1_L1",
        "B_L1_BI", "B_BI_L0", "B_BI_L1", "B_BI_BI", "B_8x8", "B_SKIP"
    };
    if( t < 0 || t >= 19 )
        return "unknown";
    return names[t];
}

static const char *partition_name( int p )
{
    static const char *names[] = {
        "D_L0_4x4", "D_L0_8x4", "D_L0_4x8", "D_L0_8x8",
        "D_L1_4x4", "D_L1_8x4", "D_L1_4x8", "D_L1_8x8",
        "D_BI_4x4", "D_BI_8x4", "D_BI_4x8", "D_BI_8x8",
        "D_DIRECT_8x8", "D_8x8", "D_16x8", "D_8x16", "D_16x16"
    };
    if( p < 0 || p >= 17 )
        return "unknown";
    return names[p];
}

static void append_pixels( FILE *f, const pixel *src, int n )
{
    fputc( '[', f );
    for( int i = 0; i < n; i++ )
        fprintf( f, "%s%d", i ? "," : "", (int)src[i] );
    fputc( ']', f );
}

void x264_mbtrace_init( x264_t *h )
{
    memset( &g_mbtrace, 0, sizeof(g_mbtrace) );
    const char *path = getenv( "X264_MBTRACE_PATH" );
    if( !path || !*path )
        return;

    g_mbtrace.f = fopen( path, "w" );
    if( !g_mbtrace.f )
    {
        x264_log( h, X264_LOG_WARNING, "mbtrace: cannot open %s\n", path );
        return;
    }
    g_mbtrace.enabled = 1;
    x264_log( h, X264_LOG_INFO, "mbtrace: writing to %s\n", path );
}

void x264_mbtrace_close( x264_t *h )
{
    (void)h;
    if( g_mbtrace.f )
    {
        fclose( g_mbtrace.f );
        g_mbtrace.f = NULL;
    }
    g_mbtrace.enabled = 0;
    g_mbtrace.has_pred = 0;
}

void x264_mbtrace_capture_prediction( x264_t *h )
{
    if( !g_mbtrace.enabled )
        return;

    g_mbtrace.has_pred = 0;
    if( IS_INTRA( h->mb.i_type ) )
        return;

    h->mc.copy[PIXEL_16x16]( g_mbtrace.pred_y, 16, h->mb.pic.p_fdec[0], FDEC_STRIDE, 16 );
    if( CHROMA444 )
    {
        h->mc.copy[PIXEL_8x8]( g_mbtrace.pred_cb, 8, h->mb.pic.p_fdec[1], FDEC_STRIDE, 8 );
        h->mc.copy[PIXEL_8x8]( g_mbtrace.pred_cr, 8, h->mb.pic.p_fdec[2], FDEC_STRIDE, 8 );
    }
    else if( CHROMA_FORMAT )
    {
        int height = 8 >> CHROMA_V_SHIFT;
        h->mc.copy[PIXEL_8x8]( g_mbtrace.pred_cb, 8, h->mb.pic.p_fdec[1], FDEC_STRIDE, height );
        h->mc.copy[PIXEL_8x8]( g_mbtrace.pred_cr, 8, h->mb.pic.p_fdec[2], FDEC_STRIDE, height );
    }
    g_mbtrace.has_pred = 1;
}

void x264_mbtrace_write_mb( x264_t *h )
{
    if( !g_mbtrace.enabled || !g_mbtrace.f )
        return;

    const int mb_w = h->mb.i_mb_width;
    const int mb_x = h->mb.i_mb_x;
    const int mb_y = h->mb.i_mb_y;
    const int mb_addr = mb_y * mb_w + mb_x;
    const char *slice = h->sh.i_type == SLICE_TYPE_I ? "I" :
                        h->sh.i_type == SLICE_TYPE_P ? "P" : "B";

    int16_t mvp[2] = {0, 0};
    int16_t mv[2] = {0, 0};
    int ref0 = -1;

    if( !IS_INTRA( h->mb.i_type ) && h->mb.i_type != I_PCM )
    {
        ref0 = h->mb.cache.ref[0][x264_scan8[0]];
        mv[0] = h->mb.cache.mv[0][x264_scan8[0]][0];
        mv[1] = h->mb.cache.mv[0][x264_scan8[0]][1];
        if( h->mb.i_partition == D_16x16 && h->mb.i_type == P_L0 )
            x264_mb_predict_mv_16x16( h, 0, ref0, mvp );
        else
            x264_mb_predict_mv( h, 0, 0, 4, mvp );
    }

    fprintf( g_mbtrace.f,
        "{\"frame\":%d,\"sliceType\":\"%s\",\"mbAddress\":%d,\"mbX\":%d,\"mbY\":%d,"
        "\"mbType\":%d,\"mbTypeName\":\"%s\",\"partition\":%d,\"partitionName\":\"%s\","
        "\"ref0\":%d,\"mv\":[%d,%d],\"mvp\":[%d,%d],\"mvd\":[%d,%d],\"qp\":%d,",
        h->i_frame, slice, mb_addr, mb_x, mb_y,
        h->mb.i_type, mb_type_name( h->mb.i_type ),
        h->mb.i_partition, partition_name( h->mb.i_partition ),
        ref0, mv[0], mv[1], mvp[0], mvp[1], mv[0]-mvp[0], mv[1]-mvp[1], h->mb.i_qp );

    fputc( '"', g_mbtrace.f );
    fputs( "lumaSource", g_mbtrace.f );
    fputc( '"', g_mbtrace.f );
    fputc( ':', g_mbtrace.f );
    append_pixels( g_mbtrace.f, h->mb.pic.p_fenc[0], 256 );

    fputc( ',', g_mbtrace.f );
    fputc( '"', g_mbtrace.f );
    fputs( "lumaPred", g_mbtrace.f );
    fputc( '"', g_mbtrace.f );
    fputc( ':', g_mbtrace.f );
    if( g_mbtrace.has_pred )
        append_pixels( g_mbtrace.f, g_mbtrace.pred_y, 256 );
    else if( IS_INTRA( h->mb.i_type ) )
        append_pixels( g_mbtrace.f, h->mb.pic.p_fdec[0], 256 );
    else
        fputs( "null", g_mbtrace.f );

    fputc( ',', g_mbtrace.f );
    fputc( '"', g_mbtrace.f );
    fputs( "lumaRecon", g_mbtrace.f );
    fputc( '"', g_mbtrace.f );
    fputc( ':', g_mbtrace.f );
    append_pixels( g_mbtrace.f, h->mb.pic.p_fdec[0], 256 );

    if( CHROMA_FORMAT )
    {
        const int chroma_h = 8 >> CHROMA_V_SHIFT;
        pixel cb_src[64], cr_src[64];
        for( int y = 0; y < chroma_h; y++ )
            for( int x = 0; x < 8; x++ )
            {
                cb_src[y*8+x] = h->mb.pic.p_fenc[1][y*FENC_STRIDE+x];
                cr_src[y*8+x] = h->mb.pic.p_fenc[2][y*FENC_STRIDE+x];
            }

        fputc( ',', g_mbtrace.f );
        fputc( '"', g_mbtrace.f ); fputs( "chromaCbSource", g_mbtrace.f ); fputc( '"', g_mbtrace.f );
        fputc( ':', g_mbtrace.f ); append_pixels( g_mbtrace.f, cb_src, 64 );
        fputc( ',', g_mbtrace.f );
        fputc( '"', g_mbtrace.f ); fputs( "chromaCrSource", g_mbtrace.f ); fputc( '"', g_mbtrace.f );
        fputc( ':', g_mbtrace.f ); append_pixels( g_mbtrace.f, cr_src, 64 );

        if( g_mbtrace.has_pred )
        {
            fputc( ',', g_mbtrace.f );
            fputc( '"', g_mbtrace.f ); fputs( "chromaCbPred", g_mbtrace.f ); fputc( '"', g_mbtrace.f );
            fputc( ':', g_mbtrace.f ); append_pixels( g_mbtrace.f, g_mbtrace.pred_cb, 64 );
            fputc( ',', g_mbtrace.f );
            fputc( '"', g_mbtrace.f ); fputs( "chromaCrPred", g_mbtrace.f ); fputc( '"', g_mbtrace.f );
            fputc( ':', g_mbtrace.f ); append_pixels( g_mbtrace.f, g_mbtrace.pred_cr, 64 );
        }
    }

    fputs( "}\n", g_mbtrace.f );
    g_mbtrace.has_pred = 0;
}
