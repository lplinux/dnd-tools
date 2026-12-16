/**
 * hooks/useCrossLinks.js
 *
 * The campaign's `[[Name]]` targets, fetched once and shared by everything
 * that renders or writes prose.
 *
 * Two shapes come out of one fetch because two different things need it: the
 * raw lists drive the autocomplete, and the index drives the renderer. They
 * are deliberately not the same set — the party appears in the autocomplete
 * so a name gets spelled right, but is not indexed, so `[[Thalia]]` stays
 * plain text. Both fail open to empty: a resolver that cannot load should
 * leave links as plain text, not break the page they are written on.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';

import { campaignsApi } from '@/api/campaigns';
import { buildIndex, fold } from '@/data/crossLinks';
import { CROSSLINKS_CHANGED } from '@/data/lore';

const EMPTY = { locations: [], npcs: [], lore: [], characters: [], homebrew: [], mentions: false };

/** Which list a clicked link's kind is found in. */
const LIST_OF = { location: 'locations', npc: 'npcs', lore: 'lore', spell: 'homebrew', creature: 'homebrew' };

export function useCrossLinks(campaignId) {
  const [targets, setTargets] = useState(EMPTY);

  const load = useCallback(async () => {
    if (!campaignId) { setTargets(EMPTY); return; }
    // Deliberately swallowed: prose must render whatever happens here.
    const d = await campaignsApi.listLinkTargets(campaignId).catch(() => null);
    setTargets({
      locations: Array.isArray(d?.locations) ? d.locations : [],
      npcs: Array.isArray(d?.npcs) ? d.npcs : [],
      lore: Array.isArray(d?.lore) ? d.lore : [],
      // Offered by the autocomplete, never indexed — see buildIndex.
      characters: Array.isArray(d?.characters) ? d.characters : [],
      homebrew: Array.isArray(d?.homebrew) ? d.homebrew : [],
      // DM only: unresolved names link to their mentions (see buildIndex).
      mentions: d?.mentions === true,
    });
  }, [campaignId]);

  useEffect(() => { load(); }, [load]);
  // A lore entry created from a card, or edited in the Lore tab, changes what
  // `[[Name]]` resolves to on every page — reload rather than wait for a visit.
  useEffect(() => {
    window.addEventListener(CROSSLINKS_CHANGED, load);
    return () => window.removeEventListener(CROSSLINKS_CHANGED, load);
  }, [load]);

  const index = useMemo(() => buildIndex(targets), [targets]);

  /**
   * The row a clicked `{ kind, id }` link points at, ready for the popover —
   * or null. One lookup for every page that opens links, so a new kind is
   * added here and not in each of them.
   */
  const targetFor = useCallback(({ kind, id, name }) => {
    // An unresolved name has no row — its card is the name and its mentions.
    // A party member's name is one of these too (they are never indexed), so
    // the card can say whose it is rather than "nothing by that name".
    if (kind === 'name') {
      if (!name) return null;
      const who = targets.characters.find((c) => fold(c.name) === fold(name));
      return { kind: 'name', id: null, name, character: !!who };
    }
    const rows = targets[LIST_OF[kind]] ?? [];
    const hit = rows.find((r) => String(r.id) === String(id)
      && (LIST_OF[kind] !== 'homebrew' || r.kind === kind));
    // A lore row has a kind of its own (organization, deity…), kept as
    // `lore_kind` because `kind` here names which list it came from.
    if (!hit) return null;
    return kind === 'lore' ? { ...hit, lore_kind: hit.kind, kind } : { ...hit, kind };
  }, [targets]);

  return { targets, index, targetFor, reload: load };
}
