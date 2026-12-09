/**
 * pages/ManageCampaigns/tabs/OtherTabs.jsx
 *
 * Two tab components that share one file to keep the directory tidy:
 *   TimelinesTab  — summary cards + navigate to timeline
 *   SettingsTab   — calendar info, today-marker date picker, move-to-trash
 */

import { useState } from 'react';
import { Download } from 'lucide-react';

import { Button, Modal, CalendarDate, absDayFromParts, partsFromAbsDay } from '@/components/ui';
import { useConfirm } from '@/contexts/ConfirmContext';
import { inGameDate } from '@/data/calendar';
import ExportPartsDialog from '../ExportPartsDialog';

// ─────────────────────────────────────────────────────────────────────────────
// TimelinesTab
// ─────────────────────────────────────────────────────────────────────────────
export function TimelinesTab({ timelines, campaignId }) {
  function go(url) { window.location.href = url; }

  return (
    <div className="space-y-3">
      <button
        onClick={() => go(`/timeline?campaign=${campaignId}&mode=private`)}
        className="text-sm font-display text-gold border border-border2 px-3 py-1.5 rounded-sm hover:bg-surface2 transition-colors"
      >
        📜 Open Combined Timeline →
      </button>

      {!timelines.length ? (
        <p className="text-text-dim text-sm italic text-center py-6">No timeline entries yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {[...timelines].sort((a, b) => (a.player_name || '').localeCompare(b.player_name || '')).map(t => (
            <div key={t.player_id} className="flex items-center justify-between bg-surface2 border border-border rounded-sm px-4 py-3">
              <div>
                <div className="font-display text-gold text-sm uppercase tracking-wider">
                  {t.player_name}
                </div>
                {t.username && <div className="text-text-muted text-xs">{t.username}</div>}
                <div className="text-text-dim text-xs mt-0.5">
                  {t.entry_count} entr{t.entry_count === 1 ? 'y' : 'ies'}
                  {t.first_year ? ` · Years ${t.first_year}–${t.last_year}` : ''}
                </div>
              </div>
              <button
                onClick={() => go(`/timeline?campaign=${campaignId}&player=${t.player_id}&mode=private`)}
                className="text-xs font-display text-gold border border-border2 px-3 py-1.5 rounded-sm hover:bg-surface2 transition-colors"
              >
                Open →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SettingsTab
// ─────────────────────────────────────────────────────────────────────────────
export function SettingsTab({ campaign, meta, actions }) {
  const confirm      = useConfirm();
  const calType      = campaign?.calendar_type ?? 'harptos';
  /*
   * The marker is the one absolute day the timelines and Session Prep use, so
   * it is read and written with the shared calendar (`@/data/calendar`). This
   * tab used to carry its own copy of the arithmetic, counting from 1 where
   * everything else counts from 0 — which put the marker a day early here
   * after Session Prep moved it, and a day late on the timeline after it was
   * set here. Day 0 (1 Hammer, year 1) is a real date, hence `!= null`.
   */
  const parsed       = meta?.today_marker != null ? parseInt(meta.today_marker, 10) : NaN;
  const todayMarker  = Number.isNaN(parsed) ? null : parsed;
  const todayDisplay = todayMarker == null ? '—' : inGameDate(todayMarker, calType);

  const [pickerOpen,  setPickerOpen]  = useState(false);
  const [partsOpen,   setPartsOpen]   = useState(false);
  const [pickerDate,  setPickerDate]  = useState(null);   // { year, midx, day } | null
  const [deleting,    setDeleting]    = useState(false);

  function openPicker() {
    setPickerDate(partsFromAbsDay(todayMarker, calType) ?? { year: 1, midx: 0, day: 1 });
    setPickerOpen(true);
  }

  async function applyPicker() {
    await actions.saveTodayMarker(absDayFromParts(pickerDate, calType));
    setPickerOpen(false);
  }

  async function handleDelete() {
    // No longer "permanently": this moves the campaign to the Trash in the
    // sidebar, where it can be restored or deleted for good. Saying otherwise
    // would make a reversible action read as a final one.
    if (!await confirm(
      'Move this campaign to the Trash? It will be hidden from every module and its share links will stop working, but nothing is deleted until you empty the Trash.',
      { title: 'Move to Trash', confirmLabel: 'Move to Trash' })) return;
    setDeleting(true);
    try { await actions.deleteCampaign(); }
    finally { setDeleting(false); }
  }


  return (
    <div className="space-y-6 max-w-lg">

      {/* Calendar */}
      <section className="bg-surface2 border border-border rounded-sm p-4">
        <h3 className="font-display text-gold uppercase tracking-wider text-xs mb-3">📅 Calendar</h3>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-text-dim text-xs">Type:</span>
          <span className="font-display text-gold text-sm">
            {calType === 'harptos' ? 'Harptos (D&D / Faerûn)' : 'Gregorian'}
          </span>
          <span className="text-text-muted text-[10px] italic">(set at creation — cannot change)</span>
        </div>
      </section>

      {/* Today marker */}
      <section className="bg-surface2 border border-border rounded-sm p-4">
        <h3 className="font-display text-gold uppercase tracking-wider text-xs mb-3">📍 Today Marker</h3>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-display text-gold text-sm flex-1">{todayDisplay}</span>
          <Button variant="default" onClick={openPicker}>📅 Set Date</Button>
        </div>
      </section>

      {/* Export / backup */}
      <section className="bg-surface2 border border-border rounded-sm p-4">
        <h3 className="font-display text-gold uppercase tracking-wider text-xs mb-3">💾 Export / Backup</h3>
        <p className="text-text-dim text-xs mb-3">
          Download the full campaign (players, locations, timelines, PC sheets, journey maps, and the
          granted items in play) as a JSON file. Item cards travel with it: importing matches them into the
          destination library by name, adding what is missing and reusing what is already there.
        </p>
        <p className="text-text-dim text-xs mb-3">
          Or export <strong>part</strong> of it — the world without the table that played it, for a
          new group or a new edition; one group&rsquo;s history; the surveys without their answers.
          Import a part as a new campaign, or into one that already exists.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="default" onClick={() => actions.exportCampaign?.()} title="Export the whole campaign as JSON">
            <Download size={12} className="inline mr-1" /> Export Campaign
          </Button>
          <Button variant="ghost" onClick={() => setPartsOpen(true)} title="Choose which parts to export">
            Export part…
          </Button>
        </div>
        <ExportPartsDialog open={partsOpen} onClose={() => setPartsOpen(false)}
          onExport={(parts) => actions.exportCampaign?.(parts)} />
      </section>

      {/* Danger zone */}
      <section className="bg-surface2 border border-danger/30 rounded-sm p-4">
        <h3 className="font-display text-danger uppercase tracking-wider text-xs mb-3">⚠️ Danger Zone</h3>
        <p className="text-text-dim text-xs mb-3">
          Moves the campaign to the Trash in the sidebar. It disappears from every module and its
          public share links stop working, but nothing is destroyed — restore it from there, or
          delete it for good once you are sure. Export first if you want a copy.
        </p>
        <Button variant="danger" loading={deleting} onClick={handleDelete}>
          🗑 Move to Trash
        </Button>
      </section>

      {/* Date picker modal */}
      <Modal open={pickerOpen} onClose={() => setPickerOpen(false)} onSubmit={applyPicker} title="Set Today Marker">
        <div className="flex flex-col gap-3">
          <CalendarDate
            value={pickerDate}
            onChange={setPickerDate}
            calType={calType}
            label="date"
            clearable={false}
            hint="Marking a session played in Session Prep moves this too."
          />
          <div className="flex gap-2 justify-end pt-1">
            <Button variant="ghost"  onClick={() => setPickerOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => { actions.saveTodayMarker(null); setPickerOpen(false); }}>Clear</Button>
            <Button variant="accent" onClick={applyPicker}>Apply</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
