/**
 * pages/ManageCampaigns/index.jsx
 *
 * Manage Campaigns — fully migrated from the legacy manage-campaigns.html.
 * DM only (access guard in App.jsx).
 *
 * Layout:
 *   Sidebar (campaign list + trash + create form)  |  Detail panel (tabbed)
 *
 * Tabs:
 *   Players · Locations · NPCs · Timelines · Char Tree · Journal · Search · Settings
 */

import { useEffect, useRef, useState } from 'react';
import { Upload, Download, Trash2, Undo2, ChevronRight, ChevronDown, Maximize2, Minimize2 } from 'lucide-react';

import AppHeader               from '@/components/layout/AppHeader';
import { Button, Spinner, Modal, FormField } from '@/components/ui';
import { useManageCampaigns } from '@/hooks/useManageCampaigns';
import { useArrival }         from '@/hooks/useArrival';
import { flashEntry }         from '@/utils/flashEntry';
import { useConfirm }          from '@/contexts/ConfirmContext';
import { useToast }            from '@/hooks/useToast';
import { campaignsApi }        from '@/api/campaigns';
import { WORLD }               from '@/hooks/useTimelineCampaign';
import { TABS }                from './constants';

import PlayersTab              from './tabs/PlayersTab';
import LocationsTab            from './tabs/LocationsTab';
import { TimelinesTab, SettingsTab } from './tabs/OtherTabs';
import NpcsTab from './tabs/NpcsTab';
import SessionsPanel from '@/pages/Sessions/SessionsPanel';
import EvolutionPanel from '@/pages/Evolution/EvolutionPanel';
import { CharTreeTab }         from './tabs/CharTreeTab';
import JournalTab              from './tabs/JournalTab';
import SearchTab               from './tabs/SearchTab';
import EncounterTab            from './tabs/EncounterTab';
import LoreTab from './tabs/LoreTab';
import SurveysPanel            from '@/pages/Surveys/SurveysPanel';
import ImportChoiceDialog      from './ImportChoiceDialog';

// ─────────────────────────────────────────────────────────────────────────────
// Campaign sidebar
// ─────────────────────────────────────────────────────────────────────────────
/**
 * The DM's own targets for an imported timeline. Not seat ids: the DM's seat
 * is resolved when the import runs, and created then if it does not exist.
 */
const DM_PRIVATE = 'dm-private';
const DM_WORLD = 'dm-world';

function CampaignSidebar({ campaigns, trashed, currentId, onSelect, onCreate, onImport, onRestore, onPurge, onExportTrashed }) {
  const selected = currentId != null;
  const fileRef   = useRef(null);
  const confirm   = useConfirm();
  // Collapsed by default: an empty or long-settled trash should cost no space.
  const [trashOpen, setTrashOpen] = useState(false);
  const inputCls  = 'w-full bg-surface3 border border-border2 text-text px-2 py-1.5 rounded-sm text-sm focus:outline-none focus:border-[var(--gold-dim)]';

  function handleSubmit(e) {
    e.preventDefault();
    const fd   = new FormData(e.target);
    const name = fd.get('name')?.toString().trim();
    const desc = fd.get('description')?.toString().trim();
    const cal  = fd.get('calendarType')?.toString() ?? 'harptos';
    if (!name) return;
    onCreate({ name, description: desc || '', calendarType: cal });
    e.target.reset();
  }

  return (
    <aside
      /* Master/detail below lg: the list takes the whole screen until a
         campaign is picked, then the detail pane replaces it. 224px of sidebar
         beside a detail pane left 166px of content on a 390px phone. Above lg
         both are always visible, exactly as before. */
      className={[
        'flex flex-col bg-surface border-r border-border overflow-hidden min-h-0',
        'lg:w-56 lg:flex-shrink-0 lg:flex',
        selected ? 'max-lg:hidden' : 'max-lg:flex max-lg:w-full',
      ].join(' ')}
    >

      {/* Campaign list */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-3 py-2 font-display text-text-dim text-[0.7rem] uppercase tracking-widest border-b border-border">
          Campaigns
        </div>
        {[...campaigns].sort((a, b) => (a.name || '').localeCompare(b.name || '')).map(c => (
          <div
            key={c.id}
            onClick={() => onSelect(c.id)}
            className={[
              'px-3 py-2.5 cursor-pointer border-b border-border text-sm font-body transition-colors',
              currentId === c.id
                ? 'bg-surface2 border-l-[3px] border-l-gold pl-[9px] text-gold'
                : 'text-text hover:bg-surface2 hover:text-gold',
            ].join(' ')}
          >
            <div className="font-semibold truncate">{c.name}</div>
            {c.calendar_type && (
              <div className="text-text-muted text-[10px] capitalize">{c.calendar_type}</div>
            )}
          </div>
        ))}
      </div>

      {/* Trash — hidden entirely when empty, so it is not a permanent fixture */}
      {trashed.length > 0 && (
        <div className="border-t border-border flex-shrink-0 max-h-48 overflow-y-auto">
          <button
            onClick={() => setTrashOpen(o => !o)}
            className="w-full px-3 py-2 flex items-center gap-1 font-display text-text-dim text-[0.7rem] uppercase tracking-widest hover:text-gold transition-colors"
          >
            {trashOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
            Trash ({trashed.length})
          </button>
          {trashOpen && trashed.map(c => (
            <div key={c.id} className="px-3 py-2 border-t border-border text-sm">
              <div className="text-text-dim truncate italic">{c.name}</div>
              <div className="flex flex-wrap gap-1 mt-1">
                <Button
                  variant="default"
                  className="text-[0.7rem] px-1.5 py-0.5"
                  onClick={() => onRestore(c.id, c.name)}
                >
                  <Undo2 size={10} className="inline mr-1" />Restore
                </Button>
                {/* Export stays available on a trashed campaign on purpose —
                    it is the last chance to take a copy before Delete. */}
                <Button
                  variant="default"
                  className="text-[0.7rem] px-1.5 py-0.5"
                  onClick={() => onExportTrashed(c.id, c.name)}
                  title="Download a JSON copy before deleting"
                >
                  <Download size={10} className="inline mr-1" />Export
                </Button>
                <Button
                  variant="danger"
                  className="text-[0.7rem] px-1.5 py-0.5"
                  onClick={async () => {
                    if (!await confirm(
                      `Permanently delete "${c.name}" and ALL its data? This cannot be undone.`,
                      { title: 'Delete forever', confirmLabel: 'Delete forever' })) return;
                    onPurge(c.id, c.name);
                  }}
                >
                  <Trash2 size={10} className="inline mr-1" />Delete
                </Button>
              </div>
            </div>
          ))}
          {trashOpen && (
            <p className="px-3 pb-2 pt-1 text-[0.7rem] text-text-muted leading-snug">
              Trashed campaigns are hidden from every module and their share links stop working.
              Nothing is deleted until you choose Delete here.
            </p>
          )}
        </div>
      )}

      {/* Create form */}
      <div className="border-t border-border p-3 flex-shrink-0 bg-surface2">
        <div className="font-display text-text-dim text-[0.7rem] uppercase tracking-widest mb-2">
          New Campaign
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <input name="name"        placeholder="e.g., Lost Mines…" required className={inputCls} />
          <textarea name="description" placeholder="Brief description…" rows={2} className={inputCls + ' resize-none'} />
          <div className="flex flex-col gap-0.5">
            <label className="font-display text-text-muted text-[0.65rem] uppercase tracking-wider">
              Calendar Type <span className="text-danger">(cannot change later)</span>
            </label>
            <select name="calendarType" className={inputCls}>
              <option value="harptos">Harptos (D&D / Faerûn)</option>
              <option value="gregorian">Gregorian</option>
            </select>
          </div>
          <Button type="submit" variant="accent" className="w-full justify-center">
            Create Campaign
          </Button>
        </form>

        {/* Import */}
        <div className="mt-2">
          <input ref={fileRef} type="file" accept=".json" className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ''; }} />
          <Button variant="default" className="w-full justify-center" onClick={() => fileRef.current?.click()}>
            <Upload size={12} className="inline mr-1" /> Import
          </Button>
        </div>
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab bar
// ─────────────────────────────────────────────────────────────────────────────
function TabBar({ tabs, active, counts, onSelect }) {
  return (
    <div className="flex overflow-x-auto border-b border-border flex-shrink-0 bg-surface2">
      {tabs.map(t => {
        const count = counts[t.id];
        return (
          <button
            key={t.id}
            onClick={() => onSelect(t.id)}
            className={[
              'px-4 py-2.5 font-display uppercase tracking-wider text-[0.65rem] whitespace-nowrap',
              'border-r border-border transition-colors flex-shrink-0',
              active === t.id
                ? 'text-gold border-b-2 border-b-gold bg-surface -mb-px'
                : 'text-text-dim hover:text-gold hover:bg-surface',
            ].join(' ')}
          >
            {t.label}
            {t.count && count !== undefined && (
              <span className="ml-1 text-[0.65rem] text-text-muted">({count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────
export default function ManageCampaigns() {
  const mc = useManageCampaigns();
  const { toast } = useToast();

  // Import target modal (pc-sheet / timeline need a target player).
  const [importTarget, setImportTarget] = useState(null); // { kind, bundle } | null
  const [targetPlayer, setTargetPlayer] = useState('');
  const [targetName, setTargetName]     = useState('');

  const {
    campaigns, trashedCampaigns, currentCampaign, currentId,
    players, locations, npcs, timelines, meta,
    allUsers, loading,
    activeTab, setActiveTab,
    loadCampaign,
    createCampaign, exportCampaign, importFile, importPcSheetInto, importTimelineInto,
    addPlayer, deletePlayer, reassignPlayer, createTimeline,
    addLocation, editLocation, deleteLocation, toggleLocVisibility,
    uploadLocationImage, clearLocationImage,
    addNpcs, editNpc, toggleNpcVisibility, deleteNpc, patchNpc, reloadNpcs,
    saveTodayMarker, refreshMeta, deleteCampaign, restoreCampaign, purgeCampaign, exportTrashed,
    importAsk, answerImport,
  } = mc;

  /*
   * A link INTO a tab — Search's "Open in the module":
   *   ?tab=sessions&session=12   the Sessions tab, on that session
   *   ?tab=npcs&focus=7          the NPCs tab, that NPC filtered and open
   *   ?tab=locations&focus=4     likewise for a location
   *   ?tab=lore&focus=2          likewise for a lore entry
   *   ?tab=lore&edit=2           that lore entry's edit form (a card's "Edit in Lore")
   *   ?tab=evolution&who=3       Evolution, on that seat ('party' for the party)
   * Search lives on this page, so a bare /manage-campaigns changed nothing
   * and left the DM on Search.
   */
  const [arrival, setArrival] = useState({});
  useArrival(true, ({ tab, ...rest }) => {
    if (!TABS.some((t) => t.id === tab)) return;
    setActiveTab(tab);
    setArrival(rest);
    // The Journal opens with every group open; the entry only needs finding.
    if (tab === 'journal' && rest.focus) flashEntry(`journal:${rest.focus}`);
  });
  const focusSession = arrival.session ?? null;

  /*
   * Full screen: the tab body lifted over the whole page, header and all.
   * Only for tabs that ask for it, and it ends when the tab or the campaign
   * changes — arriving at another tab already maximised would be a surprise.
   */
  const [full, setFull] = useState(false);
  const fullable = !!TABS.find((t) => t.id === activeTab)?.fullScreen;
  const isFull = full && fullable && !!currentCampaign;
  useEffect(() => { setFull(false); }, [activeTab, currentId]);
  useEffect(() => {
    if (!isFull) return undefined;
    const onKey = (e) => {
      // A dialog open over the tab takes Escape for itself.
      if (e.key === 'Escape' && !document.querySelector('[aria-modal="true"]')) setFull(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFull]);

  // Tab content switcher
  const tabCounts = {
    players:   players.length,
    locations: locations.length,
    npcs:      npcs.length,
    timelines: timelines.length,
  };

  async function handleImport(file) {
    const r = await importFile(file);
    if (r?.need) {
      setImportTarget({ kind: r.need, bundle: r.bundle });
      const name = r.bundle?.timeline?.name || 'Imported Timeline';
      // A timeline lands on the DM's side unless a player is picked: the
      // World Timeline when the file is one, the private ones otherwise.
      setTargetPlayer(r.need === 'timeline'
        ? (name === WORLD ? DM_WORLD : DM_PRIVATE)
        : (players[0]?.id != null ? String(players[0].id) : ''));
      setTargetName(name);
    }
  }

  async function confirmImportTarget() {
    if (!importTarget || !targetPlayer) return;
    const { kind, bundle } = importTarget;
    setImportTarget(null);
    if (kind === 'pc-sheet') { importPcSheetInto(Number(targetPlayer), bundle); return; }
    if (kind !== 'timeline') return;
    const name = targetName.trim() || 'Imported Timeline';
    if (targetPlayer !== DM_PRIVATE && targetPlayer !== DM_WORLD) {
      importTimelineInto(Number(targetPlayer), name, bundle);
      return;
    }
    // The DM's own seat. Under the World Timeline's name the server adds the
    // events to the World Timeline already there rather than making another.
    try {
      const { player_id: seat } = await campaignsApi.dmSeat(currentId);
      importTimelineInto(seat, targetPlayer === DM_WORLD ? WORLD : name, bundle);
    } catch (e) { toast(e?.message || String(e), 'error'); }
  }

  function renderTab() {
    if (!currentCampaign) return null;

    switch (activeTab) {
      case 'players':
        return (
          <PlayersTab
            players={players}
            allUsers={allUsers}
            campaignId={currentId}
            actions={{ addPlayer, deletePlayer, reassignPlayer, createTimeline, importPcSheetInto }}
          />
        );
      case 'locations':
        return (
          <LocationsTab
            focusId={arrival.focus ? Number(arrival.focus) : null}
            locations={locations}
            campaignId={currentId}
            npcs={npcs}
            actions={{ addLocation, editLocation, deleteLocation, toggleLocVisibility, uploadLocationImage, clearLocationImage }}
          />
        );
      case 'npcs':
        return (
          <NpcsTab
            focusId={arrival.focus ? Number(arrival.focus) : null}
            npcs={npcs}
            locations={locations}
            campaignId={currentId}
            // patchNpc: a saved or deleted stat block flips the row's ⚔
            // in place. Without it the optional call in NpcsTab did nothing
            // and the ⚔ stayed grey until the next full reload.
            actions={{ addNpcs, editNpc, toggleNpcVisibility, deleteNpc, patchNpc, reloadNpcs }}
          />
        );
      case 'lore':
        return (
          <LoreTab
            key={currentId}
            campaignId={currentId}
            focusId={arrival.focus ? Number(arrival.focus) : null}
            // A new object per arrival, so the same entry can be asked for twice.
            editRequest={arrival.edit ? arrival : null}
          />
        );
      case 'timelines':
        return <TimelinesTab timelines={timelines} campaignId={currentId} />;
      case 'chartree':
        return <CharTreeTab campaignId={currentId} fill={isFull} />;
      case 'journal':
        return (
          <JournalTab
            campaignId={currentId}
            calendarType={currentCampaign.calendar_type ?? 'harptos'}
            campaignName={currentCampaign.name}
          />
        );
      case 'sessions':
        return (
          <SessionsPanel
            key={`${currentId}:${focusSession ?? ''}:${arrival.focus ?? ''}:${arrival.backlog ?? ''}`}
            campaignId={currentId}
            initialSessionId={focusSession}
            initialItemId={arrival.focus ?? null}
            initialBacklogId={arrival.backlog ?? null}
            calendarType={currentCampaign.calendar_type ?? 'harptos'}
            todayMarker={meta?.today_marker != null ? parseInt(meta.today_marker, 10) : null}
            onTodayMarkerChanged={refreshMeta}
          />
        );
      case 'encounter':
        return <EncounterTab key={currentId} campaignId={currentId} npcs={npcs} />;
      case 'evolution':
        return (
          <EvolutionPanel
            key={`${currentId}:${arrival.who ?? ''}:${arrival.focus ?? ''}`}
            campaignId={currentId}
            players={players}
            initialWho={arrival.who === 'party' ? null : arrival.who ? Number(arrival.who) : undefined}
            initialFocus={arrival.focus ?? null}
          />
        );
      case 'surveys':
        return <SurveysPanel key={currentId} campaignId={currentId} />;
      case 'search':
        return <SearchTab campaignId={currentId} />;
      case 'settings':
        return (
          <SettingsTab
            campaign={currentCampaign}
            meta={meta}
            actions={{ saveTodayMarker, deleteCampaign, exportCampaign }}
          />
        );
      default:
        return null;
    }
  }

  return (
    <>
      <AppHeader icon="🏰" name="Manage Campaigns" />

      <div className="flex flex-1 overflow-hidden min-h-0">

        {/* Sidebar */}
        <CampaignSidebar
          campaigns={campaigns}
          trashed={trashedCampaigns}
          currentId={currentId}
          onSelect={loadCampaign}
          onCreate={createCampaign}
          onImport={handleImport}
          onRestore={restoreCampaign}
          onPurge={purgeCampaign}
          onExportTrashed={exportTrashed}
        />

        <div className={[
          'flex-1 flex-col min-w-0 overflow-hidden',
          // Hidden below lg until something is selected — see CampaignSidebar.
          currentId == null ? 'max-lg:hidden lg:flex' : 'flex',
        ].join(' ')}>
          {!currentCampaign ? (
            <div className="flex-1 flex items-center justify-center text-text-dim italic text-sm">
              Select or create a campaign to get started.
            </div>
          ) : (
            <>
              {/* Campaign title */}
              <div className="flex items-center gap-2 px-4 py-2.5 bg-surface2 border-b border-border flex-shrink-0">
                {/* Back to the list. Only below lg, where the sidebar is hidden
                    while a campaign is open — above lg the list is always
                    there and a back button would be meaningless. */}
                <button
                  type="button"
                  className="lg:hidden text-text-muted hover:text-gold text-sm leading-none"
                  title="Back to campaigns"
                  onClick={() => loadCampaign(null)}
                >
                  ‹ All
                </button>
                <h2 className="font-display text-gold uppercase tracking-widest text-sm flex-1 truncate">
                  🏰 {currentCampaign.name}
                </h2>
                {fullable && (
                  <Button variant="default" onClick={() => setFull(true)} title="Full screen">
                    <Maximize2 size={12} className="inline mr-1" />
                    Full screen
                  </Button>
                )}
              </div>

              {/* Tabs */}
              <TabBar
                tabs={TABS}
                active={activeTab}
                counts={tabCounts}
                onSelect={(tab) => {
                  setActiveTab(tab);
                  // A tab picked by hand opens as it always did, not on the
                  // session a search once pointed at.
                  setArrival({});
                }}
              />

              {/* Tab body. The same element in and out of full screen —
                  only its classes change — so the tab is not remounted:
                  Sessions keeps its session and its open cards, the tree
                  keeps its zoom. The bar sits in a slot of its own for the
                  same reason. Below z-50, where dialogs open. */}
              <div className={isFull
                ? 'fixed inset-0 z-40 flex flex-col bg-[var(--bg)]'
                : 'flex-1 flex flex-col min-h-0'}>
                {isFull && (
                  <div className="flex items-center gap-2 px-4 py-2 bg-surface2 border-b-2 border-[var(--gold-dim)] flex-shrink-0">
                    <h2 className="font-display text-gold uppercase tracking-widest text-sm flex-1 truncate">
                      🏰 {currentCampaign.name} · {TABS.find((t) => t.id === activeTab)?.label}
                    </h2>
                    <Button variant="accent" onClick={() => setFull(false)} title="Exit full screen (Esc)">
                      <Minimize2 size={12} className="inline mr-1" />
                      Exit full screen
                    </Button>
                  </div>
                )}
                <div className="flex-1 overflow-y-auto p-4">
                  {loading ? (
                    <div className="flex justify-center py-12"><Spinner /></div>
                  ) : (
                    renderTab()
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Import target picker (pc-sheet / timeline) */}
      <Modal
        open={!!importTarget}
        onClose={() => setImportTarget(null)}
        onSubmit={confirmImportTarget}
        title={importTarget?.kind === 'pc-sheet' ? 'Import PC Sheet' : 'Import Timeline'}
      >
        <div className="flex flex-col gap-3">
          {importTarget?.kind === 'pc-sheet' && players.length === 0 ? (
            <p className="text-sm text-text-dim">
              This campaign has no players yet. Add a player first, then import.
            </p>
          ) : (
            <>
              <FormField label={importTarget?.kind === 'pc-sheet' ? 'Assign sheet to player' : 'Add timeline to'}>
                <select
                  value={targetPlayer}
                  onChange={(e) => setTargetPlayer(e.target.value)}
                  className="w-full bg-surface2 border border-border2 text-text px-2 py-1.5 rounded-sm text-sm focus:outline-none focus:border-[var(--gold-dim)]"
                >
                  {importTarget?.kind === 'timeline' && (
                    <optgroup label="DM">
                      <option value={DM_PRIVATE}>🔒 DM Private Timeline</option>
                      <option value={DM_WORLD}>🌍 World Timeline</option>
                    </optgroup>
                  )}
                  {(() => {
                    const opts = [...players].sort((a, b) => (a.player_name || '').localeCompare(b.player_name || ''))
                      .map((p) => <option key={p.id} value={p.id}>{p.player_name}</option>);
                    return importTarget?.kind === 'timeline'
                      ? opts.length > 0 && <optgroup label="Players">{opts}</optgroup>
                      : opts;
                  })()}
                </select>
              </FormField>
              {importTarget?.kind === 'timeline' && targetPlayer === DM_WORLD && (
                <p className="text-[0.7rem] text-text-muted">
                  The events are added to your World Timeline, beside the ones already there.
                </p>
              )}
              {importTarget?.kind === 'timeline' && targetPlayer !== DM_WORLD && (
                <FormField label="Timeline name">
                  <input
                    value={targetName}
                    onChange={(e) => setTargetName(e.target.value)}
                    className="w-full bg-surface2 border border-border2 text-text px-2 py-1.5 rounded-sm text-sm focus:outline-none focus:border-[var(--gold-dim)]"
                  />
                </FormField>
              )}
              {importTarget?.kind === 'pc-sheet' && (
                <p className="text-[0.7rem] text-text-muted">Replaces that player's current sheet, stats and relationships.</p>
              )}
            </>
          )}
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setImportTarget(null)}>Cancel</Button>
            <Button variant="accent"
              disabled={!targetPlayer || (importTarget?.kind === 'pc-sheet' && !players.length)}
              onClick={confirmImportTarget}>Import</Button>
          </div>
        </div>
      </Modal>

      {/* Replace, merge, or new — asked whenever a campaign file's name is
          taken or a campaign is open. `campaigns` is passed so the name
          field can say "taken" as you type. */}
      <ImportChoiceDialog ask={importAsk} campaigns={campaigns} onAnswer={answerImport} />
    </>
  );
}
