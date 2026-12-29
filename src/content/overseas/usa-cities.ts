import { ai, app, demo, guides } from './links';
import type { PlaceCopy } from './place';

const eastern = 'America/New_York';
const central = 'America/Chicago';
const mountain = 'America/Denver';
const pacific = 'America/Los_Angeles';

export const usaCities: PlaceCopy[] = [
  {
    name: 'Dallas',
    zones: central,
    overview:
      'Dallas customers may live in Plano, work in Irving and shop in Oak Cliff. Tell us which part of the metro area you serve and whether Fort Worth is included or not.',
    websites: [
      'Say where Dallas ends for you',
      'A roofer in Garland may cover Mesquite every day and Fort Worth only after a large hailstorm. A ZIP code check and a list of suburbs set the right expectation before the first call.',
      demo.roofers,
      guides.trades,
    ],
    'mobile-apps': [
      'Give managers a view of every site',
      'A company with branches from Frisco to DeSoto needs the same opening checks in each. An app can collect them each morning and show which location hasn’t finished.',
      app.field,
    ],
    'ai-automation': [
      'Prepare corporate enquiries for the right team',
      'Large buyers in Dallas may send long requests with forms attached. A workflow can pull out dates, scope and required documents, then pass them to the person who will answer.',
      guides.documents,
    ],
    branding: [
      'Look established next to larger companies',
      'Dallas has plenty of corporate offices, and a small supplier may be judged beside national firms. A tidy proposal, email signature and vehicle can help before anyone meets you.',
      guides.stationery,
    ],
    seo: [
      'Compete by suburb before you compete for Dallas',
      'Richardson, Plano and Arlington searches are more specific than one for the whole metro. Start where you already have staff, reviews or finished work to describe.',
      guides.locationPages,
    ],
  },
  {
    name: 'Austin',
    zones: central,
    overview:
      'Austin has new residents, festivals and plenty of start-ups comparing suppliers online. Tell us whether you serve homeowners, visitors or founders, and what makes them hesitate.',
    websites: [
      'Help newcomers choose without a local tip',
      'People who have just moved to Austin don’t have a trusted electrician yet. Show licence details, real team photos and what happens after they send the form.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Test a start-up idea before building all of it',
      'If you are pitching an app in Austin, one working journey is more convincing than twelve unfinished screens. We’d agree what the first release must prove, then leave the rest out.',
      guides.firstVersion,
    ],
    'ai-automation': [
      'Get through festival season enquiries',
      'During South by Southwest or the Austin City Limits festival, venues and caterers can be swamped. A workflow can sort requests by date and size and ask for whatever is missing.',
      ai.hotels,
    ],
    branding: [
      'Weird is not a strategy',
      'Austin likes personality, so a lot of brands try hard to look odd. We’d rather find one true thing about your business and make that easy to remember.',
      guides.logoStyles,
    ],
    seo: [
      'Answer the questions new residents type',
      'New arrivals search for cedar allergies, hard water and summer power use because they haven’t met them before. If your trade deals with one of these, explain it plainly.',
      guides.customerWords,
    ],
  },
  {
    name: 'San Antonio',
    zones: central,
    overview:
      'San Antonio customers include long-standing families, military households and visitors to the River Walk. Tell us which group you know best and whether they prefer English, Spanish or both.',
    websites: [
      'Serve military families on a moving date',
      'A household arriving at a San Antonio base may need a home, a school and a repair company within weeks. Show how quickly you can help and what can be arranged before they land.',
      demo.cleaning,
    ],
    'mobile-apps': [
      'Make bilingual booking feel normal',
      'Let people pick English or Spanish once and keep it through reminders, receipts and support. Ask bilingual customers to test it, because a correct translation can still sound stiff.',
      guides.appLanguages,
    ],
    'ai-automation': [
      'Prepare Fiesta orders without missing one',
      'Bakers, florists and caterers get a rush for Fiesta each spring. A workflow can gather the date, quantity and pick-up time from each message and flag two orders for the same slot.',
      ai.retail,
    ],
    branding: [
      'Go further than the Alamo outline',
      'The Alamo is on everything from mugs to moving vans. We ask which street, recipe, craft or family story belongs to you and see whether it can carry the brand.',
      guides.logoBrief,
    ],
    seo: [
      'Split visitor pages from resident pages',
      'A River Walk visitor wants to know about tonight. A family in Alamo Ranch wants a dentist for years. Different questions need different pages, even if you serve both.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Phoenix',
    zones: 'America/Phoenix',
    overview:
      'Phoenix summers decide when people work, shop and call for help. Tell us how your hours change with the heat and which cities in the Valley you cover.',
    websites: [
      'Put cooling first when it is 110 degrees',
      'An air conditioning failure in a Phoenix summer is urgent. The top of the page should show today’s call-out hours, the areas covered and what to do while waiting.',
      demo.electricians,
      guides.trades,
    ],
    'mobile-apps': [
      'Plan field work around the heat',
      'Landscapers and roofers in Phoenix may start before dawn. An app can group jobs by area, record breaks and move the afternoon visits when the forecast changes.',
      app.field,
    ],
    'ai-automation': [
      'Sort snowbird and year-round customers',
      'Pool and property firms may look after homes whose owners leave in April. A workflow can track who is away, which visits continue and whom to contact if something breaks.',
      ai.property,
    ],
    branding: [
      'Colours that survive desert sun',
      'A dark sign can fade and become too hot to touch in Phoenix. Ask your sign maker about materials before we fix the colours, and we’ll test a light version as well.',
      guides.brandColours,
    ],
    seo: [
      'Scottsdale, Mesa and Tempe are not neighborhoods',
      'They are separate cities with their own searches. Explain what you do in each, and write summer pages in spring so they are ready before the first hot week.',
      guides.locationPages,
    ],
  },
  {
    name: 'Philadelphia',
    zones: eastern,
    overview:
      'Philadelphia has old rowhouses, tight streets and customers who know their neighborhood well. Tell us which parts you serve and what the building or parking does to a job.',
    websites: [
      'Write for rowhouse owners',
      'A shared wall, narrow stairs and no driveway change almost every job in Philadelphia. Ask about them early and show work on houses like theirs in Fishtown or Point Breeze.',
      demo.roofers,
    ],
    'mobile-apps': [
      'Help crews find the next legal parking space',
      'A repair team in South Philly can lose half an hour to parking. Let crews save notes about loading, access and the best door, so the next visit starts better.',
      app.field,
    ],
    'ai-automation': [
      'Keep permits and photos with the right address',
      'Neighboring rowhouses can look identical in a photo. A workflow can check the address, date and permit number on each file and query anything that doesn’t match.',
      ai.construction,
    ],
    branding: [
      'Leave the bell to the tourists',
      'The Liberty Bell and LOVE letters are familiar to everyone, so they say little about your firm. Philadelphia’s painted signs and tiled doorways may offer a fresher starting point.',
      guides.logoStyles,
    ],
    seo: [
      'Use neighborhood names people really say',
      'Someone might search for Northern Liberties, the Northeast or the Main Line. Those mean very different homes and journeys, so describe the work you do in each.',
      guides.googleMaps,
    ],
  },
  {
    name: 'San Diego',
    zones: pacific,
    overview:
      'San Diego businesses may serve beach visitors, Navy families, biotech firms and customers from across the border. Tell us which one brings you most of your work.',
    websites: [
      'Make beach and parking questions disappear',
      'A surf school or café in Pacific Beach can lose customers to a parking search. Show the closest lot, the walk and the quietest hours beside the booking button.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Work in English and Spanish from the start',
      'If customers and staff cross from Tijuana, language is part of the main design. We’d test each screen in both and leave space for longer labels.',
      guides.appLanguages,
    ],
    'ai-automation': [
      'Find the right line in a lab document',
      'A supplier to San Diego’s life science firms may handle long specifications. A workflow can pull out batch, temperature and expiry details with links to the page, for a qualified person to check.',
      ai.manufacturing,
    ],
    branding: [
      'Relaxed doesn’t have to mean careless',
      'A beach business can look friendly and still have a sharp logo. We keep the voice light and make sure the sign, wristband and invoice are clearly related.',
      guides.brandColours,
    ],
    seo: [
      'Tell visitors which beach you mean',
      'La Jolla, Ocean Beach and Coronado feel different and draw different people. Name the one you are at, and say how to reach it without a car.',
      guides.googleMaps,
    ],
  },
  {
    name: 'San Francisco',
    zones: pacific,
    overview:
      'San Francisco customers tend to know what good software feels like and will leave a slow page quickly. Tell us what they expect to do in the first minute.',
    websites: [
      'Pass the thirty-second test',
      'A visitor in the Mission may compare four businesses while waiting for coffee. Your page should say what you do, for whom and what happens next before they need to scroll far.',
      demo.consultants,
    ],
    'mobile-apps': [
      'Earn a place on a full home screen',
      'People in San Francisco already have an app for almost everything. We’d ask whether yours saves time every week, and suggest a mobile website if it doesn’t.',
      guides.appOrWebsite,
    ],
    'ai-automation': [
      'Connect the tools you already pay for',
      'A small team can easily have ten subscriptions that don’t share data. We map one task from start to finish, such as onboarding a client, before connecting anything.',
      guides.aiFirst,
    ],
    branding: [
      'Don’t look like last year’s start-up',
      'Rounded letters and a bright gradient can make different companies look the same. If you are new, a clear name and a distinct shape will help people tell you apart.',
      guides.logoStyles,
    ],
    seo: [
      'Hills, fog and parking belong on the page',
      'A visit to Bernal Heights or the Sunset has its own practical details. Tell people about stairs, transit lines and whether you travel to them.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Seattle',
    zones: pacific,
    overview:
      'Seattle has water on every side, wet winters and a workforce that is used to good technology. Tell us whether you cross the lake, take ferries or stay in the city.',
    websites: [
      'Say if you cross the lake',
      'A contractor in Ballard may not take a small job in Bellevue on a Friday afternoon. Show Eastside days, ferry trips and city days separately, so people can choose one that works.',
      demo.gardeners,
    ],
    'mobile-apps': [
      'Design for a wet screen and one free hand',
      'A dog walker or bike courier in Seattle will use the app in the rain. Buttons should be large, steps few and the last screen easy to find again.',
      app.field,
    ],
    'ai-automation': [
      'Put maritime paperwork in order',
      'A marine supplier near the Ship Canal may deal with vessel names, part numbers and urgent dates in one message. A workflow can list them and pass anything unclear to a person.',
      ai.transport,
    ],
    branding: [
      'Another evergreen may not help',
      'Trees, mountains and the Space Needle fill Seattle logos. Look at the sound, smell or habit customers connect with you, because that may suggest something new.',
      guides.logoBrief,
    ],
    seo: [
      'Write the rain page before October',
      'Gutters, moss and basement leaks are searched for when the weather turns. Publish advice while it is still dry, with photos of the signs a homeowner can check.',
      guides.customerWords,
    ],
  },
  {
    name: 'Denver',
    zones: mountain,
    overview:
      'Denver customers plan around snow, altitude and weekends in the mountains. Tell us which parts of the Front Range you serve and how the seasons change your week.',
    websites: [
      'Show what happens on a snow day',
      'A Denver business can be open at nine and snowed in by noon. Give staff one simple place to change today’s hours, and show it at the top of every page.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Make mountain bookings easy to change',
      'A trip up I-70 can fall apart because of traffic or a storm. Let customers move a rental or lesson themselves, within rules you set.',
      app.booking,
    ],
    'ai-automation': [
      'Prepare hail claims without guessing',
      'After a hailstorm, a Denver roofer may receive hundreds of photos and insurer letters. A workflow can sort them by address and list missing pages for staff to chase.',
      ai.construction,
    ],
    branding: [
      'A peak in the logo is not enough',
      'Many Denver brands use the same mountain line. If yours needs one, the name and lettering must do enough work for people to tell you from the brewery next door.',
      guides.logoStyles,
    ],
    seo: [
      'Separate Denver, Boulder and the foothills',
      'Someone in Golden may have different snow, access and building concerns from someone in Capitol Hill. Use those differences to decide what each page says.',
      guides.locationPages,
    ],
  },
  {
    name: 'Washington DC',
    zones: eastern,
    overview:
      'Washington DC work often reaches into Maryland and Virginia. Tell us which side of the river you cover and whether your clients are households, associations or government contractors.',
    websites: [
      'Give a careful buyer the documents they need',
      'An association or contractor may have to show why it picked you. Put your capabilities, team, policies and a short downloadable summary where a reviewer can find them.',
      demo.consultants,
    ],
    'mobile-apps': [
      'Plan accessibility and privacy from the first screen',
      'If a public body may use the app, ask for its accessibility and security rules before design begins. Changing colours is easy, but changing how data is stored isn’t.',
      app.training,
    ],
    'ai-automation': [
      'Track comments across long policy papers',
      'A policy team may receive several versions of the same document. A workflow can group comments by section and show who said what, with a person deciding which to accept.',
      guides.summaries,
    ],
    branding: [
      'Look serious without another column',
      'Eagles, domes and columns are common in Washington DC. Good typography and a clear name can show authority without making you look like a government office.',
      guides.logoStyles,
    ],
    seo: [
      'Tell people about DC, Maryland and Virginia',
      'A homeowner in Bethesda and one in Arlington may both search for DC services. State where you are licensed or able to work, and give each area its own practical details.',
      guides.locationPages,
    ],
  },
  {
    name: 'Boston',
    zones: eastern,
    overview:
      'Boston runs on academic years, old buildings and short distances that take a long time. Tell us whether September changes everything for you, as it does for many businesses there.',
    websites: [
      'Be ready for the September 1 move',
      'So many Boston leases change on the same day that movers, cleaners and locksmiths can fill up weeks ahead. Show the remaining times and stop taking requests you can’t meet.',
      demo.cleaning,
    ],
    'mobile-apps': [
      'Fit the student calendar',
      'An app for tutoring, food or laundry near a Boston campus has a new audience each autumn. Make joining quick and closing an account just as clear.',
      app.booking,
    ],
    'ai-automation': [
      'Help a lab or clinic with admin, not judgment',
      'A workflow can check that a form is complete, find the latest version and prepare a list for staff. It shouldn’t interpret results or give medical advice.',
      guides.documents,
    ],
    branding: [
      'Old brick, new business',
      'A company on a historic Boston street may need a small, quiet sign and a bolder digital presence. We design both, so one doesn’t look like a copy of the other.',
      guides.stationery,
    ],
    seo: [
      'Somerville and Cambridge will notice',
      'They are separate cities, and residents rarely call them Boston. If you work there, use the right name and mention parking permits, triple-deckers or transit where it helps.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Atlanta',
    zones: eastern,
    overview:
      'Atlanta customers often describe themselves as inside or outside the Perimeter. Tell us which side you work on and how traffic shapes the times you can offer.',
    websites: [
      'Answer inside or outside the Perimeter',
      'A cleaner in Decatur may not want a noon job in Alpharetta. Offer days by area and let customers check before entering their details.',
      demo.cleaning,
    ],
    'mobile-apps': [
      'Keep a film crew or event team moving',
      'With production work spread around Atlanta, people need the right gate and call time. An app can show both and send changes only to the people affected.',
      guides.push,
    ],
    'ai-automation': [
      'Sort freight updates near a busy hub',
      'A logistics firm near the airport may get status emails around the clock. A workflow can match them to shipments and list exceptions for the morning team.',
      ai.transport,
    ],
    branding: [
      'There are already enough peaches',
      'Streets, shops and sports teams all use the peach. A logo about your service, people or way of working will be easier to protect and remember.',
      guides.logoStyles,
    ],
    seo: [
      'Buckhead, Marietta and the Westside need different proof',
      'Homes, journeys and expectations change across the metro area. Show relevant work and call-out times for each part you serve, not a list of every suburb.',
      guides.locationPages,
    ],
  },
  {
    name: 'Charlotte',
    zones: eastern,
    overview:
      'Charlotte is growing quickly, with new homes on one side and finance offices on the other. Tell us which of the two your customers come from.',
    websites: [
      'Help the owners of a brand-new house',
      'New residents in Ballantyne or Huntersville may need fences, blinds and landscaping together. Show which jobs come first and how soon you can visit.',
      demo.gardeners,
    ],
    'mobile-apps': [
      'Give office workers a lunch that is ready',
      'In Uptown Charlotte, a lunch app has to work in a short break. Show the true collection time, remember the last order and don’t ask people to log in again.',
      app.loyalty,
    ],
    'ai-automation': [
      'Prepare finance paperwork for review',
      'An adviser or bookkeeper can use a workflow to check that statements and forms have arrived. Advice, approval and anything sent to a regulator stay with qualified people.',
      ai.accounting,
    ],
    branding: [
      'Move on from banker blue',
      'In a city full of banks, dark blue can make a new firm disappear. We can look at a colour that still feels steady but won’t be mistaken for the building opposite.',
      guides.brandColours,
    ],
    seo: [
      'Reach across the state line carefully',
      'Fort Mill and Rock Hill are close to Charlotte but in South Carolina. If rules, tax or licences differ for your trade, check them first and say plainly which side you serve.',
      guides.locationPages,
    ],
  },
  {
    name: 'Nashville',
    zones: central,
    overview:
      'Nashville serves musicians, hen parties, hospitals and new residents, sometimes on the same street. Tell us who you want to reach and who you would rather send elsewhere.',
    websites: [
      'Set the rules for large groups early',
      'A Broadway bar, salon or tour company should show group size, cancellation and arrival rules before the booking begins. It protects the evening for everybody.',
      demo.beauty,
    ],
    'mobile-apps': [
      'Help musicians manage the small jobs',
      'A teacher, studio or repair shop may deal with artists who are away for weeks. Let them book, reschedule and send files from the road without a long call.',
      app.booking,
    ],
    'ai-automation': [
      'Turn event messages into a running order',
      'A venue may receive stage times, guest lists and equipment notes from several people. A workflow can combine them and mark any two that disagree.',
      ai.hotels,
    ],
    branding: [
      'Find a sound without drawing a guitar',
      'Guitars and microphones are everywhere in Nashville. If you aren’t in music, borrowing them can confuse people, so we look at your customers and trade first.',
      guides.logoStyles,
    ],
    seo: [
      'East Nashville isn’t Franklin',
      'A visitor downtown, a resident in East Nashville and a family in Franklin search for different things. Give each only the details that apply to them.',
      guides.customerWords,
    ],
  },
  {
    name: 'Las Vegas',
    zones: pacific,
    overview:
      'Las Vegas has two sets of customers: people visiting the Strip and people who live in Henderson, Summerlin and beyond. Tell us which one you serve, because they need different hours and words.',
    websites: [
      'Tell residents you are not on the Strip',
      'A Summerlin dentist or repair company can lose local customers who expect tourist prices and traffic. Photos, parking and resident reviews help to put that right.',
      demo.beauty,
    ],
    'mobile-apps': [
      'Handle bookings at three in the morning',
      'Las Vegas customers and staff keep unusual hours. Show times without ambiguity, avoid overnight alerts and make it plain when a real person will answer.',
      guides.push,
    ],
    'ai-automation': [
      'Prepare convention orders in time',
      'Exhibitors send booth numbers, delivery windows and artwork in separate emails. A workflow can build one checklist for each stand and show what is still missing.',
      ai.agencies,
    ],
    branding: [
      'Quiet can stand out here',
      'When everything around you flashes, a simple sign with clear lettering may be easier to notice. We test it in daylight as well as beside neon.',
      guides.logoStyles,
    ],
    seo: [
      'Choose visitor words or resident words',
      'Someone searching “near the Strip” needs a walk time and late hours. Someone in Henderson needs a service area and a weekday appointment. Decide which page is for whom.',
      guides.googleMaps,
    ],
  },
];
