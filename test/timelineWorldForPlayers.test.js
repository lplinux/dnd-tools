/**
 * test/timelineWorldForPlayers.test.js
 *
 * What the players see of the DM's World Timeline: its revealed events, read
 * only — in the app, on the campaign link and on a link to the World Timeline
 * itself. Never the DM's private timelines, revealed or not, by any route.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const source = read('app.js');
const hook = read('frontend/src/hooks/useTimelineCampaign.js');

const handler = (needle) => {
  const at = source.indexOf(needle);
  expect(at, needle).toBeGreaterThan(-1);
  return source.slice(at, source.indexOf('\n});', at));
};
const world = handler("app.get('/api/timeline-world/:campaignId'");
const pub = handler("app.get('/api/timeline-public/:token'");

describe('the World route', () => {
  it('is campaign members only', () => {
    expect(world).toMatch(/canAccessCampaign\(campaignId/);
    expect(world).toMatch(/if \(!isDM && !\(await mySeats\(campaignId, req\.session\.userId\)\)\.length\)/);
  });

  it('reads the DM’s World Timeline only, revealed events only, in SQL', () => {
    expect(world).toMatch(/cp\.is_dm_player = true AND pt\.name = \$2/);
    expect(world).toMatch(/AND pte\.visible_to_players = true/);
    expect(world).toMatch(/\[campaignId, WORLD_TIMELINE_NAME\]/);
  });
});

describe('the public links', () => {
  it('carry the World Timeline but never a private DM timeline, scoped or not', () => {
    expect(pub).toMatch(/AND \(cp\.is_dm_player = false OR pt\.name = \$2\)\n\s+\$\{onlyTimelineId \? 'AND pt\.id = \$3' : ''\}/);
    expect(pub).not.toMatch(/AND cp\.is_dm_player = false\n/);
  });
});

describe('the player’s Timeline page', () => {
  it('loads it for players only — the DM has the World Timeline itself', () => {
    expect(hook).toMatch(/setWorldEntries\(isDM \? \[\] : /);
  });

  it('shows it read only', () => {
    expect(hook).toMatch(/readOnly: true,/);
    for (const fn of ['updateEvent', 'deleteEvent', 'toggleEventVisibility']) {
      const at = hook.indexOf(`const ${fn} = useCallback(`);
      expect(hook.slice(at, at + 200), fn).toMatch(/startsWith\('world_'\)\) return;/);
    }
  });
});
