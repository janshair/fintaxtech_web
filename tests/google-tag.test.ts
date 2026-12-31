import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  eventParameters,
  packageId,
  parameterValues,
  safeParameters,
} from '../src/content/analytics-events';
import { googleTagConfig } from '../src/content/google-tag';
import { pricingGroups } from '../src/content/pricing';
import { services } from '../src/content/services';
import { enquiryDestination, isPrivatePath, measuredPage } from '../src/lib/measured-page';
import { campaignQuery, readCampaign } from '../src/lib/campaign';
import { directAds } from './mocks/tracking';

const off = {
  measurementId: undefined,
  adsId: undefined,
  conversionLabels: {},
  debug: false,
  enquiryAttribution: false,
};

describe('tracking settings', () => {
  it('stays off when settings are missing, empty, placeholders or invalid', () => {
    expect(googleTagConfig({})).toEqual(off);
    for (const id of [
      '',
      ' ',
      'G-XXXXXXXXXX',
      'g-abc1234567',
      'UA-12345-1',
      'G-12"><script>',
      'AW-1',
    ])
      expect(googleTagConfig({ PUBLIC_GA4_MEASUREMENT_ID: id }), id).toEqual(off);
    for (const id of ['', 'AW-XXXXXXXXXX', 'AW-TEST456', 'AW-12', '123456789'])
      expect(googleTagConfig({ ...directAds, PUBLIC_GOOGLE_ADS_ID: id }), id).toEqual(off);
  });
  it('accepts a real measurement ID by itself', () => {
    expect(googleTagConfig({ PUBLIC_GA4_MEASUREMENT_ID: ' G-AB12CD34EF ' })).toEqual({
      ...off,
      measurementId: 'G-AB12CD34EF',
    });
  });
  it('ignores Google Ads settings unless the mode is exactly "direct"', () => {
    for (const mode of [undefined, '', 'ga4_import', 'Direct', 'both'])
      expect(
        googleTagConfig({ ...directAds, PUBLIC_GOOGLE_ADS_CONVERSION_MODE: mode }),
        mode,
      ).toEqual(off);
    expect(googleTagConfig(directAds)).toEqual({
      ...off,
      adsId: 'AW-123456789',
      conversionLabels: {
        project_enquiry: 'enquiry_label',
        contact_form: 'contact_label',
        consultation_booking: 'booking_label',
      },
    });
  });
  it('drops an invalid label and needs at least one valid label', () => {
    const labels = {
      PUBLIC_GOOGLE_ADS_ENQUIRY_LABEL: 'XXXXXXXXXX',
      PUBLIC_GOOGLE_ADS_CONTACT_LABEL: 'has spaces in it',
      PUBLIC_GOOGLE_ADS_BOOKING_LABEL: 'AbC-D_efG123',
    };
    expect(googleTagConfig({ ...directAds, ...labels }).conversionLabels).toEqual({
      consultation_booking: 'AbC-D_efG123',
    });
    expect(
      googleTagConfig({ ...directAds, ...labels, PUBLIC_GOOGLE_ADS_BOOKING_LABEL: '' }),
    ).toEqual(off);
  });
  it('switches on the optional extras only with their exact values', () => {
    expect(
      googleTagConfig({ PUBLIC_ANALYTICS_DEBUG: '1', PUBLIC_ENQUIRY_ATTRIBUTION: 'true' }),
    ).toEqual(off);
    expect(
      googleTagConfig({ PUBLIC_ANALYTICS_DEBUG: 'true', PUBLIC_ENQUIRY_ATTRIBUTION: 'script-v4' }),
    ).toEqual({ ...off, debug: true, enquiryAttribution: true });
  });
});

describe('event list', () => {
  it('matches the services and packages the site publishes', () => {
    expect(parameterValues.service).toEqual(expect.arrayContaining(services.map(({ id }) => id)));
    expect([...parameterValues.package_id].sort()).toEqual(
      pricingGroups.flatMap(({ packages }) => packages.map(({ name }) => packageId(name))).sort(),
    );
  });
  it('drops parameters an event does not accept and values that are not listed', () => {
    expect(
      safeParameters('question_step_completed', {
        service: 'websites',
        enquiry_stage: 'first',
        step_number: 3,
        answer: 'private answer',
        email: 'private@example.com',
      }),
    ).toEqual({ service: 'websites', enquiry_stage: 'first', step_number: 3 });
    expect(
      safeParameters('generate_lead', {
        lead_type: 'private@example.com',
        service: 'Website for Private Name',
        value: 500,
      }),
    ).toEqual({});
    for (const step_number of [0, 61, 1.5, '3'])
      expect(safeParameters('question_step_completed', { step_number })).toEqual({});
  });
  it('uses names Google accepts', () => {
    for (const name of [...Object.keys(eventParameters), ...Object.keys(parameterValues)])
      expect(name).toMatch(/^[a-z][a-z_]{0,39}$/);
  });
});

describe('page types', () => {
  it.each([
    ['/', 'home', {}],
    ['/services/', 'services', {}],
    ['/services/websites/', 'service', { service: 'websites' }],
    ['/services/websites/dundee/', 'service_location', { service: 'websites' }],
    ['/enquiry/', 'enquiry', {}],
    ['/work/client-01/', 'case_study', {}],
    ['/work/garage/', 'concept_project', {}],
    ['/safos/', 'own_product', {}],
    ['/templates/website/motion/', 'template_gallery', { template_category: 'motion' }],
    ['/templates/website/motion/gym-06/', 'template_demo', { template_category: 'motion' }],
    ['/templates/website/3d/garden-18/', 'template_demo', { template_category: '3d' }],
    ['/404.html', 'other', {}],
    ['/constructor/', 'other', {}],
  ])('describes %s', (path, group, parameters) => {
    expect(measuredPage(path)).toMatchObject({ group, parameters });
  });
  it('puts the tag once on every page that has its own document', () => {
    const pages = readdirSync('src/pages', { recursive: true, encoding: 'utf8' })
      .filter((path) => path.endsWith('.astro'))
      .map((path) => [path, readFileSync(`src/pages/${path}`, 'utf8')])
      .filter(([, source]) => /<html\b/.test(source));
    expect(pages.length).toBeGreaterThan(20);
    for (const [path, source] of pages)
      expect(source.match(/<GoogleTag \/>/g), path).toHaveLength(1);
  });
  it('knows private pages and the links to our own forms', () => {
    for (const path of ['/client/logo-brief', '/client/', '/unsub/', '/unsub', '/forms/'])
      expect(isPrivatePath(path), path).toBe(true);
    for (const path of ['/', '/clients/', '/enquiry/', '/pricing/'])
      expect(isPrivatePath(path), path).toBe(false);
    expect(
      ['/start/', '/enquiry/', '/contact/', '/book/', '/blog/'].map(enquiryDestination),
    ).toEqual(['enquiry', 'enquiry', 'contact', 'booking', undefined]);
  });
});

describe('campaign details', () => {
  const clicked = 'EAIaIQobChMI_test-click';
  it('keeps only approved parameters with safe values', () => {
    expect(
      readCampaign(
        `?utm_source=google&utm_medium=cpc&utm_campaign=dundee&utm_id=21034567890&utm_term=web+design+dundee&gclid=${clicked}&email=a@b.co&name=Private&ref=L-1`,
      ),
    ).toEqual({
      utm_source: 'google',
      utm_medium: 'cpc',
      utm_campaign: 'dundee',
      utm_id: '21034567890',
      utm_term: 'web design dundee',
      gclid: clicked,
    });
  });
  it.each([
    'private@example.com',
    'private%40example.com',
    '07700 900123',
    '+447700900123',
    '%2B44 20 7946 0958',
    'call-07700-900123',
    'https://example.com/?a=b',
    '<script>',
    'a'.repeat(101),
    ' ',
  ])('drops the label %s', (value) => {
    expect(readCampaign(`?utm_campaign=${value}`)).toEqual({});
  });
  it('drops malformed click IDs', () => {
    for (const value of ['short', 'a@b.example.com', 'x'.repeat(251)])
      expect(readCampaign(`?gclid=${value}&gbraid=${value}&wbraid=${value}`)).toEqual({});
  });
  it('replaces a click ID with its source when advertising is not allowed', () => {
    const campaign = readCampaign(`?gbraid=${clicked}`);
    expect(campaignQuery(campaign, true)).toBe(`gbraid=${clicked}`);
    expect(campaignQuery(campaign, false)).toBe('utm_source=google&utm_medium=cpc');
    const named = readCampaign(`?gclid=${clicked}&utm_source=google&utm_medium=paid`);
    expect(campaignQuery(named, false)).toBe('utm_source=google&utm_medium=paid');
    expect(campaignQuery({}, false)).toBe('');
  });
});
