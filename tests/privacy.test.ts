import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pages } from '../src/content/pages';
import { googlePrivacyLinks, ui } from '../src/content/site';

const text = (slug: string) => pages[slug].sections.flat().join('\n');
const links = (slug: string) =>
  Object.values(pages[slug].links ?? {})
    .flat()
    .map(([, href]) => href);
const source = (path: string) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

describe('privacy and cookie pages', () => {
  it('names the company, the reasons, the recipients and the rights', () => {
    for (const detail of [
      'SC807896',
      'legitimate interest',
      'only with your consent',
      'Google Sheets enquiry register',
      'Google Calendar event',
      'GitHub hosts this website',
      'outside the UK',
      'object at any time',
      'withdraw consent',
      'within 30 days',
      'Information Commissioner’s Office',
    ])
      expect(text('privacy')).toContain(detail);
  });

  it('states the same analytics retention on both pages', () => {
    expect(text('privacy')).toContain('up to 14 months');
    expect(text('cookies')).toContain('up to 14 months');
  });

  it('links to the pages Google asks for, also beside the advertising choice', () => {
    for (const [, href] of googlePrivacyLinks) {
      expect(links('privacy')).toContain(href);
      expect(links('cookies')).toContain(href);
    }
    expect(source('src/components/Consent.astro')).toContain('googlePrivacyLinks');
  });

  it('attaches every link to a section that exists', () => {
    for (const page of Object.values(pages))
      for (const title of Object.keys(page.links ?? {}))
        expect(page.sections.map(([name]) => name)).toContain(title);
  });

  it('names every template demonstration that saves something on the device', () => {
    for (const [name, folder] of [
      ['physiotherapy', 'physio-28'],
      ['optician', 'optical-27'],
      ['dental', 'dental-26'],
      ['photography', 'photography-25'],
      ['electrical', 'electrical-24'],
      ['dog grooming', 'grooming-23'],
    ]) {
      expect(source(`src/pages/templates/website/3d/${folder}/_runtime/memory.ts`)).toContain(
        'localStorage.setItem',
      );
      expect(text('cookies')).toContain(name);
    }
  });

  it('keeps the legal review warning on every policy page', () => {
    expect(ui.draftLegal).toContain('Final legal review is still pending');
    for (const slug of ['privacy', 'cookies', 'terms', 'service-payment-terms'])
      expect(pages[slug].legal).toBe(true);
  });

  it('links to the privacy notice beside every form that sends details', () => {
    for (const path of [
      'src/components/ContactForm.astro',
      'src/components/BookingForm.astro',
      'src/components/templates/DemoPreview.astro',
    ])
      expect(source(path)).toContain('href="/privacy/"');
    expect(source('src/scripts/questionnaire.ts')).toContain("privacyLink.href = '/privacy/'");
  });
});
