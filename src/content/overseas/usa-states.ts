import { ai, app, demo, guides } from './links';
import type { PlaceCopy } from './place';

const eastern = 'America/New_York';
const central = 'America/Chicago';
const mountain = 'America/Denver';
const pacific = 'America/Los_Angeles';
const region = true as const;

export const usaStates: PlaceCopy[] = [
  {
    name: 'Alabama',
    region,
    zones: central,
    overview:
      'Alabama runs from Huntsville’s engineering firms to the beaches at Gulf Shores. Tell us which end you work in and whether customers are companies, residents or visitors.',
    websites: [
      'Prepare for tornado season questions',
      'A roofer or shelter installer in Alabama should explain what to do after a warning, how to report damage and which counties are covered. Keep it readable on a phone with little battery left.',
      demo.roofers,
    ],
    'mobile-apps': [
      'Give plant suppliers a cleaner handover',
      'Car plants near Tuscaloosa and Montgomery rely on many suppliers. An app can record each delivery and defect with a photo, so the next shift knows what was agreed.',
      app.field,
    ],
    'ai-automation': [
      'Read engineering documents in the same way each time',
      'A Huntsville supplier may receive drawings, parts lists and revisions in different formats. A workflow can list the revision and quantity, then send unclear pages to an engineer.',
      ai.manufacturing,
    ],
    branding: [
      'Choose a side only if you mean it',
      'Crimson or orange can say Alabama or Auburn before anyone reads your name. If your business isn’t about football, a different palette may welcome more people.',
      guides.brandColours,
    ],
    seo: [
      'Keep Birmingham in the right country',
      'There is a much larger Birmingham in England. Write “Birmingham, Alabama” in titles, directions and business details so searchers and Google have no doubt.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Alaska',
    region,
    zones: 'America/Anchorage',
    overview:
      'Alaska’s distances, daylight and freight costs change nearly every plan. Tell us which communities you serve and how people or goods reach them.',
    websites: [
      'Explain how freight reaches each community',
      'A shop in Anchorage may send goods by road, barge or small plane. Ask for the community first and show the method and likely wait before checkout.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Expect days without a connection',
      'A fishing or survey crew may be out of range for longer than one shift. The app should store records safely, manage battery use and never lose an entry when it reconnects.',
      guides.offline,
    ],
    'ai-automation': [
      'Track cargo across several carriers',
      'One order may travel by truck, barge and air under three references. A workflow can join them into one record and flag a stage that hasn’t been confirmed.',
      ai.transport,
    ],
    branding: [
      'Make it work in snow and midnight sun',
      'White signs vanish in snow, and long summer light changes how colours look. We plan a version with a strong border and test it on both backgrounds.',
      guides.brandColours,
    ],
    seo: [
      'Help cruise visitors and winter residents separately',
      'A Juneau shop may be full of cruise passengers in July and serve neighbours in January. Give each season its own hours, products and way to get there.',
      guides.holidayHours,
    ],
  },
  {
    name: 'Arizona',
    region,
    zones: 'America/Phoenix',
    overview:
      'Arizona has desert cities, high-country snow and visitors on their way to the Grand Canyon. Tell us which one you serve, because summer means something different in each.',
    websites: [
      'Show the elevation as well as the address',
      'A visitor may leave Phoenix in shorts and find snow in Flagstaff. If you run tours or rentals, put weather, road and clothing advice next to the booking.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Show the right hour near the Navajo Nation',
      'Most of Arizona doesn’t change its clocks, but the Navajo Nation does. A tour app must name the local time at the meeting point, or guests may arrive an hour out.',
      app.booking,
    ],
    'ai-automation': [
      'Watch over homes while owners are away',
      'Property teams look after houses left empty for the summer. A workflow can check that inspections, photos and repair notes have arrived and list the homes that still need a visit.',
      ai.property,
    ],
    branding: [
      'A saguaro is already on the sign next door',
      'Cactus outlines and sunsets are common across Arizona. We can look at your material, method or family story before using a symbol thousands of others share.',
      guides.logoStyles,
    ],
    seo: [
      'Treat Tucson as more than a Phoenix suburb',
      'Tucson is a city of its own, nearly two hours away. If you work there, show local projects and visit days instead of adding its name to a Phoenix page.',
      guides.locationPages,
    ],
  },
  {
    name: 'Arkansas',
    region,
    zones: central,
    overview:
      'Arkansas has major retail suppliers in the northwest, farms in the Delta and visitors in the Ozarks. Tell us which of these pays most of your bills.',
    websites: [
      'Help retail buyers check you quickly',
      'If you hope to supply a retailer in northwest Arkansas, buyers want product sheets, case sizes and contacts. Keep them current and easy to download without a login.',
      demo.consultants,
    ],
    'mobile-apps': [
      'Guide riders around the Bentonville trails',
      'A bike shop or tour company can use an app for rentals, trail conditions and repair requests. Start with the rental journey, because that is where queues form.',
      app.booking,
    ],
    'ai-automation': [
      'Prepare product data for retail forms',
      'The same item may need ten versions of its description, size and code. A workflow can fill each draft from one approved record and show anything missing.',
      ai.retail,
    ],
    branding: [
      'Design for the shelf before the website',
      'If a buyer will see your box beside hundreds of others, start there. We test the name from an aisle away and make sure the pack still explains the product.',
      guides.print,
    ],
    seo: [
      'Reach Ozark visitors before they pack',
      'People search for floating the Buffalo River, cabins and bike trails weeks ahead. Describe seasons, water levels and access in words a first-time visitor understands.',
      guides.customerWords,
    ],
  },
  {
    name: 'California',
    region,
    zones: pacific,
    overview:
      'California is too varied for one message. Tell us whether you serve the Bay Area, the Central Valley, the coast or the south, and which rules or languages affect your work.',
    websites: [
      'Choose a region before you choose photos',
      'A vineyard in Paso Robles and a repair firm in Fresno shouldn’t look like the same beach business. We begin with where your customers are and show work that belongs there.',
      demo.photographers,
    ],
    'mobile-apps': [
      'Ask only for the data the app needs',
      'Californians have specific privacy rights, and your legal adviser should confirm what applies to you. We help by listing what each screen collects and removing details you don’t use.',
      guides.appOrWebsite,
    ],
    'ai-automation': [
      'Sort harvest and shipping records',
      'A Central Valley grower may handle weights, lots and pick-up times from many people. A workflow can put them in one list and stop when a lot number doesn’t match.',
      ai.transport,
    ],
    branding: [
      'Decide which California you mean',
      'Surf, redwoods, orchards and technology all say California, but not to the same person. We choose a direction from your customers, not from the state’s postcards.',
      guides.logoBrief,
    ],
    seo: [
      'Don’t put the whole state on one page',
      'Sacramento, San Jose and San Diego customers have different choices and journeys. Begin with the places where you can show work, reviews or a clear reason to call you.',
      guides.locationPages,
    ],
  },
  {
    name: 'Colorado',
    region,
    zones: mountain,
    overview:
      'Colorado businesses may sell to skiers, ranchers, tech staff or all three. Tell us which side of the mountains you are on and what happens when the pass closes.',
    websites: [
      'Put road and snow information near the booking',
      'A Breckenridge rental shop can save calls by showing collection hours, altitude advice and what happens if a road closes. Let staff update it from the counter.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Fit gear once, then rent it all winter',
      'A ski shop app can store boot size and preferences with permission, then prepare the next rental. Staff still check bindings and safety settings in person.',
      app.booking,
    ],
    'ai-automation': [
      'Handle seasonal staff paperwork',
      'Resorts and outdoor companies hire many people within weeks. A workflow can check that forms are complete and list what is missing, while managers make every hiring decision.',
      guides.documents,
    ],
    branding: [
      'Look past the flag',
      'The red C from the Colorado flag is used on caps, beer and trucks. If you like it, keep it as a detail and build the main mark around something you own.',
      guides.logoStyles,
    ],
    seo: [
      'Give Grand Junction its own reasons',
      'The Western Slope isn’t an extension of Denver. Describe the local climate, access and jobs you handle there, along with the days your team can travel.',
      guides.locationPages,
    ],
  },
  {
    name: 'Connecticut',
    region,
    zones: eastern,
    overview:
      'Connecticut sits between New York and Boston, with insurers in Hartford and shoreline towns that change in summer. Tell us which direction your customers look.',
    websites: [
      'Reassure careful homeowners',
      'Owners of older homes in Fairfield County may want insurance details, similar projects and one named contact. Put them close to the enquiry form, not on a forgotten page.',
      demo.kitchens,
    ],
    'mobile-apps': [
      'Help shoreline clubs manage the season',
      'A sailing or beach club near Mystic can use an app for guest passes, tides and class changes. Members should see the answer without calling the front desk.',
      app.booking,
    ],
    'ai-automation': [
      'Prepare insurance files for a person to review',
      'A Hartford agency may receive claim photos, forms and letters in any order. A workflow can sort and label them, but it shouldn’t decide whether a claim is valid.',
      guides.documents,
    ],
    branding: [
      'Traditional doesn’t need to look old',
      'A family firm in Connecticut may want to keep a crest or serif typeface. We can simplify it for phones and still leave something long-standing customers know.',
      guides.rebrand,
    ],
    seo: [
      'Say which towns you visit',
      'Connecticut residents think in towns, such as Glastonbury, Norwalk or Old Saybrook. Name the ones you really serve and explain any difference in days or minimum work.',
      guides.locationPages,
    ],
  },
  {
    name: 'Delaware',
    region,
    zones: eastern,
    overview:
      'Many companies are registered in Delaware but never trade there. Tell us whether you have customers in Wilmington, Dover or the beaches, or only need the legal address.',
    websites: [
      'Separate your legal state from your customers',
      'If your company is only incorporated in Delaware, don’t build a local page that suggests otherwise. Show where you really work and put the registration in the right place.',
      demo.accountants,
    ],
    'mobile-apps': [
      'Help beach towns through August',
      'A rental or food business in Rehoboth Beach can use an app to control collection times during the rush. It should be just as useful to residents once visitors leave.',
      app.loyalty,
    ],
    'ai-automation': [
      'Keep company filings and dates visible',
      'A formation agent may track renewals for hundreds of firms. A workflow can prepare a list of dates and missing details, while a qualified person confirms every filing.',
      ai.legal,
    ],
    branding: [
      'Give a small state a clear voice',
      '“The First State” appears in many business names. If yours needs to stand out in Wilmington, a name about what you do or how you work may travel further.',
      guides.logoBrief,
    ],
    seo: [
      'Cover all three counties if you do',
      'New Castle, Kent and Sussex have different towns and seasons. Explain service days in each, and mention nearby parts of Maryland or Pennsylvania only if you go there.',
      guides.locationPages,
    ],
  },
  {
    name: 'Florida',
    region,
    zones: [
      ['Miami', eastern],
      ['Pensacola', central],
    ],
    overview:
      'Florida has two time zones, storm season and many customers who live there for only half the year. Tell us which coast you serve and who is there in August.',
    websites: [
      'Give seasonal owners a way to manage from afar',
      'An owner in Ohio may need work done on a Naples condo. Let them send access notes, approve photos and get updates without being in Florida.',
      demo.cleaning,
    ],
    'mobile-apps': [
      'Keep hurricane checklists on the phone',
      'A property team can store shutter photos, supply lists and contacts for each building. The app should work when the network is down and show who completed each check.',
      guides.offline,
    ],
    'ai-automation': [
      'Prepare condo association requests',
      'Boards and managers receive repairs, votes and insurance questions in the same inbox. A workflow can group them by building and draft an agenda for the manager to correct.',
      ai.property,
    ],
    branding: [
      'Try Florida without a flamingo',
      'Flamingos, palms and oranges are fun but crowded. A repair, legal or medical business may be easier to trust with a warm colour and a simpler mark.',
      guides.logoStyles,
    ],
    seo: [
      'Don’t treat Tampa, Orlando and Jacksonville alike',
      'One has a bay, one has theme parks and one covers an enormous area. Use those differences to decide what a local customer needs to know.',
      guides.locationPages,
    ],
  },
  {
    name: 'Georgia',
    region,
    zones: eastern,
    overview:
      'Georgia includes Atlanta, the port of Savannah and wide farming counties. Tell us which one you serve and whether you ship beyond the state.',
    websites: [
      'Welcome visitors to Savannah’s old streets',
      'A tour, shop or guest house should explain parking, steps and walking distance between squares. Those details help more than another photo of Spanish moss.',
      demo.photographers,
    ],
    'mobile-apps': [
      'Record farm deliveries in order',
      'A peanut, pecan or poultry supplier in south Georgia can use an app for loads, weights and signatures. Drivers should be able to finish a record with no signal.',
      app.field,
    ],
    'ai-automation': [
      'Compare port documents before pick-up',
      'A shipper using Savannah may have a container number in one email and a changed time in another. A workflow can compare them and ask staff to settle the difference.',
      ai.transport,
    ],
    branding: [
      'Make sure they know it’s the state',
      'If you sell abroad, “Georgia” may suggest the country in the Caucasus. A line such as “Savannah, Georgia, USA” can remove the doubt from labels and web pages.',
      guides.stationery,
    ],
    seo: [
      'Serve Augusta, Macon and Columbus on purpose',
      'These cities are often left as footnotes to Atlanta. If you work there, show local travel times, jobs and hours that Atlanta firms can’t copy honestly.',
      guides.locationPages,
    ],
  },
  {
    name: 'Hawaii',
    region,
    zones: 'Pacific/Honolulu',
    overview:
      'Work in Hawaiʻi depends on which island you are on. Tell us whether you serve Oʻahu, Maui, Kauaʻi, the Big Island or several, and what moves between them.',
    websites: [
      'Ask which island before anything else',
      'A customer in Hilo can’t use a same-day collection in Honolulu. Choose the island first, then show stock, delivery and visit days that apply there.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Make inter-island changes clear',
      'A tour or delivery app should show the island beside the time and address. If a flight or barge changes, send one update with the next choice.',
      guides.push,
    ],
    'ai-automation': [
      'Watch reorders that arrive by sea',
      'A shop can’t replace every item overnight. A workflow can compare stock, sales and arrival dates, then suggest an order for a person to approve.',
      ai.retail,
    ],
    branding: [
      'Treat Hawaiian language with care',
      'If your name uses Hawaiian, ask someone with the right knowledge about meaning, spelling and permission. We make sure the ʻokina and kahakō display correctly.',
      guides.logoBrief,
    ],
    seo: [
      'Help visitors without crowding residents out',
      'A visitor may ask about parking at a trailhead, while a resident needs an appointment. Put local services and visitor advice on separate, clearly named pages.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Idaho',
    region,
    zones: [
      ['Boise', 'America/Boise'],
      ['Coeur d’Alene', pacific],
    ],
    overview:
      'Idaho has fast-growing Boise, farms along the Snake River and a northern panhandle on a different clock. Tell us which part you cover.',
    websites: [
      'Help new Boise homeowners get started',
      'Someone who has just moved to Meridian may ask about irrigation, sprinklers and winter shutdowns. Explain the yearly jobs before asking them to pick a service.',
      demo.gardeners,
    ],
    'mobile-apps': [
      'Track irrigation checks across large farms',
      'A farm team can record pump readings, leaks and photos by field. The app should show which visits are unfinished before anyone drives back to the yard.',
      app.field,
    ],
    'ai-automation': [
      'Prepare crop delivery records',
      'Loads of potatoes, beet or grain create tickets and weights every day in season. A workflow can match them to a field and list any gap before the buyer does.',
      ai.transport,
    ],
    branding: [
      'Not every Idaho logo needs a potato',
      'It is a friendly symbol and a crowded one. Rivers, stonework, tools or a family name may tell customers more about what you sell.',
      guides.logoStyles,
    ],
    seo: [
      'Tell the panhandle which time you mean',
      'Coeur d’Alene keeps Pacific time while Boise is an hour ahead. Put the time zone beside events and phone hours if you serve both.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Illinois',
    region,
    zones: central,
    overview:
      'Illinois is often reduced to Chicago, but firms in Peoria, Rockford and Springfield have their own customers. Tell us where most of your work is.',
    websites: [
      'Show downstate customers you will really come',
      'A supplier near Chicago may list the whole state but rarely leave Cook County. Give real travel days for Bloomington or Decatur, or be clear that you ship instead.',
      demo.consultants,
    ],
    'mobile-apps': [
      'Keep equipment history with the machine',
      'A dealer around Peoria can use an app to store service photos and parts by serial number. A technician then sees the last repair before opening the panel.',
      app.field,
    ],
    'ai-automation': [
      'Match grain tickets and contracts',
      'At harvest, a workflow can read load tickets and compare them with the contract. It should list differences for the elevator or farm office, not correct them silently.',
      ai.accounting,
    ],
    branding: [
      'Choose between Lincoln and your own story',
      'Top hats and log cabins are easy references in Illinois. They only help if history is part of the business, so we test whether a customer would miss them.',
      guides.logoBrief,
    ],
    seo: [
      'Watch the names shared with other states',
      'Springfield is the capital of Illinois and a city in several other states. Add the state to titles and directions so people don’t call the wrong place.',
      guides.customerWords,
    ],
  },
  {
    name: 'Indiana',
    region,
    zones: [
      ['Indianapolis', 'America/Indiana/Indianapolis'],
      ['Gary', central],
    ],
    overview:
      'Indiana has two time zones, race weekends and many manufacturers. Tell us whether you work around Indianapolis, near Chicago or along the Ohio River.',
    websites: [
      'Handle race month without losing regulars',
      'An Indianapolis hotel, bar or parking firm may change everything in May. Give race visitors their own page and keep ordinary bookings easy to find.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Name the clock on every appointment',
      'Northwest Indiana follows Chicago time, while Indianapolis doesn’t. An app for crews in both should show the job’s local time and never leave it to the phone alone.',
      app.booking,
    ],
    'ai-automation': [
      'Compare parts orders with drawings',
      'A manufacturer in Elkhart or Fort Wayne may receive a revised drawing after the order. A workflow can spot the different revision number and ask someone to check.',
      ai.manufacturing,
    ],
    branding: [
      'Skip the checkered flag unless you race',
      'It is a clear symbol for speed and Indianapolis. For a clinic, builder or food business, it may point customers in the wrong direction.',
      guides.logoStyles,
    ],
    seo: [
      'Help South Bend and Evansville find you',
      'They sit at opposite ends of Indiana. Write about real call-out days and nearby states you serve, because customers may compare firms across the border.',
      guides.locationPages,
    ],
  },
  {
    name: 'Iowa',
    region,
    zones: central,
    overview:
      'Iowa has farm suppliers, insurers in Des Moines and small towns that share services. Tell us how far customers travel to you and what they buy in each season.',
    websites: [
      'Show the part number and the pick-up time',
      'During planting, a farmer near Ames needs to know if a part is in stock today. Search by number and show the nearest counter before suggesting an account.',
      demo.cars,
    ],
    'mobile-apps': [
      'Let a field crew report in under a minute',
      'A seed or spray team can record field, product, wind and time. Use the last field as a starting point and ask for a check before saving.',
      app.field,
    ],
    'ai-automation': [
      'Prepare storm and crop claim documents',
      'After hail or high wind, an office may receive photos without field names. A workflow can group them and list what an adjuster still needs to ask.',
      guides.documents,
    ],
    branding: [
      'Build a brand that works at the county fair',
      'A farm brand may be seen on a cap, a grain bin and a tent. We choose lettering that can be cut, stitched and painted, then save fine detail for the brochure.',
      guides.stationery,
    ],
    seo: [
      'Plan pages around planting and harvest',
      'Search needs in April aren’t the same as in October. Publish repair, storage or finance advice before each season and keep the opening hours current.',
      guides.holidayHours,
    ],
  },
  {
    name: 'Kansas',
    region,
    zones: central,
    overview:
      'Kansas customers may be in Wichita’s aircraft trade, a Kansas City suburb or a farm hours from either. Tell us which one shapes your working day.',
    websites: [
      'Say Kansas or Missouri from the start',
      'Kansas City crosses the state line. A contractor in Overland Park should show which side it is licensed and willing to work on before a customer books.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Give aircraft parts a clear history',
      'A Wichita supplier can use an app to record inspection photos and serial numbers. Lock completed records so any later change shows who made it and why.',
      app.field,
    ],
    'ai-automation': [
      'Handle harvest messages from moving crews',
      'Custom cutters cross counties and states with the wheat. A workflow can organise field names, dates and machine problems, then ask the office to confirm the route.',
      ai.construction,
    ],
    branding: [
      'Sunflowers are only a start',
      'A sunflower says Kansas at once, and many firms use one. We can use the shape in a different way or choose something closer to the work you do.',
      guides.logoStyles,
    ],
    seo: [
      'Write for Topeka, Wichita and the west separately',
      'A same-day promise in Topeka may be impossible in Dodge City. Give distances and visit days honestly, and offer remote help where it really works.',
      guides.locationPages,
    ],
  },
  {
    name: 'Kentucky',
    region,
    zones: [
      ['Louisville', 'America/Kentucky/Louisville'],
      ['Bowling Green', central],
    ],
    overview:
      'Kentucky has two time zones and visitors who come for bourbon, horses or caves. Tell us whether you serve them, the farms and factories, or local homes.',
    websites: [
      'Explain a distillery visit before people drive',
      'Guests on the bourbon trail need tour length, age rules and a safe way home. Put those beside each time so nobody arrives with children for an adult tour.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Keep horse care notes together',
      'A Lexington farm may have a vet, farrier and several grooms caring for one animal. An app can show the latest instruction and who confirmed it.',
      app.field,
    ],
    'ai-automation': [
      'Sort Derby week requests',
      'Louisville caterers, drivers and hotels get a flood of dates and guest numbers. A workflow can group them by event and flag anything that clashes.',
      ai.hotels,
    ],
    branding: [
      'Find the space between horses and barrels',
      'Both are strong Kentucky signs, but they can hide the name of a business. If they aren’t your trade, we look for a detail that is.',
      guides.logoStyles,
    ],
    seo: [
      'Tell visitors how far the next stop is',
      'Mammoth Cave, Bardstown and Lexington don’t fit easily into one afternoon. A page with honest drive times can win trust before a booking.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Louisiana',
    region,
    zones: central,
    overview:
      'Louisiana has parishes, not counties, along with festivals and storm season. Tell us which parishes you serve and what changes when either one arrives.',
    websites: [
      'Use parishes in the service area',
      'A customer in Jefferson Parish may wonder whether you cross into St. Tammany. List parishes and visit days in the words residents use.',
      demo.roofers,
    ],
    'mobile-apps': [
      'Help crews through festival streets',
      'A supplier in New Orleans may need to avoid a parade route at short notice. An app can hold the safe entrance, delivery time and a contact for each stop.',
      guides.push,
    ],
    'ai-automation': [
      'Keep storm repair files complete',
      'A contractor may gather photos, estimates and insurer emails for months. A workflow can show the missing item in each file, with a person checking every claim.',
      ai.construction,
    ],
    branding: [
      'Use the fleur-de-lis with a reason',
      'It appears on homes, teams and restaurants across Louisiana. We can give your business a mark that still feels local without looking like all of them.',
      guides.logoStyles,
    ],
    seo: [
      'Write about flooding before the forecast',
      'People search for drainage, roof checks and sandbags as a storm approaches. Useful advice should already be online, with current emergency links and no false promises.',
      guides.trades,
    ],
  },
  {
    name: 'Maine',
    region,
    zones: eastern,
    overview:
      'Maine businesses may earn most of their year between June and October. Tell us what stays open in winter and whether you serve the coast, the woods or both.',
    websites: [
      'Show whether the season has started',
      'A lobster shack, cabin or boat trip should show its first and last day at the top. Visitors drive a long way, and an old Facebook post isn’t enough.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Let boat crews record a catch without signal',
      'An app for a fishing crew needs large buttons, gloves in mind and storage that survives a poor connection. Test it on the boat before adding charts.',
      guides.offline,
    ],
    'ai-automation': [
      'Answer the winter booking inbox',
      'People plan Maine summers in January. A workflow can sort dates, party sizes and pet questions, while the owner approves anything outside the usual rules.',
      ai.hotels,
    ],
    branding: [
      'Give the lighthouse a rest',
      'Lighthouses and lobsters fill the coast’s gift shops. Your boat shape, recipe or lettering may be easier to recognise on a jar or cap.',
      guides.print,
    ],
    seo: [
      'Separate Portland from the other Portland',
      'Add Maine to page titles, because Portland, Oregon, is much larger. Then explain whether you also serve Freeport, Biddeford or towns farther up the coast.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Maryland',
    region,
    zones: eastern,
    overview:
      'Maryland stretches from mountain towns to the Eastern Shore, with Baltimore and the DC suburbs between. Tell us which bridge, beltway or bay shapes your work.',
    websites: [
      'Tell customers if you cross the Bay Bridge',
      'A builder in Annapolis may take only larger jobs in Easton. Say so, and show travel days before the customer fills in a detailed form.',
      demo.kitchens,
    ],
    'mobile-apps': [
      'Help marinas manage a busy Saturday',
      'Boaters on the Chesapeake ask for slips, fuel and depth at the same time. An app can collect boat length and arrival, then let staff assign the space.',
      app.booking,
    ],
    'ai-automation': [
      'Prepare contractor forms for review',
      'A firm near Fort Meade or Bethesda may answer the same security and company questions often. A workflow can draft from approved text, with a responsible person checking each answer.',
      guides.documents,
    ],
    branding: [
      'Use the flag carefully',
      'Maryland’s flag is so distinctive that it can take over a logo. A small pattern or one of its colours may give enough local character.',
      guides.brandColours,
    ],
    seo: [
      'Cover Rockville and Baltimore differently',
      'One may compare you with DC firms, while the other has its own neighborhoods and habits. Show work and reviews that make sense in each.',
      guides.reviews,
    ],
  },
  {
    name: 'Massachusetts',
    region,
    zones: eastern,
    overview:
      'Massachusetts has research firms, old mill towns and islands that depend on ferries. Tell us whether you serve Greater Boston, Worcester, the Berkshires or the Cape.',
    websites: [
      'Plan around the ferry to Nantucket',
      'A tradesperson or supplier working on Nantucket needs boat times, storage and weather in the schedule. Explain them early so customers understand a changed date.',
      demo.joiners,
    ],
    'mobile-apps': [
      'Give museum and college visitors one guide',
      'An app can hold maps, bookings and captions, but only if visitors need it more than once. A mobile page may be enough for a single exhibition.',
      guides.appOrWebsite,
    ],
    'ai-automation': [
      'Find details in research supplier files',
      'Quotes and safety sheets may mention the same product under different names. A workflow can list likely matches and let a specialist decide.',
      ai.manufacturing,
    ],
    branding: [
      'Mill buildings, modern business',
      'A studio in Lowell or Holyoke may love its brick walls more than customers do. We use the building as background and make sure the service comes first.',
      guides.logoBrief,
    ],
    seo: [
      'Don’t let Boston speak for the whole state',
      'Springfield, Worcester and New Bedford have their own local searches. Give practical information about each one if you serve it, and leave Boston out where it doesn’t matter.',
      guides.locationPages,
    ],
  },
  {
    name: 'Michigan',
    region,
    zones: 'America/Detroit',
    overview:
      'Michigan has two peninsulas, car suppliers and thousands of lake homes. Tell us where you work and whether you go across the Mackinac Bridge.',
    websites: [
      'Help cottage owners who live elsewhere',
      'A dock or repair company can let owners send photos, gate codes and opening dates from home. Show when spring and fall places are nearly full.',
      demo.gardeners,
    ],
    'mobile-apps': [
      'Follow a tool from Detroit to the job',
      'Suppliers often lend expensive tools between sites. An app can scan each one, record its condition and show who had it last.',
      app.field,
    ],
    'ai-automation': [
      'Check supplier changes before the line stops',
      'Automotive firms may receive a new quantity in an email and an old one in a file. A workflow can flag the difference while there is time to call.',
      ai.manufacturing,
    ],
    branding: [
      'The mitten is taken many times over',
      'Michigan’s shape makes a friendly logo, but plenty of businesses use it. We can keep a hint of place and spend more effort on the name.',
      guides.logoStyles,
    ],
    seo: [
      'Treat the Upper Peninsula as its own trip',
      'Marquette isn’t a quick visit from Lansing. Explain travel, winter access and remote options if you serve it, or say clearly that you don’t.',
      guides.locationPages,
    ],
  },
  {
    name: 'Minnesota',
    region,
    zones: central,
    overview:
      'Minnesota has lake cabins, large medical employers and winters that decide what gets done. Tell us whether your customers are in the Twin Cities, Rochester, Duluth or up north.',
    websites: [
      'Offer cabin opening and closing dates',
      'A plumber or dock company can fill up before the ice goes out. Let owners choose spring and fall visits together, then add photos and access notes.',
      demo.plumbers,
    ],
    'mobile-apps': [
      'Work at twenty below',
      'Snow and heating crews need an app that opens quickly before the phone gets cold. Keep the route, access and safety notes on the first screen.',
      app.field,
    ],
    'ai-automation': [
      'Prepare medical supplier requests',
      'A Rochester supplier may receive long specifications and delivery conditions. A workflow can list them for a trained person, but it should never judge medical suitability.',
      guides.documents,
    ],
    branding: [
      'Be warm without another loon',
      'Loons, lakes and plaid shirts are familiar in Minnesota. We can use a friendly voice or a strong pattern without following the same picture.',
      guides.brandColours,
    ],
    seo: [
      'Serve Minneapolis and St. Paul as two cities',
      'They share a metro area, but residents notice when you confuse them. Give the right parking, neighborhood and travel details for each.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Mississippi',
    region,
    zones: central,
    overview:
      'Mississippi includes Gulf Coast resorts, Delta farms and college towns. Tell us which towns you serve and whether customers mainly call, text or use a form.',
    websites: [
      'Make the phone number impossible to miss',
      'If customers in Hattiesburg still prefer to call, don’t hide the number behind a form. Show the hours, who answers and what they should have ready.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Keep church and community events simple',
      'A group in Jackson may need sign-ups, lifts and meal numbers for one event. An app should work for older members as well as the teenager who set it up.',
      guides.appOrWebsite,
    ],
    'ai-automation': [
      'Prepare catfish and farm delivery notes',
      'Processors and growers handle weights, ponds and pick-up times quickly. A workflow can build a draft record from messages and mark missing numbers.',
      ai.transport,
    ],
    branding: [
      'Let the blues belong to music',
      'Guitars and crossroads suit a Clarksdale venue. A Tupelo builder or clinic may need a brand that says something more useful about its work.',
      guides.logoStyles,
    ],
    seo: [
      'Tell coast visitors what is open now',
      'Biloxi and Ocean Springs change with weather, casinos and festivals. Current hours, parking and access can matter more than another general description of the coast.',
      guides.holidayHours,
    ],
  },
  {
    name: 'Missouri',
    region,
    zones: central,
    overview:
      'Missouri has a large city at each side and the Ozarks to the south. Tell us whether you work around St. Louis, Kansas City, Springfield or the lakes.',
    websites: [
      'Show boat owners the right side of the lake',
      'At Lake of the Ozarks, a short trip by water can be a long one by road. Ask for the mile marker or dock address before booking a repair.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Support barbecue events from first order to pick-up',
      'A caterer can use an app to set meat choices, collection time and deposit rules. Keep changes visible, because the cooking starts long before the guests arrive.',
      app.loyalty,
    ],
    'ai-automation': [
      'Route enquiries at both ends of the state',
      'A company with teams in St. Louis and Kansas City can use a ZIP code to pick the right office. Unclear addresses should wait for a person.',
      guides.aiFirst,
    ],
    branding: [
      'Don’t depend on the arch',
      'The Gateway Arch is clear shorthand for St. Louis but means little to a customer in Joplin. Choose a symbol that fits every place you want to serve.',
      guides.brandLocations,
    ],
    seo: [
      'Be clear about Springfield and Kansas City',
      'One name appears in many states and the other crosses a border. Put Missouri beside them and explain which side of the line you cover.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Montana',
    region,
    zones: mountain,
    overview:
      'In Montana, the next customer may be a hundred miles away. Tell us how you plan trips, what winter stops and whether visitors or ranches bring more work.',
    websites: [
      'Charge for distance without surprising people',
      'A specialist in Billings may visit several counties. Explain how travel is worked out and invite nearby customers to share a trip before they send an enquiry.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Keep maps ready beyond the last bar of signal',
      'A guide near Glacier or a crew on a ranch needs maps, contacts and forms offline. The app should also show the age of each map or weather update.',
      guides.offline,
    ],
    'ai-automation': [
      'Combine requests along the same road',
      'A workflow can group jobs near Miles City or Havre and suggest a sensible order. A person checks weather, animals and access before promising a day.',
      ai.construction,
    ],
    branding: [
      'Big sky, small logo',
      'Wide landscapes look beautiful in photographs and vanish on a cap. We design a compact mark first and use the sky as a setting when there is room.',
      guides.logoStyles,
    ],
    seo: [
      'Answer the Yellowstone and Glacier planner',
      'Visitors ask what is open, how long a drive takes and whether they need a reservation. Keep those facts current or link to the official park page.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Nebraska',
    region,
    zones: [
      ['Omaha', central],
      ['Scottsbluff', mountain],
    ],
    overview:
      'Nebraska stretches across two time zones, from Omaha’s offices to western ranches. Tell us where customers are and which jobs can be done without a visit.',
    websites: [
      'Help irrigation customers in a hurry',
      'A stopped pivot in July can’t wait behind a general contact form. Ask for the field, model and fault, then show the emergency number.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Show Central or Mountain time',
      'A service team crossing western Nebraska may change time zone during the day. The app should name the zone on the job and adjust the travel time.',
      app.field,
    ],
    'ai-automation': [
      'Sort insurance documents for Omaha teams',
      'A workflow can label letters, find policy numbers and place them in a queue. Decisions about cover or claims still belong to trained staff.',
      guides.documents,
    ],
    branding: [
      'Not every business needs a red N',
      'University colours are loved in Nebraska, but they may make a new firm look like a fan shop. We can find a colour that stands beside them.',
      guides.brandColours,
    ],
    seo: [
      'Give Lincoln more than an Omaha footnote',
      'Lincoln has government, university and local customers of its own. Describe the visits, parking and work you do there if you want people to trust the page.',
      guides.locationPages,
    ],
  },
  {
    name: 'Nevada',
    region,
    zones: pacific,
    overview:
      'Nevada has two main urban areas with a lot of desert in between. Tell us whether you serve Las Vegas, Reno, mining towns or people visiting Lake Tahoe.',
    websites: [
      'Choose Reno or Las Vegas first',
      'They are more than 400 miles apart. A company working in both should ask for the city at once and show the correct team, hours and phone number.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Log mine and desert visits safely',
      'A contractor near Elko can record check-in times, equipment and photos without signal. Decide who responds if someone doesn’t check out.',
      app.field,
    ],
    'ai-automation': [
      'Track supplies for remote sites',
      'Orders can depend on trucks that visit only on certain days. A workflow can compare what is needed with the next departure and flag a likely gap.',
      ai.transport,
    ],
    branding: [
      'There is more here than neon',
      'A Reno workshop, Carson City adviser or desert lodge doesn’t need to look like a casino. We start with the customer’s first impression of the real place.',
      guides.logoBrief,
    ],
    seo: [
      'Separate Tahoe pages by state',
      'Lake Tahoe is shared with California. State which shore, town and side of the border you are on, along with winter road advice for visitors.',
      guides.businessProfile,
    ],
  },
  {
    name: 'New Hampshire',
    region,
    zones: eastern,
    overview:
      'New Hampshire has mountain visitors, lake homes and a busy southern border with Massachusetts. Tell us which season and town you know best.',
    websites: [
      'Explain access before the leaves turn',
      'Inns and cafés near the White Mountains can fill up in fall. Show minimum stays, parking and road advice early, while people can still choose another day.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Give lift passes and lessons one home',
      'A ski area can use an app for passes, class times and lost property. It should open quickly on the hill, even when hundreds of phones are nearby.',
      app.booking,
    ],
    'ai-automation': [
      'Plan spring jobs from winter requests',
      'A paver or dock firm may collect enquiries all winter. A workflow can group them by town and missing detail, ready for a person to schedule after the thaw.',
      ai.construction,
    ],
    branding: [
      'Live free of the same mountain',
      'The state motto and White Mountains appear in many local brands. If yours needs to sell beyond New Hampshire, use an idea that doesn’t depend on knowing either.',
      guides.logoStyles,
    ],
    seo: [
      'Reach customers from across the state line',
      'People drive to Nashua and Salem from Massachusetts to shop. Explain location, stock and hours, but check any tax statement with your accountant.',
      guides.customerWords,
    ],
  },
  {
    name: 'New Jersey',
    region,
    zones: eastern,
    overview:
      'New Jersey customers may look to New York, Philadelphia or their own town. Tell us which exits, counties or shore towns you serve and how long journeys take.',
    websites: [
      'Keep shore and commuter customers apart',
      'A cleaner in Asbury Park has summer turnovers, while one in Montclair has weekly homes. Give each route the right times and questions.',
      demo.cleaning,
    ],
    'mobile-apps': [
      'Help commuters collect after the train',
      'A dry cleaner, café or farm shop near a station can use an app for evening collection. Show the closing time and let people delay by one train.',
      app.loyalty,
    ],
    'ai-automation': [
      'Put pharmaceutical paperwork in order',
      'A supplier may receive batch records and certificates with strict naming rules. A workflow can check names and missing pages, while qualified staff approve the contents.',
      ai.manufacturing,
    ],
    branding: [
      'Don’t apologise for being from Jersey',
      'If local pride matters, say it plainly and avoid the tired jokes. A confident name, strong type and one useful promise can do the job.',
      guides.rebrand,
    ],
    seo: [
      'Name towns, not just North or South Jersey',
      'Customers in Hoboken, Cherry Hill and Toms River use different local words. Show where you really work and what a visit there involves.',
      guides.locationPages,
    ],
  },
  {
    name: 'New Mexico',
    region,
    zones: mountain,
    overview:
      'New Mexico has art markets, national laboratories and rural communities far apart. Tell us who you serve in Santa Fe, Albuquerque, Las Cruces or beyond.',
    websites: [
      'Give artists’ work proper credit',
      'A Santa Fe gallery should name the artist, materials and origin beside each piece. If Native work is sold, ask the artist or community how it should be described.',
      demo.photographers,
    ],
    'mobile-apps': [
      'Help balloon visitors on an early start',
      'During Albuquerque’s balloon fiesta, guests may meet before sunrise. An app can show the gate, weather decision and transport without making them search old emails.',
      guides.push,
    ],
    'ai-automation': [
      'Keep small supplier records consistent',
      'A laboratory supplier may enter the same company details in many forms. A workflow can draft them from an approved source and list any new question.',
      guides.documents,
    ],
    branding: [
      'Ask before using a sacred sign',
      'The Zia sun symbol has meaning beyond the state flag. If you are thinking about it, speak to people with the right authority before design begins.',
      guides.logoBrief,
    ],
    seo: [
      'Remind people that you ship within the USA',
      'Some shoppers still confuse New Mexico with Mexico. Show the state, delivery details and currency clearly on product pages and in your business profile.',
      guides.businessProfile,
    ],
  },
  {
    name: 'New York State',
    region,
    zones: eastern,
    overview:
      'New York State is far more than the city. Tell us whether you work in Buffalo, the Finger Lakes, the Hudson Valley or the Adirondacks, and how winter changes it.',
    websites: [
      'Show upstate customers you are nearby',
      'Someone in Syracuse may skip a site that seems to be about Manhattan. Put the town, travel area and local phone hours at the top.',
      demo.plumbers,
    ],
    'mobile-apps': [
      'Help wineries manage tasting groups',
      'A Finger Lakes winery can use an app for arrival times, food requests and wine club orders. Staff need to see late groups without checking three calendars.',
      app.booking,
    ],
    'ai-automation': [
      'Prepare snow and property reports',
      'A Buffalo management firm may need photos, times and complaints after each storm. A workflow can group them by building and list missing evidence.',
      ai.property,
    ],
    branding: [
      'Make “upstate” mean something specific',
      'It can mean Westchester to one person and Plattsburgh to another. A name based on your lake, valley or trade may be clearer.',
      guides.logoStyles,
    ],
    seo: [
      'Use “New York State” when the city would confuse',
      'A person searching for Rochester or Albany needs state-wide facts, not subway directions. Keep city pages separate and mention the county where it helps.',
      guides.locationPages,
    ],
  },
  {
    name: 'North Carolina',
    region,
    zones: eastern,
    overview:
      'North Carolina has mountains, a research hub and barrier islands. Tell us whether you serve Asheville, the Triangle, Charlotte or the coast.',
    websites: [
      'Give Outer Banks guests the practical answers',
      'Ferries, storms and linen changes matter to people renting on the coast. Keep arrival days and emergency updates near the top of the guest page.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Help a research team report faults',
      'A supplier near Raleigh can let customers scan equipment, describe a problem and book service. The technician should see the last repair before replying.',
      app.field,
    ],
    'ai-automation': [
      'Tidy furniture orders with many choices',
      'Around High Point, one sofa may have several fabrics, legs and delivery dates. A workflow can compare the order with the options list and spot a combination that doesn’t exist.',
      ai.retail,
    ],
    branding: [
      'Choose blue with care',
      'Carolina blue belongs in many minds to a university. If that isn’t your link, a small change in tone may still leave the wrong impression.',
      guides.brandColours,
    ],
    seo: [
      'Don’t mix mountain and beach advice',
      'Someone heading for Boone needs different weather, road and booking facts from someone going to Wilmington. Separate them, even if one company serves both.',
      guides.locationPages,
    ],
  },
  {
    name: 'North Dakota',
    region,
    zones: [
      ['Fargo', central],
      ['Dickinson', mountain],
    ],
    overview:
      'North Dakota has farms, oilfield towns and long winter drives. Tell us which side of the state you serve and what must be ready before the cold arrives.',
    websites: [
      'Give winter advice before booking',
      'A Bismarck garage can explain block heaters, batteries and towing hours on one page. Customers then know whether to drive in or wait for help.',
      demo.cars,
    ],
    'mobile-apps': [
      'Record oilfield visits when signal drops',
      'A crew near Williston needs site access, hazard checks and equipment notes on the phone. The app should make an unfinished safety check obvious.',
      guides.offline,
    ],
    'ai-automation': [
      'Match grain, fuel and parts receipts',
      'Farm offices can receive many receipts during a short harvest. A workflow can sort supplier, field and date, then leave tax decisions to the accountant.',
      ai.accounting,
    ],
    branding: [
      'Stay readable in a whiteout',
      'Pale signs disappear against snow. We check strong contrast on trucks and buildings, and make sure workwear still shows the name from a distance.',
      guides.brandColours,
    ],
    seo: [
      'Tell Fargo customers about both sides of the river',
      'Fargo and Moorhead sit in different states. Explain where you work, which address customers visit and whether any service changes across the border.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Ohio',
    region,
    zones: eastern,
    overview:
      'Ohio has several large cities, none of which speaks for the others. Tell us whether you work in Cleveland, Columbus, Cincinnati or the towns between.',
    websites: [
      'Help factory buyers find a real person',
      'A supplier in Dayton should show capabilities, tolerances and one named contact. Buyers with a stopped line won’t read a long company history.',
      demo.consultants,
    ],
    'mobile-apps': [
      'Support game-day trade in Columbus',
      'A food business near the stadium needs quick ordering and honest collection times. Test it when networks are busy, not on a quiet Monday.',
      app.loyalty,
    ],
    'ai-automation': [
      'Compare supplier emails with live orders',
      'A manufacturer can receive a changed ship date in the middle of a long thread. A workflow can pull it out and ask someone to approve the update.',
      ai.manufacturing,
    ],
    branding: [
      'Give three cities one brand',
      'A company in Cleveland, Columbus and Cincinnati may have three signs and three tones of voice. Agree what stays fixed and what each branch can change.',
      guides.brandLocations,
    ],
    seo: [
      'Show the right city at the right time',
      'Lake-effect snow matters in Cleveland more than in Cincinnati. Local weather, homes and travel can give each page a reason to exist.',
      guides.locationPages,
    ],
  },
  {
    name: 'Oklahoma',
    region,
    zones: central,
    overview:
      'Oklahoma businesses may serve Tulsa, Oklahoma City, tribal communities, farms or energy firms. Tell us which rules, words and distances matter to them.',
    websites: [
      'Make storm shelter choices clear',
      'A family comparing shelters needs size, access and installation details. Show photos inside and out, and explain what must be checked at their home.',
      demo.kitchens,
    ],
    'mobile-apps': [
      'Track equipment between well sites',
      'A supplier can scan a pump or trailer, note its condition and record where it went next. The app should still work at a remote site.',
      app.field,
    ],
    'ai-automation': [
      'Sort land and lease documents',
      'Old files may use different names for the same parcel. A workflow can suggest matches with links to the pages, while a land or legal specialist confirms them.',
      ai.legal,
    ],
    branding: [
      'Respect Native names and artwork',
      'Many tribal nations are based in Oklahoma. Don’t use a name, pattern or symbol because it looks local. Ask the right nation or artist first.',
      guides.logoBrief,
    ],
    seo: [
      'Use Tulsa and Oklahoma City on their own terms',
      'Residents don’t treat them as one metro. Show local jobs, travel and contact times for each, with a separate note for rural counties.',
      guides.locationPages,
    ],
  },
  {
    name: 'Oregon',
    region,
    zones: pacific,
    overview:
      'Oregon changes completely when you cross the Cascades. Tell us whether you serve Portland, the coast, Bend or the farms farther east.',
    websites: [
      'Tell visitors what rain does and doesn’t cancel',
      'A coast tour or outdoor café in Oregon may carry on in weather that surprises guests. Say what to wear, what is covered and when you would cancel.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Keep a farm market moving',
      'A Willamette Valley grower can use an app to take orders before Saturday and set a pick-up window. Let people change the list until packing begins.',
      app.loyalty,
    ],
    'ai-automation': [
      'Prepare wine and food shipping details',
      'Different destinations can have different paperwork. A workflow can fill a draft from the order and stop for a person when a rule or address isn’t clear.',
      ai.retail,
    ],
    branding: [
      'Look handmade without looking the same',
      'Kraft paper, badges and fir trees are common in Oregon. We ask what your hands really make and use that to choose shape, colour or texture.',
      guides.print,
    ],
    seo: [
      'Keep Portland, Oregon, distinct',
      'There is a Portland in Maine too. Use the state where people might mix them up, and give Eugene, Bend or Salem customers details of their own.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Pennsylvania',
    region,
    zones: eastern,
    overview:
      'Pennsylvania has Philadelphia at one end, Pittsburgh at the other and hundreds of towns between. Tell us which side you serve and whether you ever cross the state.',
    websites: [
      'Put the hills into a Pittsburgh quote',
      'Steep steps and narrow roads can change a delivery in Pittsburgh. Ask for access photos and parking details before giving the customer a time.',
      demo.gardeners,
    ],
    'mobile-apps': [
      'Record deliveries on long rural routes',
      'A supplier around Lancaster or State College may make many small stops. An app can suggest the next one and keep signatures when the connection fails.',
      app.field,
    ],
    'ai-automation': [
      'Organise older factory records',
      'A steel or machine shop may have scanned drawings with handwritten notes. A workflow can find likely part numbers and send every uncertain one to an experienced person.',
      guides.documents,
    ],
    branding: [
      'Respect a trade that goes back generations',
      'A Pennsylvania family firm may have a name painted on one old building. Start with a photograph of it. We may be able to redraw the letters instead of replacing them.',
      guides.rebrand,
    ],
    seo: [
      'Give Pittsburgh and Philadelphia separate pages',
      'They are about five hours apart by road. Local projects, words and visit times should be different, even when the service is the same.',
      guides.locationPages,
    ],
  },
  {
    name: 'Rhode Island',
    region,
    zones: eastern,
    overview:
      'Rhode Island is small, but a trip from Westerly to Providence can still feel far to residents. Tell us which towns you visit and what summer brings.',
    websites: [
      'Help Newport visitors plan the whole day',
      'A wedding venue, boat trip or mansion tour should show parking, footwear and time between stops. Guests can then arrive with a sensible plan.',
      demo.photographers,
    ],
    'mobile-apps': [
      'Keep a marina list current',
      'Boats arrive early, late or longer than expected on Narragansett Bay. An app can let staff update a slip and tell the next guest without a radio call.',
      app.booking,
    ],
    'ai-automation': [
      'Handle design and jewelry orders',
      'A Providence maker may discuss metal, size and artwork across many emails. A workflow can gather the agreed details and show which one still needs approval.',
      ai.retail,
    ],
    branding: [
      'Use “Little Rhody” only if customers do',
      'A nickname can be warm in Cranston and puzzling elsewhere. We test the name with people outside the state if you plan to sell beyond it.',
      guides.logoBrief,
    ],
    seo: [
      'Tell people you cover the whole state',
      'If you truly do, say how soon you can visit Newport, Woonsocket and Westerly. If bridge traffic changes the answer, include that too.',
      guides.trades,
    ],
  },
  {
    name: 'South Carolina',
    region,
    zones: eastern,
    overview:
      'South Carolina has historic Charleston, busy Myrtle Beach and manufacturers in the Upstate. Tell us which group you serve and what they ask before booking.',
    websites: [
      'Treat a Charleston house as its own job',
      'Old porches, flood concerns and approval rules can shape a renovation. Ask for the building’s age and any review requirements before discussing dates.',
      demo.joiners,
    ],
    'mobile-apps': [
      'Help golf and beach groups stay together',
      'A Myrtle Beach organiser may have several tee times and two rental homes. An app can show the plan, changes and contact for the whole group.',
      app.booking,
    ],
    'ai-automation': [
      'Match parts and pallets in the Upstate',
      'A supplier around Greenville and Spartanburg can use a workflow to compare labels, orders and shipping notes. Staff see mismatches before the truck leaves.',
      ai.manufacturing,
    ],
    branding: [
      'Palmetto trees need a new idea',
      'The palmetto and crescent appear across South Carolina. If you use either, the drawing and name must still work when ten others hang beside it.',
      guides.logoStyles,
    ],
    seo: [
      'Give Columbia and Charleston separate answers',
      'One is an inland capital and the other has tides, visitors and historic districts. Use those facts to help customers, not simply to fill a page.',
      guides.customerWords,
    ],
  },
  {
    name: 'South Dakota',
    region,
    zones: [
      ['Sioux Falls', central],
      ['Rapid City', mountain],
    ],
    overview:
      'South Dakota is split by the Missouri River, two time zones and very different seasons. Tell us whether you serve Sioux Falls, Rapid City or the ranches between.',
    websites: [
      'Prepare for Sturgis and the quiet months',
      'A Black Hills campsite can need one set of rules for rally week and another for October. Let staff switch dates, stays and messages without rebuilding the page.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Plan ranch visits across two clocks',
      'A vet or equipment dealer may cross into Mountain time before lunch. Show local time on every job and store the notes for places without signal.',
      app.field,
    ],
    'ai-automation': [
      'Prepare tour group details',
      'A coach group may send names, meals and access needs in one attachment. A workflow can list them for the host and flag missing details before arrival.',
      ai.hotels,
    ],
    branding: [
      'Four famous faces, one crowded idea',
      'Mount Rushmore is on countless signs and souvenirs. A local business can stand out by showing its own people, craft or landscape.',
      guides.logoStyles,
    ],
    seo: [
      'Explain how far east meets west',
      'Sioux Falls and Rapid City are roughly five hours apart. Separate pages should show real travel, seasonal advice and the services available in each.',
      guides.locationPages,
    ],
  },
  {
    name: 'Tennessee',
    region,
    zones: [
      ['Nashville', central],
      ['Knoxville', eastern],
    ],
    overview:
      'Tennessee crosses two time zones, from Memphis to the Smoky Mountains. Tell us which part you work in and whether visitors, freight or homes keep you busiest.',
    websites: [
      'Prepare cabin guests before the mountain road',
      'An owner near Gatlinburg should show steep drives, bear advice and winter access before payment. It is better to answer those questions early than at midnight.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Handle freight that changes time zone',
      'A driver leaving Memphis can lose an hour before Knoxville. The app should show pick-up and delivery in their own local times, clearly named.',
      app.field,
    ],
    'ai-automation': [
      'Track parcels and exceptions near Memphis',
      'A small shipper may receive hundreds of status emails overnight. A workflow can hide the normal ones and list only late, damaged or missing items.',
      ai.transport,
    ],
    branding: [
      'Blues, country or neither',
      'Memphis and Nashville each have a strong musical image. A dentist or builder in Chattanooga can borrow neither and still look proudly local.',
      guides.logoBrief,
    ],
    seo: [
      'Split Tennessee into real service areas',
      'Memphis, Nashville and Knoxville customers have different roads, clocks and local rivals. Write separate pages only where you can answer them properly.',
      guides.locationPages,
    ],
  },
  {
    name: 'Texas',
    region,
    zones: [
      ['Dallas', central],
      ['El Paso', mountain],
    ],
    overview:
      'Texas covers coast, desert, ranches and several of America’s largest cities. Tell us where your team really goes, because “across Texas” can mean a day of driving.',
    websites: [
      'Show the travel day before the job',
      'A specialist may work in Lubbock one week and Corpus Christi the next. A simple travel calendar helps customers choose a date and share the trip with others nearby.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Keep ranch and roadside jobs moving',
      'A repair crew in West Texas may drive for two hours between customers. The app should hold parts, gate codes and maps before the signal goes.',
      guides.offline,
    ],
    'ai-automation': [
      'Send each request to the right metro',
      'A firm with teams in Texas’s main cities can sort by ZIP code and job type. If an address sits between two areas, the workflow asks a dispatcher.',
      ai.construction,
    ],
    branding: [
      'Use the lone star sparingly',
      'It’s on barns, trucks and tax offices. If your logo has one, the lettering, shape or colour must still make people think of you and not the whole state.',
      guides.logoStyles,
    ],
    seo: [
      'Choose cities before targeting all of Texas',
      'A new page about the whole state competes with thousands of others. Begin with the two or three cities where you have a team, work or a clear offer.',
      guides.customerWords,
    ],
  },
  {
    name: 'Utah',
    region,
    zones: mountain,
    overview:
      'Utah has fast-growing tech towns, ski resorts and five national parks. Tell us whether you serve residents along the Wasatch Front or visitors farther south.',
    websites: [
      'Tell park visitors what needs a permit',
      'A Moab or Springdale guide should explain meeting points, water and age limits. Link to the official park rules, because access and permits can change.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Help families manage several bookings',
      'A lesson or activity app may need to handle four children on one account. Let a parent move one of them without changing the rest.',
      app.booking,
    ],
    'ai-automation': [
      'Give a young company a tidy sales queue',
      'A Lehi software firm may collect leads from events, forms and calls. A workflow can join duplicates and show missing notes, while people decide who to contact.',
      ai.agencies,
    ],
    branding: [
      'Bees and arches need company',
      'The beehive and Delicate Arch are familiar Utah signs. A clear name and unusual detail will matter more than another version of either.',
      guides.logoStyles,
    ],
    seo: [
      'Keep Salt Lake City and St. George apart',
      'They are around four hours apart and have different climates and visitors. Use local seasons, travel and photos to decide what each page needs.',
      guides.locationPages,
    ],
  },
  {
    name: 'Vermont',
    region,
    zones: eastern,
    overview:
      'Vermont businesses may sell maple syrup, repair farmhouses or welcome skiers. Tell us what happens in mud season, because it can affect all three.',
    websites: [
      'Tell guests about the road as well as the room',
      'A country inn in Vermont should explain snow tyres, unpaved roads and the last petrol stop. Honest access advice helps people arrive in a better mood.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Offer farm pick-up without a full store',
      'A dairy, cider or vegetable farm can use an app for weekly orders. Close the list at packing time and let customers skip a week easily.',
      app.loyalty,
    ],
    'ai-automation': [
      'Prepare small-batch orders',
      'A maker may sell at markets, by email and through shops. A workflow can combine the orders and show which batch still has enough stock.',
      ai.retail,
    ],
    branding: [
      'Leave room for the batch and the date',
      'Cheese, beer and syrup labels change often. We design a fixed identity with a clear space your team can fill without calling a designer.',
      guides.print,
    ],
    seo: [
      'Give Burlington and Stowe different jobs',
      'One has students and year-round services, while the other has a strong visitor season. Describe your real hours and work in each place.',
      guides.locationPages,
    ],
  },
  {
    name: 'Virginia',
    region,
    zones: eastern,
    overview:
      'Virginia includes government suppliers, Navy families, vineyards and mountain towns. Tell us whether you work in Northern Virginia, Richmond, Hampton Roads or the west.',
    websites: [
      'Help a military family arrive in Norfolk',
      'Schools, storage and temporary homes may be needed at once. Show what can be booked from another state and which papers customers should bring.',
      demo.cleaning,
    ],
    'mobile-apps': [
      'Plan secure access from the start',
      'A contractor in Northern Virginia may have strict rules on accounts and devices. Collect them from the client before design, and leave out data the app doesn’t need.',
      app.training,
    ],
    'ai-automation': [
      'Compare tender questions with approved answers',
      'A workflow can find similar questions in past bids and draft an answer with its source. A bid manager must still check that it fits the new request.',
      guides.summaries,
    ],
    branding: [
      'More than colonial lettering',
      'Old-style type suits Williamsburg but can make a new firm look like a museum. We can respect history and keep the name clear on a phone.',
      guides.rebrand,
    ],
    seo: [
      'Say Richmond, Virginia',
      'There are Richmonds in several countries and states. Add Virginia where confusion is likely, then explain whether you also cover Henrico and Chesterfield.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Washington State',
    region,
    zones: pacific,
    overview:
      'Washington State has Seattle on one side of the Cascades and Spokane on the other. Tell us whether you cross the mountains, serve the islands or sell apples and wine.',
    websites: [
      'Show the pass and ferry rules',
      'A mover or supplier may need chains on Snoqualmie or a ferry booking for the San Juans. Explain which delays can happen before a customer chooses a day.',
      demo.cleaning,
    ],
    'mobile-apps': [
      'Help orchard teams at harvest',
      'A Yakima or Wenatchee grower can record blocks, bins and pick-up times. Offer the languages the crew uses and test the app in bright sun.',
      guides.appLanguages,
    ],
    'ai-automation': [
      'Prepare fruit and wine shipping records',
      'A workflow can compare weights, product names and destinations with the order. Staff check anything that affects export or food rules.',
      ai.transport,
    ],
    branding: [
      'Don’t let Seattle choose your colours',
      'Rain grey and evergreen may suit Puget Sound but not Walla Walla in August. We look at the light, buildings and people around your own business.',
      guides.brandColours,
    ],
    seo: [
      'Avoid confusion with Washington DC',
      'Use “Washington State” in the places where a reader could be unsure. Then give Tacoma, Spokane and Vancouver customers information that belongs to them.',
      guides.customerWords,
    ],
  },
  {
    name: 'West Virginia',
    region,
    zones: eastern,
    overview:
      'West Virginia’s mountains make short distances slow and mobile signal uncertain. Tell us which valleys you serve and how customers usually reach you.',
    websites: [
      'Give directions that don’t rely on signal',
      'A cabin or rafting company near the New River should offer written directions and a page to save. Tell guests where their phone may stop working.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Keep home visits available offline',
      'Care, repair and utility teams can store addresses, notes and forms before setting out. Protect personal details and remove them when the visit is finished.',
      guides.offline,
    ],
    'ai-automation': [
      'Help one office serve several counties',
      'A workflow can sort calls and emails by county, urgency and missing details. Someone who knows the roads then decides what can be done in one day.',
      ai.construction,
    ],
    branding: [
      'Show pride without a coal truck',
      'Mining history matters to many families, but it may not describe your business today. Ask customers what they value now and start there.',
      guides.rebrand,
    ],
    seo: [
      'Help rafters, riders and residents separately',
      'A Fayetteville visitor needs water levels and age limits. A Charleston resident needs current hours and a phone number. Give each a direct answer.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Wisconsin',
    region,
    zones: central,
    overview:
      'Wisconsin has dairies, manufacturers, lake homes and football weekends. Tell us which of them fills your diary and whether you work beyond Milwaukee and Madison.',
    websites: [
      'Let customers order cheese with confidence',
      'Show weight, ripeness, delivery days and what happens in summer heat. A gift buyer in another state needs those facts more than a history of dairy farming.',
      demo.food,
    ],
    'mobile-apps': [
      'Keep supper club bookings personal',
      'A busy supper club can use an app for tables and fish fry orders without losing its phone regulars. Staff should see both in the same list.',
      app.booking,
    ],
    'ai-automation': [
      'Read milk, parts and service records',
      'Dairies and machine firms create small records every day. A workflow can put dates and quantities in one place, then ask about readings that look wrong.',
      ai.manufacturing,
    ],
    branding: [
      'Be careful with green and gold',
      'In Wisconsin, the pair will make many people think of Green Bay’s team. If you want your own identity, one of the two may be plenty.',
      guides.brandColours,
    ],
    seo: [
      'Give Door County its season',
      'Visitors want cherry picking, open restaurants and rooms on certain weekends. Update the dates early and explain the drive from Milwaukee or Green Bay.',
      guides.holidayHours,
    ],
  },
  {
    name: 'Wyoming',
    region,
    zones: mountain,
    overview:
      'Wyoming has the fewest people of any state and some of its longest journeys. Tell us how you serve Cheyenne, Jackson or ranch customers without wasting a day.',
    websites: [
      'Tell people when distance changes the answer',
      'A technician in Casper may visit Sheridan once a month. Show the next trip and what can be solved by phone, so customers know their real choices.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Make safety check-ins simple',
      'For someone working alone near Pinedale, the app can record departure, arrival and return. Decide who acts on a missed check-in before anyone relies on it.',
      guides.offline,
    ],
    'ai-automation': [
      'Prepare ranch orders for the next truck',
      'A supplier can combine feed, parts and fencing orders for one route. A workflow lists weight and missing items, and a person approves the load.',
      ai.transport,
    ],
    branding: [
      'The bucking horse isn’t yours to borrow',
      'Wyoming’s bucking horse and rider is a protected state mark. We can find a western idea that is safe to use and closer to your own work.',
      guides.logoStyles,
    ],
    seo: [
      'Separate Yellowstone traffic from local needs',
      'A family driving to the park needs open dates, fuel and distance. A resident of Laramie needs services in January. Keep both useful and current.',
      guides.googleMaps,
    ],
  },
];
