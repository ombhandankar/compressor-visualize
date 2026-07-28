import type { JourneyBundle } from '../types/journey';
import { assetUrl } from './assetUrl';

const DEFAULT_BUNDLE_PATH = 'data/fixture/journey.json';

export async function loadBundle(path = DEFAULT_BUNDLE_PATH): Promise<JourneyBundle> {
  const url = assetUrl(path);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load bundle from ${url}: ${response.status}`);
  }
  const data = (await response.json()) as JourneyBundle;
  if (data.schemaVersion !== '1' || !data.bundleId) {
    throw new Error('Incompatible or malformed journey bundle');
  }
  return data;
}
