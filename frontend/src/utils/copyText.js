/**
 * utils/copyText.js
 *
 * Copy a string to the clipboard, including over plain HTTP on a LAN address.
 *
 * `navigator.clipboard` exists only in a SECURE context — HTTPS, or
 * localhost. Open the app at http://192.168… (a laptop at the table, a phone
 * on the same wifi) and it is undefined, so every Copy button that leaned on
 * it either did nothing or fell back to "select it and press Ctrl/⌘+C".
 *
 * The old `document.execCommand('copy')` has no such rule: it copies the
 * current selection, as long as it runs inside the click. So when the modern
 * API is missing or refuses, the text goes into a throwaway textarea, is
 * selected, and copied that way. Deprecated, but every browser still ships
 * it, and it is the only thing that works on an insecure origin.
 *
 * Resolves to true when the text was copied, false when neither way worked —
 * callers keep a visible fallback for that case.
 */
export async function copyText(text) {
  const value = String(text ?? '');
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(value); return true; }
    catch { /* refused — try the old way */ }
  }
  return legacyCopy(value);
}

function legacyCopy(value) {
  const before = document.activeElement;
  const ta = document.createElement('textarea');
  ta.value = value;
  ta.setAttribute('readonly', '');
  ta.setAttribute('aria-hidden', 'true');
  Object.assign(ta.style, { position: 'fixed', top: '0', left: '0', opacity: '0', pointerEvents: 'none' });
  // Inside the open dialog when there is one: a modal that keeps focus to
  // itself would pull focus back out of a textarea on <body>, and the copy
  // would take an empty selection.
  const host = before?.closest?.('[role="dialog"]') ?? document.body;
  host.appendChild(ta);
  let ok = false;
  try {
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, value.length);
    ok = document.execCommand('copy');
  } catch { ok = false; }
  ta.remove();
  before?.focus?.({ preventScroll: true });
  return ok;
}
