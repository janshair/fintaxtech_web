import { appIndexText } from '../lib/app-llms';
import { answersText, areasText, articlesText, optionalText, templatesText } from '../lib/llms';
import { absoluteURL } from '../lib/seo';
import { company } from '../content/site';
import summary from '../content/llms.txt?raw';
import { pricingSummaryText } from '../content/pricing';
import { listedShowcase, showcaseIndex } from '../data/showcase';
import { getPublishedPosts } from '../lib/blog';

const conceptKitsText = () =>
  [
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

export async function GET() {
  const sections: Record<string, string> = {
    COMPANY_DESCRIPTION: company.description,
    COMPANY_TAGLINE: company.tagline,
    PRICING: pricingSummaryText(),
    COMMON_QUESTIONS: answersText(),
    TEMPLATES: templatesText(),
    PUBLISHED_APPS: appIndexText(),
    CONCEPT_KITS: conceptKitsText(),
    ARTICLES: articlesText(await getPublishedPosts()),
    AREAS: areasText(),
    OPTIONAL: optionalText(),
  };
  const text = summary.replace(/{{(\w+)}}/g, (_, key: string) => {
    if (!(key in sections)) throw new Error(`Unknown llms.txt section: ${key}`);
    return sections[key];
  });
  return new Response(`${text.trimEnd()}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
