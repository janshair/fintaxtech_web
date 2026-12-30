import { enquiryAttribution } from './attribution';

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
 * A finished questionnaire that the visitor chose to submit. Give an email address, a phone number
 * or both. The message is for people to read. The script checks `answers` instead: it rejects an
 * enquiry unless every question that `form` requires has a real answer.
 */
export interface ProjectEnquiry extends EnquiryFields {
  type: 'project';
  status: 'complete';
  /** Which set of questions was used, such as "websites-1". See FORMS in Code.gs. */
  form: string;
  /** JSON of the answers by question ID. */
  answers: string;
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

/** What the script confirmed. The reference is its own number for the entry, such as FTT-1A2B3C4D5E. */
export interface Receipt<Status extends string> {
  status: Status;
  reference?: string;
}

/** The script refused the request, so nothing was saved and an immediate retry would not help. */
export class EnquiryRefused extends Error {}

async function post(fields: Record<string, string>, fetcher: typeof fetch) {
  const response = await fetcher(enquiryURL, {
    method: 'POST',
    credentials: 'omit',
    cache: 'no-store',
    // A form-encoded body needs no preflight request, which Apps Script cannot answer.
    body: new URLSearchParams({ website: '', ...fields, ...enquiryAttribution() }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) throw new Error('No answer from the enquiry script');
  return (await response.json()) as {
    saved?: boolean;
    repeated?: boolean;
    reference?: string;
    reason?: string;
  } | null;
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

/** The status is 'taken' if someone else has the time. Reuse the ID to retry without a duplicate. */
export async function bookSlot(
  booking: Booking,
  submissionId: string,
  fetcher: typeof fetch = fetch,
): Promise<Receipt<'booked' | 'taken'>> {
  const result = await post(
    { ...booking, type: 'booking', service: 'Consultation', submissionId },
    fetcher,
  );
  if (result?.saved === true) return { status: 'booked', reference: result.reference };
  if (result?.reason === 'taken') return { status: 'taken' };
  throw new Error('Booking was not confirmed');
}

/**
 * Resolves only once the script confirms the entry. Reuse the ID to retry without a duplicate.
 * "repeated" means the same enquiry was already saved under another ID, so it is not a new lead.
 */
export async function sendEnquiry(
  enquiry: Enquiry,
  submissionId: string,
  fetcher: typeof fetch = fetch,
): Promise<Receipt<'saved' | 'repeated'>> {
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
  if (result?.saved === true)
    return {
      status: result.repeated === true ? 'repeated' : 'saved',
      reference: result.reference,
    };
  if (['invalid', 'limited', 'conflict'].includes(result?.reason ?? ''))
    throw new EnquiryRefused('Enquiry was refused');
  throw new Error('Enquiry was not confirmed');
}
