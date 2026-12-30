import { trackLead } from './analytics';
import { contactField } from './enquiry-contact';
import { sendEnquiry, type ProjectEnquiry } from './enquiry-delivery';
import { questionSummary, visibleQuestions } from './rules';
import {
  meaningful,
  validCompanyNumber,
  validContactEmail,
  validWhatsAppNumber,
  validateQuestion,
} from './validation';
import { quizCopy as c } from '../content/questionnaire';
import { services } from '../content/services';
import type { Journey, Question } from './types';

export interface Customer {
  name: string;
  company: string;
  email: string;
  phone: string;
  companyNumber: string;
}

export function firstIncompleteQuestion(journey: Journey): Question | undefined {
  return visibleQuestions(journey).find((question) => validateQuestion(question, journey.answers));
}

export function hasContactQuestion(journey: Journey): boolean {
  return visibleQuestions(journey).some((question) => question.type === 'contact');
}

export function companyDetailsMissing(journey: Journey, customer: Customer): boolean {
  return (
    journey.promo && (!meaningful(customer.company) || !validCompanyNumber(customer.companyNumber))
  );
}

/** Where the visitor can be reached: the contact question if there is one, or the details form. */
function contactDetails(journey: Journey, customer: Customer) {
  if (!hasContactQuestion(journey))
    return { email: customer.email.trim(), phone: customer.phone.trim() };
  const field = visibleQuestions(journey)
    .map((question) => contactField(question, journey.answers))
    .find(Boolean);
  const value = field ? String(journey.answers[field.id] ?? '').trim() : '';
  return field?.type === 'email' ? { email: value, phone: '' } : { email: '', phone: value };
}

/** An email address or a phone number is enough, but anything entered must be valid. */
function validContact({ email, phone }: { email: string; phone: string }) {
  return (
    !!(email || phone) &&
    (!email || validContactEmail(email)) &&
    (!phone || validWhatsAppNumber(phone))
  );
}

export type Missing = 'answers' | 'company' | 'contact';

/** The first thing that stops this enquiry from being submitted, or null when it is complete. */
export function missingPart(journey: Journey, customer: Customer): Missing | null {
  if (firstIncompleteQuestion(journey)) return 'answers';
  if (companyDetailsMissing(journey, customer)) return 'company';
  return validContact(contactDetails(journey, customer)) ? null : 'contact';
}

/** The name of this set of questions. The script lists what each one requires. */
export function formName(journey: Journey): string {
  const variant = journey.short ? 'short' : journey.stage;
  return `${journey.service}-${variant}${journey.promo ? '-promo' : ''}`;
}

/** The request for a completed enquiry. Call it only when missingPart() returns null. */
export function projectEnquiry(journey: Journey, customer: Customer): ProjectEnquiry {
  const questions = visibleQuestions(journey).filter((question) => question.type !== 'contact');
  const answers = Object.fromEntries(
    questions
      .map(({ id }) => [id, journey.answers[id]] as const)
      // Trimmed like the message, so a stray space does not make a different enquiry.
      .map(([id, answer]) => [id, typeof answer === 'string' ? answer.trim() : answer] as const)
      .filter(([, answer]) => answer?.length),
  );
  if (journey.promo)
    Object.assign(answers, {
      company: customer.company.trim(),
      'company-number': customer.companyNumber.trim(),
    });
  // Name, email and phone have their own columns. Unanswered optional questions are left out.
  const rows = [
    { label: c.company, value: customer.company },
    ...(journey.promo ? [{ label: c.companyNumber, value: customer.companyNumber }] : []),
    ...questions.flatMap((question) => questionSummary(question, journey.answers)),
  ];
  return {
    type: 'project',
    status: 'complete',
    form: formName(journey),
    answers: JSON.stringify(answers),
    name: customer.name.trim(),
    ...contactDetails(journey, customer),
    service: services.find(({ id }) => id === journey.service)!.name,
    message: rows
      .filter(({ value }) => value.trim())
      .map(({ label, value }) => `${label}: ${value.trim()}`)
      .join('\n'),
  };
}

interface Attempt {
  id: string;
  received: boolean;
  pending?: Promise<void>;
}

/**
 * Sends each distinct enquiry once. The same content always keeps the same ID, so a retry cannot
 * create a second entry. Everything stays in this page's memory.
 */
export function createSubmitter(send: typeof sendEnquiry = sendEnquiry) {
  const newJourney = () => ({ attempts: new Map<string, Attempt>(), received: false });
  let journey = newJourney();
  const key = (enquiry: ProjectEnquiry) => JSON.stringify(enquiry);

  async function deliver(enquiry: ProjectEnquiry, attempt: Attempt, sender: typeof journey) {
    const { status, reference } = await send(enquiry, attempt.id);
    attempt.received = true;
    // A corrected version, or one already saved before the page was reloaded, is not another lead.
    if (!sender.received && status === 'saved')
      trackLead('project_enquiry', {
        reference,
        service: services.find(({ name }) => name === enquiry.service)?.id,
      });
    sender.received = true;
  }

  return {
    received: (enquiry: ProjectEnquiry) => journey.attempts.get(key(enquiry))?.received ?? false,
    anyReceived: () => journey.received,
    busy: () => [...journey.attempts.values()].some(({ pending }) => pending),
    /** Resolves only once the enquiry is confirmed as saved. A double click shares one request. */
    submit(enquiry: ProjectEnquiry): Promise<void> {
      const attempt = journey.attempts.get(key(enquiry)) ?? {
        id: crypto.randomUUID(),
        received: false,
      };
      journey.attempts.set(key(enquiry), attempt);
      if (attempt.received) return Promise.resolve();
      return (attempt.pending ??= deliver(enquiry, attempt, journey).finally(
        () => (attempt.pending = undefined),
      ));
    },
    /** Starts a new enquiry, which can be a new lead. */
    reset() {
      journey = newJourney();
    },
  };
}
