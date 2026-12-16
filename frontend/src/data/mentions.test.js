/**
 * "Where is [[this]] written" — the server's matcher (lib/mentions.js) and the
 * renderer's resolver (data/crossLinks.js) must read a link the same way, or
 * a card counts mentions the prose does not show as links to it.
 */
import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { fold, parseToken, buildIndex, nameToHex, hexToName } from './crossLinks';
import { renderMd } from '@/components/ui/renderMarkdown';

const require = createRequire(import.meta.url);
const mentions = require('../../../lib/mentions.js');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

describe('server and client parse a link the same way', () => {
  const samples = [
    'Borgun', 'npc:Borgun', 'location:Waterdeep', 'loc:Waterdeep', 'place:Waterdeep',
    'Waterdeep|the city', 'spell:Frost Lash', 'creature:Ash Wight', 'Act II: The Road',
    '  Théa  ', 'a|b:c', 'NPC:Borgun',
  ];
  it.each(samples)('%s', (s) => {
    const server = mentions.parseLink(s);
    const client = parseToken(s);
    expect(server).toEqual(client);
  });

  it('fold matches', () => {
    for (const s of ['Théa', '  ÉLAN ', 'Iron Circle']) expect(mentions.fold(s)).toBe(fold(s));
  });
});

describe('findMention', () => {
  const { findMention } = mentions;

  it('finds a bare, a typed and a relabelled link', () => {
    expect(findMention('Met [[Borgun]] at dawn.', 'Borgun')).toBeTruthy();
    expect(findMention('Met [[npc:Borgun]].', 'Borgun', 'npc')).toBeTruthy();
    expect(findMention('Met [[Borgun|the smith]].', 'Borgun')).toBeTruthy();
  });

  it('ignores case and accents, but keeps a misspelling its own name', () => {
    expect(findMention('[[théa]] spoke', 'Thea')).toBeTruthy();
    expect(findMention('The [[Iron Cirlce]] struck', 'Iron Circle')).toBeNull();
    expect(findMention('The [[Iron Cirlce]] struck', 'Iron Cirlce')).toBeTruthy();
  });

  it('does not count plain text, only links', () => {
    expect(findMention('Borgun was there', 'Borgun')).toBeNull();
  });

  it('skips a link typed as another kind, but a bare one counts for any', () => {
    expect(findMention('[[location:Waterdeep]]', 'Waterdeep', 'npc')).toBeNull();
    expect(findMention('[[Waterdeep]]', 'Waterdeep', 'npc')).toBeTruthy();
  });

  it('shows the excerpt as prose, with links as their labels', () => {
    const ex = findMention('We met [[Borgun|the smith]] near [[Waterdeep]].', 'Borgun');
    expect(ex.text).toBe('We met the smith near Waterdeep.');
  });

  it('reports which field mentioned it', () => {
    const m = mentions.mentionRow([['title', 'Day one'], ['body', 'Saw [[Borgun]]']], 'Borgun');
    expect(m.field).toBe('body');
  });
});

describe('unresolved names (DM only)', () => {
  it('hex round-trips any name, and rejects anything that is not hex', () => {
    for (const n of ['Iron Circle', 'Théa', 'a"b<c>&d', '🐉']) expect(hexToName(nameToHex(n))).toBe(n);
    expect(nameToHex('a"<')).toMatch(/^[0-9a-f]+$/);
    expect(hexToName('zz')).toBe('');
    expect(hexToName('abc')).toBe('');
  });

  it('render as a dashed link only when the index allows mentions', () => {
    const dm = buildIndex({ mentions: true });
    const player = buildIndex({});
    expect(renderMd('[[Iron Circle]]', dm)).toContain(`class="xlink xlink-unresolved" data-xname="${nameToHex('Iron Circle')}"`);
    expect(renderMd('[[Iron Circle]]', player)).toContain('<span class="xlink-dead">Iron Circle</span>');
    expect(renderMd('[[Iron Circle]]', null)).not.toContain('xlink-unresolved');
  });

  it('never put the typed name into an attribute', () => {
    const html = renderMd('[[a" onmouseover="x|label]]', buildIndex({ mentions: true }));
    expect(html).not.toContain('onmouseover="x"');
    const attr = html.match(/data-xname="([^"]*)"/)[1];
    expect(attr).toMatch(/^[0-9a-f]+$/);
    expect(hexToName(attr)).toBe('a" onmouseover="x');
  });

  it('encode the name as typed, not as escaped', () => {
    const html = renderMd('[[Salt & Pepper]]', buildIndex({ mentions: true }));
    const attr = html.match(/data-xname="([^"]*)"/)[1];
    expect(hexToName(attr)).toBe('Salt & Pepper');
  });
});

describe('wiring', () => {
  const app = read('app.js');

  it('Search and Mentions read the same sources', () => {
    expect(app).toMatch(/async function campaignTextSources\(campaignId\)/);
    const search = app.slice(app.indexOf("app.get('/api/campaigns/:campaignId/search',"));
    expect(search.slice(0, 800)).toMatch(/await campaignTextSources\(campaignId\)/);
    const route = app.slice(app.indexOf("app.get('/api/campaigns/:campaignId/mentions'"));
    expect(route.slice(0, 1500)).toMatch(/await campaignTextSources\(campaignId\)/);
  });

  it('Mentions is DM only and leaves the thing itself out', () => {
    const route = app.slice(app.indexOf("app.get('/api/campaigns/:campaignId/mentions'")).slice(0, 1500);
    expect(route).toMatch(/requireRole\(\['dm', 'admin'\]\)/);
    expect(route).toMatch(/dmOwnsCampaign/);
    expect(route).toMatch(/x\.kind === selfSource && Number\(r\.id\) === selfId/);
  });

  it('link-targets tells only the DM to show mentions', () => {
    expect(app).toMatch(/mentions: isDM,/);
  });

  it('the card asks only when the index allows it, and reads mentions in place', () => {
    const pop = read('frontend/src/components/CrossLinkPopover.jsx');
    expect(pop).toMatch(/const canMention = !!links\?\.mentions && !!campaignId;/);
    expect(pop).toMatch(/Mentioned in \(\{mentions\.total\}\)/);
    expect(pop).toMatch(/<SearchResultDetail/);
  });

  it('every page passes an unresolved name through to its card', () => {
    const pages = [
      'pages/Journal/JournalPanel.jsx', 'pages/ManageCampaigns/tabs/LocationsTab.jsx',
      'pages/ManageCampaigns/tabs/NpcsTab.jsx', 'pages/PcSheet/tabs/CampaignLinksTab.jsx',
      'pages/PcSheet/tabs/DiaryTab.jsx', 'pages/Sessions/SessionsPanel.jsx',
      'pages/Evolution/EvolutionPanel.jsx', 'pages/PcSheet/tabs/index.jsx', 'pages/Diary/index.jsx',
    ];
    for (const p of pages) expect(read(`frontend/src/${p}`), p).toContain('targetFor({ kind, id, name })');
  });
});
