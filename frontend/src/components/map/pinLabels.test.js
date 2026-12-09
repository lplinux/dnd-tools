import { describe, it, expect } from 'vitest';
import { layoutPinLabels, labelAlwaysShown } from './pinLabels';

describe('labelAlwaysShown: visible locations keep their names on the map', () => {
  it('shown for a visible location, any type — not only big/huge', () => {
    for (const size_type of ['huge', 'small', 'village', 'inn', 'port', null])
      expect(labelAlwaysShown({ size_type, location_is_public: true })).toBe(true);
  });
  it('shown for a pin with no campaign location (the public map shows those too)', () => {
    expect(labelAlwaysShown({ location_is_public: null })).toBe(true);
    expect(labelAlwaysShown({})).toBe(true);
  });
  it('a location the DM hid keeps its name to hover', () => {
    expect(labelAlwaysShown({ size_type: 'huge', location_is_public: false })).toBe(false);
  });
});

describe('layoutPinLabels', () => {
  it('pushes apart two labels that would overlap, keeping each under its pin', () => {
    const locs = [
      { id: 1, name: 'Northwatch', x: 50, y: 50, size_type: 'small' },
      { id: 2, name: 'Southwatch', x: 50.5, y: 50.5, size_type: 'small' },
    ];
    const [a, b] = layoutPinLabels(locs, 1000, 1000);
    expect(Math.abs(a.labelY - b.labelY)).toBeGreaterThanOrEqual((a.h + b.h) / 2);
    expect(a.x).toBe(500);
  });
  it('leaves regions out — they have their own centred label', () => {
    const locs = [{ id: 1, name: 'Vale', x: 10, y: 10, polygon: [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 2 }] }];
    expect(layoutPinLabels(locs, 100, 100)).toEqual([]);
  });
});
