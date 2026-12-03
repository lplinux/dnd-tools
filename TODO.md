# TODO

Only open work lives here. Everything that is built and waiting on your QA moved to
[`TOQA.md`](TOQA.md).

---

## Security — noted, not fixed

Standing rule for this repo: findings get written down, not scheduled. The campaign-ownership
and trash-sealing items are **done**, and so are the three that stood here — unvalidated stats
JSON, no login throttling, no CSRF — and now the TLS pair as well: `cookie.secure` and
`trust proxy` are one knob, `TRUST_PROXY_HOPS`, so neither can be set without the other. All of
it is in `TOQA.md`. What is left is what turned up *while* doing them, and none of it was in
scope:

- [ ] **Tailwind 4 migration — five build-time advisories, no patched release.** `braces`,
      `micromatch`, `chokidar` and `fast-glob` are all reached through `tailwindcss`, and there
      is **no patched release** for them — `braces` is vulnerable at `<=3.0.3` and 3.0.3 is the
      latest version there is. The remediation npm offers is `tailwindcss@4`, which is a rewrite
      of the config model rather than a bump, so it is a migration to schedule rather than a fix
      to apply. None of them ships to a browser: they are devDependencies that run at build time
      against your own CSS, so an attacker would already need code in the repo to reach them.
- [ ] **`frontend/package.json` overrides `postcss-selector-parser` to `^7.1.6`** while Tailwind 3
      declares `^6.1.2`. It clears two advisories and the built CSS is byte-identical, so it
      works — but it is a deliberate semver violation and the first thing to drop if a Tailwind
      patch release ever builds oddly.
- [ ] **Weapon cards have no field for the weapon TYPE** — dagger, greatsword, warhammer. It
      is written into the abilities text on most cards, and a local `tidy-weapon-stats` script
      reports it rather than guessing, because the parenthesised part ("Dagger (Finesse, Light,
      Thrown 20/60 ft.)") mixes the type with its properties.
- [ ] **Print: cut marks.** The sheet is centred and the backs line up, but you still cut by
      eye against the card border. Thin marks in the 7.5 mm margin would make the cut
      repeatable — and would show at a glance when a printer is shifting the page.
- [ ] **Print: continuation cards were promised but never built.** `constants.js` and the print
      help text both claimed content "flows across one or more cards" and spills "to another card"
      when it overflows. No such logic exists in `ItemCardPrint.jsx` — a face that still does not
      fit at the minimum font is clipped by `overflow: hidden`, silently. The false claims are now
      corrected, and the floor dropped 8px → 6px, which takes a real 69-card library from 30 clipped cards
      to 4. The remaining four are each ~1.0–1.2× over and still lose their tail.
      Building it properly means paginating the abilities HTML across fixed boxes without
      splitting mid-word or orphaning a heading, and numbering the faces "2/2".

---

## General

Touch input and the two overflowing layouts are **done** — see `TOQA.md`. What is left of
"responsive" is a long tail of smaller fixes, listed here so they are not rediscovered:

- [ ] **Timeline's own layout** — a 256px sidebar plus a 160px gutter is 416px of chrome before
      any timeline is drawn. The sidebar already has a collapse path in CSS (`.sidebar.collapsed`
      plus an 18px `.sb-toggle` rail); it just is not wired to a breakpoint.
- [ ] **PdfViewer** defaults its 240px sidebar open (`sidebarOpen = true`), so it opens wrong on
      a phone. One line — default it from a width check.
      *(The remaining form grids and the `dvh` jitter are listed under "Modals and type" below,
      where the rest of that survey lives.)*
- [ ] **`PcPublic.jsx:32`** — a 120px portrait in a `flex` row with no `flex-wrap`.
- [ ] **`CharTreeTab.jsx`** draws at a hard-coded `H = 560`.
- [ ] **The distance matrix** is an N×N `white-space: nowrap` table — it scrolls on a phone but
      is not usable. Probably wants a different presentation rather than a responsive fix.
- [ ] **SplitView** — four iframes at ~195px each on a phone. Arguably should just say
      "desktop only" rather than be fixed.
---

## Features — planned, or part-built

Most of this was captured before anything was designed. Where a section has since shipped it
says so and keeps only what is still open; the built part is in `CHANGELOG.md`, and whatever
is waiting on your QA is in `TOQA.md`.

### New Modules
#### Homebrew

A DM module for custom content: spells, creatures, items and the rest of the list below.
**Started:** the library, spells, and use/reveal per campaign. See `docs/homebrew/README.md`.

**Decided: a library, not per campaign.** Entries belong to the DM and travel between
campaigns, like item cards already do. Each campaign chooses which entries it uses. Per-campaign
copies would turn one spell used at two tables into two copies that drift apart.

**Data model (sketch)**
- [x] `homebrew_entries` — owned by a **user**: `kind`, `name`, `data JSONB`, `status`
      (draft / playtest / final), a private balance note, and `based_on` (the SRD entry it was
      copied from). One table with a JSON body per kind, each kind validated on write the way
      `validateStats` cleans a stat block — rather than a table per kind.
- [x] `campaign_homebrew` — which entries a campaign uses, and `is_public` (revealed to players),
      the same gate NPCs have.
- [x] Grants — an entry given to a character (`homebrew_grants`). A gifted spell is offered by
      their sheet's picker rather than written into it. Evolution's **✨ Homebrew** items stay
      free text, but can now link to the entry with `[[spell:Name]]`.
- [ ] Version notes per entry ("v2 — damage lowered after session 25"), so players see what changed.

**First slice**
- [x] **Spells**: level, school, casting time, range, components, duration, description, at
      higher levels — the shape `data/spellDetails.js` already reads SRD spells into, so a
      homebrew spell shows in the sheet's spell list and card the same way.
- [x] **Creatures**: reuse the stat-block editor (`StatsSheetFrame`) and `validateStats`. A
      creature is a reusable template; an NPC's stat block can start as a copy of one.
- [x] **Item cards, embedded.** For a logged-in DM the Item Cards library becomes a tab here.
      It is already a per-user library, so this is mostly UI. The public `/item-cards` page stays
      as the standalone tool for anyone not logged in.
- [ ] **Homebrew in every SRD picker**, marked *homebrew*: *(spells done)* spells on the stat sheet, species,
      conditions, damage types, weapon properties. This is what makes it useful during play.
- [ ] **Start from an official entry**: copy an SRD spell or monster and edit it. *(Spells done. Creatures start from an SRD monster inside the sheet.)*
- [x] **Reveal and grant**, per campaign.

**Later — more kinds**
- [ ] Subclasses (to allow import from non official)
- [ ] Feats and backgrounds
- [ ] Supernatural gifts: blessings, charms, boons, curses
- [ ] Conditions and status effects
- [ ] House rules — a readable page for the table (crits, resting, flanking…)

**Later — across every kind**
- [x] `[[spell:Name]]` cross-links opening a card, like NPCs and places (`creature:` too)
- [ ] Printable cards for spells and gifts, reusing the item-card print sheet
- [ ] A balance check against the DMG guidelines (damage by spell level, CR from a stat block)
- [x] Included in campaign search
- [x] Export / import as a standalone library file. *Decided:* not inside the campaign file — a
      sheet carries spell names only, and a name with no homebrew behind it shows no card.

**Open questions**
- [X] A homebrew entry with the same name as an SRD one: show both
- [X] Can players propose homebrew? No

#### Encounters — a full combat tracker (alternative, not planned)

**Shieldmaiden runs combat today** (initiative, damage, conditions, states), so this stays an
option, not a plan. What exists is the read-only **⚔ Encounter** tab: stat blocks two at a time,
switched by key. If the tracker is ever wanted, it would build on that tab:

- [ ] Encounters saved per campaign, optionally linked to a session's prep
- [ ] Combatants from NPC stat blocks, homebrew creatures and the party; "×4" makes four copies,
      each pointing at its stat block (fixes flow into the next fight), with only the fight's
      own state stored: initiative, current/temp HP, conditions, death saves
- [ ] Round and turn tracking; the current turn's stat block opens itself
- [ ] X/day pips (Legendary Resistance, 1/Day actions), suggested from "(N/Day)" in the text
- [ ] Encounter difficulty from CR and party level (XP, multiplier, thresholds)
- [ ] A player view: initiative order and *bloodied* only, by link
- [ ] A short combat log

#### DM Notes

- [ ] A way of taking notes with ideas not linked to a Campaign (like a DM Diary of what I'd like a future Campaign or One Shot to be). This would be the start of a World Building module.

##### PHB & DM Rules - A series of quicklinks for accessing the Official Rules of D&D

- [ ] Accesss to Official books (Maybe upload the PDF into the PDF Viewer or by API calls to SRDs)
- [ ] Quick access to Conditions, Spells, Monsters, rules, etc... Search would be the key here

#### Campaign Poll

- [ ] **Partial import into an existing campaign still refuses** players, maps, DM timelines,
      party events, item cards and Char Tree connections — now *saying* so, rather than dropping
      them. Each needs a matching rule before it can merge (a seat, its account and its stats all
      have to agree), so for those parts, import as a new campaign.
- [ ] **Campaign surveys — follow-ups.** The feature shipped; these did not:
      a player-facing history (they only ever see the form, never what the table said);
      CSV export of a run; a nudge for the players who have not answered, which today means
      telling them yourself; and a multi-select question type — your sixth question ("what
      aspect of play is missing") is still a scale plus a comment box, which collapses five
      different answers into one number.

### PC Sheet — other

- [ ] Prepare for Multi-Class
- [ ] Expand to character creation and level up (automatical, based on D&D rules and not manual)


### Modals and type — **done**, see the CHANGELOG

The entry dialogs are full screen, the timeline event form is two columns, and the type scale
is rooted at 16px with nothing below 10.4px. What is left of the original survey:

- [ ] **`SrdInfo.jsx:77`** — SRD rules text at the 448px default. Left alone by choice; raise
      it if spell descriptions feel cramped in use.
- [ ] **The remaining non-responsive two-column grids**: `ManageCampaigns/tabs/OtherTabs.jsx:229`
      (a 3-col date picker), `NpcSheet/index.jsx:741` and `:808` (inline styles, so unreachable
      by a Tailwind prefix — they need classes), and `timeline.css:325` `.fg`. The two in
      `Timeline/Modals.jsx` are fixed.
- [ ] **Viewport-unit jitter** — `85vh`/`88vh`/`92vh` on modals resize as the mobile address
      bar hides and reappears. Nothing uses `dvh`. The new full-screen dialogs inherit this.

---

## Small Fixes:
- [ ] A folded heading stays folded when changing accounts. It should not (if possible).
- [X] NPC Sheet: **Fill in a name and an AC and press Save.** The note disappears, a Delete
      button appears, and the row's ⚔ turns gold — without the table jumping or
      losing your scroll position. This is not automatic. I need to refresh the browser for the icon to change.
      *Fixed in 1.1.1: Manage Campaigns now passes the NPC tab the `patchNpc` it calls, so the ⚔ turns gold on save.*
- [ ] Search NPC box should be smaller, so all the filters are side by side.
      *Still open in 1.1.1: the search box is full width, with the filters on the row below.*
- [ ] Share timeline button colors are wrong and doesn't show clearly. Also, the copy pup up is from the browser and it's not following the other copy standards
      *Still open in 1.1.1: the Share button still confirms with the browser's `alert` / `prompt` (Timeline → PrivSelBar).*
- [ ] Session Prep, *in-game date* picker should allow to set "Today" as fast selector
      *Still open in 1.1.1.*
- [ ] Session Prep, **Edit a played session's date** — the marker should follow the correction. Today's marker is moved 1 day before the selected date and that's wrong
      *Not verified in 1.1.1 — needs a reproduction.*
- [ ] **Manage Campaigns → 🌱 Evolution.** Pick a character along the top; the three groups should each show a count and open on click. Count should appear with the name and not on the opposite side
      *Still open in 1.1.1: the count is still on the far side of the heading.*
- [ ] **Mark a card On-Going, see it in a later session's Still Running, then drag it into *What happened*.** It should leave Still Running — it is a record now, not a thread. The count beside the session in the list should agree. This is not happening. The still running from "previous session" continues appearing.
      *Partly addressed in 1.1.1: a card filed under What happened in the session it lives in no longer
      counts. Not yet covered: dragging the COPY in a later session — the original in the earlier
      session is still on-going and keeps the thread alive. Needs a retest and probably a fix.*
- [X] Note for later, not a QA item: the bundle still declares **version 5** although it now carries a `sessions` key. Nothing reads that number — the import is field-driven — and the unmerged `npc-management-feature` branch has already claimed 6. It is in `TODO.md` to reconcile when those branches meet. - Not sure what this is, but fix it
      *Resolved: the branches have met and the bundle is version 14 in 1.1.1. The number is only
      informational — import reads the fields, not the version — so nothing else to fix.*

---

## Personal Work:
- [ ] Set new Pins for locations
- [ ] Build a map with the locations
- [X] Fix manual connections from Players to NPCs
- [X] Import missing NPCs from Players Relationships
- [ ] Update psql to version 16