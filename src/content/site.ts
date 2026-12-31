import { blogCopy } from './blog.ts';

const brandName = 'FinTaxTech';
const brandAbbreviation = 'FTT';
const fullBrandName = `${brandName} (${brandAbbreviation})`;

export const company = {
  name: brandName,
  abbreviation: brandAbbreviation,
  legal: 'Fintaxtech Ltd',
  tagline: 'Smarter systems. Human standards.',
  scope:
    "FinTaxTech provides technology and design services. We don't provide accounting, tax or payroll services.",
  email: 'ask@fintaxtech.co.uk',
  phone: '+44 7442 906018',
  whatsapp: '447442906018',
  number: 'SC807896',
  address: '79 Yarrow Terrace, Dundee, Scotland, DD2 4DX',
  hours: 'Monday to Friday, 09:00–18:00 UK time. Closed Saturday and Sunday',
  response: 'We aim to reply within two UK business days.',
  url: 'https://fintaxtech.co.uk',
  bookingURL:
    'https://calendar.google.com/calendar/appointments/schedules/AcZssZ1bPB3zkV37qZYkX-F8pplsZjHiMOCKoPVz9rT_ZNEqtD2aHW0t-ga3Iaj2ClvE0LZzpZhvpcgA?gv=true',
  description: `${fullBrandName} is an engineering-led technology company based in Dundee, Scotland. We build websites, mobile apps, custom software and business automation, and design brand identities for clients across the UK and internationally.`,
  registryName: 'Companies House',
  registryURL: 'https://find-and-update.company-information.service.gov.uk/company/SC807896',
};
export const ui = {
  home: 'Home',
  nav: 'Main navigation',
  footerNav: 'Footer navigation',
  start: 'Request a project quote',
  choose: 'Choose a service',
  bookAppointment: 'Book an appointment',
  explore: 'View service',
  requirements: 'Start requirements',
  menu: 'Menu',
  theme: 'Switch colour theme',
  skip: 'Skip to content',
  services: 'Services',
  notSure: 'I’m not sure',
  routeHelp: 'Answer a short routing question to find a starting point.',
  contact: 'Contact',
  email: 'Email us',
  call: 'Call us',
  legal: 'Company and policies',
  copyright: '© Fintaxtech Ltd. All rights reserved.',
  registration: 'Registered in Scotland · Company SC807896',
  markAlt: 'The FinTaxTech mark: F and two T forms that resemble pi',
  external: 'Visit project website',
  finalTitle: 'Tell us what you want to create',
  finalText:
    'Choose a service and answer a few questions. We review your answers and aim to reply within two UK business days.',
  backHome: 'Back to home',
  notFound: 'This page could not be found',
  notFoundText: 'The address may have changed. Choose a service or return to the homepage.',
  work: 'Our work',
  draftLegal:
    'This policy reflects our intended operating practices. Final legal review is still pending.',
  process: 'How It Works',
  pricing: 'Packages',
  about: 'About',
  nojs: 'The information on this site is available without JavaScript. To use the questionnaire, enable JavaScript or contact us by email or WhatsApp.',
};
export const booking = {
  route: '/book/',
  label: 'Book a 30-minute consultation',
  expectation: 'The consultation is on Google Meet, at a time you choose.',
  description: 'Choose an available time to discuss your project with FinTaxTech on Google Meet.',
  intro:
    'Use this 30-minute Google Meet consultation to discuss your goals, what you need and the next step for your project.',
  confirmation:
    'Choose a day and a time below. We will email you a calendar invitation with the Google Meet link.',
  contactLabel: 'Use the contact form',
};
export const contactRedirect = {
  legacyRoute: '/contact.html',
  destination: '/start/',
  title: 'Continue to our project enquiry',
  message:
    'You are being redirected to our project enquiry. If you are not redirected automatically, use the link below.',
};
export const navigation = [
  ['/', 'Home'],
  // ['/services/', 'Services'],
  ['/work/', 'Our work'],
  ['/templates/website/motion/', 'Website templates'],
  // ['/how-it-works/', 'How It Works'],
  ['/pricing/', ui.pricing],
  // ['/about/', 'About'],
  ['/blog/', blogCopy.label],
  ['/contact/', 'Contact'],
];
/** The normal payment stages. Website figures match the website estimate catalogue. */
export const paymentStages = {
  websites:
    '50% before work starts, 30% after design approval and 20% before final launch or handover',
  other: '50% before work begins and 50% at final approval, before launch or unrestricted delivery',
};
const paymentFaq = [
  'How do payments work?',
  `For websites, normally ${paymentStages.websites}. For other projects, normally ${paymentStages.other}. Third-party costs are separate.`,
];

export const home = {
  headline: 'Technology That Connects Your Business and Powers',
  headlineWords: ['Growth', 'Productivity', 'Efficiency', 'Innovation'],
  intro: `At ${fullBrandName}, we design and develop mobile apps, websites and custom software that solve real business challenges, simplify everyday operations and support growth.`,
  supportingIntro:
    'We design recognisable brand identities and connect existing tools to reduce manual work. Our team takes responsibility for technical decisions, testing and delivery.',
  serviceArea: 'Based in Dundee, Scotland · Supporting businesses across the UK and beyond',
  why: 'Why FinTaxTech',
  whyTitle: 'A capable partner asking clear questions.',
  reasons: [
    [
      'Structured questions make requirements clearer.',
      'One question at a time, mostly by choosing, so your requirements are easier to explain.',
    ],
    [
      'Plan for the work your business needs to do.',
      'We agree the requirements, choose a design that your team can use and maintain, and check the results against the brief before delivery.',
    ],
    [
      'Your business accounts stay yours.',
      'Your repository, domain, email, analytics, and store accounts remain in your name.',
    ],
    [
      'Agree the scope before work begins.',
      'Deliverables, revisions, timing, ownership, and payment are set out in a written proposal.',
    ],
  ],
  four: 'Five services. One clear process.',
  processTitle: 'From an idea to an agreed plan.',
  steps: ['Choose what you need', 'Answer straightforward questions', 'Receive a clear proposal'],
  pdfNotice:
    'You can submit your answers to us when you are ready, or save them as a PDF. Neither is a commitment to proceed.',
  priceTitle: 'Pricing follows the scope',
  priceText:
    'We review your requirements and prepare a written proposal. You know the deliverables, exclusions, timing, and cost before work starts.',
  faqTitle: 'A little clarity, before you start.',
  faqs: [
    [
      'Do you work with customers outside the UK?',
      'Yes. We work with customers worldwide by email and WhatsApp, and hold scheduled meetings on Google Meet. Quotes are in GBP and projects are subject to practical and legal feasibility.',
    ],
    [
      'Who owns the finished work?',
      'After full payment, you own the agreed final deliverables, subject to third-party licences. Our internal tools, workflows and methods remain ours.',
    ],
    paymentFaq,
    [
      'Can you fix my existing website or app?',
      'We accept new builds and complete redesigns or rebuilds. Legacy-code repairs and partial rescue projects are outside our scope.',
    ],
    [
      'How do you check the quality of your work?',
      'Our team makes the technical decisions and reviews the work against the agreed requirements. For software projects, we review the code and test key user journeys, including relevant accessibility and security checks, before delivery.',
    ],
    [
      'Does downloading the PDF send you my enquiry?',
      'No. The PDF is created on your device and is not sent to us, even if some questions are unanswered. To send your answers and contact details to FinTaxTech, complete the questionnaire and choose Submit Enquiry. You can also attach the PDF to an email or WhatsApp message.',
    ],
  ],
};
export const homepageFaqs = home.faqs.filter((faq) => faq !== paymentFaq);

/** Google asks sites that use its tags to link to both pages. */
export const googlePrivacyLinks: [label: string, href: string][] = [
  ['How Google uses your personal data', 'https://business.safety.google/privacy/'],
  [
    'How Google uses information from sites that use its services',
    'https://policies.google.com/technologies/partner-sites',
  ],
];

export const consentCopy = {
  title: 'Your privacy, your choice.',
  description:
    'With your consent, Google Analytics measures visits, and Google Ads measures and can personalise ads.',
  accept: 'Accept all',
  reject: 'Reject all',
  /** The banner shows the first word only. Screen readers hear the whole name. */
  manage: 'Manage cookies',
  skip: 'Cookie choices',
  save: 'Save preferences',
  essential: 'Essential preferences',
  essentialDetail:
    'Theme, brand animation, consent and Project Assistant display preferences stay on this device. Your answers are kept only in memory while this page is open.',
  wordmark: 'Animate the FinTaxTech wordmark',
  analytics: 'Optional analytics',
  analyticsDetail:
    'Google Analytics can measure visits, the campaign that brought you here, how far you get through an enquiry and whether one was sent. We do not send form answers, contact details or PDF contents.',
  advertising: 'Optional advertising',
  advertisingDetail:
    'Google Ads can link a visit or an enquiry to the advert you clicked, and can personalise ads. We do not send form answers or contact details.',
  close: 'Close preferences',
  link: 'Cookie policy',
};

export const selectorCopy = {
  title: 'What would you like FinTaxTech to help you create?',
  cardArrow: '↗',
  helpArrow: '→',
};
