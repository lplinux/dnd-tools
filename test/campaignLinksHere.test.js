import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '..');
const app = readFileSync(resolve(root, 'app.js'), 'utf8');
const tab = readFileSync(resolve(root, 'frontend/src/pages/ManageCampaigns/tabs/LocationsTab.jsx'), 'utf8');

describe('Campaign Links: who is at a place', () => {
  const route = app.slice(app.indexOf("app.get('/api/campaigns/:campaignId/links'"));
  const npcSql = route.slice(route.indexOf('FROM campaign_npcs n') - 600, route.indexOf('FROM campaign_npcs n'));

  it('sends each NPC\'s location id, so the place card can list them', () => {
    expect(npcSql).toMatch(/n\.current_location_id END AS current_location_id/);
  });

  it('gates that id by the place\'s visibility, like its name', () => {
    expect(npcSql).toMatch(/CASE WHEN l\.is_public OR \$2 THEN n\.current_location_id END/);
  });
});

describe('Locations tab: search results', () => {
  it('render the same row as the tree, so the map icon and card survive', () => {
    const block = tab.slice(tab.indexOf('{filtered'), tab.indexOf(': roots.map'));
    expect(block).toMatch(/<LocationRow[^>]*childrenOf=\{NO_CHILDREN\}[^>]*onMap=\{openMap\}/);
    expect(block).not.toMatch(/<tr /);
  });
});
