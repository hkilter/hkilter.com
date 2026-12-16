// Turns Notion API blocks into the Markdown (with a little HTML) that the
// site's posts are written in. Kept free of network code so it can be tested
// with fixtures: the caller passes `children(blockId)` to list a block's
// children and `asset(url, block, kind)` to save a Notion file locally.
import katex from 'katex';

// ---------- text helpers ----------

const escHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Backslash-escape the characters Markdown (and remark-math) would read as markup.
const escMd = (s) => s.replace(/([\\`*_[\]<>$~|])/g, '\\$1');

const sameStyle = (a, b) =>
  a.type === 'text' && b.type === 'text' &&
  (a.href ?? null) === (b.href ?? null) &&
  JSON.stringify(a.annotations) === JSON.stringify(b.annotations);

// Notion often splits one run of text into several items with the same style.
function merge(rich = []) {
  const out = [];
  for (const r of rich) {
    const last = out[out.length - 1];
    if (last && sameStyle(last, r)) {
      out[out.length - 1] = { ...last, plain_text: last.plain_text + r.plain_text };
    } else out.push({ ...r });
  }
  return out;
}

export const plainText = (rich = []) => rich.map((r) => r.plain_text).join('');

// Wrap `s` in Markdown markers, keeping outer spaces outside them
// (CommonMark ignores emphasis that starts or ends with a space).
function wrap(s, open, close = open) {
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m[2]) return s;
  return `${m[1]}${open}${m[2]}${close}${m[3]}`;
}

function codeSpan(s) {
  const ticks = s.includes('`') ? '``' : '`';
  const pad = s.startsWith('`') || s.endsWith('`') ? ' ' : '';
  return `${ticks}${pad}${s}${pad}${ticks}`;
}

export function makeRenderer({ children, asset, linkFor = () => null, warn = () => {} }) {
  const state = { math: false };

  function mentionText(r) {
    const m = r.mention ?? {};
    if (m.type === 'page') {
      const href = linkFor(m.page.id);
      return { text: r.plain_text, href };
    }
    if (m.type === 'link_preview' || m.type === 'link_mention') {
      const url = m.link_preview?.url ?? m.link_mention?.href ?? r.href;
      return { text: r.plain_text, href: url };
    }
    return { text: r.plain_text, href: null };
  }

  // Rich text as Markdown, for paragraphs, lists, quotes and headings.
  function md(rich, { noBold = false } = {}) {
    return merge(rich)
      .map((r) => {
        if (r.type === 'equation') {
          state.math = true;
          return `$${r.equation.expression.trim()}$`;
        }
        let text = r.plain_text;
        let href = r.href ?? null;
        if (r.type === 'mention') ({ text, href } = mentionText(r));
        const a = r.annotations ?? {};
        let s = a.code ? codeSpan(text) : escMd(text);
        if (!a.code) {
          if (a.bold && !noBold) s = wrap(s, '**');
          if (a.italic) s = wrap(s, '*');
          if (a.strikethrough) s = wrap(s, '~~');
        }
        if (href) s = `[${s}](${linkHref(href)})`;
        return s;
      })
      .join('')
      .replace(/\n/g, '<br>\n');
  }

  // Rich text as HTML, for places where Markdown is not parsed
  // (table cells, captions, toggle summaries). Equations are typeset here.
  function html(rich, { noBold = false } = {}) {
    return merge(rich)
      .map((r) => {
        if (r.type === 'equation') {
          state.math = true;
          return katex.renderToString(r.equation.expression, { throwOnError: false, strict: false });
        }
        let text = r.plain_text;
        let href = r.href ?? null;
        if (r.type === 'mention') ({ text, href } = mentionText(r));
        const a = r.annotations ?? {};
        let s = escHtml(text).replace(/\n/g, '<br>');
        if (a.code) s = `<code>${s}</code>`;
        if (a.bold && !noBold) s = `<strong>${s}</strong>`;
        if (a.italic) s = `<em>${s}</em>`;
        if (a.strikethrough) s = `<s>${s}</s>`;
        if (href) s = `<a href="${escHtml(linkHref(href))}">${s}</a>`;
        return s;
      })
      .join('');
  }

  // Links to other Notion pages that are posts go to the post on this site.
  function linkHref(href) {
    const m = href.match(/^(?:https?:\/\/(?:[\w-]+\.)?notion\.(?:so|site|com)\/.*?|\/)([0-9a-f]{32})(?:[?#].*)?$/i);
    if (m) return linkFor(m[1]) ?? href;
    return href;
  }

  // A paragraph whose text begins like a Markdown block (heading, list, quote)
  // gets its first marker escaped.
  function guardStart(s) {
    if (/^(#{1,6}(\s|$)|[+-](\s|$)|=+\s*$)/.test(s)) return '\\' + s;
    return s.replace(/^(\d+)([.)])(\s|$)/, '$1\\$2$3');
  }

  const indent = (s, n) => s.split('\n').map((l) => (l ? ' '.repeat(n) + l : l)).join('\n');

  async function kids(block) {
    return block.has_children ? await render(await children(block.id)) : '';
  }

  async function figure(block, kind) {
    const data = block[kind];
    const caption = html(data.caption ?? []);
    const alt = escHtml(plainText(data.caption ?? []));
    let src = data.type === 'external' ? data.external.url : data.file?.url;
    if (!src) return '';
    if (data.type === 'file') src = await asset(src, block, 'image');
    if (!src) return '';
    return `<figure><img src="${escHtml(src)}" alt="${alt}" loading="lazy" decoding="async" />${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;
  }

  async function fileLink(block, kind) {
    const data = block[kind];
    const name = data.name || (data.type === 'external' ? data.external.url : 'file');
    let href = data.type === 'external' ? data.external.url : data.file?.url;
    if (!href) return '';
    if (data.type === 'file') href = await asset(href, block, 'file');
    if (!href) return '';
    const caption = html(data.caption ?? []);
    return `<p class="embed"><a href="${escHtml(href)}">${caption || escHtml(name)}</a></p>`;
  }

  const codeLang = {
    'plain text': 'text', 'c++': 'cpp', 'c#': 'csharp', shell: 'sh', 'f#': 'fsharp',
    'objective-c': 'objc', 'vb.net': 'vb', 'java/c/c++/c#': 'text', markup: 'html',
  };

  async function one(block) {
    const t = block.type;
    const d = block[t] ?? {};
    switch (t) {
      case 'paragraph': {
        const text = md(d.rich_text);
        const more = await kids(block);
        if (!text.trim()) return more;
        return [guardStart(text), more].filter(Boolean).join('\n\n');
      }
      case 'heading_1':
      case 'heading_2':
      case 'heading_3':
      case 'heading_4': {
        const level = Number(t.slice(-1));
        if (d.is_toggleable) {
          return `<details>\n<summary>${html(d.rich_text, { noBold: true })}</summary>\n\n${await kids(block)}\n\n</details>`;
        }
        const text = md(d.rich_text, { noBold: true }).replace(/<br>\n/g, ' ');
        return text.trim() ? `${'#'.repeat(level)} ${text}` : '';
      }
      case 'bulleted_list_item':
      case 'numbered_list_item':
      case 'to_do': {
        const marker = t === 'numbered_list_item' ? '1. ' : t === 'to_do' ? `- [${d.checked ? 'x' : ' '}] ` : '- ';
        const width = t === 'numbered_list_item' ? 3 : 2;
        const text = md(d.rich_text).replace(/<br>\n/g, '<br>\n' + ' '.repeat(width));
        const more = await kids(block);
        // A nested list follows on the next line, so the outer list stays tight;
        // other nested blocks are their own paragraphs.
        const sep = /^(- |\d+\. )/.test(more) ? '\n' : '\n\n';
        return marker + (text || ' ') + (more ? sep + indent(more, width) : '');
      }
      case 'quote': {
        const body = [md(d.rich_text), await kids(block)].filter((x) => x.trim()).join('\n\n');
        return body.split('\n').map((l) => (l ? '> ' + l : '>')).join('\n');
      }
      case 'callout': {
        const icon = d.icon?.type === 'emoji' ? `<span class="callout-icon" aria-hidden="true">${d.icon.emoji}</span>` : '';
        const body = [md(d.rich_text), await kids(block)].filter((x) => x.trim()).join('\n\n');
        return `<aside class="callout">${icon}\n\n${body}\n\n</aside>`;
      }
      case 'toggle':
        return `<details>\n<summary>${html(d.rich_text)}</summary>\n\n${await kids(block)}\n\n</details>`;
      case 'code': {
        const code = plainText(d.rich_text);
        const lang = codeLang[d.language] ?? (d.language || 'text').replace(/\s+/g, '-');
        const fence = code.includes('```') ? '~~~~' : '```';
        return `${fence}${lang}\n${code}\n${fence}`;
      }
      case 'equation':
        state.math = true;
        return `$$\n${d.expression.trim()}\n$$`;
      case 'divider':
        return '---';
      case 'image':
        return figure(block, 'image');
      case 'file':
      case 'pdf':
      case 'video':
      case 'audio':
        return fileLink(block, t);
      case 'embed':
      case 'bookmark':
      case 'link_preview': {
        const url = d.url;
        if (!url) return '';
        const caption = html(d.caption ?? []);
        return `<p class="embed"><a href="${escHtml(url)}">${caption || escHtml(url.replace(/^https?:\/\//, ''))}</a></p>`;
      }
      case 'table': {
        const rows = await children(block.id);
        const body = rows
          .filter((r) => r.type === 'table_row')
          .map((r, i) => {
            const cells = r.table_row.cells.map((c, j) => {
              const head = (i === 0 && d.has_column_header) || (j === 0 && d.has_row_header);
              const tag = head ? 'th' : 'td';
              return `<${tag}>${html(c)}</${tag}>`;
            });
            return `<tr>${cells.join('')}</tr>`;
          });
        return `<table>\n${body.join('\n')}\n</table>`;
      }
      case 'column_list': {
        const cols = await children(block.id);
        const parts = [];
        for (const c of cols) parts.push(`<div class="col">\n\n${await kids(c)}\n\n</div>`);
        return `<div class="cols">\n\n${parts.join('\n\n')}\n\n</div>`;
      }
      case 'column':
        return kids(block);
      case 'link_to_page': {
        const id = d.page_id ?? d.database_id;
        const href = id && linkFor(id);
        return href ? `<p class="embed"><a href="${href}">${escHtml(href)}</a></p>` : '';
      }
      // Notion's own site navigation was kept in synced blocks, and the site
      // has its own contents list and navigation, so these are left out.
      case 'synced_block':
      case 'table_of_contents':
      case 'breadcrumb':
      case 'child_page':
      case 'child_database':
      case 'template':
        return '';
      default:
        warn(`skipped a "${t}" block (${block.id})`);
        return '';
    }
  }

  const listKind = (b) => (['bulleted_list_item', 'to_do'].includes(b.type) ? 'ul' : b.type === 'numbered_list_item' ? 'ol' : null);

  async function render(blocks) {
    let out = '';
    let prev = null;
    for (const b of blocks) {
      const s = await one(b);
      if (!s || !s.trim()) continue;
      const k = listKind(b);
      // Items of one list sit on consecutive lines, so the list stays tight.
      const sep = !out ? '' : k && k === prev ? '\n' : '\n\n';
      out += sep + s;
      prev = k;
    }
    return out;
  }

  return { render, md, html, state };
}

// ---------- helpers shared with the importer ----------

const fold = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u', é: 'e', è: 'e' };
export function slugify(title) {
  let s = title
    .replace(/[çğıİöşüâîûéè]/gi, (c) => fold[c] ?? fold[c.toLowerCase()] ?? c)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (s.length > 64) s = s.slice(0, 64).replace(/-[^-]*$/, '');
  return s || 'post';
}

export function plain(md) {
  return md
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\\([\\`*_{}[\]()#+\-.!$<>|^~])/g, '$1')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Same rule the first import used: Turkish letters in the title or opening,
// and many of them in the text.
export function guessLang(title, md) {
  return (md.match(/[ıştğ]/g) || []).length > 60 && /[ığş]/.test(title + md.slice(0, 400)) ? 'tr' : 'en';
}

// A paragraph that only sets a subtitle or a section name, such as a bold
// line or "Giriş", is not a summary of the post.
function subtitle(p) {
  if (/^(\*\*|\*|_)[^\n]+\1$/.test(p) && !/\*\*.+\*\*.+\*\*/.test(p)) return true;
  const t = plain(p);
  return t.length < 140 && !/[.!?:…)"”]$/.test(t);
}

export function describe(md) {
  const first = md
    .split('\n\n')
    .map((p) => p.trim())
    .find((p) => p && !/^(#|<|>|---|\||-|\d+\.|\$\$|```|~~~)/.test(p) && !subtitle(p)) || '';
  let d = plain(first);
  if (d.length > 180) d = d.slice(0, 177).replace(/\s+\S*$/, '') + '…';
  return d;
}

// The 32-character id in a Notion URL or id string, without dashes.
export function notionId(s = '') {
  const m = String(s).replace(/-/g, '').match(/[0-9a-f]{32}/i);
  return m ? m[0].toLowerCase() : null;
}
