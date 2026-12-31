import {
  safeParameters,
  type EventName,
  type InteractionName,
  type Parameters,
} from '../content/analytics-events';
import { deniedConsent, googleTag, type LeadType } from '../content/google-tag';
import { company } from '../content/site';
import { captureAttribution, clearAttribution } from './attribution';
import { campaignQuery, readCampaign } from './campaign';
import { noConsent, readConsent, writeConsent, type ConsentChoice } from './consent';
import { enquiryDestination, isPrivatePath, measuredPage } from './measured-page';

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const { measurementId, adsId, conversionLabels, debug, enquiryAttribution } = googleTag;
const siteHost = new URL(company.url).hostname;
// Google's own cookie names: Analytics, then advertising clicks.
const analyticsCookies = /^_(?:ga|gid|gat)(?:_|$)/;
const advertisingCookies = /^_(?:gcl|gac)(?:_|$)/;

let consent = readConsent() ?? noConsent;
/** The Google IDs set up on this page. The script itself loads once, for the first of them. */
const configured = new Set<string>();
const sentOnce = new Set<string>();
const countedLeads = new Set<string>();
/** Where the campaign is read from: this address, unless recoverCampaign() finds a better one. */
let campaignSource: { search: string; path: string } | undefined;

export const currentConsent = (): ConsentChoice => ({ ...consent });

/** Measurement is optional, so a problem with it must never reach the page that called it. */
function safely(work: () => void) {
  try {
    work();
  } catch {
    // Blocked or unavailable. Forms, bookings and navigation carry on.
  }
}

function pageAddress(): URL | undefined {
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href;
  const url = canonical ? new URL(canonical) : undefined;
  return url?.hostname === siteHost ? url : undefined;
}

/** Private pages, copies of the site on another host and pages that only redirect are not measured. */
function measurable() {
  const { hostname, pathname, search } = location;
  const page = pageAddress();
  return (
    !!page &&
    (hostname === siteHost || debug) &&
    !isPrivatePath(pathname) &&
    !isPrivatePath(page.pathname) &&
    !document.querySelector('meta[http-equiv="refresh"]') &&
    // Old /start/ links with a service open the questionnaire instead. See legacyJourneyURL().
    !(page.pathname === '/start/' && /[?&](?:service=|route=help)/.test(search))
  );
}

const referrer = () => {
  try {
    const url = new URL(document.referrer);
    return /^https?:$/.test(url.protocol) ? url : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Many people choose on the second page they open, when the address no longer has the campaign.
 * The browser still says which of our pages they came from, so nothing has to be stored beforehand.
 */
function recoverCampaign() {
  const previous = referrer();
  if (
    !configured.size &&
    !campaignQuery(readCampaign(location.search), true) &&
    previous?.origin === location.origin &&
    !isPrivatePath(previous.pathname)
  )
    campaignSource = { search: previous.search, path: previous.pathname };
}

/**
 * What Google is told about the page. It replaces the address, title and referrer that the tag would
 * read by itself, which can hold a name, a phone number or a search.
 */
function pageContext() {
  const page = pageAddress()!;
  const campaign = campaignQuery(
    readCampaign((campaignSource ?? location).search),
    consent.advertising,
  );
  const from = referrer();
  return {
    page_location: `https://${siteHost}${page.pathname}${campaign && '?' + campaign}`,
    page_referrer: from ? from.origin + '/' : '',
    // The visible title of a template demonstration contains the name in its link.
    page_title:
      document.querySelector<HTMLMetaElement>('meta[property="og:title"]')?.content || company.name,
    content_group: measuredPage(page.pathname).group,
    ...(debug && { debug_mode: true }),
  };
}

function removeCookies(names: RegExp) {
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0].trim();
    if (!names.test(name)) continue;
    for (const domain of new Set(['', location.hostname, siteHost]))
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? '; domain=' + domain : ''}`;
  }
}

function configure(id: string) {
  if (configured.has(id)) return;
  const first = !configured.size;
  const settings = { ...pageContext(), send_page_view: false, allow_google_signals: false };
  if (first) {
    // Newer Google tags, like ours, start by themselves and ignore "config". Without these settings
    // before "js", they send a second page view with the full address, title and referrer.
    window.gtag!('set', settings);
    window.gtag!('js', new Date());
  }
  configured.add(id);
  window.gtag!('config', id, settings);
  if (!first) return;
  const script = document.createElement('script');
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  script.async = true;
  document.head.append(script);
}

/** Puts the current choice into effect. Nothing is requested from Google before a purpose is allowed. */
function applyConsent() {
  if (!consent.analytics) safely(() => removeCookies(analyticsCookies));
  if (!consent.advertising)
    safely(() => {
      removeCookies(advertisingCookies);
      // The Google tag keeps a copy of the ad click here as well.
      localStorage.removeItem('_gcl_ls');
    });
  if (!consent.advertising || !enquiryAttribution) clearAttribution();
  safely(() => {
    if (!window.gtag || !measurable()) return;
    if (consent.advertising) {
      const { search, path } = campaignSource ?? {
        search: location.search,
        path: pageAddress()!.pathname,
      };
      captureAttribution(search, path);
    }
    if (measurementId)
      (window as unknown as Record<string, unknown>)[`ga-disable-${measurementId}`] =
        !consent.analytics;
    const ids = [consent.analytics && measurementId, consent.advertising && adsId];
    if (!configured.size && !ids.some(Boolean)) return;
    const analytics = consent.analytics ? 'granted' : 'denied';
    const advertising = consent.advertising ? 'granted' : 'denied';
    window.gtag('consent', 'update', {
      ...deniedConsent,
      analytics_storage: analytics,
      ad_storage: advertising,
      ad_user_data: advertising,
      ad_personalization: advertising,
    });
    for (const id of ids) if (id) configure(id);
    viewPage();
  });
}

/** Saves a choice made on this page and applies it at once. */
export function setConsent(choice: ConsentChoice) {
  const granted = choice.analytics || choice.advertising;
  consent = { ...choice };
  writeConsent(choice);
  if (granted) safely(recoverCampaign);
  applyConsent();
}

function send(event: EventName, values: Record<string, unknown> = {}) {
  if (!consent.analytics || !measurementId || !configured.has(measurementId)) return;
  window.gtag?.('event', event, {
    ...pageContext(),
    ...safeParameters(event, values),
    send_to: measurementId,
  });
}

/** One page view for each time a page is opened, however often the choice changes on it. */
function viewPage() {
  if (!consent.analytics || !measurementId || sentOnce.has('page_view')) return;
  sentOnce.add('page_view');
  const { parameters, viewed } = measuredPage(pageAddress()!.pathname);
  send('page_view', parameters);
  if (viewed) send(viewed);
}

/** Records an interaction. It is never a lead, and nothing is kept to send later. */
export function track(event: InteractionName, parameters: Parameters = {}) {
  safely(() => send(event, parameters));
}

/** Records an interaction only the first time it happens on this page. */
export function trackOnce(event: InteractionName, parameters: Parameters = {}) {
  if (sentOnce.has(event)) return;
  sentOnce.add(event);
  track(event, parameters);
}

/**
 * Records a lead. Call it only when the enquiry script has confirmed a new entry. The reference is
 * the script's own and says nothing about the person. Google Ads uses it to ignore a repeat.
 */
export function trackLead(
  type: LeadType,
  { reference, service }: { reference?: string; service?: string } = {},
) {
  safely(() => {
    const id = reference && /^FTT-[A-Z0-9]{10}$/.test(reference) ? reference : undefined;
    if (id && countedLeads.has(id)) return;
    if (id) countedLeads.add(id);
    if (!window.gtag || !measurable()) return;
    if (measuredPage(pageAddress()!.pathname).group === 'template_demo') return;
    send('generate_lead', { lead_type: type, service });
    const label = conversionLabels[type];
    if (!adsId || !label || !consent.advertising || !configured.has(adsId)) return;
    window.gtag('event', 'conversion', {
      ...pageContext(),
      send_to: `${adsId}/${label}`,
      ...(id && { transaction_id: id }),
    });
  });
}

function trackClick(event: MouseEvent) {
  const link =
    event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
  if (!link || !measurable()) return;
  const demo = measuredPage(pageAddress()!.pathname).group === 'template_demo';
  // A demonstration's phone, email and WhatsApp links belong to its example business.
  if (!demo) {
    if (link.protocol === 'tel:') track('phone_click');
    else if (link.protocol === 'mailto:') track('email_click');
    else if (link.hostname === 'wa.me') track('whatsapp_click');
  }
  if (link.hasAttribute('data-template-preview'))
    track('template_preview', measuredPage(link.pathname).parameters);
  if (link.hasAttribute('data-external-project')) track('external_project_viewed');
  if (link.dataset.package)
    track('package_selected', {
      package_id: link.dataset.package,
      service: link.dataset.packageService,
    } as Parameters);
  const destination =
    // The questionnaire opens its own links in place and reports the service instead.
    link.origin === location.origin && !event.defaultPrevented
      ? enquiryDestination(link.pathname)
      : undefined;
  if (destination) track('enquiry_link_click', { destination });
}

/** Follows a choice made in another tab, or while this page was kept in the back/forward cache. */
function syncConsent() {
  const latest = readConsent() ?? noConsent;
  if (latest.analytics === consent.analytics && latest.advertising === consent.advertising) return;
  consent = latest;
  applyConsent();
}

let started = false;
export function initAnalytics() {
  if (started) return;
  started = true;
  applyConsent();
  document.addEventListener('click', (event) => safely(() => trackClick(event)));
  window.addEventListener('storage', (event) => {
    if (event.key === 'ftt:consent' || event.key === null) syncConsent();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) syncConsent();
  });
}
