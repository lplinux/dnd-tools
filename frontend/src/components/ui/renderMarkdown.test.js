/**
 * The renderer feeds dangerouslySetInnerHTML, including on the unauthenticated
 * public diary page, so these tests are the safety argument rather than a
 * formatting nicety. Each escaping case below is a real injection route.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { renderMd } from './renderMarkdown';
import { buildIndex } from '@/data/crossLinks';

describe('renderMd — formatting', () => {
  it('renders the heading levels', () => {
    expect(renderMd('# A')).toContain('<h1');
    expect(renderMd('## B')).toContain('<h2');
    expect(renderMd('### C')).toContain('<h3');
  });

  it('renders bold, italic, code, quotes and both list kinds', () => {
    expect(renderMd('**x**')).toContain('<strong');
    expect(renderMd('*x*')).toContain('<em>');
    expect(renderMd('`x`')).toContain('<code');
    expect(renderMd('> x')).toContain('<blockquote');
    expect(renderMd('- x')).toContain('list-disc');
    expect(renderMd('1. x')).toContain('list-decimal');
  });

  it('nests real lists by indentation — 2 spaces, 4 spaces or a tab', () => {
    for (const ind of ['  ', '    ', '\t']) {
      const out = renderMd(`- Gate\n${ind}- North road\n${ind}${ind}1. Toll\n${ind}${ind}2. Tower\n${ind}- South road\n- Keep`);
      expect(out).toBe(
        '<ul class="list-disc pl-6 my-2 text-text-dim"><li>Gate'
        + '<ul class="list-[circle] pl-6 my-0.5 text-text-dim"><li>North road'
        + '<ol class="list-decimal pl-6 my-0.5 text-text-dim"><li>Toll</li><li>Tower</li></ol>'
        + '</li><li>South road</li></ul>'
        + '</li><li>Keep</li></ul>');
    }
  });

  it('a numbered list counts on its own, from the number typed', () => {
    expect(renderMd('- a\n  1. b\n  2. c')).toContain('<ol class="list-decimal');
    expect(renderMd('3. c\n4. d')).toMatch(/^<ol start="3" class="list-decimal/);
    expect(renderMd('1. a')).not.toContain('start=');
  });

  it('a list is a block of its own, never inside a paragraph', () => {
    const out = renderMd('Intro\n- a\n- b\nAfter');
    expect(out).toBe('<p class="mb-2">Intro</p><ul class="list-disc pl-6 my-2 text-text-dim"><li>a</li><li>b</li></ul><p class="mb-2">After</p>');
  });

  it('blank lines between items keep one list', () => {
    expect(renderMd('- a\n\n  - b\n\n- c').match(/<ul /g)).toHaveLength(2);
    expect(renderMd('- a\n\n- c')).toBe('<ul class="list-disc pl-6 my-2 text-text-dim"><li>a</li><li>c</li></ul>');
  });

  it('an indented item with nothing above it is a top-level item, not literal text', () => {
    expect(renderMd(' - x')).toBe('<ul class="list-disc pl-6 my-2 text-text-dim"><li>x</li></ul>');
  });

  it('deep nesting stops at the deepest level drawn', () => {
    const out = renderMd('- a\n  - b\n    - c\n      - d\n        - e');
    expect(out.match(/<ul /g)).toHaveLength(4);
    expect(out).toContain('<li>d</li><li>e</li>');
  });

  it('inline formatting and escaping still apply inside items', () => {
    expect(renderMd('- a\n  - **b**')).toContain('<li><strong class="text-text">b</strong></li>');
    expect(renderMd('- <img src=x onerror=alert(1)>')).toContain('<li>&lt;img');
  });

  it('a fenced block is a framed box that keeps its lines and is shown as typed', () => {
    const out = renderMd('Intro\n```\nYou enter a **hall**.\n- not a list\n\n| not | a table |\n```\nAfter');
    expect(out).toMatch(/^<p class="mb-2">Intro<\/p><pre class="md-box [^"]*">You enter a \*\*hall\*\*\.\n- not a list\n\n\| not \| a table \|<\/pre><p class="mb-2">After<\/p>$/);
  });

  it('```one line``` alone on a line is a box too; inline `code` is unchanged', () => {
    expect(renderMd('```My block```')).toMatch(/^<pre class="md-box [^"]*">My block<\/pre>$/);
    expect(renderMd('a `b` c')).toContain('<code');
  });

  it('an unclosed fence runs to the end, and the box is escaped', () => {
    expect(renderMd('```\n<script>x</script>')).toMatch(/<pre class="md-box [^"]*">&lt;script&gt;x&lt;\/script&gt;<\/pre>$/);
  });

  it('a single Enter is a line break inside a paragraph; a blank line a new paragraph', () => {
    expect(renderMd('one\ntwo\n\nthree')).toBe('<p class="mb-2">one<br>two</p><p class="mb-2">three</p>');
    expect(renderMd('one\ntwo', null, { breaks: false })).toBe('<p class="mb-2">one\ntwo</p>');
    expect(renderMd('## H\ntext')).toMatch(/<\/h2><p class="mb-2">text<\/p>$/); // no break after a heading
    expect(renderMd('a\n   \nb')).toBe('<p class="mb-2">a</p><p class="mb-2">b</p>'); // a line of spaces is blank
  });

  it('consecutive > lines are one quote, with markdown inside', () => {
    const out = renderMd('> The door\n> is **locked**\n> - key\n> - lever\n\nafter');
    expect(out.match(/<blockquote/g)).toHaveLength(1);
    expect(out).toContain('The door<br>is <strong class="text-text">locked</strong></p><ul class="list-disc');
    expect(out).toMatch(/<\/blockquote><p class="mb-2">after<\/p>$/);
    expect(renderMd('> a\n> > b').match(/<blockquote/g)).toHaveLength(2);
    expect(renderMd('>no space')).toContain('<blockquote');
  });

  it('---, *** and ___ on their own line are a rule; a table separator is not', () => {
    for (const r of ['---', '***', '___', '- - -', '-----'])
      expect(renderMd(`a\n${r}\nb`)).toBe('<p class="mb-2">a</p><hr class="border-0 border-t border-border2 my-4"><p class="mb-2">b</p>');
    expect(renderMd('| a |\n|---|\n| b |')).toContain('<table');
  });

  it('~~strikethrough~~', () => {
    expect(renderMd('the ~~old~~ new')).toBe('<p class="mb-2">the <del class="opacity-70">old</del> new</p>');
    expect(renderMd('~~ x~~')).not.toContain('<del');
  });

  it('+ and * make bullets; _ and __ emphasise at word edges only', () => {
    expect(renderMd('+ a\n* b')).toBe('<ul class="list-disc pl-6 my-2 text-text-dim"><li>a</li><li>b</li></ul>');
    expect(renderMd('*italic* start')).toContain('<em>italic</em>');
    expect(renderMd('_a_ and __b__')).toBe('<p class="mb-2"><em>a</em> and <strong class="text-text">b</strong></p>');
    expect(renderMd('snake_case_name and a_b')).toBe('<p class="mb-2">snake_case_name and a_b</p>');
  });

  it('#### to ###### are headings; ####### is not', () => {
    expect(renderMd('#### Four')).toMatch(/^<h4 [^>]*>Four<\/h4>$/);
    expect(renderMd('###### Six')).toMatch(/^<h6 [^>]*>Six<\/h6>$/);
    expect(renderMd('####### Seven')).not.toContain('<h');
  });

  it('a backslash shows the next character as typed', () => {
    expect(renderMd('\\*not italic\\*')).toBe('<p class="mb-2">*not italic*</p>');
    expect(renderMd('\\- not a list')).toBe('<p class="mb-2">- not a list</p>');
    expect(renderMd('\\# not a heading')).toBe('<p class="mb-2"># not a heading</p>');
    expect(renderMd('a \\\\ b')).toBe('<p class="mb-2">a \\ b</p>');
    expect(renderMd('\\<b\\>')).toBe('<p class="mb-2">&lt;b&gt;</p>'); // put back escaped
  });

  it('inside `code` and ``` boxes nothing is special, backslashes included', () => {
    expect(renderMd('`a_b_ *c* \\*`')).toContain('>a_b_ *c* \\*</code>');
    expect(renderMd('```\n**x** \\* _y_\n```')).toContain('>**x** \\* _y_</pre>');
  });

  it('a restored quote cannot break out of a link href', () => {
    const out = renderMd('[x](https://a.example/\\"onmouseover=alert(1))');
    expect(out).not.toMatch(/href="[^"]*"onmouseover/);
  });

  it('does not treat the inner asterisks of bold as italic', () => {
    const out = renderMd('**x**');
    expect(out).toContain('<strong');
    expect(out).not.toContain('<em>');
  });

  it('wraps blank-line-separated blocks as paragraphs', () => {
    expect(renderMd('a\n\nb')).toBe('<p class="mb-2">a</p><p class="mb-2">b</p>');
  });
});

describe('renderMd — escaping', () => {
  it('does not throw on null/undefined and always returns a string', () => {
    expect(typeof renderMd(null)).toBe('string');
    expect(typeof renderMd(undefined)).toBe('string');
    expect(typeof renderMd(0)).toBe('string');
  });

  it('escapes a script tag rather than emitting it', () => {
    const out = renderMd('<script>alert(1)</script>');
    expect(out).not.toContain('<script');
    expect(out).toContain('&lt;script&gt;');
  });

  it('escapes & before < and >, so entities are not double-escaped', () => {
    // If the order were wrong, the `&` of `&lt;` produced by the `<` pass would
    // be escaped again and the output would show a literal `&amp;lt;`.
    expect(renderMd('&lt;')).toContain('&amp;lt;');
    expect(renderMd('<')).toContain('&lt;');
    expect(renderMd('<')).not.toContain('&amp;lt;');
  });

  it('escapes markup nested inside an inline rule', () => {
    const out = renderMd('**<img src=x onerror=alert(1)>**');
    expect(out).toContain('<strong');
    expect(out).not.toContain('<img');
    expect(out).toContain('&lt;img');
  });
});

describe('renderMd — links', () => {
  it('renders http, https and site-relative links', () => {
    expect(renderMd('[a](https://example.com)')).toContain('href="https://example.com"');
    expect(renderMd('[a](http://example.com)')).toContain('href="http://example.com"');
    expect(renderMd('[a](/journey-map-public/ab12)')).toContain('href="/journey-map-public/ab12"');
  });

  it('marks outbound links noopener/noreferrer', () => {
    const out = renderMd('[a](https://example.com)');
    expect(out).toContain('rel="noopener noreferrer nofollow"');
  });

  it('refuses javascript:, data: and protocol-relative URLs', () => {
    for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,<script>', 'vbscript:x', '//evil.example.com']) {
      const out = renderMd(`[x](${bad})`);
      expect(out, bad).not.toContain('<a ');
      expect(out, bad).not.toContain('href=');
    }
  });

  it('cannot break out of the href attribute with a quote', () => {
    const out = renderMd('[x](https://e.com/"onmouseover="alert(1))');
    expect(out).not.toContain('onmouseover="alert');
    expect(out).toContain('&quot;');
  });

  it('leaves a rejected link as visible literal text', () => {
    expect(renderMd('[x](javascript:alert(1))')).toContain('[x](javascript:alert(1))');
  });
});

/**
 * Cross-links. The safety question is narrower than it looks: the attribute
 * carries an id this code produced, so the only user text in the output is the
 * label, and the label is in element content like everything else.
 */
describe('[[cross-links]]', () => {
  const INDEX = buildIndex({
    locations: [{ id: 1, name: 'Waterdeep' }, { id: 3, name: 'Th\u00e9a' }],
    npcs: [{ id: 10, name: 'Borgun' }],
  });

  it('renders a resolved name as a link carrying the id, not the name', () => {
    const html = renderMd('We reached [[Waterdeep]].', INDEX);
    expect(html).toContain('<a class="xlink" data-xlink="location:1"');
    expect(html).toContain('>Waterdeep</a>');
  });

  it('renders an unresolved name as plain text, not an error', () => {
    expect(renderMd('We reached [[Neverwinter]].', INDEX))
      .toContain('<span class="xlink-dead">Neverwinter</span>');
  });

  it('renders everything plain when there is no index at all', () => {
    // The default, and what a reader who may resolve nothing sees.
    const html = renderMd('We reached [[Waterdeep]].');
    expect(html).toContain('<span class="xlink-dead">Waterdeep</span>');
    expect(html).not.toContain('data-xlink');
  });

  it('shows the display text and links the target', () => {
    const html = renderMd('[[Waterdeep|the city]]', INDEX);
    expect(html).toContain('data-xlink="location:1"');
    expect(html).toContain('>the city</a>');
    expect(html).not.toContain('>Waterdeep<');
  });

  it('never lets a name reach an attribute', () => {
    // The whole reason the id is in the attribute and the name is not.
    // escapeText does NOT escape quotes, so a name breaking out of an
    // attribute would be a live XSS — it only ever lands in element content.
    const hostile = '" onmouseover=alert(1) x="';
    const html = renderMd(`[[${hostile}]]`, INDEX);
    expect(html).not.toContain('<a ');                  // did not resolve
    expect(html).toContain('xlink-dead');
    // The quotes are present as text, inside the span, harming nothing.
    expect(html).toContain(`<span class="xlink-dead">${hostile}</span>`);
  });

  it('emits only kind:id in the attribute, whatever the name was', () => {
    // Every data-xlink in the output must be two tokens of our own making.
    const html = renderMd('[[Waterdeep]] [[npc:Borgun]] [[Th\u00e9a|x]]', INDEX);
    const attrs = [...html.matchAll(/data-xlink="([^"]*)"/g)].map((m) => m[1]);
    expect(attrs).toEqual(['location:1', 'npc:10', 'location:3']);
    for (const a of attrs) expect(a).toMatch(/^(location|npc):\d+$/);
  });

  it('cannot be tricked into an attribute by a quote in the display text', () => {
    const html = renderMd('[[Waterdeep|" onclick="alert(1)]]', INDEX);
    // Assert on the OPENING TAG, not the whole string: the label legitimately
    // contains `onclick="alert(1)` as *text* after the `>`, which is inert.
    // An earlier version of this test matched that and failed the code for it.
    const open = html.match(/<a [^>]*>/)[0];
    expect(open).toBe('<a class="xlink" data-xlink="location:1" role="button" tabindex="0">');
    expect(open).not.toMatch(/onclick/);
    // And the quote survives as text in the label, which is where it belongs.
    expect(html).toContain('>" onclick="alert(1)</a>');
  });

  it('emits no event-handler attribute on any element, for any input', () => {
    const nasty = [
      '[[Waterdeep|" onclick="x]]', '[[" onload="x]]', '[[Waterdeep|</a><img onerror=x>]]',
      '[[npc:Borgun|\'onfocus=\'x]]', '[[Waterdeep|a" autofocus b="]]',
    ].join('\n\n');
    const html = renderMd(nasty, INDEX);
    for (const tag of html.match(/<[a-z][^>]*>/g) ?? []) {
      expect(tag, `handler attribute in ${tag}`).not.toMatch(/\bon[a-z]+\s*=/i);
    }
  });

  it('escapes markup inside a name before anything else runs', () => {
    const html = renderMd('[[<script>alert(1)</script>]]', INDEX);
    expect(html).not.toContain('<script');
    expect(html).toContain('&lt;script&gt;');
  });

  it('escapes markup inside display text', () => {
    const html = renderMd('[[Waterdeep|<img src=x onerror=alert(1)>]]', INDEX);
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
  });

  it('does not collide with an ordinary markdown link', () => {
    const html = renderMd('[[Waterdeep]] and [a real link](/timeline)', INDEX);
    expect(html).toContain('data-xlink="location:1"');
    expect(html).toContain('href="/timeline"');
  });

  it('leaves [[a]](b) as a cross-link followed by literal text', () => {
    // The link rule needs `[label](url)`; `[[a]]` is consumed first, so what
    // follows is just prose.
    const html = renderMd('[[Waterdeep]](notalink)', INDEX);
    expect(html).toContain('data-xlink="location:1"');
    expect(html).toContain('(notalink)');
  });

  it('resolves without the accent', () => {
    expect(renderMd('[[thea]]', INDEX)).toContain('data-xlink="location:3"');
  });

  it('honours a kind prefix', () => {
    expect(renderMd('[[npc:Borgun]]', INDEX)).toContain('data-xlink="npc:10"');
  });

  it('handles several on one line', () => {
    const html = renderMd('[[Waterdeep]] then [[npc:Borgun]] then [[Nowhere]]', INDEX);
    expect(html).toContain('data-xlink="location:1"');
    expect(html).toContain('data-xlink="npc:10"');
    expect(html).toContain('xlink-dead">Nowhere</span>');
  });

  it('leaves an empty token alone rather than emitting an empty link', () => {
    expect(renderMd('[[]]', INDEX)).toContain('[[]]');
  });

  it('does not match across a newline', () => {
    const html = renderMd('[[Water\ndeep]]', INDEX);
    expect(html).not.toContain('data-xlink');
  });

  it('still bolds and italicises around a link', () => {
    const html = renderMd('**bold** [[Waterdeep]] *em*', INDEX);
    expect(html).toContain('<strong');
    expect(html).toContain('<em>');
    expect(html).toContain('data-xlink');
  });
});

describe('renderMd — tables', () => {
  const T = '| Item | Cost |\n|------|-----:|\n| Rope | 1 gp |\n| Torch | 1 cp |';

  it('renders a pipe table with a header and body rows', () => {
    const out = renderMd(T);
    expect(out).toContain('<table');
    expect(out.match(/<th /g)).toHaveLength(2);
    expect(out.match(/<tr>/g)).toHaveLength(3);
    expect(out).toContain('>Rope</td>');
  });

  it('aligns columns from the separator, with classes from a fixed set', () => {
    const out = renderMd('| a | b | c |\n|:--|:-:|--:|\n| 1 | 2 | 3 |');
    expect(out).toMatch(/text-center">2</);
    expect(out).toMatch(/text-right">3</);
    expect(out).not.toMatch(/style=/);
  });

  it('is not wrapped in a paragraph, and leaves no empty ones around it', () => {
    const out = renderMd(`Before.\n\n${T}\n\nAfter.`);
    expect(out).not.toMatch(/<p[^>]*>\s*<div class="md-table/);
    expect(out).not.toMatch(/<p class="mb-2">\s*<\/p>/);
    expect(out).toMatch(/^<p class="mb-2">Before\.<\/p><div class="md-table/);
    expect(out).toMatch(/<\/div><p class="mb-2">After\.<\/p>$/);
  });

  it('keeps a [[Name|label]] link in one cell — its pipe is not a column', () => {
    const links = buildIndex({ npcs: [{ id: 7, name: 'Selka' }] });
    const out = renderMd('| Who | Where |\n|---|---|\n| [[Selka|the mage]] | Oakridge |', links);
    expect(out.match(/<td /g)).toHaveLength(2);
    expect(out).toContain('data-xlink="npc:7"');
    expect(out).toContain('>the mage</a>');
  });

  it('reads \\| as a literal pipe inside a cell', () => {
    const out = renderMd('| a | b |\n|---|---|\n| x \\| y | z |');
    expect(out.match(/<td /g)).toHaveLength(2);
    expect(out).toContain('>x | y</td>');
  });

  it('formats cells like running text', () => {
    const out = renderMd('| a |\n|---|\n| **bold** and [site](https://example.com) |');
    expect(out).toContain('<strong');
    expect(out).toContain('href="https://example.com"');
  });

  it('pads a short row and drops extra cells, to the header width', () => {
    const out = renderMd('| a | b |\n|---|---|\n| 1 |\n| 1 | 2 | 3 |');
    expect(out.match(/<td /g)).toHaveLength(4);
    expect(out).not.toContain('>3</td>');
  });

  it('is not a table without a matching separator', () => {
    expect(renderMd('| a | b |\n| c | d |')).not.toContain('<table');
    expect(renderMd('| a | b |\n|---|')).not.toContain('<table');
    expect(renderMd('a - b | c')).not.toContain('<table');
  });

  it('escapes markup in cells like everywhere else', () => {
    const out = renderMd('| a |\n|---|\n| <img src=x onerror=alert(1)> |');
    expect(out).not.toContain('<img');
    expect(out).toContain('&lt;img');
  });

  it('cannot be forged with the placeholder characters', () => {
    const out = renderMd('0 text');
    expect(out).not.toContain('<table');
    expect(out).not.toMatch(/[]/);
  });

  it('renders two tables in one note, each in its place', () => {
    const out = renderMd(`${T}\n\nBetween.\n\n${T}`);
    expect(out.match(/<table/g)).toHaveLength(2);
    expect(out).toMatch(/<\/div><p class="mb-2">Between\.<\/p><div class="md-table/);
  });
});

describe('renderMd — tables on paper', () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const read = (p) => readFileSync(path.resolve(here, p), 'utf8');

  it('both print documents style the table, since Tailwind is inert there', () => {
    for (const f of ['../../pages/Diary/printNotes.js', '../../pages/Diary/printBook.js']) {
      const src = read(f);
      expect(src, f).toMatch(/\.body \.md-table \{ overflow: visible/);
      expect(src, f).toMatch(/\.body th, \.body td \{ border:/);
      expect(src, f).toMatch(/\.body \.text-right \{ text-align: right; \}/);
      expect(src, f).toMatch(/\.body tr \{ break-inside: avoid/);
    }
  });

  it('printing from the app does not clip a wide table', () => {
    expect(read('../../styles/globals.css')).toMatch(/@media print \{\n {2}\.md-table \{ overflow: visible !important; \}/);
  });
});
