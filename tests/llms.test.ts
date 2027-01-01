import { describe, expect, it, vi } from 'vitest';
import { articlesText } from '../src/lib/llms';
import { GET } from '../src/pages/llms.txt';
import { homepageFaqs } from '../src/content/site';
import { templateCategories, templateDirectory } from '../src/content/templates';
// The article list comes from Astro's content collection, which only exists inside a build.
vi.mock('../src/lib/blog', () => ({
  getPublishedPosts: async () => [
    {
      id: 'an-article',
      data: { title: 'An article', category: 'AI Automation', description: 'A description.' },
    },
  ],
}));

const post = (id: string, category: string, summary?: string) => ({
  id,
  data: { title: `Title ${id}`, category, description: `Description ${id}`, summary },
});

describe('llms.txt', () => {
  it('starts with the title and summary, and ends with the optional section', async () => {
    const response = await GET();
    expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
    const text = await response.text();
    expect(text).toMatch(/^# FinTaxTech\n\n> /);
    expect(text).not.toMatch(/{{|undefined|\n{3,}/);
    const headings = [...text.matchAll(/^## (.+)$/gm)].map((match) => match[1]);
    expect(new Set(headings).size).toBe(headings.length);
    expect(headings.at(-1)).toBe('Optional');
    expect(headings.indexOf('Services')).toBeLessThan(headings.indexOf('Articles'));
    expect(headings.indexOf('Articles')).toBeLessThan(headings.indexOf('Areas we serve'));
  });

  it('includes the process, templates and published answers, without prices', async () => {
    const text = await (await GET()).text();
    for (const path of [
      '/how-it-works/',
      templateDirectory.route,
      ...templateCategories.map(({ route }) => route),
    ])
      expect(text).toContain(`](https://fintaxtech.co.uk${path})`);
    for (const [question, answer] of homepageFaqs) expect(text).toContain(`${question} ${answer}`);
    expect(text).not.toMatch(/[£€$]\s*\d/);
  });

  it('describes the areas once instead of repeating a sentence for each place', async () => {
    const text = await (await GET()).text();
    expect(text).not.toContain('businesses, delivered remotely by Dundee-based FinTaxTech.');
  });

  it('leaves the price out of an article answer', () => {
    const text = articlesText([
      post('cost', 'AI Automation', 'It starts from £999 + VAT. The rest depends on the scope.'),
    ]);
    expect(text).toContain('/blog/cost/): The rest depends on the scope.');
  });

  it('groups articles by service, keeps their order and never drops a new category', () => {
    const text = articlesText([
      post('new', 'Something New'),
      post('ai-1', 'AI Automation', 'Short answer.'),
      post('web', 'Website Design and Development'),
      post('ai-2', 'AI Automation'),
    ]);
    expect([...text.matchAll(/^### (.+)$/gm)].map((match) => match[1])).toEqual([
      'Website Design and Development',
      'AI Automation',
      'Something New',
    ]);
    expect(text).toContain('[Title ai-1](https://fintaxtech.co.uk/blog/ai-1/): Short answer.');
    expect(text).toContain('[Title ai-2](https://fintaxtech.co.uk/blog/ai-2/): Description ai-2');
    expect(text.indexOf('ai-1')).toBeLessThan(text.indexOf('ai-2'));
    expect(text).toContain(
      'Related service: [AI Automation](https://fintaxtech.co.uk/services/ai-automation/)',
    );
    expect(articlesText([post('seo', 'SEO and AI Search')])).toContain(
      'Related service: [SEO and AI Search](https://fintaxtech.co.uk/services/seo/)',
    );
  });
});
