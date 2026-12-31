import { contactServices, type ContactServiceId } from '../content/contact-services';

/** Sections of the site that name a service differently from the contact form. */
const otherNames: Record<string, ContactServiceId> = {
  website: 'websites',
  mobile: 'mobile-apps',
  'prompt-services': 'ai-automation',
};

function known(value: string | null | undefined): ContactServiceId | undefined {
  const id = (value && Object.hasOwn(otherNames, value) && otherNames[value]) || value;
  return contactServices.find((service) => service.id === id)?.id;
}

/**
 * The service to choose for a visitor in advance: the one named in the link, such as
 * /contact/?service=websites, or the one on the FinTaxTech page they came from.
 */
export function contactService(
  search: string,
  referrer: string,
  origin: string,
): ContactServiceId | undefined {
  const named = known(new URLSearchParams(search).get('service'));
  if (named || !referrer.startsWith(origin + '/')) return named;
  const previous = new URL(referrer);
  const [section, page] = previous.pathname.split('/').filter(Boolean);
  if (['services', 'estimate', 'templates'].includes(section)) return known(page);
  return section === 'enquiry' ? known(previous.searchParams.get('service')) : undefined;
}
