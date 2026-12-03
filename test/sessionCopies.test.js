/**
 * Search shows a session card carried through sessions once — the newest
 * copy — and only when the copies say exactly the same thing.
 */
import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';
import { readFileSync } from 'fs';
import path from 'path';

const require = createRequire(import.meta.url);
const { collapseCopies, otherCopies, sessionRanges } = require('../lib/sessionCopies');

// Newest session first, as the search query orders them.
const card = (id, session_no, title, body = '', extra = {}) =>
  ({ id, session_no, title, body, parent_id: null, state: 'on-going', ...extra });

describe('collapseCopies', () => {
  it('keeps the newest copy and names the sessions of the others', () => {
    const out = collapseCopies([
      card(30, 31, 'The tritons', 'Ask about the tide', { state: 'done' }),
      card(20, 30, 'The tritons', 'Ask about the tide'),
      card(10, 28, 'The tritons', 'Ask about the tide'),
      card(15, 29, 'The tritons', 'Ask about the tide'),
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ id: 30, state: 'done', also: [28, 29, 30] });
  });

  it('a changed body is a different result', () => {
    const out = collapseCopies([
      card(2, 31, 'The tritons', 'They agreed'),
      card(1, 30, 'The tritons', 'Ask about the tide'),
    ]);
    expect(out.map((r) => r.id)).toEqual([2, 1]);
    expect(out.every((r) => r.also.length === 0)).toBe(true);
  });

  it('ignores case in titles and whitespace around the body, not inside it', () => {
    expect(collapseCopies([
      card(2, 31, ' The Tritons ', 'tide\r\n'),
      card(1, 30, 'the tritons', '  tide'),
    ])).toHaveLength(1);
    expect(collapseCopies([
      card(2, 31, 'The tritons', 'the tide'),
      card(1, 30, 'The tritons', 'the  tide'),
    ])).toHaveLength(2);
  });

  it('the same title under different parents is not a copy', () => {
    const out = collapseCopies([
      card(1, 31, 'Docks'), card(2, 31, 'Ambush', '', { parent_id: 1 }),
      card(3, 30, 'Market'), card(4, 30, 'Ambush', '', { parent_id: 3 }),
    ]);
    expect(out.map((r) => r.id)).toEqual([1, 2, 3, 4]);
  });

  it('the same title under same-titled parents is', () => {
    const out = collapseCopies([
      card(1, 31, 'Docks'), card(2, 31, 'Ambush', 'x', { parent_id: 1 }),
      card(3, 30, 'Docks'), card(4, 30, 'Ambush', 'x', { parent_id: 3 }),
    ]);
    expect(out.map((r) => r.id)).toEqual([1, 2]);
    expect(out[1].also).toEqual([30]);
  });
});

describe('otherCopies and sessionRanges', () => {
  const rows = [
    card(5, 33, 'T', 'b'), card(4, 30, 'T', 'b'), card(3, 29, 'T', 'b'),
    card(2, 28, 'T', 'b'), card(1, 27, 'T', 'other'),
  ];
  it('lists the other sessions holding the same card', () => {
    expect(otherCopies(rows, 4)).toEqual([28, 29, 33]);
    expect(otherCopies(rows, 1)).toEqual([]);
  });
  it('writes runs as ranges', () => {
    expect(sessionRanges([28, 29, 30, 33])).toBe('28–30, 33');
    expect(sessionRanges([5])).toBe('5');
  });
});

describe('the search uses it', () => {
  const source = readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  it('the list collapses, and the reading pane says where the others are', () => {
    expect(source).toMatch(/group\('session', 'Session prep', collapseCopies\(cards\.rows\)/);
    expect(source).toMatch(/r\.also\.length \? `also in \$\{sessionRanges\(r\.also\)\}` : null/);
    expect(source).toMatch(/const also = otherCopies\(all\.rows, id\);/);
  });
});
