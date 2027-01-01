import { validContactEmail } from './email';
import { validWhatsAppNumber } from './phone';
export { validContactEmail } from './email';
export { validWhatsAppNumber } from './phone';
import { contactField } from './enquiry-contact';
import type { Answer, Answers, Question } from './types';
import { quizCopy as c } from '../content/questionnaire';
export function exclusive(value: string) {
  return /^(none|not sure(?: — help me choose)?|unsure|undecided|open to recommendation|no identity|no assets|nothing specific)$/i.test(
    value,
  );
}
/** Has a letter or number, and is not our own "Not provided". The script applies the same rule. */
export function meaningful(value: string) {
  return /[\p{L}\p{N}]/u.test(value) && value.trim().toLowerCase() !== c.notProvided.toLowerCase();
}
export function validateAnswer(q: Question, a: Answer | undefined): string | null {
  if (a === undefined || a.length === 0 || (typeof a === 'string' && !a.trim())) {
    return q.optional ? null : q.type === 'text' ? c.errorRequiredText : c.errorRequired;
  }
  if (q.type === 'text') {
    if (!q.optional && typeof a === 'string' && !meaningful(a)) return c.errorRequiredText;
    return typeof a !== 'string' || a.length > 2000 ? c.errorLength : null;
  }
  if (q.type === 'contact' && typeof a !== 'string') return c.errorRequired;
  const selected = Array.isArray(a) ? a : [a];
  if (selected.some((value) => !q.options?.includes(value))) return c.errorRequired;
  if ((q.type === 'single' || q.type === 'contact') && selected.length !== 1)
    return c.errorRequired;
  if (q.max && selected.length > q.max) return c.errorLimit(q.max);
  if (selected.length > 1 && selected.some(exclusive)) return c.errorExclusive;
  return null;
}
export function validEmail(value: string) {
  return !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
export function validCompanyNumber(value: string) {
  return /^(?:\d{8}|[A-Z]{2}\d{6})$/.test(value.toUpperCase().replace(/\s/g, ''));
}

export function validateQuestion(question: Question, answers: Answers): string | null {
  const error = validateAnswer(question, answers[question.id]);
  if (error) return error;
  const field = contactField(question, answers);
  if (!field) return null;
  const value = answers[field.id];
  const valid =
    typeof value === 'string' &&
    (field.type === 'email' ? validContactEmail(value) : validWhatsAppNumber(value));
  return valid ? null : field.type === 'email' ? c.contactEmailError : c.contactWhatsAppError;
}
