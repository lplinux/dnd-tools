/**
 * utils/flashEntry.js
 *
 * The last step of "Open in the module": scroll to one entry and mark it.
 *
 * Every module that can be opened on an entry tags that entry's element with
 * `data-entry="<kind>:<id>"` and, before calling this, unfolds whatever hides
 * it (a shut section, a collapsed parent, a folded group). The element is
 * polled for rather than expected: the unfolding is a state change, and the
 * list itself is often still loading when the link is read.
 */
export function flashEntry(key, { tries = 50, every = 100 } = {}) {
  let n = 0;
  const look = () => {
    const el = document.querySelector(`[data-entry="${CSS.escape(key)}"]`);
    if (!el) { if (++n < tries) setTimeout(look, every); return; }
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.remove('entry-flash');
    void el.offsetWidth;   // restart the animation if it is already marked
    el.classList.add('entry-flash');
    setTimeout(() => el.classList.remove('entry-flash'), 3000);
  };
  look();
}

/** The ids above `id` in a list of { id, parent_id } rows, nearest first. */
export function ancestorIds(rows, id) {
  const byId = new Map(rows.map((r) => [String(r.id), r]));
  const out = [];
  let cur = byId.get(String(id));
  for (let d = 0; cur?.parent_id != null && d < 50; d++) {
    out.push(cur.parent_id);
    cur = byId.get(String(cur.parent_id));
  }
  return out;
}
