// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkHeadingLevels from './src/lib/remark-heading-levels.mjs';

export default defineConfig({
  site: 'https://hkilter.com',
  output: 'static',
  build: { assets: 'assets' },
  trailingSlash: 'ignore',
  integrations: [sitemap()],
  markdown: {
    remarkPlugins: [remarkMath, remarkHeadingLevels],
    rehypePlugins: [[rehypeKatex, { strict: false, throwOnError: false }]],
    shikiConfig: { theme: 'github-light' },
  },
});
