// Remembers which campaign brought a visitor, so version 4 of the enquiry script can record it with
// the lead. Off unless PUBLIC_ENQUIRY_ATTRIBUTION is set, and then kept only with
// advertising consent. Google Analytics and Google Ads do not need it: they use their own cookies.
import { googleTag } from '../content/google-tag';
import { campaignQuery, readCampaign } from './campaign';
import { readConsent } from './consent';
import { readPreference, removePreference, writePreference } from './storage';

const key = 'attribution';
/** As long as Google Ads keeps a click. */
const lifetime = 90 * 24 * 60 * 60 * 1000;

interface Attribution {
  /** The path of the first page seen in this campaign, without its query. */
  landing: string;
  campaign: string;
  expires: number;
}

/** Only what the register uses. The advert's own content and keyword labels are left out. */
function savedCampaign(search: string) {
  const { utm_content: _content, utm_term: _term, ...campaign } = readCampaign(search);
  return campaignQuery(campaign, true);
}

export function clearAttribution() {
  removePreference(key);
}

/** Saves the campaign in this address. A page without one leaves the earlier campaign in place. */
export function captureAttribution(search: string, landing: string, now = Date.now()) {
  if (!googleTag.enquiryAttribution) return;
  const campaign = savedCampaign(search);
  if (!campaign || campaign === read(now)?.campaign) return;
  const attribution: Attribution = { landing, campaign, expires: now + lifetime };
  writePreference(key, JSON.stringify(attribution));
}

function read(now: number): Attribution | undefined {
  try {
    const value = JSON.parse(readPreference(key) ?? 'null') as Attribution | null;
    if (!value) return undefined;
    const { landing, expires } = value;
    // Checked again, because anything on this device could have changed it.
    const campaign = savedCampaign(value.campaign);
    if (
      campaign &&
      expires > now &&
      expires <= now + lifetime &&
      /^\/[\w./-]{0,200}$/.test(landing)
    )
      return { landing, campaign, expires };
  } catch {
    // Not readable, so it is removed below.
  }
  clearAttribution();
  return undefined;
}

/** The extra field for an enquiry. Empty unless it is switched on, known and allowed. */
export function enquiryAttribution(now = Date.now()): { attribution?: string } {
  if (!googleTag.enquiryAttribution || !readConsent()?.advertising) return {};
  const attribution = read(now);
  if (!attribution) return {};
  const { landing, campaign } = attribution;
  return {
    attribution: JSON.stringify({
      // The script ignores a campaign without this.
      ad_consent: 'granted',
      landing,
      ...Object.fromEntries(new URLSearchParams(campaign)),
    }),
  };
}
