import { useEffect, useState } from 'react';
import { paddedPlaneFromRaw } from '../codec';
import type { PaddedPlane } from '../codec';
import { bundleAssetUrl, loadLumaPlaneFromPng, refFrameAssetPath } from '../lib/bundleAssets';
import { useJourneyStore } from '../store/journeyStore';

export interface RefPlanes {
  refLuma: PaddedPlane;
  refCb: PaddedPlane;
  refCr: PaddedPlane;
}

export function useRefPlanes(): { planes: RefPlanes | null; error: string | null; loading: boolean } {
  const bundle = useJourneyStore((s) => s.bundle);
  const bundleRoot = useJourneyStore((s) => s.bundleRoot);
  const [planes, setPlanes] = useState<RefPlanes | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!bundle || !bundleRoot) return;

    const assetPath = refFrameAssetPath(bundle);
    if (!assetPath) {
      setError('Reference frame asset missing from bundle.');
      setPlanes(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const url = bundleAssetUrl(bundle, bundleRoot, assetPath);

    loadLumaPlaneFromPng(url, bundle.encode.width, bundle.encode.height)
      .then((raw) => {
        if (cancelled) return;
        const chromaW = bundle.encode.width / 2;
        const chromaH = bundle.encode.height / 2;
        const dummy = paddedPlaneFromRaw(new Uint8Array(chromaW * chromaH), chromaW, chromaH);
        setPlanes({
          refLuma: paddedPlaneFromRaw(raw, bundle.encode.width, bundle.encode.height),
          refCb: dummy,
          refCr: dummy,
        });
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
          setPlanes(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bundle, bundleRoot]);

  return { planes, error, loading };
}
