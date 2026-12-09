import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const app = read('app.js');
const hook = read('frontend/src/hooks/usePcSheet.js');
const sheet = read('frontend/src/pages/PcSheet/index.jsx');
const tabs = read('frontend/src/pages/PcSheet/tabs/index.jsx');

describe('DM notes: editing a saved note', () => {
  const put = app.slice(app.indexOf("app.put('/api/pc/:playerId/dm-notes/:noteId'"));
  const route = put.slice(0, put.indexOf('\n});'));

  it('keeps visibility when only the text is sent', () => {
    expect(route).toMatch(/dm_visible=COALESCE\(\$1, dm_visible\)/);
    expect(route).toMatch(/typeof dm_visible === 'boolean' \? dm_visible : null/);
  });

  it('refuses empty text', () => {
    expect(route).toMatch(/!content\.trim\(\)/);
    expect(route).toMatch(/status\(400\)/);
  });

  it('stays scoped to the player\'s own character', () => {
    expect(route).toMatch(/character_id = \(SELECT id FROM pc_characters WHERE player_id = \$4\)/);
  });

  it('is wired from the hook through the sheet to the tab', () => {
    expect(hook).toMatch(/const editDmNote = useCallback\(async \(nid, content\)/);
    expect(hook).toMatch(/updateNote\(currentPlayerId, nid, \{ content \}\)/);
    expect(sheet.match(/editDmNote/g).length).toBeGreaterThanOrEqual(2);
    expect(tabs).toMatch(/actions\.editDmNote\(editing\.id/);
  });

  it('offers Edit to the DM only, with [[ suggestions', () => {
    const tab = tabs.slice(tabs.indexOf('export function DmNotesTab'));
    expect(tab).toMatch(/\{isDM && \(\s*<Modal open=\{!!editing\}/);
    expect(tab).toMatch(/<LinkingTextarea value=\{editing\?\.content/);
  });
});
