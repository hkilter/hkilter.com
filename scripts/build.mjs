// Builds hkilter.com into dist/.
//
//   1. Copies public/ (stylesheet, script, fonts, KaTeX, favicon, CNAME) as it is.
//   2. Gets the posts: from Notion when NOTION_API_KEY is set (scripts/notion/fetch.mjs),
//      otherwise from the Markdown in content/posts/.
//   3. Turns each post's Markdown into HTML and puts it into templates/post.html.
//   4. Fills the pages in pages/ ({{posts}}, {{contents}} and the counts).
//   5. Puts every page into templates/layout.html, and writes rss.xml and the sitemap.
//
// The templates are plain HTML. A {{marker}} is replaced by a value; a part between
// {{#marker}} and {{/marker}} is kept only when the marker has a value, and a part
// between {{^marker}} and {{/marker}} only when it has none. A marker with no value
// stops the build, so a typing mistake cannot reach the site.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked, Renderer } from 'marked';
import katex from 'katex';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(root, 'dist');
const SITE = 'https://hkilter.com';
const NAME = 'H. Kemal İlter';
const read = (p) => readFileSync(join(root, p), 'utf8');

// ---------- small helpers ----------

export const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
export const textOf = (html) =>
  String(html)
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) =>
      e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENTITIES[e] ?? m,
    )
    .replace(/\s+/g, ' ')
    .trim();

const pad = (n) => String(n).padStart(2, '0');

// Heading ids, made the way GitHub makes them, so earlier links to a section still work.
export function slugger() {
  const seen = new Map();
  return (text) => {
    const base = textOf(text).toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '').replace(/ /g, '-') || 'section';
    let id = base;
    if (seen.has(id)) {
      let n = seen.get(base);
      do id = `${base}-${++n}`;
      while (seen.has(id));
      seen.set(base, n);
    }
    seen.set(id, 0);
    return id;
  };
}

// ---------- templates ----------

export function fill(template, values, where) {
  let t = template.replace(/^\s*<!--[\s\S]*?-->\s*/, ''); // the note at the top of a template
  const block = /\{\{([#^])(\w+)\}\}([\s\S]*?)\{\{\/\2\}\}/g;
  for (let before = ''; before !== t; ) {
    before = t;
    t = t.replace(block, (_, kind, name, inner) => {
      if (!(name in values)) throw new Error(`${where}: no value for {{${kind}${name}}}`);
      const on = Array.isArray(values[name]) ? values[name].length > 0 : !!values[name];
      return (kind === '#') === on ? inner : '';
    });
  }
  return t.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!(name in values)) throw new Error(`${where}: no value for {{${name}}}`);
    return String(values[name] ?? '');
  });
}

// ---------- Markdown ----------

const tex = (s, displayMode) => katex.renderToString(s, { displayMode, throwOnError: false, strict: false });

// The first $ that is not written as \$.
const dollar = (src) => {
  for (let i = src.indexOf('$'); i !== -1; i = src.indexOf('$', i + 1)) if (src[i - 1] !== '\\') return i;
  return undefined;
};

const math = [
  {
    name: 'blockMath',
    level: 'block',
    start: (src) => src.match(/^ {0,3}\$\$/m)?.index,
    tokenizer(src) {
      const m = /^ {0,3}\$\$([^\n]*?)\$\$[ \t]*(?:\n+|$)/.exec(src) || /^ {0,3}\$\$[ \t]*\n([\s\S]+?)\n {0,3}\$\$[ \t]*(?:\n+|$)/.exec(src);
      if (m) return { type: 'blockMath', raw: m[0], text: m[1].trim() };
    },
    renderer: (t) => `<div class="math-block">${tex(t.text, true)}</div>\n`,
  },
  {
    name: 'inlineMath',
    level: 'inline',
    start: dollar,
    tokenizer(src) {
      const m = /^\$\$(?!\$)((?:\\.|[^\\$])+?)\$\$/.exec(src) || /^\$(?!\$)((?:\\.|[^\\$\n])+?)\$(?![0-9])/.exec(src);
      if (m && m[1].trim()) return { type: 'inlineMath', raw: m[0], text: m[1].trim(), display: m[0].startsWith('$$') };
    },
    renderer: (t) => tex(t.text, t.display),
  },
];

// Curly quotes, dashes and ellipses in running text, as the old site printed them.
function smarten(tokens) {
  let prev = ' ';
  const fix = (s) => {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      const before = i ? s[i - 1] : prev;
      const opens = /[\s(\[{\u2014\u2013-]/.test(before);
      if (c === '"') out += opens ? '“' : '”';
      else if (c === "'") out += opens ? '‘' : '’';
      else out += c;
    }
    prev = s ? s[s.length - 1] : prev;
    return out.replace(/---|--(?!-)/g, '—').replace(/\.\.\./g, '…');
  };
  const walk = (list) => {
    for (const t of list ?? []) {
      if (t.type === 'code' || t.type === 'codespan' || t.type === 'html' || t.type === 'blockMath' || t.type === 'inlineMath') {
        prev = 'x';
        continue;
      }
      if ((t.type === 'text' || t.type === 'escape') && !t.tokens) {
        if (t.type === 'text') t.text = fix(t.text);
        else prev = t.text.slice(-1);
      }
      if (t.tokens) walk(t.tokens);
      if (t.items) walk(t.items);
      if (t.header) t.header.forEach((c) => walk(c.tokens));
      if (t.rows) t.rows.forEach((r) => r.forEach((c) => walk(c.tokens)));
    }
  };
  walk(tokens);
}

function eachHeading(tokens, fn) {
  for (const t of tokens ?? []) {
    if (t.type === 'heading') fn(t);
    if (t.tokens) eachHeading(t.tokens, fn);
    if (t.items) eachHeading(t.items, fn);
  }
}

const REFERENCES = /^(references|reference list|kaynakça|kaynaklar|bibliography|works cited|sources|referanslar)$/i;

function markdown() {
  const md = new Marked({ gfm: true });
  md.use({
    extensions: math,
    renderer: {
      heading(t) {
        const inner = this.parser.parseInline(t.tokens);
        return `<h${t.depth}${t.id ? ` id="${t.id}"` : ''}>${inner}</h${t.depth}>\n`;
      },
    },
  });
  return md;
}

const inline = (md, tokens) => md.Parser.parseInline(tokens, md.defaults);

// Turns one post's Markdown into the parts of templates/post.html.
export function renderPost(body, { lang = 'en' } = {}) {
  const md = markdown();
  const tokens = md.lexer(body);
  smarten(tokens);

  // A heading or a wholly bold line that opens the post, with nothing else at its
  // level, is the post's subtitle rather than a section.
  const slug = slugger();
  let subtitle = '';
  let subtitleId = '';
  const first = tokens.findIndex((t) => t.type !== 'space');
  if (first !== -1) {
    const t = tokens[first];
    const headings = [];
    eachHeading(tokens, (h) => headings.push(h));
    if (t.type === 'heading' && !headings.some((h) => h !== t && h.depth <= t.depth)) {
      subtitle = inline(md, t.tokens);
      subtitleId = slug(subtitle);
      tokens.splice(first, 1);
    } else if (t.type === 'paragraph' && /^\s*(<b>[\s\S]+<\/b>|\*\*[\s\S]+\*\*)\s*$/.test(t.raw) && t.raw.length > 30 && t.raw.length < 240) {
      subtitle = textOf(inline(md, t.tokens));
      tokens.splice(first, 1);
    }
  }

  // A line under the subtitle is drawn by the page already.
  while (tokens[0] && (tokens[0].type === 'space' || tokens[0].type === 'hr')) tokens.shift();

  // The outline starts at h2 (the page title is the h1); levels below keep their order.
  const headings = [];
  eachHeading(tokens, (h) => headings.push(h));
  if (headings.length) {
    const shift = 2 - headings[0].depth;
    for (const h of headings) h.depth = Math.min(6, Math.max(2, h.depth + shift));
  }
  for (const h of headings) {
    h.html = inline(md, h.tokens);
    h.id = slug(h.html);
  }

  // The opening paragraphs before the first section become the lead.
  const firstH2 = tokens.findIndex((t) => t.type === 'heading' && t.depth === 2);
  let lead = [];
  if (firstH2 > 0) {
    let chars = 0;
    for (let i = 0; i < firstH2; i++) {
      const t = tokens[i];
      if (t.type === 'space') continue;
      if (t.type !== 'paragraph' || lead.length === 3 || chars + t.raw.length > 1600) break;
      chars += t.raw.length;
      lead.push(i);
    }
  }
  const leadHtml = lead.map((i) => md.parser([tokens[i]])).join('');
  const rest = tokens.filter((_, i) => !lead.includes(i));

  // Sections: each h2 with what follows it.
  const parts = [];
  let current = { heading: null, tokens: [] };
  for (const t of rest) {
    if (t.type === 'heading' && t.depth === 2) {
      parts.push(current);
      current = { heading: t, tokens: [] };
    } else current.tokens.push(t);
  }
  parts.push(current);

  let n = 0;
  const sections = [];
  const html = parts
    .map((p) => {
      const inner = md.parser(p.tokens);
      if (!p.heading) return inner;
      const num = pad(++n);
      const refs = REFERENCES.test(textOf(p.heading.html));
      sections.push({ id: p.heading.id, html: p.heading.html, ref: refs ? 'BIB' : 'SEC', num });
      return `<section class="article-section${refs ? ' references' : ''}" id="${p.heading.id}">\n<div class="section-heading"><span class="section-num">${num} //</span><h2>${p.heading.html}</h2></div>\n${inner}</section>\n`;
    })
    .join('');

  // Contents: the sections, or the h3s when the post has fewer than two sections.
  let items = sections;
  if (items.length < 2) {
    const h3 = headings.filter((h) => h.depth === 3);
    items = h3.length >= 2 ? h3.map((h, i) => ({ id: h.id, html: h.html, ref: 'SUB', num: pad(i + 1) })) : [];
  }
  let bib = 0;
  let sec = 0;
  const contents = items
    .map((s) => {
      const ref = s.ref === 'BIB' ? `BIB.${pad(++bib)}` : `${s.ref}.${pad(++sec)}`;
      return `        <li><a href="#${s.id}"><span class="index-num">${s.num}</span><span>${textOf(s.html) === '' ? s.id : esc(textOf(s.html))}</span><span class="index-dots" aria-hidden="true"></span><span class="index-ref">${ref}</span></a></li>`;
    })
    .join('\n');

  return { subtitle, subtitleId, lead: leadHtml, body: wrapTables(html), contents, sections: sections.length };
}

// Wide tables scroll inside their own box on small screens.
const wrapTables = (html) => html.replace(/<table[\s>][\s\S]*?<\/table>/g, (t) => `<div class="table-wrapper">${t}</div>`);

// ---------- posts ----------

export function readPost(file) {
  const text = readFileSync(file, 'utf8');
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) throw new Error(`${file}: no front matter`);
  const fm = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 1) continue;
    const key = line.slice(0, i).trim();
    const raw = line.slice(i + 1).trim();
    try {
      fm[key] = JSON.parse(raw);
    } catch {
      fm[key] = raw.replace(/^['"]|['"]$/g, '');
    }
  }
  return { fm, body: text.slice(m[0].length) };
}

const LANG_NAME = { en: 'English', tr: 'Türkçe', fr: 'Français' };
const LOCALE = { en: 'en-GB', tr: 'tr-TR', fr: 'fr-FR' };
const WORDS = {
  en: { min: 'min read', newer: 'Newer', older: 'Older', all: 'All writing', contents: 'Contents', more: 'More writing' },
  tr: { min: 'dakika okuma', newer: 'Daha yeni', older: 'Daha eski', all: 'Tüm yazılar', contents: 'İçindekiler', more: 'Diğer yazılar' },
  fr: { min: 'min de lecture', newer: 'Plus récent', older: 'Plus ancien', all: 'Tous les textes', contents: 'Sommaire', more: 'Autres textes' },
};
const longDate = (d, lang) => d.toLocaleDateString(LOCALE[lang] ?? 'en-GB', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const shortDate = (d, lang) => d.toLocaleDateString(LOCALE[lang] ?? 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function loadPosts(dir) {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const { fm, body } = readPost(join(dir, f));
      const lang = LANG_NAME[fm.lang] ? fm.lang : 'en';
      const r = renderPost(body, { lang });
      const words = Number(fm.words) || textOf(r.body).split(' ').length;
      return {
        slug: f.replace(/\.md$/, ''),
        title: String(fm.title || 'Untitled'),
        date: new Date(fm.date),
        tags: Array.isArray(fm.tags) ? fm.tags.map(String) : [],
        lang,
        description: String(fm.description ?? ''),
        words,
        minutes: Math.max(1, Math.round(words / 230)),
        math: !!fm.math || /class="katex/.test(r.body + r.lead),
        draft: fm.draft === true,
        ...r,
      };
    })
    .filter((p) => !p.draft)
    .sort((a, b) => b.date - a.date);
}

// ---------- lists of writing ({{posts}}) ----------

function postList(posts, itemTemplate) {
  const count = (key) => {
    const m = new Map();
    posts.forEach((p) => [].concat(key(p)).forEach((k) => m.set(k, (m.get(k) ?? 0) + 1)));
    return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  const button = (filter, label, n, on = false) =>
    `<button class="btn-mono" type="button" data-filter="${esc(filter)}" aria-pressed="${on}">${esc(label)} <span class="n">${n}</span></button>`;
  const langs = count((p) => p.lang);
  const tags = count((p) => p.tags);
  const years = [...new Set(posts.map((p) => p.date.getUTCFullYear()))].sort((a, b) => b - a);
  const item = (p) =>
    fill(
      itemTemplate,
      {
        lang: p.lang,
        tags_data: esc(p.tags.join('|')),
        date_iso: p.date.toISOString(),
        date_short: esc(shortDate(p.date, p.lang)),
        url: `/writing/${p.slug}/`,
        title: esc(p.title),
        summary: esc(p.description),
        lang_tag: p.lang === 'en' ? '' : LANG_NAME[p.lang],
        tags: esc(p.tags.join(' · ')),
        read_time: `${p.minutes} ${WORDS.en.min}`,
      },
      'templates/post-item.html',
    ).trim();
  return `<div class="post-index" data-post-list>
  <div class="filter-bar" role="group" aria-label="Filter by language">
    <span class="filter-label">Language</span>
    ${button('all', 'All', posts.length, true)}
    ${langs.length > 1 ? langs.map(([l, n]) => button(`lang:${l}`, LANG_NAME[l], n)).join('\n    ') : ''}
  </div>
  <div class="filter-bar" role="group" aria-label="Filter by topic">
    <span class="filter-label">Topic</span>
    ${tags.map(([t, n]) => button(`tag:${t}`, t, n)).join('\n    ')}
  </div>
  <p class="filter-count" aria-live="polite"></p>
${years
  .map(
    (y) => `  <div class="year-group">
    <h3 class="year-label">${y}</h3>
    <ol class="post-list">
      ${posts.filter((p) => p.date.getUTCFullYear() === y).map(item).join('\n      ')}
    </ol>
  </div>`,
  )
  .join('\n')}
</div>`;
}

// Contents for a page, made from its numbered sections.
function pageContents(html) {
  const re = /<section class="article-section[^"]*" id="([^"]+)"([^>]*)>\s*<div class="section-heading">\s*<span class="section-num">(\d+) \/\/<\/span>\s*<h2>([\s\S]*?)<\/h2>/g;
  const found = [...html.matchAll(re)];
  if (found.length < 2) return '';
  const counts = {};
  return found
    .map(([, id, attrs, num, h]) => {
      const kind = /data-ref="(\w+)"/.exec(attrs)?.[1] ?? 'SEC';
      counts[kind] = (counts[kind] ?? 0) + 1;
      return `    <li><a href="#${id}"><span class="index-num">${num}</span><span>${esc(textOf(h))}</span><span class="index-dots" aria-hidden="true"></span><span class="index-ref">${kind}.${pad(counts[kind])}</span></a></li>`;
    })
    .join('\n');
}

const countItems = (html, id) => {
  const m = new RegExp(`<section[^>]*id="${id}"[\\s\\S]*?</section>`).exec(html);
  return m ? (m[0].match(/<li[\s>]/g) ?? []).length : 0;
};

function readPage(file) {
  const text = read(file);
  const m = /^<!--\n([\s\S]*?)\n-->\n?/.exec(text);
  const meta = {};
  if (m) for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { meta, html: m ? text.slice(m[0].length) : text };
}

// ---------- the whole site ----------

function page(layout, v) {
  let html = fill(
    layout,
    {
      lang: v.lang ?? 'en',
      page_title: esc(v.title === NAME ? NAME : `${v.title} | ${NAME}`),
      title: esc(v.title),
      description: esc(v.description),
      url: SITE + v.path,
      og_type: v.ogType ?? 'website',
      math: !!v.math,
      section: v.section ?? '',
      section_url: v.sectionUrl ?? '',
      year: new Date().getUTCFullYear(),
      content: v.content,
    },
    'templates/layout.html',
  );
  // Mark the page's own entry in the main menu.
  if (v.sectionUrl) {
    html = html.replace(/(<nav class="site-nav"[\s\S]*?<\/nav>)/, (nav) =>
      nav.replace(`<a href="${v.sectionUrl}">`, `<a href="${v.sectionUrl}" aria-current="${v.path === v.sectionUrl ? 'page' : 'true'}">`),
    );
  }
  if (v.noindex) html = html.replace('</title>', '</title>\n  <meta name="robots" content="noindex" />');
  return html;
}

function write(path, html) {
  const file = join(DIST, path.endsWith('/') ? `${path}index.html` : path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

const xml = (s) => esc(s).replace(/'/g, '&apos;');

export async function build() {
  const started = Date.now();
  rmSync(DIST, { recursive: true, force: true });
  cpSync(join(root, 'public'), DIST, { recursive: true });

  // Posts: Notion when the key is set, the Markdown in content/posts otherwise.
  let source = join(root, 'content/posts');
  let from = 'Markdown in content/posts';
  if (process.env.NOTION_API_KEY || process.env.NOTION_TOKEN) {
    const { fetchNotion, NOTION_OUT } = await import('./notion/fetch.mjs');
    const { Client } = await import('@notionhq/client');
    const { notionId } = await import('./notion/render.mjs');
    const databaseId = notionId(process.env.NOTION_DATABASE_ID || process.env.NOTION_PAGE_ID || '');
    if (!databaseId) throw new Error('NOTION_DATABASE_ID is missing or is not a Notion id or URL.');
    await fetchNotion({
      client: new Client({ auth: process.env.NOTION_API_KEY || process.env.NOTION_TOKEN, retry: { maxRetries: 5 } }),
      databaseId,
      siteDir: DIST,
    });
    source = NOTION_OUT;
    from = 'Notion';
  }
  const posts = loadPosts(source);
  if (!posts.length) throw new Error(`no posts found in ${source}`);

  const layout = read('templates/layout.html');
  const postTemplate = read('templates/post.html');
  const itemTemplate = read('templates/post-item.html');
  const urls = [];

  // Each post.
  posts.forEach((p, i) => {
    const w = WORDS[p.lang] ?? WORDS.en;
    const newer = posts[i - 1];
    const older = posts[i + 1];
    const year = p.date.getUTCFullYear();
    const content = fill(
      postTemplate,
      {
        lang: p.lang,
        date_iso: p.date.toISOString(),
        date: esc(longDate(p.date, p.lang)),
        read_time: `${p.minutes} ${w.min}`,
        lang_name: LANG_NAME[p.lang],
        category: esc([...p.tags, year].join(' · ')),
        title: esc(p.title),
        subtitle: p.subtitle,
        subtitle_id: p.subtitleId || 'subtitle',
        contents_label: w.contents,
        contents: p.contents,
        lead: p.lead,
        body: p.body,
        more_label: w.more,
        newer_url: newer ? `/writing/${newer.slug}/` : '',
        newer_lang: newer?.lang ?? '',
        newer_label: w.newer,
        newer_title: esc(newer?.title ?? ''),
        older_url: older ? `/writing/${older.slug}/` : '',
        older_lang: older?.lang ?? '',
        older_label: w.older,
        older_title: esc(older?.title ?? ''),
        all_label: w.all,
      },
      `templates/post.html (${p.slug})`,
    );
    const path = `/writing/${p.slug}/`;
    write(path, page(layout, { title: p.title, description: p.description || p.title, path, lang: p.lang, ogType: 'article', math: p.math, section: 'WRITING', sectionUrl: '/writing/', content }));
    urls.push(path);
  });

  // The pages.
  const research = readPage('pages/research.html').html;
  const languages = [...new Set(posts.map((p) => p.lang))].map((l) => LANG_NAME[l]).join(', ');
  const values = {
    posts: postList(posts, itemTemplate),
    post_count: posts.length,
    latest_title: esc(posts[0].title),
    latest_url: `/writing/${posts[0].slug}/`,
    latest_date: esc(longDate(posts[0].date, 'en')),
    languages: esc(languages),
    count_publications: countItems(research, 'publications'),
    count_talks: countItems(research, 'talks'),
    year: new Date().getUTCFullYear(),
  };
  const pageFiles = readdirSync(join(root, 'pages')).filter((f) => f.endsWith('.html'));
  for (const f of pageFiles) {
    const { meta, html } = readPage(`pages/${f}`);
    const path = meta.url ?? (f === 'index.html' ? '/' : `/${f.replace(/\.html$/, '')}/`);
    let content = fill(html, { ...values, contents: '{{contents}}' }, `pages/${f}`);
    content = fill(content, { contents: pageContents(content) }, `pages/${f}`);
    const sectionUrl = meta.section ? path : '';
    write(path, page(layout, { title: meta.title ?? NAME, description: meta.description ?? '', path, lang: meta.lang, section: meta.section, sectionUrl, noindex: meta.noindex === 'true', math: /class="katex/.test(content), content }));
    if (meta.noindex !== 'true') urls.push(path);
  }

  // Feed and sitemap.
  writeFileSync(
    join(DIST, 'rss.xml'),
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(`${NAME} — writing`)}</title><description>Essays and notes on AI, information systems and science.</description><link>${SITE}/</link>` +
      posts
        .map((p) => {
          const link = `${SITE}/writing/${p.slug}/`;
          return `<item><title>${xml(p.title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><description>${xml(p.description)}</description><pubDate>${p.date.toUTCString()}</pubDate></item>`;
        })
        .join('') +
      '</channel></rss>',
  );
  const order = (u) => (u === '/' ? '0' : u.startsWith('/writing/') && u !== '/writing/' ? `2${u}` : `1${u}`);
  urls.sort((a, b) => order(a).localeCompare(order(b)));
  writeFileSync(
    join(DIST, 'sitemap-0.xml'),
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('')}</urlset>`,
  );
  writeFileSync(
    join(DIST, 'sitemap-index.xml'),
    `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${SITE}/sitemap-0.xml</loc></sitemap></sitemapindex>`,
  );

  // What was built.
  console.log(`\nBuilt ${posts.length} posts from ${from} and ${pageFiles.length} pages into dist/ in ${((Date.now() - started) / 1000).toFixed(1)} s.\n`);
  const imgs = (p) => (p.body.match(/<img\s/g) ?? []).length;
  const rows = posts.map((p) => [
    p.date.toISOString().slice(0, 10),
    p.lang,
    String(p.minutes).padStart(3),
    String(p.sections).padStart(3),
    String(imgs(p)).padStart(3),
    p.math ? 'math' : '    ',
    p.description ? 'summary' : 'NO SUMMARY',
    p.slug,
  ]);
  console.log('date        lang min sec img math summary    post');
  for (const r of rows) console.log(r.join(' '));
  return { posts, urls };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  build().catch((e) => {
    console.error(`\nBuild failed: ${e.message}`);
    process.exit(1);
  });
}
