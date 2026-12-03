/**
 * pages/ManageCampaigns/tabs/backstoryLinks.js
 *
 * The pure half of "a backstory relationship IS a campaign NPC" — kept out of
 * the components so the tests can run it without a DOM.
 */

/**
 * Draw "this relationship IS that NPC" on the graph.
 *
 * The NPC always keeps its own circle in the NPC row, linked or not: one NPC
 * is often in several characters' backstories at once, and the NPC row is
 * where the DM looks for the campaign's cast. Each linked relationship gets a
 * solid green "same person" line to it, and its own circle carries the NPC's
 * ring (see `npcByRel`).
 *
 * A hand-drawn connection between a relationship and the very NPC it is linked
 * to would draw a dashed line on top of the solid one, so it is left out of
 * the drawing. It stays in the connections list, flagged as repeating a link.
 *
 * Returns the connections to draw and, per relationship id, the NPC it is.
 */
export function foldNpcLinks(relationships, npcs, crossConns) {
  const npcById = new Map(npcs.map((n) => [n.id, n]));
  const npcByRel = new Map();
  relationships.forEach((r) => {
    if (r.npc_id != null && npcById.has(r.npc_id)) npcByRel.set(r.id, npcById.get(r.npc_id));
  });
  const linkedTo = (relId) => npcByRel.get(relId)?.id;
  const isLinkRepeat = (c) =>
    (c.from_entity_type === 'relationship' && c.to_entity_type === 'npc' && linkedTo(c.from_entity_id) === c.to_entity_id)
    || (c.to_entity_type === 'relationship' && c.from_entity_type === 'npc' && linkedTo(c.to_entity_id) === c.from_entity_id);

  const drawn = crossConns.filter((c) => !isLinkRepeat(c));
  npcByRel.forEach((npc, relId) => drawn.push({
    id: `same_${relId}`, from_entity_type: 'relationship', from_entity_id: relId,
    to_entity_type: 'npc', to_entity_id: npc.id, label: '', is_public: true, sameAs: true,
  }));
  return { crossConnections: drawn, npcByRel };
}

/**
 * Hand-drawn connections that only repeat a backstory link: an NPC joined to
 * the relationship that already IS them, or to the player who owns it. They
 * predate the link, and the DM decides whether the label is still worth
 * keeping — so they are flagged, never deleted.
 */
export function redundantConnectionIds(relationships, crossConns) {
  const relById = new Map(relationships.map((r) => [r.id, r]));
  const out = new Set();
  crossConns.forEach((c) => {
    const sides = [[c.from_entity_type, c.from_entity_id], [c.to_entity_type, c.to_entity_id]];
    const npcSide = sides.find(([t]) => t === 'npc');
    const other = sides.find((s) => s !== npcSide);
    if (!npcSide || !other) return;
    const npcId = npcSide[1];
    const [ot, oid] = other;
    if (ot === 'relationship' && relById.get(oid)?.npc_id === npcId) out.add(c.id);
    if (ot === 'player' && relationships.some((r) => r.player_id === oid && r.npc_id === npcId)) out.add(c.id);
  });
  return out;
}

/** Split the rows into the three states the DM works through. */
export function groupBackstoryPeople(rows) {
  const review = [], linked = [], kept = [];
  for (const r of rows ?? []) {
    if (r.npc_id) linked.push(r);
    else if (r.backstory_only) kept.push(r);
    else review.push(r);
  }
  // Suggested matches first: they are one click each.
  review.sort((a, b) => (b.suggested_npc_id ? 1 : 0) - (a.suggested_npc_id ? 1 : 0)
    || a.name.localeCompare(b.name));
  return { review, linked, kept };
}
