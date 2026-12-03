/**
 * test/backstoryNpcs.test.js
 *
 * A backstory relationship can BE a campaign NPC (`pc_relationships.npc_id`),
 * and an NPC records where it came from (`campaign_npcs.origin`).
 *
 * What must not break, each pinned below:
 *   - a player never learns of a link to an NPC they have not met;
 *   - a public connection whose other end is a hidden NPC is dropped for a
 *     player (it used to hand them the NPC's name);
 *   - a link can only point at an NPC in the same campaign;
 *   - "Make NPC" creates a HIDDEN NPC, in a transaction;
 *   - the links survive export/import, and a sheet re-import.
 *
 * Static source analysis, like the rest of the backend suite.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(path.join(root, 'app.js'), 'utf8');

function handlerCode(method, routePath) {
  const needle = `app.${method}('${routePath}'`;
  const start = source.indexOf(needle);
  expect(start, `route not found: ${method} ${routePath}`).toBeGreaterThan(-1);
  return source.slice(start, source.indexOf('\n});', start))
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

describe('schema', () => {
  it('adds the link, the reviewed flag and the origin', () => {
    expect(source).toMatch(/ALTER TABLE pc_relationships ADD COLUMN IF NOT EXISTS npc_id\s+INTEGER REFERENCES campaign_npcs\(id\) ON DELETE SET NULL/);
    expect(source).toMatch(/ALTER TABLE pc_relationships ADD COLUMN IF NOT EXISTS backstory_only BOOLEAN NOT NULL DEFAULT false/);
    expect(source).toMatch(/ALTER TABLE campaign_npcs ADD COLUMN IF NOT EXISTS origin VARCHAR\(12\) NOT NULL DEFAULT 'campaign'/);
    expect(source).toMatch(/CHECK \(origin IN \('campaign','backstory'\)\)/);
  });
});

describe("a player's relationships", () => {
  const get = handlerCode('get', '/api/pc/:playerId/relationships');

  it('withholds the link unless the NPC is public, and the review flag always', () => {
    expect(get).toMatch(/LEFT JOIN campaign_npcs n ON n\.id = pr\.npc_id/);
    expect(get).toMatch(/if \(!out\.npc_is_public\) \{ out\.npc_id = null; out\.npc_name = null; \}/);
    expect(get).toMatch(/delete out\.backstory_only/);
    expect(get).toMatch(/delete out\.npc_is_public/);
  });

  it('drops a public connection to a hidden NPC or a DM-only relative', () => {
    expect(get).toMatch(/row\.from_entity_type === 'npc' && !row\.from_npc_public/);
    expect(get).toMatch(/row\.to_entity_type === 'npc' && !row\.to_npc_public/);
    expect(get).toMatch(/row\.from_entity_type === 'relationship' && row\.from_rel_dm_only/);
    expect(get).toMatch(/row\.to_entity_type === 'relationship' && row\.to_rel_dm_only/);
  });

  it('does not send the gate columns themselves', () => {
    expect(get).toMatch(/GATE_COLS\.forEach\(\(k\) => delete r\[k\]\)/);
  });

  it('a player cannot set the link through the ordinary edit', () => {
    const patch = handlerCode('patch', '/api/pc/:playerId/relationships/:relId');
    const post = handlerCode('post', '/api/pc/:playerId/relationships');
    expect(patch).not.toMatch(/npc_id|backstory_only/);
    expect(post).not.toMatch(/npc_id|backstory_only/);
  });
});

describe('the DM review routes', () => {
  const list = handlerCode('get', '/api/campaigns/:campaignId/backstory-people');
  const patch = handlerCode('patch', '/api/campaigns/:campaignId/backstory-people/:relId');
  const make = handlerCode('post', '/api/campaigns/:campaignId/backstory-people/:relId/make-npc');

  it('are DM-only and owner-checked', () => {
    for (const r of ["app.get('/api/campaigns/:campaignId/backstory-people'",
      "app.patch('/api/campaigns/:campaignId/backstory-people/:relId'",
      "app.post('/api/campaigns/:campaignId/backstory-people/:relId/make-npc'"]) {
      expect(source.slice(source.indexOf(r), source.indexOf(r) + 200)).toMatch(/requireRole\(\['dm', 'admin'\]\)/);
    }
    for (const h of [list, patch, make]) expect(h).toMatch(/dmOwnsCampaign\(/);
  });

  it('suggests only an exact, case-insensitive name match in the same campaign', () => {
    expect(list).toMatch(/sug\.campaign_id = cp\.campaign_id/);
    expect(list).toMatch(/LOWER\(BTRIM\(sug\.name\)\) = LOWER\(BTRIM\(pr\.name\)\)/);
  });

  it('links only to an NPC in this campaign, and only a relationship in this campaign', () => {
    expect(patch).toMatch(/relationshipInCampaign\(campaignId, relId\)/);
    expect(patch).toMatch(/npcInCampaign\(campaignId, npcId\)/);
  });

  it('linking and keeping are exclusive', () => {
    expect(patch).toMatch(/if \(npcId\) sets\.push\('backstory_only = false'\)/);
    expect(patch).toMatch(/if \(body\.backstory_only\) sets\.push\('npc_id = NULL'\)/);
  });

  it('Make NPC creates it hidden, marked backstory, in one transaction', () => {
    expect(make).toMatch(/VALUES \(\$1, \$2, \$3, 'backstory', false\)/);
    expect(make).toMatch(/BEGIN[\s\S]*INSERT INTO campaign_npcs[\s\S]*UPDATE pc_relationships SET npc_id[\s\S]*COMMIT/);
    expect(make).toMatch(/ROLLBACK/);
    expect(make).toMatch(/client\.release\(\)/);
  });

  it('Make NPC refuses a taken name with the existing id, so the client can offer Link', () => {
    expect(make).toMatch(/status\(409\)\.json\(\{[\s\S]*npc_id: clash\.rows\[0\]\.id/);
  });
});

describe('the NPC list and edit', () => {
  it('the DM list says which backstory relationships an NPC is; the player list does not', () => {
    const list = handlerCode('get', '/api/campaigns/:campaignId/npcs');
    expect(list).toMatch(/AS backstory_links/);
    expect(source).toMatch(/const NPC_PLAYER_COLUMNS = `n\.id, n\.name, n\.description, n\.public_info, n\.is_public`;/);
  });

  it('origin is editable, clamped to the two values', () => {
    expect(handlerCode('put', '/api/campaigns/:campaignId/npcs/:npcId'))
      .toMatch(/origin = CASE WHEN \$9::text IN \('campaign','backstory'\) THEN \$9 ELSE origin END/);
  });
});

describe('bundles', () => {
  const exp = handlerCode('get', '/api/campaigns/:id/export');
  const imp = handlerCode('post', '/api/campaigns/import');
  const into = handlerCode('post', '/api/campaigns/:campaignId/import-into');
  const sheetImp = handlerCode('post', '/api/pc/:playerId/import');

  it('export carries the link by NPC name and the origin', () => {
    expect(exp).toMatch(/npc_ref: r\.npc_id \? \(npcNameById\[r\.npc_id\] \|\| null\) : null/);
    expect(exp).toMatch(/backstory_only: !!r\.backstory_only/);
    expect(exp).toMatch(/origin: n\.origin/);
  });

  it('import resolves the link only against NPCs it created', () => {
    expect(imp).toMatch(/\(r\.npc_ref && npcIdByName\[r\.npc_ref\]\) \|\| null/);
    expect(imp).toMatch(/n\?\.origin === 'backstory'\) \? 'backstory' : 'campaign'/);
    // NPCs before players, or every npc_ref would miss.
    expect(imp.indexOf('INSERT INTO campaign_npcs')).toBeLessThan(imp.indexOf('INSERT INTO pc_relationships'));
  });

  it('import-into keeps the origin when the file has none', () => {
    expect(into).toMatch(/origin=COALESCE\(\$8, campaign_npcs\.origin\)/);
  });

  it('a sheet re-import keeps the DM links by relationship name', () => {
    expect(sheetImp).toMatch(/const keptLinks = new Map/);
    expect(sheetImp.indexOf('keptLinks')).toBeLessThan(sheetImp.indexOf('DELETE FROM pc_relationships'));
    expect(sheetImp).toMatch(/kept\?\.npc_id \?\? null, kept\?\.backstory_only \?\? false/);
  });
});
