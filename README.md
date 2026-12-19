# hkilter.com

The personal site of H. Kemal İlter: plain HTML and CSS templates, filled with the posts from Notion by one small Node script, and served by GitHub Pages. There is no framework. What is in `templates/` and `pages/` is the HTML the browser gets, with a few `{{markers}}` filled in.

## Run it

```
npm install
npm run build     # writes the site into dist/
npm run serve     # shows dist/ at http://localhost:4321
npm run check     # checks every link, image and formula in dist/
npm test          # checks the Notion converter and the HTML it makes, with no key and no network
```

Without a Notion key the build uses the Markdown copies in `content/posts/`. With one (`NOTION_API_KEY=... npm run build`) it uses Notion, as the live site does.

## What is where

- `templates/layout.html` is the frame of every page: the head, the top bar with the menu and the Light Paper / Dark Lab button, and the footer. `{{content}}` is where the page goes.
- `templates/post.html` is one post: the spec grid (date, reading time, language, category), the title, the contents index, the lead, the numbered sections and the newer/older links. `templates/post-item.html` is one entry in a list of writing.
- `pages/` holds the other pages as HTML: `index.html` (home), `writing.html`, `bio.html`, `research.html`, `teaching.html` and `404.html`. The note at the top of each gives its title, description, address and menu section. Edit the text there directly.
- `public/` is copied into the site as it is: `assets/main.css` (the whole look), `assets/site.js` (the theme button, the filters and the contents index that follows the reader), `assets/fonts/` (Crimson Pro and Share Tech Mono, served from the site), `katex/` (the stylesheet and fonts for formulas), the favicon, `robots.txt` and `CNAME`.
- `content/posts/` holds Markdown copies of the posts; `content/notion-slugs.json` keeps the addresses the posts had before the move to Notion.
- `scripts/build.mjs` builds the site, `scripts/check.mjs` checks it, `scripts/serve.mjs` shows it. `scripts/notion/` reads Notion: `fetch.mjs` gets the posts and their images, `render.mjs` turns Notion blocks into Markdown, `test.mjs` tests both against a fake Notion.
- `notion-export/posts/` keeps the raw Notion export the first Markdown copies were made from.

## The markers

A `{{marker}}` is replaced by a value. A part between `{{#marker}}` and `{{/marker}}` is kept only when the marker has a value, and a part between `{{^marker}}` and `{{/marker}}` only when it has none. A marker with no value stops the build, so a typing mistake never reaches the site.

In a page in `pages/`:

- `{{posts}}`: the list of writing, by year, with the language and topic filters.
- `{{contents}}`: the contents index, made from the page's numbered sections (`<section class="article-section" id="…">` with its `<h2>`). Give a section `data-ref="PUB"` to label it `PUB.01` instead of `SEC.01`.
- `{{post_count}}`, `{{languages}}`, `{{latest_url}}`, `{{latest_title}}`, `{{latest_date}}`: about the writing.
- `{{count_publications}}`, `{{count_talks}}`: the entries in those sections of the Research page.
- `{{year}}`: this year.

## How a post is turned into a page

The Markdown is turned into HTML with [marked](https://marked.js.org), and formulas with [KaTeX](https://katex.org) at build time, so readers' browsers run no math code. Then:

- A heading or a bold line that opens the post, with no other heading at its level, becomes the subtitle under the title.
- Headings start at h2 under the page title and keep their order below it; their ids are made as GitHub makes them, so links to a section keep working.
- The paragraphs before the first heading (up to three) become the lead.
- Each h2 and what follows it becomes a numbered section (`01 //`). A section called References, Kaynakça or Bibliography gets the hanging-indent reference style and is labelled `BIB` in the index.
- The contents index lists the sections when there are two or more, otherwise the h3s.
- Quotes become curly quotes, `--` a dash and `...` an ellipsis, outside code.
- Tables are put in a box that scrolls sideways on small screens.

## Posts come from Notion

The posts are written in Notion, in the Posts database under Blog. When `NOTION_API_KEY` is set, the build first runs `scripts/notion/fetch.mjs`: it reads the database through the Notion API, turns each page into Markdown in `.cache/notion/`, and saves every image and file stored in Notion into `dist/images/notion/` and `dist/files/notion/`, because Notion's own links to them stop working after an hour. The built site makes no calls to Notion.

- **What is published:** a page is on the site when it has the `post` tag. If the database gets a checkbox column named `Draft`, a ticked box keeps the page off the site.
- **Title, date and tags:** from `Name`, `Published` and `Tags` (the `post` tag itself is not shown). A date column named `Date`, if added, is used instead of `Published`.
- **Optional columns:** `Slug` (the address under `/writing/`), `Language` (`en`, `tr` or `fr`; otherwise guessed from the text) and `Description` (otherwise the first paragraph).
- **Addresses:** posts that were on the site before the switch keep their addresses, listed in `content/notion-slugs.json`. A new post's address is made from its title when it is first built; set `Slug` to keep it fixed if the title may change.
- **Blocks:** paragraphs, headings, lists, to-dos, quotes, callouts, toggles, code, equations (inline and block), images, files and PDFs, bookmarks and embeds (as links), tables and columns. Synced blocks, which held the old Notion site's navigation, and tables of contents are left out.
- **Markdown posts:** when the posts come from Notion, only Markdown posts in `content/posts/` marked `keep: true` (today, Sentetik Ortak, which is not in the Posts database, and the nineteen posts first published on Medium) are added to them.
- **Posts from Medium:** the nineteen posts from medium.com/@hkilter (2017 to 2025) are Markdown files in `content/posts/` with `keep: true` and a `medium:` line giving the original address. Their images are in `public/images/medium/`, and each post ends with a line saying when it first appeared on Medium, with a link. If one of them is later added to Notion with the same address, the Notion copy wins and the build notes it.

Settings, in the repository on GitHub:

- Secret `NOTION_API_KEY`: the internal integration's secret. Without it the site is built from `content/posts/`.
- Variable `NOTION_DATABASE_ID` (optional): another Posts database. The workflow uses `12b23fddc7bf80198dadde28ae771ccc` otherwise.

If the key is set and Notion cannot be read, the build stops and the site that is live stays as it is.

## Publishing

`.github/workflows/deploy.yml` tests, builds and checks the site, and publishes it to GitHub Pages on every push to `main`, every night at 02:00 Istanbul time (to pick up edits in Notion), and when you press Run workflow on the Actions tab. Pull requests are built and checked but not published; the check prints one line per post (images, formulas, sections, summary) in the log. GitHub pauses nightly runs in a repository with no activity for 60 days; the Actions tab then offers to turn them back on.

The domain: `A` records for `hkilter.com` to 185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153, and a `CNAME` record for `www` to `hkilter.github.io`. `public/CNAME` holds `hkilter.com`.
