import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { existsSync } from 'node:fs';

// When the build has fetched the posts from Notion (scripts/fetch-notion.mjs),
// they are in src/content/notion/; otherwise the Markdown in src/content/posts/ is used.
const fromNotion = existsSync('./src/content/notion/.source');

const posts = defineCollection({
  loader: glob({ pattern: '*.md', base: fromNotion ? './src/content/notion' : './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    lang: z.enum(['en', 'tr', 'fr']).default('en'),
    description: z.string().default(''),
    words: z.number().default(0),
    notion: z.string().optional(),
    math: z.boolean().default(false),
    keep: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
