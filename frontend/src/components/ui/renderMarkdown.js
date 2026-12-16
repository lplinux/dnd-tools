/**
 * components/ui/renderMarkdown.js
 *
 * A deliberately small markdown subset: headings (# to ######), bold, italic
 * (* and _), strikethrough, inline code, quotes, nested lists (-, +, *, 1.),
 * links, rules (---), fenced boxes, backslash escapes, paragraphs with single
 * line breaks kept, and pipe tables. Started life inline in Home.jsx's
 * DocsModal rendering repo READMEs; now also renders user-authored diary
 * entries, including on the unauthenticated public page.
 *
 * SECURITY — the reason `dangerouslySetInnerHTML` is defensible here:
 *
 *   1. The escape pass runs FIRST, so no raw markup from the input survives.
 *      `&` must be replaced before `<`/`>` or the entities it emits get
 *      double-escaped.
 *   2. Every substitution below puts user text in ELEMENT CONTENT, with one
 *      exception: a link's href. That one place gets its own treatment —
 *      an allowlist of schemes plus quote escaping (see `safeHref`).
 *
 * Do not add syntax that puts user text into any other attribute (images,
 * titles, ids) without revisiting both points. The three-character escape
 * below is not a sanitiser and was never meant to be one.
 *
 * `[[Name]]` cross-links honour that rule rather than widening it: the name
 * stays in element content and the ATTRIBUTE carries a resolved id, which is
 * a number this code produced and never anything the author typed. A name
 * that does not resolve emits no attribute at all.
 */

import { nameToHex, parseToken, resolve } from '@/data/crossLinks';

/** The escaped text back to what was typed — for a name about to be hex-encoded. */
const unescapeText = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** `&` first — see note 1 above. */
function escapeText(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * An href we are willing to emit, or null.
 *
 * Allowlist, not denylist: `http(s)://` and site-relative `/paths` only.
 * `javascript:`, `data:`, `vbscript:` and anything else fall through to null
 * and the link renders as literal text. A denylist of known-bad schemes would
 * be one creative encoding away from failing.
 *
 * The `(?!\/)` matters: `//evil.example.com` is a PROTOCOL-RELATIVE url, not a
 * site-relative path. Without it a link that looks local sends the reader to
 * someone else's domain — caught by a test before this shipped.
 *
 * Quotes are escaped because this is the only attribute context in the file —
 * without it, a URL containing `"` closes the attribute and opens an event
 * handler. escapeText does not cover `"` or `'`.
 */
function safeHref(raw) {
  const url = String(raw ?? '').trim();
  if (!/^(https?:\/\/|\/(?!\/))/i.test(url)) return null;
  return url.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/**
 * `[[Name]]`, `[[npc:Name]]`, `[[Name|display text]]`.
 *
 * `links` is the Map from `data/crossLinks.js` — folded name to `{kind, id}` —
 * and is absent almost everywhere, in which case every token renders as plain
 * text. That is the right default: it is also what a reader sees for a name
 * they are not allowed to resolve.
 *
 * Runs before every other rule, on the already-escaped string, so a name
 * cannot contain markup and the label cannot be chewed by the bold or link
 * rules on its way past.
 */
function renderCrossLinks(escaped, links) {
  return escaped.replace(/\[\[([^\]\n]+)\]\]/g, (whole, inner) => {
    const token = parseToken(inner);
    const label = token.label;
    if (!label) return whole;
    const hit = links ? resolve(token, links) : null;
    // The id is ours; the label is theirs and stays in element content.
    if (hit) return `<a class="xlink" data-xlink="${hit.kind}:${hit.id}" role="button" tabindex="0">${label}</a>`;
    // Unresolved, for a reader who may see mentions (the DM): a dashed link to
    // where else the name is written. The name travels as hex — see nameToHex.
    if (links?.mentions) {
      return `<a class="xlink xlink-unresolved" data-xname="${nameToHex(unescapeText(token.name))}" role="button" tabindex="0">${label}</a>`;
    }
    return `<span class="xlink-dead">${label}</span>`;
  });
}

/**
 * Bold, italic, code and links — the rules that apply INSIDE a line. One
 * function for running text and for table cells, so a cell can never format
 * differently from the paragraph above it.
 */
function inlineRules(s) {
  return s
    .replace(/`(.+?)`/g, '<code class="bg-surface3 px-1 rounded text-xs font-mono text-[var(--special-fg)]">$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-text">$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    // Underscores only at word edges, so snake_case and a_b_c stay as typed.
    .replace(/(^|[^\w])__(?=\S)(.+?)__(?!\w)/g, '$1<strong class="text-text">$2</strong>')
    .replace(/(^|[^\w])_(?=[^\s_])([^_\n]+?)_(?!\w)/g, '$1<em>$2</em>')
    .replace(/~~(?=\S)(.+?)~~/g, '<del class="opacity-70">$1</del>')
    // Links last among the inline rules, so bold/italic inside the label still
    // works. A rejected URL renders as the original text, brackets and all —
    // visible enough that the author notices, harmless if they do not.
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (whole, label, url) => {
      const href = safeHref(url);
      if (!href) return whole;
      return `<a href="${href}" target="_blank" rel="noopener noreferrer nofollow" class="text-gold underline">${label}</a>`;
    });
}

/** Inline formatting for one block's text: cross-links, then the inline rules. */
const inline = (text, links) => inlineRules(renderCrossLinks(text, links));

// ── Backslash escapes, and text shown as typed ───────────────────────────────
//
// `\*` shows a literal asterisk (any ASCII punctuation can be escaped). Inside
// `code` and ``` boxes nothing is special, backslashes included. Both are done
// the same way, on the RAW text before anything else: the protected character
// becomes a private-use token no rule can match, and is put back at the very
// end — escaped, quotes included, since it may land inside a link's href.
const ESC_OPEN = '\uE002';
const ESC_CLOSE = '\uE003';
const ESC_TOKEN = new RegExp(`${ESC_OPEN}([0-9a-f]+)${ESC_CLOSE}`, 'g');
const encodeChar = (c) => `${ESC_OPEN}${c.charCodeAt(0).toString(16)}${ESC_CLOSE}`;
const SPECIAL = /[\\`*_~[\]()#+\-.!|>{}:]/g; // what any rule could react to

function protect(raw) {
  let inFence = false;
  return raw.split('\n').map((line) => {
    if (/^\s*```/.test(line) && !/^\s*```.*[^`].*```\s*$/.test(line)) {
      inFence = !inFence; return line; // a fence line itself stays, for the box finder
    }
    if (inFence) return line.replace(SPECIAL, encodeChar);
    const one = /^(\s*```)(.*?[^`].*?)(```\s*)$/.exec(line);
    if (one) return one[1] + one[2].replace(SPECIAL, encodeChar) + one[3];
    // Even pieces are ordinary text, odd ones are `code` spans (backticks kept).
    return line.split(/(`[^`\n]+`)/).map((part, i) => (i % 2
      ? '`' + part.slice(1, -1).replace(SPECIAL, encodeChar) + '`'
      : part.replace(/\\([!-/:-@[-`{-~])/g, (_, c) => encodeChar(c)))).join('');
  }).join('\n');
}

const restore = (html) => html.replace(ESC_TOKEN, (_, hex) => {
  const c = String.fromCharCode(parseInt(hex, 16));
  return c === '"' ? '&quot;' : c === "'" ? '&#39;' : escapeText(c);
});

// ── Pipe tables ──────────────────────────────────────────────────────────────
//
//   | Name | Cost |        header row
//   |------|-----:|        separator: --- left, :--: centre, --: right
//   | Rope | 1 gp |        body rows
//
// Found on the ESCAPED text but BEFORE cross-links are rendered, because a
// `[[Name|label]]` link carries a pipe of its own: the splitter skips pipes
// inside [[ ]], and `\|` is a literal pipe. Each table is swapped for a
// placeholder while the rest of the text renders, then put back as a block
// of its own — a <table> is not allowed inside the <p> every block is
// wrapped in, and a browser "fixes" that by tearing the paragraph apart.
//
// Alignment becomes a CLASS from a fixed set, never anything the author
// typed, so the attribute rule in the header still holds.

// GFM: one dash is enough (`|:-:|`); the colons say the alignment.
const SEP_CELL = /^\s*:?-+:?\s*$/;
const ALIGN = { left: '', center: ' text-center', right: ' text-right' };
// Private-use characters: stripped from the input first, so a placeholder can
// only ever be one this code made.
const PH_OPEN = '\uE000';
const PH_CLOSE = '\uE001';

/** A row's cells: outer pipes dropped, pipes inside [[ ]] and `\|` kept. */
function splitRow(line) {
  let t = line.trim();
  if (t.startsWith('|')) t = t.slice(1);
  if (t.endsWith('|') && !t.endsWith('\\|')) t = t.slice(0, -1);
  const cells = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '\\' && t[i + 1] === '|') { cur += '|'; i++; continue; }
    if (c === '[' && t[i + 1] === '[') { depth++; cur += '[['; i++; continue; }
    if (c === ']' && t[i + 1] === ']' && depth) { depth--; cur += ']]'; i++; continue; }
    if (c === '|' && !depth) { cells.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  cells.push(cur.trim());
  return cells;
}

const isSeparator = (line) => line.includes('-') && splitRow(line).every((c) => SEP_CELL.test(c));

function alignOf(sepCell) {
  const c = sepCell.trim();
  if (c.startsWith(':') && c.endsWith(':')) return 'center';
  if (c.endsWith(':')) return 'right';
  return 'left';
}

function tableHtml(header, aligns, rows, links) {
  const cell = (tag, text, i, cls) =>
    `<${tag} class="${cls}${ALIGN[aligns[i]] ?? ''}">${inline(text, links)}</${tag}>`;
  const head = header.map((h, i) => cell('th', h, i,
    'border border-border2 bg-surface2 px-2 py-1 text-left font-semibold text-gold')).join('');
  const body = rows.map((r) => `<tr>${header.map((_, i) => cell('td', r[i] ?? '', i,
    'border border-border px-2 py-1 align-top')).join('')}</tr>`).join('');
  return `<div class="md-table overflow-x-auto my-2"><table class="w-full border-collapse text-sm">`
    + `<thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

// ── Lists ────────────────────────────────────────────────────────────────────
//
//   - Gate            a `-`, `+`, `*` or `1.` item; indent it to nest it under the one above
//     - North road    2 spaces, 4 spaces or a tab all work: the depth comes from
//       1. Toll         how far a line sits compared with the items above it, so
//                       each author's own indent width is respected
//
// A run of items becomes real nested <ul>/<ol> — so each numbered list counts
// on its own — and, like a table, a block of its own swapped in for a
// placeholder (a list is not allowed inside a <p>). Blank lines between items
// keep the run going. Markers and indents come from fixed class sets; the one
// author value used is a numbered list's first number, as a parsed integer.
// Three levels of nesting are drawn; deeper lines sit at the deepest.
const LIST_ITEM = /^([ \t]*)([-+*]|\d+\.) (.+)$/;
const MAX_DEPTH = 3;
const BULLET_CLS = ['list-disc', 'list-[circle]', 'list-[square]', 'list-[square]'];

function listHtml(items, links) {
  let html = '';
  const open = []; // list kind ('ul' | 'ol') per open level, outermost first
  const openList = (kind, depth, num) => {
    const cls = kind === 'ul' ? BULLET_CLS[depth] : 'list-decimal';
    const start = kind === 'ol' && num !== 1 ? ` start="${num}"` : '';
    html += `<${kind}${start} class="${cls} pl-6 ${depth ? 'my-0.5' : 'my-2'} text-text-dim">`;
    open.push(kind);
  };
  const closeList = () => { html += `</li></${open.pop()}>`; };
  for (const { depth, kind, num, text } of items) {
    while (open.length > depth + 1) closeList();
    if (open.length === depth + 1) {
      if (open[depth] === kind) html += '</li>';
      else { closeList(); openList(kind, depth, num); } // `-` after `1.` at one level: a new list
    } else openList(kind, depth, num);
    html += `<li>${inline(text, links)}`;
  }
  while (open.length) closeList();
  return html;
}

/** From line `i`, the run of list items (blank lines inside it allowed). */
function readList(lines, i) {
  const items = [];
  let stack = []; // indent widths of the open levels
  let j = i;
  while (j < lines.length) {
    const m = LIST_ITEM.exec(lines[j]);
    if (!m) {
      // A blank line continues the list only if another item follows it.
      let k = j;
      while (k < lines.length && !lines[k].trim()) k++;
      if (k > j && k < lines.length && LIST_ITEM.test(lines[k])) { j = k; continue; }
      break;
    }
    const width = m[1].replace(/\t/g, '    ').length;
    while (stack.length && stack[stack.length - 1] > width) stack.pop();
    if (!stack.length || stack[stack.length - 1] < width) stack.push(width);
    const kind = /\d/.test(m[2]) ? 'ol' : 'ul';
    items.push({ depth: Math.min(stack.length - 1, MAX_DEPTH), kind, num: kind === 'ol' ? parseInt(m[2], 10) : 1, text: m[3] });
    j++;
  }
  return { items, next: j };
}

// ── Fenced blocks ────────────────────────────────────────────────────────────
//
//   ```               a fence on its own line opens and closes the block; the
//   You enter a hall   text between keeps its line breaks and is shown as typed
//   ```               (no bold, lists or links), in a framed box — the shape of
//                     a read-aloud box. ```one line``` alone on a line works too.
//
// Found first, so a `-` or `|` inside a block is never read as a list or table.
// An unclosed fence runs to the end of the text. The text is already escaped.
const FENCE = /^\s*```/;
const FENCE_ONE_LINE = /^\s*```(.*?[^`].*?)```\s*$/;

const boxHtml = (body) =>
  `<pre class="md-box whitespace-pre-wrap break-words font-body text-sm text-text bg-surface3 border border-border2 rounded-sm px-3 py-2 my-2">${body}</pre>`;

// ── Headings, rules and quotes ───────────────────────────────────────────────
const HEADING = /^(#{1,6}) (.+)$/;
const HEADING_CLS = [
  'font-display text-gold text-lg uppercase tracking-wider mb-3',
  'font-display text-gold text-base uppercase tracking-wider mt-5 mb-2',
  'font-display text-gold text-sm uppercase tracking-wider mt-4 mb-1',
  'font-display text-gold text-xs uppercase tracking-wider mt-3 mb-1',
  'font-body font-semibold text-gold text-sm mt-3 mb-1',
  'font-body italic text-gold text-sm mt-3 mb-1',
];
const RULE = /^ {0,3}([-*_])(?: *\1){2,} *$/; // ---, ***, ___, - - -
const RULE_HTML = '<hr class="border-0 border-t border-border2 my-4">';
const QUOTE = /^ {0,3}&gt; ?/; // the text is escaped: `>` arrives as &gt;
const QUOTE_CLS = 'border-l-2 border-[var(--gold-dim)] pl-3 my-2 italic text-text-dim';

/** Swap each block (box, rule, heading, quote, table, list) for a placeholder;
 *  returns the text left for paragraphs, and the blocks. */
function extractBlocks(escaped, links, breaks) {
  const lines = escaped.split('\n');
  const out = [];
  const tables = [];
  const push = (html) => { tables.push(html); out.push(`${PH_OPEN}${tables.length - 1}${PH_CLOSE}`); };
  for (let i = 0; i < lines.length; i++) {
    const head = lines[i];
    const sep = lines[i + 1];
    if (FENCE.test(head)) {
      const one = FENCE_ONE_LINE.exec(head);
      let body; let j;
      if (one) { body = one[1].trim(); j = i + 1; }
      else {
        j = i + 1;
        const inner = [];
        while (j < lines.length && lines[j].trim() !== '```') inner.push(lines[j++]);
        body = inner.join('\n').replace(/^\n+|\n+$/g, '');
        j++; // past the closing fence (or the end)
      }
      push(boxHtml(body));
      i = j - 1;
      continue;
    }
    // A rule before lists: `- - -` and `* * *` are rules, not empty items.
    if (RULE.test(head)) { push(RULE_HTML); continue; }
    const h = HEADING.exec(head);
    if (h) {
      const n = h[1].length;
      push(`<h${n} class="${HEADING_CLS[n - 1]}">${inline(h[2].replace(/ +#+ *$/, ''), links)}</h${n}>`);
      continue;
    }
    if (QUOTE.test(head)) {
      // Consecutive `>` lines are one quote; what is inside is markdown again,
      // so lists, bold and a nested `> >` all work.
      const inner = [];
      let j = i;
      while (j < lines.length && QUOTE.test(lines[j])) inner.push(lines[j++].replace(QUOTE, ''));
      push(`<blockquote class="${QUOTE_CLS}">${renderEscaped(inner.join('\n'), links, breaks)}</blockquote>`);
      i = j - 1;
      continue;
    }
    if (head.includes('|') && sep !== undefined && isSeparator(sep)) {
      const header = splitRow(head);
      const seps = splitRow(sep);
      // GFM: the separator has exactly as many cells as the header.
      if (seps.length === header.length) {
        const rows = [];
        let j = i + 2;
        while (j < lines.length && lines[j].includes('|') && lines[j].trim()) {
          rows.push(splitRow(lines[j]));
          j++;
        }
        push(tableHtml(header, seps.map(alignOf), rows, links));
        i = j - 1;
        continue;
      }
    }
    if (LIST_ITEM.test(head)) {
      const { items, next } = readList(lines, i);
      push(listHtml(items, links));
      i = next - 1;
      continue;
    }
    out.push(head);
  }
  // Exactly one blank line either side of each placeholder, however many the
  // author left: extra ones would start the next paragraph with a stray break.
  const text = tables.length
    ? out.join('\n')
      .replace(new RegExp(`\\n*(${PH_OPEN}\\d+${PH_CLOSE})\\n*`, 'g'), '\n\n$1\n\n')
      .replace(/^\n+|\n+$/g, '')
    : out.join('\n');
  return { text, tables };
}

const P_OPEN = '<p class="mb-2">';

/** Everything after escaping — also what renders the inside of a quote. */
function renderEscaped(escaped, links, breaks) {
  const { text: rest, tables } = extractBlocks(escaped, links, breaks);
  const paras = rest
    .replace(/\n[ \t]+(?=\n)/g, '\n') // a line of spaces is a blank line
    .split(/\n{2,}/)
    .map((p) => p.replace(/^\n+|\n+$/g, ''))
    .filter((p) => p.trim());
  const html = paras.map((p) => {
    const one = new RegExp(`^${PH_OPEN}(\\d+)${PH_CLOSE}$`).exec(p.trim());
    if (one) return tables[Number(one[1])] ?? '';
    // Inside a paragraph a single Enter is a line break — what someone typing
    // notes expects. Repo READMEs (hard-wrapped prose) turn it off.
    const body = inline(p, links);
    return P_OPEN + (breaks ? body.replace(/\n/g, '<br>') : body) + '</p>';
  }).join('');
  return html || '';
}

/**
 * @param {string} text
 * @param {Map|null} links  cross-link index; without it `[[…]]` is plain text
 * @param {{breaks?: boolean}} [opts]  `breaks: false` joins single line breaks
 *   into one line (standard markdown), for hard-wrapped text like READMEs
 */
export function renderMd(text, links = null, { breaks = true } = {}) {
  const clean = String(text ?? '').replace(/[\uE000-\uE003]/g, '');
  return restore(renderEscaped(escapeText(protect(clean)), links, breaks));
}
