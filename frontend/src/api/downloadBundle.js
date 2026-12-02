/**
 * api/downloadBundle.js
 *
 * One place that turns an export bundle into a downloaded file, and one naming
 * convention for every module.
 *
 *   <module>[-<campaign>][-<name>]-<YYYY-MM-DD>.json
 *
 *   campaign-the-last-performance-2026-10-02.json
 *   character-greyhollow-corwin-2026-10-02.json
 *   journey-map-greyhollow-road-to-kessel-2026-10-02.json
 *
 * Before this, five hooks each had their own copy of the Blob + anchor dance
 * and their own idea of a filename — `corwin.json`, `journey-map-x.json`,
 * `greyhollow-campaign.json` — so a folder of exports gave no clue what any of them
 * were or when they were taken. The date matters most: these are backups, and
 * backups that cannot be ordered are hard to trust.
 */

/**
 * The server's import ceiling, in MB — `BODY_LIMIT_MB` in app.js.
 *
 * Mirrored rather than fetched: every export goes through this module, and
 * a round trip to learn a constant before saving a file the user already
 * asked for is not worth it. A test asserts the two still agree.
 */
export const IMPORT_LIMIT_MB = 50;

/** Lowercase, hyphenated, ASCII-ish — safe on every filesystem. */
export function slugify(s) {
  return String(s ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')   // Mirellë → Mirelle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);                                      // keep filenames sane
}

/** Local date, not ISO/UTC: a file saved late at night should carry today. */
function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Build the filename without downloading — exported so it can be tested, and
 * so callers can show the name before saving if they ever want to.
 */
export function bundleFilename({ module: mod, campaign, name, ext = 'json' }) {
  const parts = [slugify(mod), slugify(campaign), slugify(name), today()].filter(Boolean);
  return `${parts.join('-')}.${ext}`;
}

/**
 * Name and save any blob, sharing the module-campaign-name-date convention.
 *
 * Split out of downloadBundle so a ZIP of card images lands next to a JSON
 * bundle in the Downloads folder rather than under some second naming scheme
 * invented at the call site.
 */
export function saveBlob(blob, meta) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = bundleFilename(meta);
  a.click();
  URL.revokeObjectURL(a.href);
  return { name: a.download, bytes: blob.size, oversize: blob.size > IMPORT_LIMIT_MB * 1024 * 1024 };
}

/**
 * Serialise, name and save.
 *
 * Returns the size alongside the name so a caller can say when the file it
 * just saved is too large to import again. The file is still written — a
 * backup you cannot restore through the UI is worth more than no backup,
 * and it can be restored by raising the server's limit.
 */
export function downloadBundle(bundle, meta) {
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  return saveBlob(blob, meta);
}
