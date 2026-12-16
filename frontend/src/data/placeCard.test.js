import { describe, it, expect } from 'vitest';
import { pointOf } from './placeCard';

describe('pointOf', () => {
  it('uses the pointer when there is one', () => {
    expect(pointOf({ clientX: 10, clientY: 20 })).toEqual({ x: 10, y: 20 });
  });
  it('falls back to the element for a key press (0,0)', () => {
    const el = { getBoundingClientRect: () => ({ left: 100, bottom: 240 }) };
    expect(pointOf({ clientX: 0, clientY: 0, currentTarget: el })).toEqual({ x: 100, y: 240 });
    expect(pointOf({ clientX: 0, clientY: 0 }, el)).toEqual({ x: 100, y: 240 });
  });
  it('null when there is nothing to anchor to', () => {
    expect(pointOf({ clientX: 0, clientY: 0 })).toBeNull();
  });
});
