import { describe, it, expect } from 'vitest';
import { foldNpcLinks, redundantConnectionIds, groupBackstoryPeople } from './backstoryLinks';

// Placeholder names only — the repo is public.
const npcs = [{ id: 10, name: 'Old Mentor' }, { id: 11, name: 'Ferryman' }, { id: 12, name: 'Stranger' }];

describe('foldNpcLinks', () => {
  const same = (conns) => conns.filter((c) => c.sameAs);

  it('keeps the NPC as its own node and adds a same-person line for one link', () => {
    const rels = [{ id: 1, player_id: 100, npc_id: 10 }];
    const conns = [{ id: 'c1', from_entity_type: 'player', from_entity_id: 200, to_entity_type: 'npc', to_entity_id: 10 }];
    const { crossConnections, npcByRel } = foldNpcLinks(rels, npcs, conns);
    expect(crossConnections.find((c) => c.id === 'c1')).toEqual(conns[0]); // not redirected
    expect(same(crossConnections)).toEqual([
      expect.objectContaining({ from_entity_type: 'relationship', from_entity_id: 1, to_entity_type: 'npc', to_entity_id: 10 }),
    ]);
    expect(npcByRel.get(1).name).toBe('Old Mentor');
  });

  it('one NPC shared by several characters: a line from each relationship', () => {
    const rels = [{ id: 1, player_id: 100, npc_id: 11 }, { id: 2, player_id: 101, npc_id: 11 }];
    const s = same(foldNpcLinks(rels, npcs, []).crossConnections);
    expect(s.map((c) => c.from_entity_id).sort()).toEqual([1, 2]);
    expect(s.every((c) => c.to_entity_id === 11)).toBe(true);
  });

  it('does not draw a hand-made line that repeats the link, either direction', () => {
    const rels = [{ id: 1, player_id: 100, npc_id: 10 }];
    const conns = [
      { id: 'a', from_entity_type: 'relationship', from_entity_id: 1, to_entity_type: 'npc', to_entity_id: 10 },
      { id: 'b', from_entity_type: 'npc', from_entity_id: 10, to_entity_type: 'relationship', to_entity_id: 1 },
      { id: 'c', from_entity_type: 'relationship', from_entity_id: 1, to_entity_type: 'npc', to_entity_id: 12 },
    ];
    const ids = foldNpcLinks(rels, npcs, conns).crossConnections.filter((c) => !c.sameAs).map((c) => c.id);
    expect(ids).toEqual(['c']);
  });

  it('leaves unlinked data untouched', () => {
    const rels = [{ id: 1, player_id: 100, npc_id: null }];
    const conns = [{ id: 'c1', from_entity_type: 'player', from_entity_id: 100, to_entity_type: 'npc', to_entity_id: 12 }];
    expect(foldNpcLinks(rels, npcs, conns).crossConnections).toEqual(conns);
  });

  it('ignores a link to an NPC it was not given', () => {
    const rels = [{ id: 1, player_id: 100, npc_id: 999 }];
    expect(foldNpcLinks(rels, npcs, []).npcByRel.size).toBe(0);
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
