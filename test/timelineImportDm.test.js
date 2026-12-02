/**
 * test/timelineImportDm.test.js
 *
 * Importing a timeline file into the DM's own side, not only a player's.
 *
 * The World Timeline is found by name, so importing one must ADD to the one
 * already there: a second timeline of that name would never be opened.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const source = read('app.js');
const page = read('frontend/src/pages/ManageCampaigns/index.jsx');
const hook = read('frontend/src/hooks/useTimelineCampaign.js');

const route = (() => {
  const at = source.indexOf("app.post('/api/campaigns/:campaignId/import/timeline'");
  expect(at).toBeGreaterThan(-1);
  return source.slice(at, source.indexOf('\n});', at));
})();

describe('the World Timeline name', () => {
  it('is the same string on both sides', () => {
    const server = source.match(/const WORLD_TIMELINE_NAME = '([^']+)'/)?.[1];
    const client = hook.match(/export const WORLD = '([^']+)'/)?.[1];
    expect(server).toBeTruthy();
    expect(server).toBe(client);
    // The export splits the World Timeline out of the DM timelines by name.
    expect(require('../lib/campaignParts.js').WORLD_TIMELINE_NAME).toBe(server);
  });
});

describe('the import route', () => {
  it('adds to the DM’s existing World Timeline rather than making another', () => {
    expect(route).toMatch(/pv\.rows\[0\]\.is_dm_player === true && name === WORLD_TIMELINE_NAME/);
    expect(route).toMatch(/const appended = tlId !== null;\n\s+if \(!appended\) \{/);
  });

  it('still checks the seat belongs to this campaign', () => {
    expect(route).toMatch(/FROM campaign_players WHERE id=\$1 AND campaign_id=\$2/);
  });
});

describe('the dialog', () => {
  it('offers the DM’s private and World timelines', () => {
    expect(page).toMatch(/<option value=\{DM_PRIVATE\}>🔒 DM Private Timeline<\/option>/);
    expect(page).toMatch(/<option value=\{DM_WORLD\}>🌍 World Timeline<\/option>/);
  });

  it('resolves the DM’s seat when the import runs', () => {
    expect(page).toMatch(/const \{ player_id: seat \} = await campaignsApi\.dmSeat\(currentId\)/);
    expect(page).toMatch(/importTimelineInto\(seat, targetPlayer === DM_WORLD \? WORLD : name, bundle\)/);
  });

  it('a timeline no longer needs the campaign to have players', () => {
    expect(page).toMatch(/importTarget\?\.kind === 'pc-sheet' && players\.length === 0 \?/);
  });
});
