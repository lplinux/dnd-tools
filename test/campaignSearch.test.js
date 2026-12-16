/**
 * test/campaignSearch.test.js
 *
 * Campaign-wide search reads things a player must never see: DM-only journal
 * entries, unpublished diary drafts, `private_info`, hidden locations, every
 * NPC, and the DM's own notes. Rather than teach one query seven different
 * withholding rules, the route is closed to players outright — so the single
 * most important property is that it stays closed.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(path.join(root, 'app.js'), 'utf8');
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

const reg = source.indexOf("app.get('/api/campaigns/:campaignId/search'");
// The route, then the sources it reads — campaignTextSources, shared with the
// Mentions route. Appended AFTER the route, so "the guard comes before the
// read" below is about the route calling it, not about where it is defined.
const srcAt = source.indexOf('async function campaignTextSources(');
const body = strip(source.slice(reg, source.indexOf('\n});', reg)))
  + '\n' + strip(source.slice(srcAt, source.indexOf('\n}\n', srcAt)));
const decl = source.slice(reg, source.indexOf('\n', reg));

describe('who may search', () => {
  it('is DM-only at the middleware, not merely in the handler', () => {
    expect(decl).toMatch(/requireRole\(\['dm', 'admin'\]\)/);
  });

  it('also checks they own THIS campaign', () => {
    // requireRole answers "a DM somewhere", not "the DM of this campaign".
    expect(body).toMatch(/dmOwnsCampaign\(campaignId, req\.session\.userId, req\.session\.role\)/);
    expect(body).toMatch(/403/);
  });

  it('checks ownership before reading anything', () => {
    const guard = body.indexOf('dmOwnsCampaign');
    const read = body.indexOf('await campaignTextSources(');
    expect(guard).toBeLessThan(read);
  });
});

describe('every source is scoped to the campaign', () => {
  const queries = [...body.matchAll(/q\(\s*`?'?([\s\S]*?)`?\)\s*,/g)].map((m) => m[1]);

  it('found the source queries', () => {
    expect(queries.length).toBeGreaterThanOrEqual(8);
  });

  it('none reads a table without a campaign filter', () => {
    // A missing WHERE here would search every campaign on the server — and the
    // caller is a DM, so nothing downstream would refuse the rows.
    for (const sql of queries) {
      if (!/SELECT/i.test(sql)) continue;
      expect(sql.replace(/\s+/g, ' '), `unscoped query: ${sql.slice(0, 60)}`)
        .toMatch(/campaign_id = \$1/);
    }
  });

  it('searches the items in play, not the DM’s whole library', () => {
    // item_cards is keyed to a USER. Joining through inventory_items is what
    // makes "items" mean "in this campaign" rather than "everything I own".
    expect(body).toMatch(/FROM inventory_items inv/);
    expect(body).toMatch(/JOIN item_cards ic ON ic\.id = inv\.item_card_id/);
    expect(body).not.toMatch(/FROM item_cards\s+WHERE/);
  });
});

describe('matching', () => {
  const fold = strip(source.slice(
    source.indexOf('const searchFold'), source.indexOf('const SEARCH_ROW_CAP'),
  ));

  it('folds accents, which is why matching is in Node and not SQL', () => {
    // ILIKE '%thea%' does not find "Théa", and unaccent is a CREATE EXTENSION
    // this app cannot assume it may run.
    expect(fold).toMatch(/normalize\('NFD'\)/);
    expect(fold).toMatch(/\[\\u0300-\\u036f\]/);
    expect(fold).toMatch(/toLowerCase\(\)/);
    expect(body).not.toMatch(/ILIKE/i);
  });

  it('stays identical to the frontend’s fold', () => {
    // Two searches that disagree are worse than one that is merely imperfect.
    const client = readFileSync(
      path.join(root, 'frontend', 'src', 'pages', 'Diary', 'searchEntries.js'), 'utf8');
    const normalise = (t) => t
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
      .replace(/\s+/g, '').replace(/'/g, '"');
    for (const step of ['normalize("NFD")', 'replace(/[\\u0300-\\u036f]/g,"")', 'toLowerCase()']) {
      expect(normalise(fold), `server fold is missing ${step}`).toContain(step);
      expect(normalise(client), `client fold is missing ${step}`).toContain(step);
    }
  });

  it('requires every term, anywhere in the row', () => {
    const fn = strip(source.slice(
      source.indexOf('function searchRow'), source.indexOf("app.get('/api/campaigns/:campaignId/search'")));
    expect(fn).toMatch(/for \(const t of terms\)/);
    expect(fn).toMatch(/if \(!folded\.some\(\(f\) => f\.includes\(t\)\)\) return null;/);
  });

  it('reads HTML fields as text, so a search for "span" finds nothing', () => {
    expect(body).toMatch(/searchPlain\(r\.abilities\)/);
  });
});

describe('the excerpt', () => {
  const fn = strip(source.slice(
    source.indexOf('function searchExcerpt'), source.indexOf('function searchRow')));

  it('returns plain text and an offset, never markup', () => {
    // The client marks the match by slicing into React nodes. Emitting <mark>
    // here would put a DM's prose into HTML something has to trust.
    expect(fn).toMatch(/text:/);
    expect(fn).toMatch(/at:/);
    expect(fn).not.toMatch(/<mark|<b>|innerHTML/);
  });
});

describe('bounds', () => {
  it('caps the rows read per source and the hits per group', () => {
    expect(source).toMatch(/const SEARCH_ROW_CAP = \d+/);
    expect(source).toMatch(/const SEARCH_GROUP_CAP = \d+/);
    expect(body).toMatch(/LIMIT \$\{SEARCH_ROW_CAP\}/);
    expect(body).toMatch(/hits\.length >= SEARCH_GROUP_CAP/);
  });

  it('refuses a one-character query rather than reading the campaign for it', () => {
    expect(body).toMatch(/raw\.length < SEARCH_MIN_QUERY/);
    const guard = body.indexOf('SEARCH_MIN_QUERY');
    expect(guard).toBeLessThan(body.indexOf('await campaignTextSources('));
  });
});

/**
 * The detail route — one result in full, read inside the search.
 *
 * It takes a kind and an id straight from the client, so every lookup is
 * scoped by campaign as well as by id: a valid id belonging to another DM's
 * campaign must return nothing rather than that DM's note.
 */
describe('the detail route', () => {
  const dreg = source.indexOf("app.get('/api/campaigns/:campaignId/search/:kind/:id'");
  const dbody = strip(source.slice(dreg, source.indexOf('\n});', dreg)));
  const ddecl = source.slice(dreg, source.indexOf('\n', dreg));

  it('exists and is DM-only', () => {
    expect(dreg).toBeGreaterThan(-1);
    expect(ddecl).toMatch(/requireRole\(\['dm', 'admin'\]\)/);
  });

  it('re-checks campaign ownership rather than trusting the list', () => {
    // Reachable directly; the id came from a browser either way.
    expect(dbody).toMatch(/dmOwnsCampaign\(campaignId, req\.session\.userId, req\.session\.role\)/);
  });

  it('scopes every lookup by campaign AND id', () => {
    // $1 is the campaign, $2 the row. A query keyed on the id alone would hand
    // over another campaign's row to a DM who guessed a number.
    const queries = [...dbody.matchAll(/one\(\s*`([\s\S]*?)`\s*\)/g)].map((m) => m[1])
      .concat([...dbody.matchAll(/one\('([^']+)'\)/g)].map((m) => m[1]));
    expect(queries.length).toBeGreaterThanOrEqual(9);
    for (const sql of queries) {
      const flat = sql.replace(/\s+/g, ' ');
      expect(flat, `not campaign-scoped: ${flat.slice(0, 50)}`).toMatch(/\$1/);
      expect(flat, `not id-scoped: ${flat.slice(0, 50)}`).toMatch(/\$2/);
    }
  });

  it('covers every kind the list can produce', () => {
    // A kind in the list with no case here is a result that cannot be opened.
    const listed = [...body.matchAll(/src\('([a-z-]+)'/g)].map((m) => m[1]);
    const handled = [...dbody.matchAll(/case '([a-z-]+)':/g)].map((m) => m[1]);
    expect(listed.length).toBe(15);
    expect([...listed].sort()).toEqual([...handled].sort());
  });

  it('refuses an unknown kind rather than falling through', () => {
    expect(dbody).toMatch(/default:/);
    expect(dbody).toMatch(/Unknown result type/);
  });

  it('names the format of every body it returns', () => {
    // markdown, html and text are rendered three different ways; a body sent
    // without its format would be guessed at, and a DM note containing * is
    // not emphasis.
    for (const f of ["bodyFormat: 'markdown'", "bodyFormat: 'text'", "bodyFormat: 'html'"]) {
      expect(dbody).toContain(f);
    }
  });

  it('only ever calls an item\u2019s abilities html', () => {
    // That is the one field the card editor produces as markup, and the only
    // one sanitizeAbilities has cleaned.
    const htmlCase = dbody.slice(dbody.indexOf("case 'item':"));
    expect(htmlCase).toMatch(/bodyFormat: 'html'/);
    const others = dbody.slice(0, dbody.indexOf("case 'item':"));
    expect(others).not.toMatch(/bodyFormat: 'html'/);
  });
});

describe('session prep and the backlog are searched', () => {
  // The DM's own planning is most of what a DM goes looking for, and it was
  // the one thing the search did not read.
  it('every session card, newest session first, and every backlog card', () => {
    expect(body).toMatch(/FROM campaign_session_items i\s+JOIN campaign_sessions s ON s\.id = i\.session_id\s+WHERE i\.campaign_id = \$1\s+ORDER BY s\.session_no DESC/);
    expect(body).toMatch(/FROM campaign_pendings WHERE campaign_id = \$1/);
    expect(body).toMatch(/src\('session', 'Session prep', collapseCopies\(cards\.rows\)/);
    expect(body).toMatch(/src\('backlog', 'Campaign backlog', backlog\.rows/);
  });

  it('a result opens, scoped by campaign like every other kind', () => {
    const at = source.indexOf("app.get('/api/campaigns/:campaignId/search/:kind/:id'");
    const detail = source.slice(at, source.indexOf('\n});', at));
    expect(detail).toMatch(/case 'session':[\s\S]*?WHERE i\.campaign_id = \$1 AND i\.id = \$2/);
    expect(detail).toMatch(/case 'backlog':[\s\S]*?WHERE b\.campaign_id = \$1 AND b\.id = \$2/);
  });

  it('the page has an icon for each', () => {
    for (const f of ['frontend/src/components/SearchResultDetail.jsx', 'frontend/src/pages/ManageCampaigns/tabs/SearchTab.jsx']) {
      expect(readFileSync(path.join(root, f), 'utf8')).toMatch(/session: '🗓', backlog: '📌'/);
    }
  });
});

describe('Evolution and Char Tree connections are searched', () => {
  it('every Evolution card, the party\'s too, and every connection by either end', () => {
    expect(body).toMatch(/FROM character_paths p\s+LEFT JOIN campaign_players cp ON cp\.id = p\.player_id\s+WHERE p\.campaign_id = \$1/);
    expect(body).toMatch(/FROM character_relationships r\s+WHERE r\.campaign_id = \$1/);
    expect(body).toMatch(/src\('evolution', 'Evolution', paths\.rows/);
    expect(body).toMatch(/src\('connection', 'Char Tree connections', links\.rows,\s+\(r\) => \[\['label', r\.label\], \['notes', r\.notes\], \['from', r\.from_name\], \['to', r\.to_name\]\]/);
  });

  it('a connection end is looked up by its own type, never across campaigns by id alone', () => {
    const at = source.indexOf('const connectionEnd');
    const fn = source.slice(at, source.indexOf('END`;', at));
    for (const t of ['npc', 'player', 'relationship']) expect(fn).toMatch(new RegExp(`WHEN '${t}' THEN`));
  });

  it('a result opens, scoped by campaign like every other kind', () => {
    const at = source.indexOf("app.get('/api/campaigns/:campaignId/search/:kind/:id'");
    const detail = source.slice(at, source.indexOf('\n});', at));
    expect(detail).toMatch(/case 'evolution':[\s\S]*?WHERE p\.campaign_id = \$1 AND p\.id = \$2/);
    expect(detail).toMatch(/case 'connection':[\s\S]*?WHERE r\.campaign_id = \$1 AND r\.id = \$2/);
  });

  it('the page has an icon for each', () => {
    for (const f of ['frontend/src/components/SearchResultDetail.jsx', 'frontend/src/pages/ManageCampaigns/tabs/SearchTab.jsx']) {
      expect(readFileSync(path.join(root, f), 'utf8')).toMatch(/evolution: '🌱', connection: '🔗'/);
    }
  });
});

describe('"Open in the module" reaches the tab, not Search', () => {
  // Search lives in Manage Campaigns: a bare /manage-campaigns changed
  // nothing and left the DM looking at the search they came from.
  it('every Manage Campaigns link names a tab that exists', () => {
    const at = source.indexOf('const MODULE = {');
    const map = source.slice(at, source.indexOf('};', at));
    expect(map).not.toMatch(/'\/manage-campaigns'/);
    const tabs = readFileSync(path.join(root, 'frontend/src/pages/ManageCampaigns/constants.js'), 'utf8');
    for (const [, tab] of map.matchAll(/\/manage-campaigns\?tab=([a-z]+)/g)) {
      expect(tabs, `no tab '${tab}'`).toMatch(new RegExp(`id: '${tab}'`));
    }
  });

  it('a session card opens on its own session', () => {
    expect(source).toMatch(/link = `\/manage-campaigns\?tab=sessions&session=\$\{r\.session_id\}&focus=/);
    const page = readFileSync(path.join(root, 'frontend/src/pages/ManageCampaigns/index.jsx'), 'utf8');
    expect(page).toMatch(/useArrival\(true, \(\{ tab, \.\.\.rest \}\) =>/);
    expect(page).toMatch(/initialSessionId=\{focusSession\}/);
    const panel = readFileSync(path.join(root, 'frontend/src/pages/Sessions/SessionsPanel.jsx'), 'utf8');
    expect(panel).toMatch(/useState\(initialSessionId\)/);
  });
});

describe('"Open in the module" opens the entry, not just the module', () => {
  // Each module opened on its own default — another campaign, the first
  // character — so the link has to say which campaign and which entry.
  const at = source.indexOf("app.get('/api/campaigns/:campaignId/search/:kind/:id'");
  const detail = source.slice(at, source.indexOf('\n});', at));
  const caseOf = (k) => {
    const i = detail.indexOf(`case '${k}':`);
    const next = detail.slice(i + 1).search(/\n {6}(case '|default:)/);
    return detail.slice(i, i + 1 + next);
  };

  it.each([
    ['diary', /link = `\/diary\?campaign=\$\{C\}&tab=campaign&focus=/],
    ['player-diary', /link = `\/diary\?campaign=\$\{C\}&tab=player&focus=/],
    ['location', /link = `\/manage-campaigns\?tab=locations&focus=/],
    ['npc', /link = `\/manage-campaigns\?tab=npcs&focus=/],
    ['event', /link = `\/timeline\?campaign=\$\{C\}&player=\$\{r\.player_id\}[^`]*&event=/],
    ['dm-note', /link = `\/pc-sheet\?campaign=\$\{C\}&player=\$\{r\.player_id\}&tab=dmnotes&focus=/],
    ['item', /link = `\/item-cards\?card=/],
    ['homebrew', /link = `\/homebrew\?kind=/],
    ['evolution', /link = `\/manage-campaigns\?tab=evolution&who=[^`]*&focus=/],
    ['journal', /link = `\/manage-campaigns\?tab=journal&focus=/],
    ['backlog', /link = `\/manage-campaigns\?tab=sessions&backlog=/],
  ])('%s links to its entry', (kind, re) => {
    expect(caseOf(kind)).toMatch(re);
  });

  it('a character opens its own sheet', () => {
    // 'character' falls through nothing: its case is keyed by player_id.
    expect(detail).toMatch(/link = `\/pc-sheet\?campaign=\$\{C\}&player=\$\{Number\(id\)\}&tab=character`/);
  });

  it('the link wins over the module default and over the body', () => {
    expect(detail).toMatch(/res\.json\(\{ kind, id: Number\(id\), \.\.\.r, path: link \?\? MODULE\[kind\] \?\? '\/' \}\)/);
  });

  it('every module that is linked to reads the link', () => {
    for (const f of ['pages/PcSheet/index.jsx', 'pages/Diary/index.jsx', 'pages/Homebrew/index.jsx',
      'pages/ItemCards/index.jsx', 'pages/ManageCampaigns/index.jsx']) {
      expect(readFileSync(path.join(root, 'frontend/src', f), 'utf8'), f).toMatch(/useArrival\(/);
    }
    const tl = readFileSync(path.join(root, 'frontend/src/pages/Timeline/index.jsx'), 'utf8');
    expect(tl).toMatch(/searchParams\.get\('world'\) === '1' \? `dm_world_/);
  });
});

describe('"Open in the module" lands ON the entry', () => {
  // Reaching the tab was not enough: sections and groups start folded, so
  // the entry was there but hidden. Each list marks its entries and unfolds
  // what hides the linked one before it is scrolled to.
  const fe = (f) => readFileSync(path.join(root, 'frontend/src', f), 'utf8');

  it.each([
    ['pages/Sessions/ItemCard.jsx', /data-entry=\{`\$\{entryKind\}:\$\{item\.id\}`\}/],
    ['pages/Evolution/PathCard.jsx', /data-entry=\{`evolution:\$\{item\.id\}`\}/],
    ['pages/Diary/EntryList.jsx', /data-entry=\{entryKind \? `\$\{entryKind\}:\$\{e\.id\}` : undefined\}/],
    ['pages/PcSheet/tabs/index.jsx', /data-entry=\{`dm-note:\$\{note\.id\}`\}/],
  ])('%s marks its entries', (f, re) => { expect(fe(f)).toMatch(re); });

  it('Sessions opens the card\'s section and every card above it', () => {
    const p = fe('pages/Sessions/SessionsPanel.jsx');
    expect(p).toMatch(/setOpenSections\(\(prev\) => new Set\(prev\)\.add\(root\?\.section \?\? item\.section\)\)/);
    expect(p).toMatch(/flashEntry\(`session:\$\{item\.id\}`\)/);
  });

  it('the backlog opens the shelf, and the archive when the card is there', () => {
    const p = fe('pages/Sessions/BacklogPanel.jsx');
    expect(p).toMatch(/setOpen\(true\);/);
    expect(p).toMatch(/setShowSpent\(true\)/);
    expect(p).toMatch(/entryKind="backlog"/);
  });

  it('Evolution opens the card\'s column', () => {
    expect(fe('pages/Evolution/EvolutionPanel.jsx')).toMatch(/setOpenGroups\(\(prev\) => new Set\(prev\)\.add\(item\.category\)\)/);
  });

  it('a character opens on the tab holding the matched field', () => {
    const p = fe('pages/PcSheet/index.jsx');
    expect(p).toMatch(/public_info: 'public', private_info: 'private'/);
    expect(p).toMatch(/const tab = FIELD_TAB\[field\] \?\? linked;/);
    expect(fe('components/SearchResultDetail.jsx')).toMatch(/navigate\(withField\(data\.path, target\.field\)\)/);
    expect(fe('pages/ManageCampaigns/tabs/SearchTab.jsx')).toMatch(/field: h\.matched/);
  });

  it('the Timeline opens the event once its timeline is drawn', () => {
    const p = fe('pages/Timeline/index.jsx');
    expect(p).toMatch(/searchParams\.get\('event'\)/);
    expect(p).toMatch(/openModal\('view-event', ev\)/);
  });
});
