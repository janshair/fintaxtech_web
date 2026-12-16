import type { ServiceId } from '../lib/types';
import { locationAliases, locations, type LocationPage } from './locations';
import { metoni } from './metoni';
import { safos } from './safos';
import { automationService, brandingService, mobileAppService, websiteService } from './services';
import { featuredWork } from './work';

export const servicePages = {
  websites: websiteService,
  'mobile-apps': mobileAppService,
  'ai-automation': automationService,
  branding: brandingService,
} satisfies Record<ServiceId, { route: string; name: string }>;

const serviceHeadings: Record<ServiceId, string> = {
  websites: 'Website Design & Development',
  'mobile-apps': mobileAppService.name,
  'ai-automation': 'AI Automation Services',
  branding: 'Branding & Graphic Design',
};

const scotlandLink = (route: string, subject: string) => ({
  href: `${route}scotland/`,
  label: `Explore ${subject} in Scotland`,
});

export const scotlandLinks: Record<ServiceId, { href: string; label: string }> = {
  websites: scotlandLink(websiteService.route, 'website design'),
  'mobile-apps': scotlandLink(mobileAppService.route, 'mobile app development'),
  'ai-automation': scotlandLink(automationService.route, 'AI automation'),
  branding: scotlandLink(brandingService.route, 'branding and design'),
};

interface LocalEvidence {
  title: string;
  paragraphs: string[];
  links: { href: string; label: string }[];
  description: string;
  indexingReason?: string;
}

const localEvidence: Partial<Record<ServiceId, Partial<Record<string, LocalEvidence>>>> = {
  websites: {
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
        { href: '/pricing/', label: 'See how pricing works' },
      ],
      description:
        'Website design for businesses across Scotland from our Dundee studio. Preview templates with your business name and book a 30-minute consultation.',
      indexingReason:
        'Practical guidance on describing Scottish service areas, previewable website designs and a consultation for businesses across Scotland.',
    },
  },
  'mobile-apps': {
    scotland: {
      title: 'Plan your app with our Dundee studio',
      paragraphs: [
        'We work remotely with businesses and founders across Scotland. In a 30-minute Google Meet consultation, we can talk through one task your customers or staff need to do on a phone and what the first release would need to support.',
        'Metoni and Safos are products FinTaxTech built and published. Metoni lets people log workout sets and review their records on the device, even without a signal. If you need an app for staff who work on the move, bring an example of what they should be able to record offline and who needs to see it later.',
        'Safos takes users from a saved client and line items to a branded PDF invoice. If your app needs to turn information into a document, bring an example of the finished document. We can discuss where the details come from and what the user needs to check before sharing.',
        'For the first conversation, bring the task you want to improve, the devices your users already have and the tools the app needs to connect to. We can use those details to discuss which features people need at launch and what they should be able to test before release.',
      ],
      links: [
        { href: metoni.route, label: 'See how Metoni logs workouts offline' },
        { href: safos.route, label: 'See how Safos creates branded invoices' },
      ],
      description:
        'Custom iOS and Android app development for businesses across Scotland. Explore Metoni and Safos from our Dundee studio and book a 30-minute consultation.',
      indexingReason:
        'The Dundee studio’s published products illustrate offline workflows and document generation, with practical scoping advice and a consultation for businesses across Scotland.',
    },
  },
  'ai-automation': {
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
  const preposition = location.areaType === 'AdministrativeArea' ? 'across' : 'in';
  return `We are based in Dundee, Scotland, and deliver projects remotely for businesses ${preposition} ${location.name}.`;
}

export const serviceLocationPages = serviceIds.flatMap((service) =>
  locations.map((location) => {
    const audience =
      location.areaType === 'City'
        ? `${location.name} Businesses`
        : `Businesses Across ${location.name}`;
    const heading = servicePages[service].headingFor(audience);
    const evidence = localEvidence[service]?.[location.slug];
    return {
      service,
      location,
      path: serviceLocationPath(service, location),
      heading,
      intro: localIntroduction(location),
      description:
        evidence?.description ??
        `${serviceHeadings[service]} for businesses in ${location.name}. FinTaxTech is based in Dundee and delivers projects remotely across the UK.`,
      evidence,
    };
  }),
);

export type ServiceLocationPage = (typeof serviceLocationPages)[number];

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
