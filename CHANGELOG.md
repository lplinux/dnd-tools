# Changelog

Notable changes to **dnd-tools**. The newest tag is `1.1.2`; anything above it is unreleased.
Longer write-ups of these entries are in this file's git history.

---

## [Unreleased]

---

## [1.1.2] – 2026-12-16 — Lore, mentions, and labels for the backlog

### Added
- Lore: a new Manage Campaigns tab for organizations, factions, gods, groups, events and items — `[[linkable]]`, searchable, revealed to players when you choose, exported with the campaign; a dashed `[[name]]` can be turned into one from its card.
- Cards opened from a `[[link]]` list where it is mentioned, readable in place; a `[[Name]]` with no record (an organization, a misspelling) shows dashed and opens its own mentions card. DM only.
- Session prep: labels on backlog and session cards — groups (one per card, e.g. Type, When) and free tags (e.g. small, big); the backlog can be filtered by them and grouped by a group. Labels stay on a card wherever it moves.
- Campaign Links: each section folds away from its heading, and stays folded.
- PC Sheet → DM Notes: the DM can edit a saved note.
- `[[Name]]` links now work in DM Notes and in NPC and location descriptions (with suggestions as you type), and inside a link's own card; a hidden NPC or place stays plain text for players until revealed.
- Markdown: a single Enter is now a line break; consecutive `>` lines make one quote (with lists and bold inside); `---` draws a divider; `~~strike~~`, `_italic_`, `__bold__`, `+`/`*` bullets and `####`–`######` headings work; `\*` shows a character as typed. Printed diary notes and the book follow along.
- Markdown: text between two ```` ``` ```` lines (or ```` ```text``` ```` on one line) shows as a framed box that keeps its line breaks — for read-aloud text.
- Markdown (Session Prep, Journal, Diary, notes): indent a `-` or `1.` item to nest it under the one above — 2 spaces, 4 spaces or a tab.
- Session Prep: the in-game date pickers have a **Today** shortcut.
- Pin images (a location's own, and the admin defaults per type) can be dragged and dropped onto the field as well as uploaded.

### Changed
- Relationships (PC Sheet, NPC cards, Char Tree, timeline actors) name a character by its sheet Name, not the seat it was set up under.
- Link cards keep a trail: a link or mention opened from a card is a step in the same card, with ← Back; cards from Search open centred, and keyboard-opened ones beside the link.
- Locations: the visibility toggle and map icon sit in their own first column, before the name.
- PC sheet: Story, Traits, Flaws and Goals render Markdown — click to edit — and print and show in search the same way.
- Home: folded groups are remembered per account, not per browser.
- NPCs: the search box sits on one row with the filters.
- Timeline and Diary: Share copies with a toast (a dialog only if the clipboard refuses), and the gold timeline buttons are readable again.
- Evolution: each group's count sits beside its name.
- Backstory links: listed beside the Char Tree's DM cross-connections, each with its own eye. The link reveals the connection ("a campaign NPC"), the NPC's eye reveals who, and a DM-only relationship reaches the player read-only once its link is revealed. Existing links keep showing exactly what they did; campaign export version 15 carries the switch.
- PC sheet: clicking a relationship on the graph opens it for editing, and the relationship list wraps instead of scrolling sideways.
- Char Tree: a backstory person linked to an NPC is drawn once, in the NPC row, with a line from their character (or from the person they hang under), and the page says where backstory links are managed.
- Char Tree: NPCs linked as another NPC's children sit in a row beneath their parent, and hovering a line or circle dims everything it doesn't touch.
- Journey Map editor: road and path names show only while hovered or selected; distances stay on the map.
- Journey Map: every visible location's name stays on the map (it used to be Big/Huge only, the rest on hover), de-cluttered on the public map as in the editor; in the editor a hidden location's name still shows on hover.
- Journey Map: pins are sized by type — Huge, Big, Medium (and Port), Small, Village from largest down, every other type smaller than a village; the per-pin size slider still applies on top.

### Fixed
- Opening a page in a tab left open across an update reloads to the new version instead of failing.
- Campaign Links: a place's card now lists who is there (it was always empty).
- Locations: search results keep the map icon, card and buttons, and line up with the header.
- Journal and public diary: an entry naming a hidden NPC or place is no longer withheld — it shows, with that name as plain text (no link) until revealed.
- Settings: the Today marker shows and saves the same date as Session Prep and the timeline (it was a day off).
- Switching theme recolours the Timeline, the Char Tree and the PC sheet graph straight away, without a reload.
- Session Prep: a thread's copy filed under What happened leaves Still running, and the session list's count follows.
- Locations: uploading or removing a location's own pin image works again (it failed with "uploadLocationImage is not a function").
- Locations: **Port** can be picked as a location type (it had a pin icon and an admin default, but was missing from the dropdown).
- Journey Map: a pin image with transparency (a cut-out token) stays transparent instead of being flattened onto a black square.

---

## [1.1.1] – 2026-12-03 — Backstory people, the World Timeline for players, and search that lands

### Added
- **Backstory people → NPCs** (Manage Campaigns → NPCs): review the people players wrote into their backstories and **link** each to the NPC they are, **make** them an NPC (hidden, marked *from a backstory*), or **keep** them as backstory only. On the Char Tree a linked NPC stays in the NPC row with a solid green line to each character who knows them; players see the link only once that NPC is revealed.
- NPCs record their **origin** (the setting's own, or from a backstory), with a mark in the list and a filter.
- **Optional HTTPS for local runs**: `ENABLE_HTTPS=true ./run.sh` (or in `.env`) also starts a Caddy container on port 8443 with a local certificate and configures the app for it.
- `scripts/check-player-visibility.mjs`: checks, with a player's API token, that the API withholds everything a player must not see.
- **Give homebrew to one character**, from the Homebrew page or their Inventory. Only they see it.
- **Homebrew in links and search**: `[[spell:Name]]` and `[[creature:Name]]` open the card; campaign search finds homebrew.
- **Survey results per player**: every answer shows its score next to the comment, and who gave it (unless anonymous).
- **Players see the World Timeline's revealed events**, in a read-only 🌍 World lane and on shared links.
- **Search covers Session prep, the backlog, Evolution and Char Tree connections**: every session's cards, newest session first, with a card carried unchanged through several sessions shown once ("also in 28–30"); connections are found by either end's name.
- **Build stamp** at the foot of the home page: version, commit and uncommitted changes, and the server's when it differs.

### Changed
- Character sheet → Campaign Links: People and Places fill up to four columns instead of one long list.
- **Reading a timeline event** opens a dialog sized to its description, which now uses the full width instead of a narrow column.
- **Editing an NPC** opens a wide dialog (three quarters of the screen): name, place and status on one row, Public and Private info side by side, taller text boxes.
- **Generating the next session**: in-preparation cards stay in *Before it begins*; ready and on-going move to *The session*; done and skipped stay behind.
- **Importing a timeline** can go to your DM Private Timeline or be added to the World Timeline.
- **Export part of a campaign**: the World timeline is its own part under *The world*; DM timelines, Session prep and the backlog moved to *This table*.
- **Timeline parts bring what they need**: Locations and NPCs always, Players with DM timelines only.
- **Every timeline event needs a location**: required when adding, editing and importing. Export warns about old ones, and the sidebar marks them.
- **DM Notes**: *Read more* opens a long note in a pop-up.
- **Survey *Not now*** lasts until the next sign-in.

### Fixed
- A player's relationship graph no longer receives connections to NPCs that are still hidden, or to relatives the DM keeps private.
- Re-importing a character sheet keeps the DM's backstory → NPC links.
- Inventory: items and coins the DM grants appear on an open character sheet within seconds, without reloading.
- Inventory → Grant from library: the tiers of an evolving item are listed in order (1, 2, 3).
- `run.sh` checks `.env` before building: a missing or placeholder `SESSION_SECRET` / `ID_SECRET` or an invalid port or HTTPS setting stops the run with an explanation; weak secrets and the default DB password are warned about.
- `run.sh` no longer exits silently when `.env` lacks a variable it reads (such as `PORT`).
- Evolution: the sticky category headings no longer leave a gap under the tab bar where cards showed through.
- Timeline: hovering an event shows a short preview of its description; clicking opens it in full, read-only for players.
- Printing: the survey bubble and toasts no longer print on top of a sheet.
- NPCs: saving a stat block turns the row's ⚔ gold straight away.
- NPC card: the Relationships block is no longer pushed off the bottom of the screen, and lists lines to characters' relatives too.
- Char Tree: the ☠ / ? marks on NPCs stay readable when zoomed out.
- Search: *Open in the module* lands on the entry itself — right campaign, tab and section, unfolded, scrolled to and highlighted — instead of the module's default (or Search again).
- Sessions: *Still running* shows each thread once, is no longer empty on a newly generated session, and updates as soon as a card changes.
- Sessions: the session picker's *N running* now matches *Still running* on the page.
- Sessions: the sticky headings no longer leave a gap above them.
- Timeline: hiding or soloing players shrinks it to what is left; Fit follows.
- Timeline: the DM's own row from Manage Campaigns shows every event.
- Timeline: an imported event whose people are all missing goes to the DM instead of vanishing.
- Copy buttons copy over a LAN address (`http://192.168…`).
- Disabled buttons look disabled (e.g. *Create* under a taken campaign name).
- A revealed creature no longer shows its DM notes to players.

---

## [1.1.0] – 2026-11-08 — Homebrew, the campaign backlog, and the table's own voice

### Added
- **Tables in Markdown** — everywhere notes are written (diary, journal, session and backlog cards,
  NPC and DM notes) and in the module docs. Wide ones scroll on a phone and print cleanly.
- **⚔ Encounter** (Manage Campaigns): stat blocks to read mid-fight. Line up NPCs and homebrew
  creatures, switch with a click or keys 1–9, pin a second one beside it (Shift + 1–9). Spell
  names open their card. Not a tracker — initiative and hit points stay in your combat tool.
- **Homebrew creatures**: stat blocks of your own, edited in the same sheet as NPCs (SRD import
  included), used and revealed per campaign. An NPC's stat block can **start from one** of them.
- **Item Cards inside Homebrew**: your item library is the Homebrew page's *Items* tab. The public
  Item Cards page is unchanged.
- **Homebrew spells on character sheets.** A campaign's revealed homebrew spells are offered in the
  stat sheet's spell pickers (marked *homebrew*) and open their own card; the DM sees every spell
  the campaign uses, on characters and NPC stat blocks alike.
- **Homebrew export / import**: the whole library as one file, separate from campaign files.
  Import adds new entries and keeps yours where a name already exists.
- **The Char Tree marks dead (☠) and unknown (?) NPCs.**
- **Long DM notes fold** behind *Read more*.
- **Homebrew** (DM tools): your own spells in one library — start from an SRD spell, mark
  them draft / playtest / final, keep private balance notes, and choose per campaign which use
  them and which have revealed them to the players.
- **DM Tips** (DM tools on the home page): what goes where — Sessions, Diary, Journal, Timeline —
  who sees each, and a session from planning to publishing the diary.
- **Full screen** for the Sessions and Char Tree tabs in Manage Campaigns (Esc to leave).
- **A player can make public a journal entry written for them.** It then belongs to the whole
  table; it cannot be made private again from their side.
- **Tools menu** in the header of every page, to jump to another tool without going home.
- **Campaign backlog** (🗓 Sessions tab, under the session). Ideas for no session in particular.
  **→ This session** moves a card, sub-cards and all, into the session on screen;
  **→ Backlog** on a session card sends it back.
- **Journal entries for one player.** The DM can show an entry to everyone, keep it hidden, or
  show it to a single player. The same choice is offered when copying *What happened* to the
  journal.
- **Campaign surveys** (📊 Surveys tab). Write your own questions — scales or free text, with
  end labels, an optional comment box, and which direction is "better" for colouring results.
  Ask the same survey again later and compare the answers side by side.
- Surveys are **anonymous by default**; you still see who has answered. Players are asked by a
  pop-up on any page, or by a link you paste into a chat. **↺ Reset** clears the answers and
  keeps the questions.
- **NPC stat blocks.** The ⚔ beside an NPC opens one, in the same editor as character sheets,
  SRD import included.
- **NPC cards show their relationships.** Players see only the public ones.
- **NPC list filters** by location, status, and met / not met.
- **Spell details.** The stat sheet lists every spell with its components, casting time, range
  and duration, with a C / R mark beside the name for Concentration and Ritual and a material's cost on
  its M. Opening a spell shows its full entry: level, school, components and text.
- **Export part of a campaign** (Settings → *Export part…*): the world, the table, the history,
  or any mix — e.g. to run the same campaign with a new group. Also `?parts=` on the export API.
- **Importing a campaign whose name you already use** asks what to do: replace it (the old one
  goes to the Trash), merge into it, or create a new one under another name.

### Changed
- **A new session starts on the date the previous one ended** (or the Today marker), so *Around this
  date* shows the timeline from the start. Marking it played still asks when it finished.
- Journal groups are listed by name when grouped by **Category** too, not only by Location or author.
- **Done and skipped backlog cards fold away** into a *✓ Done & skipped* line instead of showing
  under every session. Marking one Done while a session is open asks whether to move it into that
  session.
- The Char Tree follows the window's size instead of staying at its first width.
- **The home page groups the tools** into DM, Player and Public tools (and Admin). Each group
  folds away, and stays folded on that browser.
- Markdown renders in DM notes, inventory notes, timeline event descriptions, and a character's
  public and private information — on screen, in print and in search.
- **Grant from library** is sorted by name, searchable, and shows an evolving item's tier.
- The NPC "needs a stat block" checkbox is gone; NPCs that had it ticked get an empty stat block.
- Restoring a campaign from the Trash renames it if its name is taken.
- **Session cards:** changing a card's state now changes its sub-cards too, for every state
  (before, only Done and Skipped did).
- Campaign files are version 13 and may be partial. Older files still import.

### Fixed
- **Timeline events keep whether they were revealed** through campaign and timeline export/import.
  Before, a restored campaign had every event hidden, including ones the table had already seen.
  Files from before this fix still import, with their events hidden.
- **A player's timeline export no longer includes events the DM has hidden from them.**
- **Character evolution was missing from campaign exports**, so a backup restored without any learning
  paths, teachers or homebrew ideas. It now travels with the campaign, and can be exported on its own
  (*Export part… → Character evolution*). Importing into another campaign matches characters by name
  and names any it could not place.
- *Around this date* put every timeline event a day late — one starting that day showed as "in 1d" — and
  drifted further each year on Gregorian campaigns.
- The Account and Tools menus could open behind the Sessions section headings.
- Closing an NPC's stat block turned the page black.
- Importing into an existing campaign silently dropped NPC stat blocks and Char Tree
  connections. Stat blocks now merge; connections are reported as not merged.
- Importing timelines could store broken references to NPCs missing from the file.
- NPCs merged into another campaign lost their locations.

---

## [1.0.1] – 2026-10-21 — Running a session, and a campaign that keeps time

### Added
- **Session prep** (🗓 Sessions tab, DM only): plan a session as cards — where we left off,
  before it begins, the session, what happened — each with a state, reorderable by drag.
  Played sessions are read-only. Exports and imports as its own file.
- **In-game session dates.** Marking a session played asks for the in-world date and moves the
  campaign's Today marker. A session lists the timeline events around its date.
- **What happened → Journal** copies a session's notes into the Campaign Journal.
- **Character evolution** (🌱 Evolution tab, DM only): how each character can grow, and the cost.
- **NPC management** (🧟 NPCs tab): description, public and private info, current location,
  reveal / hide, and alive / dead / unknown with a 💀 marker.
- **Cards for NPCs and places.** Click a name or a `[[cross-link]]` to read it; a place's card
  lists who is there and links to its map.
- **`[[Name]]` cross-links** in the Diary and Journal, in Obsidian's syntax. Characters appear in
  the autocomplete.
- **🔗 Campaign Links** on the PC Sheet: the maps and timelines shared with the table.
- **Campaign search** (🔍 Search tab, DM only), grouped, collapsible, with matches highlighted.
- **Invite links.** A player opens the link, creates an account and lands on their sheet.
- **Import into an existing campaign**, replacing only the sections the file carries.
- **Print** the Journal and player diaries.
- **API tokens** (Account menu) for scripts, and `GET /api/discover` listing what you may call.
- **Item cards:** weapon mastery, several damage types, and SRD rules lookups on a pinned card.
- **SRD lookups** for spell names, weapon properties and damage types.
- A **people filter** on the Char Tree.

### Changed
- Entries open full screen, for reading and editing. The base font size is 16px (was 15px).
- A share link now also needs a logged-in member of the campaign.
- A Journal or Diary entry that names a hidden place or person stays hidden from players until
  it is revealed.
- Character and NPC names are unique per campaign (ignoring case); one person holds one seat.
- Spell suggestions offer only spells of that row's level.
- Search results open inside the Search tab.

### Fixed
- The campaign backup was losing NPC details and the whole Journal.
- The printed item-card sheet was off-centre, and the backs did not line up with the fronts.
- An Item Cards print set survived signing out.
- A large campaign could export a backup it could not import. You are now warned at export,
  and the limit is configurable.
- Sharing a journey map again broke the links already sent.
- A seat could never be freed, and DMs were offered as players.
- Cross-link cards opened behind the entry being read.
- Tag chips were unstyled outside the NPC sheet; "+ Add spell level…" printed on the stat
  sheet; Escape did not close a pinned item card.

### Security
- Logging in issues a new session id.
- The stat-sheet bridge no longer posts messages to any origin (`'*'`).
- Passwords need at least 8 characters when a user or an admin sets one. Existing passwords
  still work.

### Upgrading 1.0.0 → 1.0.1
Pull and restart; the database updates itself. Three optional environment variables:

| Variable | Default | |
|---|---|---|
| `TRUST_PROXY_HOPS` | `0` | Set to `1` behind a TLS reverse proxy. |
| `INSECURE_COOKIES_BEHIND_PROXY` | unset | Only for a proxy that does not terminate TLS. |
| `BODY_LIMIT_MB` | `50` | Largest request, including a campaign import. |

---

## [1.0.0] – 2026-10-12 — The React rewrite, and everything built on top of it

The app is now a React single-page application over the same Express and PostgreSQL backend,
with new modules, a security pass and a test suite. No data was dropped or renamed.

### The rewrite
- React 19, React Router 7, Tailwind 3 and Vite 6, over Express 5 on Node 24. Every legacy page
  was migrated and removed; routes are lazy-loaded.
- Three themes (dark, light, slate), applied before the page renders.

### New modules
- **📔 Diary** — a campaign diary for the DM (draft → published) and a private diary per player.
  Prints as a book; exports and imports on its own.
- **📖 Campaign Journal** — shared notes everyone in the campaign writes and reads, with an
  author, place, in-game date and category.
- **Item Cards** — a library of cards per DM, reusable across campaigns. Items can evolve
  through tiers. Two-sided printing, 9 per A4.
- **PC inventory** — granted magic items and carried gear, coins, equipped vs carried,
  attunement (3 max) and carrying capacity from Strength.

### Journey Map
- Party movement comes from the Timeline instead of being drawn by hand.
- Paths (a group's movement) and routes (roads) are separate; roads are editable.
- Regions are polygons; pins are resizable icons with decluttered labels.
- The public map is player-safe.

### Timeline
- Party events, per-event visibility, date-range filter, solo a player, Go to Today, and a
  public share link.
- References to players and NPCs survive export and import.

### Character and stat sheets
- Relationships as a compact matrix and graph; DM notes as cards with per-note visibility.
- HP, AC, speed and ability scores built around play; passive Investigation; collapsible
  legendary and lair actions.
- Whole stat blocks from the SRD and Open5e (monsters, classes, species, subclasses); item cards
  fill from the SRD too.

### Printing
- The PC Sheet prints as a full document; the stat block prints on its own, sharp and complete.
- Boxes split cleanly across pages; a player's diary prints with their sheet.

### Security
- Authorization checks on every route that takes a campaign, player or map id.
- The stats blob is validated before it is stored.
- Login is throttled; CSRF tokens on every change.

### Data you do not lose
- Deleting a campaign moves it to the Trash, where it can be restored.
- The campaign backup includes item cards and inventories.
- PC sheet export / import round-trips.

### Tablet and phone
- Pinch-to-zoom, touch-friendly dragging and drawing, and layouts that fit narrow screens.

### Build and tests
- `run.sh` sets up a clean machine; Node 24 LTS; a multi-stage Dockerfile.
- The server waits for the database schema before taking requests.
- A test suite (Vitest) and ESLint.

### Upgrading from 0.1.x
1. `git pull && ./run.sh` — the database updates itself.
2. Everyone logs in again after the restart.
3. Re-export any campaign backups you rely on: older ones lack item cards and inventories.
   They still import.
4. Bookmarks still work: every page kept its address.

---

## [0.1.0] – 2026-05-12

### Journey Map — Region polygon drawing

- **Draw Region tool** (`🗾 Draw Region`, keyboard `R`): a new toolbar tool lets DMs draw freeform polygon boundaries for `region`-type locations instead of dropping a single point pin.
- **"Place" button auto-routes**: clicking the sidebar *Place on Map* button for a `region`-type location now activates the Region tool automatically; non-region locations still activate the Place tool as before.
- **Polygon storage**: `journey_map_locations` gains a `polygon JSONB` column (migration added). Each polygon is stored as an ordered array of `{x, y}` percentage-coordinate points.
- **Rendering**: regions render as semi-transparent filled polygons in `<g id="regionsG">`, layered below pins. Labels are drawn at the centroid using the Cinzel serif font with a dark paint-order stroke for legibility over map images.
- **Reshape**: selecting a region in the Select tool reveals draggable vertex handles. Each vertex can be dragged to reshape the polygon; the updated geometry is saved via `PUT` on mouse-up.
- **Move**: dragging the interior of a selected region moves all vertices together; centroid `x`/`y` is kept in sync and persisted.
- **Delete**: the Delete tool and the ✕ button in the location list both remove region polygons as before.
- **Right panel**: region locations show a `🗾 Region` card with vertex count and reshape/move hints instead of the plain position row.
- **Location list**: region locations show the `🗾` icon instead of `📍`.
- **Public map**: `journey-map-public.html` renders regions using the same polygon/label approach (read-only, click-to-select, tooltip support).
- **API updates**:
  - `POST /api/journey-maps/:id/locations` now accepts optional `polygon` body field.
  - `PUT  /api/journey-maps/:id/locations/:locId` now accepts and persists `polygon`.
  - `GET  /api/journey-maps/:id/locations` (DM) and the public share endpoint both return `polygon`.

### Journey Map — Region → Map linking

- **Link a map to a region**: selecting a region in the right panel now shows a **🗺 Linked Map** card with a dropdown listing all other maps in the campaign. Choosing one saves the link immediately via `PUT`.
- **Open linked map**: when a link is set, an **🗺 Open "[Map name]"** button appears below the dropdown. Clicking it switches the map selector and loads the target map instantly — no page navigation needed.
- **Visual indicator**: regions with a linked map display a small 🗺 badge above their name label on the SVG canvas.
- **DB**: `journey_map_locations` gains `linked_map_id INTEGER REFERENCES journey_maps(id) ON DELETE SET NULL` (migration added). Deleting the target map automatically clears the link.
- **API**: `GET /locations` now joins `journey_maps` to return `linked_map_name` alongside `linked_map_id`. `POST` and `PUT` both accept `linked_map_id`.
- **Import note**: `linked_map_id` is intentionally not restored on import since target map IDs differ across instances; the link can be re-set manually after import.

- **2 MB / 4096 px limit on upload**: `loadMapFile()` now runs the selected file through a canvas-based `compressImage()` helper before saving. Images are scaled down if their longest edge exceeds 4096 px, then JPEG-compressed at decreasing quality steps until the data URL fits within 2 MB. Files already under the limit pass through at high quality. Raw files over 20 MB are rejected immediately with a toast.
- **Image included in export**: `exportMap()` now fetches the stored `map_image` via `GET /api/journey-maps/:id/image` and embeds it as `map_image` in the JSON bundle. Because images are already compressed to ≤ 2 MB at upload time, exported files remain manageable.
- **Image restored on import**: `importMap()` reads `bundle.map_image` and, if present, PUTs it to the new map right after creation. The success toast no longer prompts to re-upload the image when one was found in the bundle.
- **Region polygons preserved on import**: `importMap()` now passes `polygon` when recreating each location, so imported region shapes are fully restored.

---

## [0.0.6] – 2026-05-10

### Manage Campaign — Cross-connection visibility

- **Public toggle**: each DM cross-connection row now has a 🌐 / 🔒 button. Toggling it marks the connection `is_public` so it appears on the relevant player's PC Sheet relationship panel and graph.
- **`🔒 DM only` badge**: shown inline on the connection row only when `is_public = false`; disappears when made public.
- **New endpoint** `PATCH /api/campaigns/:id/char-tree/connections/:connId/visibility` — flips `is_public` and returns the updated record.
- **Migration**: `is_public BOOLEAN NOT NULL DEFAULT false` added to `character_relationships`.

### PC Sheet — Public cross-connections

- **Relationship API shape change**: `GET /api/pc/:playerId/relationships` now returns `{ relationships, cross_connections }` instead of a plain array. Legacy plain-array responses are handled gracefully client-side.
- **List view**: public cross-connections appear in the Relationships tab under a `🔗 Cross-connections` group, showing `from → label → to` with optional notes.
- **Graph view**: public cross-connections render as teal dashed-ring nodes on the SVG relationship graph, positioned near their linked local relationship node. Dashed teal edges connect them with the connection label mid-edge.
- **Overlap prevention**: a 60-iteration repulsion pass pushes cross-nodes away from all family, social, child, and self nodes until no overlaps remain. Edges are redrawn after final positions are settled.
- **Label resolution**: NPC and Player entity types now resolve to their real names server-side (was falling back to `#ID`). Backend query extended with additional JOINs on `campaign_npcs` and `campaign_players`.
- **ViewBox**: recalculated after cross-node placement to keep all nodes in frame on initial render.
- **Legend**: a `🔗 Cross-link` swatch is appended to the legend when cross-connections are present.
- **"Hidden from player" form row**: the `🔒 Hidden from player` checkbox in the relationship edit modal is now hidden when editing a relationship that is not already `is_dm_only` (was always shown for all DM users).

### Manage Campaign — Nested locations

- **Unlimited depth**: locations can now have a parent location (Continent → City → District → Inn → Room, etc.).
- **Migration**: `parent_id INTEGER REFERENCES campaign_locations(id) ON DELETE SET NULL` added to `campaign_locations`.
- **Tree rendering**: the location table now renders as an indented tree with `└` depth markers and a child-count badge per node.
- **Add form**: includes a **Parent Location** dropdown (indented flat list of all existing locations).
- **Edit modal**: includes a **Parent Location** dropdown that excludes the location itself and all its descendants to prevent circular references.
- **API**: `POST` and `PUT /api/campaigns/:id/locations` now accept and persist `parent_id`; `PUT` rejects self-referencing updates.

### Journey Map — Map scope

- **Scope at creation**: the "New Journey Map" modal now includes a **Map Scope** selector (`🌍 Continent` / `🏙️ City · Area`). When City is selected a **Parent Location** dropdown appears in the same form; the Create button is blocked until a location is chosen.
- **Migrations**: `scope_type VARCHAR(20) NOT NULL DEFAULT 'continent'` and `scope_location_id INTEGER REFERENCES campaign_locations(id) ON DELETE SET NULL` added to `journey_maps`.
- **New endpoint** `PATCH /api/journey-maps/:id/scope` for updating scope post-creation.
- **Scoped pin picker**: the "Pick location" dropdown filters by scope — continent maps show all campaign locations, city maps show all descendants of the selected parent (recursive, all depths). Both render as an indented tree matching the Manage Campaign style, seeded from the scope root.
- **Pinned locations list**: the sidebar pinned-locations list also renders as an indented tree seeded from the scope root, so city maps display correct parent-child ordering.
- **Scope hint**: a line below the section header describes the active scope (e.g. *"Showing locations inside 'Neverwinter'. Select one and click the map to pin it."*).

---

## [0.0.5] – 2026-05-07

### PC Sheet & Manage Campaign — Relationship labels, type editing, and connection editing

#### Backend (`app.js`)
- **New DB column** `status_label VARCHAR(100)` on `pc_relationships` (migration via `ADD COLUMN IF NOT EXISTS`). Stores free-form status text; suggested values are *Alive* / *Dead* / *Deceased* but any string is accepted.
- **POST** `/api/pc/:playerId/relationships` now accepts and persists `status_label`.
- **New route** `PATCH /api/pc/:playerId/relationships/:relId` — updates `name`, `relation_type`, `status_label`, `link`, and/or `parent_id` on an existing relationship. True partial update (only fields present in the body are changed). Players cannot edit DM-created relationships (same protection as DELETE).
- **New route** `PATCH /api/campaigns/:campaignId/char-tree/connections/:connId` — updates `label` and/or `notes` on an existing DM cross-connection.

#### Manage Campaign (`manage-campaigns.html`)
- **Relationship pills** (Character Tree tab, per-player group) now show a `status_label` badge when present: 🟢 for *alive*, 💀 for *dead*/*deceased*, 🏷️ for any other label.
- **Canvas tooltips** for all relationship nodes (family tiers, sibling row, social fan) now include a `Status:` line when `status_label` is set.
- **Edit cross-connection**: each connection row now has a ✏️ button that re-opens the Add Connection modal pre-filled with the current label and notes. In edit mode the From/To selectors are hidden (entity endpoints are immutable after creation); only label and notes can be changed. Calls `PATCH` instead of `POST`.

#### PC Sheet (`pc-sheet.html`)
- **Add Relation modal**: new *Status* field — `<datalist>`-backed free-text input with preset options *Alive*, *Dead*, *Deceased*, *Missing*, *Unknown*. Wired to `status_label` in `submitRelation`.
- **Relationship list chips**: show the `status_label` badge inline (🟢 alive / 💀 dead or deceased / 🏷️ other).
- **Edit Relation**: ✏️ button added to every chip (hidden only for DM-created rels when the viewer is a player). Clicking it re-opens the modal pre-filled with all existing values and calls `PATCH` on save. The modal title and submit button label switch between *Add Relation* / *Add* and *✏️ Edit Relation* / *Save* depending on mode.

### Manage Campaign — Character Tree fixes & layout

- **DB fix**: `character_relationships` CHECK constraints only allowed `'player'` and `'npc'` entity types, but the app sends `'relationship'` for pc_relationship nodes. Added `ALTER TABLE … DROP CONSTRAINT … ADD CONSTRAINT` migration to include `'relationship'` in both `from_entity_type` and `to_entity_type` allowed values. Existing rows are unaffected.
- **NPC visibility**: NPC nodes are now only rendered on the canvas if they appear in at least one DM cross-connection. Disconnected NPCs are still available in the "Add Connection" dropdown but don't clutter the graph.
- **Tree-structured layout** (replaces radial layout):
  - Each player gets a horizontal band. Family relationships (Grandparent, Parent, Sibling, Child, Grandchild) are placed on vertical tiers above/below the player node, mirroring the pc-sheet hierarchy: Grandparent at −2 × tier-height, Parent at −1, Sibling at 0 (left/right alternating), Child at +1, Grandchild at +2.
  - Multiple nodes on the same tier are spread horizontally, centred on the player.
  - A horizontal dashed connector bar links siblings/cousins on the same tier; vertical spine lines run from player to tier midpoints.
  - Social/non-family relationships fan out to the right of the player node at a configurable arc angle (±55°).
  - NPC nodes (when connected) appear in a labelled row below all player bands, separated by a dashed "NPCs" divider.
  - Tier labels (Grandparent / Parent / Sibling / Child / Grandchild) render on the left edge at ≥0.5× zoom.
  - Relation-type labels render above each family node at ≥0.55× zoom.
  - Viewport auto-fits the bounding box of all nodes on first load.

### Journey Path Map — Distance Matrix Modal sticky header fix

- **Root cause fixed — `border-collapse: collapse` vs sticky**: `border-collapse: collapse` is fundamentally incompatible with `position: sticky` — collapsed borders are "owned" by adjacent cells and paint over sticky elements, causing scrolled cell content (e.g. `+ set` text) to bleed through the pinned row-header column. Switched to `border-collapse: separate; border-spacing: 0` with one-sided per-cell borders, which is the only correct approach.
- **Corner cell truly frozen on both axes**: `thead th:first-child` now has explicit `position: sticky; top: 0; left: 0; z-index: 3` so it remains anchored at the intersection of the frozen row and column during both vertical and horizontal scroll.
- **Clean separator line**: replaced `box-shadow + clip-path` workaround (which was itself a symptom of the `border-collapse` bug) with a simple `border-right: 2px solid var(--border2)` on sticky row-header cells.

---



### Manage Campaign — Character Tree improvements

- **Canvas size**: increased from 380 px to 600 px tall to show more of the graph without scrolling.
- **Zoom & pan**: scroll wheel zooms in/out centred on the cursor. Drag to pan anywhere on the canvas. Three zoom buttons (＋ / − / ⊡ reset) fixed to the top-right corner of the canvas.
- **Hover tooltips**: hovering any node on the canvas shows a dark tooltip with the full name, relation type, family flag, and owning player (where applicable). Tooltip follows the cursor and disappears when the mouse leaves a node.
- **No self-connections**: the "Add Connection" modal dynamically removes the selected "From" entity from the "To" dropdown, making it impossible to create a connection from an entity to itself.
- **Players as connection targets**: the connection modal now lists player character nodes (⚔️ `[Player]` prefix, `p_N` key) in addition to relationship nodes, so DMs can draw cross-connections directly to/from player characters.
- **NPCs as connection targets** (new): the connection modal now also lists all campaign NPCs (🎭 `[NPC]` prefix, `n_N` key). NPC nodes are rendered on the canvas below the player ring in a horizontal row, with a green (`#7ab050`) outline and a distinct fill. The connection legend shows the NPC colour swatch when NPCs are present.
- **Cross-connection rendering fix**: `drawTree` now correctly resolves `npc` entity type in cross-connections (key `n_<id>`), in addition to `player` (`p_<id>`) and `relationship` (`r_<id>`).
- **Backend**:
  - `GET /api/campaigns/:id/char-tree` now also returns `npcs` (all `campaign_npcs` for the campaign, ordered by name).
  - `POST /api/campaigns/:id/char-tree/connections` parser extended with `n_` prefix → `{ type: 'npc', id }`.


### Manage Campaign — Full Refactor

- **Tab-based layout**: campaign detail panel is now divided into six tabs — Players, Locations, NPCs, Timelines, Character Tree, and Settings — replacing the previous single-scroll layout.
- **Locations tab improvements**:
  - Added a live **search/filter** input to quickly find locations by name.
  - Fixed the Size/Type select: now uses `compact-type` CSS class — auto-width, no longer stretching the full row.
  - Location list is sorted **alphabetically** by name.
- **Settings tab**: contains the Calendar type display, Today Marker picker, and the Delete Campaign (danger zone) button. These controls were previously scattered in the main panel.
- **Character Tree tab** (new):
  - Pulls all `pc_relationships` entries from every player's PC Sheet in the campaign and displays them as collapsible per-player groups with family/non-family visual distinction.
  - Interactive **canvas graph** rendering player character nodes with their relationship satellites, connected by edges. DM cross-connections rendered as dashed red lines.
  - **DM-only cross-connections**: DMs can link any two relationship entries from any players (e.g. "Sister of Player1 is allied with Enemy of Player2"). These connections are stored in the new `character_relationships` table and are invisible to players.
  - Cross-connections list with labels, optional notes, and per-row delete.

### Journey Path Map — Fixes & New Features

- **Distance Matrix Modal**:
  - Locations row/column headers now **sticky** while scrolling (CSS `position: sticky` on `thead th` and `tbody th`).
  - Close button moved to a fixed **✕** in the top-right corner of the modal header; old footer Close button removed.
  - Matrix rows/columns now **sorted alphabetically** by location name.
- **Location list** in the sidebar is now sorted **alphabetically**.
- **Measure tool** (`📐`, keyboard `M`):
  - New in-memory (never saved) tool for measuring paths between pinned locations.
  - Click pinned locations sequentially to build a measurement chain. Shows total distance, per-mode travel times (walk/horse/fly), and per-segment breakdown for 3+ stops.
  - Missing distances flagged with a warning; partial known total shown.
  - Dashed green SVG overlay with numbered circles drawn on the map.
  - Clicking the last waypoint undoes it; switching tools or pressing a tool key clears the measure.
- **Smart distance sidebar** (when a location is selected):
  - Distances shown in the right panel are now filtered by size/type proximity rules:
    - **Huge/Big** cities: show all Huge/Big cities, Medium/Small within 150 mi, others within 50 mi.
    - **Medium/Small** cities: show Huge/Big within 150 mi, Medium/Small within 100 mi, others within 50 mi.
    - **Other** (village, inn, post, unset): show only the closest Huge/Big city, Medium/Small within 80 mi, others within 50 mi.
  - Hidden location count shown with a link to open the full distance matrix.
  - Each row shows the target location's size/type as a small badge.

### PC Sheet
- **DM-only relationships** — DMs can mark any relationship as *Hidden from player* (🔒) when adding it. Hidden relationships are stored with `is_dm_only = true` and are never returned by the API to player-role users. On the DM's view they appear with a dashed border and a 🔒 **DM only** badge. A **👁 Unhide / 🔒 Hide** toggle is available — but only on relationships the DM created.
- **DM-created relationships are protected** — relationships created by the DM (`created_by_role = 'dm'`) cannot be deleted by the player. The delete button is hidden client-side and the `DELETE` endpoint rejects the request server-side. The Hide/Unhide toggle only appears on DM-created entries.
- **Nested relationships** — any relationship can now be marked as a child of another (e.g. "Father's Mentor", "Mentor's Rival"). A *Child of* dropdown in the Add Relation modal lists all existing top-level relationships as candidates. Children render indented with a `↳` prefix beneath their parent in the list.
  - `app.js`: migrations add `created_by_role VARCHAR(20) DEFAULT 'player'` and `parent_id INTEGER REFERENCES pc_relationships(id) ON DELETE CASCADE`; `POST` stores both; `DELETE` blocks players from removing DM-created rels; `PATCH .../visibility` rejects requests on player-created rels
  - `pc-sheet.html`: Add Relation modal gains a *Child of* selector; `openRelModal` populates it with top-level rels; `submitRelation` sends `parent_id`; `renderRelList` rewritten to nest children under parents and show/hide Delete and Hide buttons based on `created_by_role`

### Backend (`app.js`)

- `GET /api/journey-maps/:id/locations` now LEFT JOINs `campaign_locations` to include `size_type` on each placed location object.
- New DB table `character_relationships` for DM cross-player relationship connections (campaign-scoped, `from_entity_id`/`to_entity_id` reference `pc_relationships.id`).
- New API routes:
  - `GET /api/campaigns/:id/char-tree` — returns all players, their pc_relationships, and DM cross-connections for a campaign.
  - `POST /api/campaigns/:id/char-tree/connections` — creates a DM cross-connection.
  - `DELETE /api/campaigns/:id/char-tree/connections/:connId` — removes a DM cross-connection.

### Manage Campaign — Previous session (size/type on locations)

- `campaign_locations` table: added `size_type VARCHAR(50)` column (migration via `ALTER TABLE … ADD COLUMN IF NOT EXISTS`).
- POST and PUT location API endpoints now accept and persist `size_type`.
- Add and Edit location forms both include the Size/Type dropdown.
- Location table displays a Size/Type column (alphabetically sorted).

---

## [0.0.4] – 2026-05-06

> PR #8 · Branch `lplinux/extend-journal-map`

### Journey Path Map
- Extended the Journey Map module with significant new functionality (exact
  features visible in `journey-map.html` and `journey-map-public.html` diffs).
- Added / improved the **public read-only view** (`journey-map-public.html`),
  allowing the map to be shared via token without authentication.

### General improvements across modules
- Small UX and correctness fixes applied to several HTML modules
  (`manage-campaigns.html`, `npc-sheet.html`, `pc-sheet.html`,
  `pc-public.html`, `timeline.html`).
- Minor backend fixes in `app.js` (bug-fixes logged under "A lot of
  improvements done").
- Added helper scripts `scripts/create-admin.js` and `scripts/setup-db.js`
  for easier first-run database and admin-account setup.
- Added a proper `.env.example` template documenting both the full
  `DATABASE_URL` connection string and the individual `DB_*` field options.
- Added a startup shell script `run.sh`.
- Updated `package.json` (dependency or script changes).
- Updated `ARCH.md` and all per-module `docs/*/README.md` files to reflect
  the current state of the application.
- `TODO.md` pruned and reorganised into clearly tracked open items.

---

## [0.0.3] – 2026-04-30

> PR #7 · Branch `lplinux/refactor-timeline-module`

### Timeline
- **Major refactor** of the Timeline module (`timeline.html`).
  - Data persistence migrated from browser `localStorage` to the PostgreSQL
    database; timeline data is now tied to a Campaign and a Player.
  - Added `init.sql` for initialising the timeline-related DB schema changes.
  - Backend routes for timeline CRUD updated in `app.js`.

### Other modules
- `header-component.js` updated (shared nav/auth header improvements).
- `index.html`, `item-cards.html`, `journey-map.html`,
  `journey-map-public.html`, `manage-campaigns.html`, `pc-public.html`,
  `pc-sheet.html`, `pdf-viewer.html`, `user-panel.html` — all received
  minor fixes and consistency improvements as part of the broad refactor
  pass.
- `TODO.md` cleaned up: completed items removed, remaining work reorganised.

---

## [0.0.2] – 2026-04-17

> PR #6 · Branch `lplinux/refactor-look-and-feel`

### Look & Feel
- Visual/UX overhaul across most HTML pages: `index.html`, `item-cards.html`,
  `manage-campaigns.html`, `npc-sheet.html`, `pc-public.html`, `pc-sheet.html`,
  `pdf-viewer.html`, `user-panel.html`.
- `header-component.js` updated to support the new shared nav design.

### Authentication & Permissions
- Permission/role changes introduced (`app.js` + `header-component.js`) as a
  follow-up to the auth system added before 0.0.1; minor access-control
  corrections applied across protected routes.

### Infrastructure
- `docker-compose.yml` updated.
- `package.json` updated (dependency alignment).
- `run.sh` helper script added.
- `package-lock.json` added to `.gitignore`.
- `TODO.md` expanded with detailed roadmap items (journey-map, timeline
  private mode, manage-campaigns integrations).

---

## [0.0.1] – 2026-04-14

> Initial release

### Features shipped
- Self-hosted **Node.js / Express** server (`app.js`) backed by **PostgreSQL**.
- Automatic database schema initialisation on first run.
- Role-based authentication: `admin`, `dm`, `player` roles.
- Shared read-only token links for Timeline, Journey Map, and PC Sheet.
- Modules included at launch:
  - **Campaign Timeline** – calendar of events (Calendar of Harptos or
    Gregorian); public share via token.
  - **Journey Path Map** – draw travel paths on a campaign map; public share
    via token.
  - **Campaign Manager** – manage campaigns, locations, NPCs, and related
    assets (DM only).
  - **PC Sheet** – full player-character sheet with relationship graph; public
    share via token.
  - **NPC Sheet** – quick NPC character sheet.
  - **Magic Item Card Creator** – printable item cards.
  - **PDF Viewer** – in-browser viewer reading from the `pdfs/` folder (DM
    only).
  - **Split-screen Reference View** – side-by-side document viewer.
  - **User Panel** – user and role management (admin only).
- Docker and Podman support (including rootless systemd unit generation).
- `docker-compose.yml` for one-command local stack.
- Per-module documentation under `docs/`.
- `ARCH.md` with full data model and architecture overview.
