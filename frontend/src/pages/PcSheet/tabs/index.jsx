/**
 * pages/PcSheet/tabs/index.jsx
 *
 * All six tab content components for the PC Character Sheet:
 *   CharacterTab  — name, portrait, story, traits, flaws, goals
 *   StatsTab      — embedded NpcSheet iframe bridge
 *   RelationsTab  — relationship list + SVG graph + add/edit modal
 *   PublicInfoTab — public info textarea
 *   PrivateTab    — private info textarea (player + DM)
 *   DmNotesTab    — DM-only notes (add, toggle visibility, delete)
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

import { Button, FormField, Markdown, Modal } from '@/components/ui';
import StatsSheetFrame from '@/components/StatsSheetFrame';
import { useConfirm }          from '@/contexts/ConfirmContext';
import PortraitBox             from '../components/PortraitBox';
import RelationModal           from '../components/RelationModal';
import RelGraph                from '../components/RelGraph';
import { copyText } from '@/utils/copyText';
import LinkingTextarea from '@/components/LinkingTextarea';
import CrossLinkPopover from '@/components/CrossLinkPopover';
import { useCrossLinks } from '@/hooks/useCrossLinks';

// ─────────────────────────────────────────────────────────────────────────────
// Shared styles
// ─────────────────────────────────────────────────────────────────────────────
const TA_CLS    = 'w-full bg-surface2 border border-border2 text-text px-2 py-1.5 rounded-sm text-sm font-body resize-y focus:outline-none focus:border-[var(--gold-dim)]';
const INPUT_CLS = 'w-full bg-surface2 border border-border2 text-text px-2 py-1.5 rounded-sm text-sm focus:outline-none focus:border-[var(--gold-dim)]';

function Card({ title, children }) {
  return (
    <div className="bg-surface2 border border-border rounded-sm">
      <div className="px-4 py-2 border-b border-border font-display text-gold text-xs uppercase tracking-widest">
        {title}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function SaveRow({ onSave, saving }) {
  return (
    <div className="flex justify-end pt-2">
      <Button variant="accent" loading={saving} onClick={onSave}>💾 Save</Button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CharacterTab
// ─────────────────────────────────────────────────────────────────────────────
export { default as DiaryTab } from './DiaryTab';
export { default as InventoryTab } from './InventoryTab';
export { default as JournalTab } from './JournalTab';
export { default as CampaignLinksTab } from './CampaignLinksTab';

/**
 * A Character-tab text box that reads as Markdown and edits as plain text.
 *
 * Not editing, it shows the rendered text; a click (or Enter / Space when it
 * has focus) swaps in the textarea, and leaving the field renders it again.
 * An empty field is always the textarea, so the placeholder still says what
 * goes there. A click on a link inside the rendered text follows the link
 * instead of opening the editor.
 */
function MarkdownField({ entry, value, onChange, rows, placeholder }) {
  const [editing, setEditing] = useState(false);
  if (editing || !String(value ?? '').trim()) {
    return (
      <textarea data-entry={entry} value={value} rows={rows} placeholder={placeholder}
        autoFocus={editing}
        onChange={onChange} onFocus={() => setEditing(true)} onBlur={() => setEditing(false)}
        className={TA_CLS} />
    );
  }
  const edit = (e) => {
    if (e.target.closest?.('a')) return;
    setEditing(true);
  };
  return (
    <div data-entry={entry} role="button" tabIndex={0} title="Click to edit"
      onClick={edit}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); edit(e); } }}
      className={`${TA_CLS} cursor-text overflow-y-auto`}
      style={{ minHeight: `${rows * 1.5 + 0.75}rem`, maxHeight: '28rem' }}>
      <Markdown className="text-sm leading-relaxed text-text">{value}</Markdown>
    </div>
  );
}

export function CharacterTab({ charData, playerId, actions, publicLink }) {
  const [form, setForm] = useState({
    name: '', story: '', traits: '', flaws: '', goals: '',
    picture_url: '', picture_data: null,
  });
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sync charData → form whenever it changes
  useEffect(() => {
    if (!charData) return;
    setForm({
      name:         charData.name         || '',
      story:        charData.story        || '',
      traits:       charData.traits       || '',
      flaws:        charData.flaws        || '',
      goals:        charData.goals        || '',
      picture_url:  charData.picture_url  || '',
      picture_data: charData.picture_data || null,
    });
  }, [charData]);

  const ff = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  async function handleSave() {
    setSaving(true);
    try {
      await actions.saveCharacter('character', {
        name:        form.name,
        story:       form.story,
        traits:      form.traits,
        flaws:       form.flaws,
        goals:       form.goals,
        picture_url: form.picture_url,
        picture_data:form.picture_data,
      });
    } finally { setSaving(false); }
  }

  async function copyLink() {
    const link = await actions.getPublicLink();
    if (link) {
      await copyText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="space-y-4">
      {/* Name + portrait */}
      <Card title="👤 Identity">
        <div className="flex flex-col gap-3">
          <FormField label="Character Name">
            <input data-entry="field:name" type="text" value={form.name} onChange={ff('name')}
              placeholder="Character Name…" className={INPUT_CLS} />
          </FormField>

          <PortraitBox
            charData={{ ...charData, ...form }}
            playerId={playerId}
            onUpload={async file => {
              const dataUrl = await actions.uploadPortrait(file);
              setForm(p => ({ ...p, picture_data: dataUrl, picture_url: '' }));
            }}
            onUrlChange={url => setForm(p => ({ ...p, picture_url: url, picture_data: null }))}
            onClear={() => setForm(p => ({ ...p, picture_url: '', picture_data: null }))}
          />

          {/* Public link */}
          <div className="flex items-center gap-2 pt-1 border-t border-border">
            <span className="text-text-dim text-xs font-display uppercase tracking-wider">
              🔗 Public link:
            </span>
            <Button variant="default" onClick={copyLink} className="text-xs">
              {copied ? '✓ Copied!' : 'Copy Link'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Story */}
      <Card title="📖 Story &amp; Background">
        <FormField label="Story / Background">
          <MarkdownField entry="field:story" value={form.story} onChange={ff('story')} rows={5}
            placeholder="Your character's origin and history… (Markdown works here)" />
        </FormField>
      </Card>

      {/* Traits */}
      <Card title="🎭 Traits, Flaws &amp; Goals">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Personality Traits">
            <MarkdownField entry="field:traits" value={form.traits} onChange={ff('traits')} rows={3}
              placeholder="Personality traits…" />
          </FormField>
          <FormField label="Flaws">
            <MarkdownField entry="field:flaws" value={form.flaws} onChange={ff('flaws')} rows={3}
              placeholder="Flaws and weaknesses…" />
          </FormField>
        </div>
        <FormField label="Goals &amp; Motivations" className="mt-3">
          <MarkdownField entry="field:goals" value={form.goals} onChange={ff('goals')} rows={3}
            placeholder="What drives your character…" />
        </FormField>
      </Card>

      <SaveRow onSave={handleSave} saving={saving} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// StatsTab — the shared stat-sheet frame, storing into this character
//
// The iframe and its postMessage bridge live in components/StatsSheetFrame,
// because NPCs have sheets of their own now and the bridge has enough sharp
// edges that two copies would drift. All this tab decides is whose blob it is.
// ─────────────────────────────────────────────────────────────────────────────

export function StatsTab({ playerId, campaignId, charData, onSaveStats }) {
  return (
    <StatsSheetFrame
      stats={charData?.stats ?? {}}
      onSave={onSaveStats}
      frameId={`player=${playerId}`}
      // So the sheet's spell pickers offer this campaign's homebrew — the
      // revealed spells only, for a player; the server decides which.
      campaignId={campaignId}
      title="Stats Sheet"
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// RelationsTab
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Cross-connection bubbles: DM links between this character's entities and other
 * players/NPCs, grouped by the external entity (so one NPC linked to two of my
 * relations collapses into a single bubble). Returns null when there are none.
 */
function renderCrossConnections({ crossConnections, relationships, playerId }) {
  if (!crossConnections.length) return null;
  const myRelIds = new Set(relationships.map((r) => Number(r.id)));
  const myPlayer = Number(playerId);
  const isMine = (type, id) =>
    (type === 'relationship' ? myRelIds.has(Number(id)) : type === 'player' ? Number(id) === myPlayer : false);
  const label = (c, side) => {
    const type = c[`${side}_entity_type`];
    const id = c[`${side}_entity_id`];
    if (type === 'relationship') {
      const name = c[`${side}_rel_name`];
      const pl = c[`${side}_player_name`];
      if (!name) return `Rel #${id}`;
      return myRelIds.has(Number(id)) ? name : `[${pl || '?'}] ${name}`;
    }
    if (type === 'player') return c[`${side}_entity_player_name`] || `Player #${id}`;
    if (type === 'npc') return `🎭 ${c[`${side}_npc_name`] || `NPC #${id}`}`;
    return `#${id}`;
  };
  const seen = new Set();
  const groups = new Map();
  for (const c of crossConnections) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    const fromMine = isMine(c.from_entity_type, c.from_entity_id);
    const toMine = isMine(c.to_entity_type, c.to_entity_id);
    let extSide = 'from';
    let mySide = 'to';
    if (fromMine && !toMine) { extSide = 'to'; mySide = 'from'; }
    const extKey = `${c[`${extSide}_entity_type`]}:${c[`${extSide}_entity_id`]}`;
    if (!groups.has(extKey)) groups.set(extKey, { extLabel: label(c, extSide), items: [] });
    groups.get(extKey).items.push({
      label: c.label, myLabel: label(c, mySide), notes: c.notes || null,
      dmOnly: !c.is_public, extIsFrom: extSide === 'from',
    });
  }

  return (
    <div>
      <div className="text-[10px] font-display uppercase tracking-wider text-text-dim mb-1">🔗 Cross-connections</div>
      <div className="flex flex-wrap gap-2">
        {[...groups.values()].map(({ extLabel, items }, gi) => {
          const dmOnly = items.some((i) => i.dmOnly);
          return (
            <div key={gi} className={`inline-flex flex-wrap items-center gap-1 rounded-sm border border-dashed border-border2 bg-surface2 px-2 py-1 text-[12px] ${dmOnly ? 'opacity-65' : ''}`}>
              <span className="text-text-muted text-[10px]">🔗</span>
              <strong className="text-text">{extLabel}</strong>
              {items.map((i, ii) => (
                <span key={ii} className="text-[11px]">
                  {ii > 0 && <span className="text-border2 mx-1">·</span>}
                  {i.extIsFrom
                    ? <><span className="text-text-dim">⟶ {i.label} ⟶</span> <strong className="text-text">{i.myLabel}</strong></>
                    : <><strong className="text-text">{i.myLabel}</strong> <span className="text-text-dim">⟶ {i.label} ⟶</span></>}
                  {i.notes && <span className="text-text-muted italic text-[10px]"> ({i.notes})</span>}
                </span>
              ))}
              {dmOnly && <span className="text-[9px] text-text-muted bg-surface border border-border rounded-sm px-1" title="Hidden from player">🔒 DM only</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RelationsTab({ relationships: rawRelationships, crossConnections: rawCross, playerId, charName, isDM, actions }) {
  const confirm = useConfirm();
  // Guard against undefined during the initial render before data loads
  const relationships = rawRelationships ?? [];
  const crossConnections = rawCross ?? [];
  const [relModal, setRelModal] = useState(false);
  const [editRel,  setEditRel]  = useState(null);

  async function handleSave(form) {
    const payload = {
      name:          form.name,
      relation_type: form.relationType,
      status_label:  form.status   || null,
      link:          form.link     || null,
      parent_id:     form.parentId || null,
      is_dm_only:    form.dmOnly   || false,
    };
    if (editRel) {
      await actions.editRelationship(editRel.id, payload);
    } else {
      await actions.addRelationship(payload);
    }
    setRelModal(false);
    setEditRel(null);
  }

  function openEdit(rel) {
    setEditRel(rel);
    setRelModal(true);
  }

  // Determine link type for display icon
  function linkIcon(link) {
    if (!link) return null;
    if (link.startsWith('http')) return '🔗';
    return '📝';
  }

  async function del(rel) {
    if (await confirm(`Delete "${rel.name}"?`, { title: 'Delete relationship', confirmLabel: 'Delete' })) actions.deleteRelationship(rel.id);
  }

  /*
   * A player can neither edit nor delete a relationship the DM keeps — one
   * the DM wrote, or a DM-only one shown to them through a revealed NPC link.
   * The server sends `read_only` and refuses the edit regardless; this only
   * stops the buttons offering what would fail.
   */
  const canEdit = (rel) => isDM || !rel.read_only;

  // One compact chip for a relationship (condensed matrix view).
  function Chip({ rel, isChild }) {
    // The NPC this person is: its name once the NPC is revealed, "a campaign
    // NPC" while only the connection is (see the relationships GET).
    const npcMark = rel.npc_name || (rel.is_npc ? 'a campaign NPC' : null);
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-sm border bg-surface2 px-2 py-1 text-[12px] ${rel.is_dm_only ? 'border-dashed border-border2 opacity-75' : 'border-border'}`}
        style={isChild ? { marginLeft: 16 } : undefined}
      >
        {isChild && <span className="text-text-muted text-[10px]">↳</span>}
        <strong className="text-text">{rel.name}</strong>
        {npcMark && <span className="text-[9px] text-[#9aba70] border border-[#7ab050]/50 rounded-sm px-1" title="This person is one of the campaign's NPCs">🧟 {npcMark}</span>}
        {rel.is_dm_only && (isDM
          ? <span className="text-[9px] text-text-muted bg-surface border border-border rounded-sm px-1" title="Hidden from the player unless its NPC link is revealed — then read-only">🔒 DM only</span>
          : <span className="text-[9px] text-text-muted bg-surface border border-border rounded-sm px-1" title="Kept by the DM — you can read it, not change it">🔒 DM&apos;s</span>)}
        {rel.status_label && <span className="text-[9px] text-text-dim bg-white/5 rounded-sm px-1">{rel.status_label}</span>}
        {rel.link && (
          <a href={rel.link.startsWith('http') ? rel.link : undefined} target="_blank" rel="noopener noreferrer"
            className="text-[10px] text-gold" title={rel.link}>{linkIcon(rel.link)}</a>
        )}
        {isDM && (
          <button onClick={() => actions.toggleRelVisibility(rel.id)} title={rel.is_dm_only ? 'Show to player' : 'Hide from player'}
            className="text-text-muted hover:text-gold px-0.5 text-[11px]">{rel.is_dm_only ? <EyeOff size={11}/> : <Eye size={11}/>}</button>
        )}
        {canEdit(rel) && (
          <>
            <button onClick={() => openEdit(rel)} title="Edit"
              className="rounded-sm bg-[var(--gold-dim)] text-bg px-1.5 py-0.5 text-[10px]">✏️</button>
            <button onClick={() => del(rel)} title="Delete"
              className="rounded-sm bg-danger text-text px-1.5 py-0.5 text-[11px] leading-none">×</button>
          </>
        )}
      </div>
    );
  }

  // ── Group top-level relationships by type; children render nested (↳). ──
  const ORDER = ['Grandparent', 'Parent', 'Sibling', 'Child', 'Grandchild', 'Mentor', 'Ally', 'Friend', 'Other', 'Rival', 'Enemy'];
  const TYPE_ICON = {
    Grandparent: '🧓', Parent: '👨‍👩‍👧', Sibling: '👫', Child: '👶', Grandchild: '🌱',
    Mentor: '🎓', Friend: '🤝', Ally: '🛡️', Rival: '🗡️', Enemy: '⚔️', Other: '👤',
  };
  const childrenOf = {};
  relationships.forEach((r) => { if (r.parent_id != null) (childrenOf[r.parent_id] ||= []).push(r); });
  const rank = (t) => (ORDER.indexOf(t) === -1 ? 99 : ORDER.indexOf(t));
  const topLevel = relationships.filter((r) => r.parent_id == null)
    .sort((a, b) => rank(a.relation_type) - rank(b.relation_type) || (a.name || '').localeCompare(b.name || ''));
  const groups = {};
  topLevel.forEach((r) => { (groups[r.relation_type || 'Other'] ||= []).push(r); });

  const cross = renderCrossConnections({ crossConnections, relationships, playerId });

  return (
    <div className="space-y-4">
      <Card title="🌳 Family Tree &amp; Relationship Matrix">
        {(!relationships.length && !crossConnections.length) ? (
          <p className="text-text-dim italic text-sm py-2 text-center">No relations yet — add some below.</p>
        ) : (
          /* One flowing block. The list used to stack a row per relation type
             and take up to 42vh, pushing the graph — the thing you actually
             read — below the fold; then it became one strip that scrolled
             sideways, which hid most of it behind a scrollbar. Now the chips
             wrap, each type's label inline as a separator rather than a
             heading, so it is as tall as it needs to be and no taller. */
          <div className="mb-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 pb-2">
              {Object.entries(groups).map(([type, rels], gi, arr) => (
                <div key={type} className="contents">
                  <span className="text-[10px] font-display uppercase tracking-wider text-text-dim flex-shrink-0">
                    {TYPE_ICON[type] || '👤'} {type}
                  </span>
                  {rels.flatMap((r) => [
                    <Chip key={r.id} rel={r} />,
                    ...(childrenOf[r.id] || []).map((c) => <Chip key={c.id} rel={c} isChild />),
                  ])}
                  {gi < arr.length - 1 && <span className="text-border2 flex-shrink-0">|</span>}
                </div>
              ))}
            </div>
            {cross}
          </div>
        )}

        {/* Above the graph, so adding a relation doesn't mean scrolling past it. */}
        <div className="flex justify-end mb-3">
          <Button variant="accent" onClick={() => { setEditRel(null); setRelModal(true); }}>
            ➕ Add Relation
          </Button>
        </div>

        {/* SVG graph */}
        {(relationships.length > 0 || crossConnections.length > 0) && (
          <RelGraph
            relationships={relationships}
            crossConnections={crossConnections}
            playerId={playerId}
            charName={charName}
            onEditRelation={openEdit}
            canEdit={canEdit}
          />
        )}
      </Card>

      <RelationModal
        open={relModal}
        onClose={() => { setRelModal(false); setEditRel(null); }}
        onSave={handleSave}
        editData={editRel}
        allRelations={relationships}
        isDM={isDM}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PublicInfoTab
// ─────────────────────────────────────────────────────────────────────────────
export function PublicInfoTab({ charData, actions }) {
  const [text,   setText]   = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { setText(charData?.public_info || ''); }, [charData]);

  async function handleSave() {
    setSaving(true);
    try { await actions.saveCharacter('public', { public_info: text }); }
    finally { setSaving(false); }
  }

  return (
    <Card title="📢 Public Information">
      <p className="text-text-dim text-xs mb-3 italic">
        Visible to all players in the campaign, and on the share link. Markdown works here.
      </p>
      <textarea data-entry="field:public_info" value={text} onChange={e => setText(e.target.value)} rows={12}
        placeholder={'Information other players can see about your character…\n\n'
          + '**bold**, *italic*, - a list, # a heading'}
        className={TA_CLS} />
      <SaveRow onSave={handleSave} saving={saving} />
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PrivateTab
// ─────────────────────────────────────────────────────────────────────────────
export function PrivateTab({ charData, actions }) {
  const [text,   setText]   = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { setText(charData?.private_info || ''); }, [charData]);

  async function handleSave() {
    setSaving(true);
    try { await actions.saveCharacter('private', { private_info: text }); }
    finally { setSaving(false); }
  }

  return (
    <Card title="🔒 Private Information">
      <p className="text-text-dim text-xs mb-3 italic">
        Only you and the DM can see this. Markdown works here.
      </p>
      <textarea data-entry="field:private_info" value={text} onChange={e => setText(e.target.value)} rows={12}
        placeholder="Secrets, private thoughts, hidden goals…"
        className={TA_CLS} />
      <SaveRow onSave={handleSave} saving={saving} />
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DmNotesTab
// ─────────────────────────────────────────────────────────────────────────────

/**
 * One note's text, folded when it is long, with "Read more" to open it.
 *
 * Measured rather than counted: whether it overflows depends on the card's
 * width and on how the Markdown renders (a list is taller than its
 * characters suggest), so the test is the rendered height against the fold.
 * A short note shows no button at all.
 *
 * "Read more" opens the note in a pop-up rather than unfolding it in place.
 * The notes sit in a grid of narrow cards inside a scroller capped at 45vh,
 * so a long note unfolded there was read a few words a line, and pushed
 * every card after it out of sight.
 */
const NOTE_FOLD_PX = 160;

function NoteBody({ content, links, onLinkClick }) {
  const ref = useRef(null);
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setLong(el.scrollHeight > NOTE_FOLD_PX + 8);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [content]);

  return (
    <div className="mb-1.5">
      <div ref={ref} className="relative overflow-hidden"
        style={long ? { maxHeight: NOTE_FOLD_PX } : undefined}>
        <Markdown links={links} onLinkClick={onLinkClick} className="text-[12px] leading-snug text-text">{content}</Markdown>
        {long && (
          <div aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[var(--surface2)] to-transparent" />
        )}
      </div>
      {long && (
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
          className="text-[0.7rem] font-display uppercase tracking-wider text-gold hover:text-text mt-1">
          Read more
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="DM note"
        className="!max-w-[95vw] !w-[42rem] !max-h-[85vh]">
        <div className="overflow-y-auto max-h-[70vh] pr-1">
          <Markdown links={links} onLinkClick={onLinkClick} className="text-sm leading-relaxed text-text">{content}</Markdown>
        </div>
      </Modal>
    </div>
  );
}
export function DmNotesTab({ notes: rawNotes, isDM = true, campaignId, actions }) {
  const confirm = useConfirm();
  const notes = rawNotes ?? [];
  // `[[Name]]` links, as in the journal and diary. The index is the reader's
  // own: a player's never holds a hidden NPC or place, so those names stay
  // plain text for them until the DM reveals them.
  const { targets, index, targetFor } = useCrossLinks(campaignId);
  const [popover, setPopover] = useState(null);
  const openLink = useCallback(({ kind, id, name }, e) => {
    const hit = targetFor({ kind, id, name });
    if (hit) setPopover({ target: hit, at: { x: e.clientX, y: e.clientY } });
  }, [targetFor]);
  const [content,  setContent]  = useState('');
  const [dmVisible, setDmVisible] = useState(false);
  const [adding,   setAdding]   = useState(false);
  // The note being edited, in a modal: the cards are too narrow to type a
  // plot hook into. `{ id, content }` | null.
  const [editing, setEditing] = useState(null);
  const [saving,  setSaving]  = useState(false);

  async function handleSaveEdit() {
    if (!editing || !editing.content.trim() || saving) return;
    setSaving(true);
    try {
      await actions.editDmNote(editing.id, editing.content.trim());
      setEditing(null);
    } finally { setSaving(false); }
  }

  async function handleAdd() {
    if (!content.trim()) return;
    setAdding(true);
    try {
      await actions.addDmNote(content.trim(), dmVisible);
      setContent('');
      setDmVisible(false);
    } finally { setAdding(false); }
  }

  return (
    <div className="space-y-4">
      {/* A player reaches this tab only when the DM has shared a note, and then
          sees the shared ones read-only — no compose box, no visibility toggle,
          no delete. The API never sends them a hidden note in the first place. */}
      {!isDM && (
        <p className="text-text-dim text-xs italic">
          Notes your DM has chosen to share with you.
        </p>
      )}

      {/* Add note */}
      {isDM && (
      <Card title="➕ Add DM Note">
        <div className="flex flex-col gap-2">
          <FormField label="Content">
            <LinkingTextarea value={content} onChange={setContent} targets={targets} rows={4}
              placeholder="Note for this character… type [[ to link a place or NPC" className={TA_CLS} />
          </FormField>
          <label className="flex items-center gap-2 cursor-pointer text-sm font-body">
            <input type="checkbox" checked={dmVisible} onChange={e => setDmVisible(e.target.checked)}
              className="w-4 h-4 accent-[var(--gold)]" />
            <span>Immediately visible to player</span>
          </label>
          <div className="flex justify-end">
            <Button variant="accent" loading={adding} onClick={handleAdd}
              disabled={!content.trim()}>
              Add Note
            </Button>
          </div>
        </div>
      </Card>
      )}

      {/* Note cards — compact grid of small cards */}
      {!notes.length ? (
        <p className="text-text-dim italic text-sm text-center py-6">
          {isDM ? 'No DM notes yet.' : 'Your DM has not shared any notes with you yet.'}
        </p>
      ) : (
        <div
          className="grid gap-2.5 max-h-[45vh] overflow-y-auto pr-1"
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}
        >
          {notes.map(note => (
            <div key={note.id} data-entry={`dm-note:${note.id}`}
              className={`bg-surface2 border rounded-sm p-2.5 ${note.dm_visible ? 'border-[var(--gold-dim)]' : 'border-border'}`}>
              {/* Markdown, like the diary and the journal. A DM note is one of
                  the longest things written in this app — plot hooks with a
                  list of leads under them — and it was the last big text box
                  still rendering its own asterisks. */}
              <NoteBody content={note.content} links={index} onLinkClick={openLink} />
              {isDM && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`text-[9px] font-display tracking-wider rounded-sm px-1.5 py-0.5 ${note.dm_visible ? 'bg-[#2d3a1a] text-[#9fd49f]' : 'bg-[#3a1a1a] text-[#d49f9f]'}`}>
                    {note.dm_visible ? '👁 Visible' : '🙈 Hidden'}
                  </span>
                  <button onClick={() => actions.toggleNoteVisibility(note.id, !note.dm_visible)}
                    className="text-[10px] rounded-sm bg-surface3 border border-border2 text-text-dim hover:text-text px-1.5 py-0.5">
                    {note.dm_visible ? 'Hide' : 'Show'}
                  </button>
                  <button onClick={() => setEditing({ id: note.id, content: note.content ?? '' })}
                    className="text-[10px] rounded-sm bg-surface3 border border-border2 text-text-dim hover:text-text px-1.5 py-0.5">
                    Edit
                  </button>
                  <button onClick={async () => { if (await confirm('Delete this note?', { title: 'Delete note', confirmLabel: 'Delete' })) actions.deleteDmNote(note.id); }}
                    className="ml-auto text-[11px] leading-none rounded-sm bg-danger text-text px-1.5 py-0.5" title="Delete">×</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {isDM && (
        <Modal open={!!editing} onClose={() => setEditing(null)} onSubmit={handleSaveEdit}
          title="Edit DM note" className="!max-w-[95vw] !w-[42rem]">
          <div className="flex flex-col gap-3">
            <LinkingTextarea value={editing?.content ?? ''} targets={targets} rows={10}
              onChange={(v) => setEditing((p) => (p ? { ...p, content: v } : p))}
              placeholder="Note for this character… type [[ to link a place or NPC" className={TA_CLS} />
            <div className="flex justify-end gap-2">
              <Button variant="default" onClick={() => setEditing(null)}>Cancel</Button>
              <Button variant="accent" loading={saving} onClick={handleSaveEdit}
                disabled={!editing?.content.trim()}>
                Save
              </Button>
            </div>
          </div>
        </Modal>
      )}

      <CrossLinkPopover
        target={popover?.target ?? null}
        at={popover?.at}
        campaignId={campaignId}
        links={index}
        onLinkClick={openLink}
        onClose={() => setPopover(null)}
      />
    </div>
  );
}
