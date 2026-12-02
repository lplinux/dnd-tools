/**
 * test/timelineLocationRequired.test.js
 *
 * Every timeline event needs a place. The Timeline draws one column per
 * location, so an event without one was saved and never drawn — a party
 * event could be added that way from the sidebar. Required on every create
 * and edit, on both sides; imports stay lenient so an old file restores.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = readFileSync(path.join(root, 'app.js'), 'utf8');
const read = (f) => readFileSync(path.join(root, 'frontend/src', f), 'utf8');
const route = (sig) => {
  const at = app.indexOf(sig);
  expect(at, sig).toBeGreaterThan(-1);
  return app.slice(at, app.indexOf('\n});', at));
};

describe('the server refuses an event without a location', () => {
  it('blank means missing — whitespace included', () => {
    expect(app).toMatch(/const timelineLocation = \(v\) => String\(v \?\? ''\)\.trim\(\) \|\| null;/);
  });

  it.each([
    "app.post('/api/player-timelines/:timelineId/entries'",
    "app.put('/api/player-timelines/:timelineId/entries/:entryId'",
    "app.post('/api/timeline-party/:campaignId'",
    "app.put('/api/timeline-party/:campaignId/:entryId'",
  ])('%s', (sig) => {
    const r = route(sig);
    expect(r).toMatch(/const location = timelineLocation\(req\.body\.location\);/);
    expect(r).toMatch(/if \(!location\) return res\.status\(400\)\.json\(\{ error: 'Location required' \}\);/);
    // …and before anything is written.
    expect(r.indexOf("'Location required'")).toBeLessThan(r.indexOf('pool.query'));
  });
});

describe('the forms ask for one', () => {
  it('Add: party events too', () => {
    const side = read('pages/Timeline/Sidebar.jsx');
    expect(side).toMatch(/if \(!location\) \{ window\.alert\('Select a location\.'\); return; \}/);
    expect(side).not.toMatch(/!party && !location/);
  });

  it('Edit: an event with no (or an unknown) place opens unpicked, and cannot be saved so', () => {
    const modals = read('pages/Timeline/Modals.jsx');
    expect(modals).toMatch(/if \(!sortedLocs\.includes\(form\.location\)\) \{ window\.alert\('Select a location\.'\); return; \}/);
    expect(modals).toMatch(/value=\{sortedLocs\.includes\(form\.location\) \? form\.location : ''\}/);
  });
});

describe('imports refuse events without a location', () => {
  it('one check, naming the events, before anything is written', () => {
    expect(app).toMatch(/function eventsWithoutLocation\(groups\)/);
    expect(app).toMatch(/events_without_location: missing/);
  });

  it('a timeline file', () => {
    const r = route("app.post('/api/campaigns/:campaignId/import/timeline'");
    expect(r).toMatch(/eventsWithoutLocation\(\[\[String\(timeline_name/);
    expect(r.indexOf('refuseEventsWithoutLocation')).toBeLessThan(r.indexOf('pool.connect()'));
  });

  it('a campaign file: DM timelines, every player timeline, and party events — before a replace trashes anything', () => {
    const r = route("app.post('/api/campaigns/import'");
    const check = r.slice(r.indexOf('eventsWithoutLocation('), r.indexOf('refuseEventsWithoutLocation'));
    expect(check).toMatch(/dm_timelines/);
    expect(check).toMatch(/p\?\.timelines/);
    expect(check).toMatch(/party_events/);
    expect(r.indexOf('refuseEventsWithoutLocation')).toBeLessThan(r.indexOf('const replaceId'));
  });
});

describe('and the ones already saved can be found', () => {
  it('export warns, naming them, while the campaign is still here', () => {
    const hook = read('hooks/useManageCampaigns.js');
    expect(hook).toMatch(/const warnIfLocationless = useCallback/);
    expect((hook.match(/warnIfLocationless\(data\);/g) ?? []).length).toBe(2);  // export, and export from the Trash
  });

  it('the sidebar marks them, and their row opens the editor rather than scrolling to nothing', () => {
    const side = read('pages/Timeline/Sidebar.jsx');
    expect(side).toMatch(/no location — set one/);
    expect(side).toMatch(/noLoc\(ev\) && !ev\.readOnly\s+\? onOpenModal\('edit-event', ev\)/);
  });
});

describe('a campaign import never leaves an event with nobody on it', () => {
  // The Timeline draws an event by its people; an event whose every actor
  // failed to resolve was saved and never shown.
  it('a DM timeline event falls to the DM', () => {
    expect(app).toMatch(/const playerIds = resolved\.length \? resolved : \[`self_\$\{dmPlayerId\}`\];/);
  });
  it('a player timeline event falls to the timeline\'s owner', () => {
    expect(app).toMatch(/const playerIds = resolved\.length \? resolved : \[`self_\$\{playerId\}`\];/);
  });
});
