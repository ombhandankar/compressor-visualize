import type { JourneyBundle } from '../types/journey';
import { assetUrl } from './assetUrl';

const CAPTURED_BUNDLE_PATH = 'data/captured/journey.json';
const FIXTURE_BUNDLE_PATH = 'data/fixture/journey.json';

async function fetchBundle(path: string): Promise<JourneyBundle | null> {
  const url = assetUrl(path);
  const response = await fetch(url);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Failed to load bundle from ${url}: ${response.status}`);
  }
  const data = (await response.json()) as JourneyBundle;
  if (data.schemaVersion !== '1' || !data.bundleId) {
    throw new Error('Incompatible or malformed journey bundle');
  }
  return data;
}

/** Prefer captured bundle when present; fall back to committed fixture. */
export async function loadBundle(path?: string): Promise<JourneyBundle> {
  if (path) {
    const bundle = await fetchBundle(path);
    if (!bundle) throw new Error(`Bundle not found: ${path}`);
    return bundle;
  }
  const captured = await fetchBundle(CAPTURED_BUNDLE_PATH);
  if (captured) return captured;
  const fixture = await fetchBundle(FIXTURE_BUNDLE_PATH);
  if (!fixture) throw new Error('No journey bundle found (captured or fixture)');
  return fixture;
}
