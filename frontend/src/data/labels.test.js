import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { groupLabels, toggleLabel, labelsOf, labelInGroup, matchesLabels, withHues, tagHue } from './labels';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const app = readFileSync(resolve(root, 'app.js'), 'utf8');
const backlog = readFileSync(resolve(root, 'frontend/src/pages/Sessions/BacklogPanel.jsx'), 'utf8');
const sessions = readFileSync(resolve(root, 'frontend/src/pages/Sessions/SessionsPanel.jsx'), 'utf8');

const L = [
  { id: 1, grp: 'Type', name: 'Quest' },
  { id: 2, grp: 'Type', name: 'Information' },
  { id: 3, grp: 'When', name: 'Anytime' },
  { id: 4, grp: null, name: 'big' },
  { id: 5, grp: null, name: 'small' },
];

describe('labels: pure rules', () => {
  it('splits groups (in first-seen order) from free tags', () => {
    const { groups, tags } = groupLabels(L);
    expect(groups.map((g) => g.name)).toEqual(['Type', 'When']);
    expect(groups[0].labels.map((l) => l.id)).toEqual([1, 2]);
    expect(tags.map((l) => l.id)).toEqual([4, 5]);
  });

  it('a group label replaces its group; clicking it again clears it', () => {
    expect(toggleLabel([1, 3], L[1], L)).toEqual([3, 2]);
    expect(toggleLabel([2, 3], L[1], L)).toEqual([3]);
  });

  it('tags toggle freely, any number of them', () => {
    expect(toggleLabel([4], L[4], L)).toEqual([4, 5]);
    expect(toggleLabel([4, 5], L[3], L)).toEqual([5]);
  });

  it('reads a card’s labels in list order and skips deleted ids', () => {
    expect(labelsOf({ labels: [4, 99, 1] }, L).map((l) => l.id)).toEqual([1, 4]);
    expect(labelInGroup({ labels: [4, 2] }, 'type', L)?.id).toBe(2);
    expect(labelInGroup({ labels: [4] }, 'Type', L)).toBeNull();
  });

  it('filters a root by its labels or its sub-cards’', () => {
    const card = { labels: [1], children: [{ labels: [4], children: [] }] };
    expect(matchesLabels(card, [1, 4])).toBe(true);
    expect(matchesLabels(card, [5])).toBe(false);
    expect(matchesLabels(card, [])).toBe(true);
  });
});

describe('labels: colours', () => {
  it('gives every group label its own hue, far from the one before', () => {
    const hues = withHues(L).filter((l) => l.grp).map((l) => l.hue);
    expect(new Set(hues).size).toBe(hues.length);
    for (let i = 1; i < hues.length; i++) {
      const d = Math.abs(hues[i] - hues[i - 1]);
      expect(Math.min(d, 360 - d)).toBeGreaterThan(90);
    }
  });

  it('gives a tag a steady colour from its name', () => {
    expect(tagHue('big')).toEqual(tagHue('BIG'));
    expect(tagHue('big').hue).not.toBe(tagHue('bag').hue);
    expect(withHues(L).find((l) => l.name === 'big').hue).toBe(tagHue('big').hue);
  });
});

describe('labels: server', () => {
  it('has a label table and a labels column on both card tables', () => {
    expect(app).toContain('CREATE TABLE IF NOT EXISTS campaign_labels');
    expect(app).toContain("ALTER TABLE campaign_pendings ADD COLUMN IF NOT EXISTS labels INTEGER[] NOT NULL DEFAULT '{}'");
    expect(app).toContain("ALTER TABLE campaign_session_items ADD COLUMN IF NOT EXISTS labels INTEGER[] NOT NULL DEFAULT '{}'");
  });

  it('size is tags in the starter set, not a group', () => {
    const starter = app.slice(app.indexOf('const LABEL_STARTER'), app.indexOf('];', app.indexOf('const LABEL_STARTER')));
    expect(starter).toContain("{ grp: null, names: ['small', 'big'] }");
    expect(starter).not.toMatch(/grp: 'Size'/);
  });

  it('a card keeps its labels moving to a session, back, and into the next session', () => {
    const toSession = app.slice(app.indexOf("/pendings/:itemId/to-session'"), app.indexOf("/to-pendings'"));
    expect(toSession).toMatch(/position, labels\)[\s\S]*?r\.labels \?\? \[\]/);
    const toBacklog = app.slice(app.indexOf("/to-pendings'"), app.indexOf('async function pendingsForExport'));
    expect(toBacklog).toMatch(/position, labels\)[\s\S]*?r\.labels \?\? \[\]/);
    const next = app.slice(app.indexOf("/generate-next'"), app.indexOf("/to-journal'"));
    expect(next).toContain('i.labels ?? []');
  });

  it('writes go through cleanLabels; a body without labels leaves them alone', () => {
    expect(app.match(/await cleanLabels\(pool, campaignId, labels\)/g)?.length).toBe(4);
    expect(app).toContain('labels = COALESCE($5::int[], labels)');
    expect(app).toContain('labels = COALESCE($7::int[], labels)');
  });

  it('deleting a label takes it off cards in both tables', () => {
    const strip = app.slice(app.indexOf('async function stripLabels'), app.indexOf('async function labelNamesById'));
    expect(strip).toContain("['campaign_pendings', 'campaign_session_items']");
  });

  it('files carry labels by name, and the bundle carries the list', () => {
    expect(app).toContain('version: 17');
    expect(app).toContain('labels: labelsList,');
    expect(app.match(/\.\.\.labelsOut\(i\.labels, names\)/g)?.length).toBe(2);
    expect(app.match(/await resolve\(raw\.labels\)/g)?.length).toBe(2);
  });
});

describe('labels: pages', () => {
  const card = readFileSync(resolve(root, 'frontend/src/pages/Sessions/ItemCard.jsx'), 'utf8');
  const chips = readFileSync(resolve(root, 'frontend/src/pages/Sessions/Labels.jsx'), 'utf8');

  it('chips sit on the title line, folding past five', () => {
    const title = card.slice(card.indexOf('<strong className={`flex-1'), card.indexOf('</strong>'));
    expect(title).toContain('<LabelChips item={item} labels={labels}');
    expect(chips).toContain('export const CHIPS_SHOWN = 5;');
    expect(chips).toContain('mine.slice(0, CHIPS_SHOWN)');
    expect(chips).toContain("{all ? 'show less' : `+${extra} more`}");
  });

  it('both card forms carry a label picker and send labels', () => {
    for (const src of [backlog, sessions]) {
      expect(src).toContain('<LabelPicker');
      expect(src).toMatch(/labels: item\.labels \?\? \[\]/);
    }
  });

  it('the backlog groups and filters, with dragging off while it does', () => {
    expect(backlog).toContain('canDrag={!sorting}');
    expect(backlog).toContain('No {shelf.name}');
    expect(backlog).toContain('backlog-view:${campaignId}');
  });
});
