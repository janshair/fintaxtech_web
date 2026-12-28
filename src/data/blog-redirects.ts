/**
 * Blog addresses that were live and then changed. On 6 Dec 2026 a push replaced three
 * published articles, and the daily routine republished two of them under new slugs.
 * Search engines had already indexed the old addresses, so each keeps a noindex
 * redirect page. Never delete an entry: links to the old address can arrive at any time.
 */
const redirect = (oldSlug: string, newSlug: string, name: string) => ({
  route: `/blog/${oldSlug}/`,
  destination: `/blog/${newSlug}/`,
  title: `Continue to ${name}`,
  message: 'This article has moved. Follow the link below if you are not redirected automatically.',
  label: `Read ${name}`,
});

export const blogRedirects = [
  redirect(
    'ai-tool-ownership-handover-and-documentation',
    'who-owns-an-ai-tool-after-it-is-built',
    'Who Owns an AI Tool After It Is Built?',
  ),
  redirect(
    'making-tax-digital-receipts-and-invoices',
    'making-tax-digital-paperwork-receipts-invoices',
    'Making Tax Digital and Your Paperwork',
  ),
];
