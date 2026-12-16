# TOQA — done, pending your QA

Everything below is **implemented and in the code**. This file is the QA queue, moved out of
`TODO.md` so that file only holds work that is still open.

Only what still needs checking is listed: `- [ ]` is waiting for QA, `- [-]` is broken. Mark an
item `- [X]` once you have tested and confirmed it — confirmed items are pruned from here
periodically. Most of this has only been verified by tests and by reading the code; the UI
changes in particular want a real pass with a real campaign.

Already confirmed by you in use: the **campaign and player export/import round-trip**, and the
PC Sheet / Journey Map / Manage Campaign fix batch that went with it.
---

## Character names in relationships

A seat's name is set once and can't be renamed; relationships now show the sheet's Name instead.

- [ ] **PC Sheet → Relationships** — a line to another player character shows their sheet Name.
- [ ] **An NPC's card → relationships** — a player character it knows shows by sheet Name.
- [ ] **Char Tree** — the player chips, the connection pickers and the connection list show sheet
      Names; the people filter finds a character by either name.
- [ ] **DM timeline actors** — players and their relatives are labelled with the sheet Name.

---

## Lore

Checked live against a scratch database (create, duplicate name, edit, reveal, link targets,
mentions, Search, Campaign Links, export, import as new and into, delete, and a player's view).
What is left is the browser.

### Wants your eyes in the browser

- [ ] **Manage Campaigns → 📚 Lore** — add an entry with a kind; it appears with a lock (hidden).
      Edit it: the three text fields offer `[[` suggestions.
- [ ] **Type `[[` anywhere** — the lore entry is offered (📚), and the link opens its card with its kind.
- [ ] **Open a dashed `[[name]]`** — **Create a Lore entry** turns the card into the entry's card,
      and the dashed links on the page become real links without a reload.
- [ ] **Edit in Lore** on a lore card — the card closes and that entry's edit form opens, from any
      page and from the Lore tab itself; doing it twice for the same entry works both times.
- [ ] **Reveal one, then as a player** — its `[[link]]` works, it is in Campaign Links → Lore, and
      the card has no "Your notes".
- [ ] **Rename or delete one** — its old links turn dashed; nothing errors.
- [ ] **Export, then import** (new campaign, and into an existing one) — lore comes across; the
      import-into toast reports lore added/updated.

---

## Mentioned in, and unresolved names

### Wants your eyes in the browser

- [ ] **Open an NPC's card** from any `[[link]]` — **Mentioned in (n)** lists the entries that link to
      them, each with its sentence. The NPC's own description is not listed.
- [ ] **Click a mention** — it opens inside the same card (wider), name marked; **← Back to …**
      returns to the card; **Open in the module ↗** goes to it.
- [ ] **Follow a link inside a card, then inside a mention** — each is a step in the same card, which
      stays put; ← Back walks back one step at a time; ✕ / Escape close the whole trail.
- [ ] **Arrive from Search** on an NPC or place — its card opens centred.
- [ ] **Tab to a `[[link]]` and press Enter** (or a Campaign Links row) — the card opens beside it,
      not in the top-left corner.
- [ ] **Write `[[Some Organization]]`** (no NPC or place by that name) in two places — it shows
      dashed; its card says it is only mentioned and lists both.
- [ ] **A misspelling** like `[[Iron Cirlce]]` — its own card, one mention, not merged.
- [ ] **A party member's `[[Name]]`** — dashed; the card says it is a character in the party.
- [ ] **Inside a mention being read**, click a dashed name — that name's card opens as the next step.
- [ ] **Search** — still finds everything it did; a dashed name inside a result runs a search for it.
- [ ] **As a player** — unresolved names are plain text, and cards have no Mentioned in.

---

## Locations: icons first

### Wants your eyes in the browser

- [ ] **Manage Campaigns → Locations** — a small globe/lock then (when the place has a map) a map
      icon sit before each name, lined up down the list; nested places still indent their names.
- [ ] **Click the globe/lock** — it toggles visibility; **click the map icon** — it opens the map,
      not the card.

---

## Editable DM notes

### Wants your eyes in the browser

- [-] **As the player**, a shared note you edited shows the new text. Yes, but I need to refresh the browser. Chaning sections doesn't refresh the note.

---

## Tables in Markdown, and journal groups by name

- [ ] On a phone, a wide table scrolls sideways inside the entry, not the whole page.

## Encounter tab — stat blocks to read mid-fight

- [ ] On a phone: one column, the pinned sheet under the main one.

## Homebrew on sheets, export/import, and four fixes

- [ ] **Char Tree**: mark a connected NPC dead — a ☠ disc on its circle, *Dead* in its tooltip;
      unknown shows ?. Both in the legend. *Retest: the disc no longer shrinks with the zoom — it
      was a 4px dot on a tree fitted to the screen.*

## Homebrew — library and spells

- [ ] On a phone: the list, then the spell full width with **‹ All** to go back.

---

## NPC relationships on the card

- [-] **A line to a character's relative** (a family/social node on the Char Tree) shows as
      "Name (Character's)" with 👪; a relative marked DM-only is left out for players.

---

## The card sheet, on real paper

Geometry verified by measuring a headless-Chrome PDF — but a real printer is the only test
that counts, and this is the item worth spending a sheet on.

- [ ] **Print Set → Save as PDF first.** The 3×3 block should sit centred: about 7.5 mm clear
      at the sides, 13.5 mm top and bottom, and all nine cards on one sheet.
- [ ] **Compare the Fronts page and the Backs page** — the grids should be in exactly the same
      place, mirrored left-to-right.
- [ ] **Then on paper, two-sided, long edge, Margins Default or None, Scale 100%.** Hold a
      sheet to the light: the borders should line up.
- [ ] **Try Margins → Minimum once** to see it shift, so you know what the wrong setting looks
      like.
- [ ] **A single card** should land in the middle of the page.

---

## A session's in-game date

- [-] **Edit a played session's date** — the marker should follow the correction.

---

## NPCs, and two data fixes

- [] **Export a campaign.** If it is over 50 MB you should get a warning naming the size — and
      the file should still be saved.
- [ ] **Try importing something too large** (or set `BODY_LIMIT_MB=1` and import anything). The
      error should be a readable sentence, not "Unexpected token <".

---

## API tokens, and the TLS switch

### TLS

Nothing to do locally: `TRUST_PROXY_HOPS` defaults to `0`, which is the current behaviour.
Worth one check at boot that it still says *"Plain HTTP, no proxy"*.

- [ ] When you do put it behind a proxy: set `TRUST_PROXY_HOPS=1`, make the proxy send
      `X-Forwarded-Proto: https`, and confirm the boot line says *Behind 1 proxy hop(s); secure
      cookies ON*. The session cookie should then carry `Secure`. (Verified here against a
      simulated proxy, but your real one is the test that counts.)

---

## Session prep: the three loose ends

All three were written down as open questions when the feature shipped. Each is now built,
covered by tests that were each proved to fail when the guard is reverted, and exercised live
against a scratch Postgres (34 checks).

### Still Running vs. What happened

- [-] **Mark a card On-Going, see it in a later session's Still Running, then drag it into
      *What happened*.** It should leave Still Running — it is a record now, not a thread.
      The count beside the session in the list should agree.

---

## Cross-link popover, the party in the filter, SRD lookups, Char Tree filter

### Wants your eyes in the browser

- [ ] **On a phone**, the three dropdowns: tapping a suggestion must insert it. They use
      `onPointerDown` for exactly this reason and it is the part most likely to be wrong.

---

## Character/player uniqueness, and the diary's hidden names

### Wants your eyes in the browser

- [ ] **Open your published diary share link** — every published entry shows, including ones
      naming unrevealed things (plain text; the share page links nothing). Drafts never show.

---

## Campaign export / import

### Wants your eyes in the browser

- [ ] **A very large campaign**: the export has no size cap but the import is limited to 50 MB,
      so a big enough campaign can produce a file it cannot re-import. Worth knowing where
      your main campaign sits — check the downloaded file's size.

---

## NPC management

### Wants your eyes in the browser

- [-] **As a PLAYER**: an unrevealed NPC's `[[name]]` in a journal entry stays plain text;
      once revealed it becomes a link and the popover shows description and public info, with
      no sign of your private notes.

---

## Campaign invite links

### Wants your eyes in the browser

- [ ] **On a phone** — this is the one screen a player may well open on one.

---

## Campaign-wide search (DM only)

### Wants your eyes in the browser

- [ ] **The 🔍 Search tab** sits between Journal and Settings in Manage Campaigns, and the
      header has no search control left on any page.
- [ ] **Switching campaign in the sidebar** clears the box and the results — the previous
      campaign's hits must not sit under a new campaign's name.
- [ ] **A long result fills the tab** rather than stopping part-way down, and there is only one
      scrollbar on screen.
- [ ] **The columns** — check at one, two and three columns by narrowing the window, and that no
      group is split across a column boundary.
- [ ] **The result list reads well** with a real campaign behind it — your main campaign has far more rows
      than my seven-row fixture, so this is the first honest look at the grouping and the caps.
- [ ] **The marked match** is legible in all three themes, in the list *and* inside an opened
      result.
- [ ] **Highlighting inside an opened result** — this is the one piece with no automated
      coverage: the DOM walk needs a browser, and there is no jsdom in this project. The
      arithmetic under it has 17 tests; the walk itself has none. Check a long journal entry
      (markdown), an item (its abilities are HTML) and a DM note (plain text).
- [ ] **Search for a word that is also an HTML tag name** — `div`, `span`, `mark` — in an item's
      abilities. The word should be marked and the card should still render; if the tags were
      being rewritten instead, the formatting would collapse.
- [ ] **Search two words** and check both are marked, not just the first.
- [ ] **Clicking a hit opens it in the search**, not a new page. Check each of the nine kinds
      renders sensibly — especially an item (its abilities are HTML) and a character sheet
      (several fields, not one body).
- [ ] **Follow a `[[link]]` out of a journal entry** and come back with Back. Then do it twice
      and check the step counter reads sensibly.
- [ ] **Open in the module ↗** still goes somewhere useful.
- [ ] **Collapse a group, and Collapse all.** Then type a new query — the groups should come
      back expanded and you should be returned to the list, not left reading the old result.
- [ ] **With more than one campaign**, the selector appears and the choice is remembered.
- [ ] **On a phone** — the modal is `max-w-3xl` with a scrolling result area.
- [ ] **Search speed** on your real campaign database. Every row of nine tables is read per query;
      if it feels slow, the fix is a coarse SQL pre-filter for queries that contain no accented
      characters, which would cover most of them.

---

## Security: session fixation, the postMessage bridge, and one password floor

### Wants your eyes in the browser

- [ ] **Log in normally** and confirm nothing feels different — this is the change most likely to
      break the session silently, so use the app for a minute afterwards.
- [ ] **Tick Remember me**, log in, close the browser, reopen — you should still be logged in.
- [ ] **The Stats Sheet tab still loads and saves.** The postMessage bridge now names its origin
      on every send and ignores anything from elsewhere; if the handshake were wrong the sheet
      would sit empty or refuse to save.
- [ ] **Print the stat block** from that tab, which goes through the same bridge.
- [ ] **Change your own password** to something shorter than 8 — the form should refuse before
      it sends.
- [ ] **As admin, create a user** and **reset someone's password** with a short one; both should
      refuse. The create form now also has `minLength`, so the browser may stop you first.

### Not done, deliberately

- **Tailwind 4** — the five advisories are devDependencies with no patched release. `npm audit
  --omit=dev` reports **0**, so nothing reaches a browser. It is a migration to schedule, not a
  fix to apply, and it stays in `TODO.md`.
- **The `postcss-selector-parser` override** — still a deliberate semver violation, still
  working, still the first thing to drop if a Tailwind patch builds oddly. Unchanged.

---

## Share links need a login, and [[cross-links]]

### Wants your eyes in the browser

- [ ] **The whole login round trip**: open a map link logged out → "Log in to see this" → log in
      → land back on the map. Then the same for a timeline and the diary book.
- [ ] **Signed in as the wrong user** — should say it is not your campaign, not "not found".
- [ ] **Type `[[` in a journal entry.** The list should appear under the field, filter as you
      type, and accept ↑ ↓ Enter and Escape. Escape must close the list without closing the
      modal.
- [ ] **On a phone**, tapping a suggestion must insert it — the list uses `onPointerDown` for
      exactly this reason, and it is the part most likely to be wrong.
- [ ] **Pick a suggestion mid-sentence** and check the caret lands after the `]]`.
- [ ] **Click a finished link** in a saved entry: popover with the description, correctly placed
      near the edges of the window, Escape closes it.
- [ ] **As a player**, a `[[hidden location]]` the DM wrote should read as ordinary text —
      not gold, not clickable, not visibly broken.
- [ ] **The "Show on the map" button** appears only where it should.
- [ ] **The Diary is unchanged otherwise** — this touched `EntryList`, `EntryModal`,
      `GroupedEntries` and `Markdown`, which the whole module shares.

---

## Campaign Links tab, and the share link that kept dying

### Wants your eyes in the browser

- [ ] **The tab itself** — maps in a column, then timelines. Check it reads well with one map and
      with several.
- [ ] **A campaign with nothing shared** should show the "nothing yet" line, not an empty frame.
- [ ] **The links open in a new tab**, and middle-click / copy-link-address behave.
- [ ] **As a player**, confirm you can now reach the map that was 404ing. You may need to press
      Share once more in the Journey Map first — the token that broke is gone, and the new one
      is stable from here on.
- [ ] **As the DM**, confirm the tab shows the same list you expect, and that your unshared maps
      are absent.
- [ ] **On a phone.**

---

## Stat boxes that overwrite, and the floating temp-HP badge

All on screen, so none of it is proved — the tests cover the rules and where each control sits,
not how any of it looks or feels under a thumb.

- [ ] **The stats bar does not change height** when temporary HP appears and disappears. This is
      the whole point of the change; watch the row below it for any shift.
- [ ] **The blue badge sits beside the HP label** and does not collide with ✎ or ⟳, including
      with a three-digit value like `+120`.
- [ ] **Clicking the blue number** opens Manage HP.
- [ ] **Overwrite behaviour** on current HP, AC, Speed and each ability score: click in, the box
      empties and the old value shows in grey behind the cursor; type `8`, it becomes 8.
- [ ] **Click in and click away without typing** — the old value must come back. Try it on every
      one of the nine boxes; this is the risky one.
- [ ] **Type then delete back to empty, then click away** — AC and Speed should end up blank; an
      ability score should fall back to 10.
- [ ] **The ability modifier** should not flicker to `+0` while you clear the score on the way to
      a new one.
- [ ] **Current HP still clamps** to max + temp max when you leave the field.
- [ ] **On a phone** — this is where it should feel best. Tapping a stat and typing a number
      should need no selecting.
- [ ] **Printing** — grey hints should not appear on paper, and the blue temp number should.
- [ ] **The NPC Sheet standalone**, since it is the same component.

---

## HP on the stats bar (PC Sheet → Stats Sheet, and the NPC Sheet)

All of this is on screen, so none of it is proved — the tests cover the arithmetic and that each
control is where it should be, not how any of it looks.

- [ ] **Current HP is gone from ✎ Manage HP** and the dialog opens focused on Max HP.
- [ ] **Typing into current HP inline** still works, and leaving the field still clamps when it
      exceeds max + temp max.
- [ ] **Temporary HP** — set 8 in the dialog. A small blue `+8` should appear above the current
      number, the other six stats should stay on one line, and the HP label should move up
      rather than the number moving down.
- [ ] **Clear it** and the badge disappears with no layout left behind.
- [ ] **A negative temp max** still turns the right half green, and does *not* produce a blue
      badge.
- [ ] **⟳** — appears when wounded or carrying a temporary value, disappears on an untouched
      character and when Max HP is blank. Clicking it clears both temporary values and sets
      current to the base max.
- [ ] **⟳ with a temp max of +10** should heal to the base maximum, not to max + 10.
- [ ] **Printing the stats sheet** — the blue badge should still be legible on the parchment, and
      neither ✎ nor ⟳ should print.
- [ ] **On the NPC Sheet standalone**, since it is the same component.
- [ ] **On a phone**, where the stats bar is seven narrow columns.

---

## Search, group-by, and the duplicated campaign selector

### Wants your eyes in the browser

- [ ] **The campaign selector** on the PC Sheet with a player who has two characters. One entry,
      and — if that is their only campaign — it should now auto-select and hide the selector
      entirely, which it did not before.
- [ ] **The same selector in the Diary, Journey Map and Timeline**, which read the same endpoint.
- [ ] **Search in the journal** — try a word that is only in a body, only in a category, only in a
      location, and only in an author's name. Then a two-word search where the words are in
      different fields.
- [ ] **Search without accents** — type `thea` for an entry mentioning Théa, and `millbrook` both
      ways.
- [ ] **A search matching nothing** says *Nothing matches "…"* rather than going blank.
- [ ] **The count** beside the box ("3 of 17") appears only while filtering.
- [ ] **Group by Location** and **Who wrote it** — alphabetical, with *Nowhere in particular* /
      *Unknown* at the bottom. Switching grouping should leave everything expanded.
- [ ] **Search plus grouping together** — group counts should reflect the filter.
- [ ] **Search in all four diary lists**: the campaign diary (DM), a player's diary seen by the DM
      (per-player tabs), your own diary in the Diary module, and the PC Sheet's Diary tab.
- [ ] **On a phone** — the search box and the group-by selector share a row and should wrap, not
      squash.

---

## Campaign Journal — now filed, dated and on the DM's side too

### Wants your eyes in the browser

- [ ] **The cards read well** — it is the Diary's layout now. Check a long entry, and a card with
      no title.
- [ ] **Grouping and collapse** — make two categories, collapse one, add an entry to it. Check the
      unfiled pile sits at the bottom.
- [ ] **The date picker.** Pick Hammer 30, then switch to Midwinter: the day control should vanish.
      Switch to Alturiak: it should come back at 30. On a Gregorian campaign, pick 31 January then
      switch to February — it should clamp, and show 29 days in 2024 and 28 in 2025.
- [ ] **Clear date** removes the in-game date and the entry still saves.
- [ ] **The category datalist** offers what the campaign already uses, and still lets you type a
      new one.
- [ ] **The location dropdown is alphabetical** — and as a player, still only the public ones.
- [ ] **Manage Campaigns → 📖 Journal.** Same entries as the PC Sheet tab. DM-only ones outlined in
      gold. The ✎ button absent on entries you did not write; ✕ present on all of them.
- [ ] **Switching campaign in Manage Campaigns** reloads the journal rather than showing the
      previous campaign's.
- [ ] **The PC Sheet journal still works** after the refactor that moved it out of `usePcSheet` —
      specifically that switching campaign reloads it.
- [ ] **The Diary is unchanged** — this touched `EntryList` and `GroupedEntries`, which it shares.
      Check a player diary and the campaign diary still group, collapse, read and publish as
      before. One deliberate change: an **empty** diary now says so instead of showing a lone
      "Expand all", and an uncategorised entry no longer drags its heading to the top.
- [ ] **On a phone**, both tabs.

---

## Campaign Journal (new 📖 tab on the PC Sheet)

The server side is verified live. What is **not** yet verified is the tab itself in a browser —
the modal, the date picker, the Markdown rendering and how it looks on a phone.

### Still wants your eyes in the browser

- [ ] **The tab reads well** — who wrote it, where, the in-game date and the real date are all
      legible at a glance, and a long note does not blow the layout out.
- [ ] **The author line for the DM** — the DM has no character, so it shows the username alone.
      Check that reads sensibly at your table.
- [ ] **The Harptos date picker** on a Harptos campaign and on a Gregorian one.
- [ ] **Markdown in the body** — a list, a bold run, and a link.
- [ ] **The location dropdown as a player** — it must offer only public locations, and must not
      offer one the DM has since hidden.
- [ ] **Editing your own entry whose location has since been hidden** — the select will show
      nothing matching, and saving will clear the location. Decide whether that is what you want
      or whether it should hold the old value.
- [ ] **On a phone**, since the PC Sheet is the one surface scoped for mobile.

---

## Campaign export now carries the gear, and the library has multi-select

- [ ] **All/None respects an active search** — it selects what you can see, not the whole library;
      a selection survives typing in the search box.
- [ ] **The print set receives the cards in a usable order.**
- [ ] **A ZIP of a whole chain** — the three same-named tiers arrive as three distinct images matching
      the per-card download.

---

## Print: smaller font floor, and a promise the code never kept

- [ ] **Print a mid-length card at 6px** and judge whether that size is usable at the table at all —
      6px is roughly 1.5mm.

---

## Live preview card fills the panel

- [ ] **Download a PNG and compare it against one from before** — it should be indistinguishable; and
      the flicker during capture is not objectionable.

---

## Item Cards library: grouping, collapsing, and deleting what is in play

- [ ] **Search for a name only a later tier has** — it still finds the item, showing the base row.
- [ ] **Clear on an empty library** is disabled; collapsing a group does not lose your place when you
      then open a card for editing.

---

## Evolving items, and library search

- [ ] **The Evolves from picker with two tiers sharing a name.**
- [ ] **The ▴/▾ controls** are disabled at both ends of a chain; an ordinary non-evolving magic item
      shows no new buttons.
- [ ] **The library search box appears only past five cards**, and chain indenting still reads
      correctly while a filter is active.
- [ ] **Change an item's type on a tier-2 card** — it is still linked afterwards.
- [ ] **The copy behaviour three ways**: an empty new card copies silently; a new card you have typed
      in asks, and declining still links; editing a saved card only links, never overwrites.

---

## SRD descriptions, and the card popping up in the corner

- [ ] **Re-add Alchemist's Fire, Gem, Half-Plate Armor and Potion of Healing** — they were imported by
      the broken mapper and still carry only their cost (or ask for a backfill).
- [ ] **The popover near the right and bottom edges** of the window, and in a scrolled panel; and
      whether "Gem" resolves against the SRD at all.

---

## Security: the last three findings

- [ ] **Saving a character sheet, saving stats from the embedded NPC sheet, uploading a portrait and
      importing a campaign bundle** all still work.
- [ ] **Restart the server mid-session** — the client fetches a new CSRF token and replays the write
      rather than losing your edit.

---

## Inventory: coins, drag, card previews, alignment

- [ ] **The drag ghost and the gold drop-target outline.**
- [ ] **The card popover position** when a panel is scrolled.
- [ ] **The coin fields save on blur.**

---

## Attunement rules

- [ ] **Equip a fourth attunable item** — you get a readable toast, not silence.
- [ ] **The disabled checkbox and its tooltip.**

---

## Touch support and the two overflowing layouts

None of this has been touched by a finger — on a real phone or tablet:

- [ ] **Drag, pinch-to-zoom and release** on the journey map, the Char Tree graph and the Timeline
      canvas; a drag interrupted by the system (a notification, a call) does not leave anything
      half-moved.
- [ ] **Journey map**: pin labels show on tap; the bend handles are big enough to hit; **Finish**
      completes a path or region.
- [ ] **Timeline sidebar**: ↑/↓ reorders; the page does not overflow under the browser bar.
- [ ] **Layouts below `lg`**: Journey Map, Manage Campaigns (master/detail) and the public map
      (map over details) stack instead of overflowing, and the map re-fits on rotate.
- [ ] **PC Sheet**: no single-option selectors for a player with one character; the inventory
      dialog is one column; the stats toolbar wraps.

---

## Release 1.1.1 — the rest of the release

Everything in 1.1.1 that had no check above. Some of it you may already have tried while it was being
built; tick those straight away.

**Running it**
- [ ] `run.sh` with `ID_SECRET` removed from `.env`: stops before building, naming it. With a short
      secret: a warning, and it carries on. With `PORT` missing from `.env`: runs on 3080, no silent exit.
- [ ] `ENABLE_HTTPS=true ./run.sh`: `dnd-tools-caddy` starts, https://localhost:8443 loads and you can
      log in; the banner prints the certificate-trust commands. Without it, no Caddy container.
- [ ] **Build stamp** at the foot of the home page: version, commit and "uncommitted changes" when
      there are some; the server's own line appears only when it differs from the page's.
- [ ] `scripts/check-player-visibility.mjs` against your stack with a player token: all checks pass
      (the hidden-NPC connection check included, now that it is fixed).

**Timeline**
- [ ] As a player: revealed World Timeline events show in a read-only 🌍 World lane; hidden ones and
      your 🔒 private DM timelines never do. Same on the campaign share link.
- [ ] Hover an event: a short preview of its description. Click: the full read-only dialog for a player.
- [ ] Hide or solo players: the graph shrinks to what is left, and Fit follows.
- [ ] Adding, editing or importing an event without a location is refused; old ones show
      **📍 no location — set one** and the campaign export warns about them by name.
- [ ] Import a timeline into the 🔒 DM Private Timeline, and into the 🌍 World Timeline (added to it,
      not a second one).

**Manage Campaigns**
- [ ] **Export part…**: World timeline under *The world*; DM timelines, Session prep and the backlog
      under *This table*. A timeline part brings Locations and NPCs; only DM timelines bring Players.
- [ ] **Generate next session**: in-preparation → *Before it begins*, ready and on-going → *The
      session*, done and skipped stay behind; the confirmation counts each.
- [ ] Search finds Session prep cards (newest session first; an unchanged card says "also in 28–30"),
      Evolution cards and Char Tree connections (by either end's name).
- [ ] Search → **Open in the module** lands on the entry itself, unfolded and highlighted.
- [ ] NPC card: the Relationships block stays on screen and lists lines to characters' relatives.
- [ ] Char Tree zoomed out: the ☠ / ? marks on NPCs are still readable.

**Sheets, homebrew and surveys**
- [ ] Homebrew → *Given to* a character (or 🎒 Inventory → ✨ Gifts from the DM): only that player sees
      it; `[[spell:Name]]` / `[[creature:Name]]` open the card; campaign search finds homebrew.
- [ ] A revealed creature shows players no DM notes.
- [ ] Campaign Links: People and Places in up to four columns.
- [ ] DM Notes: a long note shows **Read more**, which opens it in a pop-up.
- [ ] Survey results: every answer shows its score beside its comment, and who gave it unless anonymous.
- [ ] Survey bubble **Not now**: gone until you sign out and back in, then it returns.
- [ ] Printing a sheet: no survey bubble or toast on the page.
- [ ] Copy buttons work when the app is opened at `http://192.168…`.
- [ ] A disabled button (e.g. *Create* under a taken campaign name) looks disabled.

## Backstory people → NPCs

- [ ] **Link** a relationship to its NPC: on the Char Tree that person is drawn once, as the NPC in the NPC row — no second circle beside the character — with a solid line from the character in the relation's colour, labelled with the relation. An NPC in several backstories gets a line from each character. Someone hung under another relationship (a mentor's children) gets the line from that parent, NPC to NPC when both are linked. Hovering the NPC lists each backstory it is in. A hand-drawn line that only repeats a link (relationship or its owner to that NPC) is not drawn, and a connection to the relationship now ends on the NPC.
- [ ] **NPC row as a tree**: an NPC linked as the child of another linked NPC (a mentor's children) sits in the row below, under its parent, joined by a straight line. Nothing in the NPC row overlaps, and the trees are ordered under the characters they belong to.
- [ ] **Hover to focus**: hovering a line keeps that line and its two ends and dims everything else, with a tooltip naming both ends, the label and whether it is a backstory link, visible or DM only. Hovering a circle keeps it, its lines and the circles at their other ends. Panning clears it, and so does leaving the canvas.
- [ ] **Char Tree list**: the stats show *📜 N backstory links*, and the cross-connections have a fourth column, *📜 Backstory links* ("character · relation → NPC"), filtered by the people search like the rest.
- [ ] **Theme switch, no reload**: with the Timeline open, switch Dark → Light → Slate from the Account menu — the timeline's columns and lines follow at once. Same on Manage Campaigns → Char Tree and the PC sheet's relationship graph.
- [ ] **Three switches for a backstory NPC** (Char Tree → Backstory links, or NPCs → From the characters' backstories): a new link starts hidden — the player's sheet shows only what they wrote. Reveal the link with the NPC still hidden: the player sees the green ring and *a campaign NPC*, no name. Reveal the NPC: the name appears. A DM-only relationship (e.g. a mentor's children) is off the sheet until its link is revealed, then shows read-only — no ✏️ / ×, no *Click to edit* on the graph, *Kept by the DM — read only* in its tooltip. Existing links: every player sees exactly what they did before. *(Verified on a scratch database, including the one-time backfill: 25/25.)*
- [ ] **Export / import keeps each link's reveal**; an older file gets the old rule — revealed where the NPC was public and the relationship not DM only.
- [ ] **Make NPC**: creates a hidden NPC marked with a scroll (*from a backstory*), Private info holds "From X's backstory — type". If the name is taken, the error says so and the picker is set to that NPC.
- [ ] **Keep as backstory**: the row moves to the kept list; *Review again* brings it back.
- [ ] **As the player**: a link to a hidden NPC is invisible on the sheet; reveal the NPC and the relationship's circle gets the green ring and an NPC line in its tooltip.
- [ ] **Char Tree → DM Cross-Connections**: a hand-drawn player→NPC line that a link now covers is marked *↺ repeats a backstory link*. Delete the ones whose label adds nothing.
- [ ] **NPC edit**: Origin can be changed; "Known from the backstories as" lists the linked relationships.
- [ ] **Export → import** a campaign: links, kept flags and origins come back. Re-import a single character sheet: its links stay.

## Timeline event dialog

- [ ] **Reading an event** (click one on any timeline, including a shared link): the dialog is no wider than about 56rem, the date, place and players sit on one line, and the description fills the dialog's width with no large empty area to the right. On a phone it still fits the screen.

## PC Inventory

- [ ] **The equipment-sheet page as a whole** — the four panels, the carry-weight header, the grant
      picker and the SRD combobox, rendered.
- [ ] **A grant reaches an open sheet** — player has Inventory open; the DM grants an item from the
      library and changes their coins: both appear within ~20s, or at once when the player switches
      back to the window. Typing in an inventory field is not interrupted.
- [ ] **Grant from library order** — an evolving item's tiers are listed 1, 2, 3 under its name.

---

## Item Cards — server-side storage

- [ ] **The library both signed in and signed out** — the two paths are deliberately different.

---
