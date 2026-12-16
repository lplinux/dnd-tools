/**
 * data/crossLinks.js
 *
 * `[[Name]]` cross-links — the resolution rules, with no DOM and no React, so
 * every one of them can be tested directly.
 *
 * The syntax is Obsidian's, because that is where this campaign's notes are
 * written and pasting between the two should just work:
 *
 *   [[Waterdeep]]              a location or NPC of that name
 *   [[location:Waterdeep]]     forced to a kind, for when a place and a person
 *   [[npc:Waterdeep]]          share a name
 *   [[Waterdeep|the city]]     different display text
 *   [[spell:Frost Lash]]    a homebrew entry this campaign uses — `spell:`
 *   [[creature:Ash Wight]]     and `creature:` name the kind, as for NPCs
 *
 * A name that does not resolve is not an error. It renders as plain text, and
 * that is also what a player sees for a location their DM has hidden or for
 * any NPC at all — the name is in the prose either way, so the only thing
 * withheld is the link.
 */

/** Case- and accent-folded, so `[[thea]]` finds Théa. */
export function fold(v) {
  return String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

const KINDS = {
  location: 'location', loc: 'location', place: 'location', npc: 'npc',
  spell: 'spell', creature: 'creature', lore: 'lore',
};

/** The homebrew kinds a link can name. Mirrors the server's HOMEBREW_KINDS. */
export const HOMEBREW_LINK_KINDS = ['spell', 'creature'];

/**
 * Split the inside of a `[[…]]` into its three parts.
 *
 * Order matters: the display text is split off FIRST, so `[[a|b:c]]` has a
 * label of `b:c` rather than a kind of `b`. A pipe is rarer than a colon in a
 * name, and a colon inside display text is ordinary prose.
 */
export function parseToken(inner) {
  const raw = String(inner ?? '');
  const pipe = raw.indexOf('|');
  const target = (pipe === -1 ? raw : raw.slice(0, pipe)).trim();
  const label = pipe === -1 ? null : raw.slice(pipe + 1).trim();

  const colon = target.indexOf(':');
  if (colon > 0) {
    const kind = KINDS[target.slice(0, colon).trim().toLowerCase()];
    // An unknown prefix is part of the name, not a typo to be guessed at:
    // "Act II: The Road" is a plausible thing to link to.
    if (kind) {
      const name = target.slice(colon + 1).trim();
      return { kind, name, label: label || name };
    }
  }
  return { kind: null, name: target, label: label || target };
}

/**
 * Build the lookup a renderer needs: folded name → { kind, id, name }.
 *
 * Locations win a bare `[[Name]]` when an NPC shares the name, because a place
 * is the commoner thing to link and the typed form `[[npc:…]]` is there for
 * the other case. Within a kind the FIRST entry wins: locations are unique per
 * campaign case-insensitively (a DB index enforces it), but NPC names are only
 * unique case-SENSITIVELY, so two can fold together.
 *
 * `characters` is deliberately NOT a parameter. The party is offered by the
 * `[[` autocomplete so a name gets spelled consistently, but a character has
 * no page to open, so `[[Thalia]]` renders as plain text like any other
 * unresolved name. Adding them here is all it would take if that changes.
 */
export function buildIndex({ locations = [], npcs = [], lore = [], homebrew = [], mentions = false } = {}) {
  const index = new Map();
  // Whether this reader sees unresolved names as links to their mentions — the
  // DM only (see the link-targets route). Carried on the index because the
  // index is the one thing every renderer of prose is already handed.
  if (mentions) index.mentions = true;
  const put = (kind, row) => {
    const key = fold(row?.name);
    if (!key) return;
    const typed = `${kind}:${key}`;
    if (!index.has(typed)) index.set(typed, { kind, id: row.id, name: row.name });
    if (!index.has(key)) index.set(key, { kind, id: row.id, name: row.name });
  };
  // Locations are inserted first, and a bare key is claimed first-come, so a
  // location wins `[[Name]]` when an NPC shares the name. Both still get their
  // own typed key, so `[[npc:Name]]` reaches the other one.
  for (const l of locations) put('location', l);
  for (const n of npcs) put('npc', n);
  // Lore after people and places: an organization named like a town loses
  // the bare `[[Name]]` to the town, and `[[lore:Name]]` reaches it.
  for (const l of lore) put('lore', l);
  // Homebrew last, so a bare `[[Name]]` only reaches it when no place or
  // person has the name. The autocomplete always writes the typed form.
  for (const h of homebrew) {
    if (HOMEBREW_LINK_KINDS.includes(h?.kind)) put(h.kind, h);
  }
  return index;
}

/**
 * A name as hex, for an HTML attribute — and back.
 *
 * An unresolved `[[Name]]` has no id to carry, only the name the author typed,
 * and the renderer never puts author text in an attribute (renderMarkdown.js,
 * note 2). Hex is `[0-9a-f]` and nothing else, so it cannot close a quote or
 * open a tag whatever was typed.
 */
export function nameToHex(name) {
  return Array.from(new TextEncoder().encode(String(name ?? '')))
    .map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToName(hex) {
  const s = String(hex ?? '');
  if (!/^(?:[0-9a-f]{2})*$/.test(s)) return '';
  const bytes = new Uint8Array(s.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16);
  return new TextDecoder().decode(bytes);
}

/** Resolve one parsed token against an index, or null. */
export function resolve(token, index) {
  if (!index || !token?.name) return null;
  const key = fold(token.name);
  if (!key) return null;
  return index.get(token.kind ? `${token.kind}:${key}` : key) ?? null;
}
