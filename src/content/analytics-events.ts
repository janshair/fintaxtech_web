import type { ServiceId } from '../lib/types';
import type { LeadType } from './google-tag';

// Everything that may be sent to Google Analytics is listed here: event names, the parameters each
// event accepts and the values each parameter accepts. Anything else is dropped before sending.
// Never add a value that a visitor typed or an answer they gave.
const services = [
  'websites',
  'mobile-apps',
  'branding',
  'ai-automation',
  'seo',
  'custom-software',
  'not-sure',
] as const satisfies readonly (ServiceId | 'custom-software' | 'not-sure')[];
const leadTypes = [
  'project_enquiry',
  'contact_form',
  'consultation_booking',
] as const satisfies readonly LeadType[];
/** The packages on /pricing/, named by packageId(). A unit test compares them. */
const packages = [
  'design-set',
  'logo-design',
  'logo-and-brand-style',
  'full-brand-identity',
  'brand-launch-kit',
  'placeholder-website',
  'single-landing-page',
  'business-website',
  'corporate-website',
  'e-commerce-website',
  '3d-and-custom-web-application',
  'starter-app',
  'ios-and-android-app',
  'growth-app',
  'starter-automation',
  'assistant-with-knowledge-base',
  'multi-workflow-automation',
  'search-visibility-audit',
  'local-visibility-setup',
  'complete-visibility-setup',
  'visibility-care',
  'visibility-growth',
] as const;
const templateCategories = [
  'motion',
  '3d',
  'landing',
  'placeholder',
  'branding',
  'mobile-apps',
  'ai-automation',
] as const;

export const parameterValues = {
  lead_type: leadTypes,
  service: services,
  enquiry_stage: ['first', 'detailed', 'short', 'promo'],
  /** The position of a question, never which question or what was answered. */
  step_number: Array.from({ length: 60 }, (_, index) => index + 1),
  package_id: packages,
  template_category: templateCategories,
  destination: ['enquiry', 'contact', 'booking'],
} as const;
export type Parameter = keyof typeof parameterValues;
export type Parameters = { [Name in Parameter]?: (typeof parameterValues)[Name][number] };

const journey = ['service', 'enquiry_stage'] as const;
export const eventParameters = {
  page_view: ['service', 'template_category'],
  // A lead the enquiry script has confirmed. Only trackLead() may send it.
  generate_lead: ['lead_type', 'service'],
  // Interactions. None of these is a lead.
  phone_click: [],
  whatsapp_click: [],
  email_click: [],
  enquiry_link_click: ['destination'],
  service_selected: journey,
  questionnaire_started: journey,
  question_step_completed: [...journey, 'step_number'],
  questionnaire_completed: journey,
  pdf_generation_started: journey,
  pdf_generated: journey,
  pdf_generation_failed: journey,
  device_share_selected: [],
  booking_started: [],
  contact_form_started: [],
  pricing_viewed: [],
  package_selected: ['package_id', 'service'],
  estimate_started: ['service'],
  estimate_completed: ['service'],
  template_preview: ['template_category'],
  // The form that puts a visitor's business name on a demo: opened, then sent. Never the name.
  demo_form_opened: ['template_category'],
  demo_preview_requested: ['template_category'],
  case_study_viewed: [],
  external_project_viewed: [],
  promo_viewed: [],
  promo_application_started: [],
  theme_changed: [],
  project_assistant_invitation_shown: [],
  project_assistant_opened: [],
  project_assistant_option_selected: [],
  project_assistant_destination_clicked: [],
  project_assistant_dismissed: [],
} as const satisfies Record<string, readonly Parameter[]>;
export type EventName = keyof typeof eventParameters;
/** What the rest of the site may send. Page views and leads have their own functions. */
export type InteractionName = Exclude<EventName, 'page_view' | 'generate_lead'>;

/** The parameters this event accepts, without any value that is not listed above. */
export function safeParameters(event: EventName, values: Record<string, unknown>): Parameters {
  return Object.fromEntries(
    (eventParameters[event] as readonly Parameter[])
      .filter((name) => (parameterValues[name] as readonly unknown[]).includes(values[name]))
      .map((name) => [name, values[name]]),
  );
}

/** A stable ID for a published package, such as "business-website". */
export const packageId = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
