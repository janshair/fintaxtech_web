import { afterEach, describe, expect, it, vi } from 'vitest';
import { closePage, directAds, ga4, openPage } from './mocks/tracking';

afterEach(closePage);

const both = { stored: { 'ftt:consent': 'accepted-v3' } };
const consentUpdates = (page: Awaited<ReturnType<typeof openPage>>) =>
  page.calls.filter(([command]) => command === 'consent').map(([, , state]) => state);
const configured = (page: Awaited<ReturnType<typeof openPage>>) =>
  page.calls.filter(([command]) => command === 'config').map(([, id]) => id);
const clicked = 'EAIaIQobChMI_test-click';

describe('consent', () => {
  it('requests and sends nothing before a choice or after a rejection', async () => {
    const page = await openPage();
    page.initAnalytics();
    page.track('questionnaire_started');
    page.trackLead('contact_form');
    page.allow(false, false);
    page.track('questionnaire_started');
    expect(page.scripts).toEqual([]);
    expect(page.calls).toEqual([]);
    expect(page.storage.get('ftt:consent')).toBe('rejected');
  });

  it('allows analytics without allowing advertising', async () => {
    const page = await openPage({ env: { ...ga4, ...directAds } });
    page.allow(true, false);
    expect(consentUpdates(page)).toEqual([
      {
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      },
    ]);
    expect(configured(page)).toEqual(['G-TEST123']);
    page.trackLead('contact_form', { service: 'websites' });
    expect(page.events('generate_lead')).toHaveLength(1);
    expect(page.events('conversion')).toEqual([]);
  });

  it('allows advertising without allowing analytics', async () => {
    const page = await openPage({ env: { ...ga4, ...directAds } });
    page.allow(false, true);
    expect(consentUpdates(page)).toEqual([
      {
        analytics_storage: 'denied',
        ad_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted',
      },
    ]);
    expect(configured(page)).toEqual(['AW-123456789']);
    page.trackLead('contact_form');
    expect(page.events().map(({ event }) => event)).toEqual(['conversion']);
  });

  it('loads nothing for advertising alone when Google Ads imports from GA4', async () => {
    const page = await openPage();
    page.allow(false, true);
    expect(page.scripts).toEqual([]);
    expect(page.calls).toEqual([]);
  });

  it('loads one script however often the choice changes, and never replays earlier actions', async () => {
    const page = await openPage({ env: { ...ga4, ...directAds } });
    page.initAnalytics();
    page.initAnalytics();
    page.track('contact_form_started');
    page.allow();
    page.allow(false, false);
    page.track('contact_form_started');
    page.allow();
    expect(page.scripts).toEqual([
      { src: 'https://www.googletagmanager.com/gtag/js?id=G-TEST123', async: true },
    ]);
    expect(configured(page)).toEqual(['G-TEST123', 'AW-123456789']);
    expect(page.events().map(({ event }) => event)).toEqual(['page_view']);
  });

  it('stops at once when consent is withdrawn and removes what Google stored', async () => {
    const page = await openPage({
      ...both,
      stored: { 'ftt:consent': 'accepted-v3', 'ftt:theme': 'dark', _gcl_ls: 'click' },
      cookies: ['_ga', '_ga_TEST123', '_gcl_au', '_gcl_aw', 'other'],
    });
    page.initAnalytics();
    page.allow(true, false);
    expect([...page.jar]).toEqual(['_ga', '_ga_TEST123', 'other']);
    expect(page.storage.has('_gcl_ls')).toBe(false);
    page.allow(false, false);
    expect([...page.jar]).toEqual(['other']);
    expect((window as any)['ga-disable-G-TEST123']).toBe(true);
    expect(consentUpdates(page).at(-1)).toMatchObject({ analytics_storage: 'denied' });
    const sent = page.events().length;
    page.track('theme_changed');
    page.trackLead('contact_form');
    expect(page.events()).toHaveLength(sent);
    expect(page.storage.get('ftt:theme')).toBe('dark');
  });

  it('asks again after an earlier combined acceptance but keeps an earlier rejection', async () => {
    for (const [value, expected] of [
      ['accepted-v2', null],
      ['accepted', null],
      ['constructor', null],
      ['rejected', { analytics: false, advertising: false }],
      ['analytics-v3', { analytics: true, advertising: false }],
    ] as const) {
      const page = await openPage({ stored: { 'ftt:consent': value } });
      const { readConsent } = await import('../src/lib/consent');
      expect(readConsent(), value).toEqual(expected);
      page.initAnalytics();
      expect(page.scripts, value).toHaveLength(value === 'analytics-v3' ? 1 : 0);
    }
  });

  it('follows a withdrawal made in another tab or while the page was in the back/forward cache', async () => {
    for (const [name, event] of [
      ['storage', { key: 'ftt:consent' }],
      ['pageshow', { persisted: true }],
    ] as const) {
      const page = await openPage(both);
      page.initAnalytics();
      page.storage.set('ftt:consent', 'rejected');
      page.emit(name, event);
      page.track('theme_changed');
      expect(page.events('theme_changed'), name).toEqual([]);
      expect(page.currentConsent(), name).toEqual({ analytics: false, advertising: false });
    }
  });

  it('works for this page when the browser blocks storage', async () => {
    const page = await openPage({ blockedStorage: true });
    page.initAnalytics();
    page.allow();
    page.track('theme_changed');
    expect(page.events().map(({ event }) => event)).toEqual(['page_view', 'theme_changed']);
    page.allow(false, false);
    page.track('theme_changed');
    expect(page.events()).toHaveLength(2);
  });
});

describe('page views', () => {
  it('sends one per page, with its type, before any other event', async () => {
    const page = await openPage({ ...both, canonical: '/services/websites/' });
    page.initAnalytics();
    page.allow(true, false);
    page.allow();
    expect(page.events()).toEqual([
      {
        event: 'page_view',
        page_location: 'https://fintaxtech.co.uk/services/websites/',
        page_referrer: '',
        page_title: 'Page title | FinTaxTech',
        content_group: 'service',
        service: 'websites',
        send_to: 'G-TEST123',
      },
    ]);
    expect(page.calls.find(([command]) => command === 'config')![2]).toMatchObject({
      send_page_view: false,
      allow_google_signals: false,
    });
  });

  it('gives Google the page details before its tag starts, so it sends no page view of its own', async () => {
    const page = await openPage({ ...both, search: '?name=Private+Name&utm_source=google' });
    page.initAnalytics();
    const commands = page.calls.map(([command]) => command);
    expect(commands).toEqual(['consent', 'set', 'js', 'config', 'event']);
    const settings = page.calls[commands.indexOf('set')][1];
    expect(settings).toMatchObject({
      send_page_view: false,
      allow_google_signals: false,
      page_referrer: '',
      page_title: 'Page title | FinTaxTech',
    });
    expect((settings as any).page_location).toMatch(/\?utm_source=google$/);
    expect(page.calls.find(([command]) => command === 'config')![2]).toEqual(settings);
  });

  it.each([
    ['/pricing/', 'pricing_viewed'],
    ['/promo/', 'promo_viewed'],
    ['/work/client-01/', 'case_study_viewed'],
  ])('adds the view of %s once', async (canonical, viewed) => {
    const page = await openPage({ ...both, canonical });
    page.initAnalytics();
    page.allow();
    expect(page.events().map(({ event }) => event)).toEqual(['page_view', viewed]);
  });

  it('keeps personal details in the address, title and referrer away from Google', async () => {
    const page = await openPage({
      ...both,
      canonical: '/404.html',
      path: '/private@example.com/',
      search: '?name=Private+Name&phone=07700900123&utm_campaign=private@example.com',
      referrer: 'https://www.google.com/search?q=private+search',
    });
    page.initAnalytics();
    page.click('tel:07700900123');
    expect(page.events('page_view')).toEqual([
      expect.objectContaining({
        page_location: 'https://fintaxtech.co.uk/404.html',
        page_referrer: 'https://www.google.com/',
      }),
    ]);
    expect(JSON.stringify(page.calls)).not.toMatch(/private|07700/i);
  });

  it.each([
    ['a private brief', { canonical: '/client/logo-brief/' }],
    ['a private address with another canonical', { path: '/client/x', canonical: '/404.html' }],
    ['the unsubscribe page', { canonical: '/unsub/' }],
    ['the list of briefs', { canonical: '/forms/' }],
    ['a page that redirects', { redirects: true }],
    ['an old link that opens the questionnaire', { canonical: '/start/', search: '?service=seo' }],
    ['a copy on another host', { host: 'localhost' }],
    ['a page without the tag', { gtag: null }],
    ['a site without IDs', { env: {} }],
    ['a site with placeholder IDs', { env: { PUBLIC_GA4_MEASUREMENT_ID: 'G-XXXXXXXXXX' } }],
  ])('never measures %s', async (_name, options) => {
    const page = await openPage({ ...both, ...options });
    page.initAnalytics();
    page.allow();
    page.track('theme_changed');
    page.trackLead('contact_form');
    page.click('tel:+441382000000');
    expect(page.scripts).toEqual([]);
    expect(page.calls).toEqual([]);
  });

  it('measures another host only in debug mode, and marks the events', async () => {
    const page = await openPage({
      ...both,
      host: 'localhost',
      env: { ...ga4, PUBLIC_ANALYTICS_DEBUG: 'true' },
    });
    page.initAnalytics();
    expect(page.events('page_view')).toEqual([expect.objectContaining({ debug_mode: true })]);
  });
});

describe('campaigns', () => {
  const search = `?gclid=${clicked}&utm_campaign=spring&name=Private`;
  const address = (page: Awaited<ReturnType<typeof openPage>>) =>
    page.events('page_view')[0].page_location;

  it('sends the click ID only with advertising consent', async () => {
    const page = await openPage({ search });
    page.allow(true, false);
    expect(address(page)).toBe(
      'https://fintaxtech.co.uk/?utm_campaign=spring&utm_source=google&utm_medium=cpc',
    );
    expect(JSON.stringify(page.calls)).not.toContain(clicked);
    const allowed = await openPage({ search });
    allowed.allow();
    expect(address(allowed)).toBe(`https://fintaxtech.co.uk/?utm_campaign=spring&gclid=${clicked}`);
  });

  it('finds the campaign on the previous page when consent is given on the second', async () => {
    const referrer = `https://fintaxtech.co.uk/services/${search}`;
    const page = await openPage({ canonical: '/pricing/', referrer });
    page.initAnalytics();
    page.allow();
    expect(address(page)).toBe(
      `https://fintaxtech.co.uk/pricing/?utm_campaign=spring&gclid=${clicked}`,
    );
    // With consent already given, the first page reported it.
    const later = await openPage({ ...both, canonical: '/pricing/', referrer });
    later.initAnalytics();
    expect(address(later)).toBe('https://fintaxtech.co.uk/pricing/');
    // Another site's address is never read for a campaign.
    const other = await openPage({ referrer: `https://example.com/${search}` });
    other.allow();
    expect(address(other)).toBe('https://fintaxtech.co.uk/');
  });

  it('saves no campaign in the browser unless attribution is switched on', async () => {
    const page = await openPage({ search });
    page.allow();
    const { enquiryAttribution } = await import('../src/lib/attribution');
    expect([...page.storage.keys()]).toEqual(['ftt:consent']);
    expect(enquiryAttribution()).toEqual({});
  });
});

describe('attribution for version 4 of the enquiry script', () => {
  const env = { ...ga4, PUBLIC_ENQUIRY_ATTRIBUTION: 'script-v4' };
  const search = `?gclid=${clicked}&utm_source=google&utm_id=21034567890&utm_term=web+design&utm_content=a&email=private@example.com`;

  it('saves an approved campaign with advertising consent and removes it on withdrawal', async () => {
    const page = await openPage({ env, search, canonical: '/services/websites/' });
    const { enquiryAttribution } = await import('../src/lib/attribution');
    page.initAnalytics();
    page.allow(true, false);
    expect(page.storage.has('ftt:attribution')).toBe(false);
    page.allow();
    expect(JSON.parse(enquiryAttribution().attribution!)).toEqual({
      ad_consent: 'granted',
      landing: '/services/websites/',
      utm_source: 'google',
      utm_id: '21034567890',
      gclid: clicked,
    });
    page.allow(true, false);
    expect(page.storage.has('ftt:attribution')).toBe(false);
    expect(enquiryAttribution()).toEqual({});
  });

  it('expires after 90 days, and a later page without a campaign does not replace it', async () => {
    const page = await openPage({ ...both, env });
    const { captureAttribution, enquiryAttribution } = await import('../src/lib/attribution');
    const day = 24 * 60 * 60 * 1000;
    captureAttribution(search, '/', 0);
    captureAttribution('?ref=x', '/pricing/', day);
    expect(JSON.parse(enquiryAttribution(89 * day).attribution!)).toMatchObject({ landing: '/' });
    expect(enquiryAttribution(90 * day)).toEqual({});
    expect(page.storage.has('ftt:attribution')).toBe(false);
  });

  it('discards a saved value that was changed', async () => {
    for (const value of [
      'not json',
      '{"landing":"/","campaign":"utm_source=private@example.com","expires":1}',
      '{"landing":"https://example.com","campaign":"utm_source=google","expires":1}',
      '{"landing":"/","campaign":"utm_source=google","expires":9e99}',
    ]) {
      const page = await openPage({
        env,
        stored: { 'ftt:consent': 'accepted-v3', 'ftt:attribution': value },
      });
      const { enquiryAttribution } = await import('../src/lib/attribution');
      expect(enquiryAttribution(0), value).toEqual({});
      expect(page.storage.has('ftt:attribution'), value).toBe(false);
    }
  });

  it('adds a field to requests only when switched on, so the current script accepts them', async () => {
    for (const on of [false, true]) {
      const page = await openPage({ env: on ? env : ga4, search });
      const { sendEnquiry } = await import('../src/lib/enquiry-delivery');
      page.allow();
      const fetcher = vi.fn(async (_url: unknown, _init?: RequestInit) =>
        Response.json({ saved: true, reference: 'FTT-1A2B3C4D5E' }),
      );
      await sendEnquiry(
        {
          type: 'contact',
          name: 'A',
          email: 'a@example.com',
          phone: '',
          service: 'B',
          message: 'C',
        },
        '00000000-0000-4000-8000-000000000000',
        fetcher,
      );
      const body = fetcher.mock.calls[0][1]!.body as URLSearchParams;
      expect(body.has('attribution')).toBe(on);
    }
  });
});

describe('leads', () => {
  const env = { ...ga4, ...directAds };
  const reference = 'FTT-1A2B3C4D5E';

  it.each([
    ['project_enquiry', '/enquiry/', 'enquiry_label'],
    ['contact_form', '/contact/', 'contact_label'],
    ['consultation_booking', '/book/', 'booking_label'],
  ] as const)(
    'reports a %s once to GA4 and to its own conversion',
    async (type, canonical, label) => {
      const page = await openPage({ ...both, env, canonical });
      page.initAnalytics();
      page.trackLead(type, { reference });
      page.trackLead(type, { reference });
      page.allow(true, false);
      page.allow();
      expect(page.events('generate_lead')).toEqual([
        expect.objectContaining({ lead_type: type, send_to: 'G-TEST123' }),
      ]);
      expect(page.events('conversion')).toEqual([
        expect.objectContaining({ send_to: `AW-123456789/${label}`, transaction_id: reference }),
      ]);
      expect(page.events('conversion')[0]).not.toHaveProperty('value');
    },
  );

  it('sends nothing to Google Ads in the import mode, even with an ID and labels', async () => {
    const page = await openPage({
      ...both,
      env: { ...env, PUBLIC_GOOGLE_ADS_CONVERSION_MODE: 'ga4_import' },
    });
    page.initAnalytics();
    page.trackLead('contact_form', { reference });
    expect(configured(page)).toEqual(['G-TEST123']);
    expect(page.events('generate_lead')).toHaveLength(1);
    expect(page.events('conversion')).toEqual([]);
  });

  it('skips a conversion without a label and a reference that is not ours', async () => {
    const page = await openPage({
      ...both,
      env: { ...env, PUBLIC_GOOGLE_ADS_BOOKING_LABEL: '' },
    });
    page.initAnalytics();
    page.trackLead('consultation_booking', { reference });
    expect(page.events('conversion')).toEqual([]);
    page.trackLead('contact_form', { reference: 'private@example.com' });
    expect(page.events('conversion')[0]).not.toHaveProperty('transaction_id');
    expect(JSON.stringify(page.calls)).not.toContain('private');
  });

  it('never records a lead or a contact click on a template demonstration', async () => {
    const page = await openPage({
      ...both,
      env,
      canonical: '/templates/website/motion/gym-06/',
      search: '?name=Private+Gym&phone=07700900123',
    });
    page.initAnalytics();
    page.trackLead('contact_form', { reference });
    page.click('tel:07700900123');
    page.click('https://wa.me/447700900123');
    page.click('mailto:private@example.com');
    page.click('/contact/?ref=L-TEST');
    expect(page.events().map(({ event }) => event)).toEqual(['page_view', 'enquiry_link_click']);
    expect(JSON.stringify(page.calls)).not.toMatch(/private|07700|L-TEST/i);
  });
});

describe('interactions', () => {
  it('names clicks without sending the link, and never as a lead', async () => {
    const page = await openPage(both);
    page.initAnalytics();
    page.click('tel:+447700900123');
    page.click('mailto:private@example.com');
    page.click('https://wa.me/447700900123?text=private');
    page.click('/enquiry/?service=websites');
    page.click('/templates/website/3d/garden-18/', {}, ['data-template-preview']);
    page.click('/templates/website/', { package: 'business-website', packageService: 'websites' });
    page.click('https://example.com/', {}, ['data-external-project']);
    page.click('/blog/');
    const sent = page.events().slice(1);
    expect(
      sent.map(({ event, destination, template_category, package_id }) => [
        event,
        destination ?? template_category ?? package_id,
      ]),
    ).toEqual([
      ['phone_click', undefined],
      ['email_click', undefined],
      ['whatsapp_click', undefined],
      ['enquiry_link_click', 'enquiry'],
      ['template_preview', '3d'],
      ['package_selected', 'business-website'],
      ['external_project_viewed', undefined],
    ]);
    expect(JSON.stringify(page.calls)).not.toMatch(/private|7700900123|example\.com/i);
  });

  it('sends only listed events and values, and a first interaction once', async () => {
    const page = await openPage(both);
    page.initAnalytics();
    page.track('private answer' as never);
    page.track('pdf_generated', { service: 'websites', answer: 'private answer' } as never);
    page.trackOnce('booking_started');
    page.trackOnce('booking_started');
    expect(page.events().map(({ event }) => event)).toEqual([
      'page_view',
      'pdf_generated',
      'booking_started',
    ]);
    expect(page.events('generate_lead')).toEqual([]);
    expect(JSON.stringify(page.calls)).not.toContain('private');
  });

  it('never lets a broken tag reach the page', async () => {
    const page = await openPage({
      ...both,
      env: { ...ga4, ...directAds },
      gtag: () => {
        throw new Error('Blocked');
      },
    });
    expect(() => {
      page.initAnalytics();
      page.allow();
      page.track('booking_started');
      page.trackLead('consultation_booking', { reference: 'FTT-1A2B3C4D5E' });
      page.click('/contact/');
      page.allow(false, false);
    }).not.toThrow();
  });
});
