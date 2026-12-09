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
    // Default false — linking reveals nothing — but backfilled ONCE, when the
    // column is created, with the old rule, so no player's view changes.
    expect(source).toMatch(/ALTER TABLE pc_relationships ADD COLUMN IF NOT EXISTS npc_link_revealed BOOLEAN NOT NULL DEFAULT false/);
    expect(source).toMatch(/if \(!hadLinkRevealed\) \{[\s\S]{0,200}SET npc_link_revealed = true[\s\S]{0,120}n\.is_public = true AND pr\.is_dm_only = false/);
    expect(source.indexOf('const hadLinkRevealed')).toBeLessThan(source.indexOf('ADD COLUMN IF NOT EXISTS npc_link_revealed'));
  });
});

describe("a player's relationships", () => {
  const get = handlerCode('get', '/api/pc/:playerId/relationships');

  it('the link reveals the connection; the NPC reveals who; neither flag is sent', () => {
    expect(get).toMatch(/LEFT JOIN campaign_npcs n ON n\.id = pr\.npc_id/);
    expect(get).toMatch(/const linked = out\.npc_id != null && out\.npc_link_revealed === true;/);
    expect(get).toMatch(/out\.is_npc = linked;/);
    expect(get).toMatch(/if \(!linked \|\| !out\.npc_is_public\) \{ out\.npc_id = null; out\.npc_name = null; \}/);
    expect(get).toMatch(/delete out\.backstory_only/);
    expect(get).toMatch(/delete out\.npc_is_public/);
    expect(get).toMatch(/delete out\.npc_link_revealed/);
  });

  it('a DM-only relationship reaches a player only through a revealed link, read-only', () => {
    expect(get).toMatch(/AND \(pr\.is_dm_only = false OR \(pr\.npc_id IS NOT NULL AND pr\.npc_link_revealed\)\)/);
    expect(get).toMatch(/out\.read_only = out\.is_dm_only === true \|\| out\.created_by_role === 'dm';/);
    // …and its parent, if the player cannot see it, is not named.
    expect(get).toMatch(/if \(out\.parent_id != null && !shown\.has\(out\.parent_id\)\) out\.parent_id = null;/);
    // Cross-connections follow the same rule.
    expect(get).toMatch(/\(pr_to\.is_dm_only AND NOT \(pr_to\.npc_id IS NOT NULL AND pr_to\.npc_link_revealed\)\) AS to_rel_dm_only/);
  });

  it('the player cannot edit, delete or create a DM-only relationship', () => {
    const patch = handlerCode('patch', '/api/pc/:playerId/relationships/:relId');
    const del = handlerCode('delete', '/api/pc/:playerId/relationships/:relId');
    const post = handlerCode('post', '/api/pc/:playerId/relationships');
    for (const h of [patch, del]) {
      expect(h).toMatch(/rel\.rows\[0\]\.created_by_role === 'dm' \|\| rel\.rows\[0\]\.is_dm_only/);
    }
    expect(post).toMatch(/created_by_role === 'dm' \? !!is_dm_only : false/);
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

  it('the DM reveals the link; linking or unlinking puts it back to unrevealed', () => {
    expect(patch).toMatch(/sets\.push\(`npc_link_revealed = \$\$\{vals\.length\}`\)/);
    expect(patch).toMatch(/if \(!\('npc_link_revealed' in body\)\) sets\.push\('npc_link_revealed = false'\)/);
    expect(make).toMatch(/npc_link_revealed = false/);
    expect(list).toMatch(/pr\.npc_link_revealed/);
    expect(list).toMatch(/n\.is_public AS npc_is_public/);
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

  it('the reveal travels; an older bundle gets the old rule (NPC public, not DM only)', () => {
    expect(exp).toMatch(/npc_link_revealed: !!r\.npc_link_revealed/);
    expect(imp).toMatch(/linkRevealedFromBundle\(r, npcs\)\]/);
    expect(sheetImp).toMatch(/kept\?\.npc_link_revealed \?\? false/);
  });

  it('linkRevealedFromBundle, run', () => {
    // Pulled out of the source and evaluated: a pure function of the row.
    const src = source.slice(source.indexOf('function linkRevealedFromBundle('));
    const fn = new Function(`${src.slice(0, src.indexOf('\n}\n') + 2)}; return linkRevealedFromBundle;`)();
    const npcs = [{ name: 'Met', is_public: true }, { name: 'Unmet', is_public: false }, 'Bare'];
    expect(fn({ npc_ref: 'Unmet', npc_link_revealed: true }, npcs)).toBe(true);     // v15 says so
    expect(fn({ npc_ref: 'Met', npc_link_revealed: false }, npcs)).toBe(false);
    expect(fn({ npc_ref: 'Met' }, npcs)).toBe(true);                                // v14: public NPC
    expect(fn({ npc_ref: 'Met', is_dm_only: true }, npcs)).toBe(false);             // v14: DM only
    expect(fn({ npc_ref: 'Unmet' }, npcs)).toBe(false);                             // v14: hidden NPC
    expect(fn({ npc_ref: 'Bare' }, npcs)).toBe(false);                              // pre-v6 string NPC
    expect(fn({}, npcs)).toBe(false);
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
