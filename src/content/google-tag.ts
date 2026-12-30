// The only place that reads Google tracking settings. They are public and fixed at build time.
// Each one stays off until it has a valid value. See docs/google-ads-ga4-setup.md.
export type LeadType = 'project_enquiry' | 'contact_form' | 'consultation_booking';

type Setting =
  | 'PUBLIC_GA4_MEASUREMENT_ID'
  | 'PUBLIC_GOOGLE_ADS_ID'
  | 'PUBLIC_GOOGLE_ADS_ENQUIRY_LABEL'
  | 'PUBLIC_GOOGLE_ADS_CONTACT_LABEL'
  | 'PUBLIC_GOOGLE_ADS_BOOKING_LABEL'
  | 'PUBLIC_GOOGLE_ADS_CONVERSION_MODE'
  | 'PUBLIC_ANALYTICS_DEBUG'
  | 'PUBLIC_ENQUIRY_ATTRIBUTION';

export interface GoogleTagConfig {
  measurementId?: string;
  /** Set only when conversions go straight to Google Ads, so they cannot also be sent by mistake. */
  adsId?: string;
  conversionLabels: Partial<Record<LeadType, string>>;
  /** Also measures on hosts other than the live site, and marks the events for DebugView. */
  debug: boolean;
  /** Keep off until the enquiry script accepts the extra field. Earlier scripts refuse it. */
  enquiryAttribution: boolean;
}

/** A setting that matches its format and is not a run of X's copied from an example. */
function valid(value: string | undefined, format: RegExp) {
  const text = value?.trim() ?? '';
  return format.test(text) && !/^(?:G-|AW-)?X+$/i.test(text) ? text : undefined;
}

export function googleTagConfig(env: Partial<Record<Setting, string>>): GoogleTagConfig {
  const adsId = valid(env.PUBLIC_GOOGLE_ADS_ID, /^AW-\d{6,15}$/);
  const label = (value: string | undefined) => valid(value, /^[\w-]{6,60}$/);
  const conversionLabels = Object.fromEntries(
    Object.entries({
      project_enquiry: label(env.PUBLIC_GOOGLE_ADS_ENQUIRY_LABEL),
      contact_form: label(env.PUBLIC_GOOGLE_ADS_CONTACT_LABEL),
      consultation_booking: label(env.PUBLIC_GOOGLE_ADS_BOOKING_LABEL),
    }).filter(([, value]) => value),
  );
  // Anything but an exact "direct" keeps the default: Google Ads imports the leads from GA4.
  const direct =
    env.PUBLIC_GOOGLE_ADS_CONVERSION_MODE?.trim() === 'direct' &&
    !!adsId &&
    Object.keys(conversionLabels).length > 0;
  return {
    measurementId: valid(env.PUBLIC_GA4_MEASUREMENT_ID, /^G-[A-Z0-9]{6,15}$/),
    adsId: direct ? adsId : undefined,
    conversionLabels: direct ? conversionLabels : {},
    debug: env.PUBLIC_ANALYTICS_DEBUG?.trim() === 'true',
    enquiryAttribution: env.PUBLIC_ENQUIRY_ATTRIBUTION?.trim() === 'script-v4',
  };
}

// Each variable is named in full because the build replaces them one by one.
export const googleTag = googleTagConfig({
  PUBLIC_GA4_MEASUREMENT_ID: import.meta.env?.PUBLIC_GA4_MEASUREMENT_ID,
  PUBLIC_GOOGLE_ADS_ID: import.meta.env?.PUBLIC_GOOGLE_ADS_ID,
  PUBLIC_GOOGLE_ADS_ENQUIRY_LABEL: import.meta.env?.PUBLIC_GOOGLE_ADS_ENQUIRY_LABEL,
  PUBLIC_GOOGLE_ADS_CONTACT_LABEL: import.meta.env?.PUBLIC_GOOGLE_ADS_CONTACT_LABEL,
  PUBLIC_GOOGLE_ADS_BOOKING_LABEL: import.meta.env?.PUBLIC_GOOGLE_ADS_BOOKING_LABEL,
  PUBLIC_GOOGLE_ADS_CONVERSION_MODE: import.meta.env?.PUBLIC_GOOGLE_ADS_CONVERSION_MODE,
  PUBLIC_ANALYTICS_DEBUG: import.meta.env?.PUBLIC_ANALYTICS_DEBUG,
  PUBLIC_ENQUIRY_ATTRIBUTION: import.meta.env?.PUBLIC_ENQUIRY_ATTRIBUTION,
});

export const deniedConsent = {
  ad_storage: 'denied',
  analytics_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
} as const;
