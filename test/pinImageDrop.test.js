/**
 * test/pinImageDrop.test.js
 *
 * Pin images can be dropped onto the upload field as well as picked with Upload.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const zone = read('frontend/src/components/ui/ImageDropZone.jsx');

describe('ImageDropZone', () => {
  it('reacts only to file drags, so in-app drags pass over it', () => {
    expect(zone).toMatch(/includes\('Files'\)/);
    for (const h of ['enter', 'leave', 'overHandler', 'drop'])
      expect(zone).toMatch(new RegExp(`const ${h} = \\(e\\) => \\{\\n\\s+if \\(disabled \\|\\| !hasFiles\\(e\\)\\) return;`));
  });

  it('takes the first image and rejects anything else', () => {
    expect(zone).toMatch(/\.find\(\(f\) => f\.type\.startsWith\('image\/'\)\)/);
    expect(zone).toMatch(/onReject\?\.\(/);
  });

  it('a stray file drop outside the zone does not navigate away, and the guard is removed on unmount', () => {
    expect(zone).toMatch(/window\.addEventListener\('drop', swallow\)/);
    expect(zone).toMatch(/window\.removeEventListener\('drop', swallow\)/);
  });
});

describe('both pin uploads accept a drop and keep their Upload button', () => {
  it('a location\'s own pin (Manage Campaigns → Locations)', () => {
    const tab = read('frontend/src/pages/ManageCampaigns/tabs/LocationsTab.jsx');
    expect(tab).toMatch(/<ImageDropZone onFile=\{uploadImage\}/);
    expect(tab).toMatch(/uploadImage\(f\);/); // the file input goes through the same path
    expect(tab).toMatch(/📁 Upload/);
  });

  it('the admin default per type (User Panel)', () => {
    const panel = read('frontend/src/pages/UserPanel.jsx');
    expect(panel).toMatch(/<ImageDropZone key=\{key\} onFile=\{\(f\) => upload\(key, f\)\}/);
    expect(panel).toMatch(/fileRefs\.current\[key\]\?\.click\(\)/);
  });
});

describe('every pin type can be picked as a location type', () => {
  it('the Locations dropdown is built from the pin icon list (Port was missing)', async () => {
    const { LOCATION_SIZE_TYPES } = await import('../frontend/src/pages/ManageCampaigns/constants.js');
    const { SIZE_TYPE_KEYS } = await import('../frontend/src/components/map/pinIcons.jsx');
    expect(LOCATION_SIZE_TYPES.map((t) => t.toLowerCase()).sort()).toEqual([...SIZE_TYPE_KEYS].sort());
    expect(LOCATION_SIZE_TYPES).toContain('Port');
    expect(LOCATION_SIZE_TYPES.at(-1)).toBe('Other');
  });
});

describe('the editor knows which pins the players can see', () => {
  const app = read('app.js');
  it('list and create return the same joined row, with the location\'s visibility', () => {
    expect(app).toMatch(/const EDITOR_MAP_LOC_SELECT = `SELECT jml\.\*, cl\.size_type, cl\.parent_id, cl\.image_data,\s+cl\.is_public AS location_is_public/);
    expect(app).toMatch(/\$\{EDITOR_MAP_LOC_SELECT\} WHERE jml\.map_id=\$1 ORDER BY jml\.created_at ASC/);
    expect(app).toMatch(/\$\{EDITOR_MAP_LOC_SELECT\} WHERE jml\.id=\$1/);
  });
});

describe('road and path names show on hover or selection only', () => {
  const src = read('frontend/src/pages/JourneyMap/EditorLayers.jsx');
  it('the name plate is gated on hover or selection; the distance still shows', () => {
    expect(src).toMatch(/const showName = sel \|\| sameId\(hoverPath, p\.id\);/);
    expect(src).toMatch(/\{p\.name && showName && \(\s*<MapLabel/);
    expect(src).toMatch(/onMouseEnter=\{\(\) => setHoverPath\(p\.id\)\}/);
    expect(src).toMatch(/className="jm-dist-label"/);
  });
});
