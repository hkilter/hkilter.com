// Converts the raw Notion export in notion-export/posts/*.md into Astro
// content files in src/content/posts/. The text is carried over as written;
// only Notion's own markup is translated into Markdown or plain HTML.
//
// Usage: node scripts/convert-notion.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'notion-export/posts');
const outDir = join(root, 'src/content/posts');
const imgDir = join(root, 'public/images/posts');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const report = [];

function parseRaw(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error('no front matter');
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i + 1).trim();
    if (v.startsWith('"') && v.endsWith('"')) v = JSON.parse(v);
    else if (v.startsWith('[') && v.endsWith(']'))
      v = v.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean);
    meta[k] = v;
  }
  return { meta, body: m[2] };
}

const fold = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u', é: 'e', è: 'e' };
function slugify(title) {
  let s = title
    .replace(/[çğıİöşüâîûéè]/gi, (c) => fold[c] ?? fold[c.toLowerCase()] ?? c)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (s.length > 64) s = s.slice(0, 64).replace(/-[^-]*$/, '');
  return s;
}

function plain(md) {
  return md
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\\([\\`*_{}\[\]()#+\-.!$<>|^~])/g, '$1')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Inside raw HTML blocks Markdown is not parsed, so undo Markdown escapes
// and turn Markdown links into anchors.
function htmlInline(line) {
  return line
    .replace(/\[([^\]]+)\]\(<([^>]+)>\)/g, '<a href="$2">$1</a>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\\</g, '&lt;')
    .replace(/\\>/g, '&gt;')
    .replace(/\\([\\`*_{}\[\]()#+\-.!$|^~"'])/g, '$1');
}

function attr(tag, name) {
  const m = tag.match(new RegExp(name + '="([^"]*)"'));
  return m ? m[1] : '';
}

function convert(id, body) {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inSynced = false;
  let inTable = false;
  let inCode = false;
  let toggleOpen = 0;
  let toggleSummaryPending = false;
  const images = [];
  const notes = [];

  const hasH1 = lines.some((l) => /^# /.test(l));

  for (let raw of lines) {
    let line = raw;

    if (/^\s*```/.test(line)) {
      inCode = !inCode;
      out.push(line);
      continue;
    }
    if (inCode) {
      out.push(line);
      continue;
    }

    // Notion's site navigation, repeated on every page.
    if (/<synced-block/.test(line)) { inSynced = true; continue; }
    if (inSynced) { if (/<\/synced-block/.test(line)) inSynced = false; continue; }

    if (/^\s*<p\s*\/>\s*$/.test(line)) { out.push(''); continue; }
    if (/^\s*<p>\s*$/.test(line) || /^\s*<\/p>\s*$/.test(line)) { out.push(''); continue; }
    line = line.replace(/^(\s*)<p>(.*)<\/p>\s*$/, '$1$2');

    // Tables (raw HTML).
    if (/^\s*<table\b/.test(line)) inTable = true;
    if (inTable) {
      const done = /<\/table>/.test(line);
      out.push(htmlInline(line));
      if (done) { inTable = false; out.push(''); }
      continue;
    }

    // Toggles become <details>.
    if (/^\s*<toggle>\s*$/.test(line)) { out.push('', '<details>'); toggleOpen++; toggleSummaryPending = true; continue; }
    if (/^\s*<\/toggle>\s*$/.test(line)) { out.push('', '</details>', ''); toggleOpen--; continue; }
    if (toggleSummaryPending && line.trim()) {
      out.push(`<summary>${htmlInline(line.trim())}</summary>`, '');
      toggleSummaryPending = false;
      continue;
    }

    // Callouts.
    if (/^\s*<callout\b[^>]*>\s*$/.test(line)) {
      const icon = attr(line, 'icon');
      out.push('', `<aside class="callout">${icon ? `<span class="callout-icon" aria-hidden="true">${icon}</span>` : ''}`, '');
      continue;
    }
    if (/^\s*<\/callout>\s*$/.test(line)) { out.push('', '</aside>', ''); continue; }

    // Columns.
    if (/^\s*<columns>\s*$/.test(line)) { out.push('', '<div class="cols">', ''); continue; }
    if (/^\s*<\/columns>\s*$/.test(line)) { out.push('', '</div>', ''); continue; }
    if (/^\s*<column>\s*$/.test(line)) { out.push('', '<div class="col">', ''); continue; }
    if (/^\s*<\/column>\s*$/.test(line)) { out.push('', '</div>', ''); continue; }

    // Images.
    if (/^\s*<image\b/.test(line)) {
      const src = attr(line, 'source');
      const cap = (line.match(/>([^<]*)<\/image>/) || [])[1] || '';
      let name = '';
      if (src.startsWith('notion-file-block://')) {
        name = decodeURIComponent((src.match(/[?&]name=([^&]+)/) || [])[1] || 'image');
        const block = (src.match(/notion-file-block:\/\/([0-9a-f-]+)/) || [])[1] || '';
        const local = `${id}/${block.slice(0, 8)}-${name}`;
        images.push(local);
        if (existsSync(join(imgDir, local))) {
          out.push('', `<figure><img src="/images/posts/${local}" alt="${cap || ''}" loading="lazy" decoding="async" />${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`, '');
        } else {
          notes.push(`missing image ${local}`);
          out.push('', `<figure class="figure-missing" data-file="${name}"><span>Figure: ${name}</span>${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`, '');
        }
      } else if (src) {
        out.push('', `<figure><img src="${src}" alt="${cap}" loading="lazy" decoding="async" />${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`, '');
      }
      continue;
    }

    // Embeds, files and PDFs.
    if (/^\s*<(embed|file|pdf|bookmark)\b/.test(line)) {
      const src = attr(line, 'source');
      if (/^https?:/.test(src)) {
        out.push('', `<p class="embed"><a href="${src}">${src.replace(/^https?:\/\//, '')}</a></p>`, '');
      } else {
        const name = decodeURIComponent((src.match(/[?&]name=([^&]+)/) || [])[1] || 'file');
        notes.push(`attachment not copied: ${name}`);
      }
      continue;
    }

    // Colours.
    line = line
      .replace(/<span color="gray">/g, '<span class="muted">')
      .replace(/<span color="[a-z_]+">/g, '<span class="hl">');

    // Headings: Notion bolds them; the type does that already.
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      let level = h[1].length + (hasH1 ? 1 : 0);
      if (level > 6) level = 6;
      let text = h[2].replace(/<\/?b>/g, '');
      line = '#'.repeat(level) + ' ' + text;
    }

    out.push(line);
  }

  return {
    md: out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n',
    images,
    notes,
  };
}

const files = readdirSync(srcDir).filter((f) => f.endsWith('.md'));
const used = new Set();
const index = [];
for (const f of files) {
  const id = f.replace(/\.md$/, '');
  const { meta, body } = parseRaw(readFileSync(join(srcDir, f), 'utf8'));
  const { md, images, notes } = convert(id, body);
  let slug = slugify(meta.title);
  while (used.has(slug)) slug += '-2';
  used.add(slug);

  const turkish = (md.match(/[ıştğ]/g) || []).length > 60 && /[ığş]/.test(meta.title + md.slice(0, 400));
  const firstPara = md.split('\n\n').map((p) => p.trim()).find((p) => p && !/^(#|<|>|---|\||-|\d+\.)/.test(p)) || '';
  let description = plain(firstPara);
  if (description.length > 180) description = description.slice(0, 177).replace(/\s+\S*$/, '') + '…';
  const tags = (meta.tags || []).filter((t) => t !== 'post');
  const words = plain(md).split(' ').length;

  const fm = [
    '---',
    `title: ${JSON.stringify(meta.title)}`,
    `date: ${meta.published}`,
    meta.last_edited ? `updated: ${meta.last_edited}` : null,
    `tags: ${JSON.stringify(tags)}`,
    `lang: ${turkish ? 'tr' : 'en'}`,
    `description: ${JSON.stringify(description)}`,
    `words: ${words}`,
    `notion: ${JSON.stringify(meta.notion_url)}`,
    '---',
    '',
  ].filter((x) => x !== null).join('\n');
  writeFileSync(join(outDir, `${slug}.md`), fm + md);
  index.push({ slug, title: meta.title, images: images.length, notes });
}

for (const p of index.sort((a, b) => a.slug.localeCompare(b.slug))) {
  const flag = p.notes.length ? `  [${p.notes.length} note(s): ${[...new Set(p.notes.map((n) => n.split(' ').slice(0, 2).join(' ')))].join(', ')}]` : '';
  console.log(`${p.slug}${flag}`);
}
console.log(`\n${index.length} posts written to src/content/posts`);
