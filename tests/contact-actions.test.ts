import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contactServices, quoteForms } from '../src/content/contact-services';
import { pricingGroups } from '../src/content/pricing';
import { quoteLinks, services } from '../src/content/services';
import { booking, ui } from '../src/content/site';
import { motionGallery, threeDGallery } from '../src/content/templates';
import { enquiryDestination } from '../src/lib/measured-page';

const source = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

describe('contact buttons', () => {
  it('opens the enquiry for the service on the page', () => {
    for (const { id } of services) expect(quoteLinks[id].href, id).toBe(`/enquiry/?service=${id}`);
    // The online questions do not cover custom software.
    expect(quoteLinks['custom-software'].href).toBe('/contact/');
  });

  it('counts every contact button as an enquiry link', () => {
    const destination = (href: string) => enquiryDestination(href.split('?')[0]);
    expect(destination(booking.route)).toBe('booking');
    expect(destination(quoteLinks['custom-software'].href)).toBe('contact');
    for (const { id } of services) expect(destination(quoteLinks[id].href), id).toBe('enquiry');
  });

  it('says what each button does and never calls a consultation free', () => {
    const labels = [booking.label, ui.start, ...Object.values(quoteLinks).map((q) => q.label)];
    expect(new Set(labels).size).toBe(labels.length);
    for (const label of labels) expect(label).toMatch(/^(?:Book|Request|Get) an? /);
    const wording = [
      booking.description,
      booking.intro,
      booking.expectation,
      ...labels,
      ...Object.values(quoteForms).flatMap((form) => Object.values(form)),
    ];
    for (const text of wording) expect(text).not.toMatch(/\bfree\b/i);
  });

  it('puts the quote form at the top of every service page, with the service already chosen', () => {
    const hero = source('components/services/ServiceHero.astro');
    expect(hero).toContain('<QuoteCard service={service} />');
    expect(source('components/QuoteCard.astro')).toContain('<ContactForm quoteFor={service} ');
    const pages = {
      websites: 'WebsiteService',
      branding: 'BrandingService',
      'mobile-apps': 'MobileAppService',
      'ai-automation': 'AutomationService',
      seo: 'SeoService',
    };
    for (const { id } of services) {
      const page = source(`components/services/${pages[id]}.astro`);
      const top = page.slice(page.indexOf('<ServiceHero'), page.indexOf('<slot name="after-hero"'));
      expect(top, id).toContain(`service="${id}"`);
      // The label is saved with the enquiry, and the choice must exist to be sent.
      expect(contactServices.map((service) => service.id)).toContain(id);
      expect(quoteForms[id].title, id).toMatch(/^Get an? .+ quote$/);
      // The longer questions stay available at the end of the page.
      expect(page).toContain(`<ServiceNextStep service="${id}" />`);
    }
    const software = source('pages/services/custom-software.astro');
    expect(software).toMatch(/<ServiceHero\s+service="custom-software"/);
    const forms = Object.values(quoteForms);
    for (const field of ['title', 'example'] as const)
      expect(new Set(forms.map((form) => form[field])).size).toBe(forms.length);
  });

  it('puts the website quote form at the top of the 3D and motion template pages', () => {
    const head = source('components/templates/GalleryHead.astro');
    expect(head).toMatch(/<QuoteCard\s+service="websites"/);
    for (const [folder, gallery] of [
      ['3d', threeDGallery],
      ['motion', motionGallery],
    ] as const) {
      const page = source(`pages/templates/website/${folder}/index.astro`);
      expect(page.match(/<GalleryHead gallery=\{c\} \/>/g), folder).toHaveLength(1);
      // Where "See the templates" goes on a phone.
      expect(page).toContain('id="templates"');
      // This form sends, so the note must be about the forms inside the demos.
      expect(gallery.note).toContain('sample forms inside them do not');
      expect(gallery.quotePrompt).toContain('which template');
    }
    expect(threeDGallery.quoteExample).not.toBe(motionGallery.quoteExample);
  });

  it('labels the price calculators as estimates, because they send nothing', () => {
    for (const { estimate } of pricingGroups)
      if (estimate.href.startsWith('/estimate/')) expect(estimate.label).toMatch(/estimate$/);
    expect(source('components/PricingPackages.astro')).toContain('{group.estimate.label}');
  });
});
