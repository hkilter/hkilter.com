import rss from '@astrojs/rss';
import { allPosts } from '../lib/posts';

export async function GET(context) {
  const posts = await allPosts();
  return rss({
    title: 'H. Kemal İlter — writing',
    description: 'Essays and notes on AI, information systems and science.',
    site: context.site,
    items: posts.map((p) => ({
      title: p.data.title,
      pubDate: p.data.date,
      description: p.data.description,
      link: `/writing/${p.id}/`,
    })),
  });
}
