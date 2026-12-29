import { ai, app, demo, guides } from './links';
import type { PlaceCopy } from './place';

const sydney = 'Australia/Sydney';
const melbourne = 'Australia/Melbourne';
const brisbane = 'Australia/Brisbane';
const perth = 'Australia/Perth';
const adelaide = 'Australia/Adelaide';
const darwin = 'Australia/Darwin';
const hobart = 'Australia/Hobart';
const region = true as const;

export const australiaPlaces: PlaceCopy[] = [
  {
    name: 'Perth, Australia',
    zones: perth,
    overview:
      'Perth customers may live by the beach, work at a mine or be home only every other week. Tell us how fly-in, fly-out rosters affect the times they need you.',
    websites: [
      'Fit bookings around a mining roster',
      'Someone home in Joondalup for seven days needs a clear date, not a general “next week”. Let them give their return day and show only times that fit.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Prepare a crew before the flight north',
      'A contractor flying from Perth to the Pilbara can check tickets, training and tools on the phone. The list should still open once the plane lands.',
      app.training,
    ],
    'ai-automation': [
      'Compare mine supplier documents',
      'Site names, purchase orders and part codes can differ between emails. A workflow can line them up and ask your team about anything that doesn’t match.',
      ai.manufacturing,
    ],
    branding: [
      'Look past the black swan',
      'Swans appear in Perth clubs, streets and old company names. A mark based on your work may be less familiar and easier to remember.',
      guides.logoStyles,
    ],
    seo: [
      'Make sure they don’t find Perth in Scotland',
      'We are based in Scotland, so we know how easily the two mix. Use “Western Australia” or “WA” and give Fremantle and Joondalup their own service details.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Adelaide',
    zones: adelaide,
    overview:
      'Adelaide has festivals in autumn, wine regions close by and suburbs reached easily from the centre. Tell us whether you serve residents, producers or visitors with a programme in hand.',
    websites: [
      'Help people book between festival shows',
      'During the Fringe, a restaurant may need to state the last order, walk to the venue and table time. Visitors can then choose without a phone call.',
      demo.food,
    ],
    'mobile-apps': [
      'Keep a cellar door tasting on time',
      'An app for a Barossa or McLaren Vale winery can show group size, food needs and late arrivals. Staff need that before pouring the next tasting.',
      app.booking,
    ],
    'ai-automation': [
      'Tidy grape and bottling records',
      'A small producer may keep block, tank and batch notes in three places. A workflow can prepare one list and show where a number is missing.',
      ai.manufacturing,
    ],
    branding: [
      'A wine town with other work to do',
      'Bottles and vines won’t suit an Adelaide engineer or dentist. We look at the building, service and customer habit before choosing a local clue.',
      guides.logoBrief,
    ],
    seo: [
      'Treat Glenelg and the Hills differently',
      'Parking, weather and the type of home change between the beach and the Adelaide Hills. Use those facts if you work in both.',
      guides.locationPages,
    ],
  },
  {
    name: 'Gold Coast',
    inText: 'the Gold Coast',
    zones: brisbane,
    overview:
      'The Gold Coast has theme parks, surf clubs, high-rise apartments and residents who avoid all three in January. Tell us which customers you want and when.',
    websites: [
      'Ask about the building before the job',
      'A cleaner in Surfers Paradise may need lift times, parking and a key from reception. Put those questions in the form, not in three later messages.',
      demo.cleaning,
    ],
    'mobile-apps': [
      'Help holiday staff handle late arrivals',
      'An apartment manager can send access details, record a fault and mark the room ready. Remove the access code when the stay ends.',
      app.booking,
    ],
    'ai-automation': [
      'Answer visitors from approved facts',
      'Beach towels, parking and check-out times come up every day. A workflow can draft replies, while complaints and refunds go to the manager.',
      ai.hotels,
    ],
    branding: [
      'Go beyond gold',
      'A gold logo is the first thing many people try on the Gold Coast. Another colour, a clear name or a useful promise may be easier to spot.',
      guides.brandColours,
    ],
    seo: [
      'Mind the border at Tweed Heads',
      'In summer, New South Wales is an hour ahead of Queensland. If you serve both sides, name the local time on hours and bookings.',
      guides.holidayHours,
    ],
  },
  {
    name: 'Canberra',
    zones: sydney,
    overview:
      'Canberra customers may work in government, study or live just across the border in New South Wales. Tell us who approves the work and which rules they mention first.',
    websites: [
      'Make a supplier easy to assess',
      'A department buyer may want an ABN, insurance, accessibility details and one contact. Put them on one page, with documents that open properly on any computer.',
      demo.consultants,
    ],
    'mobile-apps': [
      'Agree security needs before drawing screens',
      'If staff will use the app on managed phones, ask about accounts, storage and support at the start. Those answers may change the whole design.',
      app.training,
    ],
    'ai-automation': [
      'Summarise reports with page references',
      'A workflow can shorten a public report and link each point to its page. A person must read the source before using it in advice or a decision.',
      guides.summaries,
    ],
    branding: [
      'Be formal without looking official',
      'A coat of arms or government-style layout can mislead people. We can make a Canberra consultancy look dependable while keeping it clearly private.',
      guides.stationery,
    ],
    seo: [
      'Include Queanbeyan when you really serve it',
      'It is close to Canberra but in New South Wales. Mention both where licences, travel or rules differ, and use suburb names such as Belconnen carefully.',
      guides.locationPages,
    ],
  },
  {
    name: 'Hobart',
    zones: hobart,
    overview:
      'Hobart has a working harbour, winter festivals and visitors heading for MONA or Bruny Island. Tell us which weeks are full and who still needs you in between.',
    websites: [
      'Show ferry and tasting times together',
      'A Bruny Island producer can lose a visitor who doesn’t know about the ferry. Put the sailing link, drive and last order beside the map.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Update a boat trip without losing guests',
      'When the weather changes, send each group its new time and meeting point. The app should show who has read it, so staff call only the rest.',
      guides.push,
    ],
    'ai-automation': [
      'Prepare cold-water supply orders',
      'Seafood and Antarctic suppliers may handle exact dates, sizes and transport needs. A workflow can list them and leave safety checks to trained staff.',
      ai.transport,
    ],
    branding: [
      'Dark art doesn’t suit everybody',
      'MONA has given Hobart a bold visual style. That may inspire a gallery, but a family builder can be distinctive without black walls and strange lettering.',
      guides.logoStyles,
    ],
    seo: [
      'Help visitors who have one weekend',
      'Someone planning Salamanca Market, MONA and a mountain walk needs hours and distance. A good page helps them see whether you fit into the same day.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Darwin',
    zones: darwin,
    overview:
      'Darwin plans around the wet and the dry, not four seasons. Tell us what closes, floods or becomes busy, and which communities you travel to.',
    websites: [
      'Show wet and dry season hours',
      'A Darwin tour or outdoor business may offer almost different services after November. Use one page with clear dates, access advice and what happens after heavy rain.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Keep a remote trip ready offline',
      'A team leaving for Arnhem Land may need permits, maps and contacts on the phone. Check that they open before anyone drives away.',
      guides.offline,
    ],
    'ai-automation': [
      'Prepare cyclone season checks',
      'A property firm can use a workflow to list which buildings still need photos or a contact. Staff follow official warnings and decide what happens next.',
      ai.property,
    ],
    branding: [
      'Leave the crocodile for people who sell one',
      'Crocodiles are hard to miss on Darwin souvenirs. For a clinic, accountant or builder, a crocodile may be remembered more than the service.',
      guides.logoStyles,
    ],
    seo: [
      'Tell Palmerston customers you cover them',
      'Darwin and Palmerston are close but have different local searches. State call-out times for each and say whether rural blocks need a separate visit.',
      guides.trades,
    ],
  },
  {
    name: 'Geelong',
    zones: melbourne,
    overview:
      'Geelong has new suburbs, old industry and holiday towns along the coast. Tell us whether customers come from the city, the Bellarine or a train from Melbourne.',
    websites: [
      'Help Armstrong Creek owners finish the house',
      'New owners may compare fencing, blinds and paving at the same time. Show sizes, materials and what should be measured before asking for a visit.',
      demo.gardeners,
    ],
    'mobile-apps': [
      'Manage coast jobs before summer',
      'A trade working from Geelong to Torquay can group visits by road and property type. Let holiday-home owners approve photos from Melbourne.',
      app.field,
    ],
    'ai-automation': [
      'Bring old and new factory records together',
      'A manufacturer may have paper test sheets and modern orders. A workflow can match likely product numbers and send doubtful ones to an engineer.',
      ai.manufacturing,
    ],
    branding: [
      'Respect the woolshed, design for today',
      'Wool and industry shaped Geelong’s waterfront. If they are part of your story, use one real detail instead of filling the logo with old machinery.',
      guides.rebrand,
    ],
    seo: [
      'Don’t hide behind Melbourne',
      'Geelong customers often want a local firm that won’t cancel because of traffic. Show Geelong work, hours and suburbs first, then mention Melbourne if you travel.',
      guides.locationPages,
    ],
  },
  {
    name: 'Wollongong',
    zones: sydney,
    overview:
      'Wollongong sits between steep hills and the sea, with students, steelworkers and Sydney commuters. Tell us which group is likely to call and at what time.',
    websites: [
      'Ask about the driveway before sending a truck',
      'Some Illawarra homes have steep access, stairs or little parking. A photo upload helps a mover, roofer or landscaper bring the right equipment.',
      demo.roofers,
    ],
    'mobile-apps': [
      'Help trades around Port Kembla log checks',
      'A maintenance app can record the permit, photo and person at each step. Let the site’s own safety rules decide the order.',
      app.field,
    ],
    'ai-automation': [
      'Put student housing messages in order',
      'At the start of term, repairs, keys and room questions arrive together. A workflow can group them by property and flag anything that sounds unsafe.',
      ai.property,
    ],
    branding: [
      'Don’t choose between steel and surf',
      'Wollongong can be both, and your business may be neither. We look for a mark that suits a workshop, a phone and a windy beachfront sign.',
      guides.brandColours,
    ],
    seo: [
      'Speak to customers south of Sydney',
      'People in Shellharbour or Kiama may prefer a Wollongong service to crossing Sydney. Show parking, travel days and whether you visit homes there.',
      guides.customerWords,
    ],
  },
  {
    name: 'Cairns',
    zones: brisbane,
    overview:
      'Cairns welcomes reef and rainforest visitors, but residents need services long after the boats return. Tell us which side of the business we should put first.',
    websites: [
      'Prepare guests for the reef before boarding',
      'Swimming ability, medical forms, stingers and seasickness affect a trip. Put clear guidance beside the booking and let trained staff answer personal health questions.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Keep boat and coach times together',
      'A tour from Port Douglas may have several pick-ups before it sails. An app should show each guest the correct point and any late change.',
      guides.push,
    ],
    'ai-automation': [
      'Handle multilingual tour enquiries carefully',
      'A workflow can suggest the language and collect the date, group and hotel. Use fluent review for safety facts, because a small error can matter.',
      ai.hotels,
    ],
    branding: [
      'Reef blue is already busy',
      'Turtles, palms and bright blue cover many Cairns shopfronts. Your crew, boat name or way of explaining the reef may offer a more personal idea.',
      guides.brandColours,
    ],
    seo: [
      'Give locals a page without a snorkel',
      'A Cairns resident searching for a plumber shouldn’t land on advice for tourists. Show wet season jobs, suburbs and real call-out hours instead.',
      guides.trades,
    ],
  },
  {
    name: 'New South Wales',
    region,
    zones: sydney,
    overview:
      'New South Wales has far more to it than Sydney. Tell us whether you serve Newcastle, the Riverina, the Snowy Mountains or towns along the coast.',
    websites: [
      'Show regional customers who will visit',
      'A company in Dubbo or Wagga Wagga may cover hundreds of kilometres. Name the next travel week and let customers send photos before you confirm.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Keep farm and field work running offline',
      'Coverage can disappear between inland towns. Save the job, access notes and form on the phone, with a clear sign when nothing has been sent.',
      guides.offline,
    ],
    'ai-automation': [
      'Sort jobs by region and season',
      'Snow, harvest and coastal holidays bring different requests. A workflow can add the place and likely team, then wait for a coordinator to confirm.',
      ai.construction,
    ],
    branding: [
      'A state-wide name shouldn’t look only like Sydney',
      'The Opera House means little to a customer in Broken Hill. Choose words and photos that fit the towns you want to serve.',
      guides.brandLocations,
    ],
    seo: [
      'Be clear about Newcastle, NSW',
      'There is a Newcastle in England too. Add NSW to titles and directions, and tell people if you cover Maitland and Lake Macquarie.',
      guides.locationPages,
    ],
  },
  {
    name: 'Queensland',
    region,
    zones: brisbane,
    overview:
      'Queensland runs from Brisbane’s suburbs to tropical towns and remote stations. Tell us how far north or west you go and what storms do to the plan.',
    websites: [
      'Prepare storm customers before they call',
      'Show how to take safe photos, protect the property and contact an insurer. Then ask Townsville or Sunshine Coast customers only for details your team needs.',
      demo.roofers,
    ],
    'mobile-apps': [
      'Keep station and farm records together',
      'A visit west of Longreach may include several assets and no signal. The app should let one worker finish every form before returning to town.',
      app.field,
    ],
    'ai-automation': [
      'Match sugar, fruit and freight records',
      'Growers may handle weights, bins and changing pick-ups in one day. A workflow can prepare a list and flag what doesn’t match.',
      ai.transport,
    ],
    branding: [
      'Maroon comes with a football team',
      'In Queensland, maroon can mean State of Origin before it means your firm. That may help a sports bar more than an accountant.',
      guides.brandColours,
    ],
    seo: [
      'Remember that Queensland keeps its clocks still',
      'It doesn’t use daylight saving, although New South Wales does. Put local time on events, webinars and phone hours if customers join from other states.',
      guides.holidayHours,
    ],
  },
  {
    name: 'South Australia',
    region,
    zones: adelaide,
    overview:
      'South Australia has Adelaide, wine country and long roads to places like Coober Pedy. Tell us whether you travel, ship or welcome visitors.',
    websites: [
      'Help visitors choose Kangaroo Island days',
      'Ferry times, car hire and distance decide what fits into a trip. Put them near the tour or room before asking for a booking.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Give remote travellers a reliable plan',
      'A guide near the Flinders Ranges can share maps, checks and contacts offline. Show the update date and what to do if someone is late.',
      guides.offline,
    ],
    'ai-automation': [
      'Compare seafood and wine orders',
      'Buyers may change sizes, dates and delivery papers by email. A workflow can prepare the latest version and ask the seller to approve it.',
      ai.retail,
    ],
    branding: [
      'Give Barossa and Port Lincoln different stories',
      'One may begin with soil and the other with a boat. A state-wide brand should leave room for both rather than showing only a wine glass.',
      guides.logoBrief,
    ],
    seo: [
      'Say how far regional customers must travel',
      'People in Whyalla and Mount Gambier may be many hours from Adelaide. Explain remote options, visit days and what needs an appointment.',
      guides.locationPages,
    ],
  },
  {
    name: 'Tasmania',
    region,
    zones: hobart,
    overview:
      'Tasmania is an island, so freight, ferries and flights matter before many jobs begin. Tell us whether you are based in the north, south or somewhere between.',
    websites: [
      'Show delivery across Bass Strait',
      'A Tasmanian maker should state sizes, freight time and fragile items before checkout. Customers in Melbourne may otherwise expect next-day delivery.',
      demo.joiners,
    ],
    'mobile-apps': [
      'Keep walkers informed off the network',
      'A Cradle Mountain guide can save the route, gear list and meeting point for offline use. The app doesn’t replace official weather or emergency advice.',
      guides.offline,
    ],
    'ai-automation': [
      'Help small producers fill mixed orders',
      'A workflow can combine cheese, whisky or berry orders and compare them with stock. Someone checks age rules, dates and anything unusual.',
      ai.retail,
    ],
    branding: [
      'Clean and green needs proof',
      'Many Tasmanian brands use both words. If that is your claim, show the farming, material or method that supports it, then keep the design plain.',
      guides.print,
    ],
    seo: [
      'Don’t let Hobart answer for Launceston',
      'Northern customers may be over two hours from Hobart. Give Launceston, Devonport and Burnie their own times, staff and directions if you work there.',
      guides.locationPages,
    ],
  },
  {
    name: 'Victoria',
    region,
    zones: melbourne,
    overview:
      'Victoria has Melbourne at its centre, but Ballarat, Bendigo and Gippsland keep their own diaries. Tell us which places you really want to grow in.',
    websites: [
      'Help Great Ocean Road visitors choose a stop',
      'Show how far you are from Lorne or Apollo Bay, where to park and when food ends. Drivers may only have time for two more places that day.',
      demo.juice,
    ],
    'mobile-apps': [
      'Keep volunteers ready for the season',
      'A regional club or event can use an app for shifts, training and changes. Make it useful to a volunteer who opens it only twice a year.',
      app.training,
    ],
    'ai-automation': [
      'Sort dairy and food supplier records',
      'A processor in Gippsland may receive dates, tests and batch numbers in many formats. A workflow can line them up for a trained person to approve.',
      ai.manufacturing,
    ],
    branding: [
      'Gold rush lettering has its limits',
      'It suits an old Ballarat shop more than a new clinic. Keep a historic clue if it is yours, and make sure the rest works on a phone.',
      guides.rebrand,
    ],
    seo: [
      'Avoid mixing Victoria with Victoria, Canada',
      'Use “Victoria, Australia” or the town and state when serving visitors from overseas. Local pages for Bendigo and Shepparton can then focus on local needs.',
      guides.customerWords,
    ],
  },
  {
    name: 'Western Australia',
    region,
    zones: perth,
    overview:
      'Western Australia covers about a third of the country. Tell us whether you serve Perth, the South West, Kalgoorlie or the far north, because each needs a different plan.',
    websites: [
      'Explain a visit to the Kimberley properly',
      'Broome access, road closures and the wet season can change a trip. Show dates and a contact who can answer before the customer books flights.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Track tools across a mining region',
      'A contractor can scan equipment in Karratha and see it again in Kalgoorlie. The record should show condition, person and date, with or without signal.',
      app.field,
    ],
    'ai-automation': [
      'Check shutdown lists before travel',
      'A maintenance shutdown may involve hundreds of tasks and parts. A workflow can compare lists and show gaps, while the site team confirms what is safe.',
      ai.construction,
    ],
    branding: [
      'Choose a mark that survives red dust',
      'Vehicles and workwear in the Pilbara don’t stay clean. A simple shape and strong colour contrast should remain readable at the end of a shift.',
      guides.brandColours,
    ],
    seo: [
      'Give Bunbury and Broome different pages',
      'They are more than 2,000 kilometres apart. Local access, season and travel information should make that obvious without a map.',
      guides.locationPages,
    ],
  },
  {
    name: 'Australian Capital Territory',
    region,
    inText: 'the Australian Capital Territory',
    zones: sydney,
    overview:
      'The Australian Capital Territory is mostly Canberra, with villages, reserves and close links to New South Wales. Tell us if your work crosses that border.',
    websites: [
      'State where your licence applies',
      'A builder or electrician may need to explain which side of the border they can work on. Check the rule, then put the plain answer beside the service area.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Help school and sport groups share changes',
      'A club using venues across the territory can show the field, coach and any closure in one place. Parents shouldn’t need three group chats.',
      guides.push,
    ],
    'ai-automation': [
      'Compare forms from two jurisdictions',
      'A company working in the ACT and NSW may use similar documents with different rules. A workflow can label them, but a qualified person should confirm the right one.',
      ai.legal,
    ],
    branding: [
      'Use ACT with its full name',
      'People outside Australia may read ACT as a verb or a school test. Spell out the name on international documents, then use the short form later.',
      guides.logoBrief,
    ],
    seo: [
      'Write for Tuggeranong as well as Civic',
      'Residents may choose a service by district and parking, not by the word Canberra. Show the visit details that change from one town centre to another.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Northern Territory',
    region,
    inText: 'the Northern Territory',
    zones: darwin,
    overview:
      'The Northern Territory runs from the tropical north to the desert around Alice Springs. Tell us which end you serve and how you reach smaller communities.',
    websites: [
      'Prepare Uluru visitors with respect',
      'A tour page should explain heat, park passes and cultural guidance from official or Traditional Owner sources. Don’t use photos of places where photography is restricted.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Make visits work in remote communities',
      'A health, repair or education team may need forms offline and in more than one language. Ask communities how the service should work before building it.',
      guides.offline,
    ],
    'ai-automation': [
      'Plan supplies before the road floods',
      'A workflow can compare stock with the next delivery and the approved wet season list. Someone with local knowledge makes the final order.',
      ai.transport,
    ],
    branding: [
      'Aboriginal art isn’t a background pattern',
      'Use it only through a clear agreement with the artist, with credit and permission. We can also build a strong Territory brand without it.',
      guides.logoBrief,
    ],
    seo: [
      'Separate Alice Springs from Darwin',
      'They are roughly 1,500 kilometres apart with very different weather. Give each its own access, season and service facts, or cover only the one you know.',
      guides.googleMaps,
    ],
  },
];
