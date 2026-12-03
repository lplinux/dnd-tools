/**
 * test/timelineDmDeepLink.test.js
 *
 * Manage Campaigns → Timelines → Open on the DM's own row. The DM's player is
 * left out of listPlayers, so opened by bare id it loaded as a player's
 * timeline: the only actor was "You", and every event tagged with an NPC or a
 * party member had nowhere to be drawn.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const hook = read('frontend/src/hooks/useTimelineCampaign.js');
const page = read('frontend/src/pages/Timeline/index.jsx');

describe('opening the DM’s own timeline from a link', () => {
  it('selectCampaign hands back the DM’s player id', () => {
    expect(hook).toMatch(/await loadCombined\(cid\);[^]*?return dmId;\n {4}\} else \{/);
  });

  it('the deep link opens that player as the DM private timeline', () => {
    expect(page).toMatch(/const dmId = await campaignTl\.selectCampaign\(campaignParam\)/);
    expect(page).toMatch(/const option = !isDmOwn \? String\(playerParam\)/);
    // The DM's own is the private timeline, unless the link says World.
    expect(page).toMatch(/searchParams\.get\('world'\) === '1' \? `dm_world_\$\{dmId\}` : `dm_private_\$\{dmId\}`/);
  });
});
