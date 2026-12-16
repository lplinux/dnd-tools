/**
 * pages/ManageCampaigns/tabs/NpcsTab.jsx
 *
 * NPCs, managed the way locations are: a table with a visibility toggle, an
 * edit modal, and delete. It replaces the chip list that could only add and
 * remove a name.
 *
 * The three text fields have different audiences, and the modal says so
 * rather than leaving the DM to guess:
 *   Description  — who they are. Players see it once the NPC is revealed.
 *   Public info  — what the party has learned. Same terms.
 *   Private info — never leaves the server for a player.
 *
 * Both of the first two reach a player through the cross-link CARD, not
 * through this table — which lists name, description and location only.
 * That is worth knowing before concluding a field is not reaching them.
 *
 * Bulk add stays, because naming six NPCs before a session is still the
 * common case and a modal per name would be worse. Everything else is filled
 * in later, when they turn out to matter.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, MapPin, Pencil, Trash2, Swords, Skull, CircleHelp, ScrollText, Link2 } from 'lucide-react';

import { Button, Modal, FormField, Spinner } from '@/components/ui';
import StatsSheetFrame from '@/components/StatsSheetFrame';
import { campaignsApi } from '@/api/campaigns';
import { useToast } from '@/hooks/useToast';
import CrossLinkPopover from '@/components/CrossLinkPopover';
import LinkingTextarea from '@/components/LinkingTextarea';
import { useCrossLinks } from '@/hooks/useCrossLinks';
import { useConfirm } from '@/contexts/ConfirmContext';
import { homebrewApi } from '@/api/homebrew';
import BackstoryPeoplePanel from './BackstoryPeoplePanel';

/**
 * Alive, dead, or nobody knows.
 *
 * `unknown` is the DM saying the party has reason to wonder — not a blank.
 * Only `alive` is left unmarked in the list, because almost everyone is and
 * a badge on every row would say nothing.
 *
 * Icons rather than the `†` and `?` these started as: a dagger is a weapon
 * before it is a death notice, and both read as punctuation at the end of a
 * name. A skull is unambiguous at a glance down a list, which is the whole
 * job — and it carries a title and a label for anyone not reading glyphs.
 */
const LIFE = {
  alive:   { label: 'Alive',   Icon: null,       cls: '' },
  dead:    { label: 'Dead',    Icon: Skull,      cls: 'text-danger' },
  unknown: { label: 'Unknown', Icon: CircleHelp, cls: 'text-text-muted' },
};

/** The marker beside a name, or nothing at all for the living. */
function LifeMark({ state, size = 13 }) {
  const life = LIFE[state];
  if (!life?.Icon) return null;
  const { Icon } = life;
  return (
    <Icon
      size={size}
      className={`${life.cls} flex-shrink-0`}
      aria-label={life.label}
      title={life.label}
    />
  );
}

const INPUT_CLS = 'w-full bg-surface2 border border-border2 text-text px-2 py-1.5 rounded-sm text-sm focus:outline-none focus:border-[var(--gold-dim)]';

/** A filter select: narrow, quiet, and the same height as the search box. */
const FILTER_CLS = 'bg-surface2 border border-border2 text-text px-2 py-1.5 rounded-sm '
  + 'text-xs focus:outline-none focus:border-[var(--gold-dim)]';

/*
 * The sentinel for "standing nowhere". A location can be called anything,
 * so this cannot be a name — but it CAN be a string no name survives as,
 * since a location's name is trimmed and non-empty.
 */
const NO_LOCATION = '\u0000none';

/** "Aria's uncle; Bram's sister" — the backstory relationships that are this NPC. */
function knownFrom(n) {
  return (n.backstory_links ?? [])
    .map((l) => (l.relation_type ? `${l.of_name}'s ${l.relation_type}` : `${l.of_name}'s ${l.name}`))
    .join('; ');
}

/*
 * The mark beside a name for where this NPC came from. A scroll for one
 * promoted from a player's backstory; a chain for one of the setting's own
 * who also appears in a backstory. Nothing for the rest — most rows.
 */
function OriginMark({ n }) {
  const from = knownFrom(n);
  if (n.origin === 'backstory') {
    return (
      <ScrollText size={12} className="text-gold flex-shrink-0" aria-label="From a backstory"
        title={`From a player's backstory${from ? ` — ${from}` : ''}`} />
    );
  }
  if (from) {
    return <Link2 size={12} className="text-text-muted flex-shrink-0" aria-label="In a backstory" title={`Also ${from}`} />;
  }
  return null;
}

export default function NpcsTab({ npcs, locations = [], campaignId, actions, focusId = null }) {
  const confirm = useConfirm();
  const { toast } = useToast();
  const [input, setInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(null);     // null = modal shut
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  /*
   * Three narrowings, all answering "which of these do I need right now".
   * Empty string means "any", so one falsy check covers both the control
   * and the predicate below.
   */
  const [fLoc, setFLoc] = useState('');
  const [fLife, setFLife] = useState('');
  const [fMet, setFMet] = useState('');
  const [fOrigin, setFOrigin] = useState('');
  // The read-only card, opened by clicking a row. Reading an NPC and editing
  // one are different intents, and the edit modal is a poor reader: it is a
  // stack of textareas. The pencil still opens that.
  const [card, setCard] = useState(null);   // { target, at } | null
  // `[[Name]]` in an NPC's text: typed with suggestions, followed from the card.
  // An NPC link opens the full row from this tab (your private notes included,
  // which the link index does not carry); anything else comes from the index.
  const { targets: linkTargets, index: linkIndex, targetFor } = useCrossLinks(campaignId);
  const openLink = useCallback(({ kind, id, name }, e) => {
    const own = kind === 'npc' ? npcs.find((x) => String(x.id) === String(id)) : null;
    const hit = own ? { ...own, kind: 'npc' } : targetFor({ kind, id, name });
    if (hit) setCard({ target: hit, at: { x: e.clientX, y: e.clientY } });
  }, [npcs, targetFor]);
  // Arriving from Search on one NPC: the list narrowed to them and their card
  // open, once — the DM can clear the filter like any other.
  const focused = useRef(null);
  useEffect(() => {
    const n = focusId != null && focused.current !== focusId && npcs.find((x) => Number(x.id) === focusId);
    if (!n) return;
    focused.current = focusId;
    setFLoc(''); setFLife(''); setFMet(''); setFOrigin('');
    setQuery(n.name);
    // No pointer to open beside: centred (CrossLinkPopover, at = null).
    setCard({ target: { ...n, kind: 'npc' }, at: null });
  }, [focusId, npcs]);
  // The NPC whose stat block is open, and that sheet once it has loaded.
  const [sheetFor, setSheetFor] = useState(null);
  const [sheet, setSheet] = useState(null);     // { exists, stats } | null

  const sorted = useMemo(
    () => [...npcs].sort((a, b) => a.name.localeCompare(b.name)),
    [npcs],
  );

  // Matches on everything the DM can see, private notes included — this is
  // the DM's own tab, and "which one was the innkeeper" is the question.
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter((n) => {
      if (q && ![n.name, n.description, n.public_info, n.private_info, n.location_name]
        .some((v) => String(v ?? '').toLowerCase().includes(q))) return false;
      // NONE is its own choice, not the absence of one: "who is unplaced"
      // is a real question when you are tidying up a campaign.
      if (fLoc && (fLoc === NO_LOCATION ? n.location_name : n.location_name !== fLoc)) return false;
      // An NPC with no life_state is alive — the column defaults to it, and
      // every NPC that predates the column has null.
      if (fLife && (n.life_state ?? 'alive') !== fLife) return false;
      if (fMet && String(!!n.is_public) !== fMet) return false;
      if (fOrigin && (n.origin ?? 'campaign') !== fOrigin) return false;
      return true;
    });
  }, [sorted, query, fLoc, fLife, fMet, fOrigin]);
  // Only worth a filter once some NPC came from a backstory.
  const anyBackstory = useMemo(() => sorted.some((n) => n.origin === 'backstory'), [sorted]);

  /*
   * Built from the NPCs themselves rather than from `locations`, so the
   * list cannot offer a place that would return nothing. The campaign has
   * far more locations than it has NPCs standing in them.
   */
  const placeOpts = useMemo(() => {
    const names = [...new Set(sorted.map((n) => n.location_name).filter(Boolean))];
    return names.sort((a, b) => a.localeCompare(b));
  }, [sorted]);

  const anyFilter = !!(query.trim() || fLoc || fLife || fMet || fOrigin);
  const clearFilters = () => { setQuery(''); setFLoc(''); setFLife(''); setFMet(''); setFOrigin(''); };

  const locationOpts = useMemo(
    () => [...locations].sort((a, b) => a.name.localeCompare(b.name)),
    [locations],
  );

  /*
   * The blob is fetched when the sheet is opened, never with the list: it
   * is a kilobyte of JSON per NPC and the list only ever needed the
   * yes/no that `has_sheet` already carries.
   */
  useEffect(() => {
    setSheet(null);
    if (!sheetFor) return undefined;
    let alive = true;
    campaignsApi.npcSheet(campaignId, sheetFor.id)
      .then((r) => { if (alive) setSheet(r ?? { exists: false, stats: {} }); })
      .catch((e) => { if (alive) { toast(e.message, 'error'); setSheetFor(null); } });
    return () => { alive = false; };
  }, [sheetFor, campaignId, toast]);

  /*
   * Saving is what CREATES the sheet — there is no separate "generate"
   * step, because an empty sheet nobody has typed into is indistinguishable
   * from no sheet at all. The list is patched rather than refetched so the
   * row's icon lights up without the table remounting underneath the modal.
   */
  const saveSheet = useCallback(async (payload) => {
    const r = await campaignsApi.saveNpcSheet(campaignId, sheetFor.id, payload);
    setSheet(r);
    actions.patchNpc?.(sheetFor.id, { has_sheet: true });
    return r;
  }, [campaignId, sheetFor, actions]);

  /*
   * Your homebrew creatures, offered as a starting point for a stat block.
   * Fetched when the dialog opens, not with the page: most visits to the
   * NPC list never open one.
   */
  const [creatures, setCreatures] = useState([]);
  useEffect(() => {
    if (!sheetFor) return undefined;
    let alive = true;
    homebrewApi.list('creature')
      .then((rows) => { if (alive) setCreatures((rows ?? []).sort((a, b) => a.name.localeCompare(b.name))); })
      .catch(() => { if (alive) setCreatures([]); });
    return () => { alive = false; };
  }, [sheetFor]);

  /** Copy a creature into this NPC's stat block — a copy, so the two can differ. */
  async function startFromCreature(id) {
    const c = creatures.find((x) => String(x.id) === String(id));
    if (!c) return;
    if (sheet?.exists && !await confirm(
      `Replace ${sheetFor.name}'s stat block with a copy of ${c.name}?`,
      { title: 'Start from a creature', confirmLabel: 'Replace' })) return;
    try {
      await saveSheet({ ...c.data, char_name: sheetFor.name });
      toast(`${sheetFor.name} now starts from ${c.name}.`, 'success');
    } catch (e) { toast(e.message, 'error'); }
  }

  async function removeSheet() {
    if (!await confirm(`Delete ${sheetFor.name}'s stat block? The NPC stays.`,
      { title: 'Delete stat block', confirmLabel: 'Delete' })) return;
    try {
      await campaignsApi.deleteNpcSheet(campaignId, sheetFor.id);
      actions.patchNpc?.(sheetFor.id, { has_sheet: false });
      setSheetFor(null);
      toast('Stat block deleted', 'success');
    } catch (e) { toast(e.message, 'error'); }
  }

  async function handleAdd() {
    const names = input.split(',').map((n) => n.trim()).filter(Boolean);
    if (!names.length) return;
    setAdding(true);
    try { await actions.addNpcs(names); setInput(''); }
    finally { setAdding(false); }
  }

  function openEdit(n) {
    setError(null);
    setForm({
      id: n.id,
      name: n.name ?? '',
      description: n.description ?? '',
      public_info: n.public_info ?? '',
      private_info: n.private_info ?? '',
      current_location_id: n.current_location_id ?? '',
      life_state: n.life_state ?? 'alive',
      origin: n.origin ?? 'campaign',
      known_from: knownFrom(n),
    });
  }

  async function save() {
    if (!form.name.trim()) { setError('Name required'); return; }
    setSaving(true);
    setError(null);
    try {
      await actions.editNpc(form.id, {
        name: form.name.trim(),
        description: form.description,
        public_info: form.public_info,
        private_info: form.private_info,
        current_location_id: form.current_location_id || null,
        life_state: form.life_state,
        origin: form.origin,
      });
      setForm(null);
    } catch (e) {
      // A duplicate name is the one failure worth keeping the modal open for.
      setError(e?.message || 'Could not save');
    } finally { setSaving(false); }
  }

  async function remove(n) {
    if (await confirm(`Delete "${n.name}"?`, { title: 'Delete NPC', confirmLabel: 'Delete' })) {
      actions.deleteNpc(n.id);
    }
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setText = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-3">
      <div className="flex gap-2 flex-wrap">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          placeholder="Name, Name… (comma-separated)"
          className={INPUT_CLS + ' flex-[2] min-w-[160px]'}
        />
        <Button variant="accent" loading={adding} onClick={handleAdd}>Add</Button>
      </div>

      {/* The backstory review sits under the add box: both are "who is in
          this campaign", and the review is how a backstory person becomes an
          NPC without being typed in twice. */}
      <BackstoryPeoplePanel campaignId={campaignId} npcs={npcs} onNpcsChanged={actions.reloadNpcs} />

      <p className="text-text-muted text-xs italic">
        New NPCs start <strong>hidden</strong>. Click the eye to reveal one once the party has
        met them — they then appear in <code>[[cross-links]]</code> and on the players&apos;
        Campaign Links tab, with their description and public info.
      </p>

      {sorted.length > 3 && (
        // One row: the search box takes what the filters leave, within limits,
        // and only wraps them below on a narrow screen.
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search NPCs…"
            aria-label="Search NPCs"
            className={`${INPUT_CLS} !w-auto flex-1 min-w-[10rem] max-w-[22rem]`}
          />
          <div className="contents">
            {/* Only offered when there is something to narrow BY. A place
                filter on a campaign where nobody has a location is a
                control that can only ever return the same list. */}
            {placeOpts.length > 1 && (
              <select value={fLoc} onChange={(e) => setFLoc(e.target.value)}
                aria-label="Filter by location" className={FILTER_CLS}>
                <option value="">Anywhere</option>
                {placeOpts.map((p) => <option key={p} value={p}>{p}</option>)}
                <option value={NO_LOCATION}>— no location —</option>
              </select>
            )}
            <select value={fLife} onChange={(e) => setFLife(e.target.value)}
              aria-label="Filter by status" className={FILTER_CLS}>
              <option value="">Any status</option>
              <option value="alive">Alive</option>
              <option value="dead">Dead</option>
              <option value="unknown">Unknown</option>
            </select>
            <select value={fMet} onChange={(e) => setFMet(e.target.value)}
              aria-label="Filter by whether the party has met them" className={FILTER_CLS}>
              <option value="">Met or not</option>
              <option value="true">Revealed</option>
              <option value="false">Not met yet</option>
            </select>
            {anyBackstory && (
              <select value={fOrigin} onChange={(e) => setFOrigin(e.target.value)}
                aria-label="Filter by where they came from" className={FILTER_CLS}>
                <option value="">Any origin</option>
                <option value="campaign">The setting&apos;s own</option>
                <option value="backstory">From a backstory</option>
              </select>
            )}
            {anyFilter && (
              <button type="button" onClick={clearFilters}
                className="text-[0.7rem] text-text-muted hover:text-gold underline">
                Clear
              </button>
            )}
            <span className="ml-auto text-[0.7rem] text-text-muted">
              {shown.length} of {sorted.length}
            </span>
          </div>
        </div>
      )}

      {!shown.length ? (
        <p className="text-text-dim text-sm italic text-center py-6">
          {/* Which it is matters: "nothing matches" with a filter set is a
              different problem from an empty campaign, and the fix is a
              click away rather than a day's writing. */}
          {!sorted.length ? 'No NPCs yet.'
            : anyFilter ? 'No NPC matches those filters.'
              : 'No NPCs yet.'}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-body border-collapse">
            <thead>
              <tr className="border-b border-border">
                {['Name', 'Description', 'Currently at', ''].map((h) => (
                  <th key={h} className="text-left px-2 py-2 font-display text-[0.7rem] uppercase tracking-wider text-text-dim">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((n) => (
                <tr
                  key={n.id}
                  className={`border-b border-border hover:bg-surface2 transition-colors ${n.is_public ? '' : 'opacity-60'}`}
                >
                  {/* The name and description open the card; the controls to
                      their right keep their own handlers and are not nested
                      inside this one. */}
                  {/* Seen sits WITH the name, not in a column of its own:
                      revealing a handful of people after a session means
                      reading down the names, and the eye was three columns
                      away from the thing being read. */}
                  <td className="px-2 py-2">
                    <span className="flex items-center gap-2">
                      <button
                        onClick={() => actions.toggleNpcVisibility(n.id)}
                        title={n.is_public
                          ? 'The party has met them — click to hide again'
                          : 'Not met yet — click to reveal'}
                        aria-label={n.is_public ? `Hide ${n.name}` : `Reveal ${n.name}`}
                        className={`flex-shrink-0 px-1.5 py-0.5 rounded-sm border transition-colors ${
                          n.is_public
                            ? 'bg-[var(--gold-dim)] border-border2 text-text'
                            : 'bg-surface2 border-border text-text-muted'
                        }`}
                      >
                        {n.is_public ? <Eye size={12} /> : <EyeOff size={12} />}
                      </button>
                      <strong
                        className="text-text cursor-pointer"
                        onClick={(e) => setCard({ target: { ...n, kind: 'npc' }, at: { x: e.clientX, y: e.clientY } })}
                        title={`Read ${n.name}`}
                      >
                        {n.name}
                      </strong>
                      <LifeMark state={n.life_state} />
                      <OriginMark n={n} />
                      {/* Both states are the same control, because they are
                          the same intent — "show me this one's numbers". An
                          NPC with no sheet gets a faint sword that makes one
                          on the way in, rather than a separate Add button
                          taking a column from forty rows that do not need it. */}
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setSheetFor(n); }}
                        title={n.has_sheet ? `Open ${n.name}'s stat block` : `Create a stat block for ${n.name}`}
                        aria-label={n.has_sheet ? 'Open stat block' : 'Create stat block'}
                        className={`flex-shrink-0 leading-none ${n.has_sheet
                          ? 'text-gold hover:text-text'
                          : 'text-border2 hover:text-text-muted'}`}
                      >
                        <Swords size={11} />
                      </button>
                    </span>
                  </td>
                  <td
                    className="px-2 py-2 text-text-dim text-xs max-w-[220px] truncate cursor-pointer"
                    onClick={(e) => setCard({ target: { ...n, kind: 'npc' }, at: { x: e.clientX, y: e.clientY } })}
                  >
                    {n.description || ''}
                  </td>
                  <td className="px-2 py-2 text-text-dim text-xs whitespace-nowrap">
                    {n.location_name
                      ? <span className="inline-flex items-center gap-1"><MapPin size={10} />{n.location_name}</span>
                      : '—'}
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap">
                    <div className="flex gap-1">
                      <Button variant="default" onClick={() => openEdit(n)} title={`Edit ${n.name}`}>
                        <Pencil size={11} />
                      </Button>
                      <Button variant="danger" onClick={() => remove(n)} title={`Delete ${n.name}`}>
                        <Trash2 size={11} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Buttons inside the body, and onSubmit for Enter — this Modal takes
          no footer slot, and LocationsTab does the same. */}
      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        onSubmit={save}
        title={form?.name ? `Edit ${form.name}` : 'Edit NPC'}
        /* Three long textareas — description, public and private — were
           cramped even at 672px. Three quarters of the screen (a little more
           on a narrow one), and nearly its full height. `!` because Modal's
           own max-w-md / max-h-[85vh] would otherwise win on stylesheet order. */
        className="!max-w-[max(75vw,min(48rem,94vw))] !max-h-[92vh]"
      >
        {form && (
          <div className="flex flex-col gap-3">
            {/* Name, place and status on one row once there is room for it. */}
            <div className="grid grid-cols-1 lg:grid-cols-[2fr_2fr_1fr_1fr] gap-3">
              <FormField label="Name">
                <input type="text" value={form.name} onChange={set('name')} className={INPUT_CLS} maxLength={255} />
              </FormField>

              <FormField label="Currently at">
                <select
                  value={form.current_location_id ?? ''}
                  onChange={set('current_location_id')}
                  className={INPUT_CLS}
                >
                  <option value="">— Nowhere in particular —</option>
                  {locationOpts.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}{l.is_public ? '' : ' (hidden)'}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Status">
                <select value={form.life_state} onChange={set('life_state')} className={INPUT_CLS}>
                  {Object.entries(LIFE).map(([id, v]) => (
                    <option key={id} value={id}>{v.label}</option>
                  ))}
                </select>
              </FormField>

              <FormField label="Origin">
                <select value={form.origin} onChange={set('origin')} className={INPUT_CLS}>
                  <option value="campaign">The setting&apos;s own</option>
                  <option value="backstory">From a backstory</option>
                </select>
              </FormField>
            </div>
            {form.known_from && (
              <p className="text-text-dim text-xs -mt-1">
                <Link2 size={11} className="inline mr-1" />
                Known from the backstories as: <strong>{form.known_from}</strong>
              </p>
            )}
            <p className="text-text-muted text-[0.7rem] -mt-1">
              Currently at: change it as they move. Their journey over time comes from timeline
              events tagged with them, and is drawn on the journey map.
            </p>

            <FormField label="Description">
              <LinkingTextarea value={form.description} onChange={setText('description')} targets={linkTargets} rows={7} className={INPUT_CLS} />
              <p className="text-text-muted text-[0.7rem] mt-1">
                Who they are. Players see this once the NPC is revealed. Type [[ to link a place
                or NPC — a hidden one stays plain text for players until you reveal it.
              </p>
            </FormField>

            {/* Side by side when wide: what the party knows next to what only the DM does. */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <FormField label="Public info">
                <LinkingTextarea value={form.public_info} onChange={setText('public_info')} targets={linkTargets} rows={12} className={INPUT_CLS} />
                <p className="text-text-muted text-[0.7rem] mt-1">
                  What the party has learned. Players see this too, on the card — not in the
                  table above, which shows the description only.
                </p>
              </FormField>

              <FormField label="Private info">
                <LinkingTextarea value={form.private_info} onChange={setText('private_info')} targets={linkTargets} rows={12} className={INPUT_CLS} />
                <p className="text-text-muted text-[0.7rem] mt-1">
                  Yours alone. Never sent to a player, revealed or not.
                </p>
              </FormField>
            </div>

            {error && <p className="text-danger text-sm">{error}</p>}

            <div className="flex gap-2 justify-end">
              <Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button>
              <Button variant="accent" loading={saving} onClick={save}>Save</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Full screen: it is a stat block, and the embedded sheet is laid out
          for a page rather than a column. */}
      <Modal
        open={!!sheetFor}
        onClose={() => setSheetFor(null)}
        title={sheetFor ? `⚔ ${sheetFor.name} — stat block` : ''}
        className="!max-w-[95vw] !w-[95vw] !max-h-[92vh]"
      >
        {/* `sheetFor &&` is load-bearing, not defensive. JSX evaluates
            children before Modal is called, so this block still runs on the
            render where closing set `sheetFor` to null — and `sheet` is
            still the old object then, because the effect that clears it has
            not run yet. Reading `sheetFor.id` there threw, and with no error
            boundary above this, the whole page went black. */}
        {sheetFor && (!sheet ? (
          <div className="py-10 text-center"><Spinner /></div>
        ) : (
          <div className="flex flex-col gap-2 h-[78vh]">
            {!sheet.exists && (
              <p className="text-text-muted text-xs italic flex-shrink-0">
                No stat block yet. Fill in what you need — a name, an AC and a
                few actions is a usable one — and press Save. You can pull a
                creature from the SRD inside the sheet rather than typing it.
              </p>
            )}
            {creatures.length > 0 && (
              <label className="flex items-center gap-2 text-xs text-text-dim flex-shrink-0">
                Start from one of your creatures
                <select value="" onChange={(e) => startFromCreature(e.target.value)}
                  className="bg-surface2 border border-border2 text-text px-1.5 py-1 rounded-sm text-xs">
                  <option value="">— pick a homebrew creature —</option>
                  {creatures.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            )}
            <div className="flex-1 min-h-0 border border-border rounded-sm overflow-hidden">
              <StatsSheetFrame
                stats={sheet.stats}
                onSave={saveSheet}
                frameId={`npc=${sheetFor.id}`}
                campaignId={campaignId}
                title={`${sheetFor.name} stat block`}
                autoHeight={false}
              />
            </div>
            {sheet.exists && (
              <div className="flex justify-end flex-shrink-0">
                <Button variant="danger" onClick={removeSheet}>Delete stat block</Button>
              </div>
            )}
          </div>
        ))}
      </Modal>

      <CrossLinkPopover
        target={card?.target ?? null}
        at={card?.at}
        campaignId={campaignId}
        links={linkIndex}
        onLinkClick={openLink}
        onClose={() => setCard(null)}
      />
    </div>
  );
}
