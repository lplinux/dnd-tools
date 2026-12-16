/**
 * pages/ManageCampaigns/tabs/LoreTab.jsx
 *
 * Lore: the things a campaign talks about that have no table of their own —
 * organizations, factions, gods, groups, undated events, notable items.
 *
 * The NPC model, on purpose: a description, what the party knows, the DM's
 * own notes, and a reveal switch that starts hidden. Each one is a `[[Name]]`
 * link target, so it can be linked from any prose and its card lists where
 * it is mentioned. A name already used in prose can be turned into an entry
 * from its card ("Create a Lore entry"); this tab is where it is written up.
 *
 * Loads its own data, like Search and the Encounter tab: nothing else on the
 * page needs the list, and the link index every page holds is refreshed by
 * `announceLinkTargetsChanged` after each change here.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Lock, Pencil, Trash2 } from 'lucide-react';

import { Button, FormField, Modal, Spinner } from '@/components/ui';
import CrossLinkPopover from '@/components/CrossLinkPopover';
import LinkingTextarea from '@/components/LinkingTextarea';
import { campaignsApi } from '@/api/campaigns';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useCrossLinks } from '@/hooks/useCrossLinks';
import { useToast } from '@/hooks/useToast';
import { fold } from '@/data/crossLinks';
import { LORE_KINDS, announceLinkTargetsChanged, loreKind } from '@/data/lore';
import { pointOf } from '@/data/placeCard';

const INPUT_CLS = 'bg-surface2 border border-border2 text-text px-2 py-1.5 rounded-sm text-sm focus:outline-none focus:border-[var(--gold-dim)]';

/** A row as the card wants it: `kind` is the list, the entry's own kind is `lore_kind`. */
const asTarget = (row) => ({ ...row, lore_kind: row.kind, kind: 'lore' });

export default function LoreTab({ campaignId, focusId = null, editRequest = null }) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState('organization');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);   // { id, ...form } | null
  const [saving, setSaving] = useState(false);
  const [card, setCard] = useState(null);         // { target, at } | null

  const { targets, index: linkIndex, targetFor } = useCrossLinks(campaignId);

  const load = useCallback(async () => {
    if (!campaignId) { setRows([]); return; }
    try {
      setRows(await campaignsApi.listLore(campaignId) ?? []);
    } catch (e) {
      toast(e?.message || String(e), 'error');
      setRows([]);
    }
  }, [campaignId, toast]);
  useEffect(() => { setRows(null); load(); }, [load]);

  /** A change that alters what `[[Name]]` resolves to, on every page. */
  const changed = useCallback(() => { announceLinkTargetsChanged(); }, []);

  // A link inside a card: a lore entry opens from this tab's own rows (they
  // carry the DM's notes); anything else from the link index.
  const openLink = useCallback(({ kind, id, name }, e) => {
    const own = kind === 'lore' ? (rows ?? []).find((x) => String(x.id) === String(id)) : null;
    const hit = own ? asTarget(own) : targetFor({ kind, id, name });
    if (hit) setCard({ target: hit, at: { x: e.clientX, y: e.clientY } });
  }, [rows, targetFor]);

  // Arriving from Search or "Edit in Lore": the list narrowed to it and its
  // card open, centred — once.
  const focused = useRef(null);
  useEffect(() => {
    const row = focusId != null && focused.current !== focusId
      && (rows ?? []).find((x) => Number(x.id) === Number(focusId));
    if (!row) return;
    focused.current = focusId;
    setKindFilter('');
    setQuery(row.name);
    setCard({ target: asTarget(row), at: null });
  }, [focusId, rows]);

  const startEdit = (r) => setEditing({
    id: r.id, name: r.name, kind: r.kind,
    description: r.description ?? '', public_info: r.public_info ?? '',
    private_info: r.private_info ?? '',
  });

  // "Edit in Lore" from a card: straight to the edit form, with no card left
  // open over it. Keyed on the request object, which is new per arrival, so
  // asking for the same entry again opens it again.
  const handledEdit = useRef(null);
  useEffect(() => {
    if (!editRequest || handledEdit.current === editRequest || rows === null) return;
    handledEdit.current = editRequest;
    const row = rows.find((x) => Number(x.id) === Number(editRequest.edit));
    if (!row) { toast('That lore entry no longer exists.', 'error'); return; }
    setCard(null);
    startEdit(row);
  }, [editRequest, rows, toast]);

  const shown = useMemo(() => {
    const q = fold(query);
    return (rows ?? []).filter((r) => (!kindFilter || r.kind === kindFilter)
      && (!q || fold(r.name).includes(q) || fold(r.description).includes(q)));
  }, [rows, query, kindFilter]);

  async function add() {
    const name = newName.trim();
    if (!name || adding) return;
    setAdding(true);
    try {
      const row = await campaignsApi.addLore(campaignId, { name, kind: newKind });
      setRows((prev) => [...(prev ?? []), row].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName('');
      changed();
      toast(`Added “${row.name}”. Hidden from players until you reveal it.`);
    } catch (e) {
      toast(e?.message || String(e), 'error');
    } finally { setAdding(false); }
  }

  async function save() {
    if (!editing || !editing.name.trim() || saving) return;
    setSaving(true);
    try {
      const row = await campaignsApi.updateLore(campaignId, editing.id, editing);
      setRows((prev) => (prev ?? []).map((r) => (r.id === row.id ? row : r))
        .sort((a, b) => a.name.localeCompare(b.name)));
      setEditing(null);
      changed();
      toast('Saved.');
    } catch (e) {
      toast(e?.message || String(e), 'error');
    } finally { setSaving(false); }
  }

  async function toggle(row) {
    try {
      const next = await campaignsApi.toggleLoreVis(campaignId, row.id);
      setRows((prev) => (prev ?? []).map((r) => (r.id === next.id ? next : r)));
      changed();
    } catch (e) { toast(e?.message || String(e), 'error'); }
  }

  async function remove(row) {
    const ok = await confirm(
      `Delete “${row.name}”? Its [[links]] stay in your notes and turn back into plain mentions.`,
      { title: 'Delete lore entry', confirmLabel: 'Delete' },
    );
    if (!ok) return;
    try {
      await campaignsApi.removeLore(campaignId, row.id);
      setRows((prev) => (prev ?? []).filter((r) => r.id !== row.id));
      changed();
      toast('Deleted.');
    } catch (e) { toast(e?.message || String(e), 'error'); }
  }

  const ef = (k) => (v) => setEditing((p) => (p ? { ...p, [k]: v } : p));

  if (rows === null) return <div className="flex justify-center py-10"><Spinner /></div>;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[0.7rem] text-text-muted italic">
        Organizations, factions, gods, groups, events and items: anything your notes talk about that
        is not a place or a person. Link one anywhere with <code>[[Name]]</code>; its card lists where
        it is mentioned. New entries are hidden from players until you reveal them.
      </p>

      {/* Add */}
      <div className="flex gap-2 flex-wrap items-end">
        <input value={newName} onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') add(); }}
          placeholder="Name — e.g. The Iron Circle" aria-label="New lore entry name"
          className={`${INPUT_CLS} flex-1 min-w-[12rem]`} />
        <select value={newKind} onChange={(e) => setNewKind(e.target.value)} aria-label="Kind"
          className={INPUT_CLS}>
          {LORE_KINDS.map((k) => <option key={k.id} value={k.id}>{k.icon} {k.label}</option>)}
        </select>
        <Button variant="accent" loading={adding} disabled={!newName.trim()} onClick={add}>Add</Button>
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search lore…" aria-label="Search lore"
          className={`${INPUT_CLS} flex-1 min-w-[12rem]`} />
        <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} aria-label="Filter by kind"
          className={INPUT_CLS}>
          <option value="">All kinds</option>
          {LORE_KINDS.map((k) => <option key={k.id} value={k.id}>{k.icon} {k.label}</option>)}
        </select>
      </div>

      {!rows.length ? (
        <p className="text-text-dim text-sm italic text-center py-6">
          No lore yet. Add one above, or open a dashed <code>[[name]]</code> in your notes and choose
          “Create a Lore entry”.
        </p>
      ) : !shown.length ? (
        <p className="text-text-dim text-sm italic text-center py-6">Nothing matches.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-body border-collapse">
            <thead>
              <tr className="border-b border-border">
                {['', 'Name', 'Kind', 'Description', ''].map((h, i) => (
                  <th key={`${h}-${i}`} className="text-left px-2 py-2 font-display text-[0.7rem] uppercase tracking-wider text-text-dim">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const k = loreKind(r.kind);
                const read = (e) => setCard({ target: asTarget(r), at: pointOf(e) });
                return (
                  <tr key={r.id} className={`border-b border-border hover:bg-surface2 transition-colors ${r.is_public ? '' : 'opacity-60'}`}>
                    <td className="pl-2 pr-1 py-2 w-6">
                      <button type="button" onClick={() => toggle(r)}
                        title={r.is_public ? 'Visible to players — click to hide' : 'Hidden from players — click to show'}
                        aria-label={r.is_public ? `Hide ${r.name} from players` : `Show ${r.name} to players`}
                        className={`transition-colors ${r.is_public ? 'text-gold hover:text-text' : 'text-text-muted hover:text-text'}`}>
                        {r.is_public ? <Globe size={12} /> : <Lock size={12} />}
                      </button>
                    </td>
                    <td className="px-2 py-2 cursor-pointer" onClick={read} title={`Read ${r.name}`}>
                      <strong className="text-text">{r.name}</strong>
                    </td>
                    <td className="px-2 py-2 text-text-dim text-xs whitespace-nowrap cursor-pointer" onClick={read}>
                      {k.icon} {k.label}
                    </td>
                    <td className="px-2 py-2 text-text-dim text-xs max-w-[260px] truncate cursor-pointer" onClick={read}>
                      {r.description ?? ''}
                    </td>
                    <td className="px-2 py-2 whitespace-nowrap">
                      <div className="flex gap-1">
                        <Button variant="default" title="Edit" onClick={() => startEdit(r)}>
                          <Pencil size={11} />
                        </Button>
                        <Button variant="danger" title="Delete" onClick={() => remove(r)}>
                          <Trash2 size={11} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} onSubmit={save}
        title="Edit lore entry" className="!max-w-[95vw] !w-[42rem]">
        {editing && (
          <div className="flex flex-col gap-3">
            <div className="flex gap-2">
              <FormField label="Name" className="flex-1">
                <input value={editing.name} onChange={(e) => ef('name')(e.target.value)}
                  className={`w-full ${INPUT_CLS}`} />
              </FormField>
              <FormField label="Kind">
                <select value={editing.kind} onChange={(e) => ef('kind')(e.target.value)} className={INPUT_CLS}>
                  {LORE_KINDS.map((k) => <option key={k.id} value={k.id}>{k.icon} {k.label}</option>)}
                </select>
              </FormField>
            </div>
            <p className="text-[0.65rem] text-text-muted italic -mt-1">
              Renaming does not rewrite existing <code>[[links]]</code> — they keep the old name and
              become plain mentions of it.
            </p>
            {/* The same three fields as an NPC: who they are, what the party
                knows, and what only you know. Markdown and [[links]] in all. */}
            <FormField label="Description">
              <LinkingTextarea value={editing.description} onChange={ef('description')} targets={targets}
                rows={3} placeholder="What it is. Type [[ to link a place, NPC or other lore."
                className={`w-full resize-y ${INPUT_CLS}`} />
            </FormField>
            <FormField label="What the party knows">
              <LinkingTextarea value={editing.public_info} onChange={ef('public_info')} targets={targets}
                rows={3} className={`w-full resize-y ${INPUT_CLS}`} />
            </FormField>
            <FormField label="Your notes (never shown to players)">
              <LinkingTextarea value={editing.private_info} onChange={ef('private_info')} targets={targets}
                rows={3} className={`w-full resize-y ${INPUT_CLS}`} />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button variant="default" onClick={() => setEditing(null)}>Cancel</Button>
              <Button variant="accent" loading={saving} disabled={!editing.name.trim()} onClick={save}>Save</Button>
            </div>
          </div>
        )}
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
