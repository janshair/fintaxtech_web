import { company, googlePrivacyLinks, paymentStages } from './site';
import { pricingCopy } from './pricing';

export interface InfoPage {
  title: string;
  intro: string;
  legal?: boolean;
  /** A blank line in the text starts a new paragraph. */
  sections: [string, string][];
  /** Links shown under a section, by its title. */
  links?: Record<string, [label: string, href: string][]>;
}
export const pages: Record<string, InfoPage> = {
  'how-it-works': {
    title: 'A clear process, from first question to final delivery.',
    intro: 'Make the important decisions together, before production begins.',
    sections: [
      [
        '01 · Guided requirements',
        'Choose a service and answer short questions. Your answers remain in this page’s memory and are lost when the page closes or reloads.',
      ],
      [
        '02 · Your enquiry',
        'Review your answers, then choose Submit Enquiry to send them to FinTaxTech. You can also download a PDF. It is created on your device and is not sent to us, so attach the file yourself if you prefer email or WhatsApp.',
      ],
      [
        '03 · FinTaxTech review',
        'We aim to reply within two UK business days. We discuss your goals, assumptions, and project suitability.',
      ],
      [
        '04 · Written proposal',
        'Scope, deliverables, exclusions, timing, revision rounds, ownership, third-party costs, and price are confirmed manually.',
      ],
      [
        '05 · Acceptance and initial payment',
        'Accept in writing, provide billing details, and pay the initial 50%. Work begins after funds clear.',
      ],
      [
        '06 · Production and review',
        'We turn the brief into a plan for design, implementation and testing. For software projects, we consider architecture, security, accessibility and how the system will be maintained. Our team reviews and tests the work. You approve the brief, content, visual direction and functional work at the agreed stages. Each revision round uses one consolidated feedback list.',
      ],
      [
        '07 · Final approval and balance',
        'For websites, 30% is due after design approval and the final 20% before launch or handover. For other projects, the final 50% is due at approval, before launch, source-file transfer, or unrestricted final delivery.',
      ],
      [
        '08 · Launch or delivery',
        'Receive the agreed final deliverables and handover. Your business accounts remain yours.',
      ],
      [
        '09 · Defect warranty',
        'A 30-day warranty covers failures against the agreed specification. New requests, unsupported changes, and third-party problems are excluded.',
      ],
    ],
  },
  pricing: {
    title: pricingCopy.title,
    intro: pricingCopy.intro,
    sections: [
      [
        'What determines the price of a website?',
        'Website pricing depends on the agreed pages, content work, design, booking or ecommerce behaviour, back-end services and integrations. A brochure site and a web application have different scopes. The written proposal confirms what is included, what you supply and which costs are separate.',
      ],
      [
        'What determines the price of branding?',
        'Branding pricing depends on the logo system, business materials, guidelines, concepts and revision rounds agreed for your project. Naming, extra concepts and editable source files need explicit agreement. The written proposal confirms the final scope and charges.',
      ],
      [
        'What determines the price of a mobile app?',
        'App pricing depends on the platforms, user journeys, device features, offline behaviour, back-end services, integrations and testing requirements. Store-submission support and long-term support needs should be scoped explicitly. We review technical requirements before we agree the scope.',
      ],
      [
        'What determines the price of software automation?',
        'Automation pricing depends on the process, source quality, system access, integrations, human approvals and exception handling. Privacy and risk affect suitability as well as scope. Any ongoing platform or usage costs must be considered separately from the agreed implementation work.',
      ],
      [
        'How do I get a written proposal?',
        'Tell us what you need through our online enquiry so we can review your requirements. Final deliverables, exclusions, timing and charges are confirmed in an agreed written proposal.',
      ],
      [
        'A proposal built around your requirements',
        'Your proposal sets out scope, deliverables, exclusions, customer responsibilities, revisions, timing, ownership, warranty, and charges. Proposals normally remain valid for 14 days.',
      ],
      [
        'Clear payment stages',
        `For websites, normally ${paymentStages.websites}. For other projects, normally ${paymentStages.other}. Larger projects may use agreed milestones.`,
      ],
      [
        'Third-party costs are separate',
        'Domain, email, platform, app-store, cloud, and licence costs are paid by the customer unless the proposal says otherwise. Bank details appear only on invoices.',
      ],
      [
        'Worldwide work, billed in GBP',
        'International customers cover bank and exchange charges so we receive the full invoiced amount. Tax treatment is confirmed in the proposal and invoice.',
      ],
      [
        'Changes get their own scope',
        'Requests outside the approved scope receive a separate quote. A revision round means one consolidated list of feedback.',
      ],
    ],
  },
  about: {
    title: 'About FinTaxTech',
    intro: company.description,
    sections: [
      [
        'Finance. Tax. Technology.',
        'Our name reflects a long-term ambition to support more of a business’s needs. Today, FinTaxTech provides technology and creative services. Finance, accountancy, and tax services are not currently available.',
      ],
      [
        'Precision with a human perspective',
        'Our mark brings an F and two T forms together as π: precision, continuity, and making complex problems clear.',
      ],
      [
        `What does “${company.tagline}” mean?`,
        'We start by understanding the business problem. Our team chooses how to structure the software, protect access to data and make it easier to use and maintain. We review the code, test against the agreed requirements and take responsibility for what we deliver.',
      ],
      [
        'Your project, your business accounts',
        'We work remotely with customers worldwide. Your repository, domain, email, analytics, store, and cloud accounts stay in your name.',
      ],
      [
        company.legal,
        'FinTaxTech is the trading name of Fintaxtech Ltd, company SC807896. Incorporated 22 April 2024. Registered office: 79 Yarrow Terrace, Dundee, Scotland, DD2 4DX. Information technology consultancy activities.',
      ],
    ],
  },
  contact: {
    title: 'Let’s make your next step clear.',
    intro:
      'Send us a short message about your website, app, software, branding, automation or SEO project. We aim to reply within two UK business days.',
    sections: [
      [
        'Talk to FinTaxTech',
        'Use the form, email, WhatsApp or phone, whichever suits you. We use Google Meet for scheduled meetings.',
      ],
      ['Working hours', `${company.hours}. ${company.response}`],
      [
        'Sharing your requirements',
        'Complete the guided requirements and choose Submit Enquiry, or download the PDF and attach it in your email or WhatsApp app. The PDF is never sent automatically. The contact form on this page confirms on screen when your message has been delivered.',
      ],
    ],
  },
  privacy: {
    title: 'Privacy notice',
    intro: 'How Fintaxtech Ltd handles website use and project enquiries.',
    legal: true,
    sections: [
      [
        'Who is responsible for your information',
        'Fintaxtech Ltd is responsible for the personal information described here. We are company SC807896, registered at 79 Yarrow Terrace, Dundee, Scotland, DD2 4DX. For any privacy question, email ask@fintaxtech.co.uk.',
      ],
      [
        'When you contact us',
        `When you send the contact form or a quote form, submit a project enquiry or book an appointment, we receive your contact details, your answers and any appointment time. They are saved in our private Google Sheets enquiry register and emailed to our team through Google. A booking also creates a Google Calendar event with a Google Meet link. The event holds the details you gave us, and Google emails you the invitation.

If you email us or message us on WhatsApp, we receive what you send through that service. If you apply for a job by email, we receive your CV and message.

When you ask to see your business on one of our website demos, we receive your business name, email address, phone number and, if you give it, your town. We save them in the same register and use them to contact you about a website. Your business name and town also appear in the demo’s address in your browser.

Each form shows which details are required. Without them we cannot reply, prepare a proposal or arrange a meeting.`,
      ],
      [
        'Questionnaires, estimates and PDFs',
        `Your draft answers stay in the page’s memory and are cleared when you reload or close it. PDFs are created on your device and are never uploaded. On the project enquiry questionnaire, only Submit Enquiry sends your answers and contact details to us. The estimate calculators send us nothing.

Customers who complete a website production brief or logo brief are told on the page before anything is sent. When online delivery is available, the reviewed text reaches us through Slack, and Slack keeps it under our workspace settings. When it is not available, the page says so and nothing is sent, so you can send us the PDF yourself.`,
      ],
      [
        'Why we use your information',
        `To reply to you, prepare a proposal and arrange a meeting: we do this at your request before a contract, or because we have a legitimate interest in answering business enquiries.

To contact you after you ask to see your business on a demo: we have a legitimate interest in following up a request about our website service.

To carry out agreed work: this is needed for our contract with you.

To keep contracts and financial records: this is needed to meet our legal obligations.

To measure visits and advertising: only with your consent.

To send post to eligible companies and to honour opt-outs: we have a legitimate interest in promoting our services, and must respect your objection.

We do not make decisions about you by automated means alone.`,
      ],
      [
        'Analytics and advertising',
        `Google Analytics and Google Ads are optional, separate choices. Neither loads until you allow it, and only when it is configured.

If you allow analytics, Google Analytics receives the public page address and title, the site and campaign that brought you here, and events such as starting a questionnaire, choosing a service or sending an enquiry. Data linked to your browser is kept in Google Analytics for up to 14 months. Summary reports, which do not identify a browser, can be kept for longer.

If you allow advertising, Google can also receive the identifier of the advert you clicked and, where we use Google Ads measurement on this site, a record that an enquiry or booking was made with our reference number. Google can use this to personalise ads.

We do not send names, contact details, company details, answers, messages, appointment times, passwords, filenames or PDF contents to these services. As with any website request, Google also receives technical data such as your IP address and browser type.`,
      ],
      [
        'Who receives your information',
        `Google provides our enquiry register, email delivery, calendar and meetings and, with your consent, analytics and advertising.

GitHub hosts this website. It records visitors’ IP addresses for security.

Slack receives reviewed website and logo briefs when online delivery is available.

WhatsApp and YouTube receive information only if you open a WhatsApp link or choose to play a video.

We do not sell your information.`,
      ],
      [
        'Information processed outside the UK',
        'Google, GitHub and Slack are based in the United States, so your information may be processed there and in other countries. Google and GitHub state that they are certified under the UK Extension to the EU–US Data Privacy Framework, which UK law recognises for these transfers. Email us to ask which safeguard applies to a particular transfer.',
      ],
      [
        'Retention',
        'Unconverted enquiries: 90 days after last contact. Rejected or withdrawn enquiries: 30 days. Source and temporary files: 60 days after delivery. Final backups: 90 days. Contracts and financial records are retained as legally required, including the relevant six-year tax record period.',
      ],
      [
        'Secure transfer and AI',
        'Source files are shared after engagement through a restricted folder or an agreed secure alternative. Minimise unnecessary sensitive data. Relevant processing providers and safeguards must be confirmed in the proposal; customer material is not used for unrelated training or demonstrations.',
      ],
      [
        'Your right to object',
        'You can object at any time to our use of your information for direct marketing, and we will stop. You can also object where we rely on a legitimate interest. Email ask@fintaxtech.co.uk.',
      ],
      [
        'Your other rights',
        `You can ask for access to your information, or for us to correct, delete, restrict or transfer it. Which rights apply depends on the circumstances. Email ask@fintaxtech.co.uk.

You can withdraw consent for analytics or advertising at any time with Manage cookies in the footer. This does not affect what was done before you withdrew it.`,
      ],
      [
        'Data protection complaints',
        'Email ask@fintaxtech.co.uk if you are unhappy with how we have used your information. We will acknowledge your complaint within 30 days, look into it without undue delay and tell you the outcome. You can also complain to the UK Information Commissioner’s Office (ICO).',
      ],
      [
        'Company outreach',
        'Promotional postal outreach is directed to eligible companies. Contact us to opt out. We keep the minimum suppression information needed to respect that request; campaign procedures require review before use.',
      ],
      [
        'Marketing email opt-outs',
        'You can stop marketing emails at any time using our unsubscribe page or by emailing ask@fintaxtech.co.uk. We keep your email address, the channel, the source, the time of the request and its status in a private Google Sheets suppression register. We use this record to honour your preference and keep it for as long as needed to prevent future marketing emails to that address. Analytics and advertising tags do not run on the unsubscribe page.',
      ],
    ],
    links: {
      'Analytics and advertising': [...googlePrivacyLinks, ['Cookie policy', '/cookies/']],
      'Data protection complaints': [
        ['Make a complaint to the ICO', 'https://ico.org.uk/make-a-complaint/'],
      ],
    },
  },
  cookies: {
    title: 'Cookies and local preferences',
    intro: 'Optional analytics and advertising are your choice.',
    legal: true,
    sections: [
      [
        'Essential preferences',
        `We save your theme, brand animation and cookie choices on your device where your browser permits it. They stay until you change them or clear this site’s data in your browser. The Project Assistant remembers whether it has offered help in this tab and pauses automatic invitations for seven days if you dismiss one.

None of these are used for analytics or advertising. Questionnaire answers are kept in page memory, not in browser storage.`,
      ],
      [
        'Template demonstrations',
        `Six of our example websites (physiotherapy, optician, dental, photography, electrical and dog grooming) offer to repeat your last demonstration booking. To do that, they save your demonstration choices on your device, including any name or postcode you typed. The optician example also saves the frames you pick. This is never sent to us. It stays until you choose to forget it on that page or clear this site’s data. You do not need to enter real details.

Some examples also remember that their opening animation has played, until you close the tab.`,
      ],
      [
        'Optional analytics',
        'We use Google Consent Mode in its basic form, so no Google tag loads and nothing is sent to Google before you allow it. When configured and allowed, Google Analytics uses cookies whose names start with _ga to recognise a returning browser and measure how the site is used. They last for up to two years. Google Analytics keeps the data linked to your browser for up to 14 months.',
      ],
      [
        'Optional advertising',
        'Advertising is a separate choice. When configured and allowed, Google uses cookies whose names start with _gcl to link a later visit or enquiry to the advert you clicked, usually for up to 90 days, and can personalise ads. Allowing analytics alone does not allow this. Without it, we remove the advert identifier from the page address we report and note only that the visit came from a Google advert.',
      ],
      [
        'Videos',
        'Our app pages show a picture until you choose to play the video. YouTube, which is part of Google, then loads and may store information on your device.',
      ],
      [
        'Changing your choice',
        'Choose Manage cookies in the footer to allow or stop either one at any time. Stopping one takes effect at once and removes its Google cookies that this site can reach. If you accepted optional cookies before the two choices were separated, we ask you again. You can also delete cookies and site data through your browser settings.',
      ],
    ],
    links: { 'Optional advertising': googlePrivacyLinks },
  },
  terms: {
    title: 'Website terms',
    intro: 'Using this website and preparing an enquiry.',
    legal: true,
    sections: [
      [
        'About this website',
        'This website is operated by Fintaxtech Ltd, company SC807896, registered at 79 Yarrow Terrace, Dundee, Scotland, DD2 4DX. Contact ask@fintaxtech.co.uk.',
      ],
      [
        'Enquiries are not contracts',
        'Submitting an enquiry, or creating or sharing an enquiry PDF, does not establish a contract or reserve capacity. A project starts only after written acceptance and the agreed initial payment clears.',
      ],
      [
        'Content and availability',
        'Information describes our services and intended process. Project-specific obligations are confirmed in a written proposal. External links are provided for convenience and their content is controlled by their operators.',
      ],
      [
        'Responsible use',
        'Do not misuse the website or submit material you lack authority to share. Nothing here excludes rights or liabilities that cannot lawfully be excluded.',
      ],
    ],
  },
  'service-payment-terms': {
    title: 'Service and payment terms',
    intro: 'Clear scope, written approval, and agreed payment stages.',
    legal: true,
    sections: [
      [
        'Written scope',
        'Proposals define deliverables, exclusions, duties, stages, timing, revisions, fees, tax treatment, licences, and acceptance terms. They normally remain valid for 14 days.',
      ],
      [
        'Payment and delivery',
        `For websites, payment is normally ${paymentStages.websites}. For other projects, it is normally ${paymentStages.other}. Work starts after cleared funds. Third-party fees are separate. International customers cover transfer and exchange costs.`,
      ],
      [
        'Approvals and changes',
        'Provide one consolidated feedback list for each agreed revision round. Scope changes require a separate quote. Delays, inactivity, rescheduling, and any restart charge must be agreed in the proposal.',
      ],
      [
        'Ownership',
        'After full payment, the customer owns agreed final deliverables subject to licences and relevant AI-provider terms. Internal prompts, workflows, templates, methods, utilities, and rejected drafts remain ours. Branding source files transfer only where included.',
      ],
      [
        'Warranty',
        'The 30-day defect warranty covers failures against agreed specifications, not new requests, customer changes, unsupported modifications, or third-party failures.',
      ],
    ],
  },
  'ai-content-policy': {
    title: 'AI use and content policy',
    intro:
      'We use AI as an internal productivity tool to work more efficiently, accelerate delivery and support quality. FinTaxTech remains responsible for the final results.',
    legal: true,
    sections: [
      [
        'Planning before production',
        'We start with your requirements and agree what the work needs to achieve. When AI can help with a task, we turn the agreed plan into instructions that explain what to produce, which constraints apply and how to check the result.',
      ],
      [
        'Internal systems and reusable skills',
        'We build internal systems and Model Context Protocol (MCP) integrations that connect AI tools to our development workflow. Reusable instructions give those tools our coding conventions, implementation patterns and quality checks. They help with tasks such as drafting routine code and preparing tests.',
      ],
      [
        'Review and accountability',
        'Our team makes decisions about architecture, security, accessibility and maintainability. We review code, test it against the agreed requirements and decide when work is ready to release. We also check content for clarity and suitability. AI output can contain errors, so we agree any fact-checking scope in the proposal and resolve issues identified during review.',
      ],
      [
        'Your authority and privacy',
        'You must have permission to supply and process source material. Remove unnecessary personal data. Highly sensitive, regulated, or privileged material requires review and may be declined.',
      ],
      [
        'Providers and permitted use',
        'Relevant providers and privacy settings are confirmed before processing. Customer material is not used for unrelated training, demonstrations, or portfolio use. Our internal prompts and workflows are not sold as downloadable products.',
      ],
      [
        'Ownership and limitations',
        'Final deliverable rights are subject to applicable provider terms and third-party licences. Trademark availability and legal exclusivity are not guaranteed.',
      ],
    ],
  },
  accessibility: {
    title: 'Accessibility',
    intro: 'We aim for a clear, usable website for everyone.',
    legal: true,
    sections: [
      [
        'Our approach',
        'We target WCAG 2.2 AA through semantic pages, keyboard controls, visible focus, labelled questions, responsive layouts, contrasting themes, and reduced motion support. This is an accessibility commitment, not a claim of independent certification.',
      ],
      [
        'PDF alternatives',
        'Browser-generated PDFs may have limited assistive-technology structure. Your answers remain readable in the HTML review. Contact us if you need a different format or help preparing requirements.',
      ],
      [
        'Report a barrier',
        'Email ask@fintaxtech.co.uk with the page and difficulty encountered. You can also call +44 7442 906018. We aim to reply within two UK business days.',
      ],
    ],
  },
  'refund-cancellation': {
    title: 'Refunds and cancellation',
    intro: 'Cancellation arrangements must be clear before a project begins.',
    legal: true,
    sections: [
      [
        'Before acceptance',
        'Submitting an enquiry or generating a PDF creates no payment obligation or reservation. Project terms are provided with your written proposal.',
      ],
      [
        'After acceptance',
        'Contact us promptly to discuss cancellation. Any amount due or refundable depends on the agreed contract, completed work, committed third-party costs, and applicable law. We do not apply an automatic blanket “no refunds” rule.',
      ],
      [
        'Consumer rights',
        'Mandatory cancellation and consumer rights are not excluded. Where applicable, the required information and any request to begin during a cancellation period must be addressed before work starts. Final wording requires professional review.',
      ],
    ],
  },
};
export const legalLinks = Object.entries(pages)
  .filter(([, p]) => p.legal)
  .map(([slug, p]) => ['/' + slug + '/', p.title]);
