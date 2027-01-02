import { seoPages } from '../content/seo';
import { locations } from '../content/locations';
import { serviceLocationPages } from '../content/service-locations';
import { company, homepageFaqs } from '../content/site';
import { publicProfiles } from '../content/social';
import { allTemplates, templateCategories, templateDirectory } from '../content/templates';
import { threeDIndustryPages } from '../content/three-d-industries';
import { motionIndustryPages } from '../content/motion-industries';
import { postURL } from './blog-posts';
import { absoluteURL } from './seo';

const link = (name: string, path: string) => `[${name}](${absoluteURL(path)})`;

/** The published homepage answers, so the two never disagree. */
export const answersText = () =>
  [
    '## Common questions',
    '',
    ...homepageFaqs.map(([question, answer]) => `- ${question} ${answer}`),
    `- Does FinTaxTech provide accounting, tax or payroll services? No. ${company.scope}`,
  ].join('\n');

export const templatesText = () =>
  [
    '## Templates and live demos',
    '',
    'FinTaxTech designs and builds websites around a business’s services, branding and enquiry process. Anyone can try a fictional demo without submitting contact details. Sample bookings, orders and payments are illustrative. The separate personalisation enquiry sends details to FinTaxTech.',
    '',
    `- ${link('All templates', templateDirectory.route)}: ${seoPages[templateDirectory.route].description}`,
    ...templateCategories.map(
      ({ title, route }) => `- ${link(`Templates: ${title}`, route)}: ${seoPages[route].description}`,
    ),
    `- ${link('3D Website Templates', '/templates/website/3d/')}: interactive live demos with business-name personalisation and sample customer journeys. Sample forms do not place orders or make bookings.`,
    '',
    `- ${link('Motion Website Templates', '/templates/website/motion/')}: Animated website design for service businesses. FinTaxTech also offers custom 3D website design, including virtual gym tours and interactive product previews.`,
    '',
    '### Fictional website demonstrations',
    '',
    ...allTemplates.map(({ route, industry, description }) =>
      `- ${link(industry, route)}: ${description}`,
    ),
    '',
    '### Websites by trade',
    '',
    ...[...threeDIndustryPages, ...motionIndustryPages].map(
      ({ title, route, intro }) => `- ${link(title, route)}: ${intro}`,
    ),
  ].join('\n');

/** Location pages share one description, so they are listed by name; service pages with local content keep theirs. */
export const areasText = () => {
  const listed = locations.filter(({ indexable }) => indexable);
  return [
    '## Areas we serve',
    '',
    'FinTaxTech is based in Dundee, Scotland. It serves these places remotely with websites, mobile apps, branding and AI automation.',
    '',
    ...[...Map.groupBy(listed, ({ country }) => country)].map(
      ([country, places]) =>
        `- ${country}: ${places.map(({ name, canonical }) => `[${name}](${canonical})`).join(', ')}`,
    ),
    '',
    '### Services by area',
    '',
    ...serviceLocationPages
      .filter(({ evidence }) => evidence?.indexingReason)
      .map(({ searchTitle, path, description }) => `- ${link(searchTitle, path)}: ${description}`),
  ].join('\n');
};

/** Prices change, so they stay on the site's own pages. This leaves out any sentence with one. */
const withoutPrices = (text: string) => text.replace(/[^.]*£\d[^.]*\.\s*/g, '');

interface ArticleSummary {
  id: string;
  data: { title: string; category: string; description: string; summary?: string; slug?: string };
}
// Blog categories in the order they are listed, with the service each one supports.
const articleServices: Record<string, string> = {
  'Website Design and Development': '/services/websites/',
  'Mobile App Development': '/services/mobile-apps/',
  'Branding and Graphic Design': '/services/branding/',
  'AI Automation': '/services/ai-automation/',
  'SEO and AI Search': '/services/seo/',
};

/** Articles with their short answers, grouped by service. A new category still gets its own group. */
export function articlesText(posts: ArticleSummary[]) {
  const categories = [...new Set([...Object.keys(articleServices), ...posts.map(({ data }) => data.category)])];
  return [
    '## Articles',
    '',
    `The ${link('FinTaxTech blog', '/blog/')} answers questions business owners ask before a project. Each entry gives the short answer.`,
    ...categories.flatMap((category) => {
      const group = posts.filter(({ data }) => data.category === category);
      if (!group.length) return [];
      const service = articleServices[category];
      return [
        '',
        `### ${category}`,
        '',
        ...(service ? [`Related service: ${link(category, service)}`, ''] : []),
        ...group.map(
          (post) =>
            `- ${link(post.data.title, postURL(post))}: ${withoutPrices(post.data.summary ?? post.data.description)}`,
        ),
      ];
    }),
  ].join('\n');
}

/** The llms.txt convention: a final "Optional" section holds links a reader can skip. */
export const optionalText = () =>
  [
    '## Optional',
    '',
    `- ${link('XML sitemap', '/sitemap.xml')}: canonical public pages and published articles.`,
    ...['/privacy/', '/terms/', '/service-payment-terms/', '/refund-cancellation/', '/accessibility/'].map(
      (path) => `- ${link(seoPages[path].title, path)}: ${seoPages[path].description}`,
    ),
    ...publicProfiles.map(({ label, url }) => `- [${label}](${url}): official profile.`),
  ].join('\n');
