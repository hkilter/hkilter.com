// Runs the Notion fetch against a fake Notion API with one post of every
// block type, checks the Markdown it writes, then turns that Markdown into
// HTML the way scripts/build.mjs does and checks the HTML. No network, no key.
//
//   npm test                                 check, then remove what it wrote
//   node scripts/notion/test.mjs --keep      leave the output in .cache/ to look at
import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchNotion, NOTION_OUT } from './fetch.mjs';
import { fill, readPost, renderPost } from '../build.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const keep = process.argv.includes('--keep');

const rt = (plain_text, annotations = {}, href = null) => ({
  type: 'text', plain_text, href, text: { content: plain_text, link: href ? { url: href } : null },
  annotations: { bold: false, italic: false, strikethrough: false, underline: false, code: false, color: 'default', ...annotations },
});
const eq = (expression) => ({ type: 'equation', plain_text: expression, href: null, equation: { expression }, annotations: {} });
const mention = (id, plain_text) => ({ type: 'mention', plain_text, href: `https://www.notion.so/${id}`, mention: { type: 'page', page: { id } }, annotations: {} });

let n = 0;
const block = (type, data, kids) => ({ object: 'block', id: `21323fdd-c7bf-80aa-bb00-${String(++n).padStart(12, '0')}`, type, has_children: !!kids, [type]: data, _kids: kids });

const BELL = '21123fdd-c7bf-80da-b5a7-e8f265b78f0e';
const NEW = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const DRAFT = 'bbbbbbbb-bbbb-cccc-dddd-eeeeeeeeeeee';
const NOTAG = 'cccccccc-bbbb-cccc-dddd-eeeeeeeeeeee';

const page = (id, title, tags, extra = {}) => ({
  object: 'page', id, url: `https://www.notion.so/${id.replace(/-/g, '')}`,
  created_time: '2026-12-01T10:00:00.000Z', last_edited_time: '2026-12-15T10:00:00.000Z',
  properties: {
    Name: { type: 'title', title: [rt(title, { bold: true })] },
    Tags: { type: 'multi_select', multi_select: tags.map((name) => ({ name })) },
    Published: { type: 'created_time', created_time: '2026-12-01T10:00:00.000Z' },
    ...extra,
  },
});

const pages = {
  [BELL]: [
    block('paragraph', { rich_text: [rt('Short body for the bell curve.')] }),
    // Two images with the same file name, made in the same minute, as in the Tufte posts.
    block('image', { type: 'file', file: { url: 'https://prod-files-secure.s3.us-west-2.amazonaws.com/a/b/image.png' }, caption: [] }),
    block('image', { type: 'file', file: { url: 'https://prod-files-secure.s3.us-west-2.amazonaws.com/c/d/image.png' }, caption: [] }),
  ],
  [NEW]: [
    block('synced_block', { synced_from: null }, [block('paragraph', { rich_text: [rt('Site navigation that must not appear')] })]),
    block('heading_1', { rich_text: [rt('A new post', { bold: true })], is_toggleable: false }),
    block('paragraph', { rich_text: [rt('Opening with '), rt('bold', { bold: true }), rt(' and '), rt('italic ', { italic: true }), rt('text, a price of $5, a_b*c and an equation '), eq('e^{i\\pi}+1=0'), rt('.')] }),
    block('paragraph', { rich_text: [rt('# not a heading')] }),
    block('paragraph', { rich_text: [rt('See '), mention(BELL, 'Understanding the Bell Curve'), rt(' and '), rt('the docs', {}, 'https://example.org/docs'), rt(' and '), rt('the bell curve again', {}, '/21123fddc7bf80dab5a7e8f265b78f0e')] }),
    block('bulleted_list_item', { rich_text: [rt('first')] }, [block('bulleted_list_item', { rich_text: [rt('nested')] })]),
    block('bulleted_list_item', { rich_text: [rt('second')] }),
    block('numbered_list_item', { rich_text: [rt('one')] }),
    block('numbered_list_item', { rich_text: [rt('two')] }),
    block('to_do', { rich_text: [rt('done item')], checked: true }),
    block('quote', { rich_text: [rt('A quote')] }),
    block('callout', { rich_text: [rt('Callout text')], icon: { type: 'emoji', emoji: '💡' } }),
    block('toggle', { rich_text: [rt('More')] }, [block('paragraph', { rich_text: [rt('Hidden text')] })]),
    block('equation', { expression: '\\int_0^1 x\\,dx = \\tfrac12' }),
    block('code', { rich_text: [rt('const x = 1 * 2;')], language: 'javascript', caption: [] }),
    block('divider', {}),
    block('image', { type: 'file', file: { url: 'https://prod-files-secure.s3.us-west-2.amazonaws.com/x/y/fig1%20plot.png?X-Amz-Expires=3600' }, caption: [rt('Figure 1. A plot')] }),
    block('image', { type: 'external', external: { url: 'https://example.org/pic.jpg' }, caption: [] }),
    block('pdf', { type: 'file', file: { url: 'https://prod-files-secure.s3.us-west-2.amazonaws.com/x/y/slides.pdf?sig=1' }, caption: [], name: 'slides.pdf' }),
    block('bookmark', { url: 'https://example.org/article', caption: [] }),
    block('table', { table_width: 2, has_column_header: true, has_row_header: false }, [
      block('table_row', { cells: [[rt('Term')], [rt('Value')]] }),
      block('table_row', { cells: [[rt('Mean <μ>')], [eq('\\mu = 0')]] }),
    ]),
    block('column_list', {}, [
      block('column', {}, [block('paragraph', { rich_text: [rt('Left')] })]),
      block('column', {}, [block('paragraph', { rich_text: [rt('Right')] })]),
    ]),
    block('table_of_contents', {}),
    block('unsupported', {}),
  ],
};

const all = {};
const index = (bs) => bs.forEach((b) => { all[b.id] = b._kids ?? []; if (b._kids) index(b._kids); });
Object.values(pages).forEach(index);

const client = {
  databases: { retrieve: async () => ({ data_sources: [{ id: 'ds-1' }] }) },
  dataSources: {
    query: async ({ data_source_id }) => {
      assert.equal(data_source_id, 'ds-1');
      return {
        has_more: false,
        results: [
          page(BELL, 'Understanding the Bell Curve', ['science', 'post']),
          page(NEW, 'Türkçe Başlık: Yeni Yazı', ['computation', 'post'], { Description: { type: 'rich_text', rich_text: [rt('A set description.')] } }),
          page(DRAFT, 'Not yet', ['post'], { Draft: { type: 'checkbox', checkbox: true } }),
          page(NOTAG, 'No tag', ['science']),
        ],
      };
    },
  },
  blocks: {
    children: {
      list: async ({ block_id }) => ({ has_more: false, results: (pages[block_id] ?? all[block_id] ?? []).map(({ _kids, ...b }) => b) }),
    },
  },
};

const downloads = [];
const download = async (url, dest) => {
  downloads.push([url, dest]);
  mkdirSync(dirname(dest), { recursive: true });
  // A real PNG/PDF is not needed for the check; write a 1x1 PNG for images.
  writeFileSync(dest, dest.endsWith('.png') ? Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64') : 'test');
};

const site = join(root, '.cache/test-site');
const { posts, warnings } = await fetchNotion({ client, databaseId: '12b23fddc7bf80198dadde28ae771ccc', download, siteDir: site });

const out = NOTION_OUT;
assert.deepEqual(posts.map((p) => p.slug).sort(), ['turkce-baslik-yeni-yazi', 'understanding-the-bell-curve']);
assert.ok(existsSync(join(out, 'understanding-the-bell-curve.md')), 'keeps the existing slug');
assert.ok(existsSync(join(out, 'sentetik-ortak-sorulariniz-ve-yanitlar.md')), 'keeps the Markdown post marked keep: true');
assert.ok(!existsSync(join(out, 'what-is-zig.md')), 'other Markdown posts are not copied');
assert.ok(existsSync(join(out, '.source')));

const md = readFileSync(join(out, 'turkce-baslik-yeni-yazi.md'), 'utf8');
const has = (s) => assert.ok(md.includes(s), `expected:\n${s}\n--- in ---\n${md}`);
const hasNot = (s) => assert.ok(!md.includes(s), `did not expect: ${s}`);
has('title: "Türkçe Başlık: Yeni Yazı"');
has('tags: ["computation"]');
has('description: "A set description."');
has('math: true');
has('notion: "https://www.notion.so/aaaaaaaabbbbccccddddeeeeeeeeeeee"');
hasNot('Site navigation');
has('# A new post');
has('Opening with **bold** and *italic* text, a price of \\$5, a\\_b\\*c and an equation $e^{i\\pi}+1=0$.');
has('\\# not a heading');
has('See [Understanding the Bell Curve](/writing/understanding-the-bell-curve/) and [the docs](https://example.org/docs) and [the bell curve again](/writing/understanding-the-bell-curve/)');
has('- first\n  - nested\n- second');
has('1. one\n1. two');
has('- [x] done item');
has('> A quote');
has('<aside class="callout"><span class="callout-icon" aria-hidden="true">💡</span>\n\nCallout text\n\n</aside>');
has('<details>\n<summary>More</summary>\n\nHidden text\n\n</details>');
has('$$\n\\int_0^1 x\\,dx = \\tfrac12\n$$');
has('```javascript\nconst x = 1 * 2;\n```');
has('<figure><img src="/images/notion/aaaaaaaabbbbccccddddeeeeeeeeeeee/');
has('-fig1-plot.png" alt="Figure 1. A plot"');
has('<figcaption>Figure 1. A plot</figcaption>');
has('<img src="https://example.org/pic.jpg"');
has('<a href="/files/notion/aaaaaaaabbbbccccddddeeeeeeeeeeee/');
has('<th>Term</th><th>Value</th>');
has('<td>Mean &lt;μ&gt;</td><td><span class="katex">');
has('<div class="cols">');
hasNot('prod-files-secure');
assert.equal(downloads.length, 4);
assert.equal(new Set(downloads.map(([, d]) => d)).size, 4, 'every file gets its own name');
assert.ok(warnings.some((w) => w.includes('"unsupported"')));

const bell = readFileSync(join(out, 'understanding-the-bell-curve.md'), 'utf8');
assert.ok(bell.includes('lang: "en"') && bell.includes('tags: ["science"]') && !bell.includes('math:'));

assert.ok(downloads.every(([, d]) => d.startsWith(site)), 'files are saved into the built site');
console.log('\nNotion fetch test passed.');

// The same post as HTML.
const r = renderPost(readPost(join(out, 'turkce-baslik-yeni-yazi.md')).body, { lang: 'tr' });
const html = r.subtitle + r.lead + r.body;
const in_ = (s) => assert.ok(html.includes(s), `expected in HTML:\n${s}\n--- in ---\n${html}`);
assert.equal(r.subtitle, 'A new post', 'the opening heading is the subtitle');
in_('Opening with <strong>bold</strong> and <em>italic</em> text, a price of $5, a_b*c and an equation <span class="katex">');
in_('<p># not a heading</p>');
in_('<a href="/writing/understanding-the-bell-curve/">Understanding the Bell Curve</a>');
in_('<ul>\n<li>first<ul>\n<li>nested</li>');
in_('<li><input checked="" disabled="" type="checkbox"> done item</li>');
in_('<blockquote>\n<p>A quote</p>');
in_('<aside class="callout"><span class="callout-icon" aria-hidden="true">💡</span>');
in_('<details>\n<summary>More</summary>');
in_('<div class="math-block"><span class="katex-display">');
in_('<pre><code class="language-javascript">const x = 1 * 2;\n</code></pre>');
in_('<figcaption>Figure 1. A plot</figcaption>');
in_('<div class="table-wrapper"><table>');
in_('<div class="cols">');
assert.ok(!html.includes('katex-error'), 'every formula is read');

// Quotes, dashes and headings.
const t = renderPost('Intro "quoted" -- it\'s fine...\n\n# One\n\ntext\n\n## Sub\n\n# Two\n\nmore\n\n# References\n\n- A. (2020).\n');
assert.ok(t.lead.includes('Intro “quoted” — it’s fine…'), t.lead);
assert.ok(t.body.includes('<section class="article-section" id="one">') && t.body.includes('<h3 id="sub">Sub</h3>'), t.body);
assert.ok(t.body.includes('<section class="article-section references" id="references">'), t.body);
assert.equal(t.sections, 3);
assert.ok(t.contents.includes('BIB.01') && t.contents.includes('SEC.02'), t.contents);
assert.ok(renderPost('`a "b"`').body.includes('<code>a &quot;b&quot;</code>'), 'code is left alone');

// Templates.
assert.equal(fill('<!-- note {{x}} -->\n{{#a}}A{{a}}{{/a}}{{^b}}no b{{/b}}', { a: 1, b: '' }, 't'), 'A1no b');
assert.throws(() => fill('{{missing}}', {}, 't'), /no value for \{\{missing\}\}/);
console.log('HTML test passed.');

if (!keep) for (const d of [out, site]) rmSync(d, { recursive: true, force: true });
