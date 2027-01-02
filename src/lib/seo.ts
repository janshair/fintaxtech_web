import { motionFaqs } from '../content/motion-catalogue';
import { pricingCopy, pricingFaqs, pricingGroups } from '../content/pricing';
import { mobileAppGallery } from '../content/mobile-app-templates';
import { industryDirectory } from '../content/automation-industries';
import { brandingGallery, logoGallery } from '../content/branding-gallery';
import { locationFromPath } from '../content/locations';
import { serviceLocationFromPath, servicePages } from '../content/service-locations';
import { company, homepageFaqs, ui } from '../content/site';
import { companyPaths, seoPages } from '../content/seo';
import { publicProfiles } from '../content/social';
import { services, customSoftwareService } from '../content/services';
import { blogCopy } from '../content/blog';
import { metoni } from '../content/metoni';
import { safos } from '../content/safos';
import { careersCopy } from '../content/careers';
import {
  allTemplates,
  motionGallery,
  motionTemplates,
  templateDirectory,
  threeDGallery,
  threeDTemplateHeading,
  threeDTemplates,
  websiteGallery,
} from '../content/templates';
import { jobStructuredData, type JobSEO } from './job-seo';
import { listedShowcase, showcase, showcaseIndex } from '../data/showcase';
import { featuredWork, publishedApps } from '../content/work';
import { threeDIndustryPages } from '../content/three-d-industries';
import { motionIndustryPages } from '../content/motion-industries';
export interface ArticleSEO {
  title: string;
  pubDate: Date;
  updatedDate?: Date;
  author: string;
  category: string;
  tags: string[];
  summary?: string;
  faqs?: { question: string; answer: string }[];
}
export interface SocialImage {
  url: string;
  width: number;
  height: number;
  type: string;
  alt: string;
}
export const absoluteURL = (path: string) => new URL(path, company.url).href;
export const canonicalURL = (path: string) =>
  new URL(new URL(path, company.url).pathname, company.url).href;
const normalizeAuthor = (name: string) => name.trim().replace(/\.$/, '').toLowerCase();
const organizationNames = [company.name, company.legal].map(normalizeAuthor);
export function breadcrumbs(path: string, title?: string) {
  const location = locationFromPath(path);
  if (path === '/') return [];
  if (seoPages[path]?.noindex && !location && !companyPaths.includes(path)) return [];
  const items = [{ name: ui.home, url: absoluteURL('/') }];
  if (path.startsWith(templateDirectory.route) && path !== templateDirectory.route)
    items.push({
      name: templateDirectory.breadcrumbLabel,
      url: absoluteURL(templateDirectory.route),
    });
  for (const parent of [brandingGallery, logoGallery, industryDirectory, mobileAppGallery]) {
    if (path.startsWith(parent.route) && path !== parent.route)
      items.push({ name: parent.title, url: absoluteURL(parent.route) });
  }
  if (path.startsWith(websiteGallery.route) && path !== websiteGallery.route)
    items.push({ name: websiteGallery.title, url: absoluteURL(websiteGallery.route) });
  if (path.startsWith(threeDGallery.route) && path !== threeDGallery.route)
    items.push({ name: threeDGallery.title, url: absoluteURL(threeDGallery.route) });
  if (path.startsWith(motionGallery.route) && path !== motionGallery.route)
    items.push({ name: motionGallery.title, url: absoluteURL(motionGallery.route) });
  if (path.startsWith(safos.route) && path !== safos.route)
    items.push({ name: safos.name, url: absoluteURL(safos.route) });
  if (path.startsWith(metoni.route) && path !== metoni.route)
    items.push({ name: metoni.name, url: absoluteURL(metoni.route) });
  if (path.startsWith('/services/') && path !== '/services/')
    items.push({ name: ui.services, url: absoluteURL('/services/') });
  const serviceLocation = serviceLocationFromPath(path);
  if (serviceLocation) {
    const service = servicePages[serviceLocation.service];
    items.push({ name: service.name, url: absoluteURL(service.route) });
  }
  if (path.startsWith(showcaseIndex.route) && path !== showcaseIndex.route)
    items.push({ name: showcaseIndex.navLabel, url: absoluteURL(showcaseIndex.route) });
  if (path.startsWith('/blog/') && path !== '/blog/')
    items.push({ name: blogCopy.label, url: absoluteURL('/blog/') });
  if (path.startsWith(careersCopy.route) && path !== careersCopy.route)
    items.push({ name: careersCopy.label, url: absoluteURL(careersCopy.route) });
  items.push({
    name: location?.name ?? seoPages[path]?.title ?? title ?? company.name,
    url: absoluteURL(path),
  });
  return items;
}
export function structuredData(
  path: string,
  title: string,
  description: string,
  article?: ArticleSEO,
  image = absoluteURL('/social.png'),
  job?: JobSEO,
) {
  const url = absoluteURL(path);
  const organization = absoluteURL('/#organization');
  const website = absoluteURL('/#website');
  const crumbs = breadcrumbs(path, article?.title ?? job?.title);
  const jobPosting = jobStructuredData(path, job);
  const location = locationFromPath(path);
  const serviceLocation = serviceLocationFromPath(path);
  const service = serviceLocation
    ? servicePages[serviceLocation.service]
    : path === customSoftwareService.route
      ? customSoftwareService
      : services.find((s) => path === `/services/${s.id}/`);
  const kit = showcase.find((entry) => entry.url === path);
  const clientProject = path === featuredWork.route ? featuredWork : undefined;
  const isShowcaseIndex = path === showcaseIndex.route;
  const isThreeDGallery = path === threeDGallery.route;
  const gallery = isThreeDGallery ? threeDGallery : path === motionGallery.route ? motionGallery : undefined;
  const entries = isThreeDGallery ? threeDTemplates : motionTemplates;
  const demo = allTemplates.find((item) => item.route === path);
  const evidencePages = new Set<string>([metoni.route, safos.route, featuredWork.route]);
  const mentionedPages = [
    ...new Set(
      (serviceLocation?.evidence?.links ?? [])
        .map(({ href }) => new URL(href, company.url).pathname)
        .filter((href) => evidencePages.has(href)),
    ),
  ];
  if (path === '/' || path === '/services/') mentionedPages.push(safos.route);
  const isPricing = path === '/pricing/';
  const websiteGuide = [...threeDIndustryPages, ...motionIndustryPages].find(
    ({ route }) => route === path,
  );
  const pageFaqs = websiteGuide
    ? websiteGuide.guide.faqs
    : path === motionGallery.route
      ? motionFaqs.map(({ question, answer }): [string, string] => [question, answer])
      : isPricing
        ? pricingFaqs
        : path === '/'
          ? homepageFaqs
          : undefined;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organization,
        name: company.name,
        alternateName: company.abbreviation,
        legalName: company.legal,
        slogan: company.tagline,
        description: `${company.description} ${company.scope}`,
        identifier: {
          '@type': 'PropertyValue',
          propertyID: company.registryName,
          value: company.number,
          url: company.registryURL,
        },
        url: absoluteURL('/'),
        logo: absoluteURL('/mark.svg'),
        email: company.email,
        telephone: company.phone,
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer service',
          telephone: company.phone,
          email: company.email,
          hoursAvailable: {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            opens: '09:00',
            closes: '18:00',
          },
        },
        address: {
          '@type': 'PostalAddress',
          streetAddress: '79 Yarrow Terrace',
          addressLocality: 'Dundee',
          postalCode: 'DD2 4DX',
          addressCountry: 'GB',
        },
        areaServed: [
          { '@type': 'Country', name: 'United Kingdom' },
          { '@type': 'AdministrativeArea', name: 'Scotland' },
          'Worldwide',
        ],
        sameAs: [...publicProfiles.map((s) => s.url), company.registryURL],
      },
      {
        '@type': 'WebSite',
        '@id': website,
        url: absoluteURL('/'),
        name: company.name,
        description: company.description,
        publisher: { '@id': organization },
        inLanguage: 'en',
      },
      {
        '@type':
          path === '/about/'
            ? 'AboutPage'
            : isShowcaseIndex || isThreeDGallery
              ? 'CollectionPage'
              : pageFaqs
                ? ['WebPage', 'FAQPage']
                : 'WebPage',
        '@id': url + '#webpage',
        url,
        name: title,
        description,
        isPartOf: { '@id': website },
        ...(path === '/about/' ? { mainEntity: { '@id': organization } } : {}),
        ...(path === metoni.route ? { mainEntity: { '@id': absoluteURL('/metoni/#app') } } : {}),
        ...(crumbs.length ? { breadcrumb: { '@id': url + '#breadcrumb' } } : {}),
        ...(service || location ? { mainEntity: { '@id': url + '#service' } } : {}),
        ...(article ? { mainEntity: { '@id': url + '#article' } } : {}),
        ...(clientProject ? { mainEntity: { '@id': url + '#case-study' } } : {}),
        ...(jobPosting ? { mainEntity: { '@id': jobPosting['@id'] } } : {}),
        ...(kit
          ? {
              mainEntity: { '@id': url + '#parts' },
              primaryImageOfPage: { '@id': url + '#primaryimage' },
              datePublished: kit.datePublished,
            }
          : {}),
        ...(isShowcaseIndex
          ? { mainEntity: [{ '@id': url + '#client-projects' }, { '@id': url + '#kits' }] }
          : {}),
        ...(demo ? {
          author: { '@id': organization },
          image: absoluteURL(demo.preview.src),
          genre: 'Interactive website demonstration',
        } : {}),
        ...(isThreeDGallery ? { mainEntity: { '@id': url + '#templates' } } : {}),
        ...(path === motionGallery.route ? { about: { '@id': url + '#templates' } } : {}),
        ...(mentionedPages.length
          ? {
              mentions: mentionedPages.map((route) => ({
                '@id': absoluteURL(route + '#webpage'),
              })),
            }
          : {}),
        ...(isPricing ? { about: { '@id': url + '#packages' } } : {}),
        ...(websiteGuide ? {
          about: { '@id': url + '#service' },
          relatedLink: absoluteURL(websiteGuide.template.route),
        } : {}),
        ...(pageFaqs
          ? {
              mainEntity: pageFaqs.map(([name, text]) => ({
                '@type': 'Question',
                name,
                acceptedAnswer: { '@type': 'Answer', text },
              })),
            }
          : {}),
      },
      ...(websiteGuide
        ? [
            {
              '@type': 'Service',
              '@id': url + '#service',
              name: websiteGuide.title,
              serviceType: websiteGuide.guide.serviceType,
              description: websiteGuide.intro,
              url,
              image: absoluteURL(websiteGuide.template.preview.src),
              provider: { '@id': organization },
              areaServed: { '@type': 'Country', name: 'United Kingdom' },
              audience: {
                '@type': 'BusinessAudience',
                audienceType: websiteGuide.guide.audience,
              },
              offers: {
                '@type': 'Offer',
                url,
                seller: { '@id': organization },
                // A starting price, so it has a minimum and no fixed amount.
                priceSpecification: {
                  '@type': 'PriceSpecification',
                  minPrice: websiteGuide.guide.amount,
                  priceCurrency: 'GBP',
                  valueAddedTaxIncluded: false,
                },
              },
            },
          ]
        : []),
      ...(gallery
        ? [
            {
              '@type': 'ItemList',
              '@id': url + '#templates',
              name: gallery.title,
              itemListElement: entries.map((template, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: isThreeDGallery ? threeDTemplateHeading(template) : template.industry,
                url: absoluteURL(template.route),
                image: absoluteURL(template.preview.src),
              })),
            },
          ]
        : []),
      ...(isThreeDGallery
        ? [
            {
              '@type': 'FAQPage',
              '@id': url + '#faq',
              isPartOf: { '@id': url + '#webpage' },
              mainEntity: threeDGallery.questions.map(({ question, answer }) => ({
                '@type': 'Question',
                name: question,
                acceptedAnswer: { '@type': 'Answer', text: answer },
              })),
            },
          ]
        : []),
      ...(clientProject
        ? [
            {
              '@type': 'Article',
              '@id': url + '#case-study',
              url,
              name: clientProject.caseStudy.name,
              headline: clientProject.caseStudy.headline,
              description: clientProject.caseStudy.overview,
              genre: 'Client case study',
              image,
              inLanguage: 'en-GB',
              author: { '@id': organization },
              publisher: { '@id': organization },
              mainEntityOfPage: { '@id': url + '#webpage' },
              about: {
                '@type': 'Organization',
                name: clientProject.name,
                url: clientProject.url,
              },
              citation: clientProject.caseStudy.audit.url,
            },
          ]
        : []),
      ...(isPricing
        ? [
            {
              '@type': 'OfferCatalog',
              '@id': url + '#packages',
              name: pricingCopy.title,
              url,
              itemListElement: pricingGroups.map((group) => ({
                '@type': 'OfferCatalog',
                name: group.name,
                url: `${url}#${group.id}`,
                itemListElement: group.packages.map((pkg) => ({
                    '@type': 'Offer',
                    name: pkg.name,
                    description: pkg.summary,
                    url: `${url}#${group.id}`,
                    seller: { '@id': organization },
                    itemOffered: {
                      '@type': 'Service',
                      name: pkg.name,
                      description: pkg.includes.join('. ') + '.',
                      provider: { '@id': organization },
                      url: absoluteURL(group.service),
                    },
                  })),
              })),
            },
          ]
        : []),
      ...(location
        ? [
            {
              '@type': 'Service',
              '@id': url + '#service',
              name: location.heading,
              description: location.description,
              url,
              provider: { '@id': organization },
              areaServed: { '@type': location.areaType, name: location.name },
              serviceType: services.map((service) => service.name),
            },
          ]
        : []),
      ...(jobPosting ? [jobPosting] : []),
      ...(kit
        ? [
            {
              '@type': 'ImageObject',
              '@id': url + '#primaryimage',
              url: absoluteURL(kit.image.src),
              contentUrl: absoluteURL(kit.image.src),
              width: kit.image.width,
              height: kit.image.height,
              caption: kit.image.alt,
            },
            {
              '@type': 'ItemList',
              '@id': url + '#parts',
              name: `${kit.title}: sample work for ${kit.sampleBusiness}, an invented business`,
              numberOfItems: kit.parts.length,
              itemListElement: kit.parts.map((part, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                item: {
                  '@type': 'CreativeWork',
                  name: part.name,
                  url: absoluteURL(part.url ?? `${kit.url}#${part.anchor}`),
                  ...(part.image ? { image: absoluteURL(part.image) } : {}),
                  creator: { '@id': organization },
                  ...(part.service
                    ? { about: { '@id': absoluteURL(`/services/${part.service}/`) + '#service' } }
                    : {}),
                },
              })),
            },
            ...(kit.faqs?.length
              ? [
                  {
                    '@type': 'FAQPage',
                    '@id': url + '#faq',
                    mainEntity: kit.faqs.map((faq) => ({
                      '@type': 'Question',
                      name: faq.question,
                      acceptedAnswer: { '@type': 'Answer', text: faq.schemaAnswer ?? faq.answer },
                    })),
                  },
                ]
              : []),
          ]
        : []),
      ...(isShowcaseIndex
        ? [
            {
              '@type': 'ItemList',
              '@id': url + '#client-projects',
              name: `${showcaseIndex.live.title}: finished and live`,
              numberOfItems: 1 + publishedApps.length,
              itemListElement: [
                { name: featuredWork.name, url: absoluteURL(featuredWork.route) },
                ...publishedApps.map((app) => ({ name: app.name, url: absoluteURL(app.pageURL) })),
              ].map((item, i) => ({ '@type': 'ListItem', position: i + 1, ...item })),
            },
            {
              '@type': 'ItemList',
              '@id': url + '#kits',
              name: `${showcaseIndex.concepts.title}: concept work for invented businesses`,
              numberOfItems: listedShowcase.length,
              itemListElement: listedShowcase.map((entry, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: entry.trade,
                url: absoluteURL(entry.url),
                image: absoluteURL(entry.image.src),
              })),
            },
          ]
        : []),
      ...(path === metoni.route
        ? [
            {
              '@type': 'MobileApplication',
              '@id': absoluteURL('/metoni/#app'),
              name: metoni.name,
              description: metoni.description,
              url,
              operatingSystem: metoni.appStoreURL ? ['Android', 'iOS'] : 'Android',
              image,
              applicationCategory: 'HealthApplication',
              installUrl: metoni.playStoreURL,
              downloadUrl: metoni.appStoreURL
                ? [metoni.playStoreURL, metoni.appStoreURL]
                : metoni.playStoreURL,
              publisher: { '@id': organization },
              creator: { '@id': organization },
              mainEntityOfPage: { '@id': url + '#webpage' },
              featureList: metoni.features.map(([title]) => title),
              softwareHelp: { '@type': 'WebPage', url: absoluteURL(metoni.supportRoute) },
            },
          ]
        : []),
      ...(article
        ? [
            {
              '@type': 'BlogPosting',
              '@id': url + '#article',
              url,
              headline: article.title,
              description,
              ...(article.summary ? { abstract: article.summary } : {}),
              datePublished: article.pubDate.toISOString(),
              ...(article.updatedDate ? { dateModified: article.updatedDate.toISOString() } : {}),
              author: organizationNames.includes(normalizeAuthor(article.author))
                ? { '@id': organization }
                : { '@type': 'Person', name: article.author },
              publisher: { '@id': organization },
              mainEntityOfPage: { '@id': url + '#webpage' },
              isPartOf: { '@id': absoluteURL('/blog/#webpage') },
              articleSection: article.category,
              keywords: article.tags,
              image,
              inLanguage: 'en',
            },
            ...(article.faqs?.length
              ? [
                  {
                    '@type': 'FAQPage',
                    '@id': url + '#faq',
                    mainEntity: article.faqs.map((faq) => ({
                      '@type': 'Question',
                      name: faq.question,
                      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
                    })),
                  },
                ]
              : []),
          ]
        : []),
      ...(crumbs.length
        ? [
            {
              '@type': 'BreadcrumbList',
              '@id': url + '#breadcrumb',
              itemListElement: crumbs.map((c, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: c.name,
                item: c.url,
              })),
            },
          ]
        : []),
      ...(service
        ? [
            {
              '@type': 'Service',
              '@id': url + '#service',
              name: service.name,
              ...('alternateName' in service && service.alternateName
                ? { alternateName: service.alternateName }
                : {}),
              description,
              url,
              provider: { '@id': organization },
              areaServed: serviceLocation
                ? { '@type': serviceLocation.location.areaType, name: serviceLocation.location.name }
                : [
                    { '@type': 'AdministrativeArea', name: 'Scotland' },
                    { '@type': 'Country', name: 'United Kingdom' },
                  ],
            },
          ]
        : []),
    ],
  };
}
