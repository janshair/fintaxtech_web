import { metoni } from './metoni';
import { safos } from './safos';
export const workCopy = { appsEyebrow: 'Mobile app development', appsTitle: 'Our published apps' };
export const publishedApps = [
  {
    name: metoni.name,
    summary: metoni.summary,
    pageURL: metoni.route,
    pageLabel: metoni.exploreLabel,
    playStoreUrl: metoni.playStoreURL,
    appStoreUrl: metoni.appStoreURL,
    appStoreLabel: metoni.appStoreLabel,
    visitLabel: 'View Metoni on Google Play',
  },
  {
    name: safos.name,
    summary: safos.intro,
    pageURL: safos.route,
    pageLabel: 'Explore Safos',
    playStoreUrl: safos.playStoreURL,
    appStoreUrl: safos.appStoreURL,
    appStoreLabel: safos.appStoreLabel,
    visitLabel: 'View Safos on Google Play',
  },
] as const;

export const featuredWork = {
  id: 'client-01',
  route: '/work/client-01/',
  // Page title (without " | FinTaxTech") and meta description for the project page.
  title: 'Ask Appliance Repairs: brand, website and AI blog',
  description:
    'How FinTaxTech designed the brand, built the website and set up AI blog writing from reviews and job photos for Ask Appliance Repairs in London.',
  statusBadge: 'Live',
  cardLink: 'See the project',
  name: 'Ask Appliance Repairs',
  category: 'Branding, website and AI automation',
  summary:
    'A logo, brand identity, responsive website and AI blog writing for a London appliance repair business. Visitors can explore repair services, check the London service area and find a way to get in touch.',
  caseStudy: {
    name: 'Ask Appliance Repairs case study',
    summary:
      'A repair website that gathers the fault details upfront, backed by branding, useful articles and short videos. Ask Appliance Repairs reported receiving calls from people who had watched its TikTok videos.',
    overview:
      'We helped a London and Surrey appliance repair business show customers how it works and make repair enquiries easier to explain. The new website, branding, search optimisation, articles and videos gave customers several ways to learn about the business before calling or sending a message.',
    industry: 'Domestic appliance repair',
    serviceArea: 'London and Surrey',
    discovery: [
      [
        'Search engine optimisation (SEO)',
        'Clear page titles and descriptions, canonical URLs and a sitemap help search engines discover and understand service pages and repair guides.',
      ],
      [
        'Answer engine optimisation (AEO)',
        'Plain-English headings, quick answers and frequently asked questions respond directly to common repair queries before giving the technical detail.',
      ],
      [
        'Generative engine optimisation (GEO)',
        'Consistent business and service information, structured data and an llms.txt guide make the site’s published information easier for AI-assisted tools to interpret.',
      ],
    ],
    videos: [
      {
        label: 'Siemens tumble dryer drive belt repair on TikTok',
        url: 'https://www.tiktok.com/@ask.appliance.rep/video/7712267044909075734',
      },
      {
        label: 'Bosch washing machine inlet fault on TikTok',
        url: 'https://www.tiktok.com/@ask.appliance.rep/video/7708384593921068310',
      },
    ],
    impact: [
      {
        source: 'Client reported',
        title: 'Telephone enquiries after TikTok videos',
        text: 'Ask Appliance Repairs reported receiving calls from customers who had watched its TikTok videos.',
      },
      {
        source: 'Observed in the enquiry flow',
        title: 'Better-qualified website enquiries',
        text: 'The website asks for the appliance type, fault description and postcode before opening WhatsApp. When customers send the message, the engineer has those details upfront and has fewer basic questions to ask on an initial call.',
      },
      {
        source: 'Client reported',
        title: 'Greater discoverability and trust',
        text: 'The client said that the repair blog helped improve the website’s visibility and gave customers more confidence in the business.',
      },
      {
        source: 'Qualitative observation',
        title: 'A more professional digital presence',
        text: 'The consistent branding, website, repair articles and videos give customers several ways to understand the business, its services and its approach to repairs before making contact.',
      },
    ],
    audit: {
      url: 'https://pagespeed.web.dev/analysis/https-askappliancerepairs-com/dgemd3w92nkh1vzkkto77s?form_factor=desktop',
      date: '2026-11-29',
      dateLabel: '29 November 2026',
      scores: [
        { label: 'Performance', value: 100, maximum: 100 },
        { label: 'Accessibility', value: 97, maximum: 100 },
        { label: 'Best Practices', value: 100, maximum: 100 },
        { label: 'SEO', value: 100, maximum: 100 },
        { label: 'Agentic Browsing', value: 3, maximum: 3, unit: 'checks' },
      ],
      metrics: [
        ['First Contentful Paint', '0.5 seconds'],
        ['Largest Contentful Paint', '0.5 seconds'],
        ['Total Blocking Time', '0 milliseconds'],
        ['Cumulative Layout Shift', '0.035'],
        ['Speed Index', '0.5 seconds'],
      ],
    },
  },
  url: 'https://askappliancerepairs.com/',
  visitLabel: 'Visit Ask Appliance Repairs',
  desktopAlt:
    'Desktop view of the Ask Appliance Repairs website showing its appliance repair hero and service cards.',
  mobileAlt:
    'Mobile view of the Ask Appliance Repairs website showing its repair booking hero and service cards.',
  desktopCaption: 'Desktop website',
  mobileCaption: 'Mobile website',
  brand: {
    logoAlt:
      'Ask Appliance Repairs Ltd logo: a navy washing machine outline with a teal drum beside the word Ask and the full business name.',
    logoCaption: 'Primary logo',
    guide: [
      [
        'cover',
        'Brand guidelines cover: the Ask Appliance Repairs logo above a navy panel titled Brand Guidelines, version 1.0.',
        'Cover',
      ],
      [
        'colour',
        'Brand guidelines colour page: Engineering Navy, Appliance Teal, White and Mist swatches with hex, RGB and CMYK values.',
        'Colour palette',
      ],
      [
        'type',
        'Brand guidelines typography page: Manrope in four weights with a heading and body hierarchy.',
        'Typography',
      ],
    ],
  },
  automation: {
    inputAlt:
      'Job photo: the engineer holds the new De’Longhi dual grill element next to the old one, with the open oven and tool bag behind.',
    outputAlt:
      'The published Ask Appliance Repairs blog article “De’Longhi Cooker Tripping the Electrics: How We Found and Fixed the Fault”, with the cooker photo below the title.',
    articleURL: 'https://askappliancerepairs.com/blog/delonghi-cooker-tripping-electrics/',
    articleLabel: 'Read the De’Longhi article',
    blogURL: 'https://askappliancerepairs.com/blog/',
    blogLabel: 'See the Ask Appliance Repairs blog',
  },
  feedback: {
    label: 'Client feedback',
    quote: "They didn't just build a website; they became a trusted partner in our online growth.",
    attribution: 'Usman Riaz, owner of Ask Appliance Repairs',
    disclosure: '',
  },
} as const;

export const homeWorkCopy = {
  title: 'See what we have created.',
  websiteLink: 'Explore Ask Appliance Repairs',
  allWorkLink: 'See all our work',
};
