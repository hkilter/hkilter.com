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
- `src/styles/global.css` holds the look, which follows the @editorial_parchment design system (v1.1.0): a parchment canvas, deep indigo ink and rust accents, Charter for headings (Georgia where Charter is not installed), Inter for text and JetBrains Mono for dates and labels, 1px hairlines and no shadows. Pages are a hero followed by numbered 3/9 sections, with the title and index in the left rail. Readers can switch between the Parchment, Linen and Night Ink themes in the header; Night Ink also follows the system's dark setting. `src/components/Hero.astro` draws each page's title, lead and pills, `Contents.astro` the contents list, which marks the section being read, and `PostList.astro` the list of writing with its language and topic filters. `src/lib/remark-heading-levels.mjs` starts each post's headings at h2 under the page title, without changing their text.
- Design checks: run `npx impeccable detect dist` after a build. Its notes on the cream background, the 2px accent edge of quotes, Inter and 11px labels describe choices the design system makes on purpose.
- `notion-export/posts/` keeps the raw Notion export the posts were made from.

## Bringing posts over from Notion again

`npm run import:notion` turns the files in `notion-export/posts/` into `src/content/posts/`. It overwrites the posts it writes, so edit the Markdown in `src/content/posts/` only once you stop importing.

Images could not be downloaded from Notion. A figure the converter could not find shows as a dashed box with its file name. To add one, save the image as `public/images/posts/<notion page id>/<first 8 characters of the block id>-<file name>` and run the import again; the dashed box becomes the picture.

## Publishing

`.github/workflows/deploy.yml` builds the site and publishes it to GitHub Pages on every push to `main`. Before the first deploy:

1. In the repository's Settings, Pages, set the source to GitHub Actions.
2. Point the domain at GitHub Pages: `A` records for `hkilter.com` to 185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153, and a `CNAME` record for `www` to `hkilter.github.io`.
3. `public/CNAME` already holds `hkilter.com`. Once the certificate is issued, tick Enforce HTTPS.
