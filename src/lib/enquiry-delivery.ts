// The Google Apps Script web app in scripts/google-apps-script/enquiries. This address is public.
// PUBLIC_ENQUIRY_URL replaces it in browser tests, so they can never reach the real sheet.
export const enquiryURL: string =
  import.meta.env?.PUBLIC_ENQUIRY_URL ||
  'https://script.google.com/macros/s/AKfycbwzRO9hB6m68-TFBpQ_7njG3nVac3JnffMCdSzICkWkG8YvkPbcVisuePjazKyIavmyzQ/exec';

// Matches the script's limit, which keeps the answers inside one sheet cell.
export const messageLimit = 45_000;
const shortened = '\n[Shortened. Ask the sender for the PDF.]';

interface EnquiryFields {
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
  website?: string;
}
export interface ContactEnquiry extends EnquiryFields {
  type: 'contact';
}
/**
 * A finished questionnaire that the visitor chose to submit. The script rejects project enquiries
 * without this status, so an unfinished one is never recorded. Give an email address, a phone
 * number or both. The message has one "Question: answer" line for each answer.
 */
export interface ProjectEnquiry extends EnquiryFields {
  type: 'project';
  status: 'complete';
}
export type Enquiry = ContactEnquiry | ProjectEnquiry;

export interface Booking {
  name: string;
  email: string;
  phone: string;
  message: string;
  /** One of the ISO times from getSlots(). */
  start: string;
  website?: string;
}

async function post(fields: Record<string, string>, fetcher: typeof fetch) {
  const response = await fetcher(enquiryURL, {
    method: 'POST',
    credentials: 'omit',
    cache: 'no-store',
    // A form-encoded body needs no preflight request, which Apps Script cannot answer.
    body: new URLSearchParams({ website: '', ...fields }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) throw new Error('No answer from the enquiry script');
  return (await response.json()) as { saved?: boolean; reason?: string } | null;
}

/** Free meeting times, in order, as ISO strings. */
export async function getSlots(fetcher: typeof fetch = fetch): Promise<string[]> {
  const response = await fetcher(enquiryURL + '?view=slots', {
    credentials: 'omit',
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000),
  });
  const slots = response.ok ? (await response.json())?.slots : undefined;
  if (!Array.isArray(slots)) throw new Error('Free times are unavailable');
  return slots;
}

/** Resolves to 'taken' if someone else has the time. Reuse the ID to retry without a duplicate. */
export async function bookSlot(
  booking: Booking,
  submissionId: string,
  fetcher: typeof fetch = fetch,
): Promise<'booked' | 'taken'> {
  const result = await post(
    { ...booking, type: 'booking', service: 'Consultation', submissionId },
    fetcher,
  );
  if (result?.saved === true) return 'booked';
  if (result?.reason === 'taken') return 'taken';
  throw new Error('Booking was not confirmed');
}

/** Resolves only once the script confirms the entry. Reuse the ID to retry without a duplicate. */
export async function sendEnquiry(
  enquiry: Enquiry,
  submissionId: string,
  fetcher: typeof fetch = fetch,
) {
  const message = enquiry.message.trim();
  const result = await post(
    {
      ...enquiry,
      message:
        message.length > messageLimit
          ? message.slice(0, messageLimit - shortened.length) + shortened
          : message,
      submissionId,
    },
    fetcher,
  );
  if (result?.saved !== true) throw new Error('Enquiry was not saved');
}
