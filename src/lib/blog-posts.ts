import { slugSchema } from './blog-schema';

interface PostSummary {
  id: string;
  data: { draft: boolean; pubDate: Date; slug?: string };
}
export const postSlug = (post: { id: string; data: { slug?: string } }) =>
  slugSchema.parse(post.data.slug ?? post.id);
export const postURL = (post: { id: string; data: { slug?: string } }) =>
  `/blog/${postSlug(post)}/`;

// All public consumers use this selection, including static routes, RSS and sitemap.
export function publishedPosts<T extends PostSummary>(posts: T[]): T[] {
  const published = posts.filter((post) => !post.data.draft);
  const urls = published.map(postURL);
  if (new Set(urls).size !== urls.length) throw new Error('Published blog slugs must be unique');
  return published.sort(
    (a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime() || a.id.localeCompare(b.id),
  );
}

interface TopicPost extends PostSummary {
  data: PostSummary['data'] & {
    title: string;
    seoTitle?: string;
    description: string;
    summary?: string;
    category: string;
    tags: string[];
  };
}

const fillerWords = new Set(
  'a an and are as at be before but by can do does for from get has have how if in into is it its many more most much need not of on one only or out own should so that the their them then they this to use what when where which who why will with without you your'.split(
    ' ',
  ),
);
const topicWords = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1 && !fillerWords.has(word))
    .map((word) => (word.length > 3 ? word.replace(/s$/, '') : word));

// How alike every pair of articles is, from the words they use. Rare words such as "invoice" count
// for more than common ones such as "business", and titles and tags count for more than summaries.
function topicScores(posts: TopicPost[]): number[][] {
  const counts = posts.map(({ data }) => {
    const words = new Map<string, number>();
    const add = (text: string, weight: number) => {
      for (const word of topicWords(text)) words.set(word, (words.get(word) ?? 0) + weight);
    };
    add([data.title, data.seoTitle ?? '', ...data.tags].join(' '), 3);
    add([data.description, data.summary ?? ''].join(' '), 1);
    return words;
  });
  const spread = new Map<string, number>();
  for (const words of counts)
    for (const word of words.keys()) spread.set(word, (spread.get(word) ?? 0) + 1);
  const vectors = counts.map((words) => {
    const vector = new Map(
      [...words].map(([word, count]) => [
        word,
        (1 + Math.log(count)) * Math.log(1 + posts.length / spread.get(word)!),
      ]),
    );
    const length = Math.hypot(...vector.values()) || 1;
    for (const [word, value] of vector) vector.set(word, value / length);
    return vector;
  });
  return posts.map((post, i) =>
    posts.map((other, j) => {
      let score = post.data.category === other.data.category ? 0.05 : 0;
      for (const [word, value] of vectors[i]) score += value * (vectors[j].get(word) ?? 0);
      return score;
    }),
  );
}

// Articles to suggest under each article, closest in topic first. The last place goes to an article
// that no other article would suggest, so every article is linked from at least one other.
export function relatedPosts<T extends TopicPost>(published: T[], limit = 4): Map<string, T[]> {
  const scores = topicScores(published);
  const closest = published.map((_, i) =>
    published
      .map((_, j) => j)
      .filter((j) => j !== i)
      .sort((a, b) => scores[i][b] - scores[i][a] || a - b),
  );
  const chosen = closest.map((order) => order.slice(0, Math.max(limit - 1, 0)));
  const linked = new Set(chosen.flat());
  const full = (i: number) => chosen[i].length >= limit;
  published
    .flatMap((_, target) =>
      linked.has(target)
        ? []
        : published.flatMap((_, i) =>
            i === target ? [] : [{ i, target, score: scores[i][target] }],
          ),
    )
    .sort((a, b) => b.score - a.score || a.target - b.target || a.i - b.i)
    .forEach(({ i, target }) => {
      if (linked.has(target) || full(i)) return;
      chosen[i].push(target);
      linked.add(target);
    });
  closest.forEach((order, i) => {
    const next = order.find((j) => !chosen[i].includes(j));
    if (next !== undefined && !full(i)) chosen[i].push(next);
  });
  return new Map(published.map((post, i) => [post.id, chosen[i].map((j) => published[j])]));
}

// Search results cut titles off at about 60 characters, so the brand is only added when it fits.
export const searchTitle = (title: string, brand: string) =>
  `${title} | ${brand}`.length <= 60 ? `${title} | ${brand}` : title;

export const formatPostDate = (date: Date) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
