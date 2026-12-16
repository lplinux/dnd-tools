/**
 * pages/ManageCampaigns/tabs/LocationsTab.jsx
 *
 * Nested location tree: add, edit (modal), delete, toggle visibility.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Lock, Map as MapIcon, Pencil, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, Modal, FormField, ImageDropZone } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import CrossLinkPopover from '@/components/CrossLinkPopover';
import LinkingTextarea from '@/components/LinkingTextarea';
import { useCrossLinks } from '@/hooks/useCrossLinks';
import { LOCATION_SIZE_TYPES } from '../constants';

const INPUT_CLS = 'bg-surface2 border border-border2 text-text px-2 py-1.5 rounded-sm text-sm focus:outline-none focus:border-[var(--gold-dim)]';

/** Recursively build flat indented <option> list for parent selector */
function buildParentOptions(locs, excludeId = null, parentId = null, depth = 0) {
  return locs
    .filter(l => (l.parent_id ?? null) === parentId && l.id !== excludeId)
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap(l => [
      <option key={l.id} value={l.id}>
        {'  '.repeat(depth)}{depth > 0 ? '└ ' : ''}{l.name}
      </option>,
      ...buildParentOptions(locs, excludeId, l.id, depth + 1),
    ]);
}

/** A search result is listed flat, without its children. */
const NO_CHILDREN = {};

/** Recursive row renderer */
function LocationRow({ loc, childrenOf, depth, actions, onEdit, onRead, onMap }) {
  const children = childrenOf[loc.id] ?? [];
  const read = (e) => onRead(loc, e);
  return (
    <>
      <tr className={`border-b border-border hover:bg-surface2 transition-colors ${!loc.is_public ? 'opacity-50' : ''}`}>
        {/* Visibility and the map, first and small, so they read at a glance
            down the list. Fixed slots: a place with no map keeps the gap, so
            every icon lines up with the ones above it. */}
        <td className="pl-2 pr-1 py-2 w-[44px] whitespace-nowrap">
          <span className="inline-flex items-center gap-1.5 align-middle">
            <button
              type="button"
              onClick={() => actions.toggleLocVisibility(loc.id)}
              title={loc.is_public ? 'Visible to players — click to hide' : 'Hidden from players — click to show'}
              aria-label={loc.is_public ? `Hide ${loc.name} from players` : `Show ${loc.name} to players`}
              className={`transition-colors ${loc.is_public ? 'text-gold hover:text-text' : 'text-text-muted hover:text-text'}`}
            >
              {loc.is_public ? <Globe size={12} /> : <Lock size={12} />}
            </button>
            {/* Only for a place that is actually on a map. An icon that is
                present but dead would be worse than none. */}
            <span className="inline-flex w-3">
              {loc.map_id && (
                <button
                  type="button"
                  // Kept even though this cell does not open the card: if
                  // the row ever does, the map must not open both.
                  onClick={(e) => { e.stopPropagation(); onMap(loc); }}
                  title={`Open "${loc.map_name}"`}
                  aria-label={`Open the map ${loc.map_name}`}
                  className="text-text-muted hover:text-gold transition-colors"
                >
                  <MapIcon size={12} />
                </button>
              )}
            </span>
          </span>
        </td>
        {/* Name, type and description open the read-only card. The eye and
            the buttons keep their own handlers. */}
        <td className="px-2 py-2 cursor-pointer" style={{ paddingLeft: `${8 + depth * 20}px` }}
          onClick={read} title={`Read ${loc.name}`}>
          {depth > 0 && <span className="text-text-muted text-xs mr-1">└</span>}
          <strong className="text-text">{loc.name}</strong>
          {children.length > 0 && (
            <span className="text-text-muted text-[10px] ml-1">({children.length})</span>
          )}
        </td>
        <td className="px-2 py-2 text-text-dim text-xs cursor-pointer" onClick={read}>{loc.size_type ?? '—'}</td>
        <td className="px-2 py-2 text-text-dim text-xs max-w-[180px] truncate cursor-pointer" onClick={read}>{loc.description ?? ''}</td>
        <td className="px-2 py-2 whitespace-nowrap">
          <div className="flex gap-1">
            <Button variant="default" onClick={() => onEdit(loc)} title="Edit">
              <Pencil size={11} />
            </Button>
            <Button variant="danger" onClick={() => actions.deleteLocation(loc.id)} title="Delete">
              <Trash2 size={11} />
            </Button>
          </div>
        </td>
      </tr>
      {children.map(c => (
        <LocationRow key={c.id} loc={c} childrenOf={childrenOf} depth={depth + 1} actions={actions} onEdit={onEdit} onRead={onRead} onMap={onMap} />
      ))}
    </>
  );
}

export default function LocationsTab({ locations, campaignId, npcs = [], actions, focusId = null }) {
  const navigate = useNavigate();
  const [search, setSearch]   = useState('');
  const openMap = (loc) =>
    navigate(`/journey-map?campaign=${campaignId}&map=${loc.map_id}`);
  // The read-only card, opened by clicking a row — reading a place and
  // editing one are different intents, and the edit modal is a form.
  const [card, setCard] = useState(null);   // { target, at } | null
  // `[[Name]]` in a description: typed with suggestions, followed from the card.
  // A location link opens the full row from this tab; anything else (an NPC)
  // comes from the link index.
  const { targets: linkTargets, index: linkIndex, targetFor } = useCrossLinks(campaignId);
  const openLink = useCallback(({ kind, id, name }, e) => {
    const own = kind === 'location' ? locations.find((x) => String(x.id) === String(id)) : null;
    const hit = own ? { ...own, kind: 'location' } : targetFor({ kind, id, name });
    if (hit) setCard({ target: hit, at: { x: e.clientX, y: e.clientY } });
  }, [locations, targetFor]);
  const openRead = (loc, e) => setCard({
    target: {
      ...loc,
      kind: 'location',
      // Who is standing here. Computed from the list already in memory
      // rather than fetched: the tab holds every NPC anyway, and a request
      // per card would be a round trip to answer a question we can already
      // answer.
      here: npcs.filter((n) => String(n.current_location_id) === String(loc.id)),
    },
    // No event: arriving from Search, with no pointer to open beside — centred.
    at: e ? { x: e.clientX, y: e.clientY } : null,
  });
  // Arriving from Search on one place: the list narrowed to it and its card
  // open, once — the DM can clear the search like any other.
  const focused = useRef(null);
  useEffect(() => {
    const loc = focusId != null && focused.current !== focusId
      && locations.find((l) => Number(l.id) === focusId);
    if (!loc) return;
    focused.current = focusId;
    setSearch(loc.name);
    openRead(loc, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId, locations]);
  const [form,   setForm]     = useState({ name: '', parentId: '', sizeType: '', description: '' });
  const [adding, setAdding]   = useState(false);
  const [editLoc, setEditLoc] = useState(null);   // location object being edited
  const [editForm, setEditForm] = useState({});
  const [imgBusy, setImgBusy] = useState(false);
  const fileRef = useRef(null);
  const { toast } = useToast();

  // Build tree structure
  const { roots, childrenOf } = useMemo(() => {
    const childrenOf = {};
    locations.forEach(l => {
      const pid = l.parent_id ?? null;
      if (!childrenOf[pid]) childrenOf[pid] = [];
      childrenOf[pid].push(l);
    });
    Object.values(childrenOf).forEach(arr => arr.sort((a, b) => a.name.localeCompare(b.name)));
    return { roots: (childrenOf[null] ?? []), childrenOf };
  }, [locations]);

  // Filtered flat list for search
  const filtered = useMemo(() => {
    if (!search) return null;
    const q = search.toLowerCase();
    return locations.filter(l => (l.name || '').toLowerCase().includes(q));
  }, [locations, search]);

  async function handleAdd() {
    if (!form.name.trim()) return;
    setAdding(true);
    try {
      await actions.addLocation({
        name:        form.name.trim(),
        parent_id:   form.parentId  || null,
        size_type:   form.sizeType  || null,
        description: form.description || null,
      });
      setForm({ name: '', parentId: '', sizeType: '', description: '' });
    } finally { setAdding(false); }
  }

  function openEdit(loc) {
    setEditLoc(loc);
    setEditForm({
      name:        loc.name ?? '',
      parentId:    loc.parent_id ?? '',
      sizeType:    loc.size_type ?? '',
      description: loc.description ?? '',
      image_data:  loc.image_data ?? null,
    });
  }

  // The pin image uploads immediately (dedicated endpoint), independent of Save.
  // From the Upload button or a file dropped on the pin field — same path either way.
  async function uploadImage(f) {
    if (!f || !editLoc) return;
    setImgBusy(true);
    try {
      const data = await actions.uploadLocationImage(editLoc.id, f);
      if (data) setEditForm(p => ({ ...p, image_data: data }));
    } finally { setImgBusy(false); }
  }

  function handleImageFile(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    uploadImage(f);
  }

  async function handleClearImage() {
    if (!editLoc) return;
    setImgBusy(true);
    try {
      await actions.clearLocationImage(editLoc.id);
      setEditForm(p => ({ ...p, image_data: null }));
    } finally { setImgBusy(false); }
  }

  async function handleSaveEdit() {
    if (!editLoc) return;
    await actions.editLocation(editLoc.id, {
      name:        editForm.name,
      parent_id:   editForm.parentId  || null,
      size_type:   editForm.sizeType  || null,
      description: editForm.description || null,
    });
    setEditLoc(null);
  }

  const ef = (key) => (e) => setEditForm(p => ({ ...p, [key]: e.target.value }));
  const ff = (key) => (e) => setForm(p => ({ ...p, [key]: e.target.value }));


  return (
    <div className="space-y-3">
      {/* Add row */}
      <div className="flex gap-2 flex-wrap">
        <input placeholder="Location name" value={form.name} onChange={ff('name')}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          className={INPUT_CLS + ' flex-[2] min-w-[120px]'} />
        <select value={form.parentId} onChange={ff('parentId')} className={INPUT_CLS + ' flex-[2] min-w-[140px]'}>
          <option value="">— Top-level —</option>
          {buildParentOptions(locations)}
        </select>
        <select value={form.sizeType} onChange={ff('sizeType')} className={INPUT_CLS}>
          <option value="">— type —</option>
          {LOCATION_SIZE_TYPES.map(t => <option key={t} value={t.toLowerCase()}>{t}</option>)}
        </select>
        <input placeholder="Description" value={form.description} onChange={ff('description')}
          className={INPUT_CLS + ' flex-[3] min-w-[120px]'} />
        <Button variant="accent" loading={adding} onClick={handleAdd}>Add</Button>
      </div>

      {/* Search */}
      <div className="relative">
        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-text-muted text-xs">🔍</span>
        <input placeholder="Search locations…" value={search}
          onChange={e => setSearch(e.target.value)}
          className={INPUT_CLS + ' w-full pl-6'} />
      </div>

      {/* Table */}
      {!locations.length ? (
        <p className="text-text-dim text-sm italic text-center py-6">No locations yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-body border-collapse">
            <thead>
              <tr className="border-b border-border">
                {/* The blank first column is visibility and the map icon. */}
                {['','Name','Type','Description',''].map((h, i) => (
                  <th key={`${h}-${i}`} className="text-left px-2 py-2 font-display text-[0.7rem] uppercase tracking-wider text-text-dim">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered
                // A search result is the same row as the tree's, flat: the map
                // icon, the card and the edit button all still work. It used
                // to be a separate five-cell row under a six-column header.
                ? filtered.map(l => (
                    <LocationRow key={l.id} loc={l} childrenOf={NO_CHILDREN} depth={0} actions={actions} onEdit={openEdit} onRead={openRead} onMap={openMap} />
                  ))
                : roots.map(l => (
                    <LocationRow key={l.id} loc={l} childrenOf={childrenOf} depth={0} actions={actions} onEdit={openEdit} onRead={openRead} onMap={openMap} />
                  ))
              }
            </tbody>
          </table>
        </div>
      )}

      {/* Edit modal */}
      <Modal open={!!editLoc} onClose={() => setEditLoc(null)} onSubmit={handleSaveEdit} title="Edit Location">
        <div className="flex flex-col gap-3">
          <FormField label="Name">
            <input value={editForm.name} onChange={ef('name')} className={'w-full ' + INPUT_CLS} />
          </FormField>
          <FormField label="Parent">
            <select value={editForm.parentId} onChange={ef('parentId')} className={'w-full ' + INPUT_CLS}>
              <option value="">— Top-level —</option>
              {buildParentOptions(locations, editLoc?.id)}
            </select>
          </FormField>
          <FormField label="Type">
            <select value={editForm.sizeType} onChange={ef('sizeType')} className={'w-full ' + INPUT_CLS}>
              <option value="">— None —</option>
              {LOCATION_SIZE_TYPES.map(t => <option key={t} value={t.toLowerCase()}>{t}</option>)}
            </select>
          </FormField>
          <FormField label="Description">
            <LinkingTextarea value={editForm.description} targets={linkTargets} rows={2}
              onChange={(v) => setEditForm(p => ({ ...p, description: v }))}
              className={'w-full resize-none ' + INPUT_CLS} />
          </FormField>
          <FormField label="Pin image">
            <ImageDropZone onFile={uploadImage} onReject={(m) => toast(m, 'error')} disabled={imgBusy}
              className="flex items-center gap-3 p-1 -m-1">
              <div className="w-[56px] h-[56px] rounded-full border border-border2 bg-surface3 flex items-center justify-center overflow-hidden flex-shrink-0">
                {editForm.image_data
                  ? <img src={editForm.image_data} alt="pin" className="w-full h-full object-cover" />
                  : <span className="text-text-muted text-[10px] text-center leading-tight">size/type<br />icon</span>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Button variant="default" loading={imgBusy} onClick={() => fileRef.current?.click()}>📁 Upload</Button>
                {editForm.image_data && (
                  <Button variant="danger" onClick={handleClearImage}>✕ Clear</Button>
                )}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageFile} />
              </div>
              <p className="text-[0.7rem] text-text-muted flex-1">
                Shown as this location's map pin (shrunk to a thumbnail). Upload, or drop an image here.
                Leave empty to use the size/type icon.
              </p>
            </ImageDropZone>
          </FormField>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost"  onClick={() => setEditLoc(null)}>Cancel</Button>
            <Button variant="accent" onClick={handleSaveEdit}>Save</Button>
          </div>
        </div>
      </Modal>

      <CrossLinkPopover
        target={card?.target ?? null}
        at={card?.at}
        campaignId={campaignId}
        onMap={openMap}
        links={linkIndex}
        onLinkClick={openLink}
        onClose={() => setCard(null)}
      />
    </div>
  );
}
