import '../styles/enquiry-motion.css';
import { createEnquiryMotion } from './enquiry-motion';
import { contactField } from '../lib/enquiry-contact';
import { normalizeService } from '../lib/journey-url';
import { automationCopy } from '../content/ai-automation';
import { quizCopy as c } from '../content/questionnaire';
import { services } from '../content/services';
import { promoStatus } from '../content/promo';
import { consumePromoIntent } from '../lib/storage';
import {
  visibleQuestions,
  questionSummary,
  pruneHiddenAnswers,
  needsBranding,
  customerSuppliesContent,
  promoAllowed,
  routeService,
} from '../lib/rules';
import {
  validateQuestion,
  validContactEmail,
  validWhatsAppNumber,
  exclusive,
} from '../lib/validation';
import { emailHref, whatsappHref, download, canShare, share } from '../lib/sharing';
import { track as trackEvent } from '../lib/analytics';
import type { InteractionName } from '../content/analytics-events';
import { EnquiryRefused } from '../lib/enquiry-delivery';
import {
  companyDetailsMissing,
  createSubmitter,
  firstIncompleteQuestion,
  hasContactQuestion,
  missingPart,
  projectEnquiry,
  type Customer,
} from '../lib/enquiry-submission';
import type { Journey, ServiceId, SummaryRow } from '../lib/types';
const root = document.querySelector<HTMLElement>('#questionnaire')!;
const selectionView = document.querySelector<HTMLElement>('#start-selection')!;
document.querySelector<HTMLElement>('#quiz-fallback')!.hidden = true;
const params = new URLSearchParams(location.search);
const requestedPromo = consumePromoIntent();
const isService = (value: string | null): value is ServiceId =>
  services.some((s) => s.id === value);
let journey: Journey = {
  service: 'websites',
  stage: params.get('stage') === '2' ? '2' : '1',
  answers: {},
  promo: promoAllowed(promoStatus, requestedPromo),
  short: params.get('brief') === 'short',
};
const motion = createEnquiryMotion(root, journey.stage === '1');
let position = 0;
let editing = false;
let pdf: Blob | undefined;
// True while the visitor is saving an unfinished summary, which can never be submitted.
let partial = false;
let assetDecision = false;
const emptyCustomer: Customer = { name: '', company: '', email: '', phone: '', companyNumber: '' };
let customer = { ...emptyCustomer };
const submitter = createSubmitter();
/** Progress already recorded, so going back or editing does not count a step again. */
let recorded = new Set<string>();
/** Records an interaction with the service and set of questions, never with an answer. */
function track(event: InteractionName, step?: number) {
  const stage = journey.stage === '2' ? 'detailed' : 'first';
  trackEvent(event, {
    service: journey.service,
    enquiry_stage: journey.promo ? 'promo' : journey.short ? 'short' : stage,
    step_number: step,
  });
}
function trackProgress(event: InteractionName, step?: number) {
  const key = `${event} ${step}`;
  if (recorded.has(key)) return;
  recorded.add(key);
  track(event, step);
}
/** True once the script has confirmed exactly these answers and contact details. */
const received = () =>
  !partial &&
  !missingPart(journey, customer) &&
  submitter.received(projectEnquiry(journey, customer));
let screen = 'selection';
const customerLabels: Record<keyof Customer, string> = {
  name: c.name,
  company: c.company,
  email: c.emailLabel,
  phone: c.phone,
  companyNumber: c.companyNumber,
};
// Text is always assigned with textContent, never interpreted as HTML.
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
  className?: string,
): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (className) n.className = className;
  return n;
}
function button(text: string, action: () => void, className = 'button') {
  const b = el('button', text, className);
  b.type = 'button';
  b.addEventListener('click', () => {
    if (motion.enabled && (motion.active || !b.isConnected)) return;
    action();
  });
  return b;
}
function link(text: string, href: string, className = 'button') {
  const a = el('a', text, className);
  a.href = href;
  return a;
}
function title(text: string) {
  const heading = el('h1', text);
  heading.tabIndex = -1;
  root.append(heading);
  queueMicrotask(() => motion.focus(heading));
}
function paragraph(text: string, className?: string) {
  root.append(el('p', text, className));
}
function clear(next: string) {
  screen = next;
  motion.screen(next);
  selectionView.hidden = next !== 'selection';
  root.hidden = next === 'selection';
  root.replaceChildren();
}
function actions() {
  const a = el('div', undefined, 'actions quiz-actions');
  root.append(a);
  return a;
}
function errorNode() {
  const p = el('p', '', 'error');
  p.id = 'question-error';
  p.setAttribute('role', 'alert');
  root.append(p);
  return p;
}
/** Disables the buttons in use on this screen. Call the result to enable them again. */
function lockButtons() {
  const buttons = [...root.querySelectorAll('button')].filter((b) => !b.disabled);
  buttons.forEach((b) => (b.disabled = true));
  return () => buttons.forEach((b) => (b.disabled = false));
}
function contactLinks() {
  const email = link(c.email, emailHref());
  const whatsapp = link(c.whatsapp, whatsappHref());
  whatsapp.target = '_blank';
  whatsapp.rel = 'noopener noreferrer';
  return [email, whatsapp];
}
// The other ways to reach us, shown once after a problem.
function offerContactLinks() {
  if (!root.querySelector('a[href^="mailto:"]')) actions().append(...contactLinks());
}
function showError(node: HTMLElement, message: string) {
  node.textContent = message;
  node.tabIndex = -1;
  node.focus();
}
function selection() {
  clear('selection');
  queueMicrotask(() =>
    document.querySelector<HTMLElement>('#start-title')?.focus({ preventScroll: true }),
  );
}
// Enhance the server-rendered shared links without rebuilding their visual markup.
// Modified clicks keep normal link behaviour, including opening a questionnaire in a new tab.
selectionView.addEventListener('click', (event) => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return;
  const target =
    event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a') : null;
  if (!target) return;
  const service = target.dataset.startService ?? null;
  if (isService(service)) {
    event.preventDefault();
    motion.go(() => start(service), 'rise');
  } else if (target.hasAttribute('data-start-routing')) {
    event.preventDefault();
    motion.go(routing, 'rise');
  }
});
function routing() {
  clear('routing');
  title(c.routingTitle);
  paragraph(c.routingIntro, 'lead');
  const choices = el('div', undefined, 'choices');
  c.routingOptions.forEach((text, index) =>
    choices.append(button(text, () => motion.go(() => start(routeService(index))), 'choice')),
  );
  root.append(choices);
  actions().append(
    button(c.back, () => motion.go(selection, 'back')),
    link(c.routingContact, '/contact/'),
  );
}
function start(service: ServiceId) {
  journey = {
    ...journey,
    service,
    promo: journey.promo && service === 'websites',
    short: journey.short && service === 'branding',
    answers: {},
  };
  position = 0;
  partial = false;
  editing = false;
  submitter.reset();
  recorded = new Set();
  track('service_selected');
  intro();
}
function intro() {
  clear('intro');
  title(services.find((s) => s.id === journey.service)!.name);
  paragraph(journey.short ? c.short : journey.stage === '2' ? c.stage2 : c.stage1, 'eyebrow');
  paragraph(c.intro, 'lead');
  paragraph(c.memory, 'notice');
  actions().append(
    button(c.back, () => motion.go(selection, 'back')),
    button(
      c.begin,
      () => {
        trackProgress('questionnaire_started');
        motion.go(question, 'rise');
      },
      'button primary',
    ),
    link(c.shortMessage, `/contact/?service=${journey.service}`, 'text-link'),
  );
}
function question() {
  clear('question');
  const questions = visibleQuestions(journey);
  position = Math.min(position, questions.length - 1);
  const q = questions[position];
  const top = el('div', undefined, 'quiz-top');
  top.append(
    el('span', services.find((s) => s.id === journey.service)!.short, 'eyebrow'),
    button(c.exit, exit),
  );
  root.append(top);
  const progress = el('progress');
  progress.className = 'quiz-progress';
  progress.max = questions.length;
  progress.value = position + 1;
  progress.setAttribute('aria-label', c.progress(position + 1, questions.length));
  root.append(progress);
  const progressText = el('p', c.progress(position + 1, questions.length), 'eyebrow');
  root.append(progressText);
  const updateProgress = () => {
    if (!motion.enabled) return;
    const total = visibleQuestions(journey).length;
    motion.progress(progress, position + 1, total, q.label);
    progressText.textContent = c.progress(position + 1, total);
  };
  updateProgress();
  const form = el('form');
  form.noValidate = true;
  const fieldset = el('fieldset');
  const legend = el('legend');
  const heading = el('h1', q.label);
  heading.tabIndex = -1;
  legend.append(heading);
  fieldset.append(legend);
  const helper = el(
    'p',
    q.type === 'text'
      ? q.optional
        ? c.optional
        : c.requiredText
      : q.max
        ? c.chooseLimit(q.max)
        : q.type === 'multi'
          ? c.chooseMany
          : c.chooseOne,
    'muted',
  );
  helper.id = 'question-help';
  fieldset.append(helper);
  fieldset.setAttribute('aria-describedby', 'question-help question-error');
  const contact = el('div', undefined, 'quiz-contact');
  const renderContact = (animate = false) =>
    motion.conditional(
      contact,
      () => {
        const field = contactField(q, journey.answers);
        if (!field) return;
        const wrap = el('div', undefined, 'field');
        const label = el('label', field.label);
        label.htmlFor = field.id;
        const input = el('input');
        input.type = field.type;
        input.id = field.id;
        input.name = field.id;
        input.required = true;
        input.maxLength = field.max;
        input.autocomplete = field.type === 'email' ? 'email' : 'tel';
        input.inputMode = field.type === 'email' ? 'email' : 'tel';
        input.value = String(journey.answers[field.id] ?? '');
        const help = el('small', field.help, 'muted');
        help.id = `${field.id}-help`;
        input.setAttribute('aria-describedby', `${help.id} question-error`);
        input.addEventListener('input', () => {
          journey.answers[field.id] = input.value;
          input.removeAttribute('aria-invalid');
          root.querySelector<HTMLElement>('#question-error')!.textContent = '';
        });
        wrap.append(label, input, help);
        return wrap;
      },
      animate,
    );
  if (q.type === 'text') {
    const input = el('textarea');
    input.value = String(journey.answers[q.id] ?? '');
    input.maxLength = 2000;
    input.required = !q.optional;
    input.setAttribute('aria-label', q.label);
    input.addEventListener('input', () => {
      journey.answers[q.id] = input.value;
    });
    fieldset.append(input);
  } else {
    const choices = el('div', undefined, q.examples ? 'choices choices-illustrated' : 'choices');
    const otherChoices = q.examples ? el('div', undefined, 'choices choices-followup') : choices;
    for (const [index, option] of (q.options ?? []).entries()) {
      const example = q.examples?.[option];
      const label = el('label', undefined, example ? 'choice choice-illustrated' : 'choice');
      const input = el('input');
      input.type = q.type === 'multi' ? 'checkbox' : 'radio';
      input.name = q.id;
      input.value = option;
      input.id = `answer-${index}`;
      const answer = journey.answers[q.id];
      input.checked = Array.isArray(answer) ? answer.includes(option) : answer === option;
      input.addEventListener('change', () => {
        if (motion.active) return;
        const error = root.querySelector<HTMLElement>('#question-error')!;
        error.textContent = '';
        if (q.type === 'single' || q.type === 'contact') journey.answers[q.id] = option;
        else {
          let chosen = Array.isArray(journey.answers[q.id])
            ? [...(journey.answers[q.id] as string[])]
            : [];
          if (input.checked) {
            if (exclusive(option)) chosen = [];
            else chosen = chosen.filter((x) => !exclusive(x));
            if (q.max && chosen.length >= q.max) {
              input.checked = false;
              error.textContent = c.errorLimit(q.max);
              return;
            }
            // Keep the listed order, so choosing in another order is not a different enquiry.
            chosen = q.options!.filter((x) => x === option || chosen.includes(x));
          } else chosen = chosen.filter((x) => x !== option);
          journey.answers[q.id] = chosen;
          for (const group of [choices, otherChoices])
            group
              .querySelectorAll<HTMLInputElement>('input')
              .forEach((i) => (i.checked = chosen.includes(i.value)));
        }
        journey.answers = pruneHiddenAnswers(journey);
        updateProgress();
        if (q.type === 'contact') renderContact(true);
      });
      if (example) {
        const image = el('img');
        image.src = example.image;
        image.alt = example.alt;
        image.width = 640;
        image.height = 400;
        image.decoding = 'async';
        input.setAttribute('aria-label', option);
        const title = el('span', undefined, 'choice-title');
        title.append(input, el('span', option));
        const description = el('span', example.description, 'choice-description');
        description.id = `answer-${index}-description`;
        input.setAttribute('aria-describedby', description.id);
        label.append(image, title, description);
        const card = el('div', undefined, 'choice-card');
        const credit = el(
          'a',
          example.guide ? `${option} design guide` : example.credit,
          'choice-credit',
        );
        credit.href = example.guide ?? example.source;
        credit.target = '_blank';
        credit.rel = 'noopener noreferrer';
        credit.setAttribute(
          'aria-label',
          example.guide
            ? `${option} design guide (opens in a new tab)`
            : `${option} reference: ${example.credit} (opens in a new tab)`,
        );
        card.append(label);
        card.append(credit);
        choices.append(card);
      } else {
        label.append(input, el('span', option));
        otherChoices.append(label);
      }
    }
    fieldset.append(choices);
    if (otherChoices !== choices && otherChoices.childElementCount) fieldset.append(otherChoices);
  }
  if (q.type === 'contact') {
    fieldset.append(contact);
    renderContact();
  }
  form.append(fieldset);
  root.append(form);
  if (q.id === 'websites-2-4') paragraph(c.assetsText, 'muted');
  if (
    journey.service === 'ai-automation' &&
    (q.id === 'ai-automation-1-8' || q.id === 'ai-automation-2-11')
  )
    paragraph(c.sensitiveNotice, 'notice');
  if (q.help) paragraph(q.help, 'notice');
  if (q.id === 'ai-automation-2-10') paragraph(c.authorityNotice, 'notice');
  const error = errorNode();
  const controls = actions();
  controls.append(
    button(c.back, () =>
      motion.go(() => {
        if (editing) {
          review(partial);
        } else if (position > 0) {
          position--;
          question();
        } else intro();
      }, 'back'),
    ),
  );
  const next = el('button', editing ? c.reviewTitle : c.continue, 'button primary');
  next.type = 'submit';
  form.id = 'active-question';
  next.setAttribute('form', 'active-question');
  controls.append(
    next,
    button(c.later, () => motion.go(() => review(true))),
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (motion.enabled && (motion.active || !form.isConnected)) return;
    const message = validateQuestion(q, journey.answers);
    if (message) {
      const field = contactField(q, journey.answers);
      if (field) document.getElementById(field.id)?.setAttribute('aria-invalid', 'true');
      showError(error, message);
      return;
    }
    if (!editing) trackProgress('question_step_completed', position + 1);
    journey.answers = pruneHiddenAnswers(journey);
    if (needsBranding(journey) && !assetDecision && q.id === 'websites-2-4') {
      assetBranch();
      return;
    }
    motion.go(advance);
  });
  queueMicrotask(() => motion.focus(heading));
}
function advance() {
  if (editing) {
    review(partial);
    return;
  }
  if (position < visibleQuestions(journey).length - 1) {
    position++;
    question();
  } else {
    partial = false;
    details();
  }
}
function assetBranch() {
  clear('assets');
  title(c.assetsTitle);
  paragraph(c.assetsText, 'lead');
  const a = link(c.assetsOpen, '/enquiry/?service=branding&brief=short&stage=2', 'button primary');
  a.target = '_blank';
  a.rel = 'noopener';
  a.addEventListener('click', () => {
    assetDecision = true;
  });
  actions().append(
    a,
    button(c.assetsLater, () => {
      assetDecision = true;
      advance();
    }),
    button(c.continue, () => {
      assetDecision = true;
      advance();
    }),
  );
}
function details() {
  clear('details');
  title(c.customerTitle);
  const hasContact = hasContactQuestion(journey);
  paragraph(
    journey.promo ? c.promoFieldIntro : hasContact ? c.contactDetailsIntro : c.customerIntro,
    'lead',
  );
  const form = el('form');
  form.noValidate = true;
  for (const [key, labelText] of Object.entries(customerLabels) as [keyof Customer, string][]) {
    if (key === 'companyNumber' && !journey.promo) continue;
    if (hasContact && (key === 'email' || key === 'phone')) continue;
    const label = el('label', undefined, 'field');
    label.append(el('span', labelText));
    const input = el('input');
    input.type = key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text';
    input.name = key;
    input.maxLength = key === 'companyNumber' ? 8 : 150;
    input.value = customer[key];
    input.autocomplete =
      key === 'name'
        ? 'name'
        : key === 'email'
          ? 'email'
          : key === 'phone'
            ? 'tel'
            : key === 'company'
              ? 'organization'
              : 'off';
    input.addEventListener('input', () => {
      customer[key] = input.value;
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    });
    label.append(input);
    form.append(label);
  }
  const submit = el('button', c.contactContinue, 'button primary');
  submit.type = 'submit';
  form.append(submit);
  root.append(form);
  const error = errorNode();
  const invalid = (key: keyof Customer, message: string) => {
    const input = form.querySelector(`[name="${key}"]`)!;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', error.id);
    showError(error, message);
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (motion.enabled && (motion.active || !form.isConnected)) return;
    if (!hasContact && customer.email.trim() && !validContactEmail(customer.email)) {
      invalid('email', c.emailError);
      return;
    }
    if (!hasContact && customer.phone.trim() && !validWhatsAppNumber(customer.phone)) {
      invalid('phone', c.phoneError);
      return;
    }
    // An unfinished summary can be saved before the company details are known.
    if (!partial && companyDetailsMissing(journey, customer)) {
      invalid(customer.company.trim() ? 'companyNumber' : 'company', c.companyError);
      return;
    }
    motion.go(() => review(partial));
  });
  actions().append(
    button(c.back, () =>
      motion.go(() => {
        if (partial) return review(true);
        position = visibleQuestions(journey).length - 1;
        question();
      }, 'back'),
    ),
  );
}
function customerRows(): SummaryRow[] {
  const hasContact = hasContactQuestion(journey);
  return (Object.entries(customer) as [keyof Customer, string][])
    .filter(
      ([key, value]) =>
        value.trim() &&
        (key !== 'companyNumber' || journey.promo) &&
        !(hasContact && (key === 'email' || key === 'phone')),
    )
    .map(([key, value]) => ({ label: customerLabels[key], value }));
}
function editQuestion(id: string) {
  position = visibleQuestions(journey).findIndex((q) => q.id === id);
  editing = true;
  question();
}
function resume() {
  partial = false;
  question();
}
function review(unfinished = false) {
  partial = unfinished;
  editing = false;
  clear('review');
  title(unfinished ? c.partial : c.reviewTitle);
  paragraph(unfinished ? c.partialText : c.reviewIntro, 'lead');
  if (customerSuppliesContent(journey)) paragraph(c.contentNotice, 'notice');
  const questions = visibleQuestions(journey);
  for (const [order, q] of questions.entries()) {
    const answer = journey.answers[q.id];
    if (unfinished && (!answer || !answer.length)) continue;
    const row = el('div', undefined, 'review-row');
    if (motion.enabled) row.style.setProperty('--enquiry-order', String(Math.min(order, 3)));
    const content = el('div');
    const rows = questionSummary(q, journey.answers);
    if (!rows.length) rows.push({ label: q.label, value: c.notProvided });
    for (const row of rows) content.append(el('strong', row.label), el('p', row.value));
    const edit = button(c.edit, () => motion.go(() => editQuestion(q.id), 'back'));
    edit.setAttribute('aria-label', `${c.edit}: ${q.label}`);
    row.append(content, edit);
    root.append(row);
  }
  const contact = el('div', undefined, 'review-row');
  const text = el('div');
  text.append(el('h2', c.customerTitle));
  customerRows().forEach((row) => text.append(el('p', `${row.label}: ${row.value}`)));
  if (motion.enabled) contact.style.setProperty('--enquiry-order', '3');
  contact.append(
    text,
    button(c.edit, () => motion.go(details, 'back')),
  );
  root.append(contact);
  const protection = el('label', undefined, 'choice');
  const check = el('input');
  check.type = 'checkbox';
  check.disabled = true;
  check.checked = false;
  check.setAttribute('aria-describedby', 'protection-note');
  protection.append(check, el('span', c.protect));
  root.append(protection);
  const note = el('p', c.protectionUnavailable, 'muted');
  note.id = 'protection-note';
  root.append(note);
  const error = errorNode();
  const controls = actions();
  controls.append(
    button(c.resume, () => motion.go(resume, 'back')),
    button(c.download, () => void generate(error), unfinished ? 'button primary' : 'button'),
  );
  if (!unfinished) {
    submission(controls, error);
    if (!firstIncompleteQuestion(journey)) trackProgress('questionnaire_completed');
  }
}
// The only place that sends an enquiry, and only when the visitor chooses Submit Enquiry.
function submission(controls: HTMLElement, error: HTMLElement) {
  const missing = missingPart(journey, customer);
  const enquiry = projectEnquiry(journey, customer);
  const status = el('p', undefined, 'notice');
  status.id = 'submission-status';
  status.setAttribute('role', 'status');
  controls.before(status);
  if (received()) {
    status.textContent = c.alreadyReceived;
    return;
  }
  status.textContent = missing
    ? c.submitMissing[missing]
    : submitter.anyReceived()
      ? c.submitChanged
      : c.submitReady;
  // Opened separately, because leaving this page clears the answers.
  const privacy = el('p', c.submitPrivacy + ' ', 'muted');
  const privacyLink = el('a', c.submitPrivacyLink);
  privacyLink.href = '/privacy/';
  privacyLink.target = '_blank';
  privacy.append(privacyLink, '.');
  controls.before(privacy);
  const submit = button(c.submit, () => void send(), 'button primary');
  submit.disabled = !!missing;
  submit.setAttribute('aria-describedby', status.id);
  // The main action comes first, for the keyboard as well as on a narrow screen.
  const main = [submit];
  if (missing)
    main.push(
      button(c.completeMissing[missing], () =>
        motion.go(() => {
          const question = firstIncompleteQuestion(journey);
          if (question) editQuestion(question.id);
          else details();
        }, 'back'),
      ),
    );
  controls.prepend(...main);
  async function send() {
    const unlock = lockButtons();
    error.textContent = '';
    status.hidden = false;
    status.textContent = c.submittingText;
    submit.textContent = c.submitting;
    try {
      await submitter.submit(enquiry);
      submitted();
    } catch (reason) {
      unlock();
      status.hidden = true;
      submit.textContent = c.submitRetry;
      submit.setAttribute('aria-describedby', error.id);
      error.textContent = reason instanceof EnquiryRefused ? c.submitRefused : c.submitFailed;
      offerContactLinks();
      submit.focus();
    }
  }
}
function confirmedTitle(text: string) {
  title(text);
  if (!motion.enabled) return;
  const heading = root.querySelector<HTMLHeadingElement>('h1')!;
  const confirmation = el('div', undefined, 'enquiry-ready-title');
  const tick = el('span', '✓', 'enquiry-confirm');
  tick.setAttribute('aria-hidden', 'true');
  heading.before(confirmation);
  confirmation.append(tick, heading);
}
function submitted() {
  clear('submitted');
  confirmedTitle(c.submitted);
  paragraph(c.submittedText, 'lead');
  paragraph(c.submittedCopy, 'notice');
  const error = errorNode();
  actions().append(
    button(c.download, () => void generate(error), 'button primary'),
    button(c.reviewTitle, () => motion.go(review)),
    button(c.newProject, exit),
  );
}
// Creates and downloads the PDF in this browser. It never sends anything.
async function generate(error: HTMLElement) {
  const unlock = lockButtons();
  const draft =
    partial || !!firstIncompleteQuestion(journey) || companyDetailsMissing(journey, customer);
  root.setAttribute('aria-busy', 'true');
  error.textContent = c.creating;
  track('pdf_generation_started');
  try {
    const { createPDF } = await import('../lib/pdf');
    pdf = await createPDF({
      journey,
      customer: customerRows(),
      partial: draft,
      submitted: received(),
    });
    track('pdf_generated');
    ready(draft);
    downloadPDF();
  } catch {
    track('pdf_generation_failed');
    error.textContent = c.pdfFailed;
    unlock();
    offerContactLinks();
  } finally {
    root.removeAttribute('aria-busy');
  }
}
const pdfFilename = () =>
  journey.service === 'ai-automation' ? automationCopy.pdfFilename : c.pdfFilename;
const downloadPDF = () => download(pdf!, pdfFilename());
function ready(draft: boolean) {
  clear('ready');
  confirmedTitle(draft ? c.readyDraft : c.ready);
  const sent = received();
  paragraph(draft ? c.readyDraftText : sent ? c.readyReceivedText : c.readyText, 'lead');
  if (!sent) paragraph(c.readyMemory, 'notice');
  const error = errorNode();
  const controls = actions();
  if (partial) controls.append(button(c.resume, () => motion.go(resume, 'back'), 'button primary'));
  else submission(controls, error);
  controls.append(button(c.downloadAgain, downloadPDF));
  // Someone whose enquiry has arrived should not be asked to send it again.
  if (!sent) controls.append(...contactLinks());
  const file = new File([pdf!], pdfFilename(), { type: 'application/pdf' });
  if (canShare(file))
    controls.append(
      button(c.share, async () => {
        track('device_share_selected');
        try {
          await share(file);
        } catch (e) {
          error.textContent =
            e instanceof DOMException && e.name === 'AbortError' ? c.shareCancelled : c.shareFailed;
        }
      }),
    );
  controls.append(
    button(c.reviewTitle, () => motion.go(() => review(partial))),
    button(c.newProject, exit),
  );
}
const exitDialog = document.querySelector<HTMLDialogElement>('#exit-dialog')!;
function exit() {
  exitDialog.showModal();
}
document.querySelector('#exit-stay')?.addEventListener('click', () => exitDialog.close());
document.querySelector('#exit-confirm')?.addEventListener('click', () => {
  journey.answers = {};
  journey.promo = false;
  customer = { ...emptyCustomer };
  pdf = undefined;
  submitter.reset();
  exitDialog.close();
  selection();
});
window.addEventListener('beforeunload', (event) => {
  // Nothing is lost once the PDF has been downloaded or the enquiry has been received.
  const saved = ['ready', 'submitted'].includes(screen) && !submitter.busy();
  if (Object.keys(journey.answers).length && !saved) event.preventDefault();
});
// URLs accept only non-personal routing values; no answers, campaign marker or customer fields.
const requestedService = normalizeService(params.get('service')) ?? null;
if (journey.promo) start('websites');
else if (isService(requestedService)) motion.go(() => start(requestedService), 'rise');
else if (params.get('route') === 'help') motion.go(routing, 'rise');
else selection();
