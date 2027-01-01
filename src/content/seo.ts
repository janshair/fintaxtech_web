import { brandingEstimateCopy } from './branding-estimate';
import { websiteEstimateCopy } from './website-estimate';
import { aiEstimateCopy } from './ai-automation-estimate';
import { mobileEstimateCopy } from './mobile-estimate';
import { estimateKinds, estimateCurrencyPaths } from './estimate-currency';
import { mobileConcepts, mobileConceptRoute } from './mobile-concepts';
import { mobileAppGallery, bookingConcept } from './mobile-app-templates';
import { industryDirectory, retailGuide, industryGuides } from './automation-industries';
import { brandingGallery, logoGallery, minimalismGuide, designGuides } from './branding-gallery';
import { locationAliases, locations } from './locations';
import { serviceLocationAliases, serviceLocationPages, servicePages } from './service-locations';
import {
  templateDirectory,
  websiteGallery,
  motionGallery,
  threeDGallery,
  allTemplates,
  placeholderGallery,
  placeholderTemplates,
  landingGallery,
  landingTemplates,
  barberRedirect,
  placeholderRedirect,
} from './templates';
import { legacyRedirects } from './legacy-redirects';
import { threeDIndustryPages } from './three-d-industries';
import { motionIndustryPages } from './motion-industries';
import { careersCopy } from './careers';
import { metoni, metoniSupport } from './metoni';
import { safos, safosSupport } from './safos';
import { automationCopy } from './ai-automation';
import { promptBriefCopy } from './prompt-brief';
import { promoCopy, promoStatus } from './promo';
import { mobileAppBriefCopy } from './mobile-app-brief';
import { websiteBriefCopy } from './website-brief';
import { formsDirectory } from './forms';
import { logoBriefCopy } from './logo-brief';
import { templateBriefCopy, templateBriefRedirect, templateChoices } from './template-brief';
import { legalLinks, pages } from './pages';
import { pricingCopy } from './pricing';
import { searchMetadata } from './search-metadata';
import { blogCopy } from './blog';
import {
  automationService,
  brandingService,
  mobileAppService,
  seoService,
  services,
  websiteService,
  customSoftwareService,
} from './services';
import { booking, company, contactRedirect, ui } from './site';
import { showcase, showcaseIndex, workRedirects } from '../data/showcase';
import { blogRedirects } from '../data/blog-redirects';
import { featuredWork } from './work';
import { unsubscribePage } from '../lib/unsubscribe';
export const seoCopy = {
  imageAlt: `${company.name} — ${company.tagline}`,
  breadcrumbs: 'Breadcrumb',
  related: 'Explore our services',
  appPolicies: 'App privacy and terms',
};
export interface PageSEO {
  title: string;
  description: string;
  noindex?: boolean;
  nofollow?: boolean;
  canonical?: string;
}
export const seoPages: Record<string, PageSEO> = {
  [unsubscribePage]: {
    title: 'Unsubscribe from marketing emails',
    description:
      'We respect your preferences. Enter your email address below to stop receiving marketing emails from FinTaxTech.',
    noindex: true,
    nofollow: true,
  },
  [booking.route]: { title: ui.bookAppointment, description: booking.description },
  ...Object.fromEntries(
    locationAliases.map(({ slug, location }) => [
      `/locations/${slug}/`,
      {
        title: location.name,
        description: `Continue to the canonical services page for ${location.name}.`,
        canonical: location.canonical,
        noindex: true,
      },
    ]),
  ),
  ...Object.fromEntries(
    locations.map((location) => [
      `/locations/${location.slug}/`,
      {
        title: location.seoTitle,
        description: location.description,
        canonical: location.canonical,
        noindex: !location.indexable,
      },
    ]),
  ),
  [mobileAppGallery.route]: mobileAppGallery,
  [bookingConcept.route]: bookingConcept,
  ...Object.fromEntries(
    mobileConcepts.map((concept) => [
      mobileConceptRoute(concept),
      { title: concept.title, description: concept.description },
    ]),
  ),
  [industryDirectory.route]: industryDirectory,
  [retailGuide.route]: retailGuide,
  ...Object.fromEntries(
    industryGuides.map(({ route, title, description }) => [route, { title, description }]),
  ),
  [brandingGallery.route]: brandingGallery,
  [logoGallery.route]: logoGallery,
  [minimalismGuide.route]: minimalismGuide,
  ...Object.fromEntries(
    designGuides.map(({ slug, style, intro }) => [
      logoGallery.route + slug + '/',
      { title: style, description: intro },
    ]),
  ),
  [templateDirectory.route]: {
    title: templateDirectory.title,
    description: templateDirectory.description,
  },
  [websiteGallery.route]: { title: websiteGallery.title, description: websiteGallery.description },
  [threeDGallery.route]: { title: threeDGallery.title, description: threeDGallery.description },
  ...Object.fromEntries(threeDIndustryPages.map(({ route, title, description }) => [route, { title, description }])),
  [motionGallery.route]: { title: motionGallery.title, description: motionGallery.description },
  ...Object.fromEntries(
    motionIndustryPages.map(({ route, title, description }) => [route, { title, description }]),
  ),
  [landingGallery.route]: {
    title: landingGallery.title,
    description: landingGallery.description,
  },
  [placeholderGallery.route]: {
    title: placeholderGallery.title,
    description: placeholderGallery.description,
  },
  ...Object.fromEntries(
    allTemplates.map(({ route, seoTitle, seoDescription, noindex }) => [
      route,
      { title: seoTitle, description: seoDescription, noindex },
    ]),
  ),
  ...Object.fromEntries(
    [...placeholderTemplates, ...landingTemplates].map((template) => [
      template.route,
      {
        title: template.seoTitle,
        description: template.seoDescription,
        noindex: true,
        nofollow: true,
      },
    ]),
  ),
  [barberRedirect.route]: {
    title: barberRedirect.title,
    description: barberRedirect.message,
    canonical: barberRedirect.destination,
    noindex: true,
    nofollow: true,
  },
  [placeholderRedirect.route]: {
    title: placeholderRedirect.title,
    description: placeholderRedirect.message,
    canonical: placeholderRedirect.destination,
    noindex: true,
    nofollow: true,
  },
  [careersCopy.route]: { title: careersCopy.title, description: careersCopy.description },
  [safos.route]: { title: safos.name, description: safos.description },
  [safos.supportRoute]: { title: safosSupport.title, description: safosSupport.description },
  [metoni.route]: { title: metoni.seoTitle, description: metoni.description },
  [metoni.supportRoute]: { title: metoniSupport.title, description: metoniSupport.description },
  ...Object.fromEntries(
    legacyRedirects.map((redirect) => [
      redirect.route,
      {
        title: redirect.title,
        description: redirect.message,
        canonical: redirect.destination,
        noindex: true,
      },
    ]),
  ),
  [automationCopy.redirect.route]: {
    title: automationCopy.redirect.title,
    description: automationCopy.redirect.message,
    canonical: automationCopy.redirect.destination,
    noindex: true,
  },
  [promptBriefCopy.route]: {
    title: promptBriefCopy.title,
    description: promptBriefCopy.description,
    noindex: true,
    nofollow: true,
  },
  [mobileAppBriefCopy.route]: {
    title: mobileAppBriefCopy.title,
    description: mobileAppBriefCopy.description,
    noindex: true,
    nofollow: true,
  },
  [websiteBriefCopy.route]: {
    title: websiteBriefCopy.title,
    description: websiteBriefCopy.description,
    noindex: true,
    nofollow: true,
  },
  [formsDirectory.route]: { title: formsDirectory.title, description: formsDirectory.description },
  [templateBriefCopy.route]: {
    title: templateBriefCopy.title,
    description: templateBriefCopy.description,
    noindex: true,
    nofollow: true,
  },
  // Old per-template links redirect to the single route with ?template=.
  ...Object.fromEntries(
    templateChoices.map((t) => [
      `${templateBriefCopy.route}${t.id}/`,
      {
        title: templateBriefRedirect.title,
        description: templateBriefRedirect.message,
        noindex: true,
        nofollow: true,
      },
    ]),
  ),
  [logoBriefCopy.route]: {
    title: logoBriefCopy.title,
    description: logoBriefCopy.description,
    noindex: true,
    nofollow: true,
  },
  [showcaseIndex.route]: { title: showcaseIndex.title, description: showcaseIndex.description },
  [featuredWork.route]: { title: featuredWork.title, description: featuredWork.description },
  ...Object.fromEntries(
    showcase.map(({ url, title, description, hidden }) => [
      url,
      { title, description, noindex: hidden },
    ]),
  ),
  // /showcase/ and /selected-work/ moved to /work/; the old addresses are redirect pages.
  ...Object.fromEntries(
    workRedirects.map((r) => [
      r.route,
      {
        title: r.title,
        description: r.message,
        canonical: r.destination,
        noindex: true,
        nofollow: true,
      },
    ]),
  ),
  // Blog articles whose address changed; the old addresses are redirect pages.
  ...Object.fromEntries(
    blogRedirects.map((r) => [
      r.route,
      {
        title: r.title,
        description: r.message,
        canonical: r.destination,
        noindex: true,
        nofollow: true,
      },
    ]),
  ),
  '/blog/': { title: blogCopy.seoTitle, description: blogCopy.description },
  ...Object.fromEntries(
    Object.entries(pages).map(([slug, p]) => [
      `/${slug}/`,
      { title: p.title, description: p.intro },
    ]),
  ),
  ...Object.fromEntries(
    services.map((s) => [
      `/services/${s.id}/`,
      {
        title: s.name,
        description: `${s.description} Explore FinTaxTech's ${s.name.toLowerCase()} service, project scope and delivery process.`,
      },
    ]),
  ),
  ...Object.fromEntries(
    serviceLocationPages.map(({ path, searchTitle, description }) => [
      path,
      { title: searchTitle, description },
    ]),
  ),
  ...Object.fromEntries(
    serviceLocationAliases.map(({ path, destination, service, location }) => [
      path,
      {
        title: `${servicePages[service].name} in ${location.name}`,
        description: `Continue to the canonical ${servicePages[service].name.toLowerCase()} page for ${location.name}.`,
        canonical: destination,
        noindex: true,
      },
    ]),
  ),
  '/': searchMetadata['/'],
  '/services/': {
    title: 'Technology & Design Services in the UK',
    description:
      'Explore mobile app development, websites, fintech tools, AI automation, custom software, integrations, branding and SEO from FinTaxTech in Dundee, Scotland.',
  },
  [automationService.route]: {
    title: automationService.searchTitle,
    description: automationService.description,
  },
  [seoService.route]: { title: seoService.searchTitle, description: seoService.description },
  [brandingService.route]: {
    title: brandingService.searchTitle,
    description: brandingService.description,
  },
  [customSoftwareService.route]: {
    title: customSoftwareService.heading,
    description: customSoftwareService.description,
  },
  [websiteService.route]: {
    title: websiteService.heading,
    description: websiteService.description,
  },
  [mobileAppService.route]: {
    title: mobileAppService.heading,
    description: mobileAppService.description,
  },
  '/about/': {
    title: 'Engineering-led Technology Company in the UK',
    description:
      'Meet FinTaxTech, an engineering-led technology company in Dundee, Scotland. See how we design, test and deliver software for businesses.',
  },
  [contactRedirect.legacyRoute]: {
    title: contactRedirect.title,
    description: contactRedirect.message,
    canonical: contactRedirect.destination,
    noindex: true,
  },
  '/pricing/': { title: pricingCopy.seoTitle, description: pricingCopy.seoDescription },
  '/how-it-works/': {
    title: 'How Our Project Process Works',
    description:
      'See how FinTaxTech takes your project from guided requirements and a written proposal through design, development, review and handover.',
  },
  '/start/': {
    title: 'Start Your Brand, Website, App or Automation Project',
    description:
      'Choose a FinTaxTech service and answer structured questions about your project. Submit your enquiry for personal review or download a PDF for your records.',
  },
  '/enquiry/': {
    title: 'Prepare Your Private Project Enquiry',
    description:
      'Answer questions about your project, review your answers and submit your enquiry to FinTaxTech, or download a PDF to keep.',
    noindex: true,
  },
  '/promo/': {
    title: promoStatus === 'closed' ? promoCopy.closedTitle : promoCopy.seoTitle,
    description:
      promoStatus === 'closed' ? promoCopy.closedSEODescription : promoCopy.seoDescription,
  },
  '/404.html': {
    title: ui.notFound,
    description: 'Find FinTaxTech services or return to the homepage.',
    noindex: true,
  },
  '/safos/privacy.html': {
    title: 'Safos Privacy Policy',
    description:
      'How the Safos invoice app by Fintaxtech Ltd handles invoices, receipts, client details, optional analytics and privacy choices.',
  },
  '/metoni/privacy.html': {
    title: 'Metoni Privacy Policy',
    description:
      'How Metoni, a workout tracker by Fintaxtech Ltd, collects, uses and protects app information on iOS and Android.',
  },
  '/metoni/terms.html': {
    title: 'Metoni Terms of Use',
    description: 'Read the terms governing use of Metoni, a workout tracker by Fintaxtech Ltd.',
  },
};
const estimateCopy = {
  branding: brandingEstimateCopy,
  mobile: mobileEstimateCopy,
  website: websiteEstimateCopy,
  'ai-automation': aiEstimateCopy,
};
for (const kind of estimateKinds) {
  const base = `/estimate/${kind}/`;
  seoPages[base] = {
    title: estimateCopy[kind].title,
    description: estimateCopy[kind].description,
    noindex: true,
    nofollow: true,
  };
  for (const currency of estimateCurrencyPaths) {
    const path = `${base}${currency}/`;
    seoPages[path] = { ...seoPages[base], canonical: path };
  }
}
// The footer's "Company and policies" pages: open to visitors and AI tools, but kept
// out of search results because they bring no customer enquiries.
export const companyPaths = ['/about/', careersCopy.route, ...legalLinks.map(([href]) => href)];
for (const path of companyPaths) seoPages[path].noindex = true;
export const indexablePaths = Object.keys(seoPages).filter((path) => !seoPages[path].noindex);

export const appPolicyPaths = indexablePaths.filter(
  (path) => (path.startsWith('/safos/') || path.startsWith('/metoni/')) && path.endsWith('.html'),
);
