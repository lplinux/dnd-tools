/**
 * A card opened from a `[[link]]` keeps its own history: following a link in
 * it, reading a mention and following a link in that are steps with ← Back,
 * and the card stays where it first opened.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const pop = read('frontend/src/components/CrossLinkPopover.jsx');

describe('the card keeps its own history', () => {
  it('a new target while open is a step, not a replacement', () => {
    expect(pop).toMatch(/if \(!isOpen\.current\) \{\s*isOpen\.current = true;\s*setAnchor\(at \?\? null\);/);
    expect(pop).toMatch(/\[\.\.\.v, \{ type: 'card', target: opened \}\]/);
  });

  it('closing resets it', () => {
    expect(pop).toMatch(/if \(!opened\) \{ isOpen\.current = false; setViews\(\[\]\); return; \}/);
  });

  it('a mention is read inside the card, as a step', () => {
    expect(pop).toMatch(/type: 'read', hit: \{ kind: g\.kind, id: h\.id, field: h\.matched \}/);
    expect(pop).toMatch(/view\.type === 'read' \? \(/);
    expect(pop).not.toMatch(/<Modal/);
  });

  it('links inside a mention open cards, and Back returns', () => {
    expect(pop).toMatch(/onLink=\{onLinkClick\}/);
    expect(pop).toMatch(/onBack=\{back\}/);
    expect(pop).toMatch(/← \{prevName\}/);
    const detail = read('frontend/src/components/SearchResultDetail.jsx');
    expect(detail).toMatch(/if \(onLink\) \{ onLink\(\{ kind, id, name \}, e\); return; \}/);
  });

  it('stays where it first opened, and centres when there is no pointer', () => {
    expect(pop).toMatch(/setPos\(anchor\s*\? placeCard\(\{ x: anchor\.x, y: anchor\.y/);
    expect(pop).toMatch(/left: Math\.max\(14, \(vw - width\) \/ 2\)/);
  });
});

describe('where cards open from', () => {
  it('arriving from Search opens centred, not beside a pretend pointer', () => {
    expect(read('frontend/src/pages/ManageCampaigns/tabs/NpcsTab.jsx')).toMatch(/kind: 'npc' \}, at: null \}\)/);
    const loc = read('frontend/src/pages/ManageCampaigns/tabs/LocationsTab.jsx');
    expect(loc).toMatch(/openRead\(loc, null\)/);
    expect(loc).toMatch(/at: e \? \{ x: e\.clientX, y: e\.clientY \} : null/);
  });

  it('a key press opens beside the link, not in the corner', () => {
    const md = read('frontend/src/components/ui/Markdown.jsx');
    expect(md).toMatch(/const p = pointOf\(e, el\);/);
    expect(read('frontend/src/pages/PcSheet/tabs/CampaignLinksTab.jsx')).toMatch(/at: pointOf\(e\)/);
  });
});
