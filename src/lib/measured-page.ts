import type { InteractionName } from '../content/analytics-events';

// Private briefs, the list of them and token pages. No Google tag is ever added to these.
const privatePaths = /^\/(?:client|forms|unsub)(?:\/|\.html$|$)/;

export const isPrivatePath = (path: string) => privatePaths.test(path);

const legalPages = new Set([
  'privacy',
  'cookies',
  'terms',
  'accessibility',
  'ai-content-policy',
  'refund-cancellation',
  'service-payment-terms',
]);
const sections: Record<string, string> = {
  '': 'home',
  about: 'company',
  'how-it-works': 'company',
  locations: 'location',
  pricing: 'pricing',
  estimate: 'estimate',
  promo: 'promo',
  start: 'enquiry',
  enquiry: 'enquiry',
  contact: 'contact',
  book: 'booking',
  blog: 'blog',
  careers: 'careers',
  metoni: 'own_product',
  safos: 'own_product',
};

export interface MeasuredPage {
  /** Reported as GA4's content group, so landing pages can be compared by type. */
  group: string;
  parameters: Record<string, string>;
  /** Sent once with the page view. */
  viewed?: InteractionName;
}

/** Describes a page from its path alone. */
export function measuredPage(path: string): MeasuredPage {
  const [section = '', page, item] = path
    .replace(/\.html$/, '')
    .split('/')
    .filter(Boolean);
  if (section === 'services')
    return {
      group: !page ? 'services' : item ? 'service_location' : 'service',
      parameters: page ? { service: page } : {},
    };
  if (section === 'templates') {
    // /templates/website/motion/gym-06/ is a demonstration of a fictional business.
    const category = page === 'website' ? item : page;
    return {
      group: /-\d{2}\/?$/.test(path) ? 'template_demo' : 'template_gallery',
      parameters: category ? { template_category: category } : {},
    };
  }
  if (section === 'work') {
    const client = !!page?.startsWith('client-');
    return {
      group: !page ? 'work' : client ? 'case_study' : 'concept_project',
      parameters: {},
      ...(client && { viewed: 'case_study_viewed' as const }),
    };
  }
  const group = legalPages.has(section)
    ? 'legal'
    : Object.hasOwn(sections, section)
      ? sections[section]
      : 'other';
  return {
    group,
    parameters: {},
    ...(group === 'pricing' && { viewed: 'pricing_viewed' as const }),
    ...(group === 'promo' && { viewed: 'promo_viewed' as const }),
  };
}

/** Where a link to one of our own forms leads. */
export function enquiryDestination(path: string) {
  const page = path.split('/')[1];
  if (page === 'start' || page === 'enquiry') return 'enquiry';
  if (page === 'contact') return 'contact';
  return page === 'book' ? 'booking' : undefined;
}
