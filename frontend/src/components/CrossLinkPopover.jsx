/**
 * components/CrossLinkPopover.jsx
 *
 * What a `[[Name]]` link opens.
 *
 * There is no location page in this app and the in-app Journey Map is DM-only,
 * so a link has nowhere to navigate to — it shows what it knows instead: the
 * name, the description, the pin image, and a way through to the shared map
 * when that location actually has a pin on one.
 *
 * An NPC popover is a name and nothing else, because `campaign_npcs` is a name
 * and nothing else. It exists so the branch is wired for the day NPCs grow a
 * description, and so a DM clicking one gets an answer rather than silence.
 *
 * A homebrew link — `[[spell:…]]`, `[[creature:…]]` — opens the entry's own
 * card: the spell card, or the stat block. The link index already carries the
 * body, filtered for the reader, so there is nothing to fetch.
 *
 * Placement reuses `placeCard`, which already handles flipping away from the
 * pointer near a viewport edge and is tested without a DOM.
 *
 * PORTALLED, and above the modal layer. The journal and diary read an entry
 * inside a `Modal`, which portals itself to the end of `<body>` — so a
 * popover rendered in place sat at the same z-50 but EARLIER in the document,
 * and opened behind the note that triggered it. Portalling puts it in the
 * same stacking layer; `z-[60]` puts it in front, and keeps it in front of the
 * `z-[51]` the modal's own panel uses.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { Skull, CircleHelp } from 'lucide-react';

import { Button, Markdown } from '@/components/ui';
import SpellCard from '@/components/SpellCard';
import StatBlockCard from '@/components/StatBlockCard';
import { spellFromHomebrew } from '@/data/homebrew';
import { placeCard } from '@/data/placeCard';
import { campaignsApi } from '@/api/campaigns';

/**
 * Dead or unknown, beside the name. Mirrors the NPC list's marker, and
 * only ever renders for a DM — `life_state` is withheld from players.
 */
const ICON = { npc: '🧟', location: '📍', spell: '✨', creature: '🐉' };
// The far end of an NPC's relationship: a party member, another NPC, or a
// character's relative from the Char Tree.
const OTHER_ICON = { player: '🙂', npc: '🧟', relationship: '👪' };
const HOMEBREW = new Set(['spell', 'creature']);

const LIFE = {
  dead:    { label: 'Dead',    Icon: Skull,      cls: 'text-danger' },
  unknown: { label: 'Unknown', Icon: CircleHelp, cls: 'text-text-muted' },
};

/**
 * @param {{kind:string,id:number,name:string,description?:string}|null} target
 * @param {{x:number,y:number}} at        where the link was clicked
 * @param {string|null} mapPath           public map URL, when one is shared
 * @param {Function} [onMap]              open this location's map in the app
 */
/**
 * `links` / `onLinkClick` (optional): the reader's link index and the page's
 * opener, so `[[Name]]` inside an NPC's or place's own text links onward and
 * opens that card here instead. Without them those names are plain text.
 */
export default function CrossLinkPopover({ target, at, campaignId, mapPath, onMap, onClose, links = null, onLinkClick }) {
  const ref = useRef(null);
  const [pos, setPos] = useState(null);
  const [image, setImage] = useState(null);
  const [rels, setRels] = useState(null);

  // Measured, not assumed: the box is as tall as the description is long.
  // A new card starts off-screen until it has been measured…
  useLayoutEffect(() => { setPos(null); }, [target, at]);
  // …and is measured AGAIN when the relationships or the pin image arrive.
  // Measuring only on open placed the card for its empty height: opened from
  // a row low on the screen it sat flush with the bottom edge, and the
  // Relationships block that loaded a moment later grew below it, unseen.
  useLayoutEffect(() => {
    if (!target || !ref.current) return;
    const { width, height } = ref.current.getBoundingClientRect();
    setPos(placeCard({
      x: at?.x ?? 0, y: at?.y ?? 0, width, height,
      vw: window.innerWidth, vh: window.innerHeight,
    }));
  }, [target, at, rels, image]);

  /**
   * The pin image is fetched only now. It is a base64 column, so it is kept
   * out of the link-targets index that the autocomplete loads for every
   * campaign.
   */
  useEffect(() => {
    setImage(null);
    if (!target || target.kind !== 'location' || !campaignId) return;
    let alive = true;
    campaignsApi.listLocations(campaignId)
      .then((rows) => {
        if (!alive) return;
        const hit = (rows ?? []).find((r) => String(r.id) === String(target.id));
        setImage(hit?.image_data || null);
      })
      .catch(() => { /* the popover is still useful without it */ });
    return () => { alive = false; };
  }, [target, campaignId]);

  /*
   * Who this NPC is connected to. Fetched here rather than carried on the
   * target, because the lists that open this card hold the NPC row and the
   * row has no edges on it — and asking for every NPC's edges to render a
   * list would be a query per row.
   *
   * What comes back is already filtered by the server: a player gets the
   * public edges only, and never one pointing at an NPC they have not met.
   * So there is no role check here — the same reasoning as private_info.
   */
  useEffect(() => {
    setRels(null);
    if (!target || target.kind !== 'npc' || !campaignId) return undefined;
    let alive = true;
    campaignsApi.npcRelationships(campaignId, target.id)
      .then((rows) => { if (alive) setRels(rows ?? []); })
      .catch(() => { /* the card is still worth reading without them */ });
    return () => { alive = false; };
  }, [target, campaignId]);

  useEffect(() => {
    if (!target) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  return createPortal(
    <>
      {/* A click anywhere else dismisses it. Transparent, so it does not dim
          the entry you are reading — but it must sit above the modal, or the
          modal swallows the click and the popover cannot be dismissed. */}
      <div className="fixed inset-0 z-[59]" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-label={target.name}
        /* A CARD, not a tooltip. It was 288px of 12px text, which is the
           wrong shape for a description somebody wants to read — and for a
           player it is the only view of an NPC there is. */
        /* Never taller than the screen: a long one scrolls inside rather
           than running off the bottom edge where nothing can reach it. */
        className="fixed z-[60] w-[30rem] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-1.75rem)]
                   overflow-y-auto bg-surface2 border
                   border-[var(--gold-dim)] rounded-sm shadow-xl p-4 flex flex-col gap-2.5"
        style={pos
          ? { left: pos.left, top: pos.top }
          // Off-screen for the measuring pass, so it is never seen unplaced.
          : { left: -9999, top: -9999 }}
      >
        <div className="flex items-baseline gap-2">
          <span aria-hidden="true">{ICON[target.kind] ?? '📍'}</span>
          <h4 className="font-display text-gold text-base flex-1 min-w-0 truncate">{target.name}</h4>
          {/* Dead, or nobody knows. No gate needed: `life_state` is only
              sent to a DM, so for a player the field is absent and nothing
              renders — the same way private_info decides its own branch. */}
          {target.kind === 'npc' && LIFE[target.life_state]?.Icon && (() => {
            const { Icon, label, cls } = LIFE[target.life_state];
            return <Icon size={14} className={`${cls} flex-shrink-0 self-center`}
              aria-label={label} title={label} />;
          })()}
          <button type="button" onClick={onClose} aria-label="Close"
            className="text-text-muted hover:text-gold text-sm leading-none">✕</button>
        </div>

        {image && (
          <img src={image} alt="" className="w-full max-h-32 object-contain rounded-sm" />
        )}

        {/* An NPC the DM has not revealed only ever reaches a DM — the index
            a player loads leaves hidden ones out entirely — so this badge is
            a reminder to the DM, never a hint to the table. */}
        {target.kind === 'npc' && target.is_public === false && (
          <p className="text-[0.7rem] font-display uppercase tracking-wider text-text-muted">
            Not met yet · hidden from players
          </p>
        )}

        {/* Homebrew. The badges say how the reader came to have it: for the
            DM whether the table can see it, for a player whether it was given
            to them rather than revealed to everyone. */}
        {HOMEBREW.has(target.kind) && (
          <>
            {(target.is_public === false || target.granted === true) && (
              <p className="text-[0.7rem] font-display uppercase tracking-wider text-text-muted">
                Homebrew · {target.granted === true ? 'given to you' : 'hidden from players'}
              </p>
            )}
            <div className="max-h-[26rem] overflow-y-auto text-[0.9rem]">
              {target.kind === 'spell'
                ? <SpellCard spell={spellFromHomebrew(target)} />
                : <StatBlockCard stats={target.data ?? {}} fallbackName={target.name} />}
            </div>
          </>
        )}

        {HOMEBREW.has(target.kind) ? null : (target.description || target.public_info || target.private_info) ? (
          <div className="text-[0.9rem] leading-relaxed text-text-dim max-h-[22rem] overflow-y-auto flex flex-col gap-2">
            {target.description && <Markdown links={links} onLinkClick={onLinkClick}>{target.description}</Markdown>}
            {/* An NPC's fields are different things — who they are, what the
                party has worked out, and what only the DM knows — so they are
                not run together into one blob. */}
            {target.public_info && (
              <>
                {target.description && <hr className="border-border" />}
                <Markdown links={links} onLinkClick={onLinkClick}>{target.public_info}</Markdown>
              </>
            )}
            {/* Shown when it is THERE, which is the gate: the server never
                sends private_info to a player, so this branch can only ever
                render for someone entitled to it. No role check here would
                add anything a missing field has not already decided. */}
            {target.private_info && (
              <>
                <hr className="border-[var(--gold-dim)]" />
                <p className="font-display uppercase tracking-wider text-[0.65rem] text-text-muted">
                  Your notes
                </p>
                <Markdown links={links} onLinkClick={onLinkClick}>{target.private_info}</Markdown>
              </>
            )}
          </div>
        ) : (
          <p className="text-[0.8rem] text-text-muted italic">
            {target.kind === 'npc'
              ? 'No notes on this one yet.'
              : 'No description yet.'}
          </p>
        )}

        {/* Who they are connected to. `label` is the relationship as the DM
            wrote it on the Char Tree — "owes money to", "sister of" — so
            the line reads as a sentence rather than a category. */}
        {target.kind === 'npc' && !!rels?.length && (
          <div className="flex flex-col gap-1 border-t border-border pt-2">
            <p className="font-display uppercase tracking-wider text-[0.65rem] text-text-muted">
              Relationships ({rels.length})
            </p>
            <ul className="flex flex-col gap-1">
              {rels.map((r) => (
                <li key={r.id} className="text-[0.78rem] leading-snug">
                  <span className="text-text-muted">{r.outgoing ? '→' : '←'}</span>{' '}
                  <span aria-hidden="true">{OTHER_ICON[r.other_type] ?? '🧟'}</span>{' '}
                  <span className="text-text">{r.other_name}</span>
                  {r.label && <span className="text-text-dim"> · {r.label}</span>}
                  {/* DM only: the field is simply absent for a player, so
                      there is nothing to gate. A private edge is marked
                      rather than hidden — the DM is looking at their own
                      Char Tree and needs to know which ones the table
                      cannot see. */}
                  {r.is_public === false && (
                    <span className="text-[0.65rem] text-text-muted italic"> · hidden</span>
                  )}
                  {r.notes && (
                    <span className="block text-[0.7rem] text-text-muted italic pl-4">{r.notes}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Who is standing here. Supplied by the caller rather than fetched:
            the lists that open this card already hold every NPC, and a
            request per card would be a round trip to answer a question the
            page can already answer. A player's copy of that list contains
            only revealed NPCs, so this cannot leak one. */}
        {target.kind === 'location' && !!target.here?.length && (
          <div className="flex flex-col gap-1 border-t border-border pt-2">
            <p className="font-display uppercase tracking-wider text-[0.65rem] text-text-muted">
              Here ({target.here.length})
            </p>
            <div className="flex flex-wrap gap-1">
              {target.here.map((n) => (
                <span
                  key={n.id}
                  className={`text-[0.68rem] px-1.5 py-0.5 rounded-sm border ${
                    n.is_public
                      ? 'bg-surface3 border-border text-text'
                      : 'bg-surface2 border-border text-text-muted'
                  }`}
                  title={n.is_public ? n.name : `${n.name} — not met yet`}
                >
                  🧟 {n.name}{n.is_public ? '' : ' ·'}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* A map OF this place, or the one it is pinned on. `onMap` is the
            in-app route; `mapPath` is the public share link the reading
            views pass. They are different journeys, so both can appear. */}
        {onMap && target.kind === 'location' && target.map_id && (
          <Button variant="ghost" onClick={() => { onMap(target); onClose(); }}>
            🗺 Open “{target.map_name}”
          </Button>
        )}

        {mapPath && target.kind === 'location' && (
          <Button variant="ghost" onClick={() => window.open(mapPath, '_blank', 'noopener')}>
            🗺 Show on the map
          </Button>
        )}
      </div>
    </>,
    document.body,
  );
}
