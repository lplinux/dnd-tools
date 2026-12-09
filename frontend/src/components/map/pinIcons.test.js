import { describe, it, expect } from 'vitest';
import { pinSize, PIN_BASE_OTHER } from './pinIcons';

describe('pinSize: the settlement hierarchy reads at a glance', () => {
  it('huge > big > medium > small > village > everything else', () => {
    const order = ['huge', 'big', 'medium', 'small', 'village', 'inn'].map((t) => pinSize(1, t));
    for (let i = 1; i < order.length; i++) expect(order[i - 1]).toBeGreaterThan(order[i]);
  });

  it('every other type, and none, is the same size', () => {
    for (const t of ['inn', 'landmark', 'post', 'neighborhood', 'region', 'other', '', null, 'Unknown'])
      expect(pinSize(1, t)).toBe(PIN_BASE_OTHER);
  });

  it('a port is drawn at medium size, not with the small types', () => {
    expect(pinSize(1, 'port')).toBe(pinSize(1, 'medium'));
  });

  it('is case-insensitive and still multiplies by the per-pin scale', () => {
    expect(pinSize(2, 'HUGE')).toBe(2 * pinSize(1, 'huge'));
    expect(pinSize(undefined, 'village')).toBe(pinSize(1, 'village'));
    expect(pinSize(0, 'village')).toBe(pinSize(1, 'village'));
  });
});
