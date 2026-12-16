/**
 * data/labels.js
 *
 * Card labels, as pure functions. A label with a `grp` belongs to a group
 * and a card holds at most one per group; a label without one is a free tag
 * and a card holds any number. The server enforces the same rule
 * (cleanLabels in app.js); this is what keeps the picker honest about it.
 */

/** Every page holding a label list reloads when this fires. */
export const LABELS_CHANGED = 'labels:changed';
export const announceLabelsChanged = () => window.dispatchEvent(new Event(LABELS_CHANGED));

/**
 * The list split for display: groups in the order their first label was
 * made, each with its labels in order, then the free tags.
 */
export function groupLabels(labels) {
  const groups = [];
  const byName = new Map();
  const tags = [];
  for (const l of labels ?? []) {
    if (l.grp == null || l.grp === '') { tags.push(l); continue; }
    const k = l.grp.toLowerCase();
    if (!byName.has(k)) { const g = { name: l.grp, labels: [] }; byName.set(k, g); groups.push(g); }
    byName.get(k).labels.push(l);
  }
  return { groups, tags };
}

/**
 * Click a label in a card's picker. A free tag toggles. A group label
 * replaces any other label of its group, and clicking the chosen one again
 * clears the group.
 */
export function toggleLabel(ids, label, labels) {
  const have = new Set((ids ?? []).map(Number));
  if (have.has(label.id)) return [...have].filter((id) => id !== label.id);
  if (label.grp == null || label.grp === '') return [...have, label.id];
  const same = new Set((labels ?? [])
    .filter((l) => l.grp && l.grp.toLowerCase() === label.grp.toLowerCase())
    .map((l) => l.id));
  return [...[...have].filter((id) => !same.has(id)), label.id];
}

/** A card's labels, ordered like the list, skipping ids that are gone. */
export function labelsOf(item, labels) {
  const ids = new Set((item?.labels ?? []).map(Number));
  return (labels ?? []).filter((l) => ids.has(l.id));
}

/** The card's label in a group, or null. */
export function labelInGroup(item, group, labels) {
  const g = group.toLowerCase();
  return labelsOf(item, labels).find((l) => l.grp && l.grp.toLowerCase() === g) ?? null;
}

/**
 * Does a root card pass the filter? Every chosen label must be on the card
 * or on one of its sub-cards — a quest whose clue card is tagged "big" is
 * a card with something big in it.
 */
export function matchesLabels(item, wanted) {
  if (!wanted?.length) return true;
  const found = new Set();
  const walk = (i, depth) => {
    if (depth > 50) return;
    (i.labels ?? []).forEach((id) => found.add(Number(id)));
    (i.children ?? []).forEach((c) => walk(c, depth + 1));
  };
  walk(item, 0);
  return wanted.every((id) => found.has(Number(id)));
}

/**
 * A tag's colour: random-looking but steady, from its name, so `big` is the
 * same colour on every card and after every reload. The hash is mixed
 * (FNV-1a) so `big` and `bag` land far apart, and the saturation varies a
 * little too.
 */
export function tagHue(name) {
  let h = 0x811c9dc5;
  for (const ch of String(name ?? '').toLowerCase()) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return { hue: h % 360, sat: 50 + ((h >>> 9) % 30) };
}

/** The golden angle: consecutive steps land as far apart on the wheel as they can. */
const GOLDEN = 137.508;

/**
 * Colours for the whole list, as `hue` / `sat` on each label. Group labels
 * take turns around the wheel by the golden angle, in list order, so no two
 * of them — in one group or across groups — come out alike; tags get their
 * own steady random colour (tagHue).
 */
export function withHues(labels) {
  let k = 0;
  return (labels ?? []).map((l) => {
    if (l.grp == null || l.grp === '') return { ...l, ...tagHue(l.name) };
    const hue = Math.round((k++ * GOLDEN) % 360);
    return { ...l, hue, sat: 65 };
  });
}
