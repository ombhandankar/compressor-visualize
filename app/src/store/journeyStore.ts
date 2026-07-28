import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { JourneyBundle, ProvenanceOrigin } from '../types/journey';

interface SandboxState {
  activePlane: 'y' | 'cb' | 'cr';
  gridZoom: number;
}

interface JourneyState {
  bundle: JourneyBundle | null;
  bundleError: string | null;
  sandboxByStop: Record<string, SandboxState>;
  completedCheckpoints: string[];
  deviatedFromCanonical: boolean;
  setBundle: (bundle: JourneyBundle) => void;
  setBundleError: (error: string | null) => void;
  getSandbox: (stopId: number) => SandboxState;
  setSandbox: (stopId: number, patch: Partial<SandboxState>) => void;
  markCheckpoint: (key: string) => void;
  setDeviated: (value: boolean) => void;
  resetToCanonical: () => void;
}

const defaultSandbox = (): SandboxState => ({
  activePlane: 'y',
  gridZoom: 1,
});

export const useJourneyStore = create<JourneyState>()(
  persist(
    (set, get) => ({
      bundle: null,
      bundleError: null,
      sandboxByStop: {},
      completedCheckpoints: [],
      deviatedFromCanonical: false,
      setBundle: (bundle) => set({ bundle, bundleError: null }),
      setBundleError: (bundleError) => set({ bundleError }),
      getSandbox: (stopId) => get().sandboxByStop[String(stopId)] ?? defaultSandbox(),
      setSandbox: (stopId, patch) =>
        set((state) => ({
          sandboxByStop: {
            ...state.sandboxByStop,
            [String(stopId)]: { ...(state.sandboxByStop[String(stopId)] ?? defaultSandbox()), ...patch },
          },
        })),
      markCheckpoint: (key) =>
        set((state) => ({
          completedCheckpoints: state.completedCheckpoints.includes(key)
            ? state.completedCheckpoints
            : [...state.completedCheckpoints, key],
        })),
      setDeviated: (deviatedFromCanonical) => set({ deviatedFromCanonical }),
      resetToCanonical: () =>
        set({
          sandboxByStop: {},
          deviatedFromCanonical: false,
        }),
    }),
    {
      name: 'macroblock-journey-v1',
      version: 1,
      partialize: (state) => ({
        sandboxByStop: state.sandboxByStop,
        completedCheckpoints: state.completedCheckpoints,
        deviatedFromCanonical: state.deviatedFromCanonical,
      }),
    },
  ),
);

export function bundleOrigin(bundle: JourneyBundle | null): ProvenanceOrigin {
  return bundle?.provenance.origin ?? 'fixture';
}
