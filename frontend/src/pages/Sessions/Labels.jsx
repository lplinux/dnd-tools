/**
 * pages/Sessions/Labels.jsx
 *
 * Labels on backlog and session cards: the chips a card shows, the picker in
 * a card's edit form, and the manager where the DM shapes the set.
 *
 * Two kinds, and the difference is the point. A label in a GROUP (Type,
 * When…) answers a question about the card, so a card has one answer per
 * group and the backlog can be grouped by it. A free TAG (small, big…) is a
 * remark: any number, filterable, never a shelf.
 */

import { useState } from 'react';
import { Pencil, Trash2, X } from 'lucide-react';

import { Button, Modal } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { useConfirm } from '@/contexts/ConfirmContext';
import { labelsApi } from '@/api/labels';
import { announceLabelsChanged, groupLabels, labelsOf, tagHue, toggleLabel } from '@/data/labels';

const INPUT = [
  'bg-surface2 border border-border2 text-text px-2 py-1 rounded-sm text-xs font-body',
  'focus:outline-none focus:border-[var(--gold-dim)]',
].join(' ');

/**
 * One chip, in the label's own colour (see withHues). A group label is
 * filled; a tag is outlined, with a #, so the two kinds stay apart even
 * when their colours are close. Only tints and a border are coloured — the
 * text stays the theme's — so it reads on every theme.
 */
export function LabelChip({ label, active = true, onClick, title }) {
  const grouped = !!label.grp;
  // A label straight from the API (no withHues) still gets a colour.
  const { hue, sat } = label.hue != null ? label : tagHue(label.name);
  const c = `${hue} ${sat}% 50%`;
  const style = !active ? undefined : grouped
    ? { borderColor: `hsl(${c})`, background: `hsl(${c} / 0.32)` }
    : { borderColor: `hsl(${c})`, background: `hsl(${c} / 0.10)`, borderStyle: 'dashed' };
  const cls = `inline-flex items-center gap-1 text-[0.65rem] px-1.5 py-px rounded-full border font-body
    ${active ? 'text-text' : 'text-text-muted border-border opacity-70'}
    ${onClick ? 'hover:border-[var(--gold)] cursor-pointer' : ''}`;
  const text = grouped ? label.name : `#${label.name}`;
  const tip = title ?? (grouped ? `${label.grp}: ${label.name}` : `Tag: ${label.name}`);
  return onClick
    ? <button type="button" onClick={onClick} className={cls} style={style} title={tip} aria-pressed={active}>{text}</button>
    : <span className={cls} style={style} title={tip}>{text}</span>;
}

/** How many chips a card shows before "+N more". */
export const CHIPS_SHOWN = 5;

/**
 * A card's labels, in the list's order, inline after its title. Past
 * CHIPS_SHOWN the rest fold behind "+N more", so a heavily tagged card
 * still reads as one line. Nothing at all when it has none.
 */
export function LabelChips({ item, labels, className = '' }) {
  const [all, setAll] = useState(false);
  const mine = labelsOf(item, labels);
  if (!mine.length) return null;
  const extra = mine.length - CHIPS_SHOWN;
  const shown = all || extra <= 0 ? mine : mine.slice(0, CHIPS_SHOWN);
  return (
    <span className={`inline-flex flex-wrap items-center gap-1 font-normal ${className}`}>
      {shown.map((l) => <LabelChip key={l.id} label={l} />)}
      {extra > 0 && (
        <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all}
          className="text-[0.65rem] text-text-muted hover:text-gold underline">
          {all ? 'show less' : `+${extra} more`}
        </button>
      )}
    </span>
  );
}

/**
 * The picker in a card's edit form. One row per group (pick one, click it
 * again to clear), then the tags with a box to add a new one on the spot.
 */
export function LabelPicker({ campaignId, labels, value, onChange }) {
  const { toast } = useToast();
  const [tag, setTag] = useState('');
  const { groups, tags } = groupLabels(labels);
  const ids = new Set((value ?? []).map(Number));
  const pick = (l) => onChange(toggleLabel(value, l, labels));

  async function addTag() {
    const name = tag.trim();
    if (!name) return;
    const existing = tags.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      if (!ids.has(existing.id)) onChange([...(value ?? []), existing.id]);
      setTag('');
      return;
    }
    try {
      const made = await labelsApi.add(campaignId, { name });
      onChange([...(value ?? []), made.id]);
      setTag('');
      announceLabelsChanged();
    } catch (e) { toast(e?.message || String(e), 'error'); }
  }

  async function starter() {
    try { await labelsApi.starter(campaignId); announceLabelsChanged(); } catch (e) { toast(e?.message || String(e), 'error'); }
  }

  return (
    <div className="flex flex-col gap-1.5">
      {!labels.length && (
        <p className="text-[0.7rem] text-text-muted italic">
          No labels yet.{' '}
          <button type="button" onClick={starter} className="text-gold hover:underline not-italic">
            Add the starter set
          </button>{' '}
          (Type, When, and the tags small and big), or type a tag below.
        </p>
      )}
      {groups.map((g) => (
        <div key={g.name} className="flex flex-wrap items-center gap-1">
          <span className="text-[0.65rem] font-display uppercase tracking-wider text-text-muted w-20 flex-shrink-0">
            {g.name}
          </span>
          {g.labels.map((l) => (
            <LabelChip key={l.id} label={l} active={ids.has(l.id)} onClick={() => pick(l)}
              title={ids.has(l.id) ? `Clear ${g.name}` : `${g.name}: ${l.name}`} />
          ))}
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-[0.65rem] font-display uppercase tracking-wider text-text-muted w-20 flex-shrink-0">
          Tags
        </span>
        {tags.map((l) => (
          <LabelChip key={l.id} label={l} active={ids.has(l.id)} onClick={() => pick(l)} />
        ))}
        <input
          type="text" value={tag} maxLength={40} placeholder="+ tag" aria-label="Add a tag"
          className={`${INPUT} w-28`}
          onChange={(e) => setTag(e.target.value)}
          // Enter adds the tag; it must not submit the card's form.
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); addTag(); } }}
          onBlur={addTag}
        />
      </div>
    </div>
  );
}

/** An inline rename box: Enter or leaving it saves, Escape cancels. */
function RenameBox({ initial, onSave, onCancel }) {
  const [v, setV] = useState(initial);
  const done = () => { const t = v.trim(); if (t && t !== initial) onSave(t); else onCancel(); };
  return (
    <input
      type="text" value={v} maxLength={40} autoFocus aria-label="New name"
      className={`${INPUT} w-32`}
      onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(); }
        if (e.key === 'Escape') { e.stopPropagation(); onCancel(); }
      }}
      onBlur={done}
    />
  );
}

/** A label in the manager: its chip, rename and delete. */
function ManagedLabel({ label, editing, onEdit, onRename, onRemove }) {
  if (editing) return <RenameBox initial={label.name} onSave={onRename} onCancel={() => onEdit(false)} />;
  return (
    <span className="inline-flex items-center gap-0.5">
      <LabelChip label={label} />
      <button type="button" onClick={() => onEdit(true)} title="Rename"
        className="text-text-muted hover:text-gold"><Pencil size={10} /></button>
      <button type="button" onClick={onRemove} title="Delete"
        className="text-text-muted hover:text-danger"><X size={11} /></button>
    </span>
  );
}

/**
 * The set itself: groups and their labels, the free tags, and the starter
 * set. Deleting takes the label off every card — asked first, with a count
 * of nothing, because the cards are across many sessions.
 */
export function LabelManager({ open, onClose, campaignId, labels }) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null);     // `l:<id>` | `g:<name>`
  const [adding, setAdding] = useState({});          // group name ('' = tags) → text
  const [newGroup, setNewGroup] = useState({ group: '', name: '' });
  const { groups, tags } = groupLabels(labels);

  const run = async (fn) => {
    try { await fn(); announceLabelsChanged(); } catch (e) { toast(e?.message || String(e), 'error'); }
  };
  const add = (group, name) => run(async () => {
    const n = (name ?? '').trim();
    if (!n) return;
    await labelsApi.add(campaignId, { group: group || null, name: n });
    setAdding((a) => ({ ...a, [group]: '' }));
  });
  const rename = (l, name) => run(async () => { setEditing(null); await labelsApi.rename(campaignId, l.id, name); });
  const remove = async (l) => {
    const ok = await confirm(`Delete “${l.name}”? It comes off every card that has it.`,
      { title: 'Delete label', confirmLabel: 'Delete' });
    if (ok) run(() => labelsApi.remove(campaignId, l.id));
  };
  const renameGroup = (from, to) => run(async () => { setEditing(null); await labelsApi.renameGroup(campaignId, from, to); });
  const removeGroup = async (g) => {
    const ok = await confirm(`Delete the group “${g.name}” and its ${g.labels.length} label${g.labels.length === 1 ? '' : 's'}? They come off every card that has them.`,
      { title: 'Delete group', confirmLabel: 'Delete' });
    if (ok) run(() => labelsApi.removeGroup(campaignId, g.name));
  };

  const addBox = (group, placeholder) => (
    <input
      type="text" value={adding[group] ?? ''} maxLength={40} placeholder={placeholder}
      aria-label={placeholder} className={`${INPUT} w-32`}
      onChange={(e) => setAdding((a) => ({ ...a, [group]: e.target.value }))}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); add(group, adding[group]); } }}
    />
  );

  return (
    <Modal open={open} onClose={onClose} title="🏷 Card labels" className="max-w-2xl">
      <div className="flex flex-col gap-4">
        <p className="text-[0.75rem] text-text-muted">
          A <strong>group</strong> asks one question about a card — a card has one Type, one When — and
          the backlog can be grouped by it. A <strong>tag</strong> is a remark, as many as you like.
          Labels stay on a card when it moves between the backlog and a session.
        </p>

        {groups.map((g) => (
          <div key={g.name} className="flex flex-col gap-1.5 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              {editing === `g:${g.name}`
                ? <RenameBox initial={g.name} onSave={(to) => renameGroup(g.name, to)} onCancel={() => setEditing(null)} />
                : <strong className="font-display uppercase tracking-wider text-[0.7rem] text-gold">{g.name}</strong>}
              <button type="button" onClick={() => setEditing(`g:${g.name}`)} title="Rename the group"
                className="text-text-muted hover:text-gold"><Pencil size={11} /></button>
              <button type="button" onClick={() => removeGroup(g)} title="Delete the group"
                className="text-text-muted hover:text-danger"><Trash2 size={11} /></button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {g.labels.map((l) => (
                <ManagedLabel key={l.id} label={l} editing={editing === `l:${l.id}`}
                  onEdit={(on) => setEditing(on ? `l:${l.id}` : null)}
                  onRename={(name) => rename(l, name)} onRemove={() => remove(l)} />
              ))}
              {addBox(g.name, `+ add to ${g.name}`)}
            </div>
          </div>
        ))}

        <div className="flex flex-col gap-1.5 border-b border-border pb-3">
          <strong className="font-display uppercase tracking-wider text-[0.7rem] text-gold">Tags</strong>
          <div className="flex flex-wrap items-center gap-2">
            {tags.map((l) => (
              <ManagedLabel key={l.id} label={l} editing={editing === `l:${l.id}`}
                onEdit={(on) => setEditing(on ? `l:${l.id}` : null)}
                onRename={(name) => rename(l, name)} onRemove={() => remove(l)} />
            ))}
            {addBox('', '+ add a tag')}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[0.7rem] text-text-muted">New group:</span>
          <input type="text" value={newGroup.group} maxLength={40} placeholder="Group (e.g. Thread)"
            aria-label="New group name" className={`${INPUT} w-36`}
            onChange={(e) => setNewGroup((g) => ({ ...g, group: e.target.value }))} />
          <input type="text" value={newGroup.name} maxLength={40} placeholder="Its first label"
            aria-label="Its first label" className={`${INPUT} w-36`}
            onChange={(e) => setNewGroup((g) => ({ ...g, name: e.target.value }))} />
          <Button variant="ghost"
            disabled={!newGroup.group.trim() || !newGroup.name.trim()}
            onClick={() => run(async () => {
              await labelsApi.add(campaignId, { group: newGroup.group.trim(), name: newGroup.name.trim() });
              setNewGroup({ group: '', name: '' });
            })}>
            Add group
          </Button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" onClick={() => run(() => labelsApi.starter(campaignId))}
            title="Type (Quest, Information, Encounter, Event), When (Anytime, Somewhere specific, Waits on something), and the tags small and big. Only what is missing is added.">
            Add the starter set
          </Button>
          <Button variant="accent" onClick={onClose}>Done</Button>
        </div>
      </div>
    </Modal>
  );
}
