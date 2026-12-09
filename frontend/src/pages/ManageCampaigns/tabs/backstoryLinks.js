/**
 * pages/ManageCampaigns/tabs/backstoryLinks.js
 *
 * The pure half of "a backstory relationship IS a campaign NPC" — kept out of
 * the components so the tests can run it without a DOM.
 */

/**
 * Fold "this relationship IS that NPC" into the graph.
 *
 * A linked person is drawn ONCE, as the NPC, in the NPC row — not as a
 * backstory circle beside the character as well. One NPC is often in several
 * characters' backstories, and the NPC row is where the DM looks for the
 * campaign's cast, so that is where they live:
 *
 *   - the linked relationship is dropped from the relationships drawn;
 *   - it gets a solid line to the NPC from where it hung — its character,
 *     or, for someone hung under another relationship (`parent_id`: the
 *     children of a mentor, say), from that parent, which is itself the
 *     parent's NPC when the parent is linked too. Labelled with the relation
 *     ("Child"), marked `ownerLink` and carrying `relType`;
 *   - a connection that ended on the relationship now ends on the NPC;
 *   - a hand-drawn line that only repeats the link — the relationship, or
 *     its owner, to that same NPC — is not drawn. It stays in the list below
 *     the graph, flagged as repeating a backstory link;
 *   - an UNlinked relationship hung under a linked one keeps its parent:
 *     `npcByRel` says which NPC circle to hang it from.
 *
 * Returns the relationships and connections to draw, and per linked
 * relationship id, the NPC it is.
 */
export function foldNpcLinks(relationships, npcs, crossConns) {
  const npcById = new Map(npcs.map((n) => [n.id, n]));
  const npcByRel = new Map();
  relationships.forEach((r) => {
    if (r.npc_id != null && npcById.has(r.npc_id)) npcByRel.set(r.id, npcById.get(r.npc_id));
  });
  if (!npcByRel.size) return { relationships, crossConnections: crossConns, npcByRel };

  const relById = new Map(relationships.map((r) => [r.id, r]));
  // Owner player id → the NPC ids their backstory links reach.
  const ownerNpcs = new Set();
  npcByRel.forEach((npc, relId) => ownerNpcs.add(`${relById.get(relId).player_id}:${npc.id}`));

  const end = (type, id) => (type === 'relationship' && npcByRel.has(id)
    ? ['npc', npcByRel.get(id).id] : [type, id]);

  const drawn = [];
  crossConns.forEach((c) => {
    const [ft, fid] = end(c.from_entity_type, c.from_entity_id);
    const [tt, tid] = end(c.to_entity_type, c.to_entity_id);
    if (ft === tt && fid === tid) return;                       // relationship → its own NPC
    const playerNpc = ft === 'player' && tt === 'npc' ? `${fid}:${tid}`
      : ft === 'npc' && tt === 'player' ? `${tid}:${fid}` : null;
    if (playerNpc && ownerNpcs.has(playerNpc)) return;           // owner → their linked NPC
    drawn.push(ft === c.from_entity_type && fid === c.from_entity_id
      && tt === c.to_entity_type && tid === c.to_entity_id
      ? c : { ...c, from_entity_type: ft, from_entity_id: fid, to_entity_type: tt, to_entity_id: tid });
  });
  npcByRel.forEach((npc, relId) => {
    const r = relById.get(relId);
    const parent = r.parent_id != null && relById.get(r.parent_id);
    const [ft, fid] = parent ? end('relationship', parent.id) : ['player', r.player_id];
    drawn.push({
      id: `own_${relId}`, from_entity_type: ft, from_entity_id: fid,
      to_entity_type: 'npc', to_entity_id: npc.id,
      label: r.relation_type || '', relType: r.relation_type || 'Other', relName: r.name,
      // Whether the player has been shown this CONNECTION — the link's own
      // switch. Who the NPC is stays the NPC's switch; see the server's
      // relationships GET.
      is_public: r.npc_link_revealed === true,
      ownerLink: true,
    });
  });

  return {
    relationships: relationships.filter((r) => !npcByRel.has(r.id)),
    crossConnections: drawn,
    npcByRel,
  };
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
