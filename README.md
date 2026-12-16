# hkilter.com

The personal site of H. Kemal İlter, built with [Astro](https://astro.build) as a static site for GitHub Pages.

## Run it

```
npm install
npm run dev       # http://localhost:4321
npm run build     # writes dist/
npm run preview   # serves dist/
```

## What is where

- `src/content/posts/` holds Markdown copies of the writings, one file each (the site builds from Notion when it has a key; see below). The front matter gives `title`, `date`, `tags`, `lang` (`en`, `tr` or `fr`), `description` and `words`. Set `draft: true` to keep a post off the site.
- `src/pages/` holds the pages: the index of writing (home and `/writing/`), each post, Bio, Research, Teaching, RSS and 404.
- `src/data/site.ts` holds the name, the short introduction, the links and the navigation. `src/data/publications.ts` holds the lists on the Research page, and `src/data/teaching.ts` the courses, notes and readings on the Teaching page (the home page shows the current term from it).
- `src/styles/global.css` holds the look, which follows the @editorial_parchment design system (v1.1.0): a parchment canvas, deep indigo ink and rust accents, Charter for headings (Georgia where Charter is not installed), Inter for text and JetBrains Mono for dates and labels, 1px hairlines and no shadows. Pages are a hero followed by numbered 3/9 sections, with the title and index in the left rail. Readers can switch between the Parchment, Linen and Night Ink themes in the header; Night Ink also follows the system's dark setting. `src/components/Hero.astro` draws each page's title, lead and pills, `Contents.astro` the contents list, which marks the section being read, and `PostList.astro` the list of writing with its language and topic filters. `src/lib/remark-heading-levels.mjs` starts each post's headings at h2 under the page title, without changing their text.
- Design checks: run `npx impeccable detect dist` after a build. Its notes on the cream background, the 2px accent edge of quotes, Inter and 11px labels describe choices the design system makes on purpose.
- `notion-export/posts/` keeps the raw Notion export the posts were made from.

## Posts come from Notion

The posts are written in Notion, in the Posts database under Blog. Each build runs `scripts/fetch-notion.mjs` before `astro build`: it reads the database through the Notion API, turns each page into Markdown in `src/content/notion/`, and saves every image and file stored in Notion under `public/images/notion/` and `public/files/notion/`, because Notion's own links to them stop working after an hour. The built site makes no calls to Notion.

- **What is published:** a page is on the site when it has the `post` tag. If the database gets a checkbox column named `Draft`, a ticked box keeps the page off the site.
- **Title, date and tags:** from `Name`, `Published` and `Tags` (the `post` tag itself is not shown). A date column named `Date`, if added, is used instead of `Published`.
- **Optional columns:** `Slug` (the address under `/writing/`), `Language` (`en`, `tr` or `fr`; otherwise guessed from the text) and `Description` (otherwise the first paragraph).
- **Addresses:** posts that were on the site before the switch keep their addresses, listed in `src/data/notion-slugs.json`. A new post's address is made from its title when it is first built; set `Slug` to keep it fixed if the title may change.
- **Blocks:** paragraphs, headings, lists, to-dos, quotes, callouts, toggles, code, equations (inline and block, typeset with KaTeX), images, files and PDFs, bookmarks and embeds (as links), tables and columns. Synced blocks, which held the old Notion site's navigation, and tables of contents are left out.
- **Markdown posts:** `src/content/posts/` keeps the Markdown copies made at the first import. They are used when the build has no Notion key, for example on your own computer. When the posts come from Notion, only Markdown posts marked `keep: true` (today, Sentetik Ortak, which is not in the Posts database) are added to them.

Settings, in the repository on GitHub:

- Secret `NOTION_API_KEY`: the internal integration's secret. Without it the site is built from `src/content/posts/`.
- Variable `NOTION_DATABASE_ID` (optional): another Posts database. The workflow uses `12b23fddc7bf80198dadde28ae771ccc` otherwise.

If the key is set and Notion cannot be read, the build stops and the site that is live stays as it is.

Locally: `NOTION_API_KEY=... NOTION_DATABASE_ID=... npm run build`, or `npm run fetch:notion` and then `npm run dev`. `npm run test:notion` checks the converter against a fake Notion page with every block type, with no key and no network.

### The first import

`npm run import:notion` turns the raw Notion export in `notion-export/posts/` into `src/content/posts/`. It overwrites the posts it writes and is kept only as a record of how the Markdown copies were made.

## Publishing

`.github/workflows/deploy.yml` builds the site and publishes it to GitHub Pages on every push to `main`, every night at 02:00 Istanbul time (to pick up edits in Notion), and when you press Run workflow on the Actions tab. Pull requests are built but not published. GitHub pauses nightly runs in a repository with no activity for 60 days; the Actions tab then offers to turn them back on. Before the first deploy:

1. In the repository's Settings, Pages, set the source to GitHub Actions.
2. Point the domain at GitHub Pages: `A` records for `hkilter.com` to 185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153, and a `CNAME` record for `www` to `hkilter.github.io`.
3. `public/CNAME` already holds `hkilter.com`. Once the certificate is issued, tick Enforce HTTPS.
