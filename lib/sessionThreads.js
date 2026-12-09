/**
 * lib/sessionThreads.js
 *
 * Which cards a session lists under "Still running" — as a pure function
 * over rows, so the session view and the session list count the same thing.
 *
 * It lived inside one route before, and the session list counted on its own
 * with a plain SQL count of the session's on-going cards. The two answered
 * different questions under the same word: "Session 31 · 2 running" in the
 * picker, and one thread under Still running on the page.
 *
 * The rules, all of them:
 *
 *   - FROM EARLIER SESSIONS, in the campaign's own order (number, then date,
 *     then id) — not clock time. A DM writing session 12 before session 11
 *     still sees 11's threads in 12.
 *
 *   - ON-GOING, and not filed under What happened. Those cards show no
 *     state, but a beat dragged there keeps the one it had, and a thread the
 *     DM has filed as "this happened" must not come back as still running.
 *
 *   - ONE ROW PER THREAD. Generating the next session copies on-going cards
 *     forward and leaves the originals on-going, so a card is dropped when a
 *     later session holds a card with the same title path (its title and its
 *     ancestors' titles). By content, not a stored link: the campaign bundle
 *     carries no item ids, and the copies already made have none. The body is
 *     not matched — it is what the DM edits as the thread moves on. An
 *     untitled card is never dropped; an empty path would match every other.
 *
 *   - THE END OF THE PATH COUNTS TOO. Before it begins is carried card by
 *     card, so an on-going card under an in-preparation one arrives as a
 *     root: "Prep › Thread" is superseded by a later "Thread".
 *
 *   - THE SESSION BEING VIEWED COUNTS ONLY ONCE THE THREAD IS SETTLED THERE.
 *     Generating it copied every on-going thread into it; letting those
 *     copies supersede emptied Still running on the very session it exists
 *     for. A copy here retires the thread when it is done or skipped, or
 *     filed under What happened — dragged there it keeps its on-going
 *     state, but the DM has said it is a record now, not a thread.
 */
'use strict';

const norm = (t) => String(t ?? '').trim().toLowerCase();
const SEP = '\u0000';

/**
 * Index a campaign once, for any number of sessions.
 *
 * `sessions`: rows in the campaign's order (session_no, session_date, id —
 * ascending, NULLs last), as the SQL that fetches them sorts them.
 * `items`: every card of the campaign, at least
 * { id, session_id, parent_id, title, state, section }.
 */
function indexCampaign(sessions, items) {
  const rank = new Map(sessions.map((s, n) => [String(s.id), n]));
  const byId = new Map(items.map((i) => [String(i.id), i]));
  const paths = new Map();
  const pathOf = (i) => {
    const key = String(i.id);
    if (paths.has(key)) return paths.get(key);
    const parts = [];
    let cur = i;
    for (let d = 0; cur && d < 50; d++) {
      parts.unshift(norm(cur.title));
      cur = cur.parent_id == null ? null : byId.get(String(cur.parent_id));
    }
    const p = parts.join(SEP);
    paths.set(key, p);
    return p;
  };
  return { rank, items, pathOf };
}

/** The cards listed under Still running for `sessionId`, in item order. */
function stillRunning(index, sessionId) {
  const { rank, items, pathOf } = index;
  const here = String(sessionId);
  const cur = rank.get(here);
  if (cur == null) return [];
  const rankOf = (i) => rank.get(String(i.session_id)) ?? -1;

  const candidates = items.filter((i) => i.state === 'on-going' && i.section !== 'outcome'
    && String(i.session_id) !== here && rankOf(i) < cur);
  if (!candidates.length) return [];

  const latest = new Map();   // title path → the latest rank holding it
  for (const i of items) {
    if (!norm(i.title)) continue;
    const r = rankOf(i);
    if (r > cur) continue;
    if (String(i.session_id) === here && i.state !== 'done' && i.state !== 'skipped'
      && i.section !== 'outcome') continue;
    const p = pathOf(i);
    latest.set(p, Math.max(latest.get(p) ?? -1, r));
  }
  const newestFor = (i) => {
    const parts = pathOf(i).split(SEP);
    let best = -1;
    for (let k = 0; k < parts.length; k++) best = Math.max(best, latest.get(parts.slice(k).join(SEP)) ?? -1);
    return best;
  };
  return candidates.filter((i) => !norm(i.title) || newestFor(i) <= rankOf(i));
}

/**
 * How many THREADS that is — the cards whose parent is not also listed, as
 * the page counts them once it has nested the list. "3 running" in the
 * picker must be the "(3)" on the page.
 */
function threadCount(rows) {
  const listed = new Set(rows.map((i) => String(i.id)));
  return rows.filter((i) => i.parent_id == null || !listed.has(String(i.parent_id))).length;
}

module.exports = { indexCampaign, stillRunning, threadCount };
