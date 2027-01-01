import { indexablePaths } from '../content/seo';
import { getPublishedPosts } from '../lib/blog';
import { postURL } from '../lib/blog-posts';
import { getActiveJobs } from '../lib/jobs';
import { jobURL } from '../lib/job-posts';
import { sitemapXML } from '../lib/sitemap';

export async function GET() {
  const posts = await getPublishedPosts();
  return new Response(
    sitemapXML([
      ...indexablePaths.map((path) => ({ path })),
      // The blog page changes when a new article is added to it.
      { path: '/blog/', changed: posts[0]?.data.pubDate },
      ...posts.map((post) => ({
        path: postURL(post),
        changed: post.data.updatedDate ?? post.data.pubDate,
      })),
      ...(await getActiveJobs()).map((job) => ({ path: jobURL(job) })),
    ]),
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
