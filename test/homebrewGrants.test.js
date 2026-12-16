/**
 * test/homebrewGrants.test.js
 *
 * Homebrew given to one character, and homebrew in `[[links]]` and search.
 *
 * What is worth guarding: a gift is readable by that character and nobody
 * else at the table; it only exists while the campaign uses the entry; only
 * the campaign's DM gives, only their own entries, only to a real player's
 * seat; and every reader-facing route goes through the same filter.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(path.join(root, 'app.js'), 'utf8');
const read = (p) => readFileSync(path.join(root, p), 'utf8');

const between = (from, to) => {
  const at = source.indexOf(from);
  expect(at, from).toBeGreaterThan(-1);
  return source.slice(at, source.indexOf(to, at));
};

const grant = between("app.put('/api/campaigns/:campaignId/homebrew/:entryId/grants/:playerId'", '\n  });');
const linkTargets = between("app.get('/api/campaigns/:campaignId/link-targets'", '\n});');
const readable = between('async function homebrewReadable(', 'function homebrewForReader(');

describe('the grants table', () => {
  it('hangs off campaign_homebrew, so stopping use takes every gift back', () => {
    expect(source).toMatch(/FOREIGN KEY \(campaign_id, entry_id\)\s+REFERENCES campaign_homebrew\(campaign_id, entry_id\) ON DELETE CASCADE/);
  });

  it('goes when the seat goes', () => {
    expect(source).toMatch(/player_id   INTEGER NOT NULL REFERENCES campaign_players\(id\) ON DELETE CASCADE/);
  });
});

describe('giving', () => {
  it('is the campaign’s DM only, with their own entry', () => {
    expect(grant).toMatch(/requireRole\(\['dm', 'admin'\]\)/);
    expect(grant).toMatch(/dmOwnsCampaign\(campaignId/);
    expect(grant).toMatch(/FROM homebrew_entries WHERE id=\$1 AND user_id=\$2/);
  });

  it('only to a real player’s seat in this campaign', () => {
    expect(grant).toMatch(/WHERE id=\$1 AND campaign_id=\$2 AND \(is_dm_player IS NULL OR is_dm_player = false\)/);
  });

  it('uses the entry if needed, hidden — a gift is not a reveal', () => {
    expect(grant).toMatch(/INSERT INTO campaign_homebrew \(campaign_id, entry_id, is_public\) VALUES \(\$1,\$2,false\)\s+ON CONFLICT \(campaign_id, entry_id\) DO NOTHING/);
  });
});

describe('what a reader receives', () => {
  it('a player: revealed, or given to one of their own seats', () => {
    expect(readable).toMatch(/const seats = await mySeats\(campaignId, userId\)/);
    expect(readable).toMatch(/AND \(ch\.is_public = true OR \$\{mine\}\)/);
  });

  it('a player learns only their own gifts, never who else got one', () => {
    expect(readable).toMatch(/grantedTo: grantedTo\('AND g\.player_id = ANY\(\$2::int\[\]\)'\)/);
  });

  it('the link index uses the same filter, with no balance note', () => {
    expect(linkTargets).toMatch(/homebrewReadable\(campaignId, req\.session\.userId, req\.session\.role\)/);
    expect(linkTargets).toMatch(/WHERE ch\.campaign_id = \$1 \$\{hb\.where\}/);
    expect(linkTargets).not.toMatch(/balance_note/);
    expect(linkTargets).toMatch(/homebrewForReader\(row, hb\.isDM\)/);
  });
});

describe('search', () => {
  it('searches the homebrew this campaign uses, not the whole library', () => {
    // The sources Search reads live in campaignTextSources (shared with Mentions).
    const search = between('async function campaignTextSources(', '\n}\n');
    expect(search).toMatch(/FROM campaign_homebrew ch\s+JOIN homebrew_entries e ON e\.id = ch\.entry_id\s+WHERE ch\.campaign_id = \$1/);
  });

  it('a homebrew link inside a result opens the homebrew result', () => {
    const detail = read('frontend/src/components/SearchResultDetail.jsx');
    expect(detail).toMatch(/spell: 'homebrew', creature: 'homebrew'/);
  });
});

describe('the pages that open links', () => {
  it('all resolve a click through the hook, not their own copy', () => {
    for (const p of ['frontend/src/pages/Journal/JournalPanel.jsx', 'frontend/src/pages/PcSheet/tabs/DiaryTab.jsx',
      'frontend/src/pages/Sessions/SessionsPanel.jsx', 'frontend/src/pages/Evolution/EvolutionPanel.jsx',
      'frontend/src/pages/Diary/index.jsx']) {
      const page = read(p);
      expect(page, p).toMatch(/const hit = targetFor\(\{ kind, id, name \}\)/);
      expect(page, p).not.toMatch(/kind === 'npc' \? targets\.npcs/);
    }
  });
});
