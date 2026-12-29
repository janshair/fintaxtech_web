import type { LocalEvidence } from '../service-locations';

export type Link = LocalEvidence['links'][number];

export const link = (href: string, label: string): Link => ({ href, label });
export const guides = {
  reviews: link('/blog/get-more-google-reviews-and-reply/', 'Ask for reviews and reply to them'),
  summaries: link(
    '/blog/ai-summaries-of-long-documents/',
    'Use AI summaries of long documents safely',
  ),
  aiFirst: link(
    '/blog/which-business-tasks-to-hand-to-ai-first/',
    'Choose which tasks to hand to AI first',
  ),
  aiMode: link('/blog/google-ai-mode-for-small-businesses/', 'See what Google AI Mode changes'),
  aiReceptionist: link(
    '/blog/ai-receptionists-for-small-businesses/',
    'What an AI receptionist can handle',
  ),
  appLanguages: link(
    '/blog/app-localisation-several-languages/',
    'Plan an app for several languages',
  ),
  appOrWebsite: link(
    '/blog/mobile-app-or-mobile-friendly-website/',
    'Decide between an app and a mobile website',
  ),
  bookingOrForm: link(
    '/blog/do-you-need-a-booking-system-or-a-contact-form/',
    'Choose a booking system or a contact form',
  ),
  brandColours: link('/blog/choosing-brand-colours-and-fonts/', 'Choose brand colours and fonts'),
  brandLocations: link(
    '/blog/one-brand-across-several-locations/',
    'Keep one brand across several locations',
  ),
  businessProfile: link(
    '/blog/google-business-profile-setup-guide/',
    'Set up a Google Business Profile',
  ),
  customerWords: link(
    '/blog/find-the-words-customers-search-for/',
    'Find the words your customers search for',
  ),
  documents: link('/blog/ai-document-extraction-explained/', 'How AI reads details from documents'),
  firstVersion: link('/blog/mvp-vs-full-mobile-app/', 'Decide what the first version needs'),
  googleMaps: link('/blog/show-up-on-google-maps/', 'Show up on Google Maps'),
  holidayHours: link(
    '/blog/holiday-opening-hours-google-bing-website/',
    'Update your holiday opening hours',
  ),
  locationPages: link(
    '/blog/location-pages-without-duplicate-content/',
    'Write location pages worth reading',
  ),
  logoBrief: link('/blog/how-to-write-a-logo-design-brief/', 'Write a logo design brief'),
  logoStyles: link('/templates/branding/logo/', 'Compare logo styles'),
  offline: link('/blog/does-your-app-need-to-work-offline/', 'Decide what should work offline'),
  print: link('/blog/designing-for-print-without-owning-a-press/', 'Prepare artwork for a printer'),
  push: link('/blog/push-notifications-without-annoying-people/', 'Plan useful push notifications'),
  rebrand: link(
    '/blog/rebrand-or-refresh-your-business-brand/',
    'Decide between a rebrand and a refresh',
  ),
  stationery: link(
    '/blog/stationery-and-marketing-assets-after-logo/',
    'Choose what to design after the logo',
  ),
  trades: link('/blog/websites-for-trades/', 'What a trades website needs'),
  translate: link(
    '/blog/translating-your-website-brand-voice/',
    'Translate a website and keep its voice',
  ),
};
export const demo = {
  accountants: link(
    '/templates/website/3d/accountants-and-bookkeepers/',
    'Try an accountant website demo',
  ),
  barbers: link('/templates/website/motion/barbershops/', 'Try a barbershop website demo'),
  cars: link('/templates/website/motion/car-repair-garages/', 'Try a car repair website demo'),
  gyms: link('/templates/website/motion/gyms-and-fitness-centres/', 'Try a gym website demo'),
  joiners: link('/templates/website/3d/carpenters-and-joiners/', 'Try a joiner website demo'),
  juice: link('/templates/website/3d/juice-and-smoothie-bars/', 'Try a juice bar website demo'),
  beauty: link(
    '/templates/website/motion/beauty-nail-and-lash-salons/',
    'Try a salon website demo',
  ),
  cleaning: link(
    '/templates/website/motion/cleaning-companies/',
    'Try a cleaning company website demo',
  ),
  consultants: link('/templates/website/3d/business-consultants/', 'Try a consultant website demo'),
  electricians: link('/templates/website/3d/electricians/', 'Try an electrician website demo'),
  food: link(
    '/templates/website/3d/pasta-shops-and-takeaways/',
    'Try a food business website demo',
  ),
  gardeners: link(
    '/templates/website/3d/gardeners-and-landscapers/',
    'Try a landscaper website demo',
  ),
  kitchens: link(
    '/templates/website/3d/kitchen-and-bathroom-fitters/',
    'Try a kitchen fitter website demo',
  ),
  photographers: link('/templates/website/3d/photographers/', 'Try a photographer website demo'),
  plumbers: link(
    '/templates/website/motion/plumbers-and-heating-engineers/',
    'Try a plumber website demo',
  ),
  roofers: link('/templates/website/3d/roofers/', 'Try a roofer website demo'),
};
export const app = {
  booking: link('/templates/mobile-apps/booking-appointments/', 'Explore a booking app concept'),
  field: link(
    '/templates/mobile-apps/field-service-inspections/',
    'Explore a field service app concept',
  ),
  loyalty: link(
    '/templates/mobile-apps/customer-loyalty-rewards/',
    'Explore a loyalty app concept',
  ),
  training: link('/templates/mobile-apps/learning-training/', 'Explore a training app concept'),
};
export const ai = {
  accounting: link(
    '/templates/ai-automation/accounting-bookkeeping/',
    'Automation for accountants',
  ),
  agencies: link(
    '/templates/ai-automation/marketing-creative-agencies/',
    'Automation for creative agencies',
  ),
  construction: link(
    '/templates/ai-automation/construction-trades/',
    'Automation for construction and trades',
  ),
  hotels: link(
    '/templates/ai-automation/hotels-hospitality/',
    'Automation for hotels and hospitality',
  ),
  legal: link('/templates/ai-automation/legal-services/', 'Automation for legal services'),
  manufacturing: link('/templates/ai-automation/manufacturing/', 'Automation for manufacturers'),
  property: link('/templates/ai-automation/property-lettings/', 'Automation for property teams'),
  retail: link('/templates/ai-automation/retail-ecommerce/', 'Automation for online shops'),
  transport: link(
    '/templates/ai-automation/transport-logistics/',
    'Automation for transport and logistics',
  ),
};
export const seoPackages = link('/pricing/#seo', 'Compare SEO packages');
