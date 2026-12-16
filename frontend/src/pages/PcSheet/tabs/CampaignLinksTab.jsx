/**
 * pages/PcSheet/tabs/CampaignLinksTab.jsx
 *
 * Everything the DM has shared with the table, in one place.
 *
 * It exists because there was nowhere to put a share link. A DM would copy a
 * map URL into Discord and that was the only copy; lose the message and the
 * map was unreachable, because the in-app Journey Map is DM-only. A player
 * hitting a dead link got "Map not found", which reads as though the map is
 * gone rather than the link being stale.
 *
 * The server lists only what carries a share token, so there is nothing to
 * hide here — the DM sees the same list a player does, which is the point: it
 * answers "what has the table been given", not "what exists".
 *
 * These links open read-only pages that require a logged-in member of this
 * campaign. They are a convenience for the table, not something to hand to
 * anyone outside it.
 */
import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

import { Spinner } from '@/components/ui';
import CrossLinkPopover from '@/components/CrossLinkPopover';
import { campaignsApi } from '@/api/campaigns';
import { useToast } from '@/hooks/useToast';
import { useCrossLinks } from '@/hooks/useCrossLinks';
import { pointOf } from '@/data/placeCard';
import { loreKind } from '@/data/lore';
import { useAuth } from '@/contexts/AuthContext';

/** When it was shared. The date alone — the hour is never the question. */
function sharedOn(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

/**
 * One link. A real `<a>`, not a button with an onClick: these open a public
 * page that works without a session, so middle-click, copy-link and open-in-
 * new-tab all have to behave the way they look like they will.
 */
function LinkCard({ icon, title, subtitle, href, meta }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="bg-surface2 border border-border rounded-sm p-3 flex items-start gap-3
                 hover:border-[var(--gold-dim)] transition-colors group"
    >
      <span className="text-lg leading-none mt-0.5 flex-shrink-0" aria-hidden="true">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-gold text-sm group-hover:underline truncate">
          {title}
        </span>
        {subtitle && <span className="block text-[0.7rem] text-text-dim truncate">{subtitle}</span>}
        {meta && <span className="block text-[0.65rem] text-text-muted mt-0.5">{meta}</span>}
      </span>
      <span className="text-text-muted text-xs flex-shrink-0 mt-0.5" aria-hidden="true">↗</span>
    </a>
  );
}

/**
 * One NPC or place, as a row that opens its card.
 *
 * A row rather than a full card: a campaign has dozens of each, and forty
 * expanded blocks is a scroll rather than a list. The card carries the prose;
 * this carries enough to recognise which one you want.
 *
 * `is_public === false` only ever reaches a DM looking at their own sheet —
 * the server leaves hidden rows out of a player's list entirely.
 */
function EntityRow({ icon, row, kind, onOpen }) {
  return (
    <button
      type="button"
      onClick={(e) => onOpen({ target: { ...row, kind }, at: pointOf(e) })}
      className="w-full text-left bg-surface2 border border-border rounded-sm px-3 py-2
                 flex items-start gap-3 hover:border-[var(--gold-dim)] transition-colors"
    >
      <span className="text-base leading-none mt-0.5 flex-shrink-0" aria-hidden="true">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2 flex-wrap">
          <span className="font-display text-gold text-sm">{row.name}</span>
          {row.location_name && (
            <span className="text-[0.65rem] text-text-muted">📍 {row.location_name}</span>
          )}
          {row.size_type && (
            <span className="text-[0.65rem] text-text-muted">{row.size_type}</span>
          )}
          {row.is_public === false && (
            <span className="text-[0.7rem] font-display uppercase tracking-wider text-text-muted">
              hidden from players
            </span>
          )}
        </span>
        {row.description && (
          <span className="block text-[0.7rem] text-text-dim truncate">{row.description}</span>
        )}
      </span>
    </button>
  );
}

/*
 * People and Places in newspaper columns, up to four, like Search's results:
 * a campaign meets dozens of each and every row is one short line, so a
 * single full-width column was mostly empty space and a long scroll. Columns
 * rather than a grid so A–Z runs down each column, not across; each row is
 * kept whole (break-inside-avoid). Maps and timelines stay one per line —
 * their subtitles and dates do not fit a narrow tile.
 */
const ENTITY_COLUMNS = 'columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-2';

/*
 * Folded sections, as on Home: per browser and per account, so the DM's
 * laptop at the table does not hand one person's folds to the next. Not per
 * campaign — the four sections are the same in every one, and a player who
 * never reads Places wants it folded everywhere.
 */
const foldedKey = (user) => `campaign-links-folded:${user?.id ?? 'guest'}`;

function readFolded(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]');
    return new Set(Array.isArray(v) ? v : []);
  } catch {
    return new Set();
  }
}

function Section({ title, hint, open, onToggle, children }) {
  return (
    <section>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full flex items-center gap-1.5 text-left border-b border-[var(--gold-dim)] mb-2 pb-1 group"
      >
        <span className="text-text-muted group-hover:text-gold">
          {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        </span>
        <h3 className="font-display uppercase tracking-widest text-[0.65rem] text-gold">
          {title}
        </h3>
      </button>
      {open && hint && <p className="text-[0.65rem] text-text-muted italic mb-2">{hint}</p>}
      {open && children}
    </section>
  );
}

export default function CampaignLinksTab({ campaignId }) {
  const { toast } = useToast();
  const [links, setLinks] = useState(null);
  const { user } = useAuth();
  const key = foldedKey(user);
  const [foldedFor, setFoldedFor] = useState(() => ({ key, set: readFolded(key) }));
  // Another account on this browser: their folds, read during render so the
  // previous account's never flash.
  if (foldedFor.key !== key) setFoldedFor({ key, set: readFolded(key) });
  const folded = foldedFor.set;
  const fold = (id) => ({
    open: !folded.has(id),
    onToggle: () => setFoldedFor((prev) => {
      const next = new Set(prev.set);
      if (next.has(id)) next.delete(id); else next.add(id);
      try { localStorage.setItem(prev.key, JSON.stringify([...next])); } catch { /* private window */ }
      return { ...prev, set: next };
    }),
  });
  const [loading, setLoading] = useState(false);
  // The card opened by clicking a person or a place.
  const [card, setCard] = useState(null);   // { target, at } | null
  // A `[[Name]]` inside a card's own text opens that card in its place.
  const { index: linkIndex, targetFor } = useCrossLinks(campaignId);
  const openLink = useCallback(({ kind, id, name }, e) => {
    const hit = targetFor({ kind, id, name });
    if (hit) setCard({ target: hit, at: { x: e.clientX, y: e.clientY } });
  }, [targetFor]);

  const load = useCallback(async () => {
    if (!campaignId) { setLinks(null); return; }
    setLoading(true);
    try {
      setLinks(await campaignsApi.listLinks(campaignId));
    } catch (e) {
      toast(e?.message || String(e), 'error');
      setLinks({ maps: [], timelines: [], npcs: [], places: [], lore: [] });
    } finally { setLoading(false); }
  }, [campaignId, toast]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (!links) {
    return (
      <p className="text-text-dim text-sm italic text-center py-8">
        Pick a campaign to see what has been shared with you.
      </p>
    );
  }

  const { maps = [], timelines = [], npcs = [], places = [], lore = [] } = links;
  const nothing = !maps.length && !timelines.length && !npcs.length && !places.length && !lore.length;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[0.7rem] text-text-muted italic">
        Everything your DM has shared with the table. These open as read-only pages, and only
        for someone logged in and playing in this campaign — so a link that escapes the table
        shows a stranger nothing.
      </p>

      {nothing && (
        <p className="text-text-dim text-sm italic text-center py-8">
          Nothing has been shared yet. Your DM can share a journey map from the map itself, and a
          timeline from the Timeline page.
        </p>
      )}

      {/* A column, as asked — one card per line rather than a grid, because a
          map name plus the date it was shared does not fit a narrow tile. */}
      {!!maps.length && (
        <Section title={`🗺 Journey maps (${maps.length})`} {...fold('maps')}>
          <div className="flex flex-col gap-2">
            {maps.map((m) => (
              <LinkCard
                key={m.token}
                icon="🗺"
                title={m.name}
                subtitle="Players' map — hidden locations and the road network are not drawn"
                meta={m.shared_at ? `shared ${sharedOn(m.shared_at)}` : null}
                href={m.path}
              />
            ))}
          </div>
        </Section>
      )}

      {!!timelines.length && (
        <Section title={`📜 Timelines (${timelines.length})`} {...fold('timelines')}>
          <div className="flex flex-col gap-2">
            {timelines.map((t) => (
              <LinkCard
                key={t.token}
                icon="📜"
                title={t.scope === 'campaign' ? 'Campaign timeline' : t.name}
                subtitle={t.scope === 'campaign'
                  ? 'Every event the DM has made visible'
                  : `${t.player_name ? `${t.player_name} — ` : ''}one timeline only`}
                meta={t.shared_at ? `shared ${sharedOn(t.shared_at)}` : null}
                href={t.path}
              />
            ))}
          </div>
        </Section>
      )}

      {/* Not LinkCards: an NPC has no page to open, so a card that looks
          clickable and is not would be worse than plain text. The server
          sends a player only the revealed ones, and never private notes. */}
      {!!npcs.length && (
        <Section
          title={`🧟 People (${npcs.length})`}
          {...fold('people')}
          hint="Who you have met. Click one to read what you know about them."
        >
          <div className={ENTITY_COLUMNS}>
            {npcs.map((n) => (
              <div key={n.id} className="break-inside-avoid mb-2">
                <EntityRow icon="🧟" row={n} kind="npc" onOpen={setCard} />
              </div>
            ))}
          </div>
        </Section>
      )}

      {!!places.length && (
        <Section
          title={`📍 Places (${places.length})`}
          {...fold('places')}
          hint="Where you have been, or heard of. Click one to read about it."
        >
          <div className={ENTITY_COLUMNS}>
            {places.map((l) => (
              <div key={l.id} className="break-inside-avoid mb-2">
              <EntityRow
                icon="📍"
                // Who the party knows to be here. `npcs` is already the
                // filtered list, so a place cannot reveal someone unmet.
                row={{ ...l, here: npcs.filter((n) => String(n.current_location_id) === String(l.id)) }}
                kind="location"
                onOpen={setCard}
              />
              </div>
            ))}
          </div>
        </Section>
      )}

      {!!lore.length && (
        <Section
          title={`📚 Lore (${lore.length})`}
          hint="Organizations, factions, gods and more that you know of. Click one to read about it."
          {...fold('lore')}
        >
          <div className={ENTITY_COLUMNS}>
            {lore.map((l) => (
              <div key={l.id} className="break-inside-avoid mb-2">
                <EntityRow
                  icon={loreKind(l.kind).icon}
                  // `kind` is the list it is from; the entry's own kind rides as lore_kind.
                  row={{ ...l, lore_kind: l.kind, size_type: loreKind(l.kind).label }}
                  kind="lore"
                  onOpen={setCard}
                />
              </div>
            ))}
          </div>
        </Section>
      )}

      <CrossLinkPopover
        target={card?.target ?? null}
        at={card?.at}
        campaignId={campaignId}
        links={linkIndex}
        onLinkClick={openLink}
        onClose={() => setCard(null)}
      />
    </div>
  );
}
