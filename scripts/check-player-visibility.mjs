#!/usr/bin/env node
/**
 * scripts/check-player-visibility.mjs
 *
 * Asks the API, AS A PLAYER, for everything a player must not get, and says
 * which answers were right. READ-ONLY: it sends GET requests and nothing else,
 * so it is safe to point at a live server.
 *
 *   PLAYER_TOKEN=…  CAMPAIGN=<id or name>  node scripts/check-player-visibility.mjs
 *
 * Environment:
 *   PLAYER_TOKEN  required — an API token created by the player (Account → Tokens).
 *   CAMPAIGN      required — the campaign's id, or its name (any case).
 *   DM_TOKEN      optional, strongly recommended — the campaign DM's token. With
 *                 it the script looks up what IS hidden (NPCs, locations, journal
 *                 entries, events, notes, relationships, other players' seats and
 *                 timelines) and checks that none of it reaches the player.
 *                 Without it only the outright refusals and field checks run.
 *   CHARACTER     optional — which of the player's characters to test as, by name,
 *                 when the player has more than one seat. Default: the first.
 *   OTHER_SEAT    optional — another player's seat id, when there is no DM_TOKEN.
 *   BASE          optional — default http://localhost:3080.
 *   VERBOSE=1     optional — print the passing checks too.
 *
 * Exit code 0 when every check passed, 1 otherwise.
 *
 * Writes are deliberately not exercised: a broken guard on a write route would
 * change data. Test those by hand against a scratch campaign.
 */

const BASE = (process.env.BASE || 'http://localhost:3080').replace(/\/$/, '');
const { PLAYER_TOKEN, DM_TOKEN, CAMPAIGN, CHARACTER, OTHER_SEAT, VERBOSE } = process.env;

if (!PLAYER_TOKEN || !CAMPAIGN) {
  console.error('Set PLAYER_TOKEN and CAMPAIGN (and preferably DM_TOKEN). See the header of this file.');
  process.exit(2);
}

// ── HTTP ─────────────────────────────────────────────────────────────────────

async function get(path, token) {
  const res = await fetch(BASE + path, { headers: { Authorization: `Bearer ${token}` } });
  let body = null;
  const text = await res.text();
  try { body = JSON.parse(text); } catch { body = text; }
  return { status: res.status, body };
}
const asPlayer = (p) => get(p, PLAYER_TOKEN);
const asDm = (p) => (DM_TOKEN ? get(p, DM_TOKEN) : Promise.resolve(null));
const rows = (r) => (r && r.status === 200 && Array.isArray(r.body) ? r.body : []);
// /api/pc/:id/relationships answers { relationships, cross_connections }.
const relRows = (r) => (r && r.status === 200 ? r.body?.relationships ?? [] : []);
const crossRows = (r) => (r && r.status === 200 ? r.body?.cross_connections ?? [] : []);

// ── Reporting ────────────────────────────────────────────────────────────────

let passed = 0;
const failures = [];
const skipped = [];
function check(name, ok, detail = '') {
  if (ok) { passed++; if (VERBOSE) console.log(`  ✓ ${name}`); }
  else { failures.push(name); console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`); }
}
const skip = (name, why) => { skipped.push(name); if (VERBOSE) console.log(`  – ${name} (skipped: ${why})`); };
const section = (t) => console.log(`\n${t}`);

/** Every key anywhere in a JSON value. */
function keysIn(v, out = new Set()) {
  if (Array.isArray(v)) v.forEach((x) => keysIn(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { out.add(k); keysIn(x, out); }
  return out;
}
/** Every string value anywhere in a JSON value. */
function stringsIn(v, out = new Set()) {
  if (Array.isArray(v)) v.forEach((x) => stringsIn(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => stringsIn(x, out));
  else if (typeof v === 'string') out.add(v);
  return out;
}
const ids = (list) => new Set(list.map((x) => Number(x.id)));
const leaked = (playerRows, hiddenIds) => playerRows.filter((r) => hiddenIds.has(Number(r.id))).map((r) => r.id);

// ── Setup ────────────────────────────────────────────────────────────────────

async function resolveCampaign() {
  if (/^\d+$/.test(CAMPAIGN)) return Number(CAMPAIGN);
  const r = await asPlayer('/api/campaigns');
  if (r.status !== 200) throw new Error(`GET /api/campaigns as player → ${r.status}. Is the token valid?`);
  const hit = r.body.find((c) => String(c.name).toLowerCase() === CAMPAIGN.toLowerCase());
  if (!hit) throw new Error(`The player is not in a campaign named "${CAMPAIGN}". Theirs: ${r.body.map((c) => c.name).join(', ') || 'none'}`);
  return Number(hit.id);
}

async function main() {
  const C = await resolveCampaign();
  console.log(`Server ${BASE} · campaign ${C}${DM_TOKEN ? ' · with DM token' : ' · no DM token (hidden-data checks skipped)'}`);

  // The player's own seats. The route itself is under test: it must list only them.
  const mine = await asPlayer(`/api/campaigns/${C}/players`);
  if (mine.status !== 200) throw new Error(`GET /api/campaigns/${C}/players as player → ${mine.status}`);
  const seats = mine.body;
  if (!seats.length) throw new Error('The player has no seat in this campaign.');

  // Character names live on the sheet, not the seat.
  const named = await Promise.all(seats.map(async (s) => {
    const pc = await asPlayer(`/api/pc/${s.id}`);
    return { seat: s, name: (pc.status === 200 && pc.body?.name) || s.player_name };
  }));
  const me = CHARACTER
    ? named.find((n) => String(n.name).toLowerCase() === CHARACTER.toLowerCase())
    : named[0];
  if (!me) throw new Error(`No seat with a character named "${CHARACTER}". Seats: ${named.map((n) => n.name).join(', ')}`);
  const P = Number(me.seat.id);
  const mySeatIds = new Set(seats.map((s) => Number(s.id)));
  console.log(`Testing as ${me.seat.username ?? 'the player'} playing ${me.name} (seat ${P})`);

  // ── What the DM knows is hidden ────────────────────────────────────────────
  const dm = {};
  if (DM_TOKEN) {
    const [players, npcs, locs, journal, party, allTl, notes, rels] = await Promise.all([
      asDm(`/api/campaigns/${C}/players`), asDm(`/api/campaigns/${C}/npcs`),
      asDm(`/api/campaigns/${C}/locations`), asDm(`/api/campaigns/${C}/journal`),
      asDm(`/api/timeline-party/${C}`), asDm(`/api/player-timelines/${C}/all`),
      asDm(`/api/pc/${P}/dm-notes`), asDm(`/api/pc/${P}/relationships`),
    ]);
    if (players.status !== 200) throw new Error(`DM_TOKEN cannot read campaign ${C} (${players.status}). Is it this campaign's DM?`);
    dm.otherSeats = rows(players).filter((s) => !mySeatIds.has(Number(s.id))).map((s) => Number(s.id));
    dm.npcs = rows(npcs);
    dm.hiddenNpcs = dm.npcs.filter((n) => !n.is_public);
    dm.publicNpcs = dm.npcs.filter((n) => n.is_public);
    dm.hiddenLocs = rows(locs).filter((l) => l.is_public === false);
    dm.hiddenLocIds = ids(dm.hiddenLocs);
    dm.dmOnlyJournal = rows(journal).filter((j) => j.dm_only);
    dm.hiddenParty = rows(party).filter((e) => e.visible_to_players === false);
    dm.otherTimelines = [...new Set(rows(allTl)
      .filter((t) => t.timeline_id != null && !mySeatIds.has(Number(t.player_id)))
      .map((t) => Number(t.timeline_id)))];
    dm.hiddenNotes = rows(notes).filter((n) => n.dm_visible === false);
    dm.hiddenRels = relRows(rels).filter((r) => r.is_dm_only);
    console.log(`DM view: ${dm.hiddenNpcs.length} hidden NPCs, ${dm.hiddenLocs.length} hidden locations, `
      + `${dm.dmOnlyJournal.length} DM-only journal entries, ${dm.hiddenParty.length} hidden party events, `
      + `${dm.otherSeats.length} other seats, ${dm.otherTimelines.length} other timelines, `
      + `${dm.hiddenNotes.length} hidden notes and ${dm.hiddenRels.length} DM-only relationships on this sheet`);
  }
  const O = dm.otherSeats?.[0] ?? (OTHER_SEAT ? Number(OTHER_SEAT) : null);
  const N = dm.hiddenNpcs?.[0]?.id ?? null;

  // ── 1. Refused outright ────────────────────────────────────────────────────
  section('1. Refused outright (expect 403)');
  // Ids after a role gate do not matter — the gate runs first — so 1 stands in.
  const refused = [
    `/api/campaigns/${C}/search?q=ab`, `/api/campaigns/${C}/search/npc/1`,
    `/api/campaigns/${C}/sessions`, `/api/campaigns/${C}/sessions/1`,
    `/api/campaigns/${C}/sessions/1/upcoming`, `/api/campaigns/${C}/sessions/export`,
    `/api/campaigns/${C}/pendings`, `/api/campaigns/${C}/paths`, `/api/campaigns/${C}/char-tree`,
    `/api/campaigns/${C}/npcs/${N ?? 1}/sheet`, `/api/campaigns/${C}/timelines`,
    `/api/campaigns/${C}/surveys`, `/api/campaigns/${C}/surveys/1`, `/api/campaigns/${C}/surveys/1/results`,
    `/api/campaigns/${C}/invites`, `/api/campaigns/${C}/public-token`, `/api/campaigns/${C}/export`,
    '/api/campaign-export-parts', '/api/campaigns/trash',
    `/api/campaign-diary/${C}`, `/api/campaign-diary/${C}/export`,
    `/api/campaign-diary/${C}/roster`, `/api/campaign-diary/${C}/share`,
    `/api/player-diary/${C}/all`, `/api/player-timelines/${C}/all`,
    `/api/campaigns/${C}/journey-maps`, '/api/journey-maps/1/image', '/api/journey-maps/1/locations',
    '/api/journey-maps/1/distances', '/api/journey-maps/1/paths',
    '/api/homebrew', '/api/homebrew/export', '/api/pdfs',
  ];
  for (const p of refused) {
    const r = await asPlayer(p);
    check(`GET ${p} → 403`, r.status === 403, `got ${r.status}`);
  }

  // ── 2. Another player's data ───────────────────────────────────────────────
  section('2. Another player\'s data (expect 403)');
  if (O == null) skip('other player', 'no DM_TOKEN or OTHER_SEAT');
  else {
    for (const p of [`/api/pc/${O}`, `/api/pc/${O}/relationships`, `/api/pc/${O}/dm-notes`,
      `/api/pc/${O}/stats`, `/api/pc/${O}/inventory`, `/api/pc/${O}/export`, `/api/pc/${O}/public-token`,
      `/api/player-diary/${C}/${O}`, `/api/player-timelines/${C}/${O}`]) {
      const r = await asPlayer(p);
      check(`GET ${p} → 403`, r.status === 403, `got ${r.status}`);
    }
  }
  for (const T of (dm.otherTimelines ?? []).slice(0, 5)) {
    for (const p of [`/api/player-timelines/${T}/entries`, `/api/player-timelines/${T}/export`]) {
      const r = await asPlayer(p);
      check(`GET ${p} (not theirs) → 403`, r.status === 403, `got ${r.status}`);
    }
  }
  check('roster lists only the player\'s own seats',
    !dm.otherSeats || seats.every((s) => !dm.otherSeats.includes(Number(s.id))),
    'another player\'s seat is listed');

  // ── 3. Allowed but filtered ────────────────────────────────────────────────
  section('3. Allowed, with the hidden parts left out');

  const npcs = await asPlayer(`/api/campaigns/${C}/npcs`);
  check('NPCs → 200', npcs.status === 200, `got ${npcs.status}`);
  check('NPCs: no private_info', !keysIn(npcs.body).has('private_info'));
  check('NPCs: every one is public', rows(npcs).every((n) => n.is_public !== false));
  if (dm.hiddenNpcs) check('NPCs: no hidden NPC listed', !leaked(rows(npcs), ids(dm.hiddenNpcs)).length,
    `ids ${leaked(rows(npcs), ids(dm.hiddenNpcs)).join(', ')}`);
  if (dm.hiddenLocIds) {
    const inHidden = new Set(dm.npcs.filter((n) => dm.hiddenLocIds.has(Number(n.current_location_id))).map((n) => Number(n.id)));
    const bad = rows(npcs).filter((n) => inHidden.has(Number(n.id)) && (n.location_name || n.current_location_id));
    check('NPCs: a hidden place is not named', !bad.length, `NPC ids ${bad.map((n) => n.id).join(', ')}`);
  }
  if (N != null) {
    const r = await asPlayer(`/api/campaigns/${C}/npcs/${N}/relationships`);
    check(`hidden NPC's relationships → 403`, r.status === 403, `got ${r.status}`);
  } else skip('hidden NPC relationships', 'no hidden NPC known');

  const locs = await asPlayer(`/api/campaigns/${C}/locations`);
  check('Locations → 200', locs.status === 200, `got ${locs.status}`);
  check('Locations: every one is public', rows(locs).every((l) => l.is_public !== false));
  if (dm.hiddenLocIds) check('Locations: no hidden location listed', !leaked(rows(locs), dm.hiddenLocIds).length,
    `ids ${leaked(rows(locs), dm.hiddenLocIds).join(', ')}`);

  // Names rather than ids for the link index: its ids are per kind, and an id
  // alone could belong to a visible entity of another kind.
  const hiddenNames = new Set([...(dm.hiddenNpcs ?? []), ...(dm.hiddenLocs ?? [])].map((x) => x.name));
  for (const p of [`/api/campaigns/${C}/links`, `/api/campaigns/${C}/link-targets`]) {
    const r = await asPlayer(p);
    check(`${p.split('/').pop()} → 200`, r.status === 200, `got ${r.status}`);
    check(`${p.split('/').pop()}: no private_info`, !keysIn(r.body).has('private_info'));
    if (DM_TOKEN) {
      const s = stringsIn(r.body);
      const bad = [...hiddenNames].filter((n) => s.has(n));
      check(`${p.split('/').pop()}: no hidden NPC or location named`, !bad.length, `${bad.length} hidden names present`);
    }
  }

  const journal = await asPlayer(`/api/campaigns/${C}/journal`);
  check('Journal → 200', journal.status === 200, `got ${journal.status}`);
  check('Journal: no dm_only field', !keysIn(journal.body).has('dm_only'));
  if (dm.dmOnlyJournal) check('Journal: no DM-only entry', !leaked(rows(journal), ids(dm.dmOnlyJournal)).length,
    `ids ${leaked(rows(journal), ids(dm.dmOnlyJournal)).join(', ')}`);
  if (dm.hiddenLocIds) {
    const bad = rows(journal).filter((j) => dm.hiddenLocIds.has(Number(j.location_id)));
    check('Journal: no link to a hidden location', !bad.length, `entry ids ${bad.map((j) => j.id).join(', ')}`);
  }

  // Relationships of public NPCs: compare against the DM's view, capped so a
  // big campaign does not take minutes.
  // A link is hidden from players when it is marked hidden, or when its other
  // end is — a hidden NPC, or a character's DM-only relative.
  if (DM_TOKEN) {
    const hiddenNpcIds = ids(dm.hiddenNpcs);
    const dmOnlyRelIds = new Set();
    for (const seat of [P, ...dm.otherSeats]) {
      for (const r of relRows(await asDm(`/api/pc/${seat}/relationships`))) if (r.is_dm_only) dmOnlyRelIds.add(Number(r.id));
    }
    const hiddenLink = (r) => r.is_public === false
      || (r.other_type === 'npc' && hiddenNpcIds.has(Number(r.other_id)))
      || (r.other_type === 'relationship' && dmOnlyRelIds.has(Number(r.other_id)));
    let compared = 0;
    for (const n of dm.publicNpcs.slice(0, 60)) {
      const d = rows(await asDm(`/api/campaigns/${C}/npcs/${n.id}/relationships`));
      const hidden = d.filter(hiddenLink);
      if (!hidden.length) continue;
      compared++;
      const pr = await asPlayer(`/api/campaigns/${C}/npcs/${n.id}/relationships`);
      const bad = leaked(rows(pr), ids(hidden));
      check(`NPC ${n.id} relationships: hidden links left out`, !bad.length, `ids ${bad.join(', ')}`);
    }
    if (!compared) skip('NPC relationships', 'no public NPC has a hidden link');
  }

  const rels = await asPlayer(`/api/pc/${P}/relationships`);
  check('Own relationships → 200', rels.status === 200, `got ${rels.status}`);
  check('Own relationships: none DM-only', relRows(rels).every((r) => !r.is_dm_only));
  if (dm.hiddenRels) check('Own relationships: DM-only ones left out', !leaked(relRows(rels), ids(dm.hiddenRels)).length);
  // The connections drawn around the sheet: public links only, no DM notes, and
  // none that names an NPC the party has not met.
  const cross = crossRows(rels);
  check('Own connections: only public links', cross.every((r) => r.is_public !== false));
  check('Own connections: no DM notes', !keysIn(cross).has('notes'));
  if (dm.hiddenNpcs) {
    const hiddenNpcIds = ids(dm.hiddenNpcs);
    const bad = cross.filter((r) => (r.from_entity_type === 'npc' && hiddenNpcIds.has(Number(r.from_entity_id)))
      || (r.to_entity_type === 'npc' && hiddenNpcIds.has(Number(r.to_entity_id))));
    check('Own connections: no hidden NPC at either end', !bad.length,
      `${bad.length} link(s) name a hidden NPC, e.g. "${bad[0]?.to_npc_name ?? bad[0]?.from_npc_name}" (connection id ${bad[0]?.id})`);
  }

  const notes = await asPlayer(`/api/pc/${P}/dm-notes`);
  check('Own DM notes → 200', notes.status === 200, `got ${notes.status}`);
  check('Own DM notes: only shared ones', rows(notes).every((n) => n.dm_visible !== false));
  if (dm.hiddenNotes) check('Own DM notes: unshared ones left out', !leaked(rows(notes), ids(dm.hiddenNotes)).length);

  const party = await asPlayer(`/api/timeline-party/${C}`);
  check('Party timeline → 200', party.status === 200, `got ${party.status}`);
  check('Party timeline: only visible events', rows(party).every((e) => e.visible_to_players !== false));
  if (dm.hiddenParty) check('Party timeline: hidden events left out', !leaked(rows(party), ids(dm.hiddenParty)).length);

  const world = await asPlayer(`/api/timeline-world/${C}`);
  check('World timeline → 200', world.status === 200, `got ${world.status}`);
  check('World timeline: only visible events', rows(world).every((e) => e.visible_to_players !== false));

  const own = await asPlayer(`/api/player-timelines/${C}/${P}`);
  check('Own timelines → 200', own.status === 200, `got ${own.status}`);

  const hb = await asPlayer(`/api/campaigns/${C}/homebrew`);
  check('Homebrew in play → 200', hb.status === 200, `got ${hb.status}`);
  check('Homebrew: no balance_note', !keysIn(hb.body).has('balance_note'));

  const meta = await asPlayer(`/api/campaigns/${C}/meta`);
  check('Campaign meta → 200', meta.status === 200, `got ${meta.status}`);

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log(`\n${passed} passed, ${failures.length} failed${skipped.length ? `, ${skipped.length} skipped` : ''}.`);
  process.exit(failures.length ? 1 : 0);
}

main().catch((e) => { console.error(`\nStopped: ${e.message}`); process.exit(2); });
