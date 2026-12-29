import { callTimes, type TimeZonePlace } from '../lib/call-times';
import type { ServiceId } from '../lib/types';
import type { LocationSeed } from './locations';
import type { LocalEvidence } from './service-locations';

// Wording for places outside the UK. A place gets no pages until its seed joins
// locationSeeds in locations.ts. Use details that would be wrong for another place,
// and never suggest an office, client or project we do not have there.

type Link = LocalEvidence['links'][number];
type Copy = Pick<LocalEvidence, 'title' | 'paragraphs' | 'links'>;

interface OverseasPlace {
  seed: LocationSeed & { country: string };
  timeZones: TimeZonePlace[];
  // How our working day fits theirs. Follows the converted office hours.
  calls: string;
  dollarEstimates?: true;
  services: Record<ServiceId, Copy>;
}

const link = (href: string, label: string): Link => ({ href, label });
const guides = {
  aiFirst: link('/blog/which-business-tasks-to-hand-to-ai-first/', 'Choose which tasks to hand to AI first'),
  aiMode: link('/blog/google-ai-mode-for-small-businesses/', 'See what Google AI Mode changes'),
  aiReceptionist: link('/blog/ai-receptionists-for-small-businesses/', 'What an AI receptionist can handle'),
  appLanguages: link('/blog/app-localisation-several-languages/', 'Plan an app for several languages'),
  appOrWebsite: link('/blog/mobile-app-or-mobile-friendly-website/', 'Decide between an app and a mobile website'),
  bookingOrForm: link('/blog/do-you-need-a-booking-system-or-a-contact-form/', 'Choose a booking system or a contact form'),
  brandColours: link('/blog/choosing-brand-colours-and-fonts/', 'Choose brand colours and fonts'),
  brandLocations: link('/blog/one-brand-across-several-locations/', 'Keep one brand across several locations'),
  businessProfile: link('/blog/google-business-profile-setup-guide/', 'Set up a Google Business Profile'),
  customerWords: link('/blog/find-the-words-customers-search-for/', 'Find the words your customers search for'),
  documents: link('/blog/ai-document-extraction-explained/', 'How AI reads details from documents'),
  firstVersion: link('/blog/mvp-vs-full-mobile-app/', 'Decide what the first version needs'),
  googleMaps: link('/blog/show-up-on-google-maps/', 'Show up on Google Maps'),
  holidayHours: link('/blog/holiday-opening-hours-google-bing-website/', 'Update your holiday opening hours'),
  locationPages: link('/blog/location-pages-without-duplicate-content/', 'Write location pages worth reading'),
  logoBrief: link('/blog/how-to-write-a-logo-design-brief/', 'Write a logo design brief'),
  logoStyles: link('/templates/branding/logo/', 'Compare logo styles'),
  offline: link('/blog/does-your-app-need-to-work-offline/', 'Decide what should work offline'),
  print: link('/blog/designing-for-print-without-owning-a-press/', 'Prepare artwork for a printer'),
  push: link('/blog/push-notifications-without-annoying-people/', 'Plan useful push notifications'),
  rebrand: link('/blog/rebrand-or-refresh-your-business-brand/', 'Decide between a rebrand and a refresh'),
  stationery: link('/blog/stationery-and-marketing-assets-after-logo/', 'Choose what to design after the logo'),
  trades: link('/blog/websites-for-trades/', 'What a trades website needs'),
  translate: link('/blog/translating-your-website-brand-voice/', 'Translate a website and keep its voice'),
};
const demo = {
  beauty: link('/templates/website/motion/beauty-nail-and-lash-salons/', 'Try a salon website demo'),
  cleaning: link('/templates/website/motion/cleaning-companies/', 'Try a cleaning company website demo'),
  consultants: link('/templates/website/3d/business-consultants/', 'Try a consultant website demo'),
  electricians: link('/templates/website/3d/electricians/', 'Try an electrician website demo'),
  food: link('/templates/website/3d/pasta-shops-and-takeaways/', 'Try a food business website demo'),
  gardeners: link('/templates/website/3d/gardeners-and-landscapers/', 'Try a landscaper website demo'),
  kitchens: link('/templates/website/3d/kitchen-and-bathroom-fitters/', 'Try a kitchen fitter website demo'),
  photographers: link('/templates/website/3d/photographers/', 'Try a photographer website demo'),
  plumbers: link('/templates/website/motion/plumbers-and-heating-engineers/', 'Try a plumber website demo'),
  roofers: link('/templates/website/3d/roofers/', 'Try a roofer website demo'),
};
const app = {
  booking: link('/templates/mobile-apps/booking-appointments/', 'Explore a booking app concept'),
  field: link('/templates/mobile-apps/field-service-inspections/', 'Explore a field service app concept'),
  loyalty: link('/templates/mobile-apps/customer-loyalty-rewards/', 'Explore a loyalty app concept'),
  training: link('/templates/mobile-apps/learning-training/', 'Explore a training app concept'),
};
const ai = {
  accounting: link('/templates/ai-automation/accounting-bookkeeping/', 'Automation for accountants'),
  agencies: link('/templates/ai-automation/marketing-creative-agencies/', 'Automation for creative agencies'),
  construction: link('/templates/ai-automation/construction-trades/', 'Automation for construction and trades'),
  hotels: link('/templates/ai-automation/hotels-hospitality/', 'Automation for hotels and hospitality'),
  legal: link('/templates/ai-automation/legal-services/', 'Automation for legal services'),
  manufacturing: link('/templates/ai-automation/manufacturing/', 'Automation for manufacturers'),
  property: link('/templates/ai-automation/property-lettings/', 'Automation for property teams'),
  retail: link('/templates/ai-automation/retail-ecommerce/', 'Automation for online shops'),
  transport: link('/templates/ai-automation/transport-logistics/', 'Automation for transport and logistics'),
};
const seoPackages = link('/pricing/#seo', 'Compare SEO packages');

const copy = (title: string, paragraphs: string[], links: Link[]): Copy => ({
  title,
  paragraphs,
  links,
});

export const overseasPlaces: OverseasPlace[] = [
  {
    seed: {
      name: 'Ireland',
      areaType: 'Country',
      country: 'Ireland',
      indexable: true,
      overview:
        'Ireland is the closest match to our own working day, so questions rarely wait overnight. Tell us which counties you serve, whether you also sell in Northern Ireland, and whether customers pay in euro, sterling or both. Those answers shape forms, delivery details and invoices.',
    },
    timeZones: [['Ireland', 'Europe/Dublin']],
    calls: 'We keep the same working day, so calls can happen at any point in it.',
    services: {
      websites: copy(
        'Get county, Eircode and currency details right',
        [
          'An Irish delivery form should accept an Eircode and still work for someone who gives a townland and directions. If you sell on both sides of the border, show euro and sterling customers what applies to them before they reach the checkout.',
          'Names matter too. A form that rejects the fada in Seán or Gráinne makes a poor first impression, so we test names and addresses with the characters your customers really use.',
        ],
        [guides.bookingOrForm, demo.plumbers],
      ),
      'mobile-apps': copy(
        'Plan for counties where the signal drops',
        [
          'A delivery driver or farm inspector working through Leitrim, Mayo or Kerry can lose signal between stops. The app can keep the day’s jobs and photos on the phone, then send them when a connection returns.',
          'Decide early whether staff also cross into Northern Ireland. Phone number formats, currencies and addresses change at the border, and it is easier to allow for both in the first version.',
        ],
        [app.field, guides.offline],
      ),
      'ai-automation': copy(
        'Sort paperwork from both sides of the border',
        [
          'A wholesaler buying in Dublin and Belfast receives invoices in two currencies with different tax lines. A workflow can read each one, record the currency and supplier, and set aside anything that does not add up.',
          'Your bookkeeper stays in charge of how each invoice is treated. The automation prepares the details and shows the page they came from, so checking is quicker than typing.',
        ],
        [ai.accounting, guides.documents],
      ),
      branding: copy(
        'A name that works in Irish and English',
        [
          'If your business name includes Irish, the typeface has to draw á, é, í, ó and ú properly at every size. We check the accented letters before choosing a font, because a badly placed fada is hard to hide on a shop sign.',
          'Decide which language leads on signs, packaging and social profiles. The brand guide can then show one agreed layout, so a printer in Galway and a sign maker in Louth produce the same result.',
        ],
        [guides.brandColours, guides.logoStyles],
      ),
      seo: copy(
        'Separate the county you are in from the counties you cover',
        [
          'Irish searches often use a county name, and several counties share theirs with a city or town. Someone looking in Galway may mean the city or Connemara, so the page should say which places you really travel to.',
          'Google shows results from the UK as well as Ireland for many searches. Clear euro details, an Irish phone number and county names help a reader see straight away that you serve them.',
        ],
        [seoPackages, guides.locationPages],
      ),
    },
  },
  {
    seed: {
      name: 'Dublin',
      country: 'Ireland',
      indexable: true,
      overview:
        'Dublin customers often choose by which side of the city you are on and how long the M50 will add. Tell us the districts you cover, whether you visit customers or they visit you, and what you ask on the phone before saying yes to a job.',
    },
    timeZones: [['Dublin', 'Europe/Dublin']],
    calls: 'Dublin and Dundee keep the same time all year.',
    services: {
      websites: copy(
        'Answer the northside or southside question first',
        [
          'A heating engineer in Swords and a customer in Dún Laoghaire may both be in Dublin, but the M50 at five o’clock says otherwise. Asking for the Eircode or district at the start tells both sides whether the visit makes sense.',
          'For a restaurant or clinic, put the nearest Luas or DART stop and the parking position beside the opening hours. Those are the details people look for on a phone while they are already on the way.',
        ],
        [demo.plumbers, guides.bookingOrForm],
      ),
      'mobile-apps': copy(
        'Give Dublin commuters a reason to open the app',
        [
          'A coffee shop near a DART station serves many of the same people every weekday. An app that lets them order from the platform and collect a stamp saves a few minutes at the time they care about most.',
          'Start with one branch and one job, such as order ahead. If people use it, add rewards or a second location, with the evidence to show it is worth building.',
        ],
        [app.loyalty, guides.firstVersion],
      ),
      'ai-automation': copy(
        'Handle letting and property enquiries in order',
        [
          'A Dublin letting agent can receive hundreds of messages for one flat within a day. A workflow can group duplicates, pull out the move-in date and number of tenants, and prepare a reply for a person to approve.',
          'It should not choose the tenant. We keep decisions about people with your team, and the automation only organises what each applicant wrote.',
        ],
        [ai.property, guides.aiFirst],
      ),
      branding: copy(
        'Stand out on a Georgian street and a phone screen',
        [
          'Shopfronts in older parts of Dublin can have limits on signs, lighting and colour. If yours does, the logo may need a version that works as plain painted lettering as well as a bright app icon.',
          'Check what your building allows before we start. We can then design the quieter version alongside the main one, so the sign doesn’t become an afterthought.',
        ],
        [guides.logoStyles, guides.logoBrief],
      ),
      seo: copy(
        'Be specific about which parts of Dublin you serve',
        [
          'Dublin alone is a broad search. A page that names Rathmines, Clontarf or Blanchardstown and says what you do there gives a customer something to act on, provided you really work in those places.',
          'Keep the district, opening hours and phone number the same on your website and Google Business Profile. Differences between the two are a common reason people call to check.',
        ],
        [seoPackages, guides.googleMaps],
      ),
    },
  },
  {
    seed: {
      name: 'Cork',
      country: 'Ireland',
      indexable: true,
      overview:
        'Cork can mean the city or a county that runs all the way to Mizen Head. Tell us which you serve, how far you travel and whether summer visitors change your busy months, so the project covers the customers you want.',
    },
    timeZones: [['Cork', 'Europe/Dublin']],
    calls: 'Cork and Dundee keep the same time all year.',
    services: {
      websites: copy(
        'Tell customers whether you mean Cork city or the county',
        [
          'A roofer based in Douglas may cover Ballincollig every week and Skibbereen only for bigger jobs. Say so on the page, and ask for the location before the enquiry is sent, so nobody waits for a visit you would not make.',
          'For a guest house in Kinsale or a tour in West Cork, show the season clearly. Visitors planning in February need to know what will be open in May.',
        ],
        [demo.roofers, guides.holidayHours],
      ),
      'mobile-apps': copy(
        'Record site checks around the harbour',
        [
          'A maintenance contractor visiting plants around Cork Harbour may need photos, readings and a signature for every job. An app can collect them in the same order each time, so the office is not chasing a missing page.',
          'Some sites restrict phones or cameras. Ask before we design the screens, because the answer may change which steps happen on site and which happen in the van.',
        ],
        [app.field, guides.offline],
      ),
      'ai-automation': copy(
        'Turn wholesale food orders into one clean list',
        [
          'A West Cork cheesemaker or fish supplier may take orders by email, text and voicemail. A workflow can turn them into one list with product, quantity and delivery day, and flag any order it cannot read.',
          'Someone still checks the list before packing. That matters most when a customer writes “the usual”, because the system should ask what that means, not guess.',
        ],
        [guides.aiFirst, ai.retail],
      ),
      branding: copy(
        'Packaging that explains where the food comes from',
        [
          'A Cork food producer may sell at the English Market, in a supermarket and online. The label has to work beside other local jars and also make sense to a buyer who has never been to the county.',
          'We plan the logo with the label, not after it. Ingredients, allergens and barcodes take up space, so the mark needs a small version that stays readable.',
        ],
        [guides.print, guides.logoStyles],
      ),
      seo: copy(
        'Help visitors and residents find different answers',
        [
          'Someone searching for a restaurant in Cork from abroad wants to know about booking and parking. A resident wants to know whether the kitchen is open tonight. One page can answer both if the details are easy to find.',
          'If you work across the county, describe the areas around Mallow, Midleton or Bantry in terms of what you do there. A list of town names with nothing beside it doesn’t help a reader.',
        ],
        [seoPackages, guides.businessProfile],
      ),
    },
  },
  {
    seed: {
      name: 'USA',
      inText: 'the USA',
      areaType: 'Country',
      country: 'United States',
      indexable: true,
      overview:
        'The USA is many markets, so begin with the states you sell to. Tell us where customers are, which spelling and units they expect, and whether you ship, travel or work online. We can then plan forms, dates and content for American readers from the start.',
    },
    timeZones: [
      ['New York', 'America/New_York'],
      ['Chicago', 'America/Chicago'],
      ['Los Angeles', 'America/Los_Angeles'],
    ],
    calls:
      'Mornings work best for calls. The East Coast shares about half its working day with ours, and the West Coast only the first hour.',
    dollarEstimates: true,
    services: {
      websites: copy(
        'Write for American customers, not translated British ones',
        [
          'A US visitor expects a ZIP code field, month-first dates and miles. We are a British company, so we agree US spelling and formats at the start and check them before launch.',
          'Tell us which states you serve. A contractor licensed in two states should say so near the contact button, and an online shop should show where it ships before someone fills a cart.',
        ],
        [guides.trades, demo.consultants],
      ),
      'mobile-apps': copy(
        'Plan for four time zones before the first release',
        [
          'An app used across the mainland USA has to show whose 9am an appointment means. We store one exact time and show it in each user’s own zone, with the zone named wherever people could be confused.',
          'Launching in one city or state first is often easier to support. You can fix what early users find confusing before the app reaches people three hours away.',
        ],
        [app.booking, guides.firstVersion],
      ),
      'ai-automation': copy(
        'Route enquiries by state without losing the details',
        [
          'A company working in several states may have different teams, licences and service rules in each one. A workflow can read the ZIP code, pass the enquiry to the right person and flag addresses you don’t cover.',
          'We write your state rules down first and test them with real examples. If a rule depends on legal or tax advice, your adviser decides it and the automation follows it.',
        ],
        [guides.aiFirst, ai.construction],
      ),
      branding: copy(
        'One identity across states, trucks and storefronts',
        [
          'American trucks, yard signs and storefronts give a logo far more room than a phone screen. We design the wide and compact versions together, so the truck door and the profile picture clearly belong to the same company.',
          'US printers work in inches and use Letter-size paper, not A4. Tell us which suppliers you use and we can prepare the files to the sizes they ask for.',
        ],
        [guides.brandLocations, guides.stationery],
      ),
      seo: copy(
        'Choose the states and cities you can really win',
        [
          'Searches across the whole USA are crowded with national brands and directories. Starting with one service in one metro area gives you a clearer page to write and an easier result to measure.',
          'American customers may use different words from ours: a lawyer, not a solicitor, or an apartment, not a flat. We check the terms they search for before planning any pages.',
        ],
        [seoPackages, guides.customerWords],
      ),
    },
  },
  {
    seed: {
      name: 'New York',
      country: 'United States',
      indexable: true,
      overview:
        'New York customers are often comparing several businesses from a phone, between other things. Tell us which boroughs you serve, how you get to jobs and what building managers ask you for, so the first screen answers the questions that decide the enquiry.',
    },
    timeZones: [['New York', 'America/New_York']],
    calls: 'Your morning is the best time for a call, because our day ends early in your afternoon.',
    dollarEstimates: true,
    services: {
      websites: copy(
        'Name the boroughs, then deal with the building',
        [
          'A plumber who covers Brooklyn and Queens but not Staten Island should say so before asking for a phone number. A ZIP code check can do it in one step and save both sides a call.',
          'Many Manhattan buildings want a certificate of insurance before a contractor can come in. If you can supply one, put that beside your services, because the building manager may be the person reading.',
        ],
        [demo.plumbers, guides.trades],
      ),
      'mobile-apps': copy(
        'Build for people who are between subway stops',
        [
          'New York customers may open an app underground, lose the connection and finish on the street. A booking should keep what they entered and make it clear whether it has gone through.',
          'For a salon or studio with classes in more than one borough, show the location beside every time. A 6pm class in the Bronx is no use to someone standing in Red Hook.',
        ],
        [app.booking, guides.appOrWebsite],
      ),
      'ai-automation': copy(
        'Keep building paperwork from holding up the job',
        [
          'A renovation company in New York may handle insurance certificates, alteration agreements and elevator bookings for each building. A workflow can collect the documents, note the dates and show what is still missing.',
          'A person should still read anything that carries a legal duty. The automation’s job is to find the right page quickly and warn you before a date passes.',
        ],
        [ai.construction, guides.documents],
      ),
      branding: copy(
        'Stay recognisable on a crowded block',
        [
          'A New York storefront may have a narrow awning, a window decal and a delivery app listing, all seen within seconds. The logo needs a version for each shape, with a name people can read from across the street.',
          'Walk your block and photograph the signs beside yours. If every neighbour uses black and gold, that is useful to know before we discuss colours.',
        ],
        [guides.logoStyles, guides.logoBrief],
      ),
      seo: copy(
        'Search in New York is about the neighborhood',
        [
          'People looking for a dentist or a bagel shop often add Astoria, Harlem or Park Slope, not New York. A page about the neighborhoods you serve can answer that better than one page aimed at the whole city.',
          'Say how to reach you: the subway lines, the cross streets and whether there is step-free access. Those details help a customer choose, and generic text cannot offer them.',
        ],
        [seoPackages, guides.googleMaps],
      ),
    },
  },
  {
    seed: {
      name: 'Los Angeles',
      country: 'United States',
      indexable: true,
      overview:
        'In Los Angeles, distance is measured in time. Tell us which parts of the county you cover, when you can realistically get there and which languages your customers use, so the project fits how people there choose a business.',
    },
    timeZones: [['Los Angeles', 'America/Los_Angeles']],
    calls:
      'We share about an hour at the start of your day, so we agree most details by email or WhatsApp and save calls for decisions.',
    dollarEstimates: true,
    services: {
      websites: copy(
        'Show drive times, not a circle on a map',
        [
          'Santa Monica to Pasadena can be a short trip or most of the afternoon. A mobile car detailer or pool company can list the days it works on the Westside, in the Valley or in the South Bay, so customers choose a day that works.',
          'If you serve film and photo shoots, make the practical details easy to find: load-in, parking, power and how early you can start. Producers tend to rule places out quickly.',
        ],
        [demo.photographers, guides.bookingOrForm],
      ),
      'mobile-apps': copy(
        'Arrivals matter more than addresses',
        [
          'For a mobile groomer or repair service in Los Angeles, the useful message is “running 20 minutes late”, not a pin on a map. An app can let the driver send that update with one tap.',
          'Customers can then change the time or add a gate code without calling. We’d build those two actions first and leave live tracking until you know people want it.',
        ],
        [app.field, guides.push],
      ),
      'ai-automation': copy(
        'Turn production requests into a usable brief',
        [
          'A Los Angeles rental house or studio may receive long emails with dates, crew size and equipment buried in the middle. A workflow can pull those into one brief and list what the client forgot to mention.',
          'Your team checks availability and sends the quote. The system only saves them reading the same thread three times to find the shoot date.',
        ],
        [ai.agencies, guides.aiFirst],
      ),
      branding: copy(
        'A mark that survives sun, speed and small screens',
        [
          'A sign on a Los Angeles boulevard is read from a moving car, and strong sun can wash out pale colours. We test the logo at a distance, in black and white and at the size of a profile picture.',
          'If much of your trade comes through social media, plan the moving version too. A simple reveal for the start of a video keeps the brand clear without a new design for each post.',
        ],
        [guides.brandColours, guides.logoStyles],
      ),
      seo: copy(
        'Pick your part of Los Angeles County',
        [
          'Burbank, Long Beach and Santa Monica are cities in their own right, and residents search for them by name. If you serve them, say what you offer in each one instead of relying on a page about Los Angeles.',
          'Consider which languages customers use as well. If your team can answer in Spanish or Korean, a properly written page in that language is more useful than an automatic translation.',
        ],
        [seoPackages, guides.translate],
      ),
    },
  },
  {
    seed: {
      name: 'Chicago',
      country: 'United States',
      indexable: true,
      overview:
        'Chicago businesses plan around winter, conventions and strong neighborhood loyalties. Tell us which months are busiest, which suburbs you reach and what changes when it freezes, so the site or system can change with the season.',
    },
    timeZones: [['Chicago', 'America/Chicago']],
    calls: 'Book a call for your morning, because our day ends around your lunchtime.',
    dollarEstimates: true,
    services: {
      websites: copy(
        'Let the website change when Chicago freezes',
        [
          'A heating or plumbing company may want frozen pipes at the top of the page in January and air conditioning there in July. We can make that a simple switch your team controls, not a request to a developer.',
          'Say whether you work on two-flats, bungalows or high-rises. A homeowner in Portage Park and a condo manager in Streeterville need different reassurance before they call.',
        ],
        [demo.plumbers, guides.trades],
      ),
      'mobile-apps': copy(
        'Keep crews organised through a snowstorm',
        [
          'Snow removal in Chicago can mean dozens of properties before sunrise. An app can give each crew its list, take a timed photo when a site is clear and show the office what is left.',
          'Gloves and cold batteries are real design limits. We’d use large buttons, few steps and a screen that still makes sense at five in the morning.',
        ],
        [app.field, guides.offline],
      ),
      'ai-automation': copy(
        'Follow up convention leads while they still remember you',
        [
          'A stand at McCormick Place can produce a pile of badge scans, cards and notes in three days. A workflow can match them up, remove duplicates and draft a follow-up based on what each person asked.',
          'Your sales team approves each message. Without the original note, the system should leave the draft blank and not invent a conversation.',
        ],
        [guides.aiFirst, ai.manufacturing],
      ),
      branding: copy(
        'Fit in with the neighborhood without copying it',
        [
          'Chicago’s flag, skyline and stars appear on a great many logos. If you use them, there has to be another idea that belongs to your business, or customers will confuse you with the shop two doors down.',
          'We look at the names and colours already used near you, whether that is Pilsen, Andersonville or Hyde Park, and discuss what would set yours apart.',
        ],
        [guides.logoStyles, guides.rebrand],
      ),
      seo: copy(
        'Cover the city and the suburbs separately',
        [
          'Someone in Naperville or Evanston may not think of themselves as searching in Chicago. If you serve the suburbs, explain the call-out area, travel days and services there on a page of its own.',
          'Prepare seasonal pages before the season. A page on ice dams needs time to be found, so publishing it during the first freeze is too late.',
        ],
        [seoPackages, guides.locationPages],
      ),
    },
  },
  {
    seed: {
      name: 'Houston',
      country: 'United States',
      indexable: true,
      overview:
        'Houston covers a huge area, from Katy to Clear Lake, with its own weather to plan for. Tell us where your crews start, how far they go and what happens when a storm is coming, so customers get a clear answer in a busy week.',
    },
    timeZones: [['Houston', 'America/Chicago']],
    calls: 'Book a call for your morning, because our day ends around your lunchtime.',
    dollarEstimates: true,
    services: {
      websites: copy(
        'Stay useful when a storm is on the way',
        [
          'Before a hurricane, customers want to know whether you are open, which jobs you are taking and how to reach you if the power fails. We can build a notice your team can publish from a phone.',
          'For the rest of the year, ask for the ZIP code early. The Woodlands, Sugar Land and Pasadena are a long way apart, and a clear service area saves wasted calls.',
        ],
        [demo.roofers, guides.trades],
      ),
      'mobile-apps': copy(
        'Support air conditioning crews in peak summer',
        [
          'When half of Houston’s air conditioning seems to fail in the same week, technicians need the unit’s history before they arrive. An app can show earlier visits, parts fitted and photos from the last job.',
          'It should also work inside a plant room or metal building where the signal is poor. We agree which records must be on the phone before the technician leaves.',
        ],
        [app.field, guides.offline],
      ),
      'ai-automation': copy(
        'Read supplier documents for industrial jobs',
        [
          'A Houston supplier to energy or marine companies may handle purchase orders, certificates and inspection reports with different layouts. A workflow can pull out the part number, quantity and date, then link each to its source page.',
          'We set a clear rule for uncertain readings. A certificate with a smudged number goes to a person and never straight into the job file.',
        ],
        [ai.manufacturing, guides.documents],
      ),
      branding: copy(
        'Look right on a truck, a hard hat and a proposal',
        [
          'A Houston contractor’s logo may be stitched on a shirt, printed on a hard hat and placed on a bid document in the same week. Thin lines and gradients fail on at least two of those.',
          'We design a one-colour version from the start and set out where each version is used, so a supplier does not have to redraw it.',
        ],
        [guides.stationery, guides.logoStyles],
      ),
      seo: copy(
        'Answer the questions Houston homeowners ask',
        [
          'Humidity, flooding, foundation movement and roof damage all shape what people search for in Houston. A page that explains what to check after heavy rain is more useful than another page saying you are reliable.',
          'Where customers prefer Spanish, plan those pages with someone who can review them properly. Then make sure a person can answer the enquiry in Spanish too.',
        ],
        [seoPackages, guides.customerWords],
      ),
    },
  },
  {
    seed: {
      name: 'Miami',
      country: 'United States',
      indexable: true,
      overview:
        'Miami businesses often serve residents, winter visitors and buyers from abroad in more than one language. Tell us who your customers are in January and in August, because the answers may be quite different.',
    },
    timeZones: [['Miami', 'America/New_York']],
    calls: 'Your morning is the best time for a call, because our day ends early in your afternoon.',
    dollarEstimates: true,
    services: {
      websites: copy(
        'Serve English and Spanish readers equally well',
        [
          'If half your Miami customers speak Spanish, the Spanish pages need the same services, forms and replies as the English ones. We plan room for both from the first layout, and you approve the translated text.',
          'Seasonal visitors need different help from residents. A boat charter or property manager can show availability first, then answer questions about parking, meeting points and weather.',
        ],
        [guides.translate, demo.beauty],
      ),
      'mobile-apps': copy(
        'Switch language without starting again',
        [
          'A Miami clinic or beach club may welcome guests who read English, Spanish or Portuguese. Someone should be able to change language halfway through a booking and keep everything they have entered.',
          'We choose which languages the first version supports by who will answer messages in them. An app in Portuguese is frustrating if the reply always comes in English.',
        ],
        [guides.appLanguages, app.booking],
      ),
      'ai-automation': copy(
        'Draft replies in the language the guest used',
        [
          'A Miami holiday rental team may receive the same question about check-in three times an hour, in three languages. A workflow can recognise it, draft an answer from your approved text and pass it to a person to send.',
          'It should stop when a guest reports a problem or asks for an exception. We agree those cases with you and test them before anyone relies on the drafts.',
        ],
        [ai.hotels, guides.aiReceptionist],
      ),
      branding: copy(
        'More than palm trees and neon',
        [
          'Pink, teal and Art Deco shapes are everywhere in Miami. They can still work, but only if the name, lettering or symbol says something about your business that the café next door can’t say.',
          'Check the name in the languages your customers speak before ordering a sign or menus. A quick conversation with native speakers costs far less than replacing them.',
        ],
        [guides.logoStyles, guides.brandColours],
      ),
      seo: copy(
        'Visitors, residents and overseas buyers search differently',
        [
          'A resident of Coral Gables may search for a pool company nearby. Someone in Bogotá may be comparing condos months before they fly. Each needs a page with its own answers, not one page with every keyword.',
          'Be exact about places. Miami Beach is a separate city from Miami, and a customer deciding where to stay or eat will notice if you blur the two.',
        ],
        [seoPackages, guides.aiMode],
      ),
    },
  },
  {
    seed: {
      name: 'Canada',
      areaType: 'Country',
      country: 'Canada',
      indexable: true,
      overview:
        'Canadian projects often turn on two questions: which provinces, and which languages? Tell us both at the start, along with how you ship or travel. It is easier to plan for French and English together than to add one later.',
    },
    timeZones: [
      ['Toronto', 'America/Toronto'],
      ['Calgary', 'America/Edmonton'],
      ['Vancouver', 'America/Vancouver'],
    ],
    calls: 'Mornings work best for calls, and the overlap gets shorter as you go west.',
    services: {
      websites: copy(
        'Decide on French and English before the design',
        [
          'French text usually takes more room than English, so a menu that fits in one language can break in the other. If you need both, we design with real text in each and you approve the French wording.',
          'Delivery needs the same care. Show what changes for Newfoundland, the territories or a rural postal code before a customer reaches the final step.',
        ],
        [guides.translate, demo.consultants],
      ),
      'mobile-apps': copy(
        'Make distance part of the plan',
        [
          'A team spread from Halifax to Victoria covers several time zones, one of them half an hour from its neighbours. The app has to name the zone beside each time, or someone in St. John’s will miss a call.',
          'Remote sites may have no signal for hours. We decide with you which jobs, maps and forms must be saved on the phone before staff set out.',
        ],
        [app.field, guides.offline],
      ),
      'ai-automation': copy(
        'Work with documents in two languages',
        [
          'A Canadian distributor may receive one order in English and the next in French. A workflow can recognise the language, record the same details from both and send unclear lines to someone who reads that language.',
          'Test it with real examples from each province you deal with. Date formats and tax lines vary, and a neat demonstration with one supplier will not show you that.',
        ],
        [guides.documents, ai.transport],
      ),
      branding: copy(
        'A brand that reads well in English and French',
        [
          'A tagline that works in English can be long or odd in French. We test both before fixing the layout, and keep the logo separate from the tagline so either language can sit beside it.',
          'Maple leaves are hard to own. If being Canadian matters to your customers, there may be a more specific story in the place, material or people behind the business.',
        ],
        [guides.brandLocations, guides.logoStyles],
      ),
      seo: copy(
        'Tell Google and customers which province you serve',
        [
          'There is a London in Ontario and a Vancouver in Washington State. Using the province beside the city name, on the page and in your business details, removes a common source of confusion.',
          'If you publish in French and English, each version needs its own address and proper links between the two. We can plan that structure before the pages are written.',
        ],
        [seoPackages, guides.locationPages],
      ),
    },
  },
  {
    seed: {
      name: 'Toronto',
      country: 'Canada',
      indexable: true,
      overview:
        'Toronto customers may be in a downtown condo or a house in Scarborough, and the job is different in each. Tell us which parts of the Greater Toronto Area you serve and what you need to know about the building before you arrive.',
    },
    timeZones: [['Toronto', 'America/Toronto']],
    calls: 'Your morning is the best time for a call, because our day ends early in your afternoon.',
    services: {
      websites: copy(
        'Ask about the condo before booking the job',
        [
          'Moving a sofa or fitting a kitchen in a Toronto condo can depend on a freight elevator booking and the building’s own hours. A short question about the building type helps you quote properly the first time.',
          'Make the service area plain. Mississauga, Markham and Etobicoke customers want to know whether you come to them, not whether you are based in the GTA.',
        ],
        [demo.kitchens, guides.bookingOrForm],
      ),
      'mobile-apps': copy(
        'Help condo residents book shared space',
        [
          'Party rooms, guest parking and elevators in a Toronto tower are often booked by email. An app can show what is free, record the building’s rules and send the request to the manager for approval.',
          'Try it in one building first. The rules people argue about will appear in the first month, and it is better to settle them before adding ten more towers.',
        ],
        [app.booking, guides.firstVersion],
      ),
      'ai-automation': copy(
        'Sort intake for busy professional firms',
        [
          'A Toronto law or accounting firm may receive enquiries by form, email and referral, with key dates mentioned in passing. A workflow can put them in one queue and highlight dates for a person to check.',
          'It should not give advice or accept a client. We mark that boundary clearly, so a prepared summary is never mistaken for a decision by the firm.',
        ],
        [ai.legal, guides.aiFirst],
      ),
      branding: copy(
        'Speak to many communities without a generic logo',
        [
          'Toronto customers read many languages and bring many ideas about colour and symbols. We ask who you serve and who should review the options, so an awkward meaning is caught early.',
          'If your sign needs English beside Tamil, Chinese or Arabic lettering, we plan the layout for both scripts together. Squeezing the second one in later rarely looks right.',
        ],
        [guides.logoBrief, guides.brandColours],
      ),
      seo: copy(
        'Use the names Toronto residents use',
        [
          'People search for Leslieville, North York or the Junction long before they search for the GTA. Name the areas where you have something to say, such as the type of homes you work on there.',
          'Your Google Business Profile should match. If you visit customers and don’t receive them at an address, set the service area and leave out an address nobody can visit.',
        ],
        [seoPackages, guides.businessProfile],
      ),
    },
  },
  {
    seed: {
      name: 'Vancouver',
      country: 'Canada',
      indexable: true,
      overview:
        'Vancouver work can involve strata councils, bridge traffic and a lot of rain. Tell us which side of the water you are on, whether you deal with councils or owners, and which languages your team can reply in.',
    },
    timeZones: [['Vancouver', 'America/Vancouver']],
    calls:
      'We share only the start of your day, so we agree most details by email or WhatsApp and save calls for decisions.',
    services: {
      websites: copy(
        'Write for the strata council as well as the owner',
        [
          'A repair in a Vancouver condo may need a strata council to approve it. A page they can read quickly, with your insurance, method and expected disruption, helps the owner make the case.',
          'If you cross the bridges only on certain days, say so. A customer in North Vancouver will happily book a Thursday, but not wait all week for an answer.',
        ],
        [demo.electricians, guides.trades],
      ),
      'mobile-apps': copy(
        'Guide people outdoors when the weather turns',
        [
          'A tour company running trips near Vancouver can see plans change within an hour because of rain, smoke or trail closures. An app can hold the meeting point and kit list, then send one clear update to that group.',
          'Keep the important details on the phone. The North Shore mountains are close to the city, but people can lose their signal soon after they start walking.',
        ],
        [guides.push, guides.offline],
      ),
      'ai-automation': copy(
        'Prepare strata paperwork before the meeting',
        [
          'A Vancouver property manager may have minutes, quotes and repair reports for dozens of strata buildings. A workflow can find the documents for one agenda item and draft a short summary with links to each source.',
          'The manager checks it before the council sees it. If two quotes cover different work, the summary should say so instead of ranking them by total.',
        ],
        [ai.property, guides.documents],
      ),
      branding: copy(
        'Go beyond mountains and water',
        [
          'Mountains, waves and evergreens are a natural choice in Vancouver, which is why so many businesses already use them. We compare your nearest competitors first, then look for an idea that is really yours.',
          'If packaging matters, plan for rain and for refills. Labels that peel in a wet bag, or can’t be updated without a reprint, will cost you more than a second design round.',
        ],
        [guides.print, guides.logoStyles],
      ),
      seo: copy(
        'Make clear which Vancouver you mean',
        [
          'Vancouver, West Vancouver and North Vancouver are separate places, and there is another Vancouver in Washington State. Put the neighbourhood and BC beside your name so customers and search engines can tell.',
          'Richmond and Burnaby customers may search in Chinese or Punjabi. If your team can serve them, a well-reviewed page in that language can answer questions that an English page never will.',
        ],
        [seoPackages, guides.translate],
      ),
    },
  },
  {
    seed: {
      name: 'Calgary',
      country: 'Canada',
      indexable: true,
      overview:
        'Calgary addresses come with a quadrant, and the weather can change by lunchtime. Tell us which parts of the city and nearby towns you serve, and what a hailstorm or the Stampede does to your week.',
    },
    timeZones: [['Calgary', 'America/Edmonton']],
    calls: 'Early in your morning is best for a call, because our day ends before your lunchtime.',
    services: {
      websites: copy(
        'Collect the quadrant and the photos in one go',
        [
          'The same street number can exist in more than one quadrant in Calgary, so a form that forgets NW or SE can send a crew to the wrong house. We make it a required choice, not something to spot later.',
          'After hail, roofers and body shops can receive a week of enquiries in a day. Asking for photos and the insurer’s claim stage up front helps you decide who to visit first.',
        ],
        [demo.roofers, guides.trades],
      ),
      'mobile-apps': copy(
        'Record work at sites far from the city',
        [
          'A Calgary service company may send people to well sites and farms hours away. An app can store the site map, safety form and equipment list before they leave, then upload the finished job on the way back.',
          'Agree what counts as finished. A missing signature found at the office means a long drive, so the app should check for it before anyone leaves the site.',
        ],
        [app.field, guides.offline],
      ),
      'ai-automation': copy(
        'Match field tickets to invoices',
        [
          'An oilfield or construction supplier in Calgary may have paper field tickets, emails and invoices that should agree but don’t. A workflow can compare hours, equipment and ticket numbers, then list the differences.',
          'Your accounts team settles each difference. Over time that list shows which mistakes happen most, which is useful even before you automate anything else.',
        ],
        [ai.accounting, guides.aiFirst],
      ),
      branding: copy(
        'Western character without the clichés',
        [
          'Hats, boots and horseshoes fill Calgary every July. If your business isn’t about the Stampede, a brand built on it can feel out of date by August.',
          'We can look at quieter signs of place, such as prairie colours or lettering from old grain elevators, and test whether they suit the work you do.',
        ],
        [guides.logoStyles, guides.rebrand],
      ),
      seo: copy(
        'Prepare for hail, chinooks and Stampede searches',
        [
          'Calgary searches move with events. A page on checking a roof after hail should exist before summer, and a restaurant’s Stampede hours should be on Google and the website before the first weekend of July.',
          'If you also serve Airdrie, Cochrane or Okotoks, tell people how often you are there. That is more helpful than adding the town names to the end of a page.',
        ],
        [seoPackages, guides.holidayHours],
      ),
    },
  },
  {
    seed: {
      name: 'Australia',
      areaType: 'Country',
      country: 'Australia',
      indexable: true,
      overview:
        'Our working day begins as Australia’s ends, so clear written steps matter. Tell us which states you serve, how far you ship or travel and when your summer rush begins. You can then review work in your morning while we are offline.',
    },
    timeZones: [
      ['Sydney', 'Australia/Sydney'],
      ['Brisbane', 'Australia/Brisbane'],
      ['Perth', 'Australia/Perth'],
    ],
    calls:
      'Calls fall in your evening in the eastern states, and closer to the end of the working day in Perth. We use email and WhatsApp for most of the project.',
    services: {
      websites: copy(
        'Show delivery and call-out limits by state',
        [
          'Sending a parcel to Hobart, Darwin or a cattle station is not the same as sending one across Melbourne. Ask for the postcode early, then show what applies before the customer has filled in the rest.',
          'Your busy season may be December, in midsummer, with offices closed for Christmas in the same weeks. We plan launch dates and holiday notices around that, not around the British calendar.',
        ],
        [guides.holidayHours, demo.gardeners],
      ),
      'mobile-apps': copy(
        'Expect long gaps between phone masts',
        [
          'A technician driving between towns in Queensland or Western Australia may be out of range for most of the day. The app should show what is saved, what is waiting to send and what needs a connection.',
          'Daylight saving makes shared rosters awkward too, because some states change their clocks and others don’t. We show each shift in the time of the place where it happens.',
        ],
        [app.field, guides.offline],
      ),
      'ai-automation': copy(
        'Have enquiries sorted before the morning',
        [
          'A national supplier in Australia can wake up to messages from Perth that arrived after Sydney went home. A workflow can sort them by state and subject overnight, with a draft reply ready for someone to check.',
          'We also test while you sleep, so you can begin the day with results and questions in writing. You decide what goes live.',
        ],
        [guides.aiFirst, ai.retail],
      ),
      branding: copy(
        'Work in hard light and across long distances',
        [
          'Signs and vehicles in strong Australian sun lose subtle colour first. We check contrast in full daylight as well as on a screen, and agree with your supplier how the colours will be reproduced.',
          'If branches in several states order their own signs, a short guide with approved files stops five slightly different logos appearing over the next few years.',
        ],
        [guides.brandLocations, guides.brandColours],
      ),
      seo: copy(
        'Plan pages by state, suburb and season',
        [
          'Australian customers often search by suburb, and suburb names repeat between states. There is a Richmond in Victoria and another in New South Wales, so include the state wherever the name could be mistaken.',
          'Publish seasonal advice for the right season. Pool, air conditioning and bushfire preparation pages should be ready in spring, which starts in September.',
        ],
        [seoPackages, guides.locationPages],
      ),
    },
  },
  {
    seed: {
      name: 'Sydney',
      country: 'Australia',
      indexable: true,
      overview:
        'In Sydney, crossing the harbour can decide whether a job is worth taking. Tell us which side you work on, whether you deal with strata managers and what customers ask first, so the project reflects how your week really runs.',
    },
    timeZones: [['Sydney', 'Australia/Sydney']],
    calls: 'Calls fall in your evening. For most of the project, you send feedback in your day and we act on it in ours.',
    services: {
      websites: copy(
        'Say which side of the harbour you work on',
        [
          'A tradie in Brookvale may cover the Northern Beaches all week and the Inner West only for larger jobs. Put that on the page and let the postcode question do the rest.',
          'For apartments, ask about strata approval, parking and lift access before the visit. A customer in Zetland can answer in a minute, and you avoid arriving with the wrong van.',
        ],
        [demo.electricians, guides.trades],
      ),
      'mobile-apps': copy(
        'Bookings that suit early starts at the beach',
        [
          'A Sydney surf school or outdoor gym runs classes at dawn and changes plans when the swell or weather does. An app can move a whole class at once and ask people to confirm the new time.',
          'Show the exact meeting point with a photo. “Bondi Beach” is a kilometre of sand, and it’s hard to find an instructor in the dark.',
        ],
        [app.booking, guides.push],
      ),
      'ai-automation': copy(
        'Keep strata jobs and approvals together',
        [
          'A Sydney maintenance firm may wait on a strata manager, an owner and a tenant for one repair. A workflow can match their emails to the job, show who has replied and draft a reminder.',
          'It should never treat silence as approval. We set out which replies count and send everything else to your office to decide.',
        ],
        [ai.property, guides.aiFirst],
      ),
      branding: copy(
        'Leave the bridge and the Opera House to the souvenirs',
        [
          'Sydney’s landmarks are easy to recognise and hard to own. A café in Marrickville will be remembered for its own name, colour or lettering sooner than for a harbour outline.',
          'We ask where people first see you: a street sign, an A-frame on the footpath or a delivery app. The first version of the logo should be drawn for that place.',
        ],
        [guides.logoStyles, guides.logoBrief],
      ),
      seo: copy(
        'Write for suburbs, not just Sydney',
        [
          'Someone in Parramatta looking for a physio is unlikely to want one in Manly. Name the suburbs you serve and add something true about each, such as parking, session times or the type of homes you visit.',
          'Update your summer hours early. Christmas closures and January trading catch many customers out, and a wrong time on Google costs you the visit.',
        ],
        [seoPackages, guides.holidayHours],
      ),
    },
  },
  {
    seed: {
      name: 'Melbourne',
      country: 'Australia',
      indexable: true,
      overview:
        'Melbourne customers have plenty of choice in food, design and events, and the weather often changes the plan. Tell us what regulars already like about you and what new customers misunderstand, because the first page has to help both.',
    },
    timeZones: [['Melbourne', 'Australia/Melbourne']],
    calls: 'Calls fall in your evening. We put decisions in writing, so you can reply the next morning without waiting for us.',
    services: {
      websites: copy(
        'Help people find the door down the laneway',
        [
          'A Melbourne café or bar may be up a staircase in a laneway that maps get slightly wrong. A photo of the entrance, the nearest tram stop and today’s kitchen hours can matter more than a long story.',
          'Weather changes plans here too. If you have outdoor tables or events, make it simple for staff to post “moved inside” without editing the whole site.',
        ],
        [demo.food, guides.holidayHours],
      ),
      'mobile-apps': copy(
        'Reward regulars without slowing the coffee queue',
        [
          'At a busy Brunswick café, a loyalty app that takes 20 seconds to open will be abandoned. The code should appear at once, work with a weak signal and let the barista scan it with one hand.',
          'Test it during the morning rush, not in an empty shop. We can then remove any step that slows the line before other branches use it.',
        ],
        [app.loyalty, guides.appOrWebsite],
      ),
      'ai-automation': copy(
        'Collect event details once',
        [
          'A Melbourne caterer or venue may be juggling race days, footy finals and weddings in the same month. A workflow can pull the date, guest numbers and dietary needs from each enquiry and show what is missing.',
          'Allergies need a person. The system can highlight them, but the kitchen confirms them with the customer before anything is ordered.',
        ],
        [ai.hotels, guides.documents],
      ),
      branding: copy(
        'Hold your own in a city that notices design',
        [
          'Many Melbourne cafés and studios already use muted colours and small, careful type. If you follow the same look, people may admire it and still forget the name.',
          'We compare the places your customers already like, then agree one thing you will do differently, such as an illustration style, a colour or a voice.',
        ],
        [guides.brandColours, guides.logoStyles],
      ),
      seo: copy(
        'Reach people who are already nearby',
        [
          'A search made on a tram in Fitzroy is often about the next hour. Opening times, a menu that loads quickly and a recent photo will help more than a paragraph about passion for coffee.',
          'If you travel, separate the inner suburbs from Geelong and the Mornington Peninsula. Say which days you go and what kind of job makes the trip worthwhile.',
        ],
        [seoPackages, guides.googleMaps],
      ),
    },
  },
  {
    seed: {
      name: 'Brisbane',
      country: 'Australia',
      indexable: true,
      overview:
        'Brisbane keeps the same clock all year while Sydney and Melbourne change theirs, and summer brings storms. Tell us whether you also serve the Gold Coast, Ipswich or the Sunshine Coast, and how bad weather changes your bookings.',
    },
    timeZones: [['Brisbane', 'Australia/Brisbane']],
    calls: 'Calls fall in your evening. Queensland has no daylight saving, so the hour moves only when the UK clocks change.',
    services: {
      websites: copy(
        'Be ready for storm season enquiries',
        [
          'After a summer storm in Brisbane, a roofer or tree company needs to know what is urgent. Ask whether water is coming in and whether power lines are involved, then tell people when to call emergency services instead.',
          'Older Queenslander houses, with raised timber floors and verandahs, need different work from a brick home in a new estate. Asking which one it is helps you send the right person.',
        ],
        [demo.roofers, guides.trades],
      ),
      'mobile-apps': copy(
        'One roster, two time zones',
        [
          'A Brisbane company with staff in Tweed Heads or Sydney works across an hour’s difference for half the year. The app should show the time where the job is, with the other time beside it if two teams are involved.',
          'For outdoor crews, make a weather delay a single action. The customer, the office and the next job should all see the change without three phone calls.',
        ],
        [app.field, guides.firstVersion],
      ),
      'ai-automation': copy(
        'Put urgent storm jobs at the top',
        [
          'When a storm crosses Brisbane, an electrical or repair firm may get a hundred messages in an afternoon. A workflow can group them by suburb and flag words such as sparks, flooding or no power for a person to read first.',
          'It must never tell someone that a situation is safe. We write that rule into the system and test it with messages from real busy days.',
        ],
        [ai.construction, guides.aiReceptionist],
      ),
      branding: copy(
        'Bright enough for Queensland, clear enough for a van',
        [
          'Strong light and jacaranda season make Brisbane a colourful place for a sign. We test bright palettes in sun and shade, because two colours that look lively on a screen can merge at a distance.',
          'If you trade on the Gold Coast too, agree whether it is one brand or two. A single name with a location line is usually easier to maintain than a second logo.',
        ],
        [guides.brandLocations, guides.brandColours],
      ),
      seo: copy(
        'Cover South East Queensland honestly',
        [
          'Brisbane, Logan, Ipswich and the Gold Coast run into one another, but customers still search for their own. Explain which you visit daily, which you visit weekly and which you don’t serve.',
          'Prepare storm, pool and air conditioning pages before December. Waiting until the first hot week means competing with everyone who had the same idea.',
        ],
        [seoPackages, guides.locationPages],
      ),
    },
  },
  {
    seed: {
      name: 'New Zealand',
      areaType: 'Country',
      country: 'New Zealand',
      indexable: true,
      overview:
        'New Zealand is almost exactly opposite our working day, so we plan each step in writing. Tell us which regions you serve, whether you need te reo Māori on the site and how you deal with rural delivery.',
    },
    timeZones: [['New Zealand', 'Pacific/Auckland']],
    calls:
      'Calls would fall late in your evening, so most projects run by email and WhatsApp. You send feedback in your day and we work on it overnight.',
    services: {
      websites: copy(
        'Treat rural delivery and macrons as normal',
        [
          'A rural delivery address in Southland doesn’t look like a street address in Ponsonby. The form should accept both and explain any extra time or charge before the order is placed.',
          'Place names and people’s names may use macrons, as in Taupō or Māori. We check that fonts, forms and emails keep them, because losing them changes the word.',
        ],
        [guides.bookingOrForm, demo.gardeners],
      ),
      'mobile-apps': copy(
        'Work between islands and out of range',
        [
          'A contractor travelling between farms or crossing Cook Strait may be offline for hours. Jobs, photos and signatures should stay on the phone and send themselves later, with a clear sign that they have gone.',
          'New Zealand is a sensible size for a first release. You can learn from one market before deciding whether the app should also launch in Australia.',
        ],
        [guides.offline, guides.firstVersion],
      ),
      'ai-automation': copy(
        'Save a small team from repeating the admin',
        [
          'Many New Zealand businesses have one person handling orders, invoices and the phone. A workflow can prepare the order record from an email, so that person checks it instead of typing it again.',
          'Export orders need extra care. Commodity codes, weights and destinations should be read from the document and confirmed by someone, never filled in from a guess.',
        ],
        [ai.manufacturing, guides.aiFirst],
      ),
      branding: copy(
        'Use Māori words and patterns with proper advice',
        [
          'If your brand includes te reo Māori or a traditional pattern, involve someone with the right knowledge and authority before design begins. We can design around their guidance, but we can’t replace it.',
          'We also test macrons in every chosen font. A letter with the wrong spacing is easy to miss on a screen and obvious on the side of a building.',
        ],
        [guides.logoBrief, guides.logoStyles],
      ),
      seo: copy(
        'Stand apart from Australian results',
        [
          'New Zealand searches can return Australian companies that don’t deliver there. Say clearly that you serve New Zealand, name the regions and keep prices and phone numbers in local form.',
          'Customers may type Taupo or Taupō. Use the correct spelling on the page, and we’ll check how people search before choosing titles.',
        ],
        [seoPackages, guides.customerWords],
      ),
    },
  },
  {
    seed: {
      name: 'Auckland',
      country: 'New Zealand',
      indexable: true,
      overview:
        'Auckland sits between two harbours, and the bridge shapes many working days. Tell us whether you serve the North Shore, the islands or South Auckland, and which trips you would turn down, so customers know before they call.',
    },
    timeZones: [['Auckland', 'Pacific/Auckland']],
    calls:
      'Calls would fall late in your evening, so we send written updates that you can answer in the morning.',
    services: {
      websites: copy(
        'Explain the bridge and the ferry before the quote',
        [
          'A builder in Takapuna may not want a small job in Manukau, and a delivery to Waiheke Island depends on a ferry. Ask for the suburb first, then show the visit days and any extra steps.',
          'Marine businesses need their own details: boat length, berth, access and tide. A form that asks for them saves an evening of messages back and forth.',
        ],
        [demo.cleaning, guides.trades],
      ),
      'mobile-apps': copy(
        'Bookings that move with the tide',
        [
          'A sailing school or fishing charter on the Hauraki Gulf works around wind and tide, not office hours. An app can show the likely departure, let the skipper change it and tell everyone on board at once.',
          'Keep the safety briefing and meeting point available offline. People should be able to open them on the wharf without hunting for an email.',
        ],
        [app.booking, guides.push],
      ),
      'ai-automation': copy(
        'Check import paperwork before the container arrives',
        [
          'An Auckland importer may receive packing lists, invoices and shipping notices from several suppliers for one container. A workflow can compare quantities and references, then list anything that doesn’t match.',
          'Your customs broker and staff still make the decisions. Finding a mismatch while the ship is at sea gives them time to ask the supplier.',
        ],
        [ai.transport, guides.documents],
      ),
      branding: copy(
        'Look at home in Auckland and beyond it',
        [
          'If you plan to sell in Sydney or Singapore later, a brand built only on the Sky Tower or a sail may not travel. We ask where you want to be in a few years before choosing the main idea.',
          'For businesses on the water, logos meet salt, sun and curved hulls. A simple one-colour version will outlast a detailed badge.',
        ],
        [guides.logoStyles, guides.print],
      ),
      seo: copy(
        'Match the way Aucklanders describe their city',
        [
          'People search for the North Shore, West Auckland or Ponsonby more naturally than for a ward or postcode. Use the names your customers say on the phone, and explain what you do in each area.',
          'If you are on Waiheke or Great Barrier Island, make that clear. A visitor choosing dinner needs to know there is a ferry involved.',
        ],
        [seoPackages, guides.googleMaps],
      ),
    },
  },
  {
    seed: {
      name: 'Wellington',
      country: 'New Zealand',
      indexable: true,
      overview:
        'Wellington is compact, hilly and windy, with many customers in government and the organisations around it. Tell us whether you sell to residents, visitors or public bodies, because each will look for different proof before getting in touch.',
    },
    timeZones: [['Wellington', 'Pacific/Auckland']],
    calls:
      'Calls would fall late in your evening, so we agree a written plan and keep live calls for the decisions that need one.',
    services: {
      websites: copy(
        'Ask about the steps before you send the van',
        [
          'Plenty of Wellington houses sit up a long flight of steps or a private cable car. A mover, appliance installer or gardener needs to know that before giving a time, so we add the question to the enquiry.',
          'If you sell to government teams, add a page they can forward: what you do, who is responsible, how you handle information and how to buy from you.',
        ],
        [demo.gardeners, demo.consultants],
      ),
      'mobile-apps': copy(
        'Training and checks for teams on the move',
        [
          'A Wellington organisation may have staff in the Hutt Valley, Porirua and regional offices who all need the same training. An app can hold short lessons, save progress offline and show who has finished.',
          'If a public body is involved, raise accessibility, security and data storage at the start. Those answers affect the design, so they can’t wait until testing.',
        ],
        [app.training, guides.offline],
      ),
      'ai-automation': copy(
        'Summarise long documents and keep the source',
        [
          'Consultants and policy teams in Wellington often work through long reports and submissions. A workflow can group the points by theme and link each one to the page it came from.',
          'The link matters as much as the summary. If a statement can’t be traced to the document, it shouldn’t reach the final paper.',
        ],
        [link('/blog/ai-summaries-of-long-documents/', 'Use AI summaries of long documents safely'), ai.legal],
      ),
      branding: copy(
        'A sign that copes with the wind',
        [
          'Wellington’s wind is a real design limit. A tall A-frame or loose banner may not last a week on Cuba Street, so a window, wall or projecting sign may have to carry the brand.',
          'If you work with public bodies as well as the public, plan a calm layout for reports beside the livelier one for the street. Both should clearly come from the same business.',
        ],
        [guides.stationery, guides.logoStyles],
      ),
      seo: copy(
        'Separate the city from the wider region',
        [
          'Lower Hutt, Porirua and the Kāpiti Coast are close to Wellington, but residents look for their own area. Say where you work each week, and mention parking or steps if they affect a visit.',
          'For specialist services, a clear explanation of one problem can do more than a page about the city. Decision makers often search for the issue, not for a supplier.',
        ],
        [seoPackages, guides.aiMode],
      ),
    },
  },
];

const estimatePaths: Partial<Record<ServiceId, string>> = {
  websites: '/estimate/website/usd/',
  'mobile-apps': '/estimate/mobile/usd/',
  'ai-automation': '/estimate/ai-automation/usd/',
  branding: '/estimate/branding/usd/',
};

const callAnswer = ({ timeZones, calls }: OverseasPlace) =>
  `${callTimes(timeZones)} ${calls} Our booking page shows free times in your own time zone, and you can email us if none of them suit.`;

/** Ready to join locationSeeds in locations.ts, which is what publishes the pages. */
export const overseasSeeds: LocationSeed[] = overseasPlaces.map((place) => ({
  ...place.seed,
  callTimes: callAnswer(place),
}));

const placesBySlug = new Map(
  overseasPlaces.map((place) => [place.seed.name.toLowerCase().replaceAll(' ', '-'), place]),
);

export function overseasEvidence(service: ServiceId, slug: string): LocalEvidence | undefined {
  const place = placesBySlug.get(slug);
  if (!place) return undefined;
  const { title, paragraphs, links } = place.services[service];
  const estimate = place.dollarEstimates && estimatePaths[service];
  return {
    title,
    paragraphs,
    links: estimate ? [...links, link(estimate, 'Get a rough estimate in US dollars')] : links,
    questions: [
      {
        question: `When can we talk if I’m in ${place.seed.inText ?? place.seed.name}?`,
        answer: callAnswer(place),
      },
      {
        question: 'Which currency will I pay in?',
        answer: `We quote and invoice in pounds sterling${service === 'seo' ? ', and the packages on this page are shown in pounds' : ''}. You cover any bank and exchange charges. Your proposal and invoice confirm how tax applies to you.`,
      },
    ],
  };
}
