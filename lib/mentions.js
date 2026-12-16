/**
 * lib/mentions.js
 *
 * "Where is this written?" — finding the `[[Name]]` links that point at one
 * thing, across everything Search reads.
 *
 * The token rules mirror the frontend's `data/crossLinks.js` (`parseToken`,
 * `fold`) and must stay in step with it: a link the page renders as pointing
 * at Borgun has to be counted here as a mention of Borgun, or the card and
 * the prose disagree. test/mentions.test.js runs both over the same tokens.
 *
 * A name is matched exactly as written, after folding case and accents — a
 * misspelt `[[Iron Cirlce]]` is its own name with its own mentions, never
 * guessed into `Iron Circle`. That is deliberate: a card showing one lonely
 * mention is how the typo gets noticed.
 */
'use strict';

const LINK = /\[\[([^\]\n]+)\]\]/g;

/** Kind prefixes a link may carry. Mirrors KINDS in data/crossLinks.js. */
const KINDS = {
  location: 'location', loc: 'location', place: 'location', npc: 'npc',
  spell: 'spell', creature: 'creature', lore: 'lore',
};

/** Case- and accent-folded, trimmed. Mirrors `fold()` in data/crossLinks.js. */
function fold(v) {
  return String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/** The inside of a `[[…]]`: `{ kind, name, label }`, as `parseToken` does it. */
function parseLink(inner) {
  const raw = String(inner ?? '');
  const pipe = raw.indexOf('|');
  const target = (pipe === -1 ? raw : raw.slice(0, pipe)).trim();
  const label = pipe === -1 ? null : raw.slice(pipe + 1).trim();
  const colon = target.indexOf(':');
  if (colon > 0) {
    const kind = KINDS[target.slice(0, colon).trim().toLowerCase()];
    if (kind) {
      const name = target.slice(colon + 1).trim();
      return { kind, name, label: label || name };
    }
  }
  return { kind: null, name: target, label: label || target };
}

/** Every `[[…]]` in a text, as display labels — so an excerpt reads as prose. */
function plainLinks(text) {
  return String(text ?? '').replace(LINK, (_, inner) => parseLink(inner).label);
}

/**
 * The first link in `text` that points at `name`, as an excerpt — or null.
 *
 * `kind`, when given, excludes a link typed as a DIFFERENT kind: asking for
 * the NPC "Waterdeep" does not count `[[location:Waterdeep]]`. A bare
 * `[[Waterdeep]]` counts for either, because the writer did not say.
 *
 * The excerpt is plain text with the links shown as their labels, and the
 * window is taken around the link, so the sentence that mentions it is the
 * one shown.
 */
function findMention(text, name, kind = null, radius = 70) {
  const src = String(text ?? '');
  const want = fold(name);
  if (!want || !src.includes('[[')) return null;
  const re = new RegExp(LINK.source, 'g');
  let m;
  while ((m = re.exec(src))) {
    const tok = parseLink(m[1]);
    if (fold(tok.name) !== want) continue;
    if (kind && tok.kind && tok.kind !== kind) continue;
    const start = Math.max(0, m.index - radius);
    const end = Math.min(src.length, m.index + m[0].length + radius);
    const body = plainLinks(src.slice(start, end)).replace(/\s+/g, ' ').trim();
    return { text: (start > 0 ? '…' : '') + body + (end < src.length ? '…' : '') };
  }
  return null;
}

/**
 * Does any field of a row mention `name`? The first field that does gives
 * the excerpt and is reported, so the reader opens on it.
 *
 * @param {Array<[string, unknown]>} fields  as Search's sources name them
 */
function mentionRow(fields, name, kind = null) {
  for (const [field, value] of fields) {
    if (typeof value !== 'string') continue;
    const ex = findMention(value, name, kind);
    if (ex) return { field, ...ex };
  }
  return null;
}

module.exports = { fold, parseLink, plainLinks, findMention, mentionRow };
