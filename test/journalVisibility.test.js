/**
 * test/journalVisibility.test.js
 *
 * A journal or public-diary entry that names something hidden is SHOWN.
 *
 * It used to be withheld whole until everything it named was revealed. The
 * rule now: if a hidden NPC or place is named, it was mentioned in play, and
 * the text belongs to the table. What stays hidden is the thing itself — its
 * `[[Name]]` renders as plain text, with no link and no card, because a
 * player's link index never holds it and the public diary resolves no links.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const source = read('app.js');

const route = (head) => {
  const at = source.indexOf(head);
  expect(at, `${head} not found`).toBeGreaterThan(-1);
  return source.slice(at, source.indexOf('\n});', at));
};
const journalRoute = route("app.get('/api/campaigns/:campaignId/journal'");
const diaryRoute = route("app.get('/api/diary-public/:token'");

describe('nothing is withheld for naming something hidden', () => {
  it('the withholding helpers are gone', () => {
    for (const name of ['withholdHiddenEntries', 'journalNamesSomethingHidden', 'journalLinkIndex', 'journalLinkToken'])
      expect(source, name).not.toMatch(new RegExp(`function ${name}\\(`));
  });

  it('the journal sends every entry the visibility SQL lets through', () => {
    expect(journalRoute).toMatch(/const rows = r\.rows;/);
    // Who may read an entry is still decided in SQL: DM-only unless shared with them.
    expect(journalRoute).toMatch(/AND \(j\.dm_only = false OR j\.visible_to = ANY\(\$2::int\[\]\)\)/);
  });

  it('the public diary sends every published entry, and drafts never', () => {
    expect(diaryRoute).toMatch(/const entries = entriesR\.rows;/);
    expect(diaryRoute).toMatch(/WHERE campaign_id=\$1 AND status='published'/);
  });
});

describe('what stays hidden is the thing, not the sentence', () => {
  it('a player\'s link index holds only revealed NPCs, places and lore, so a hidden name is plain text', () => {
    const targets = route("app.get('/api/campaigns/:campaignId/link-targets'");
    expect((targets.match(/\$\{isDM \? '' : 'AND is_public = true'\}/g) ?? []).length).toBe(3);
  });

  it('the public diary page resolves no links at all', () => {
    const page = read('frontend/src/pages/DiaryPublic/index.jsx');
    expect(page).toMatch(/<Markdown className="diary-read[^"]*">\{entry\.body\}<\/Markdown>/);
    expect(page).not.toMatch(/links=/);
  });

  it('an entry tagged with a hidden location still hides the tag from a player', () => {
    expect(journalRoute).toMatch(/CASE WHEN cl\.is_public THEN j\.location_id ELSE NULL END AS location_id/);
    expect(journalRoute).toMatch(/CASE WHEN cl\.is_public THEN cl\.name ELSE NULL END/);
  });
});
