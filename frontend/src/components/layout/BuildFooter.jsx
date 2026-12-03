/**
 * components/layout/BuildFooter.jsx
 *
 * Which code is running — the page's own build and the server's — so "is
 * production the same as my localhost?" is answered by reading, not by
 * guessing from behaviour. See lib/buildId.js for what the line means:
 * `1.1.0+1 · 435cc57 · uncommitted changes`.
 *
 * Both, because they can differ: the page is whatever bundle the browser
 * loaded, and the server is whatever was running when it was last started.
 * When they match it is one line; when they do not, the server's is shown
 * too, in the warning colour, since that is the mismatch worth seeing.
 */
import { useEffect, useState } from 'react';

const BUNDLE = import.meta.env.VITE_BUILD_ID || 'unknown build';
const BUILT_AT = import.meta.env.VITE_BUILT_AT || null;

/** `2026-12-03 14:05` in the reader's own time zone. */
function when(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function BuildFooter() {
  const [server, setServer] = useState(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/version')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (alive) setServer(j?.build ?? null); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const differs = server && server !== BUNDLE;
  const built = when(BUILT_AT);
  return (
    <footer className="mt-10 py-3 border-t border-border text-center text-[0.68rem] text-text-muted font-body">
      <span title="The code this page was built from: version tag (+ commits since), commit, and whether there were uncommitted changes">
        Build {BUNDLE}
      </span>
      {built && <span> · built {built}</span>}
      {differs && (
        <span className="block text-[#d49f9f]" title="The server is running different code from this page">
          Server: {server}
        </span>
      )}
    </footer>
  );
}
