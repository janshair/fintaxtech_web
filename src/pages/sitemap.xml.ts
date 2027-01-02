import { indexablePaths } from '../content/seo';
import { getPublishedPosts } from '../lib/blog';
import { postURL } from '../lib/blog-posts';
import { blogListingPages } from '../lib/blog-listing';
import { getActiveJobs } from '../lib/jobs';
import { jobURL } from '../lib/job-posts';
import { sitemapXML } from '../lib/sitemap';

export async function GET() {
  const posts = await getPublishedPosts();
  return new Response(
    sitemapXML([
      ...indexablePaths.map((path) => ({ path })),
      // Blog listing pages (all articles and each topic, twenty to a page) change when an
      // article is added to them.
      ...blogListingPages(posts).map((listing) => ({
        path: listing.path,
        changed: listing.posts[0]?.data.pubDate,
      })),
      ...posts.map((post) => ({
        path: postURL(post),
        changed: post.data.updatedDate ?? post.data.pubDate,
      })),
      ...(await getActiveJobs()).map((job) => ({ path: jobURL(job) })),
    ]),
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
