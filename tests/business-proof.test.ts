import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { businessProof, workKinds } from '../src/content/business-proof';
import { company, ui } from '../src/content/site';
import { featuredWork, publishedApps } from '../src/content/work';
import { showcaseIndex } from '../src/data/showcase';

const root = new URL('../src/', import.meta.url).pathname;
const source = (path: string) => readFileSync(root + path, 'utf8');
const [registered, client, apps] = businessProof.facts;

describe('evidence near prices and contact forms', () => {
  it('links every fact to a page where the visitor can check it', () => {
    expect(registered.value).toBe(company.legal);
    expect(registered.note).toContain(company.number);
    expect(registered.link.href).toBe(company.registryURL);
    expect(company.registryURL.endsWith(`/${company.number}`)).toBe(true);
    expect(ui.registration).toContain(company.number);
    expect(client).toMatchObject({ value: featuredWork.name, link: { href: featuredWork.route } });
    for (const { name, playStoreUrl, appStoreUrl } of publishedApps) {
      expect(apps.value).toContain(name.split(':')[0]);
      expect(playStoreUrl).toMatch(/^https:\/\/play\.google\.com\//);
      expect(appStoreUrl).toMatch(/^https:\/\/apps\.apple\.com\//);
    }
    expect(source('components/PublishedApps.astro')).toContain('id="published-apps"');
  });

  it('makes no claim that needs outside proof', () => {
    expect(JSON.stringify(businessProof)).not.toMatch(
      /award|certified|partner|trusted|rated|reviews?|best|leading|guarantee|\d+%/i,
    );
  });

  it('appears beside the prices, the contact form and the booking form', () => {
    for (const path of [
      'components/PricingPackages.astro',
      'pages/[slug].astro',
      'pages/book.astro',
    ])
      expect(source(path), path).toContain('<BusinessProof />');
    const priced = globSync('components/services/*Service.astro', { cwd: root });
    expect(priced).toHaveLength(5);
    for (const path of [...priced, 'pages/services/custom-software.astro'])
      expect(source(path), path).toContain('<CompanyCheck />');
  });
});

describe('kinds of work', () => {
  it('gives client work, our own apps, concepts and demos different labels', () => {
    const labels = [...Object.values(workKinds), showcaseIndex.concepts.badge];
    expect(new Set(labels).size).toBe(4);
    expect(source('pages/work/index.astro')).toContain('{workKinds.client}');
    expect(source('components/PublishedApps.astro')).toContain('{workKinds.product}');
    expect(source('components/templates/TemplateCard.astro')).toContain('{workKinds.demo}');
  });

  it('says the businesses are invented before the first template', () => {
    const head = source('components/templates/GalleryHead.astro');
    expect(head).toContain('{gallery.note}');
    for (const kind of ['3d', 'motion', 'landing', 'placeholder']) {
      const page = source(`pages/templates/website/${kind}/index.astro`);
      // The 3D and motion pages share a top section, which shows the note.
      const note = page.search(/\{c\.note\}|<GalleryHead gallery=\{c\} \/>/);
      expect(note, kind).toBeGreaterThan(-1);
      expect(note, kind).toBeLessThan(page.indexOf('<TemplateCard'));
    }
  });

  it('says well-known logos are references, wherever they appear', () => {
    const pages = globSync('pages/templates/branding/**/*.astro', { cwd: root }).filter((path) =>
      source(path).includes('referencePath'),
    );
    expect(pages.length).toBeGreaterThan(2);
    for (const path of pages) expect(source(path), path).toContain('{logoReferenceNote}');
  });
});
