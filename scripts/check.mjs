// Checks the built site in dist/ before it goes live:
//   - every link and image inside the site points at a file that exists,
//     and every #section link points at an id on its page;
//   - no {{marker}} is left over from a template;
//   - every post has a title, a summary and its stylesheet for math;
//   - the pages the old site had are all still there.
// Prints one line per post and stops the deploy (exit 1) on any problem.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(root, 'dist');
const problems = [];
const problem = (file, what) => problems.push(`${relative(DIST, file)}: ${what}`);

const files = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : [join(dir, f)]));
if (!existsSync(DIST)) {
  console.error('dist/ does not exist. Run npm run build first.');
  process.exit(1);
}
const all = files(DIST);
const html = all.filter((f) => f.endsWith('.html'));

// The pages that must exist, whatever the posts are.
for (const p of ['index.html', 'writing/index.html', 'bio/index.html', 'research/index.html', 'teaching/index.html', '404.html', 'rss.xml', 'sitemap-index.xml', 'sitemap-0.xml', 'robots.txt', 'CNAME', 'favicon.svg', 'assets/main.css', 'assets/site.js', 'katex/katex.min.css']) {
  if (!existsSync(join(DIST, p))) problems.push(`missing ${p}`);
}

const target = (url) => {
  const path = decodeURIComponent(url.split(/[?#]/)[0]);
  const file = join(DIST, path);
  if (path.endsWith('/')) return join(file, 'index.html');
  if (existsSync(file) && statSync(file).isFile()) return file;
  return existsSync(join(file, 'index.html')) ? join(file, 'index.html') : null;
};
const ids = new Map();
const idsOf = (file) => {
  if (!ids.has(file)) ids.set(file, new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  return ids.get(file);
};

const rows = [];
for (const file of html) {
  const text = readFileSync(file, 'utf8');
  const outsideCode = text.replace(/<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>/g, '');
  const left = outsideCode.match(/\{\{[#^/]?\w+\}\}/g);
  if (left) problem(file, `template marker left over: ${[...new Set(left)].join(' ')}`);
  for (const [, attr, url] of text.matchAll(/\s(href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:|data:|\/\/)/.test(url)) continue;
    if (url.startsWith('#')) {
      const id = decodeURIComponent(url.slice(1));
      if (id && !idsOf(file).has(id)) problem(file, `link to #${id}, which is not on the page`);
      continue;
    }
    if (!url.startsWith('/')) {
      problem(file, `relative ${attr} "${url}"`);
      continue;
    }
    const t = target(url);
    if (!t) problem(file, `${attr} "${url}" points at nothing`);
    else if (url.includes('#') && t.endsWith('.html')) {
      const id = decodeURIComponent(url.split('#')[1]);
      if (id && !idsOf(t).has(id)) problem(file, `link to ${url}, whose section is not on that page`);
    }
  }
  if (!/<title>[^<]+<\/title>/.test(text)) problem(file, 'no title');
  if (!/<meta name="description" content="[^"]+"/.test(text)) problem(file, 'no description');

  const rel = relative(DIST, file);
  if (rel.startsWith('writing/') && rel !== 'writing/index.html') {
    const slug = rel.split('/')[1];
    const math = /class="katex"/.test(text);
    const css = text.includes('/katex/katex.min.css');
    if (math && !css) problem(file, 'has math but not the math stylesheet');
    const summary = /<meta name="description" content="([^"]*)"/.exec(text)?.[1] ?? '';
    const title = /<h1 class="doc-title">([^<]*)</.exec(text)?.[1] ?? '';
    if (!title) problem(file, 'no h1 title');
    const errors = (text.match(/class="katex-error"/g) ?? []).length;
    if (errors) problem(file, `${errors} formula(s) KaTeX could not read`);
    const words = text.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    rows.push([
      String((text.match(/<img\s/g) ?? []).length).padStart(3),
      String((text.match(/class="katex"/g) ?? []).length).padStart(4),
      String((text.match(/class="article-section/g) ?? []).length).padStart(3),
      summary && summary !== title ? 'yes' : 'NO ',
      String(words).padStart(5),
      slug,
    ]);
  }
}

console.log(`Checked ${html.length} pages and ${all.length} files in dist/.\n`);
console.log('img math sec sum words post');
for (const r of rows.sort((a, b) => a[5].localeCompare(b[5]))) console.log(r.join(' '));
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems) console.log(`  ${p}`);
  process.exit(1);
}
console.log('\nNo problems found.');
