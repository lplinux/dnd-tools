/**
 * pages/PcSheet/tabs/HomebrewGifts.jsx
 *
 * Homebrew given to THIS character — a spell, a creature companion — shown in
 * their inventory, beside the item cards the DM grants.
 *
 * What the list holds is decided by the server: a player's copy of the
 * campaign's homebrew carries only the gifts to their own seats in
 * `granted_to`, so filtering on this sheet's player id cannot show them
 * anybody else's. The DM's copy carries every gift, and the DM can give or
 * take back from here as well as from the Homebrew page.
 *
 * A gifted spell is also offered by the stat sheet's spell picker — the same
 * campaign list feeds both — so "given" means "theirs to add", not "added".
 */
import { useCallback, useEffect, useState } from 'react';

import { Modal } from '@/components/ui';
import HomebrewSpellInfo from '@/components/HomebrewSpellInfo';
import StatBlockCard from '@/components/StatBlockCard';
import { homebrewApi } from '@/api/homebrew';
import { spellFromHomebrew } from '@/data/homebrew';
import { useToast } from '@/hooks/useToast';

const ICON = { spell: '✨', creature: '🐉' };

export default function HomebrewGifts({ campaignId, playerId, isDM }) {
  const { toast } = useToast();
  const [rows, setRows] = useState([]);
  const [creature, setCreature] = useState(null);

  const load = useCallback(async () => {
    if (!campaignId) { setRows([]); return; }
    // No homebrew is a working sheet; a failed fetch must not break it.
    setRows((await homebrewApi.forCampaign(campaignId).catch(() => null)) ?? []);
  }, [campaignId]);

  useEffect(() => { load(); }, [load]);

  const pid = Number(playerId);
  const mine = rows.filter((r) => (r.granted_to ?? []).includes(pid));
  const giveable = isDM ? rows.filter((r) => !(r.granted_to ?? []).includes(pid)) : [];

  async function setGift(entryId, granted) {
    try {
      await homebrewApi.grant(campaignId, entryId, pid, granted);
      await load();
    } catch (e) { toast(e?.message || String(e), 'error'); }
  }

  // Nothing given and nothing to give: say nothing, rather than an empty box
  // on every sheet in a campaign that uses no homebrew.
  if (!mine.length && !giveable.length) return null;

  return (
    <section className="border-2 border-border rounded-sm bg-surface">
      <header className="flex items-center gap-2 px-2 py-1 bg-surface2 border-b-2 border-border">
        <h3 className="flex-1 font-display uppercase tracking-wider text-gold text-[0.65rem]">
          ✨ Gifts from the DM ({mine.length})
        </h3>
        {giveable.length > 0 && (
          <select
            value=""
            onChange={(e) => { if (e.target.value) setGift(Number(e.target.value), true); }}
            aria-label="Give a homebrew entry to this character"
            className="bg-surface2 border border-border2 text-text px-1.5 py-0.5 rounded-sm text-[0.7rem]
                       focus:outline-none focus:border-[var(--gold-dim)]"
          >
            <option value="">＋ Give homebrew…</option>
            {giveable.map((r) => (
              <option key={r.id} value={r.id}>{ICON[r.kind] ?? '🧪'} {r.name}</option>
            ))}
          </select>
        )}
      </header>
      {mine.length === 0 ? (
        <p className="px-2 py-3 text-[0.7rem] text-text-muted italic">
          Nothing given yet. Homebrew given here is theirs to read, even while hidden from the table.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 px-2 py-1.5">
          {mine.map((r) => (
            <li key={r.id} className="flex items-center gap-1 text-base text-gold">
              <span aria-hidden="true" className="text-xs">{ICON[r.kind] ?? '🧪'}</span>
              {r.kind === 'spell' ? (
                <HomebrewSpellInfo spell={spellFromHomebrew(r)}>{r.name}</HomebrewSpellInfo>
              ) : (
                <button type="button" className="hover:underline" onClick={() => setCreature(r)}>
                  {r.name}
                </button>
              )}
              {isDM && !r.is_public && (
                <span className="text-[0.65rem] text-text-muted italic">hidden from the table</span>
              )}
              {isDM && (
                <button type="button" onClick={() => setGift(r.id, false)}
                  title={`Take ${r.name} back`} aria-label={`Take ${r.name} back`}
                  className="text-text-muted hover:text-danger text-xs ml-0.5">✕</button>
              )}
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!creature} onClose={() => setCreature(null)} title={creature?.name ?? ''}>
        {creature && <StatBlockCard stats={creature.data ?? {}} fallbackName={creature.name} />}
      </Modal>
    </section>
  );
}
