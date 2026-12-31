import { company } from './site';
import { featuredWork, publishedApps } from './work';

/**
 * Facts a visitor can check for themselves, shown near prices and contact forms.
 * Add only what a public page confirms. Client feedback is not repeated here.
 */
export const businessProof = {
  title: 'Check who you are dealing with',
  facts: [
    {
      label: 'Registered company',
      value: company.legal,
      note: `Company ${company.number}, Dundee, Scotland`,
      link: { href: company.registryURL, label: `Check on ${company.registryName}` },
    },
    {
      label: 'Client project',
      value: featuredWork.name,
      note: 'Website, branding and automation',
      link: { href: featuredWork.route, label: 'See the project' },
    },
    {
      label: 'Our own apps',
      value: publishedApps.map(({ name }) => name.split(':')[0]).join(' and '),
      note: 'Published on Google Play and the App Store',
      link: { href: '/work/#published-apps', label: 'See our apps' },
    },
  ],
};

/** The label shown on each kind of work, so nobody mistakes an example for a client. */
export const workKinds = {
  client: 'Client project',
  product: 'FinTaxTech product',
  demo: 'Demo with an invented business',
} as const;
