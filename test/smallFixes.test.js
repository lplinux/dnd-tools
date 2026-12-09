/**
 * test/smallFixes.test.js
 *
 * The "Small Fixes" batch from TODO.md — each pinned where it could slip back.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { absDay, inGameDate } from '../frontend/src/data/calendar.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');

describe('one calendar: the Today marker reads the same in Settings, Sessions and the timeline', () => {
  const settings = read('frontend/src/pages/ManageCampaigns/tabs/OtherTabs.jsx');
  const constants = read('frontend/src/pages/ManageCampaigns/constants.js');

  it('Settings uses the shared calendar, not its own 1-based copy', () => {
    expect(settings).toMatch(/import \{ inGameDate \} from '@\/data\/calendar'/);
    expect(settings).toMatch(/absDayFromParts\(pickerDate, calType\)/);
    expect(settings).toMatch(/partsFromAbsDay\(todayMarker, calType\)/);
    expect(constants).not.toMatch(/export function (absDay|formatAbsDay|doyFromForm)/);
  });

  it('day 0 is a date, not "no marker"', () => {
    expect(settings).toMatch(/meta\?\.today_marker != null/);
    expect(read('frontend/src/hooks/useManageCampaigns.js'))
      .toMatch(/today_marker: absDay != null \? String\(absDay\) : null/);
  });

  it('the shared calendar puts 1 Hammer of year 1 at day 0, as the server does', () => {
    expect(absDay(1, 1, 'harptos')).toBe(0);
    expect(inGameDate(absDay(1493, 300, 'harptos'), 'harptos')).toBe(inGameDate(1491 * 365 + 365 + 299, 'harptos'));
  });
});

describe('the in-game date picker offers Today', () => {
  it('CalendarDate takes the marker, and Session Prep passes it to both pickers', () => {
    expect(read('frontend/src/components/ui/CalendarDate.jsx'))
      .toMatch(/onClick=\{\(\) => onChange\(partsFromAbsDay\(today, calType\)\)\}/);
    expect(read('frontend/src/pages/Sessions/SessionsPanel.jsx').match(/today=\{todayMarker\}/g)).toHaveLength(2);
  });
});

describe('share links copy the app way', () => {
  it('no browser alert or prompt on Share, in the timeline or the diary', () => {
    for (const f of ['frontend/src/pages/Timeline/PrivSelBar.jsx', 'frontend/src/pages/Diary/index.jsx']) {
      const src = read(f);
      expect(src, f).toMatch(/copyShareLink\(/);
      expect(src, f).not.toMatch(/window\.alert\(msg\)/);
      expect(src, f).not.toMatch(/window\.prompt\(`Public|window\.prompt\('Public/);
    }
  });

  it('the gold timeline button has readable text', () => {
    const css = read('frontend/src/pages/Timeline/timeline.css');
    const rule = css.slice(css.indexOf('.tl-app .btn.gld {'), css.indexOf('.tl-app .btn.gld:hover'));
    expect(rule).toMatch(/color: var\(--gold\);/);
    expect(rule).not.toMatch(/color: var\(--gold-glow\)/);
  });
});

describe('Still running and the session list agree after a drag', () => {
  it('refreshing the threads refreshes the counts too', () => {
    const panel = read('frontend/src/pages/Sessions/SessionsPanel.jsx');
    const fn = panel.slice(panel.indexOf('const refreshOngoing'), panel.indexOf('}, [campaignId, currentId, loadList]);'));
    expect(fn).toMatch(/await loadList\(\)/);
  });
});

describe('the PC sheet relationship graph and list', () => {
  it('a press is not captured until it moves, so a circle\'s click reaches it', () => {
    const g = read('frontend/src/pages/PcSheet/components/RelGraph.jsx');
    const down = g.slice(g.indexOf('function onPointerDown('), g.indexOf('function onPointerMove('));
    // Captured on pointerdown only for a pinch; a plain press waits for movement.
    expect(down.replace(/if \(pinch\.isPinching\(\)\) \{[\s\S]*?return;\n {4}\}/, '')).not.toMatch(/setPointerCapture/);
    const move = g.slice(g.indexOf('function onPointerMove('), g.indexOf('function onPointerUp('));
    expect(move).toMatch(/< DRAG_START\) return;[\s\S]*setPointerCapture/);
  });

  it('the relationship chips wrap instead of scrolling sideways', () => {
    const tab = read('frontend/src/pages/PcSheet/tabs/index.jsx');
    expect(tab).toMatch(/className="flex flex-wrap items-center gap-x-2 gap-y-1\.5 pb-2"/);
    expect(tab).not.toMatch(/overflow-x-auto whitespace-nowrap/);
  });
});

describe('a theme change reaches the drawn graphs without a reload', () => {
  it('the attribute is set before the re-render, not only in the effect after it', () => {
    const ctx = read('frontend/src/contexts/ThemeContext.jsx');
    const fn = ctx.slice(ctx.indexOf('function setTheme('), ctx.indexOf('setThemeState(t);') + 20);
    expect(fn).toMatch(/document\.documentElement\.setAttribute\('data-theme', t\);\s*setThemeState\(t\);/);
  });

  it('the Char Tree redraws, and the PC sheet graph re-renders, on a theme change', () => {
    expect(read('frontend/src/pages/ManageCampaigns/tabs/CharTreeTab.jsx'))
      .toMatch(/useEffect\(\(\) => \{ redraw\(\); \}, \[theme, redraw\]\)/);
    expect(read('frontend/src/pages/PcSheet/components/RelGraph.jsx')).toMatch(/\n {2}useTheme\(\);/);
  });
});

describe('pin images keep their transparency', () => {
  const comp = read('frontend/src/components/map/compressImage.js');

  it('a pin with transparent pixels is stored as PNG, falling back to JPEG only when too big', () => {
    expect(comp).toMatch(/opts\.keepAlpha && hasTransparency\(ctx, w, h\)/);
    expect(comp).toMatch(/toDataURL\('image\/png'\)/);
    expect(comp).toMatch(/data\[i\] < 255/);
  });

  it('the Locations tab is handed the image actions it calls (it threw "not a function")', () => {
    const page = read('frontend/src/pages/ManageCampaigns/index.jsx');
    expect(page).toMatch(/actions=\{\{ addLocation, editLocation, deleteLocation, toggleLocVisibility, uploadLocationImage, clearLocationImage \}\}/);
    expect(page).toMatch(/\n {4}uploadLocationImage, clearLocationImage,\n/);
  });

  it('both pin uploads ask for it; the map background does not', () => {
    for (const f of ['frontend/src/hooks/useManageCampaigns.js', 'frontend/src/pages/UserPanel.jsx'])
      expect(read(f)).toMatch(/compressImage\(dataUrl, \{ maxDim: 256, maxBytes: 256 \* 1024, keepAlpha: true \}\)/);
    expect(read('frontend/src/hooks/useJourneyMap.js')).toMatch(/compressImage\(dataUrl\);/);
  });
});
