/**
 * Lore — organizations, factions, gods and the rest. The rules worth pinning
 * are the ones that keep a player from reading what the DM has not shown, and
 * the ones that keep the client and server agreeing on what a lore entry is.
 */
import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { LORE_KINDS, loreKind } from './lore';
import { buildIndex, parseToken, resolve } from './crossLinks';
import { suggest } from './wikiLinkInput';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const app = read('app.js');
const route = (sig) => { const at = app.indexOf(sig); return app.slice(at, app.indexOf('\n});', at)); };

describe('what a lore entry is', () => {
  it('has the same kinds on both sides', () => {
    const server = app.match(/const LORE_KINDS = \[([^\]]+)\]/)[1].match(/'([a-z]+)'/g).map((s) => s.slice(1, -1));
    expect(LORE_KINDS.map((k) => k.id)).toEqual(server);
  });

  it('falls back to Other for an unknown kind', () => {
    expect(loreKind('nonsense').id).toBe('other');
  });

  it('starts hidden, with names unique per campaign regardless of case', () => {
    expect(app).toMatch(/CREATE TABLE IF NOT EXISTS campaign_lore \([\s\S]*?is_public\s+BOOLEAN NOT NULL DEFAULT false/);
    expect(app).toMatch(/ON campaign_lore \(campaign_id, LOWER\(name\)\)/);
  });
});

describe('who may read and write it', () => {
  it('a player reads only revealed entries, never private_info', () => {
    const get = route("app.get('/api/campaigns/:campaignId/lore'");
    expect(get).toMatch(/WHERE campaign_id = \$1 AND is_public = true/);
    expect(app).toMatch(/const LORE_PLAYER_COLUMNS = 'id, kind, name, description, public_info, is_public';/);
  });

  it('only the campaign\'s DM writes', () => {
    for (const sig of ["app.post('/api/campaigns/:campaignId/lore'", "app.put('/api/campaigns/:campaignId/lore/:loreId'",
      "app.patch('/api/campaigns/:campaignId/lore/:loreId/visibility'", "app.delete('/api/campaigns/:campaignId/lore/:loreId'"]) {
      const r = route(sig);
      expect(r, sig).toMatch(/requireRole\(\['dm', 'admin'\]\)/);
      expect(r, sig).toMatch(/dmOwnsCampaign/);
    }
  });

  it('creates in the campaign in the URL, and edits only that campaign\'s rows', () => {
    expect(route("app.post('/api/campaigns/:campaignId/lore'")).toMatch(/\[req\.params\.campaignId, loreKind\(kind\)/);
    for (const sig of ["app.put('/api/campaigns/:campaignId/lore/:loreId'",
      "app.patch('/api/campaigns/:campaignId/lore/:loreId/visibility'", "app.delete('/api/campaigns/:campaignId/lore/:loreId'"]) {
      expect(route(sig), sig).toMatch(/WHERE id=\$\d AND campaign_id=\$\d/);
    }
  });

  it('the link index and Campaign Links gate it like NPCs, without private notes', () => {
    const lt = route("app.get('/api/campaigns/:campaignId/link-targets'");
    expect(lt).toMatch(/SELECT id, kind, name, description, public_info, is_public\s+FROM campaign_lore/);
    const links = route("app.get('/api/campaigns/:campaignId/links'");
    expect(links).toMatch(/SELECT \$\{LORE_PLAYER_COLUMNS\}\s+FROM campaign_lore/);
  });
});

describe('as a link', () => {
  const index = buildIndex({
    locations: [{ id: 1, name: 'Millbrook' }],
    lore: [{ id: 7, name: 'Iron Circle' }, { id: 8, name: 'Millbrook' }],
  });

  it('[[Name]] resolves to a lore entry', () => {
    expect(resolve(parseToken('Iron Circle'), index)).toMatchObject({ kind: 'lore', id: 7 });
  });

  it('a place wins the bare name, [[lore:…]] reaches the entry', () => {
    expect(resolve(parseToken('Millbrook'), index)).toMatchObject({ kind: 'location', id: 1 });
    expect(resolve(parseToken('lore:Millbrook'), index)).toMatchObject({ kind: 'lore', id: 8 });
  });

  it('server and client read [[lore:…]] the same way', () => {
    const lib = require('../../../lib/mentions.js');
    expect(lib.parseLink('lore:Iron Circle')).toEqual(parseToken('lore:Iron Circle'));
  });

  it('is offered by the [[ autocomplete', () => {
    expect(suggest('iron', { lore: [{ id: 7, name: 'Iron Circle' }] })[0]).toMatchObject({ kind: 'lore', id: 7 });
  });
});

describe('everywhere else it shows', () => {
  it('Search reads it and opens it in the Lore tab', () => {
    expect(app).toMatch(/src\('lore', 'Lore', lore\.rows/);
    expect(app).toMatch(/link = `\/manage-campaigns\?tab=lore&focus=\$\{Number\(id\)\}`/);
  });

  it('its own mentions leave its own row out', () => {
    expect(app).toMatch(/MENTION_SELF_SOURCE = \{[^}]*lore: 'lore'/);
  });

  it('travels in the bundle, hidden unless the file says otherwise', () => {
    expect(app).toMatch(/version: 1[6-9],/);
    expect(app).toMatch(/lore: loreRes\.rows\.map/);
    const imp = route("app.post('/api/campaigns/import'");
    expect(imp).toMatch(/loreText\(l\.private_info\), l\.is_public === true\]/);
    const into = route("app.post('/api/campaigns/:campaignId/import-into'");
    expect(into).toMatch(/report\.lore = \{ added, updated \}/);
    const { PARTS } = require('../../../lib/campaignParts.js');
    expect(PARTS.some((p) => p.id === 'lore' && p.group === 'world')).toBe(true);
  });

  it('a dashed name becomes an entry from its card, and every page re-resolves', () => {
    const pop = read('frontend/src/components/CrossLinkPopover.jsx');
    expect(pop).toMatch(/target\.kind === 'name' && canMention && !target\.character/);
    expect(pop).toMatch(/announceLinkTargetsChanged\(\);/);
    expect(read('frontend/src/hooks/useCrossLinks.js')).toMatch(/addEventListener\(CROSSLINKS_CHANGED, load\)/);
  });

  it('"Edit in Lore" closes the card and opens the edit form, not the card again', () => {
    const pop = read('frontend/src/components/CrossLinkPopover.jsx');
    expect(pop).toMatch(/onClose\(\); navigate\(`\/manage-campaigns\?tab=lore&edit=\$\{Number\(target\.id\)\}`\)/);
    expect(read('frontend/src/pages/ManageCampaigns/index.jsx')).toMatch(/editRequest=\{arrival\.edit \? arrival : null\}/);
    const tab = read('frontend/src/pages/ManageCampaigns/tabs/LoreTab.jsx');
    expect(tab).toMatch(/handledEdit\.current === editRequest/);
    expect(tab).toMatch(/setCard\(null\);\s*startEdit\(row\);/);
  });

  it('has its own tab, opened from Search with ?tab=lore&focus=', () => {
    expect(read('frontend/src/pages/ManageCampaigns/constants.js')).toMatch(/id: 'lore'/);
    expect(read('frontend/src/pages/ManageCampaigns/index.jsx')).toMatch(/case 'lore':[\s\S]*?<LoreTab/);
  });
});
