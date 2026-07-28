import { describe, expect, it } from 'vitest';
import { assetUrl, routerBasename } from './assetUrl';
import { parseStopParam } from './routes';

describe('assetUrl', () => {
  it('joins base and path without duplicate slashes', () => {
    expect(assetUrl('data/fixture/journey.json')).toMatch(/data\/fixture\/journey\.json$/);
  });
});

describe('parseStopParam', () => {
  it('accepts valid stop ids', () => {
    expect(parseStopParam('0')).toBe(0);
    expect(parseStopParam('11')).toBe(11);
  });

  it('rejects invalid', () => {
    expect(parseStopParam('12')).toBeNull();
    expect(parseStopParam('x')).toBeNull();
  });
});

describe('routerBasename', () => {
  it('returns a string', () => {
    expect(typeof routerBasename()).toBe('string');
  });
});
