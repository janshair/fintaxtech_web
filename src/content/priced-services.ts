import type { ServiceId } from '../lib/types';

/**
 * Services whose pages, including location pages, show packages and prices.
 * scripts/check-output.mjs rejects prices on any other service page, so add a service
 * here when its page starts to show them.
 */
export const pricedServices: readonly ServiceId[] = [
  'branding',
  'websites',
  'mobile-apps',
  'ai-automation',
  'seo',
];
