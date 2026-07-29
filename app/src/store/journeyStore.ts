import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BundleRoot } from '../lib/bundleAssets';
import type { DistortionMetric } from '../lib/distortionSurface';
import type { JourneyBundle, ProvenanceOrigin } from '../types/journey';

interface SandboxState {
  activePlane: 'y' | 'cb' | 'cr';
  gridZoom: number;
}

export interface Stop2SandboxState {
  metric: DistortionMetric;
  cursorMv: [number, number] | null;
  committedMv: [number, number] | null;
  revealed: boolean;
}

export interface Stop5SandboxState {
  amplification: number;
}

export interface Stop7SandboxState {
  /** null = use bundle encode QP */
  qp: number | null;
}

interface JourneyState {
  bundle: JourneyBundle | null;
  bundleRoot: BundleRoot | null;
  bundleError: string | null;
  sandboxByStop: Record<string, SandboxState>;
  stop2Sandbox: Stop2SandboxState;
  stop5Sandbox: Stop5SandboxState;
  stop7Sandbox: Stop7SandboxState;
  completedCheckpoints: string[];
  deviatedFromCanonical: boolean;
  setBundle: (bundle: JourneyBundle, root?: BundleRoot) => void;
  getStop2Sandbox: () => Stop2SandboxState;
  setStop2Sandbox: (patch: Partial<Stop2SandboxState>) => void;
  getStop5Sandbox: () => Stop5SandboxState;
  setStop5Sandbox: (patch: Partial<Stop5SandboxState>) => void;
  getStop7Sandbox: () => Stop7SandboxState;
  setStop7Sandbox: (patch: Partial<Stop7SandboxState>) => void;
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

const defaultStop2Sandbox = (): Stop2SandboxState => ({
  metric: 'sad',
  cursorMv: null,
  committedMv: null,
  revealed: false,
});

const defaultStop5Sandbox = (): Stop5SandboxState => ({
  amplification: 8,
});

const defaultStop7Sandbox = (): Stop7SandboxState => ({
  qp: null,
});

export const useJourneyStore = create<JourneyState>()(
  persist(
    (set, get) => ({
      bundle: null,
      bundleRoot: null,
      bundleError: null,
      sandboxByStop: {},
      stop2Sandbox: defaultStop2Sandbox(),
      stop5Sandbox: defaultStop5Sandbox(),
      stop7Sandbox: defaultStop7Sandbox(),
      completedCheckpoints: [],
      deviatedFromCanonical: false,
      setBundle: (bundle, root) =>
        set({
          bundle,
          bundleRoot: root ?? (bundle.provenance.origin === 'fixture' ? 'fixture' : 'captured'),
          bundleError: null,
        }),
      getStop2Sandbox: () => get().stop2Sandbox,
      setStop2Sandbox: (patch) =>
        set((state) => ({
          stop2Sandbox: { ...state.stop2Sandbox, ...patch },
        })),
      getStop5Sandbox: () => get().stop5Sandbox,
      setStop5Sandbox: (patch) =>
        set((state) => ({
          stop5Sandbox: { ...state.stop5Sandbox, ...patch },
        })),
      getStop7Sandbox: () => get().stop7Sandbox,
      setStop7Sandbox: (patch) =>
        set((state) => ({
          stop7Sandbox: { ...state.stop7Sandbox, ...patch },
        })),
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
          stop2Sandbox: defaultStop2Sandbox(),
          stop5Sandbox: defaultStop5Sandbox(),
          stop7Sandbox: defaultStop7Sandbox(),
          deviatedFromCanonical: false,
        }),
    }),
    {
      name: 'macroblock-journey-v1',
      version: 3,
      migrate: (persisted, version) => {
        const state = persisted as Partial<
          Pick<
            JourneyState,
            | 'sandboxByStop'
            | 'stop2Sandbox'
            | 'stop5Sandbox'
            | 'stop7Sandbox'
            | 'completedCheckpoints'
            | 'deviatedFromCanonical'
          >
        >;
        if (version < 2) {
          return {
            sandboxByStop: state.sandboxByStop ?? {},
            stop2Sandbox: defaultStop2Sandbox(),
            stop5Sandbox: defaultStop5Sandbox(),
            stop7Sandbox: defaultStop7Sandbox(),
            completedCheckpoints: state.completedCheckpoints ?? [],
            deviatedFromCanonical: state.deviatedFromCanonical ?? false,
          };
        }
        if (version < 3) {
          return {
            sandboxByStop: state.sandboxByStop ?? {},
            stop2Sandbox: state.stop2Sandbox ?? defaultStop2Sandbox(),
            stop5Sandbox: state.stop5Sandbox ?? defaultStop5Sandbox(),
            stop7Sandbox: defaultStop7Sandbox(),
            completedCheckpoints: state.completedCheckpoints ?? [],
            deviatedFromCanonical: state.deviatedFromCanonical ?? false,
          };
        }
        return {
          sandboxByStop: state.sandboxByStop ?? {},
          stop2Sandbox: state.stop2Sandbox ?? defaultStop2Sandbox(),
          stop5Sandbox: state.stop5Sandbox ?? defaultStop5Sandbox(),
          stop7Sandbox: state.stop7Sandbox ?? defaultStop7Sandbox(),
          completedCheckpoints: state.completedCheckpoints ?? [],
          deviatedFromCanonical: state.deviatedFromCanonical ?? false,
        };
      },
      partialize: (state) => ({
        sandboxByStop: state.sandboxByStop,
        stop2Sandbox: state.stop2Sandbox,
        stop5Sandbox: state.stop5Sandbox,
        stop7Sandbox: state.stop7Sandbox,
        completedCheckpoints: state.completedCheckpoints,
        deviatedFromCanonical: state.deviatedFromCanonical,
      }),
    },
  ),
);

export function bundleOrigin(bundle: JourneyBundle | null): ProvenanceOrigin {
  return bundle?.provenance.origin ?? 'fixture';
}
