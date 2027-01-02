import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eventParameters, safeParameters } from '../src/content/analytics-events';
import { motionIndustryPages } from '../src/content/motion-industries';
import { threeDIndustryPages } from '../src/content/three-d-industries';
import { previewAddress, previewMessage } from '../src/lib/demo-preview';
import { measuredPage } from '../src/lib/measured-page';

const source = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const form = source('components/templates/DemoPreview.astro');
const demo = 'https://fintaxtech.co.uk/templates/website/3d/juice-bar-05/';

describe('seeing your own business on a demo', () => {
  it('puts the business name and town in the address the demo reads', () => {
    const url = new URL(previewAddress(demo, { business: 'Nails & Co', town: 'Perth' }));
    expect(url.pathname).toBe('/templates/website/3d/juice-bar-05/');
    expect(Object.fromEntries(url.searchParams)).toEqual({ name: 'Nails & Co', area: 'Perth' });
    expect(previewAddress(demo, { business: 'Ann', town: '' })).toBe(demo + '?name=Ann');
  });

  it('keeps the version of a demo that a trade page chooses', () => {
    const chosen = previewAddress(demo + '?type=example', { business: 'Ann', town: '' });
    expect(chosen).toBe(demo + '?type=example&name=Ann');
  });

  it('tells the team which demo it was and what the visitor saw', () => {
    const message = previewMessage('Tumble Cup', { business: 'Ann', town: '' }, demo);
    expect(message).toMatch(/^Demo preview: Tumble Cup\n/);
    expect(message).not.toContain('Town');
    expect(message).toContain(demo);
  });

  it('asks for the business name, email address and phone number, but not the town', () => {
    const field = (name: string) => form.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`))![0];
    for (const name of ['business', 'email', 'phone']) expect(field(name)).toContain('required');
    expect(field('town')).not.toContain('required');
  });

  it('offers the clean sample route before submission and a recovery path on failure', () => {
    expect(form).toContain('id="dp-sample" data-template-preview');
    expect(form).toContain("('#dp-sample')!.href = link.href");
    expect(form).toContain('<a id="dp-open">open the demo without sending them</a>');
  });

  it('keeps the direct sample and optional enquiry separate on every trade page', () => {
    const guide = source('components/templates/IndustryGuide.astro');
    expect(guide.match(/href=\{demoHref\} data-demo-preview=\{design\}/g)).toHaveLength(1);
    expect(guide).toContain('href={demoHref} data-template-preview');
    expect(guide).toContain('<DemoPreview />');
  });

  it('offers personalisation alongside the sample on each catalogue card', () => {
    const gallery = source('pages/templates/website/3d/index.astro');
    expect(gallery).toMatch(/<TemplateCard[^>]*\saskBusiness/);
    expect(gallery).toContain('<DemoPreview />');
    expect(source('components/templates/TemplateCard.astro')).toContain('data-demo-preview={`');
  });

  it('counts opening and sending in Analytics without saying who it was', () => {
    for (const event of ['demo_form_opened', 'demo_preview_requested'] as const) {
      expect(form).toContain(`track('${event}', parameters)`);
      expect(eventParameters[event]).toEqual(['template_category']);
      for (const { route } of [...threeDIndustryPages, ...motionIndustryPages]) {
        const { parameters } = measuredPage(route);
        expect(
          safeParameters(event, { ...parameters, name: 'Ann', phone: '07700 900123' }),
        ).toEqual({ template_category: route.split('/')[3] });
      }
    }
    // A demo preview is not counted as an enquiry, so it cannot inflate the lead figures.
    expect(form).not.toContain('trackLead');
  });
});
