/**
 * data/lore.js
 *
 * The kinds a lore entry can be, with how each is shown. Mirrors LORE_KINDS
 * in app.js — the server clamps anything else to 'other' — and a test keeps
 * the two lists the same.
 */
export const LORE_KINDS = [
  { id: 'organization', label: 'Organization', icon: '🏛' },
  { id: 'faction',      label: 'Faction',      icon: '🚩' },
  { id: 'deity',        label: 'Deity',        icon: '🕯' },
  { id: 'group',        label: 'Group',        icon: '👥' },
  { id: 'event',        label: 'Event',        icon: '📅' },
  { id: 'item',         label: 'Item',         icon: '🗝' },
  { id: 'other',        label: 'Other',        icon: '📚' },
];

const BY_ID = Object.fromEntries(LORE_KINDS.map((k) => [k.id, k]));

/** The kind's display, falling back to Other for anything unknown. */
export const loreKind = (id) => BY_ID[id] ?? BY_ID.other;

/**
 * Tell every page holding a link index that the set of linkable things has
 * changed (a lore entry was created, renamed or deleted), so `[[Name]]`
 * re-resolves without a reload. useCrossLinks listens for it.
 */
export const CROSSLINKS_CHANGED = 'crosslinks:changed';
export const announceLinkTargetsChanged = () => window.dispatchEvent(new Event(CROSSLINKS_CHANGED));
