/**
 * pages/ManageCampaigns/tabs/BackstoryPeoplePanel.jsx
 *
 * The people the players wrote into their characters' backstories, and which
 * of them are also the campaign's NPCs. Sits above the NPC table, collapsed
 * unless something is waiting.
 *
 * A backstory relationship and an NPC are different records with different
 * owners — the player writes the first, the DM keeps the second — and most
 * backstory people (a parent, a dead mentor) should never become NPCs. So this
 * is a REVIEW, one person at a time, never a bulk import:
 *
 *   Link              — this relationship is that existing NPC.
 *   Make NPC          — they turned up in play: create a hidden NPC
 *                       (marked "from a backstory") and link it.
 *   Keep as backstory — reviewed, leave it be; stops being offered.
 *
 * Linking reveals nothing. Two eyes, each revealing one thing: the link's
 * (on a linked row here, and on the Char Tree's Backstory links) reveals the
 * CONNECTION, "this is a campaign NPC"; the NPC's own (in the table below)
 * reveals WHO. A DM-only relationship reaches the player only through a
 * revealed link, and then read-only. Until then their sheet shows exactly
 * what they wrote.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Link2, Unlink, UserPlus, BookMarked, Undo2, Eye, EyeOff } from 'lucide-react';

import { Button, Spinner } from '@/components/ui';
import { campaignsApi } from '@/api/campaigns';
import { useToast } from '@/hooks/useToast';
import { groupBackstoryPeople } from './backstoryLinks';

const SELECT_CLS = 'bg-surface2 border border-border2 text-text px-1.5 py-1 rounded-sm text-xs '
  + 'focus:outline-none focus:border-[var(--gold-dim)] max-w-[12rem]';

/** "Aria's uncle", or just "Aria's" when the relation is blank. */
function whose(r) {
  const of = r.char_name || r.player_name;
  return r.relation_type ? `${of}'s ${r.relation_type}` : `${of}'s`;
}

/*
 * Module level, not declared inside the panel: a component defined in render
 * is a new type every render, so React would remount the row — and the NPC
 * picker in it would drop its focus mid-choice.
 */
function PersonRow({ r, busy, children }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5 border-b border-border last:border-b-0">
      <span className="min-w-[10rem] flex-1">
        <strong className="text-text">{r.name}</strong>
        <span className="text-text-muted text-xs"> — {whose(r)}</span>
        {r.is_dm_only && <span className="text-text-muted text-[0.65rem] ml-1" title="Hidden from the player">🔒</span>}
      </span>
      <span className="flex flex-wrap items-center gap-1.5">
        {busy ? <Spinner /> : children}
      </span>
    </li>
  );
}

export default function BackstoryPeoplePanel({ campaignId, npcs, onNpcsChanged }) {
  const { toast } = useToast();
  const [rows, setRows] = useState(null);
  const [open, setOpen] = useState(null);       // null = decide once loaded
  const [showKept, setShowKept] = useState(false);
  const [busy, setBusy] = useState(null);       // relationship id in flight
  const [pick, setPick] = useState({});         // relId → chosen npc id

  const load = useCallback(async () => {
    try { setRows(await campaignsApi.backstoryPeople(campaignId) ?? []); }
    catch (e) { toast(e.message, 'error'); setRows([]); }
  }, [campaignId, toast]);

  useEffect(() => { setRows(null); setOpen(null); load(); }, [load]);

  const { review, linked, kept } = useMemo(() => groupBackstoryPeople(rows), [rows]);
  // Open by itself only when there is something to decide.
  useEffect(() => { if (rows && open === null) setOpen(review.length > 0); }, [rows, open, review.length]);

  const npcOpts = useMemo(() => [...npcs].sort((a, b) => a.name.localeCompare(b.name)), [npcs]);

  async function run(relId, fn, done) {
    setBusy(relId);
    try {
      await fn();
      await Promise.all([load(), onNpcsChanged?.()]);
      if (done) toast(done, 'success');
    } catch (e) {
      toast(e.message, 'error');
    } finally { setBusy(null); }
  }

  const link = (r) => {
    const npcId = pick[r.id] ?? r.suggested_npc_id;
    if (!npcId) { toast('Pick the NPC they are first.', 'error'); return; }
    const npc = npcs.find((n) => String(n.id) === String(npcId));
    run(r.id, () => campaignsApi.updateBackstoryPerson(campaignId, r.id, { npc_id: Number(npcId) }),
      `${r.name} is now ${npc?.name ?? 'that NPC'}.`);
  };
  const unlink = (r) => run(r.id,
    () => campaignsApi.updateBackstoryPerson(campaignId, r.id, { npc_id: null }),
    `${r.name} is no longer linked.`);
  const setLinkRevealed = (r, value) => run(r.id,
    () => campaignsApi.updateBackstoryPerson(campaignId, r.id, { npc_link_revealed: value }), null);
  const keep = (r, value) => run(r.id,
    () => campaignsApi.updateBackstoryPerson(campaignId, r.id, { backstory_only: value }), null);
  const makeNpc = (r) => run(r.id, async () => {
    try {
      await campaignsApi.makeNpcFromBackstory(campaignId, r.id);
    } catch (e) {
      // The name is taken — nearly always the same person. Preselect it so
      // Link is the next click, rather than leaving the DM to find it.
      if (e?.status === 409 && e.body?.npc_id) {
        setPick((p) => ({ ...p, [r.id]: e.body.npc_id }));
      }
      throw e;
    }
  }, `${r.name} added as a hidden NPC, from ${whose(r)} backstory.`);

  if (rows === null) return <div className="py-2"><Spinner /></div>;
  if (!rows.length) return null;

  return (
    <section className="border border-border rounded-sm bg-surface">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2 px-3 py-2 text-left font-display text-[0.72rem] uppercase tracking-wider text-text-dim hover:text-gold"
      >
        {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        From the characters&apos; backstories
        <span className="normal-case tracking-normal font-body text-xs text-text-muted">
          {review.length ? `${review.length} to review` : 'all reviewed'}
          {linked.length ? ` · ${linked.length} linked` : ''}
          {kept.length ? ` · ${kept.length} kept as backstory` : ''}
        </span>
      </button>

      {open && (
        <div className="px-3 pb-3 space-y-3">
          <p className="text-text-muted text-xs italic">
            People the players wrote into their backstories. <strong>Link</strong> one to the NPC
            they are, <strong>Make NPC</strong> when they turn up in play (it starts hidden and is
            marked as coming from a backstory), or <strong>keep</strong> them as backstory only.
            A link starts hidden: its eye reveals the connection to the player, and the NPC&apos;s
            own eye reveals who it is. A DM-only relationship reaches the player read-only, once
            its link is revealed.
          </p>

          {review.length > 0 && (
            <ul>
              {review.map((r) => (
                <PersonRow key={r.id} r={r} busy={busy === r.id}>
                  <select
                    value={pick[r.id] ?? r.suggested_npc_id ?? ''}
                    onChange={(e) => setPick((p) => ({ ...p, [r.id]: e.target.value }))}
                    aria-label={`NPC that ${r.name} is`}
                    className={SELECT_CLS}
                  >
                    <option value="">— is which NPC? —</option>
                    {npcOpts.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
                  </select>
                  <Button variant="default" onClick={() => link(r)} title={`Link ${r.name} to the chosen NPC`}>
                    <Link2 size={11} /> Link
                  </Button>
                  <Button variant="default" onClick={() => makeNpc(r)} title={`Create a hidden NPC named ${r.name}`}>
                    <UserPlus size={11} /> Make NPC
                  </Button>
                  <Button variant="ghost" onClick={() => keep(r, true)} title="Backstory only — stop offering this one">
                    <BookMarked size={11} /> Keep as backstory
                  </Button>
                </PersonRow>
              ))}
            </ul>
          )}

          {linked.length > 0 && (
            <div>
              <h4 className="font-display text-[0.65rem] uppercase tracking-wider text-text-muted mb-1">Linked</h4>
              <ul>
                {linked.map((r) => (
                  <PersonRow key={r.id} r={r} busy={busy === r.id}>
                    <span className="text-xs text-text-dim">is <strong className="text-gold">{r.npc_name}</strong></span>
                    {/* The link reveals the connection; who the NPC is stays
                        the NPC's own eye, noted beside it. */}
                    <Button variant="ghost" onClick={() => setLinkRevealed(r, !r.npc_link_revealed)}
                      title={r.npc_link_revealed ? 'Hide this connection from the player' : 'Reveal this connection to the player'}>
                      {r.npc_link_revealed ? <><Eye size={11} /> Connection revealed</> : <><EyeOff size={11} /> Connection hidden</>}
                    </Button>
                    {r.npc_link_revealed && !r.npc_is_public && (
                      <span className="text-[0.65rem] text-text-muted"
                        title="Reveal the NPC in the table below to show the player who it is">
                        NPC hidden — shown as &quot;a campaign NPC&quot;
                      </span>
                    )}
                    <Button variant="ghost" onClick={() => unlink(r)} title={`Unlink ${r.name}`}>
                      <Unlink size={11} /> Unlink
                    </Button>
                  </PersonRow>
                ))}
              </ul>
            </div>
          )}

          {kept.length > 0 && (
            <div>
              <button type="button" onClick={() => setShowKept((v) => !v)}
                className="text-[0.7rem] text-text-muted hover:text-gold underline">
                {showKept ? 'Hide' : 'Show'} the {kept.length} kept as backstory
              </button>
              {showKept && (
                <ul className="mt-1">
                  {kept.map((r) => (
                    <PersonRow key={r.id} r={r} busy={busy === r.id}>
                      <Button variant="ghost" onClick={() => keep(r, false)} title="Put it back in the review list">
                        <Undo2 size={11} /> Review again
                      </Button>
                    </PersonRow>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
