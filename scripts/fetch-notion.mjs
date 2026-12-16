// Fetches the posts from the Notion "Posts" database at build time and writes
// them as Markdown into src/content/notion/, with every Notion-hosted image and
// file saved under public/ so nothing on the live site points at Notion's
// short-lived links.
//
// Runs before `astro build` (see package.json). Without NOTION_API_KEY it does
// nothing, and the site is built from the Markdown in src/content/posts/.
//
// Environment:
//   NOTION_API_KEY      the integration's secret (ntn_...)
//   NOTION_DATABASE_ID  the Posts database: its id or its URL
//                       (NOTION_PAGE_ID is accepted as another name for it)
import { Client, APIResponseError } from '@notionhq/client';
import { createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { describe, guessLang, makeRenderer, notionId, plain, plainText, slugify } from './notion/render.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'src/content/notion');
const MD_POSTS = join(root, 'src/content/posts');
const SLUGS = join(root, 'src/data/notion-slugs.json');
const PUBLIC = join(root, 'public');
const MAX_FILE = 50 * 1024 * 1024; // GitHub Pages refuses files over 100 MB

const log = (...a) => console.log('[notion]', ...a);

export async function fetchNotion({ client, databaseId, download = downloadTo }) {
  // 1. Find the data source behind the database (Notion API 2025-09-03).
  let dataSourceId = databaseId;
  try {
    const db = await client.databases.retrieve({ database_id: databaseId });
    if (db.data_sources?.length) dataSourceId = db.data_sources[0].id;
  } catch (e) {
    if (!(e instanceof APIResponseError) || e.code !== 'object_not_found') throw e;
    // Not a database id: treat it as the data source id itself.
  }

  // 2. Every row of the database.
  const rows = [];
  let cursor;
  do {
    const res = await client.dataSources.query({ data_source_id: dataSourceId, start_cursor: cursor, page_size: 100 });
    rows.push(...res.results.filter((r) => r.object === 'page'));
    cursor = res.has_more ? res.next_cursor : undefined;
  } while (cursor);

  // 3. Which rows are posts, and their URLs. Existing posts keep the slug
  // they had when they were first imported.
  const known = existsSync(SLUGS) ? JSON.parse(readFileSync(SLUGS, 'utf8')) : {};
  const used = new Set();
  const posts = [];
  for (const page of rows) {
    const p = readProps(page);
    if (!p.publish) continue;
    let slug = p.slug || known[notionId(page.id)] || slugify(p.title);
    while (used.has(slug)) slug += '-2';
    used.add(slug);
    posts.push({ page, ...p, slug });
  }
  if (!posts.length) {
    throw new Error(
      `the Posts database answered with ${rows.length} page(s) and none is tagged "post". ` +
        'Check that the integration is connected to the database.',
    );
  }
  const slugOf = new Map(posts.map((p) => [notionId(p.page.id), p.slug]));
  const linkFor = (id) => (slugOf.has(notionId(id)) ? `/writing/${slugOf.get(notionId(id))}/` : null);

  // 4. Render each post.
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  for (const dir of ['images/notion', 'files/notion']) rmSync(join(PUBLIC, dir), { recursive: true, force: true });

  const children = async (id) => {
    const all = [];
    let c;
    do {
      const res = await client.blocks.children.list({ block_id: id, start_cursor: c, page_size: 100 });
      all.push(...res.results);
      c = res.has_more ? res.next_cursor : undefined;
    } while (c);
    return all;
  };

  const warnings = [];
  let assets = 0;
  let withMath = 0;
  for (const post of posts) {
    const pid = notionId(post.page.id);
    const asset = async (url, block, kind) => {
      const name = fileName(url, block);
      const rel = `${kind === 'image' ? 'images' : 'files'}/notion/${pid}/${block.id.replace(/-/g, '').slice(-12)}-${name}`;
      assets++;
      await download(url, join(PUBLIC, rel));
      return `/${rel}`;
    };
    const r = makeRenderer({ children, asset, linkFor, warn: (w) => warnings.push(`${post.slug}: ${w}`) });
    const body = await r.render(await children(post.page.id));
    const fm = {
      title: post.title,
      date: post.date,
      updated: post.page.last_edited_time,
      tags: post.tags,
      lang: post.lang || guessLang(post.title, body),
      description: post.description || describe(body),
      words: plain(body).split(' ').filter(Boolean).length,
      notion: post.page.url,
      ...(r.state.math ? { math: true } : {}),
    };
    if (r.state.math) withMath++;
    writeFileSync(join(OUT, `${post.slug}.md`), frontMatter(fm) + body + '\n');
    log(`${post.slug}`);
  }

  // 5. Markdown posts marked `keep: true` stay on the site beside the Notion ones.
  let kept = 0;
  if (existsSync(MD_POSTS)) {
    for (const f of readdirSync(MD_POSTS).filter((f) => f.endsWith('.md'))) {
      const text = readFileSync(join(MD_POSTS, f), 'utf8');
      if (!/^keep:\s*true\s*$/m.test(text.split('\n---')[0])) continue;
      const slug = f.replace(/\.md$/, '');
      if (used.has(slug)) {
        warnings.push(`${f}: a Notion post has the same URL, so the Markdown copy is left out`);
        continue;
      }
      writeFileSync(join(OUT, f), text);
      kept++;
    }
  }

  writeFileSync(join(OUT, '.source'), `notion ${new Date().toISOString()}\n`);
  for (const w of warnings) log('note:', w);
  log(`${posts.length} posts from Notion, ${kept} kept from Markdown, ${assets} images and files saved, ${withMath} posts with math`);
  return { posts, warnings };
}

// ---------- page properties ----------

// Property names are matched without regard to case. Only Name, Tags and
// Published exist today; the others are optional columns that can be added.
function prop(page, ...names) {
  const entries = Object.entries(page.properties ?? {});
  for (const n of names) {
    const hit = entries.find(([k]) => k.toLowerCase() === n.toLowerCase());
    if (hit) return hit[1];
  }
  return null;
}

const text = (p) => (!p ? '' : p.type === 'title' ? plainText(p.title) : p.type === 'rich_text' ? plainText(p.rich_text) : p.type === 'select' ? p.select?.name ?? '' : '');

const LANGS = { en: 'en', english: 'en', tr: 'tr', turkish: 'tr', türkçe: 'tr', turkce: 'tr', fr: 'fr', french: 'fr', français: 'fr', francais: 'fr' };

function readProps(page) {
  const titleProp = Object.values(page.properties ?? {}).find((p) => p.type === 'title');
  const title = plainText(titleProp?.title ?? []).trim() || 'Untitled';
  const tagProp = prop(page, 'Tags');
  const allTags = tagProp?.type === 'multi_select' ? tagProp.multi_select.map((t) => t.name) : [];
  const draft = prop(page, 'Draft');
  const dateProp = prop(page, 'Date');
  const published = prop(page, 'Published');
  const date =
    (dateProp?.type === 'date' && dateProp.date?.start) ||
    (published?.type === 'created_time' && published.created_time) ||
    (published?.type === 'date' && published.date?.start) ||
    page.created_time;
  return {
    title,
    date,
    // A page is on the site when it carries the "post" tag and its Draft box,
    // if the database has one, is not ticked.
    publish: allTags.some((t) => t.toLowerCase() === 'post') && !(draft?.type === 'checkbox' && draft.checkbox),
    tags: allTags.filter((t) => t.toLowerCase() !== 'post'),
    slug: text(prop(page, 'Slug')).trim() ? slugify(text(prop(page, 'Slug'))) : '',
    lang: LANGS[text(prop(page, 'Language', 'Lang')).toLowerCase()] || '',
    description: text(prop(page, 'Description')).trim(),
  };
}

function frontMatter(fm) {
  const lines = Object.entries(fm).map(([k, v]) => `${k}: ${typeof v === 'number' || typeof v === 'boolean' ? v : JSON.stringify(v)}`);
  return `---\n${lines.join('\n')}\n---\n`;
}

// ---------- files ----------

function fileName(url, block) {
  const data = block[block.type] ?? {};
  let name = data.name || decodeURIComponent(new URL(url).pathname.split('/').pop() || 'file');
  name = name.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'file';
  if (!extname(name)) name += block.type === 'image' ? '.png' : '';
  return name.slice(-80);
}

async function downloadTo(url, dest) {
  mkdirSync(dirname(dest), { recursive: true });
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const size = Number(res.headers.get('content-length') || 0);
      if (size > MAX_FILE) throw new Error(`file is ${Math.round(size / 1e6)} MB, over the 50 MB limit`);
      await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
      return;
    } catch (e) {
      lastError = e;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  throw new Error(`could not download ${dest.replace(root + '/', '')}: ${lastError.message}`);
}

// ---------- entry point ----------

if (import.meta.url === `file://${process.argv[1]}`) {
  // Astro keeps loaded posts in a cache that the deploy action restores between
  // builds. Posts read from another folder in an earlier build would then count
  // twice, so start each build with a fresh store (images stay cached).
  for (const f of ['node_modules/.astro/data-store.json', '.astro/data-store.json']) rmSync(join(root, f), { force: true });
  const key = process.env.NOTION_API_KEY || process.env.NOTION_TOKEN;
  const databaseId = notionId(process.env.NOTION_DATABASE_ID || process.env.NOTION_PAGE_ID || '');
  if (!key) {
    // No key: build from the Markdown posts, and make sure an old fetch is not used.
    rmSync(OUT, { recursive: true, force: true });
    log('NOTION_API_KEY is not set, so the posts come from src/content/posts/.');
    process.exit(0);
  }
  if (!databaseId) {
    console.error('[notion] NOTION_DATABASE_ID is missing or is not a Notion id or URL.');
    process.exit(1);
  }
  try {
    await fetchNotion({ client: new Client({ auth: key, retry: { maxRetries: 5 } }), databaseId });
  } catch (e) {
    // Fail the build, so the site that is live stays as it is.
    rmSync(OUT, { recursive: true, force: true });
    console.error(`[notion] ${e.message}`);
    process.exit(1);
  }
}
