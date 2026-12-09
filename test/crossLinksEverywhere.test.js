/**
 * test/crossLinksEverywhere.test.js
 *
 * `[[Name]]` links in DM Notes, NPC and location text, and onward from inside
 * a link's own card; Markdown on the Character tab.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const TABS = read('frontend/src/pages/PcSheet/tabs/index.jsx');
const NPCS = read('frontend/src/pages/ManageCampaigns/tabs/NpcsTab.jsx');
const LOCS = read('frontend/src/pages/ManageCampaigns/tabs/LocationsTab.jsx');

describe('DM Notes link places and NPCs', () => {
  const tab = TABS.slice(TABS.indexOf('export function DmNotesTab'));
  it('the reader\'s own index, so a hidden NPC or place stays plain text for a player', () => {
    expect(tab).toMatch(/useCrossLinks\(campaignId\)/);
    expect(read('app.js')).toMatch(/WHERE campaign_id = \$1 \$\{isDM \? '' : 'AND is_public = true'\}/);
  });
  it('the add box suggests names; the cards and the Read more pop-up follow links', () => {
    expect(tab).toMatch(/<LinkingTextarea value=\{content\} onChange=\{setContent\} targets=\{targets\}/);
    expect(tab).toMatch(/<NoteBody content=\{note\.content\} links=\{index\} onLinkClick=\{openLink\} \/>/);
    expect((TABS.match(/<Markdown links=\{links\} onLinkClick=\{onLinkClick\}/g) ?? []).length).toBe(2);
    expect(tab).toMatch(/<CrossLinkPopover[\s\S]*links=\{index\}/);
  });
  it('the sheet hands the tab its campaign', () => {
    expect(read('frontend/src/pages/PcSheet/index.jsx'))
      .toMatch(/<DmNotesTab notes=\{dmNotes\} isDM=\{isDM\} campaignId=\{currentCampaignId\}/);
  });
});

describe('NPC and location text link places and NPCs', () => {
  it('every NPC text box suggests names', () => {
    for (const k of ['description', 'public_info', 'private_info'])
      expect(NPCS).toMatch(new RegExp(`<LinkingTextarea value=\\{form\\.${k}\\} onChange=\\{setText\\('${k}'\\)\\} targets=\\{linkTargets\\}`));
    expect(NPCS).not.toMatch(/<textarea value=\{form\.(description|public_info|private_info)\}/);
  });
  it('the location description suggests names', () => {
    expect(LOCS).toMatch(/<LinkingTextarea value=\{editForm\.description\} targets=\{linkTargets\}/);
  });
  it('an own-kind link opens the full row (private notes included), anything else the index', () => {
    expect(NPCS).toMatch(/kind === 'npc' \? npcs\.find/);
    expect(LOCS).toMatch(/kind === 'location' \? locations\.find/);
  });
});

describe('a card links onward', () => {
  const POP = read('frontend/src/components/CrossLinkPopover.jsx');
  it('its description, public and private text follow links when given an index', () => {
    expect((POP.match(/<Markdown links=\{links\} onLinkClick=\{onLinkClick\}>\{target\.(description|public_info|private_info)\}/g) ?? []).length).toBe(3);
  });
  it.each([
    'frontend/src/pages/Journal/JournalPanel.jsx',
    'frontend/src/pages/PcSheet/tabs/DiaryTab.jsx',
    'frontend/src/pages/PcSheet/tabs/CampaignLinksTab.jsx',
    'frontend/src/pages/PcSheet/tabs/index.jsx',
    'frontend/src/pages/Sessions/SessionsPanel.jsx',
    'frontend/src/pages/Evolution/EvolutionPanel.jsx',
    'frontend/src/pages/Diary/index.jsx',
    'frontend/src/pages/ManageCampaigns/tabs/NpcsTab.jsx',
    'frontend/src/pages/ManageCampaigns/tabs/LocationsTab.jsx',
  ])('%s passes its index to the card', (f) => {
    const s = read(f);
    const pop = s.slice(s.indexOf('<CrossLinkPopover'), s.indexOf('/>', s.indexOf('<CrossLinkPopover')));
    expect(pop).toMatch(/links=\{(index|linkIndex)\}/);
    expect(pop).toMatch(/onLinkClick=\{openLink\}/);
  });
});

describe('Character tab: Markdown, no autocomplete', () => {
  const tab = TABS.slice(TABS.indexOf('export function CharacterTab'), TABS.indexOf('export function StatsTab'));
  it('story, traits, flaws and goals read as Markdown and edit as text', () => {
    for (const k of ['story', 'traits', 'flaws', 'goals'])
      expect(tab).toMatch(new RegExp(`<MarkdownField entry="field:${k}" value=\\{form\\.${k}\\}`));
    expect(tab).not.toMatch(/LinkingTextarea/);
  });
  it('an empty field is the textarea, and a click on a link does not open the editor', () => {
    const f = TABS.slice(TABS.indexOf('function MarkdownField'), TABS.indexOf('export function CharacterTab'));
    expect(f).toMatch(/if \(editing \|\| !String\(value \?\? ''\)\.trim\(\)\)/);
    expect(f).toMatch(/onFocus=\{\(\) => setEditing\(true\)\} onBlur=\{\(\) => setEditing\(false\)\}/);
    expect(f).toMatch(/if \(e\.target\.closest\?\.\('a'\)\) return;/);
  });
  it('print and search render them as Markdown too', () => {
    expect(read('frontend/src/pages/PcSheet/index.jsx')).toMatch(/<Markdown className="pc-print-text">\{children\}<\/Markdown>/);
  });
});
