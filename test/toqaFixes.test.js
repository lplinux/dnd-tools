/**
 * Three things QA found broken, pinned so they stay fixed.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import path from 'path';

const root = path.join(__dirname, '..');
const read = (f) => readFileSync(path.join(root, f), 'utf8');

describe('saving an NPC stat block flips the row\'s ⚔', () => {
  it('Manage Campaigns hands NpcsTab the patchNpc it calls', () => {
    // NpcsTab calls actions.patchNpc?.() — optional, so a missing one failed
    // silently and the ⚔ stayed grey until a reload.
    const page = read('frontend/src/pages/ManageCampaigns/index.jsx');
    expect(page).toMatch(/actions=\{\{ addNpcs, editNpc, toggleNpcVisibility, deleteNpc, patchNpc, reloadNpcs \}\}/);
    expect(page).toMatch(/deleteNpc, patchNpc, reloadNpcs,\n/);
  });
});

describe('the NPC card shows its relationships', () => {
  const card = read('frontend/src/components/CrossLinkPopover.jsx');

  it('is placed again once they have loaded, and never runs off the screen', () => {
    expect(card).toMatch(/\}, \[view, anchor, rels, image, mentions\]\);/);
    expect(card).toMatch(/max-h-\[calc\(100vh-1\.75rem\)\]/);
  });

  it('a character\'s relative is a relationship too, withheld from players when DM-only', () => {
    const app = read('app.js');
    const at = app.indexOf("app.get('/api/campaigns/:campaignId/npcs/:npcId/relationships'");
    const route = app.slice(at, app.indexOf('\n});', at));
    expect(route).toMatch(/FROM pc_relationships pr/);
    expect(route).toMatch(/WHERE cp\.campaign_id = \$1 AND pr\.id = ANY/);
    expect(route).toMatch(/if \(!hit \|\| \(!isDM && hit\.is_dm_only\)\) continue;/);
    expect(card).toMatch(/relationship: '👪'/);
  });
});

describe('a dead NPC\'s ☠ on the Char Tree', () => {
  it('stays readable when the tree is zoomed out', () => {
    const tree = read('frontend/src/pages/ManageCampaigns/tabs/CharTreeTab.jsx');
    expect(tree).toMatch(/const br = Math\.max\(7, 5\.5 \* sc\);/);
    expect(tree).toMatch(/bold \$\{Math\.max\(10, Math\.round\(7 \* sc\)\)\}px sans-serif/);
  });
});

describe('a timeline event can be read in full, by anyone', () => {
  const canvas = read('frontend/src/pages/Timeline/TimelineCanvas.jsx');
  const page = read('frontend/src/pages/Timeline/index.jsx');

  it('the hover box is a six-line preview, not the whole description', () => {
    expect(canvas).toMatch(/className="td td-clamp">\{text\}/);
    expect(read('frontend/src/pages/Timeline/timeline.css')).toMatch(/-webkit-line-clamp: 6;/);
  });

  it('a click opens the event even where it cannot be edited', () => {
    const click = canvas.slice(canvas.indexOf('function onCircleClick'), canvas.indexOf('// ── Double-click'));
    expect(click).not.toMatch(/if \(readOnly\) return;/);
    expect(page).toMatch(/onEventClick=\{isCombined \? onReadEvent : onEventClick\}/);
    expect(page).toMatch(/openModal\('view-event', \{ \.\.\.ev, readOnly: true/);
  });
});

describe('the shared timeline page opens an event too', () => {
  it('a click opens the read-only dialog there as well', () => {
    const page = read('frontend/src/pages/TimelinePublic/index.jsx');
    expect(page).toMatch(/<TimelineCanvas ref=\{canvasRef\} tl=\{tl\} readOnly onEventClick=\{openEvent\} \/>/);
    expect(page).toMatch(/<ViewEventModal open=\{!!reading\}/);
    expect(read('frontend/src/pages/Timeline/Modals.jsx')).toMatch(/export function ViewEventModal\(/);
  });
});

describe('sticky section heads under the Manage Campaigns tab body', () => {
  it('Evolution and Sessions headings stick at -top-4, leaving no strip above them', () => {
    const read = (p) => readFileSync(path.join(__dirname, '..', 'frontend/src', p), 'utf8');
    for (const f of ['pages/Evolution/EvolutionPanel.jsx', 'pages/Sessions/SessionsPanel.jsx']) {
      const src = read(f);
      expect(src).toMatch(/sticky -top-4/);
      expect(src).not.toMatch(/sticky top-0/);
    }
  });
});

describe('a granted item reaches an open Inventory tab', () => {
  const read = (p) => readFileSync(path.join(__dirname, '..', 'frontend/src', p), 'utf8');
  it('refreshes on open, on focus/visibility and on an interval, only while visible', () => {
    const page = read('pages/PcSheet/index.jsx');
    expect(page).toMatch(/activeTab !== 'inventory'/);
    expect(page).toMatch(/setInterval\(refresh, 20000\)/);
    expect(page).toMatch(/addEventListener\('visibilitychange', refresh\)/);
    expect(page).toMatch(/visibilityState !== 'visible'/);
    expect(page).toMatch(/clearInterval\(timer\)/);
  });
  it('replaces only the items and coins, and never another character\'s', () => {
    const hook = read('hooks/usePcSheet.js');
    expect(hook).toMatch(/if \(playerRef\.current !== id\) return;/);
    expect(hook).toMatch(/coins_pp: char\.coins_pp/);
  });
});
