import { describe, it, expect } from 'vitest';
import { foldNpcLinks, redundantConnectionIds, groupBackstoryPeople } from './backstoryLinks';

// Placeholder names only — the repo is public.
const npcs = [{ id: 10, name: 'Old Mentor' }, { id: 11, name: 'Ferryman' }, { id: 12, name: 'Stranger' }];

describe('foldNpcLinks', () => {
  const owner = (conns) => conns.filter((c) => c.ownerLink);

  it('draws a linked relationship only as its NPC, with a line from the owner', () => {
    const rels = [{ id: 1, player_id: 100, npc_id: 10, name: 'Old Tam', relation_type: 'Mentor' },
      { id: 2, player_id: 100, npc_id: null, name: 'Mother', relation_type: 'Parent' }];
    const { relationships, crossConnections, npcByRel } = foldNpcLinks(rels, npcs, []);
    expect(relationships.map((r) => r.id)).toEqual([2]);
    expect(owner(crossConnections)).toEqual([expect.objectContaining({
      from_entity_type: 'player', from_entity_id: 100, to_entity_type: 'npc', to_entity_id: 10,
      label: 'Mentor', relType: 'Mentor', relName: 'Old Tam',
    })]);
    expect(npcByRel.get(1).name).toBe('Old Mentor');
  });

  it('the line is public exactly when its link is revealed — NPC and DM only do not decide it', () => {
    const pub = [{ id: 10, name: 'Old Mentor', is_public: true }, { id: 11, name: 'Ferryman', is_public: false }];
    const rels = [
      { id: 1, player_id: 100, npc_id: 10, npc_link_revealed: true },
      { id: 2, player_id: 101, npc_id: 10 },                                        // not revealed
      { id: 3, player_id: 102, npc_id: 11, npc_link_revealed: true },               // NPC hidden: still revealed
      { id: 4, player_id: 103, npc_id: 10, is_dm_only: true, npc_link_revealed: true }, // DM only: read-only, revealed
    ];
    const byRel = Object.fromEntries(owner(foldNpcLinks(rels, pub, []).crossConnections)
      .map((c) => [c.id, c.is_public]));
    expect(byRel).toEqual({ own_1: true, own_2: false, own_3: true, own_4: true });
  });

  it('one NPC shared by several characters: one NPC, a line from each owner', () => {
    const rels = [{ id: 1, player_id: 100, npc_id: 11 }, { id: 2, player_id: 101, npc_id: 11 }];
    const { relationships, crossConnections } = foldNpcLinks(rels, npcs, []);
    expect(relationships).toEqual([]);
    const o = owner(crossConnections);
    expect(o.map((c) => c.from_entity_id).sort()).toEqual([100, 101]);
    expect(o.every((c) => c.to_entity_id === 11)).toBe(true);
  });

  it('moves a connection that ended on the relationship onto the NPC', () => {
    const rels = [{ id: 1, player_id: 100, npc_id: 10 }];
    const conns = [{ id: 'c1', from_entity_type: 'player', from_entity_id: 200, to_entity_type: 'relationship', to_entity_id: 1, label: 'Friends' }];
    const c = foldNpcLinks(rels, npcs, conns).crossConnections.find((x) => x.id === 'c1');
    expect(c).toEqual(expect.objectContaining({ from_entity_id: 200, to_entity_type: 'npc', to_entity_id: 10, label: 'Friends' }));
    expect(conns[0].to_entity_type).toBe('relationship'); // input untouched
  });

  it('does not draw a hand-made line that repeats the link', () => {
    const rels = [{ id: 1, player_id: 100, npc_id: 10 }];
    const conns = [
      { id: 'a', from_entity_type: 'relationship', from_entity_id: 1, to_entity_type: 'npc', to_entity_id: 10 },
      { id: 'b', from_entity_type: 'npc', from_entity_id: 10, to_entity_type: 'relationship', to_entity_id: 1 },
      { id: 'o', from_entity_type: 'player', from_entity_id: 100, to_entity_type: 'npc', to_entity_id: 10 },
      { id: 'c', from_entity_type: 'relationship', from_entity_id: 1, to_entity_type: 'npc', to_entity_id: 12 },
      { id: 'd', from_entity_type: 'player', from_entity_id: 200, to_entity_type: 'npc', to_entity_id: 10 },
    ];
    const ids = foldNpcLinks(rels, npcs, conns).crossConnections.filter((c) => !c.ownerLink).map((c) => c.id);
    expect(ids).toEqual(['c', 'd']);
  });

  it('leaves unlinked data untouched', () => {
    const rels = [{ id: 1, player_id: 100, npc_id: null }];
    const conns = [{ id: 'c1', from_entity_type: 'player', from_entity_id: 100, to_entity_type: 'npc', to_entity_id: 12 }];
    const out = foldNpcLinks(rels, npcs, conns);
    expect(out.crossConnections).toEqual(conns);
    expect(out.relationships).toEqual(rels);
  });

  it('someone hung under another relationship keeps that line, NPC to NPC when both are linked', () => {
    const rels = [
      { id: 1, player_id: 100, npc_id: 10, relation_type: 'Mentor' },
      { id: 2, player_id: 100, npc_id: 11, parent_id: 1, relation_type: 'Child' },
      { id: 3, player_id: 100, npc_id: null, name: 'Aunt' },
      { id: 4, player_id: 100, npc_id: 12, parent_id: 3, relation_type: 'Child' },
    ];
    const o = owner(foldNpcLinks(rels, npcs, []).crossConnections);
    expect(o.find((c) => c.id === 'own_2')).toEqual(expect.objectContaining({
      from_entity_type: 'npc', from_entity_id: 10, to_entity_id: 11, label: 'Child' }));
    expect(o.find((c) => c.id === 'own_4')).toEqual(expect.objectContaining({
      from_entity_type: 'relationship', from_entity_id: 3, to_entity_id: 12 }));
  });

  it('ignores a link to an NPC it was not given', () => {
    const rels = [{ id: 1, player_id: 100, npc_id: 999 }];
    const out = foldNpcLinks(rels, npcs, []);
    expect(out.npcByRel.size).toBe(0);
    expect(out.relationships).toEqual(rels);
  });
});

describe('redundantConnectionIds', () => {
  const rels = [{ id: 1, player_id: 100, npc_id: 10 }, { id: 2, player_id: 100, npc_id: null }];
  it('flags the owner → NPC and relationship → its own NPC', () => {
    const conns = [
      { id: 'a', from_entity_type: 'player', from_entity_id: 100, to_entity_type: 'npc', to_entity_id: 10 },
      { id: 'b', from_entity_type: 'npc', from_entity_id: 10, to_entity_type: 'relationship', to_entity_id: 1 },
    ];
    expect([...redundantConnectionIds(rels, conns)].sort()).toEqual(['a', 'b']);
  });
  it('does not flag real information', () => {
    const conns = [
      { id: 'c', from_entity_type: 'player', from_entity_id: 200, to_entity_type: 'npc', to_entity_id: 10 },
      { id: 'd', from_entity_type: 'relationship', from_entity_id: 2, to_entity_type: 'npc', to_entity_id: 10 },
      { id: 'e', from_entity_type: 'player', from_entity_id: 100, to_entity_type: 'npc', to_entity_id: 11 },
    ];
    expect(redundantConnectionIds(rels, conns).size).toBe(0);
  });
});

describe('groupBackstoryPeople', () => {
  it('splits review / linked / kept, suggestions first', () => {
    const g = groupBackstoryPeople([
      { id: 1, name: 'Zed', npc_id: null, backstory_only: false },
      { id: 2, name: 'Amos', npc_id: null, backstory_only: false, suggested_npc_id: 10 },
      { id: 3, name: 'Bea', npc_id: 10, backstory_only: false },
      { id: 4, name: 'Cal', npc_id: null, backstory_only: true },
    ]);
    expect(g.review.map((r) => r.id)).toEqual([2, 1]);
    expect(g.linked.map((r) => r.id)).toEqual([3]);
    expect(g.kept.map((r) => r.id)).toEqual([4]);
  });
});
