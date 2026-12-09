/**
 * pages/PcSheet/index.jsx
 *
 * PC Character Sheet — fully migrated from the legacy pc-sheet.html.
 * DM + Player access (guard in App.jsx).
 *
 * Tabs:
 *   ⚔️ Character  — name, portrait, story, traits, flaws, goals
 *   🎲 Stats      — embedded NpcSheet iframe bridge
 *   🌳 Relationships — relationship list + SVG graph
 *   📢 Public Info
 *   🔒 Private Info  (player + DM)
 *   📜 DM Notes      (DM only)
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Printer } from 'lucide-react';

import AppHeader    from '@/components/layout/AppHeader';
import { Button, Spinner, Markdown } from '@/components/ui';
import { usePcSheet }        from '@/hooks/usePcSheet';
import { useArrival }        from '@/hooks/useArrival';
import { flashEntry }        from '@/utils/flashEntry';
import { useToast }          from '@/hooks/useToast';
import { pcApi }             from '@/api/pc';
import { diaryApi }          from '@/api/diary';

import {
  CharacterTab, StatsTab, RelationsTab,
  PublicInfoTab, PrivateTab, DmNotesTab, DiaryTab, InventoryTab, JournalTab,
  CampaignLinksTab,
} from './tabs';
import './pc-print.css';

// ─────────────────────────────────────────────────────────────────────────────
// Tab definitions
// ─────────────────────────────────────────────────────────────────────────────
// Narrative first, then the two reference sheets. Stats and Inventory sit at
// the end because they are the ones you open mid-session and scroll inside,
// not the ones you read through when getting to know a character.
/** The sheet tab that holds each field Search can match on. */
const FIELD_TAB = {
  name: 'character', story: 'character', traits: 'character', flaws: 'character', goals: 'character',
  public_info: 'public', private_info: 'private',
};

const TABS = [
  { id: 'character',  label: '⚔️ Character',     role: 'any' },
  { id: 'public',     label: '📢 Public Info',    role: 'any' },
  { id: 'private',    label: '🔒 Private Info',   role: 'any' },
  { id: 'relations',  label: '🌳 Relationships',  role: 'any' },
  // The player's diary lives on the character sheet, not in its own module —
  // it is part of the character. The DM sees it here read-only, and in bulk
  // from the Diary module.
  { id: 'diary',      label: '📔 Diary',          role: 'any' },
  // The Campaign Journal is the one shared surface: every player writes, the
  // whole table reads. Distinct from the Diary above (one player's own) and
  // from the DM's campaign Diary module (the session record).
  { id: 'journal',    label: '📖 Journal',        role: 'any' },
  // 'shared' — the DM always sees this tab; a player sees it only when the DM
  // has actually shared a note with them (the API only ever returns the
  // dm_visible ones to a player, so a non-empty list means exactly that).
  { id: 'dmnotes',    label: '📜 DM Notes',       role: 'shared' },
  { id: 'stats',      label: '🎲 Stats Sheet',    role: 'any' },
  { id: 'inventory',  label: '🎒 Inventory',     role: 'any' },
  // Everything the DM has shared with the table — public maps and timelines.
  // Last, because it points away from this sheet rather than describing it.
  // The server lists only what carries a share token, so there is nothing
  // role-dependent about it: the DM sees the same list a player does.
  { id: 'links',      label: '🔗 Campaign Links', role: 'any' },
];

// ─────────────────────────────────────────────────────────────────────────────
// Tab bar
// ─────────────────────────────────────────────────────────────────────────────
function TabBar({ tabs, active, isDM, hasSharedNotes, onSelect }) {
  return (
    <div className="flex overflow-x-auto border-b border-border flex-shrink-0 bg-surface">
      {tabs.map(t => {
        if (t.role === 'dm' && !isDM) return null;
        if (t.role === 'shared' && !isDM && !hasSharedNotes) return null;
        const isDmTab = t.role === 'dm' || t.role === 'shared';
        return (
          <button
            key={t.id}
            onClick={() => onSelect(t.id)}
            className={[
              'px-4 py-2.5 font-display uppercase tracking-wider text-[0.65rem]',
              'border-r border-border transition-colors flex-shrink-0 whitespace-nowrap',
              active === t.id
                ? 'text-gold border-b-2 border-b-gold bg-surface2 -mb-px'
                : isDmTab
                  ? 'text-[#d49f9f] hover:text-[#e8aaaa] hover:bg-surface2'
                  : 'text-text-dim hover:text-gold hover:bg-surface2',
            ].join(' ')}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PcPrintDoc — a print-only document.
//
// This renders PLAIN markup rather than reusing the editable tab components.
// Reusing them meant the PDF contained live form controls, so a long story
// printed as a scrolled-to-the-top textarea, and the app's dark surfaces came
// out as solid blocks on paper. A print document has no business holding
// <textarea>s and buttons.
//
// The Stats section stays an iframe: it is a separate document with its own
// parchment print stylesheet, which already prints well.
// ─────────────────────────────────────────────────────────────────────────────

/** A titled block of text. Title and body stay together across a page break. */
function PrintBlock({ title, children }) {
  if (!children || (typeof children === 'string' && !children.trim())) return null;
  return (
    <div className="pc-print-block">
      <h3>{title}</h3>
      {/* Story, traits, flaws and goals are Markdown, as on the Character tab. */}
      <Markdown className="pc-print-text">{children}</Markdown>
    </div>
  );
}

function PcPrintDoc({
  charData, isDM, relationships, crossConnections, dmNotes, diary,
}) {
  const portrait = charData?.picture_data || charData?.picture_url || null;
  const visibleRels = relationships ?? [];
  // A player prints the notes shared with them, the same ones their DM Notes tab
  // shows. The API never sends them a hidden note, so the filter is belt and
  // braces rather than the thing keeping hidden notes off a player's PDF.
  const notes = isDM ? (dmNotes ?? []) : (dmNotes ?? []).filter((n) => n.dm_visible);

  return (
    <div className="pc-print-doc" aria-hidden="true">
      <h1 className="pc-print-title">{charData?.name || 'Character Sheet'}</h1>

      <section className="pc-print-section">
        {portrait && (
          <img className="pc-print-portrait" src={portrait} alt="" />
        )}
        <PrintBlock title="Story">{charData?.story}</PrintBlock>
        <PrintBlock title="Personality Traits">{charData?.traits}</PrintBlock>
        <PrintBlock title="Flaws">{charData?.flaws}</PrintBlock>
        <PrintBlock title="Goals &amp; Motivations">{charData?.goals}</PrintBlock>
      </section>

      {(visibleRels.length > 0 || (crossConnections ?? []).length > 0) && (
        <section className="pc-print-section">
          <div className="pc-print-block">
            <h3>Relationships</h3>
            <ul className="pc-print-list">
              {visibleRels.map((r) => (
                <li key={r.id}>
                  <strong>{r.name}</strong>
                  {r.relation_type ? ` — ${r.relation_type}` : ''}
                  {r.status_label ? ` (${r.status_label})` : ''}
                  {r.is_dm_only ? ' [DM only]' : ''}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <PrintSection title="Public Information" body={charData?.public_info} />
      <PrintSection title="Private Information" body={charData?.private_info} />

      {notes.length > 0 && (
        <section className="pc-print-section">
          <div className="pc-print-block">
            <h3>DM Notes</h3>
            {notes.map((n) => (
              <div key={n.id} className="pc-print-note">
                {/* Markdown, matching the DM Notes tab. The printed copy
                    showing asterisks the screen resolves is the same split
                    that made the search view worth fixing. */}
                <Markdown className="pc-print-text">{n.content}</Markdown>
                {/* The Visible/Hidden status only means anything to the DM —
                    every note on a player's copy is one shared with them. */}
                {isDM && (
                  <span className="pc-print-tag">{n.dm_visible ? 'Visible to player' : 'Hidden'}</span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* The diary starts on a fresh page, so the sheet and the journal can be
          printed, filed or handed over separately. Rendered only when there is
          something in it — an empty section would force a blank page. */}
      {(diary ?? []).length > 0 && (
        <section className="pc-print-diary">
          <h2 className="pc-print-diary-title">Diary</h2>
          {diary.map((e) => (
            <div key={e.id} className="pc-print-block">
              <h3>{e.title}</h3>
              <div className="pc-print-diary-meta">
                {[e.category, e.session_no != null ? `Session ${e.session_no}` : null]
                  .filter(Boolean).join(' · ')}
              </div>
              {/* Diary bodies are markdown, unlike the plain-text sheet fields.
                  pc-print.css neutralises the renderer's colour classes, so the
                  structure survives and the palette does not. */}
              {e.body && <Markdown className="pc-print-text">{e.body}</Markdown>}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

/** A whole page for one long text field, omitted entirely when empty. */
/*
 * Public and Private Information, printed.
 *
 * Markdown, matching the screen. These two are the long prose fields of the
 * sheet — unlike Story/Traits/Flaws/Goals, which are plain by design and go
 * through PrintBlock as strings. pc-print.css neutralises the renderer's
 * colour classes, so the structure survives and the palette does not.
 */
function PrintSection({ title, body }) {
  if (!body || !String(body).trim()) return null;
  return (
    <section className="pc-print-section">
      <div className="pc-print-block">
        <h3>{title}</h3>
        <Markdown className="pc-print-text">{body}</Markdown>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────
export default function PcSheet() {
  const navigate  = useNavigate();
  const { toast } = useToast();

  const {
    isDM,
    campaigns, currentCampaign, currentCampaignId, onCampaignChange,
    players, playersLoading, currentPlayerId, onPlayerChange,
    charData, setCharData, relationships, crossConnections, dmNotes, inventory, myCards,
    sheetLoading, hasSheet,
    saveCharacter, uploadPortrait,
    addRelationship, editRelationship, deleteRelationship, toggleRelVisibility,
    addDmNote, editDmNote, toggleNoteVisibility, deleteDmNote,
    addItem, editItem, removeItem, assignCard, giveItem, setItemCard, setCoins,
    exportSheet, getPublicLink, refreshInventoryQuietly,
  } = usePcSheet();

  // Track active tab per-player so switching player resets to Character
  const [activeTab, setActiveTab] = useState('character');

  /*
   * Keep the Inventory tab current while it is open, so an item or coins the
   * DM grants appear on a player's screen without a reload. No push channel
   * exists, so: once on opening the tab, whenever the window comes back into
   * view or focus, and every 20s while it is visible. A hidden tab asks for
   * nothing.
   *
   * Skipped while you are typing in a field — replacing the list under an
   * open edit would be worse than being 20s late. Focus and visibility fire
   * together when you switch back, so refreshes closer than 2s are merged.
   */
  useEffect(() => {
    if (activeTab !== 'inventory' || !currentPlayerId) return undefined;
    let last = 0;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      const now = Date.now();
      if (now - last < 2000) return;
      last = now;
      refreshInventoryQuietly();
    };
    refresh();
    const timer = setInterval(refresh, 20000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [activeTab, currentPlayerId, refreshInventoryQuietly]);
  const [printing, setPrinting] = useState(false);
  const [printDiary, setPrintDiary] = useState([]);

  function handlePlayerChange(pid) {
    setActiveTab('character');
    onPlayerChange(pid);
  }

  // Search's "Open in the module": ?campaign=3&player=12&tab=dmnotes opens
  // that campaign, that character, on that tab — once the campaign list is in,
  // or the selects would be handed ids they have no option for. `field` (what
  // the search matched) picks the tab that holds it and marks the box;
  // `focus` marks one DM note.
  useArrival(campaigns.length > 0, async ({ campaign, player, tab: linked, field, focus }) => {
    const tab = FIELD_TAB[field] ?? linked;
    // Strings, as the campaign and character selects hand them over.
    if (!campaigns.some((c) => String(c.id) === String(campaign))) return;
    await onCampaignChange(String(campaign));
    if (!player) return;
    await onPlayerChange(String(player));
    if (TABS.some((t) => t.id === tab)) setActiveTab(tab);
    if (focus) flashEntry(`dm-note:${focus}`);
    else if (field) flashEntry(`field:${field}`);
  });

  // Print the whole sheet. The print document is plain markup rendered from the
  // loaded data — no iframe, no editable tabs — so there is nothing to load and
  // nothing to hand-shake with. One frame to let React commit it is enough.
  //
  // This used to wait on the print copy's iframe reporting its height, which in
  // turn replaced a flat 800ms guess. Both are gone with the iframe.
  async function handlePrintAll() {
    if (!hasSheet) { toast('Open a character sheet first.', 'error'); return; }
    // The diary is not loaded by the sheet itself (it lives in its own tab and
    // fetches on open), so pull it now. Failing costs the diary section, not
    // the printout — and it must land in state BEFORE the frames below, or the
    // print document commits without it.
    const entries = currentCampaignId && currentPlayerId
      ? await diaryApi.playerList(currentCampaignId, currentPlayerId).catch(() => [])
      : [];
    setPrintDiary(entries || []);
    setPrinting(true);
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
    window.print();
    setPrinting(false);
  }

  // Stats save (via postMessage bridge)
  async function handleSaveStats(statsPayload) {
    await pcApi.saveStats(currentPlayerId, statsPayload);
    setCharData(prev => ({ ...prev, stats: statsPayload }));
  }

  // Actions bag passed to tab components
  const actions = {
    saveCharacter,
    uploadPortrait,
    addRelationship,
    editRelationship,
    deleteRelationship,
    toggleRelVisibility,
    addDmNote,
    editDmNote,
    toggleNoteVisibility,
    deleteDmNote,
    addItem, editItem, removeItem, assignCard, giveItem, setItemCard, setCoins,
    getPublicLink,
  };

  const selectorCls = 'hdr-sel';

  return (
    <>
      <AppHeader icon="🧝" name="PC Character Sheet">
        {/*
          A selector with one option is a control that cannot do anything. For
          a player with a single character — the common case, and the one this
          page is for on a phone — both of these are noise, and on a narrow
          header they wrap onto their own line and cost real vertical space.
          Shown whenever there is an actual choice, and always for a DM.
        */}
        {(isDM || campaigns.length > 1) && (
          <select
            className={selectorCls}
            value={currentCampaignId ?? ''}
            onChange={e => onCampaignChange(e.target.value || null)}
          >
            <option value="">— Select Campaign —</option>
            {[...campaigns].sort((a, b) => (a.name || '').localeCompare(b.name || '')).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        )}

        {(isDM || players.length > 1) && (
          <select
            className={selectorCls}
            value={currentPlayerId ?? ''}
            onChange={e => handlePlayerChange(e.target.value || null)}
            disabled={!currentCampaignId || playersLoading}
          >
            <option value="">— Select Player —</option>
            {[...players].sort((a, b) => (a.player_name || '').localeCompare(b.player_name || '')).map(p => <option key={p.id} value={p.id}>{p.player_name}</option>)}
          </select>
        )}

        {/* Action buttons — only when a sheet is loaded */}
        {hasSheet && (
          <>
            <Button variant="default"
              onClick={() => navigate(`/timeline?campaign=${currentCampaignId}&player=${currentPlayerId}`)}>
              📜 Timeline
            </Button>
            <Button variant="default" onClick={exportSheet}>
              <Download size={12} className="inline mr-1" /> Export
            </Button>
            <Button variant="default" loading={printing}
              onClick={handlePrintAll}>
              <Printer size={12} className="inline mr-1" /> PDF
            </Button>
          </>
        )}
      </AppHeader>

      {/* Main content */}
      <div className={`pc-screen flex-1 flex flex-col overflow-hidden min-h-0${printing ? ' pc-screen-printing' : ''}`}>
        {!hasSheet ? (
          /* Empty state */
          <div className="flex-1 flex flex-col items-center justify-center text-text-dim italic gap-3">
            <span className="text-5xl">🎲</span>
            <p>Select a campaign and player to view the Character Sheet</p>
            {sheetLoading && <Spinner />}
          </div>
        ) : sheetLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <Spinner />
          </div>
        ) : (
          <>
            <TabBar
              tabs={TABS}
              active={activeTab}
              isDM={isDM}
              hasSharedNotes={(dmNotes ?? []).length > 0}
              onSelect={setActiveTab}
            />

            <div className={[
              'flex-1 min-h-0',
              activeTab === 'stats' ? 'flex flex-col overflow-hidden' : 'overflow-y-auto p-4',
            ].join(' ')}>
              {activeTab === 'character' && (
                <CharacterTab
                  charData={charData}
                  playerId={currentPlayerId}
                  actions={actions}
                />
              )}
              {activeTab === 'stats' && (
                <StatsTab
                  key={currentPlayerId}
                  playerId={currentPlayerId}
                  campaignId={currentCampaignId}
                  charData={charData}
                  onSaveStats={handleSaveStats}
                />
              )}
              {activeTab === 'relations' && (
                <RelationsTab
                  relationships={relationships}
                  crossConnections={crossConnections}
                  playerId={currentPlayerId}
                  charName={charData?.name}
                  isDM={isDM}
                  actions={actions}
                />
              )}
              {activeTab === 'inventory' && (
                <InventoryTab
                  key={currentPlayerId}
                  inventory={inventory}
                  players={players}
                  isDM={isDM}
                  loading={sheetLoading}
                  myCards={myCards}
                  charData={charData}
                  actions={actions}
                  campaignId={currentCampaignId}
                  playerId={currentPlayerId}
                />
              )}
              {activeTab === 'public' && (
                <PublicInfoTab charData={charData} actions={actions} />
              )}
              {activeTab === 'private' && (
                <PrivateTab charData={charData} actions={actions} />
              )}
              {activeTab === 'diary' && (
                <DiaryTab
                  key={currentPlayerId}
                  campaignId={currentCampaignId}
                  playerId={currentPlayerId}
                  isDM={isDM}
                  campaignName={currentCampaign?.name}
                />
              )}
              {activeTab === 'journal' && (
                <JournalTab
                  campaignId={currentCampaignId}
                  isDM={isDM}
                  calendarType={currentCampaign?.calendar_type ?? 'harptos'}
                  campaignName={currentCampaign?.name}
                />
              )}
              {activeTab === 'links' && (
                <CampaignLinksTab campaignId={currentCampaignId} />
              )}
              {activeTab === 'dmnotes' && (
                <DmNotesTab notes={dmNotes} isDM={isDM} campaignId={currentCampaignId} actions={actions} />
              )}
            </div>
          </>
        )}
      </div>

      {printing && hasSheet && (
        <PcPrintDoc
          charData={charData}
          isDM={isDM}
          relationships={relationships}
          crossConnections={crossConnections}
          dmNotes={dmNotes}
          diary={printDiary}
        />
      )}
    </>
  );
}
