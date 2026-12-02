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

## Survey results, answer by answer

- [ ] **An attributed survey with scale questions**: under each question, every answer shows its
      score (coloured like the table) next to the comment, the asking, and the player.
- [ ] **A score given with no comment** is listed too, with "No comment."
- [ ] **An anonymous survey**: the same, with no names, listed highest score first.

---

## Tables in Markdown, and journal groups by name

- [ ] On a phone, a wide table scrolls sideways inside the entry, not the whole page.

## Encounter tab — stat blocks to read mid-fight

- [ ] On a phone: one column, the pinned sheet under the main one.

## Homebrew on sheets, export/import, and four fixes

- [-] **Char Tree**: mark a connected NPC dead — a ☠ disc on its circle, *Dead* in its tooltip;
      unknown shows ?. Both in the legend.

## Homebrew — library and spells

- [ ] On a phone: the list, then the spell full width with **‹ All** to go back.

---

## NPC stat blocks

- [ ] **Open the NPCs tab.** Each name has a ⚔ beside it — faint for NPCs with no
      stat block, gold for ones that have. Hovering should say which.
- [ ] **Click a faint one.** A full-screen sheet opens, empty, with a note saying
      there is no stat block yet. The row behind it should NOT also open the
      reading card.
- [ ] **Fill in a name and an AC and press Save.** The note disappears, a Delete
      button appears, and the row's ⚔ turns gold — without the table jumping or
      losing your scroll position.
- [ ] **Close and re-open it.** What you typed is still there.
- [ ] **Use the SRD import inside the sheet** to pull a creature; it should fill
      the fields as it does on a PC sheet.
- [ ] **Print from inside the sheet** — you should get the parchment stat block,
      not the app's dark theme.
- [ ] **Delete the stat block.** The NPC stays, the ⚔ goes faint again.
- [ ] **Delete an NPC that has one** — no error, and no orphan left behind.
- [ ] **Close the stat-block modal** with the ✕, with Escape, and by clicking the
      backdrop. The page must stay up — this used to go black.
- [ ] **Anyone who ticked "needs a sheet" before this release**: those NPCs should
      come up gold, with an empty sheet waiting, rather than losing the mark.
- [ ] **As a player**, nothing about stat blocks should be visible anywhere.
- [ ] **Export and re-import the campaign** — the stat blocks come back with it.

---

## NPC relationships on the card

- [ ] **Click an NPC's name** to open the reading card. Under the notes there is a
      **Relationships** block listing who they are connected to, with → or ← for
      which way the edge points and the label you wrote on the Char Tree.
- [ ] **As the DM** you should see every edge, including ones marked hidden (tagged
      *hidden*) and any notes you wrote on them.
- [ ] **As a player** you should see only the public edges, no notes, no *hidden*
      tags — and no edge pointing at an NPC the party has not met, even if that
      edge itself is public.
- [ ] **An NPC with no relationships** shows no block at all, not an empty one.

---

## Filtering the NPC list

- [ ] **With more than three NPCs**, a row of filters appears under the search box.
- [ ] **Filter by a place** — only NPCs standing there. The list offers only places
      that actually have someone in them, plus *— no location —*.
- [ ] **Filter by status** — Alive should include NPCs you never set a status on.
- [ ] **Filter by Revealed / Not met yet.**
- [ ] **Combine a filter with the search box** — they narrow together.
- [ ] **The count** on the right reads "N of M" and tracks what you do.
- [ ] **Filter everything out** — it should say no NPC matches those filters, not
      "No NPCs yet", and **Clear** should bring them all back.

---

## Markdown in the last few places

- [ ] **A DM note** with `**bold**`, a `- list` and a `# heading` renders them, on
      the DM's view and on the player's shared copy.
- [ ] **A long DM note** (PC Sheet → DM Notes) shows a few lines and **Read more**. Read more
      opens the whole note in a pop-up; Esc or ✕ closes it. A short note has no button.
- [ ] **An inventory item's notes** likewise.
- [ ] **A timeline event's description** likewise — and the quote marks that used
      to wrap it are gone.
- [ ] **Search for a word in a DM note or an event**, open the result: it should
      render the same way the tab does, not show the asterisks.
- [ ] **The NPC list's description column** should still show plain truncated text,
      not rendered markup.
- [ ] **Put markdown in your character's Public Information**, then open the **share
      link** — it should render, not show the asterisks. The editor should say so.
- [ ] **Print the PC sheet** — Public and Private Information render too, in the
      sheet's own type rather than the app's colours, and so do the DM notes.
- [ ] **Search for a word inside Public Information** and open the result: rendered.
      Search for one inside **Story or Traits**: still plain, which is correct.

---

## Granting an item from the library

- [ ] **Open Grant from library** — items are in alphabetical order.
- [ ] **With more than seven**, a search box appears; it matches name, type and
      rarity.
- [ ] **Search for something absent** — a "nothing matches" line, not an empty box.
- [ ] **Grant one, then re-open the modal** — the search box is empty again, not
      still filtered by what you typed last time.
- [ ] **An item that evolves** shows *tier N of M* in gold beside its rarity; an
      ordinary item shows nothing extra.

---

## Item cards: mastery, damage types, labels

- [ ] **Edit a weapon.** There is a **Mastery** select under Properties, offering the eight.
      Pick one; it should show on the card beside the properties, and on a printed card.
- [ ] **Damage Type is chips now** — add two (say Fire and Cold) and check both resolve to an
      SRD lookup on the card, separately.
- [ ] **A long damage line should survive.** Paste something over 60 characters and reopen the
      card; it used to be cut off mid-word.
- [ ] **The labels should read as labels** — bolder than their values, on the preview and on
      the printed card.
- [ ] **Print a card** and confirm nothing about the layout moved.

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

- [ ] **Edit a session** — there are two dates, and only two: *Date played* (the real evening)
      and ONE *in-game date* picker. Set the in-game one; it should show beside the title with
      a 🗓.
- [ ] **Put a timeline event a few days after that date** — it should appear under *Around
      this date*, counted in days.
- [ ] **An event that started before and is still running** should appear too, labelled
      *under way* rather than counted.
- [ ] **An event months away should not appear.** The window is the next 30 days.
- [ ] **Move the session's date** — the list should redraw for the new date, not keep the old.
- [ ] **A session with no in-game date** should show no panel at all, and no error.
- [ ] **Mark a session played.** It should ask for the in-world date, defaulted to the
      campaign's Today marker, and warn in the same box if *What happened* is empty.
- [ ] **After saving**, Settings → Today Marker should read the date you gave.
- [ ] **Mark it Prepared again** — no question, the marker should stay where it was, **and the
      session should keep its date**. Re-open Edit to check; un-marking used to be able to
      clear it.
- [ ] **Edit a played session's date** — the marker should follow the correction.
- [ ] **Open Edit on a session you marked played.** The in-game date should be the one you
      gave in that dialog, in the single picker.
- [ ] **Open Edit on a session with no in-game date** — the year, month and day should all
      read "—", not a blank year beside "Hammer 1".
- [ ] **The Journal's date picker** should behave the same way; it shares the control.
- [ ] **The journal's dates should be unchanged** — it now shares the session's formatter.

---

## NPCs, and two data fixes

- [ ] **Sign out with cards in the Item Cards print set**, then sign in as someone else in the
      same tab. The set should be empty. Your theme should be unchanged.
- [ ] **Export a campaign.** If it is over 50 MB you should get a warning naming the size — and
      the file should still be saved.
- [ ] **Try importing something too large** (or set `BODY_LIMIT_MB=1` and import anything). The
      error should be a readable sentence, not "Unexpected token <".
- [ ] **The NPCs tab**: the eye sits next to each name; dead NPCs show a 💀 skull, unknown a
      question mark, and the living nothing at all. Hovering either should name it.
- [ ] **Open a dead NPC's card** — the same skull should sit beside the name there.
- [ ] **Edit an NPC** — Status and Stat block are in the form, and saving keeps them.
- [ ] **Open an NPC card** — it should be noticeably bigger and easier to read than before.
- [ ] **As a player**: a revealed NPC's card should show the description **and the public
      info** — that is what the party has worked out, and the card is where they read it. No
      private notes, no status, no stat-block marker.
- [ ] **Relationships on a card** — the DM sees all of them with notes; a player sees only the
      ones you have marked public in the Char Tree, and none pointing at someone they have not
      met.

---

## Full-screen dialogs and the bigger type

This one is all eyes — nothing here can be checked by a test.

- [ ] **Open a diary entry, a journal entry and a session card.** Each should fill the screen,
      with the entry text in a centred column rather than edge to edge.
- [ ] **Edit each of them** — the text boxes should be tall, not a thin strip in a big window.
- [ ] **A timeline event, read and edited.** The form should be two columns on a wide screen
      and one on a narrow one; the player and connection lists should be taller than before.
- [ ] **The NPC editor** should be about twice as wide, with roomier description boxes.
- [ ] **Confirms, login and Manage HP should be unchanged** — small is right for them.
- [ ] **Everything should read slightly larger**, and the smallest labels — tab counts, state
      chips, "(you)" — should no longer need squinting.
- [ ] **Print a PC sheet and an item card.** Both should be exactly as before; print is pinned
      to the old basis on purpose. This is the one with a real regression risk.
- [ ] **A `###` heading inside an entry** should look like a heading, not a caption.

---

## Character evolution (🌱 Evolution tab)

- [ ] **Manage Campaigns → 🌱 Evolution.** Pick a character along the top; the three groups
      should each show a count and open on click.
- [ ] **Add a card in each of the three groups**, nest a sub-card under one, and check the
      sub-card stays with its parent's character and group.
- [ ] **There should be no "What they have revealed" group** — that belongs in the Campaign
      Journal as a DM-only entry under its own category. If you had already added one before
      this change, it is now under Learning paths, moved rather than deleted, for you to
      refile.
- [ ] **The third group reads "✨ Homebrew"**, not "Homebrew spells". Anything you filed there
      before the rename should still be in it.
- [ ] **Characters are listed alphabetically**, with 🎲 The party always last.
- [ ] **Switch character** — the cards should follow the selection, and 🎲 The party should
      have its own set.
- [ ] **Mark a parent Done** — its sub-cards should go Done with it. **Mark one Running** —
      only that card should change.
- [ ] **Edit a card that is already Done** — the state must survive the edit.
- [ ] **`[[<NPC name>]]` in a body** should resolve to the NPC card, as it does elsewhere.
- [ ] **Delete a card with sub-cards** — they should all go, without the page reloading or
      jumping to the top.
- [ ] **The private bit, worth checking once:** log in as a player and confirm there is no way
      to reach any of this. There is no route for it, but your eyes are the test that counts.

---

## API tokens, and the TLS switch

### Tokens

- [ ] **Account menu (header) → API Tokens.** It should open a dialog, and be reachable from
      any page and by any logged-in user, not just a DM.
- [ ] **Create one, copy it, close the box** — it should never be shown again, and the list
      should never show the secret.
- [ ] It should **no longer appear** in Manage Campaigns → ⚙️ Settings.
- [ ] **Use it**: `curl -H "Authorization: Bearer dnd_…" http://localhost:3080/api/campaigns`.
      No cookie, no CSRF header, should just work.
- [ ] **A read-only token should refuse a PUT**, and **neither scope should be able to DELETE**.
- [ ] **Revoke one** — whatever was using it should stop immediately.
- [ ] **`used` should fill in** after a call (within a minute; it is written at most once a
      minute on purpose).
- [ ] The three things it must refuse: `/api/tokens`, `/api/auth/change-password`, `/api/users`.
- [ ] **The browser must be unaffected** — logging in, editing, and CSRF should behave exactly
      as before.

### Discovery

- [ ] **`curl -H "Authorization: Bearer dnd_…" .../api/discover`** — should list every route
      with `allowed` true or false, and a `why` on each refusal.
- [ ] **The same call with a read-only token** should mark every POST/PUT/PATCH refused.
- [ ] **Anonymous should get 401.**
- [ ] **As a player** (session), DM-only routes should read `needs role: dm or admin`.
- [ ] Spot-check the promise: pick a route it marks `allowed` and call it; pick one it refuses
      and confirm it really is refused.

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

### Every state cascades

- [ ] **Change a parent card to each of the five states** — every sub-card beneath it, to any
      depth, should take the same state, without the page reloading.
- [ ] **Then change one sub-card on its own** — only that card (and its own sub-cards) change;
      the parent keeps its state.

### Dragging between sections

- [ ] **Drag a beat into *What happened*.** The strip at the foot of each section is the
      target, and it should now appear for a drag that started anywhere — it is the only
      target an empty section has, and *What happened* usually is empty.
- [ ] **It should be labelled "Move to …"** when the drag came from another section, and
      unlabelled when you are just reordering within the one you are in.
- [ ] **Its sub-cards must come too.** Drag a card that has a couple of levels under it and
      check they all land in the new section — a child left behind would simply disappear
      from the page.
- [ ] **Reordering within a section should be exactly as it was.** This is the regression
      risk: the renumbering now runs against the *destination* list.
- [ ] **Dropping a card inside its own subtree is still refused.**
- [ ] **A played session still freezes** — no dragging at all until it is marked Prepared.

### Still Running vs. What happened

- [ ] **Mark a card On-Going, see it in a later session's Still Running, then drag it into
      *What happened*.** It should leave Still Running — it is a record now, not a thread.
      The count beside the session in the list should agree.

### What happened → the Campaign Journal

- [ ] **📖 To journal** on the *What happened* heading. It should appear only when that
      section has cards, and **also on a played session** — that is when you would use it.
- [ ] **The checkbox is an opt-in.** Left alone, the entries land DM-only; a player should
      see nothing. Tick "let the players read these" and they should.
- [ ] **Sub-cards fold into the body** as nested bullets, not as separate entries.
- [ ] **Click it twice.** The second run should write nothing and say so, not double the
      journal.
- [ ] **The session keeps every card** — this copies, it never moves.
- [ ] **No card from the other three sections** should ever appear in the journal.
- [ ] Filed under `Session N` by default; the in-game day is optional, and **day 0 is a real
      date** in this epoch, so it should survive as 0 rather than vanishing.

### Marking a session Played

- [ ] With *What happened* **empty**, it should warn first and explain that Played is
      read-only. Cancelling should leave the session Prepared.
- [ ] With notes written, no warning — straight to the generate-next offer as before.

### The page no longer jumps

- [ ] **Scroll down, edit a card, save.** The page should stay where it is, with the same
      cards expanded. This was the bug: it went back to the top and collapsed everything.
- [ ] **Same for deleting**, including a card with sub-cards — they should all disappear
      without a reload.
- [ ] **Add a sub-card to a collapsed parent** — the parent should open so you can see it.
- [ ] **The section headings should stay visible** while their cards scroll under them, and
      the state menu must still open *over* a heading, not behind it.

### The campaign bundle carries the prep

- [ ] **Export a campaign and reimport it.** The sessions, their cards, the nesting and the
      states should all come back. The confirmation now names how many sessions and cards
      arrived.
- [ ] **An older bundle with no prep in it should still import**, landing zero sessions
      rather than erroring.
- [ ] **The `campaign-sessions` file is unchanged** and still the way to move prep between
      campaigns without the players and maps.

Note for later, not a QA item: the bundle still declares **version 5** although it now carries
a `sessions` key. Nothing reads that number — the import is field-driven — and the unmerged
`npc-management-feature` branch has already claimed 6. It is in `TODO.md` to reconcile when
those branches meet.

---

## Rules lookups on a pinned item card

### Wants your eyes in the browser

- [ ] **Escape closes a pinned card** — and moving the pointer still dismisses an unpinned one.
- [ ] **Click an item in the inventory to pin it**, then click a property — the SRD text should
      open. Hovering alone should still just show the card, unclickable.
- [ ] **A weapon with several properties** — each word separately clickable, commas untouched.
- [ ] **Damage type** likewise.
- [ ] **A homebrew property** the SRD does not have should be plain text, not a link.
- [ ] **The PNG and the Print Set must be unchanged.** Download a card and print a set; neither
      should carry a dotted underline or any other affordance. This is the regression the
      `lookups` default exists to prevent.
- [ ] **The Item Cards creator's live preview** should also be unchanged.
- [ ] **The lookup modal over the pinned card** — it should open above it, and closing it should
      leave the card still pinned.
- [ ] **Offline**, a property should fall back to plain text or an empty modal rather than
      hanging.

---

## Cross-link popover, the party in the filter, SRD lookups, Char Tree filter

### Wants your eyes in the browser

- [ ] **Click a `[[link]]` while reading a journal entry.** The popover must appear ON TOP of
      the entry — this is the bug being fixed, so it is the one to check first. Then press
      Escape, and click outside it, and confirm both dismiss it.
- [ ] **Type `[[` and look for a party member** — they should appear with a 🧝 and *name only*.
      Pick one, save, and confirm the name renders as plain text rather than a link.
- [ ] **The chips look like a field** in the Item Cards form — a bordered box on the dark
      theme, level with the Damage Type input above it, not bare text beside a white browser
      input. Check the NPC sheet's parchment chips are untouched.
- [ ] **Spell suggestions are per level**: type `fire` in the 3rd-level row and only Fireball
      should appear; the cantrip row should offer Fire Bolt and not Fireball.
- [ ] **The cantrip row still has suggestions at all** — level 0 is the one most likely to have
      been filtered away to nothing.
- [ ] **Spells are chips now.** Add one, add a second, remove the first with its ×, and check
      the ⓘ opens its SRD text. Then save, reload, and add another — reopening must not land
      you inside the last spell, which is the bug this replaced.
- [ ] **Free text still works** — type a homebrew spell and press Enter.
- [ ] **A comma also commits**, matching the old habit.
- [ ] **Ten spell levels of chips** — check the table is not noticeably taller or harder to
      scan than the old single-line chip row.
- [ ] **Print the stat sheet**: no × and no ⓘ on paper, for spells *or* Defenses, and no
      "+ Add spell level…" row under the last level.
- [ ] **Item Card properties** behave the same way.
- [ ] **No ⓘ beside Damage Type** in the Item Cards form.
- [ ] **Item card damage type**: the combobox should offer the 13 SRD types and still accept
      free text for homebrew.
- [ ] **Offline behaviour** — with no network, all three fields should behave as plain inputs
      rather than hanging or erroring.
- [ ] **Char Tree filter**: type a player's name and check the chips AND the cross-connection
      columns narrow, that the count reads sensibly, and that **nobody disappears from the
      tree** — the filter is for the lists only.
- [ ] **On a phone**, the three dropdowns: tapping a suggestion must insert it. They use
      `onPointerDown` for exactly this reason and it is the part most likely to be wrong.

---

## Character/player uniqueness, and the diary's hidden names

### Wants your eyes in the browser

- [ ] **After upgrading**, look for any character name ending in ` #<number>` in Players —
      that is a clash the migration renamed and wants a human to resolve. Your main campaign has none.
- [ ] **Try to add a second character for a user who already plays** — the message should name
      the character they already have.
- [ ] **Open your published diary share link as a player** and confirm entries naming
      unrevealed things are absent, not blanked.
- [ ] **Then reveal one** and reload the link — the entry should appear.

---

## Hidden-aware journal, cards, and import-into

### Wants your eyes in the browser

- [ ] **Open a location's card** and check the people listed there are right, with unmet ones
      dimmed.
- [ ] **Click the globe** beside a location — it should open the Journey Map on the right map,
      and NOT also open the card.
- [ ] **Then pick a different map** on that page — it must stay picked, not snap back to the
      one in the URL.
- [ ] **A location with no map** should show no globe at all.
- [ ] **As a player**, open a place in Campaign Links — the people listed must only be ones
      you have met.
- [ ] **Click an NPC row and a location row** in Manage Campaigns — the card should open where
      you clicked, show your private notes, and Escape or a click away should close it.
- [ ] **The pencil should still edit** — clicking the name must not open the editor by accident.
- [ ] **As a player, open Campaign Links**: People and Places, both clickable, and no private
      notes anywhere in the card.
- [ ] **Write a journal entry naming a hidden place**, then check a player cannot see the entry
      at all. Reveal the place; it should appear.
- [ ] **Import a file with a campaign selected** — read the confirmation carefully and check
      the counts match what you expect before accepting.
- [ ] **Cancel that dialog** and confirm it imports as a new campaign instead.
- [ ] **A long NPC description** in the card should scroll rather than run off the screen.

---

## Campaign export / import

### Wants your eyes in the browser

- [ ] **After upgrading**, check the NPCs tab for any name ending in ` #<number>` — that is a
      case clash the migration renamed, and it wants a human to pick the right name.
- [ ] **Export your main campaign, then import the file.** Open the new copy's NPCs tab: descriptions,
      notes and locations should all be there, and the hide/show state should match.
- [ ] **Check the Journal in the copy** — entries, categories, dates, and your DM-only ones.
- [ ] **Import one of your OLD backup files** (pre-v6). It should load without complaint, with
      NPCs as bare hidden names and an empty journal. Nothing should be published.
- [ ] **Open a restored journal entry that points at a hidden location** and confirm it still
      reads as hidden rather than naming the place.
- [ ] **A very large campaign**: the export has no size cap but the import is limited to 50 MB,
      so a big enough campaign can produce a file it cannot re-import. Worth knowing where
      your main campaign sits — check the downloaded file's size.

---

## NPC management

### Wants your eyes in the browser

- [ ] **The NPCs tab** — add a few by comma, then edit one and fill in all four fields.
- [ ] **The eye toggles without the tab flickering** (it patches one row rather than
      reloading the campaign).
- [ ] **Hidden NPCs look hidden** in the list — dimmed, with a closed eye.
- [ ] **The search box** appears once you have more than three, and matches private notes.
- [ ] **As a PLAYER**: an unrevealed NPC's `[[name]]` in a journal entry stays plain text;
      once revealed it becomes a link and the popover shows description and public info, with
      no sign of your private notes.
- [ ] **As a PLAYER**: the Campaign Links tab shows a People section with the revealed ones.
- [ ] **As the DM** on that same tab: you should see all of them, with the hidden ones marked.
- [ ] **Current location** — set it, check it shows in the list; point an NPC at a hidden
      location and confirm the player sees no location at all for them.
- [ ] **A long description** in the list should truncate rather than stretch the row.

---

## Campaign invite links

### Wants your eyes in the browser

- [ ] **Create a link** in Players and check it lands on the clipboard, and that the box warns
      it cannot be shown again.
- [ ] **Open it in a private window** — you should see the campaign name before being asked
      for anything.
- [ ] **Join as a new player**, and confirm you land on the PC Sheet already logged in with
      your character on it.
- [ ] **Open the same link again** — it should say it is spent, with no form.
- [ ] **Invite into an existing empty seat** and check the seat selector only offers empty
      ones.
- [ ] **While logged in as someone else**, open a link: it should offer "join as <you>", and
      "use a different account" should actually honour the credentials you then type.
- [ ] **Revoke** an outstanding invite and confirm the link dies.
- [ ] **Let one expire** (or edit `expires_at`) and check the message reads sensibly.
- [ ] **Unassign a player**: on a row that has a user, pick "— None —" and Save. The User
      column should go to `—`. This was impossible before, so it is the one to check.
- [ ] **The Reassign select should open showing the current user**, not a blank.
- [ ] **Save should be greyed out** until you change the selection.
- [ ] **No DM accounts in either user dropdown** — the Add one or the Reassign one.
- [ ] **If any seat is currently assigned to a DM account**, that row should still show them,
      marked *(not a player)*, and saving without touching it should be impossible.
- [ ] **The Players tab header block** — "Create a character" and "Invite a player" should sit
      side by side in one bordered block with a divider, not stacked.
- [ ] **Narrow the window** — below the md breakpoint they should stack with a horizontal
      divider instead of a vertical one, and nothing should overflow sideways.
- [ ] **With a link showing and invites outstanding**, the right column gets taller than the
      left — check that looks deliberate rather than broken.
- [ ] **On a phone** — this is the one screen a player may well open on one.

---

## Printing the Journal and the Diary

### Wants your eyes in the browser

The whole point of this one is how it looks on paper, so these need a real print preview.

- [ ] **As a PLAYER, print the Journal** from the PC Sheet tab, and **print your Diary** from
      the Diary tab. Both buttons should be there at all.
- [ ] **Search first, then print** — only the matching entries should be on the page, and the
      header should say what it was filtered by.
- [ ] **Change Group by, then print** — the printed headings should follow the selector.
- [ ] **Collapse a group, then print** — it should still print. (Deliberate; say if you want
      the opposite.)
- [ ] **Two columns** should look right, and a short note should not be torn across a column
      or a page.
- [ ] **A long note** will break across columns — check it still reads sensibly.
- [ ] **A heading should never be the last thing on a page.**
- [ ] **A diary with no categories** should print as a plain list, with no "Uncategorised"
      heading over everything.
- [ ] **Markdown**: bold, italics, a bullet list (bullets should actually appear) and a
      blockquote.
- [ ] **Nothing matching the search** — the page should say so rather than printing blank.
- [ ] **Block pop-ups** and press Print: you should get a message, not silence.
- [ ] **As the DM**, print the journal with a DM-only entry in it — it should be marked
      *DM only* on the paper, since the printout leaves the table.
- [ ] **The campaign Diary's own book button is unchanged** — it moved to shared plumbing, so
      check the title page, contents, drop caps and party annex all still come out.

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

## PC Inventory

- [ ] **The equipment-sheet page as a whole** — the four panels, the carry-weight header, the grant
      picker and the SRD combobox, rendered.

---

## Item Cards — server-side storage

- [ ] **The library both signed in and signed out** — the two paths are deliberately different.

---
