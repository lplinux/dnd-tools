/**
 * lib/sessionCopies.js
 *
 * Session prep cards that are the same card, for Search.
 *
 * Generating a session copies every running thread into it, so one card can
 * exist once per session — and Search listed each copy. Two cards are COPIES
 * when they say exactly the same thing: the same title path (their title and
 * their parents' titles) and the same body. Search shows the newest copy, with
 * its state, and names the sessions that hold the others.
 *
 * Deliberately not "the same thread" the way Still running decides it (title
 * path only). A card edited as the thread moved on says something new, and an
 * older version is worth finding in its own right — so a different body is a
 * different result. State is not compared: on-going in 28 and done in 31 is
 * one card whose newest state is the one that matters.
 *
 * Titles compare as Still running compares them (trimmed, any case); bodies
 * compare exactly, apart from surrounding whitespace and line endings.
 */
'use strict';

const SEP = '\u0000';
const normTitle = (t) => String(t ?? '').trim().toLowerCase();
const normBody = (b) => String(b ?? '').replace(/\r\n?/g, '\n').trim();

/** A function giving each card's copy key, over every card of the campaign. */
function copyKeyer(items) {
  const byId = new Map(items.map((i) => [String(i.id), i]));
  const keys = new Map();
  return (item) => {
    const id = String(item.id);
    if (keys.has(id)) return keys.get(id);
    const titles = [];
    let cur = item;
    for (let d = 0; cur && d < 50; d++) {
      titles.unshift(normTitle(cur.title));
      cur = cur.parent_id == null ? null : byId.get(String(cur.parent_id));
    }
    const key = `${titles.join(SEP)}${SEP}${SEP}${normBody(item.body)}`;
    keys.set(id, key);
    return key;
  };
}

/**
 * One row per card. `rows` must come newest session first — the first row
 * seen for a key is the one kept — and each kept row gains `also`: the
 * session numbers of its other copies, ascending, without repeats.
 */
function collapseCopies(rows) {
  const keyOf = copyKeyer(rows);
  const kept = new Map();
  for (const r of rows) {
    const k = keyOf(r);
    const first = kept.get(k);
    if (!first) { kept.set(k, { ...r, also: [] }); continue; }
    if (r.session_no != null && r.session_no !== first.session_no && !first.also.includes(r.session_no)) {
      first.also.push(r.session_no);
    }
  }
  for (const r of kept.values()) r.also.sort((a, b) => a - b);
  return [...kept.values()];
}

/** The session numbers of `id`'s other copies, ascending. */
function otherCopies(rows, id) {
  const keyOf = copyKeyer(rows);
  const me = rows.find((r) => String(r.id) === String(id));
  if (!me) return [];
  const key = keyOf(me);
  const nos = new Set();
  for (const r of rows) {
    if (String(r.id) === String(id) || r.session_no == null || r.session_no === me.session_no) continue;
    if (keyOf(r) === key) nos.add(r.session_no);
  }
  return [...nos].sort((a, b) => a - b);
}

/** `[28, 29, 30, 33]` → `28–30, 33`. */
function sessionRanges(nos) {
  const out = [];
  for (let i = 0; i < nos.length; i++) {
    let j = i;
    while (j + 1 < nos.length && nos[j + 1] === nos[j] + 1) j++;
    out.push(j > i ? `${nos[i]}–${nos[j]}` : String(nos[i]));
    i = j;
  }
  return out.join(', ');
}

module.exports = { collapseCopies, otherCopies, sessionRanges };
