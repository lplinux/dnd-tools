/**
 * hooks/useArrival.js
 *
 * A module reached by a link that names what to open — Search's "Open in the
 * module": `/pc-sheet?campaign=3&player=12&tab=dmnotes`.
 *
 * `apply(params)` runs once, when `ready` is true (the module has loaded what
 * the link points into), with the query as a plain object. The query is then
 * dropped from the address bar, so a reload or a later click inside the
 * module is not pulled back to the entry the link once named.
 *
 * Runs again when a NEW query arrives while the page is mounted — Manage
 * Campaigns is where Search itself lives, so its links never remount it.
 */
import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useArrival(ready, apply) {
  const [params, setParams] = useSearchParams();
  const applyRef = useRef(apply);
  applyRef.current = apply;

  useEffect(() => {
    if (!ready) return;
    const query = Object.fromEntries(params);
    if (!Object.keys(query).length) return;
    setParams({}, { replace: true });
    applyRef.current(query);
  }, [ready, params, setParams]);
}
