import type { ServiceId } from '../lib/types';
import { homeCountry, locationAliases, locations, type LocationPage } from './locations';
import { metoni } from './metoni';
import { overseasEvidence } from './overseas-locations';
import { safos } from './safos';
import {
  automationService,
  brandingService,
  mobileAppService,
  seoService,
  websiteService,
} from './services';
import { featuredWork } from './work';

export const servicePages = {
  websites: websiteService,
  'mobile-apps': mobileAppService,
  'ai-automation': automationService,
  branding: brandingService,
  seo: seoService,
} satisfies Record<ServiceId, { route: string; name: string }>;

const serviceHeadings: Record<ServiceId, string> = {
  websites: 'Website Design & Development',
  'mobile-apps': mobileAppService.name,
  'ai-automation': 'AI Automation Services',
  branding: 'Branding & Graphic Design',
  seo: 'SEO, AEO & GEO Services',
};

const scotlandLink = (route: string, subject: string) => ({
  href: `${route}scotland/`,
  label: `Explore ${subject} in Scotland`,
});

export const scotlandLinks: Record<ServiceId, { href: string; label: string }> = {
  websites: scotlandLink(websiteService.route, 'website design'),
  'mobile-apps': scotlandLink(mobileAppService.route, 'mobile app development'),
  'ai-automation': scotlandLink(automationService.route, 'software automation'),
  branding: scotlandLink(brandingService.route, 'branding and design'),
  seo: scotlandLink(seoService.route, 'SEO, AEO and GEO'),
};

export const localServiceLinks = {
  dundeeWebsite: {
    href: `${websiteService.route}dundee/`,
    label: 'Web design and development in Dundee',
  },
  scotlandWebsite: {
    href: scotlandLinks.websites.href,
    label: 'Web design and development in Scotland',
  },
  dundeeLogo: {
    href: `${brandingService.route}dundee/`,
    label: 'Logo design and branding in Dundee',
  },
  wolverhamptonApp: {
    href: `${mobileAppService.route}wolverhampton/`,
    label: 'App development in Wolverhampton',
  },
};

export interface LocalEvidence {
  title: string;
  pageHeading?: string;
  paragraphs: string[];
  links: { href: string; label: string }[];
  questions?: { question: string; answer: string }[];
  description?: string;
  indexingReason?: string;
}

const localEvidence: Partial<Record<ServiceId, Partial<Record<string, LocalEvidence>>>> = {
  websites: {
    dundee: {
      pageHeading: 'Web Design and Development in Dundee',
      title: 'Websites built around how Dundee businesses get enquiries',
      paragraphs: [
        'FinTaxTech designs and develops new websites and complete rebuilds for Dundee businesses. For a local trades firm, the design might help a customer find the right service on a phone. The development work can check whether the firm covers their postcode and pass the job details to the team.',
        'For Ask Appliance Repairs in London and Surrey, we built a postcode checker and a guided WhatsApp enquiry. A Dundee business taking jobs across the Tay could use the same approach to explain which areas it covers before asking for contact details.',
        'Start with what customers need from you. A shop or café needs directions, opening hours and a menu or product list that is easy to read on a phone. A trade covering Broughty Ferry, Fife and Angus needs its areas, services and a quick way to ask for a quote. If students are a large part of your trade, your hours and offers may change around term dates, so we can plan which details your team should be able to update.',
      ],
      links: [
        { href: featuredWork.route, label: 'See the Ask Appliance Repairs website project' },
        {
          href: '/templates/website/motion/',
          label: 'Try animated websites for service businesses',
        },
        { href: '/templates/website/3d/', label: 'Explore interactive 3D website templates' },
        { href: '/estimate/website/', label: 'Get an indicative website estimate' },
        { href: '/pricing/#websites', label: 'Compare website packages' },
        { href: scotlandLinks.websites.href, label: 'Website design elsewhere in Scotland' },
      ],
      questions: [
        {
          question: 'How much does web design and development cost in Dundee?',
          answer:
            'Our pricing page lists fixed-price packages, from a single page to an online shop. For a custom project, the price depends on pages, design, content, booking or ecommerce features, and any integrations. Our website estimate calculator helps you define the scope. We agree the final deliverables, price and timing in a written proposal.',
        },
        {
          question: 'Can you build a website that helps customers find my Dundee business?',
          answer:
            'Yes. We plan clear service pages, areas served, mobile-friendly layouts and search-friendly titles and headings around your actual business. We can include enquiry forms, appointment requests or postcode checks and help you connect your website to the tools you use.',
        },
        {
          question: 'Do we need to meet in person?',
          answer:
            'No. Although we are based in Dundee, we discuss projects on scheduled Google Meet calls and deliver the work remotely. The first consultation takes 30 minutes.',
        },
        {
          question: 'What happens to my existing pages when you rebuild my website?',
          answer:
            'Bring your current website address and a list of the pages that generate enquiries. We agree which addresses to keep, plan redirects for pages that move and test the links and enquiry forms before launch. Search rankings can change after a rebuild.',
        },
      ],
      description:
        'Dundee web design and development for new websites and full rebuilds. Explore a postcode checker case study, try a demo and estimate your project cost.',
      indexingReason:
        'The Dundee website page connects a published client project with local service-area planning, interactive demos and website estimates.',
    },
    london: {
      title: 'Help London customers check where you work',
      paragraphs: [
        'If your business serves selected areas of London, give customers a way to check their postcode before they book or call. We built a postcode coverage checker for Ask Appliance Repairs, which serves London and Surrey.',
        'That site also collects the appliance type, fault and postcode before opening a WhatsApp enquiry the customer can review. For your own website, decide which postcodes you can serve and what your team needs to know before the first conversation.',
      ],
      links: [
        {
          href: `${featuredWork.route}#project-approach`,
          label: 'See the London repair website case study',
        },
      ],
      description:
        'Website design and development for London businesses. See how we built a postcode checker and guided repair enquiries for Ask Appliance Repairs, working remotely from Dundee.',
      indexingReason:
        'The published London project documents postcode coverage and a guided enquiry. The page explains how a business serving selected London postcodes can apply those decisions.',
    },
    scotland: {
      pageHeading: 'Web Design and Development in Scotland',
      title: 'Plan your website with our Dundee studio',
      paragraphs: [
        'We work remotely with businesses across Scotland, so you don’t need to be near Dundee. In a 30-minute Google Meet consultation, we can talk through what your customers need to do on your website and what your current one makes difficult.',
        'Start with where you work. A business covering a few towns needs to name them plainly. One that travels further, or serves islands and rural areas, may need to explain where it goes, how often and whether there is a travel charge. Putting that on the page saves both sides an enquiry that was never going to work.',
        'You can see how a design might look before committing to it. Our website templates are built for trades and local businesses, including barbers, garages, cleaners, plumbers and gyms, and you can preview them with your own business name. They are sample designs, which we customise around your services, photographs and booking process.',
        'For the first conversation, bring your current web address if you have one, the services you want more enquiries about, the areas you cover and the questions customers ask before they book. We set out the agreed scope and price in a written proposal before work starts.',
      ],
      links: [
        { href: '/templates/website/motion/', label: 'Preview website templates' },
        { href: `${featuredWork.route}#project-approach`, label: 'See a website we built' },
        { href: '/pricing/#websites', label: 'Compare website packages' },
        { href: '/estimate/website/', label: 'Get an indicative website estimate' },
        { href: '/blog/websites-for-trades/', label: 'Read our guide to websites for trades' },
        { href: `${websiteService.route}dundee/`, label: 'Web design and development in Dundee' },
      ],
      questions: [
        {
          question: 'How much does a website cost in Scotland?',
          answer:
            'Our pricing page lists fixed-price packages, from a single page to an online shop. For a custom project, the price depends on the pages, content, features and integrations you need. Our website estimate calculator helps you work out the scope before we prepare a written proposal.',
        },
        {
          question: 'Do I need a separate page for every town I cover?',
          answer:
            'Usually not. One clear page listing the towns and areas you serve is enough for many businesses. Add a page for a particular place when you have something useful to say about it, such as work you have done there, different opening hours or a separate branch.',
        },
        {
          question:
            'Can my website show different delivery or travel terms for the Highlands and Islands?',
          answer:
            'Yes. We built a postcode checker for Ask Appliance Repairs that tells visitors whether the business covers their area. A similar check could show a customer in Shetland, Orkney or the Western Isles your delivery times, travel charge or visiting days before they order or get in touch. You decide the areas and terms.',
        },
        {
          question: 'Will my website work for customers with a weak mobile signal?',
          answer:
            'We check loading speed and mobile layouts before launch. If many of your customers live in rural areas, tell us early. We can keep images and animation light, and put your phone number and main services near the top of the page.',
        },
      ],
      description:
        'Website design for businesses across Scotland from our Dundee studio. Preview templates with your business name and book a 30-minute consultation.',
      indexingReason:
        'Practical guidance on describing Scottish service areas, previewable website designs and a consultation for businesses across Scotland.',
    },
  },
  'mobile-apps': {
    wolverhampton: {
      pageHeading: 'Mobile App Development in Wolverhampton',
      title: 'Custom apps for Wolverhampton businesses and founders',
      paragraphs: [
        'FinTaxTech develops custom iOS and Android apps for businesses in Wolverhampton, working remotely from Dundee. A trade or field service business might need job records and photographs on site, while a retailer or service provider might need a customer app for repeat orders or appointment requests. We agree the essential workflow and any existing systems the app needs to connect to.',
        'Try our published apps, Metoni and Safos, to see examples of the software we build. Metoni records workouts on the device and works offline. Safos manages client details and creates branded invoice PDFs. Both are available on the App Store and Google Play.',
      ],
      links: [
        { href: metoni.route, label: 'Explore Metoni and its offline workflow' },
        { href: safos.route, label: 'Explore Safos and its invoice workflow' },
        { href: '/estimate/mobile/', label: 'Get an indicative mobile app development estimate' },
        {
          href: '/blog/mobile-app-requirements-checklist/',
          label: 'Prepare your app development requirements',
        },
      ],
      questions: [
        {
          question: 'Can I work with FinTaxTech on an app in Wolverhampton?',
          answer:
            'Yes. We deliver projects remotely from our Dundee base, with a 30-minute Google Meet consultation to discuss your app requirements. We agree the scope, review milestones, testing and handover arrangements before development starts.',
        },
        {
          question: 'How much does app development cost in Wolverhampton?',
          answer:
            'Our estimate calculator provides an indicative breakdown by platform, screens, features and integrations. We assess backend work, accounts, data handling and testing before preparing a written proposal with an agreed price and timeline.',
        },
        {
          question: 'Can you develop an app for engineers, drivers or staff who work offline?',
          answer:
            'Yes. We can plan on-device storage and an offline workflow around the tasks your staff need to complete. If multiple users share data, we agree what synchronises when a connection returns and how changes are handled.',
        },
      ],
      description:
        'Mobile app development in Wolverhampton for iOS and Android, delivered remotely by Dundee-based FinTaxTech. Explore our apps and get an estimate.',
      indexingReason:
        'The Wolverhampton app page explains remote delivery, field and customer workflows, published product evidence and indicative development estimates.',
    },
    scotland: {
      pageHeading: 'Mobile App Development in Scotland',
      title: 'Scottish app developers with published iOS and Android apps',
      paragraphs: [
        'FinTaxTech is an engineering-led technology company based in Dundee. We design, build and test custom mobile apps for Scottish businesses and start-ups, working remotely with clients across Scotland. A customer app can make repeat bookings easier, while a staff app can help reduce manual data entry and duplicated work.',
        'Metoni and Safos are products FinTaxTech built and published. Metoni demonstrates on-device workout tracking that works offline. Safos demonstrates client records, invoice creation and branded PDF export. Both are available on the App Store and Google Play.',
      ],
      links: [
        { href: metoni.route, label: 'See how Metoni logs workouts offline' },
        { href: safos.route, label: 'See how Safos creates branded invoices' },
        { href: '/estimate/mobile/', label: 'Get an indicative mobile app development estimate' },
        {
          href: '/blog/why-mobile-app-quotes-vary/',
          label: 'What affects mobile app development costs?',
        },
        {
          href: '/blog/how-to-choose-an-app-development-agency/',
          label: 'How to choose an app developer',
        },
      ],
      questions: [
        {
          question: 'How much does app development cost in Scotland?',
          answer:
            'FinTaxTech scopes mobile app development by platforms, screens, features, backend, integrations and testing. Our estimate calculator gives an indicative breakdown. We agree the final project scope and price in a written proposal, including any ongoing costs.',
        },
        {
          question: 'How long does it take to develop a mobile app?',
          answer:
            'Timing depends on the size and complexity of the first release, integrations, design review and testing. We agree milestones for the requirements, design, implementation and release. App store review times also affect the launch date.',
        },
        {
          question: 'Can FinTaxTech support my app after launch?',
          answer:
            'Yes. We can agree ongoing maintenance, platform updates, fixes and new features. Your app store and infrastructure accounts remain in your business name. We discuss handover, recurring services and support arrangements before development begins.',
        },
        {
          question: 'How do I work with an app developer based in Scotland?',
          answer:
            'Book a 30-minute Google Meet consultation with our Dundee studio. Bring the business problem, the people who will use the app, their devices and the systems it needs to connect to. We will discuss the first release and prepare an agreed scope.',
        },
      ],
      description:
        'Custom mobile app development in Scotland from Dundee. Explore Metoni and Safos, our published iOS and Android apps, and discuss your project.',
      indexingReason:
        'The Dundee studio’s published products illustrate offline workflows and document generation, with practical scoping advice and a consultation for businesses across Scotland.',
    },
  },
  'ai-automation': {
    stirling: {
      pageHeading: 'Digital Transformation Services in Stirling',
      title: 'From site notes to a quote your team can check',
      paragraphs: [
        'FinTaxTech helps Stirling businesses replace repeated data entry with connected forms, document processing and approval steps. We start by tracing one job through the tools your team already uses.',
        'For example, a contractor covering Stirling and the surrounding villages could record a voice note after a site visit. A draft quote could group tasks by room, flag missing measurements and keep travel costs separate. The estimator checks the details and sets the price before anyone sends the quote.',
        'For a published example of our work, see how we turned job photos and reviews into repair articles for Ask Appliance Repairs in London and Surrey.',
      ],
      links: [
        {
          href: '/templates/ai-automation/construction-trades/',
          label: 'Explore the site notes example',
        },
        {
          href: `${featuredWork.route}#ask-appliance-automation`,
          label: 'See the Ask Appliance Repairs workflow',
        },
      ],
      questions: [
        {
          question: 'Does digital transformation require AI?',
          answer:
            'A form can collect a postcode and send it to a job record using fixed rules. AI can help when the input varies, such as a spoken site note. We agree which decisions stay with your team.',
        },
        {
          question: 'How can we tell whether a pilot saves time?',
          answer:
            'Record the time from site visit to approved quote for a sample of similar jobs. Compare the same steps during the pilot, including time spent checking drafts and correcting errors.',
        },
      ],
      description:
        'Digital transformation services for Stirling businesses. Explore how FinTaxTech can connect existing tools and turn site notes into quotes for review.',
      indexingReason:
        'A worked example of a contractor’s quoting process, a way to evaluate a pilot and a published automation project.',
    },
    london: {
      title: 'Turn local service work into articles customers can use',
      paragraphs: [
        'For Ask Appliance Repairs, which serves London and Surrey, we built a workflow that turns customer reviews and job photographs into repair articles. The published examples explain what went wrong and how it was fixed.',
        'If your business wants to document similar work, agree which photos and customer details are approved for publication and who will check the article before it goes live.',
      ],
      links: [
        {
          href: `${featuredWork.route}#ask-appliance-automation`,
          label: 'See the Ask Appliance Repairs publishing workflow',
        },
      ],
      description:
        'AI automation for London businesses, delivered remotely from Dundee. See the publishing workflow we built for Ask Appliance Repairs.',
    },
    scotland: {
      title: 'Start with one task your team repeats',
      paragraphs: [
        'We work remotely with businesses across Scotland from our Dundee studio. The best first project is usually small and easy to check: one inbox, one type of document or one handover between two systems.',
        'For an accountancy or bookkeeping practice, that might be preparing a draft entry from a supplier invoice and flagging a possible duplicate. For a trade business, it might be turning a site voice note into a scope for the estimator. For a hotel or guest house, it might be drafting the routine part of a guest’s reply. In each case a person checks the result and makes the decision.',
        'These are worked examples to show the approach, not client projects. A published project of ours is the workflow for Ask Appliance Repairs, which turns job photographs and customer reviews into repair articles.',
        'Before a 30-minute Google Meet consultation, note how often the task happens, which tools it touches and who checks it now. Describe the kinds of information involved, but don’t send customer records or passwords. We will look at whether automation suits the task before proposing any work.',
      ],
      links: [
        {
          href: '/templates/ai-automation/accounting-bookkeeping/',
          label: 'Accounting and bookkeeping example',
        },
        { href: '/templates/ai-automation/construction-trades/', label: 'Trades example' },
        { href: '/templates/ai-automation/hotels-hospitality/', label: 'Hospitality example' },
        {
          href: `${featuredWork.route}#ask-appliance-automation`,
          label: 'See the publishing workflow we built',
        },
      ],
      description:
        'AI automation for businesses across Scotland, from our Dundee studio. See worked examples for accounting, trades and hospitality, with a person checking results.',
      indexingReason:
        'Worked examples by sector, a published workflow and scoping advice for a first automation, with a consultation for businesses across Scotland.',
    },
  },
  branding: {
    dundee: {
      pageHeading: 'Logo Design and Branding in Dundee',
      title: 'Custom logo design for Dundee businesses',
      paragraphs: [
        'FinTaxTech designs logos and visual identities from its base in Dundee. We help new and established businesses decide how their logo needs to work across websites, van graphics, signs, invoices, workwear and social media. We agree the brand direction, concepts and revision rounds before design begins.',
        'Explore the logo and brand guidelines we created for Ask Appliance Repairs, a client working in London and Surrey. The identity uses consistent colours and typography across business materials and its website. Dundee businesses can compare logo styles in our gallery and prepare a brief around their own audience, message and practical requirements.',
      ],
      links: [
        {
          href: `${featuredWork.route}#ask-appliance-brand`,
          label: 'See a published logo and brand identity project',
        },
        { href: '/templates/branding/logo/', label: 'Compare logo design styles' },
        { href: '/estimate/branding/', label: 'Get an indicative logo and branding estimate' },
        {
          href: '/blog/how-to-write-a-logo-design-brief/',
          label: 'Prepare your logo design brief',
        },
      ],
      questions: [
        {
          question: 'Can I commission a logo design for my Dundee business?',
          answer:
            'Yes. FinTaxTech offers logo design and broader brand identity projects. We discuss your business name, audience, intended uses and preferred styles, then agree concepts, revision rounds and deliverables in a proposal.',
        },
        {
          question: 'How much does logo design cost in Dundee?',
          answer:
            'The cost depends on whether you need a logo, a visual identity or a wider set of brand guidelines and graphics. Use our branding estimate calculator to explore the options. The final price depends on the agreed scope.',
        },
        {
          question: 'Which logo files will I receive?',
          answer:
            'We agree the file formats and logo variants your business needs. Typical uses include vector artwork for scaling, transparent PNG files for digital use and suitable PDF files for suppliers. We confirm the final deliverables and ownership terms before work begins.',
        },
      ],
      description:
        'Logo design and branding in Dundee. Explore a published brand identity project, compare logo styles and get an indicative estimate from FinTaxTech.',
      indexingReason:
        'The Dundee logo page demonstrates real identity work, compares practical logo applications and guides businesses to the design brief and estimate.',
    },
    london: {
      title: 'A recognisable identity across local search and customer materials',
      paragraphs: [
        'For Ask Appliance Repairs, a London and Surrey repair business, we carried the same logo, colours and type from the brand guide through to the website, business card design and a Google Maps promotion graphic.',
        'If customers first find you on a map or directory, identify which assets they see there and which ones they see later on your website or in business documents. Use the same visual identity across those points of contact.',
      ],
      links: [
        {
          href: `${featuredWork.route}#ask-appliance-brand`,
          label: 'See the Ask Appliance Repairs brand identity',
        },
      ],
      description:
        'Branding and graphic design for London businesses, delivered remotely from Dundee. Explore the identity we designed for Ask Appliance Repairs.',
    },
    scotland: {
      title: 'Plan your identity with our Dundee studio',
      paragraphs: [
        'We work remotely with new and established businesses across Scotland. In a 30-minute Google Meet consultation, we can talk through who you want to reach, where they will see your brand and what already exists.',
        'List the places your logo has to work before choosing a design. A van side, workwear, a shop sign, a menu and a social profile picture ask different things of the same mark: some need it to read from across a street, others at the size of a fingernail. We can agree the versions and file formats around that list. Your chosen printer or signwriter produces the physical items.',
        'For Ask Appliance Repairs we designed a logo, colours and type, set them out in brand guidelines and carried them through to the website, a business card design and a Google Maps promotion graphic. It is a London business, and the same approach applies to one in Scotland.',
        'If you aren’t sure what you like yet, compare the logo styles in our gallery and bring two or three that feel right, and one that doesn’t. We agree the concepts, revision rounds and which files you will own in writing before design starts.',
      ],
      links: [
        { href: '/templates/branding/logo/', label: 'Compare logo styles' },
        {
          href: `${featuredWork.route}#ask-appliance-brand`,
          label: 'See the Ask Appliance Repairs identity',
        },
        { href: '/pricing/', label: 'See how pricing works' },
      ],
      description:
        'Branding, logo and brand guideline design for businesses across Scotland from our Dundee studio. See our work and book a 30-minute consultation.',
      indexingReason:
        'Practical guidance on where a Scottish business logo must work, a published identity project and a logo style gallery, with a consultation.',
    },
  },
  seo: {
    bournemouth: {
      pageHeading: 'SEO Services in Bournemouth',
      title: 'Help visitors and residents find the right local information',
      paragraphs: [
        'For a Bournemouth guest house, a search for parking near the beach can be a booking question. We can make it easy for guests to check whether parking is available, what it costs and how to reserve a space before they book.',
        'For a business that travels to customers, the key question is often whether it covers their address. We can show which services are available in areas such as Boscombe and Southbourne, then check that the website and Google Business Profile agree on coverage and hours.',
      ],
      links: [
        { href: '/pricing/#seo', label: 'Compare SEO packages' },
        {
          href: '/blog/google-business-profile-setup-guide/',
          label: 'Set up a Google Business Profile',
        },
      ],
      description:
        'Local SEO services for Bournemouth businesses. FinTaxTech works remotely from Dundee on search audits, website content and Google Business Profiles.',
      indexingReason:
        'Local search examples for Bournemouth accommodation providers and businesses that visit customers.',
    },
    london: {
      title: 'Show customers which parts of London you cover',
      paragraphs: [
        'For Ask Appliance Repairs, which serves London and Surrey, we built separate service pages, a postcode coverage checker and answers to common repair questions. The website also uses consistent business details and structured data to identify the company and its services.',
        'If you travel to customers, name the boroughs or postcodes you really cover and answer the questions people ask before they call. Visitors can then see quickly whether you can help them.',
      ],
      links: [
        { href: featuredWork.route, label: 'See the Ask Appliance Repairs project' },
        { href: '/pricing/#seo', label: 'Compare SEO packages' },
      ],
      description:
        'SEO, AEO and GEO for London businesses, delivered remotely from Dundee. See how we organised the Ask Appliance Repairs website for search.',
      indexingReason:
        'A published London and Surrey project, with practical advice on describing a London service area.',
    },
    dundee: {
      title: 'Local search for Dundee businesses, from a Dundee company',
      paragraphs: [
        'FinTaxTech is based in Dundee. We help local businesses describe their services, opening hours and service area in the same way on their website and Google Business Profile.',
        'Decide where your customers come from first. A café needs clear directions and opening hours. A trade business may also cover Broughty Ferry, Fife or Angus, so its website should say which areas it travels to and which jobs it takes on there.',
      ],
      links: [
        { href: '/pricing/#seo', label: 'Compare SEO packages' },
        {
          href: '/blog/holiday-opening-hours-google-bing-website/',
          label: 'Keep your opening hours right on Google and Bing',
        },
      ],
      description:
        'SEO, AEO and GEO for Dundee businesses from a Dundee company. Improve your website and Google Business Profile, with one-off and monthly packages.',
      indexingReason:
        'Practical local search advice for Dundee businesses from a company based in the city.',
    },
    scotland: {
      title: 'Be clear about where in Scotland you work',
      paragraphs: [
        'We work remotely with businesses across Scotland from our Dundee studio. Before changing any pages, we agree whether you need to be found in one town, across a region or throughout the country.',
        'A business that visits customers should list the areas it covers, including any islands or remote postcodes with different arrangements. A business that delivers should explain where it sends orders and what changes for the Highlands and Islands.',
      ],
      links: [
        { href: '/pricing/#seo', label: 'Compare SEO packages' },
        {
          href: '/blog/get-mentioned-by-chatgpt-and-google-ai-overviews/',
          label: 'Read our guide to being mentioned by AI tools',
        },
      ],
      description:
        'SEO, AEO and GEO for businesses across Scotland from our Dundee studio. Plan which areas to target, then choose a one-off or monthly package.',
      indexingReason:
        'Advice on describing service and delivery areas across Scotland, including the Highlands and Islands.',
    },
  },
};

const serviceIds = Object.keys(servicePages) as ServiceId[];

export function serviceLocationPath(service: ServiceId, location: LocationPage) {
  return `${servicePages[service].route}${location.slug}/`;
}

function localIntroduction(location: LocationPage) {
  if (location.office) {
    return 'We are based in Dundee, Scotland. We deliver projects remotely and discuss requirements on scheduled Google Meet calls.';
  }
  if (location.slug === 'scotland') {
    return 'From our base in Dundee, we deliver projects remotely for businesses across Scotland.';
  }
  const preposition = location.areaType === 'City' ? 'in' : 'across';
  return `We are based in Dundee, Scotland, and deliver projects remotely for businesses ${preposition} ${location.inText}.`;
}

export function createServiceLocationPage(service: ServiceId, location: LocationPage) {
  const audience =
    location.areaType !== 'City'
      ? `Businesses Across ${location.inText}`
      : location.name.includes(',')
        ? `Businesses in ${location.name}`
        : `${location.name} Businesses`;
  const evidence: LocalEvidence | undefined =
    localEvidence[service]?.[location.slug] ?? overseasEvidence(service, location.slug);
  const heading = evidence?.pageHeading ?? servicePages[service].headingFor(audience);
  const delivery =
    location.country === homeCountry
      ? 'FinTaxTech is based in Dundee and delivers projects remotely across the UK.'
      : 'FinTaxTech is based in Dundee, Scotland, and works remotely with clients worldwide.';
  return {
    service,
    location,
    path: serviceLocationPath(service, location),
    heading,
    searchTitle: evidence?.pageHeading ?? servicePages[service].searchTitleFor(audience),
    intro: localIntroduction(location),
    description:
      evidence?.description ??
      `${serviceHeadings[service]} for businesses in ${location.inText}. ${delivery}`,
    evidence,
  };
}

export type ServiceLocationPage = ReturnType<typeof createServiceLocationPage>;

export const serviceLocationPages = serviceIds.flatMap((service) =>
  locations.map((location) => createServiceLocationPage(service, location)),
);

export const serviceLocationAliases = serviceIds.flatMap((service) =>
  locationAliases.map(({ slug, location }) => ({
    service,
    slug,
    location,
    path: `${servicePages[service].route}${slug}/`,
    destination: serviceLocationPath(service, location),
  })),
);

const pagesByPath = new Map(serviceLocationPages.map((page) => [page.path, page]));
export const serviceLocationFromPath = (path: string) => pagesByPath.get(path);
