/**
 * The timeline's columns and date span follow what is drawn, so filtering
 * players shrinks it instead of leaving the unfiltered width and height.
 */
import { describe, it, expect } from 'vitest';
import { drawnView } from './layout';

const players = [{ id: 1 }, { id: 2 }, { id: 'party' }];
const events = [
  { id: 'a', location: 'Millbrook', playerIds: [1], year: 1493, dayOfYear: 10 },
  { id: 'b', location: 'Duskvale', playerIds: [2], year: 1493, dayOfYear: 300 },
  { id: 'c', location: 'Oakridge', playerIds: [1, 2], year: 1493, dayOfYear: 12 },
  { id: 'd', location: 'Kessel', playerIds: ['party'], year: 1493, dayOfYear: 11 },
];
const locs = ['Millbrook', 'Duskvale', 'Oakridge', 'Kessel'];
const view = (o) => drawnView({
  events, players, hiddenPlayers: new Set(), soloPlayerId: null,
  visibleLocs: locs, displayedLocs: locs, ...o,
});

describe('drawnView', () => {
  it('unfiltered: every column with an event', () => {
    expect(view().dispLocs).toEqual(locs);
  });

  it('hiding a player drops the places and dates only they had', () => {
    const v = view({ hiddenPlayers: new Set([2]) });
    expect(v.dispLocs).toEqual(['Millbrook', 'Oakridge', 'Kessel']);
    expect(v.spanEvents.map((e) => e.id)).toEqual(['a', 'c', 'd']);
  });

  it('solo keeps only that player’s places — party events too are hidden, as on the canvas', () => {
    const v = view({ soloPlayerId: 2 });
    expect(v.dispLocs).toEqual(['Duskvale', 'Oakridge']);
  });

  it('a hidden location is no column, and its events set no dates', () => {
    const v = view({ visibleLocs: ['Millbrook', 'Oakridge', 'Kessel'] });
    expect(v.spanEvents.map((e) => e.id)).not.toContain('b');
  });

  it('nothing drawn: every visible column, and the full span rather than a default year', () => {
    const v = view({ hiddenPlayers: new Set([1, 2, 'party']) });
    expect(v.dispLocs).toEqual(locs);
    expect(v.spanEvents).toBe(events);
  });
});
