// A visitor can see their own business name on a template demo. The demos read the name and town
// from their address, so never add the email address or phone number to it.
export interface PreviewDetails {
  business: string;
  town: string;
}

/** The demo's own address, which may already choose a version, with the visitor's business on it. */
export function previewAddress(demo: string, { business, town }: PreviewDetails) {
  const url = new URL(demo);
  url.searchParams.set('name', business);
  if (town) url.searchParams.set('area', town);
  return url.href;
}

/** What the team reads in the enquiry. The name, email address and phone number have own fields. */
export const previewMessage = (design: string, { town }: PreviewDetails, address: string) =>
  [
    `Demo preview: ${design}`,
    town && `Town: ${town}`,
    'They asked to see their business on this demo. This is what they saw:',
    address,
  ]
    .filter(Boolean)
    .join('\n');
