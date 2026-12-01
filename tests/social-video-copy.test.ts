import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { articleTags, videoCopy } from '../scripts/social-video-copy.mjs';

const post = {
  slug: 'example-article',
  url: 'https://fintaxtech.co.uk/blog/example-article/',
  title: 'An Example Article for Small Businesses',
  category: 'Website Design and Development',
  cards: [
    { heading: 'First point', text: 'First text.' },
    { heading: 'Second point', text: 'Second text.' },
    { heading: 'Third point', text: 'Third text.' },
  ],
  facebook: {
    message:
      'Is your website ready?\nOur latest guide explains what to check. Swipe through for the key points.\n\nTo read the full article, visit the FinTaxTech website and find "An Example Article for Small Businesses" in our Blog section.\n#WebsiteDesign #SmallBusiness',
  },
  instagram: {
    caption: 'Is your website ready?\nSwipe through for the essentials:\n→ First point\nFull guide: link in bio\n#WebsiteDesign #SmallBusiness #WebDevelopment #Planning #Dundee',
  },
};

describe('social copy for the music-free video', () => {
  const copy = videoCopy(post, { tags: ['Website planning'], email: 'hello@example.com', video: { seconds: 27.6, coverAt: 2.5 } });

  it('covers TikTok, YouTube Shorts and LinkedIn with the article link', () => {
    for (const heading of ['TIKTOK', 'YOUTUBE SHORTS', 'LINKEDIN', 'CONTACT DETAILS']) expect(copy).toContain(`\n${heading}\n`);
    expect(copy).toContain('Read the full guide: https://fintaxtech.co.uk/blog/example-article/');
    expect(copy).toContain('→ Second point');
    expect(copy).toContain('3. Third point');
  });

  it('drops carousel wording and the Facebook read-more line', () => {
    expect(copy).not.toMatch(/swipe/i);
    expect(copy).not.toContain('To read the full article');
    expect(copy).toContain('Our latest guide explains what to check.');
  });

  it('limits hashtags per platform and tags Shorts', () => {
    expect(copy).toContain('#WebsiteDesign #SmallBusiness #WebDevelopment #Planning\n');
    expect(copy).toContain('#WebsiteDesign #SmallBusiness #Shorts');
    expect(copy).toContain('website planning, website design and development, small business');
  });

  it('points to the thumbnail and a cover frame before the first cut', () => {
    expect(copy).toContain('example-article-thumbnail.jpg');
    expect(copy).toContain('choose 0:02');
  });

  it('keeps YouTube titles within 100 characters', () => {
    const long = videoCopy({ ...post, title: `${'Long title words '.repeat(8)}end` });
    const title = long.split('\nTitle\n')[1].split('\n')[0];
    expect(title.length).toBeLessThanOrEqual(100);
  });

  it('builds copy for every existing post file', () => {
    for (const file of readdirSync('social/posts').filter((f) => f.endsWith('.json'))) {
      const real = JSON.parse(readFileSync(`social/posts/${file}`, 'utf8'));
      const text = videoCopy(real, { tags: articleTags(readFileSync(`src/content/blog/${real.slug}.md`, 'utf8')) });
      expect(text, file).not.toMatch(/swipe/i);
      expect(text, file).toContain(real.url);
    }
  });

  it('reads frontmatter tags', () => {
    expect(articleTags("---\ntitle: 'x'\ntags: [App agencies, 'App planning']\n---\n")).toEqual(['App agencies', 'App planning']);
  });
});
