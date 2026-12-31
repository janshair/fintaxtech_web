import { automationCopy } from './ai-automation';
import { company } from './site';
import type { ServiceId } from '../lib/types';

// searchSubject is for a service whose search title differs from its page heading.
function servicePageHeadings(subject: string, searchSubject = subject) {
  const headingFor = (audience: string) => `${subject} for ${audience}`;
  const searchTitleFor = (audience: string) => `${searchSubject} for ${audience}`;
  const heading = headingFor('UK Businesses');
  const searchTitle = searchTitleFor('UK Businesses');
  return {
    headingFor,
    searchTitleFor,
    heading,
    searchTitle,
    seoTitle: `${searchTitle} | ${company.name}`,
  };
}

// The main service page can target a broader search than its area pages.
const mainPageTitle = (searchTitle: string) => ({
  searchTitle,
  seoTitle: `${searchTitle} | ${company.name}`,
});

export const brandingService = {
  route: '/services/branding/',
  name: 'Branding and Graphic Design',
  ...servicePageHeadings('Branding Agency'),
  ...mainPageTitle('Logo Design & Branding Agency for UK Businesses'),
  description:
    'Logo design and branding from a Dundee agency for UK businesses. Brand identity, guidelines and graphics for websites, social media and stationery.',
  intro:
    'We design logos, visual identities and brand guidelines for new businesses and those ready for a refresh. We can also create graphics for your website, social channels and stationery so customers recognise your business wherever they find it.',
};

export const websiteService = {
  route: '/services/websites/',
  name: 'Website Design and Development',
  ...servicePageHeadings('Web Design Agency'),
  description:
    'Website design and development from Dundee, Scotland. Responsive websites, booking experiences and web apps for UK businesses that want clearer enquiries.',
};

export const customSoftwareService = {
  route: '/services/custom-software/',
  name: 'Custom Software Development',
  heading: 'Custom Software Development for UK Businesses',
  seoTitle: 'Custom Software Company in Dundee | FinTaxTech',
  description:
    'Dundee software company building custom dashboards, internal tools, web applications and integrations for UK businesses that have outgrown spreadsheets.',
  intro:
    'FinTaxTech is a software company in Dundee. We build tools for businesses that have outgrown spreadsheets, so records, approvals and reporting sit in one place instead of across inboxes and separate apps.',
};

export const fintechSoftware = {
  title: 'Financial technology (fintech) in Dundee',
  description:
    'FinTaxTech develops software for financial workflows from Dundee, including Safos, our published invoice and receipt app. We can also design custom document workflows, reporting tools and integrations for businesses.',
  href: '/services/#offering-custom-software',
  linkLabel: 'Explore fintech software development',
};

export const mobileAppService = {
  route: '/services/mobile-apps/',
  name: 'Mobile App Development',
  ...servicePageHeadings('Mobile App Development'),
  description:
    'Dundee app developers building custom iOS and Android apps for UK businesses. New apps, complete rebuilds and support with App Store and Google Play releases.',
  intro:
    'Our app developers build custom iOS and Android apps for businesses and founders. Give customers a way to book or access your services, or give staff a tool for the work they do on the move.',
};

const automationTagline = 'Minimum technology. Maximum business value.';

export const automationService = {
  route: automationCopy.redirect.destination,
  name: automationCopy.name,
  alternateName: automationCopy.searchName,
  ...servicePageHeadings('AI and Software Automation', automationCopy.searchName),
  ...mainPageTitle('AI Agents & Automation for UK Businesses'),
  tagline: automationTagline,
  description: `AI agents and automation for UK businesses. ${automationTagline} Less manual work on enquiries, documents and data entry.`,
  intro:
    'We help businesses spend less time on enquiries, documents and repeated data entry. We connect your systems and use rules or AI where they fit.',
};

export const seoService = {
  route: '/services/seo/',
  name: 'SEO, AEO & GEO',
  ...servicePageHeadings('SEO, AEO and GEO Services', 'SEO Services'),
  description:
    'SEO services for UK businesses, covering Google Search, AI Mode and ChatGPT. Audits, local SEO and monthly plans from FinTaxTech in Dundee, Scotland.',
  intro:
    'For businesses that rely on being found online. We help customers find you in Google, and make your website easier for AI tools such as ChatGPT and Google AI Mode to read and quote.',
};

const guidedEnquiry = 'For a quote, answer a few questions online.';

/** What a visitor can ask for on each service page, and what happens when they do. */
export const quoteLinks = {
  websites: {
    href: '/enquiry/?service=websites',
    label: 'Request a website quote',
    how: guidedEnquiry,
  },
  'mobile-apps': {
    href: '/enquiry/?service=mobile-apps',
    label: 'Request a mobile app quote',
    how: guidedEnquiry,
  },
  branding: {
    href: '/enquiry/?service=branding',
    label: 'Request a branding proposal',
    how: 'For a proposal, answer a few questions online.',
  },
  'ai-automation': {
    href: '/enquiry/?service=ai-automation',
    label: 'Request an automation quote',
    how: guidedEnquiry,
  },
  seo: {
    href: '/enquiry/?service=seo',
    label: 'Request an SEO audit',
    how: 'For an audit, answer a few questions online.',
  },
  // The online questions do not cover custom software, so this opens the contact form.
  'custom-software': {
    href: '/contact/',
    label: 'Get a project estimate',
    how: 'For an estimate, send us a short message.',
  },
} satisfies Record<ServiceId | 'custom-software', { href: string; label: string; how: string }>;

export const services = [
  {
    id: 'branding',
    name: brandingService.name,
    short: 'Brand or graphic design',
    description:
      'A professional identity—including your logo, colours and business materials—that makes your business recognisable.',
    title: 'Give your business a clear identity.',
    capabilities: [
      'Logo systems',
      'Brand direction and visual strategy',
      'Stationery and marketing assets',
      'Compact or extended brand guidelines',
      'Visual concept development and refinement',
    ],
    suits:
      'New businesses, growing brands, new products, and organisations ready for a clearer visual direction.',
    boundary:
      'No trademark availability or legal exclusivity guarantee. Naming, extra concepts, and source files must be agreed in the proposal.',
    ownership:
      'You approve the brief and visual direction. Agreed final assets transfer after full payment; editable source is included only where agreed.',
    number: '01',
  },
  {
    id: 'websites',
    name: websiteService.name,
    short: 'Website',
    description:
      'A clear, mobile-friendly website that explains your business and helps customers enquire, book or buy.',
    title: 'Website design and development for your business.',
    intro:
      'From a new business website to a complete website redesign, we plan, design and build around what your visitors need to understand and do.',
    serviceArea:
      'Based in Dundee, Scotland, we provide web design and website development remotely for clients across the UK and worldwide.',
    capabilities: [
      'Brochure websites and landing pages',
      'Complete website redesigns and rebuilds',
      'Ecommerce and booking experiences',
      'Web applications, dashboards and accounts',
      'Back ends, databases and integrations',
    ],
    suits: 'Businesses launching a new website or replacing their existing design and codebase.',
    boundary:
      'New websites and complete rebuilds only. We do not repair, debug, extend, or take over abandoned legacy code.',
    ownership:
      'Your repository, domain, email, analytics, and service accounts stay in your name. Supply one approved Website Content File, or commission content creation separately.',
    number: '02',
  },
  {
    id: 'mobile-apps',
    name: mobileAppService.name,
    short: 'Mobile app',
    description:
      'An iPhone and Android app that helps your customers or team complete useful tasks.',
    title: 'Mobile app development for iOS and Android.',
    intro:
      'We create new mobile apps and complete rebuilds for customers and internal teams. Your users, device features and long-term support needs guide the choice of technology.',
    serviceArea:
      'FinTaxTech is an app developer based in Dundee, Scotland, providing iOS and Android app development remotely for clients across the UK and worldwide.',
    capabilities: [
      'Native iOS apps in Swift and native Android apps in Kotlin, with interfaces built for each platform',
      'Flutter apps using a shared Dart codebase and user interface for iOS and Android',
      'Kotlin Multiplatform apps sharing business logic while retaining native iOS and Android interfaces',
      'Product planning and UX/UI',
      'Back-end services and administration tools',
      'Quality assurance and store-submission support',
    ],
    suits:
      'Founders, internal teams, and businesses creating a new mobile product or commissioning a complete rebuild.',
    boundary:
      'New builds and complete rebuilds only. Legacy-code repair and partial rescue projects are outside our scope. Store approval cannot be guaranteed.',
    ownership:
      'You own app-store, cloud, infrastructure, and related accounts. You approve the specification and provide access and approved content.',
    number: '03',
  },
  {
    id: 'ai-automation',
    name: automationCopy.name,
    alternateName: automationCopy.searchName,
    short: automationCopy.name,
    description:
      'Spend less time sorting enquiries, processing documents and copying information between systems.',
    title: automationCopy.headline,
    capabilities: [
      'AI-assisted content and document processing',
      'Extraction, classification, summarisation and restructuring',
      'Repeatable business workflows',
      'AI assistants based on approved business information',
      'Connections between suitable business tools and APIs',
      'Human review, approval and exception handling',
    ],
    suits:
      'Teams with a routine business process they want to simplify while keeping control of approvals and exceptions.',
    boundary: automationCopy.boundary,
    ownership:
      'You must have authority to supply and process the material. After engagement, transfer documents securely. Internal prompts, workflows, and templates remain ours.',
    number: '04',
  },
  {
    id: 'seo',
    name: seoService.name,
    short: seoService.name,
    description:
      'Make your business easier to find in Google and clearer to the AI tools your customers ask.',
    title: 'Help customers find your business.',
    capabilities: [
      'Search visibility audits with a prioritised action list',
      'Google Business Profile and local SEO',
      'Page titles, headings, content and structured data',
      'Clear answers to the questions customers ask',
      'Monthly improvements, articles and plain-English reports',
    ],
    suits:
      'Businesses with a working website that want more of the right people to find it, locally or worldwide.',
    boundary:
      'No guarantee of rankings, traffic or mentions in AI answers. If we did not build your website, code changes depend on the access available and may be passed to your developer or quoted separately.',
    ownership:
      'Your website, Search Console, analytics and Google Business Profile accounts stay in your name. You approve business facts and published content.',
    number: '05',
  },
] satisfies {
  id: ServiceId;
  name: string;
  alternateName?: string;
  short: string;
  description: string;
  title: string;
  intro?: string;
  serviceArea?: string;
  capabilities: string[];
  suits: string;
  boundary: string;
  ownership: string;
  number: string;
}[];
export const serviceCopy = {
  title: 'Five ways to move your business forward.',
  intro:
    'Brands, websites, mobile apps, Software Automation and SEO. Choose a starting point. We will help make the requirements clear.',
  capabilities: 'What we can create',
  suits: 'Is this the right fit?',
  boundary: 'A clear scope from the start',
  ownership: 'Ownership and your part in the project',
  process: 'How we work together',
  processText:
    'Describe your requirements, submit your enquiry, and agree a written proposal. We produce the work, gather consolidated feedback, and deliver after approval and full payment.',
  lead: 'Start a project enquiry',
  brief: 'Complete a detailed brief',
  briefText: 'Already discussing the project with us? Use the detailed requirements brief.',
  faq: 'Questions before we begin',
};

export type Service = (typeof services)[number];

export const serviceVisuals: Record<ServiceId, string> = {
  branding: 'Brand identity illustration: a logo, colour palette, business card and brand guide.',
  websites: 'Responsive website illustration: one website displayed on desktop, tablet and phone.',
  'mobile-apps':
    'Mobile app illustration: connected phone screens for a task list, details and completion.',
  'ai-automation':
    'AI workflow illustration: source documents move through structured steps to a result checked by a person.',
  seo: 'Search visibility illustration: a page of search results beside an answer that quotes the business.',
};

export const serviceQuestions: Partial<Record<ServiceId, [string, string][]>> = {
  branding: [
    [
      'What can a branding project include?',
      'A branding project can include a logo system, colours, business materials and compact or extended guidelines. Your written proposal confirms the deliverables; naming, extra concepts and editable source files are included only when agreed.',
    ],
    [
      'How are concepts and revisions agreed?',
      'Concepts and revision rounds are defined in the written proposal before work begins. You approve the brief and visual direction, and each revision round uses one consolidated feedback list.',
    ],
    [
      'Will I own the logo and receive editable files?',
      'Agreed final assets transfer after full payment, subject to third-party licences. Editable source files must be agreed in the proposal. A design project does not guarantee trademark availability or legal exclusivity.',
    ],
  ],
  websites: [
    [
      'Can you redesign my existing website?',
      'Yes. FinTaxTech creates new websites and complete redesigns or rebuilds. We do not repair, debug or take over abandoned legacy code. Existing content and any URLs to preserve should be identified in the brief.',
    ],
    [
      'Is website copy included?',
      'Website copy is included only when commissioned in the agreed scope. Otherwise, supply an approved Website Content File. When FinTaxTech creates copy, you provide agreed source material and approve the business facts and claims.',
    ],
    [
      'What happens if I need changes after launch?',
      'Post-launch changes need an agreed scope. A 30-day defect warranty covers failures against the agreed specification; new requests, unsupported changes and third-party problems are excluded. Your domain and service accounts remain in your name.',
    ],
  ],
  'mobile-apps': [
    [
      'Do you build native and cross-platform apps?',
      'Yes. Options include native iOS in Swift, native Android in Kotlin, Flutter with a shared interface, and Kotlin Multiplatform with shared business logic and native interfaces. User needs, device features and long-term support requirements guide the choice.',
    ],
    [
      'Who owns the app-store accounts and handles submission?',
      'Your app-store and cloud accounts stay in your name. Quality assurance and store-submission support can be included in the agreed scope. Store approval cannot be guaranteed.',
    ],
    [
      'Can my app work without an internet connection?',
      'Offline support depends on the tasks users need to complete. Viewing saved information and recording work to synchronise later have different requirements. Agree the offline tasks, synchronisation and conflict handling before development.',
    ],
  ],
  'ai-automation': [
    [
      'Which processes are suitable for software automation?',
      'A defined, repetitive process is a useful starting point. Suitability depends on source quality, access to your systems, available APIs, privacy and risk. FinTaxTech scopes each workflow individually and does not promise autonomous or error-free decisions.',
    ],
    [
      'What information is needed to scope a workflow?',
      'Describe the current process, source information, tools involved, intended result and points that need human approval. You must have authority to supply and process the material; transfer documents securely after engagement.',
    ],
    [
      'Will a person still need to review the results?',
      'Human review, approvals and exception handling are part of the workflow decisions. Agree who checks results and what happens when information is missing or uncertain. Highly sensitive or regulated workflows may be declined.',
    ],
  ],
};

export const serviceReading: Partial<Record<ServiceId, { href: string; label: string }[]>> = {
  branding: [{ href: '/estimate/branding/', label: 'Prepare an indicative branding estimate' }],
  websites: [{ href: '/pricing/', label: 'What affects website project pricing?' }],
  'mobile-apps': [
    { href: '/estimate/mobile/', label: 'Prepare an indicative mobile app estimate' },
    {
      href: '/blog/does-your-app-need-to-work-offline/',
      label: 'Decide which app tasks need to work offline',
    },
  ],
  'ai-automation': [{ href: '/pricing/', label: 'How project scope and pricing are agreed' }],
};
