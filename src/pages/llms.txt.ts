import { appIndexText } from '../lib/app-llms';
import { absoluteURL } from '../lib/seo';
import { company } from '../content/site';
import { publicProfiles } from '../content/social';
import summary from '../content/llms.txt?raw';
import { locations } from '../content/locations';
import { serviceLocationPages } from '../content/service-locations';
import { pricingSummaryText } from '../content/pricing';
import { listedShowcase, showcaseIndex } from '../data/showcase';
import { getPublishedPosts } from '../lib/blog';
import { postURL } from '../lib/blog-posts';

export async function GET() {
  const areas = [
    '## Areas we serve',
    '',
    'FinTaxTech is based in Dundee. These pages describe cities and regions the company serves remotely.',
    '',
    ...locations
      .filter(({ indexable }) => indexable)
      .map(({ name, canonical, description }) => `- [${name}](${canonical}): ${description}`),
    ...serviceLocationPages
      .filter(({ evidence }) => evidence?.indexingReason)
      .map(
        ({ searchTitle, path, description }) => `- [${searchTitle}](${absoluteURL(path)}): ${description}`,
      ),
  ].join('\n');

  const work = [
    showcaseIndex.llmsHeading,
    '',
    `[${showcaseIndex.concepts.title}](${absoluteURL(showcaseIndex.route)}): ${showcaseIndex.concepts.intro}`,
    '',
    ...listedShowcase.flatMap(
      (kit) =>
        kit.llms ?? [
          `- [${kit.trade}](${absoluteURL(kit.url)}): ${kit.description} Sample business: ${kit.sampleBusiness} (invented).`,
        ],
    ),
  ].join('\n');

  // Each article with its short answer, so AI tools get a clean index of what the blog covers.
  const articles = [
    '## Articles',
    '',
    ...(await getPublishedPosts()).map(
      (post) =>
        `- [${post.data.title}](${absoluteURL(postURL(post))}): ${post.data.summary ?? post.data.description}`,
    ),
  ].join('\n');

  return new Response(
    `${summary
      .replace('{{COMPANY_DESCRIPTION}}', company.description)
      .replace('{{COMPANY_TAGLINE}}', company.tagline)
      .replace(
        '{{OFFICIAL_PROFILES}}',
        publicProfiles.map(({ label, url }) => `- [${label}](${url})`).join('\n'),
      )
      .replace('{{PUBLISHED_APPS}}', appIndexText())
      .replace('{{PRICING}}', pricingSummaryText())
      .trimEnd()}\n\n${work}\n\n${areas}\n\n${articles}\n`,
    {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    },
  );
}
