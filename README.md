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

- `src/content/posts/` holds the writings, one Markdown file each. The front matter gives `title`, `date`, `tags`, `lang` (`en`, `tr` or `fr`), `description` and `words`. Set `draft: true` to keep a post off the site.
- `src/pages/` holds the pages: the index of writing (home and `/writing/`), each post, Bio, Research, Teaching, RSS and 404.
- `src/data/site.ts` holds the name, the short introduction, the links and the navigation. `src/data/publications.ts` holds the lists on the Research page, and `src/data/teaching.ts` the courses, notes and readings on the Teaching page (the home page shows the current term from it).
- `src/styles/global.css` holds the look: warm off-white paper, Hanken Grotesk for titles and labels, Newsreader for reading, a 12-column grid with a contents list on the left and a reading column in the middle, and a dark version that follows the visitor's system setting. `src/components/PageHead.astro` draws each page's title and details, `Contents.astro` the contents list, which marks the section being read, and `PostList.astro` the list of writing with its language and topic filters. `src/lib/remark-heading-levels.mjs` starts each post's headings at h2 under the page title, without changing their text.
- Design checks: the pages were reviewed with Impeccable's detector (`npx impeccable detect dist` after a build). What it still reports is the wording of a few posts and KaTeX's own line height in formulas.
- `notion-export/posts/` keeps the raw Notion export the posts were made from.

## Bringing posts over from Notion again

`npm run import:notion` turns the files in `notion-export/posts/` into `src/content/posts/`. It overwrites the posts it writes, so edit the Markdown in `src/content/posts/` only once you stop importing.

Images could not be downloaded from Notion. A figure the converter could not find shows as a dashed box with its file name. To add one, save the image as `public/images/posts/<notion page id>/<first 8 characters of the block id>-<file name>` and run the import again; the dashed box becomes the picture.

## Publishing

`.github/workflows/deploy.yml` builds the site and publishes it to GitHub Pages on every push to `main`. Before the first deploy:

1. In the repository's Settings, Pages, set the source to GitHub Actions.
2. Point the domain at GitHub Pages: `A` records for `hkilter.com` to 185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153, and a `CNAME` record for `www` to `hkilter.github.io`.
3. `public/CNAME` already holds `hkilter.com`. Once the certificate is issued, tick Enforce HTTPS.
