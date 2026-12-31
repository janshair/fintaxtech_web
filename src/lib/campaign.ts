// Campaign details that may be read from an address. Every other query parameter is ignored.
const labels = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_id',
  'utm_content',
  'utm_term',
] as const;
const clickIds = ['gclid', 'gbraid', 'wbraid'] as const;
export type CampaignParameter = (typeof labels)[number] | (typeof clickIds)[number];
export type Campaign = Partial<Record<CampaignParameter, string>>;

/** A campaign name we could have written. Drops anything that looks like an address or a phone number. */
function safeLabel(value: string) {
  const text = value.trim();
  if (!/^[\p{L}\p{N} _.|+:~-]{1,100}$/u.test(text)) return undefined;
  const digits = text.replace(/[ .-]/g, '');
  // A Google Ads campaign ID is a long number too, so only UK and international formats are dropped.
  return /\+\d{9}|(?:^|\D)(?:0\d{9}|44\d{10})/.test(digits) ? undefined : text;
}

export function readCampaign(search: string): Campaign {
  const input = new URLSearchParams(search);
  const campaign: Campaign = {};
  for (const name of labels) {
    const value = safeLabel(input.get(name) ?? '');
    if (value) campaign[name] = value;
  }
  for (const name of clickIds) {
    const value = input.get(name) ?? '';
    if (/^[\w-]{10,250}$/.test(value)) campaign[name] = value;
  }
  return campaign;
}

/**
 * The campaign as a query string. Without advertising consent the click ID is left out. Someone who
 * clicked a Google ad is then reported as google / cpc, because GA4 would otherwise see only the
 * google.com referrer and count the visit as a free search.
 */
export function campaignQuery(campaign: Campaign, withClickId: boolean): string {
  const output = new URLSearchParams();
  for (const name of labels) if (campaign[name]) output.set(name, campaign[name]);
  const clicked = clickIds.filter((name) => campaign[name]);
  if (withClickId) for (const name of clicked) output.set(name, campaign[name]!);
  else if (clicked.length && !campaign.utm_source) {
    output.set('utm_source', 'google');
    output.set('utm_medium', 'cpc');
  }
  return output.toString();
}
