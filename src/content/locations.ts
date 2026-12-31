import { locationSlug } from '../lib/location-slug';
import { publishedSeeds } from './overseas-locations';
import { company } from './site';
import { googleBusinessProfile } from './social';

export interface LocationPage {
  name: string;
  // The name as it reads in a sentence, such as “the USA”.
  inText: string;
  slug: string;
  areaType: 'City' | 'AdministrativeArea' | 'Country';
  country: string;
  indexable: boolean;
  seoTitle: string;
  description: string;
  heading: string;
  intro: string;
  availability: string;
  // Replaces the homepage's UK service area line on pages for places outside the UK.
  serviceArea?: string;
  sectionTitle: string;
  paragraphs: string[];
  faqTitle: string;
  faqs: [string, string][];
  canonical: string;
  welcomeHeading: string;
  office?: { label: string; address: string; profileLabel: string; profileURL: string };
}

export const locationCopy = { areasTitle: 'Areas We Serve' };

export const homeCountry = 'United Kingdom';

export interface LocationSeed {
  name: string;
  inText?: string;
  areaType?: LocationPage['areaType'];
  // Leave out for places in the UK.
  country?: string;
  indexable?: true;
  // Replaces the standard planning paragraph.
  overview?: string;
  // When we can talk, for places in another time zone.
  callTimes?: string;
}

// Preserve standalone pages with measured Search impressions. New locations
// default to visitor-only pages until there is a case for indexing.
const locationSeeds: (string | LocationSeed)[] = [
  'London',
  { name: 'Birmingham', indexable: true },
  { name: 'Manchester', indexable: true },
  { name: 'Leeds', indexable: true },
  { name: 'Liverpool', indexable: true },
  { name: 'Newcastle upon Tyne', indexable: true },
  { name: 'Sheffield', indexable: true },
  { name: 'Bristol', indexable: true },
  'Leicester',
  'Coventry',
  'Nottingham',
  { name: 'Kingston upon Hull', indexable: true },
  { name: 'Bradford', indexable: true },
  'Stoke-on-Trent',
  'Wolverhampton',
  'Plymouth',
  'Southampton',
  'Bournemouth',
  'Reading',
  { name: 'Derby', indexable: true },
  { name: 'Glasgow', indexable: true },
  { name: 'Edinburgh', indexable: true },
  { name: 'Aberdeen', indexable: true },
  { name: 'Dundee', indexable: true },
  { name: 'Dunfermline', indexable: true },
  { name: 'Inverness', indexable: true },
  'Perth',
  { name: 'Stirling', indexable: true },
  { name: 'Cardiff', indexable: true },
  { name: 'Swansea', indexable: true },
  { name: 'Newport', indexable: true },
  { name: 'Bangor', indexable: true },
  { name: 'St Asaph', indexable: true },
  { name: 'St Davids', indexable: true },
  { name: 'Wrexham', indexable: true },
  'Belfast',
  { name: 'Derry', indexable: true },
  'Lisburn',
  { name: 'Newry', indexable: true },
  { name: 'Armagh', indexable: true },
  { name: 'England', areaType: 'AdministrativeArea', indexable: true },
  { name: 'Scotland', areaType: 'AdministrativeArea', indexable: true },
  { name: 'Wales', areaType: 'AdministrativeArea' },
  { name: 'Northern Ireland', areaType: 'AdministrativeArea', indexable: true },
];

export const createLocation = (entry: string | LocationSeed): LocationPage => {
  const {
    name,
    inText = name,
    areaType = 'City',
    country = homeCountry,
    indexable = false,
    overview,
    callTimes,
  } = typeof entry === 'string' ? { name: entry } : entry;
  const city = {
    name,
    slug: locationSlug(name),
    isBase: name === 'Dundee',
  };
  const includesRegisteredOffice = city.isBase || city.name === 'Scotland';
  const overseas = country !== homeCountry;
  // Readers outside the UK may not know where Dundee is.
  const base = overseas ? 'Dundee, Scotland' : 'Dundee';
  // “Businesses in Perth, Australia” reads better than “Perth, Australia businesses”.
  const sharedName = name.includes(',');
  const area = `${areaType === 'City' ? 'in' : 'across'} ${inText}`;
  const businesses =
    areaType === 'City' && !sharedName ? `${city.name} businesses` : `businesses ${area}`;
  return {
    name: city.name,
    inText,
    slug: city.slug,
    areaType,
    country,
    indexable,
    seoTitle: city.isBase
      ? `Software Company in ${city.name} | Websites, Apps & Automation`
      : `Software Services ${areaType !== 'City' ? `Across ${inText}` : sharedName ? `in ${city.name}` : `for ${city.name} Businesses`} | Remote Delivery`,
    description: `Websites, mobile apps, branding and AI automation for ${businesses}, delivered remotely by ${overseas ? `FinTaxTech from ${base}` : 'Dundee-based FinTaxTech'}.`,
    heading: city.isBase
      ? `A software company in ${city.name} for websites, apps and automation.`
      : `Software and digital services for businesses ${area}.`,
    intro: `FinTaxTech helps ${businesses} plan websites, mobile apps and automation workflows. We define the tasks, content and integrations together before agreeing the project scope.`,
    availability: includesRegisteredOffice
      ? 'Based in Dundee, Scotland. We deliver projects remotely and discuss requirements by email, WhatsApp or a scheduled Google Meet call.'
      : `FinTaxTech is based in ${base}${overseas ? ',' : ''} and works remotely with businesses in ${inText}. We do not have an office in ${inText}.`,
    ...(overseas
      ? { serviceArea: 'Based in Dundee, Scotland · Working remotely with businesses worldwide' }
      : {}),
    sectionTitle: `Planning a remote project ${area}`,
    paragraphs: [
      overview ??
        `Start with what customers or staff in ${city.name} need to do. Describe the current process, the tools involved and the result you want, so we can distinguish a public website from a mobile app or integration project.`,
      'Agree the deliverables, content responsibilities, revision rounds and business accounts in a written proposal. We stay in touch by email and WhatsApp and use Google Meet for scheduled calls. Your location does not change ownership of your business accounts.',
    ],
    faqTitle: `Working with FinTaxTech in ${inText}`,
    faqs: [
      [
        `Do you have an office in ${inText}?`,
        includesRegisteredOffice
          ? `Yes. Our registered office is ${company.address}. Projects are delivered remotely; the registered office is not advertised as a walk-in customer location.`
          : `FinTaxTech works remotely with ${businesses} from our base in ${base}.`,
      ],
      [
        `How can a business ${area} start a project?`,
        'Book a Google Meet consultation to discuss what you need. You can also send a message or answer a few questions online to request a quote.',
      ],
      ...(callTimes
        ? [[`When can we talk if I’m in ${inText}?`, callTimes] as [string, string]]
        : []),
    ],
    ...(city.isBase
      ? {
          office: {
            label: `${city.name} registered office`,
            address: company.address,
            profileLabel: googleBusinessProfile.label,
            profileURL: googleBusinessProfile.url,
          },
        }
      : {}),
    canonical: `${company.url}/locations/${city.slug}/`,
    welcomeHeading: `What would you like to create for your ${sharedName ? `business in ${city.name}` : `${city.name} business`}?`,
  };
};

export const locations: LocationPage[] = [...locationSeeds, ...publishedSeeds].map(createLocation);

const northernIreland = locations.find((location) => location.slug === 'northern-ireland')!;
export const locationAliases = ['ni', 'northernireland'].map((slug) => ({
  slug,
  location: northernIreland,
}));

// Match registered slugs and aliases only; never use raw query text as page copy or links.
export const locationFromSlug = (slug: string | null | undefined) =>
  locations.find((location) => location.slug === slug) ??
  locationAliases.find((alias) => alias.slug === slug)?.location;
export const locationFromPath = (path: string) =>
  locations.find((location) => path === `/locations/${location.slug}/`);
export const locationStartURL = (location: LocationPage) => `/start/?location=${location.slug}`;
