import { blogCopy } from '../content/blog';

/** Articles shown on each blog listing page. */
export const blogPageSize = 20;

/** Topic filters at the top of the blog. Each matches one article category. */
export const blogTopics = [
  {
    id: 'websites',
    label: 'Websites',
    category: 'Website Design and Development',
    description:
      'Practical FinTaxTech articles on planning, designing and running a business website, from speed and content to hosting and handover.',
  },
  {
    id: 'mobile-apps',
    label: 'Mobile apps',
    category: 'Mobile App Development',
    description:
      'Practical FinTaxTech articles on planning, building and running a mobile app for your business, from requirements to launch and upkeep.',
  },
  {
    id: 'branding',
    label: 'Branding',
    category: 'Branding and Graphic Design',
    description:
      'Practical FinTaxTech articles on logos, brand guidelines and keeping your business looking consistent everywhere it appears.',
  },
  {
    id: 'ai-automation',
    label: 'AI automation',
    category: 'AI Automation',
    description:
      'Practical FinTaxTech articles on using AI and automation for business admin safely, and knowing when it is worth the cost.',
  },
  {
    id: 'seo',
    label: 'SEO and AI search',
    category: 'SEO and AI Search',
    description:
      'Practical FinTaxTech articles on being found in Google, AI search tools and answer engines, written for business owners.',
  },
] as const;
export type BlogTopic = (typeof blogTopics)[number];

interface ListedPost {
  data: { category: string };
}
export interface BlogListingPage<T> {
  path: string;
  topic?: BlogTopic;
  page: number;
  totalPages: number;
  posts: T[];
  title: string;
  heading: string;
  description: string;
}

export const listingPath = (topic: BlogTopic | undefined, page: number) =>
  (topic ? `/blog/category/${topic.id}/` : '/blog/') + (page > 1 ? `page/${page}/` : '');

/** Topics that have at least one article, in filter order. */
export const listedTopics = <T extends ListedPost>(posts: T[]) =>
  blogTopics.filter((topic) => posts.some((post) => post.data.category === topic.category));

/**
 * Every blog listing page: all articles, then each topic, split into pages of twenty.
 * Posts must already be in listing order (newest first).
 */
export function blogListingPages<T extends ListedPost>(posts: T[]): BlogListingPage<T>[] {
  const unknown = posts.filter((post) => !blogTopics.some((t) => t.category === post.data.category));
  if (unknown.length)
    throw new Error(
      `Blog categories need a topic filter in src/lib/blog-listing.ts: ${[
        ...new Set(unknown.map((post) => post.data.category)),
      ].join(', ')}`,
    );
  return [undefined, ...listedTopics(posts)].flatMap((topic) => {
    const selected = topic ? posts.filter((post) => post.data.category === topic.category) : posts;
    const totalPages = Math.max(1, Math.ceil(selected.length / blogPageSize));
    return Array.from({ length: totalPages }, (_, index) => {
      const page = index + 1;
      const pageLabel = page > 1 ? `, Page ${page}` : '';
      const baseTitle = topic ? `${topic.category} Articles` : blogCopy.seoTitle;
      const baseDescription = topic ? topic.description : blogCopy.description;
      return {
        path: listingPath(topic, page),
        topic,
        page,
        totalPages,
        posts: selected.slice(index * blogPageSize, page * blogPageSize),
        title: baseTitle + pageLabel,
        heading: topic ? `${topic.category} articles` : blogCopy.title,
        description:
          page > 1 ? `${baseDescription} Page ${page} of ${totalPages}.` : baseDescription,
      };
    });
  });
}
