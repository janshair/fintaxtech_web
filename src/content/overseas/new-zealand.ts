import { ai, app, demo, guides } from './links';
import type { PlaceCopy } from './place';

const zones = 'Pacific/Auckland';
const region = true as const;

export const newZealandPlaces: PlaceCopy[] = [
  {
    name: 'Christchurch',
    zones,
    overview:
      'Christchurch has rebuilt much of its centre, and new places sit beside old habits. Tell us whether customers know your present address or still remember the last one.',
    websites: [
      'Show where you are now',
      'After years of moves and rebuilding, old Christchurch addresses can still appear online. Put a current photo, parking and entrance beside the map.',
      demo.barbers,
    ],
    'mobile-apps': [
      'Keep building checks tied to the right place',
      'A contractor can record photos by floor, room and date. That helps the next person see what was checked without searching a camera roll.',
      app.field,
    ],
    'ai-automation': [
      'Organise property and repair files',
      'Older jobs can have reports from several engineers and owners. A workflow can arrange them by date and address, while a qualified person interprets them.',
      ai.property,
    ],
    branding: [
      'Move on without forgetting',
      'A Christchurch business may have a story about losing or rebuilding its home. Use it if it helps customers understand you, not because every brand needs a dramatic past.',
      guides.rebrand,
    ],
    seo: [
      'Fix old locations before writing new pages',
      'Check your address, hours and map pin first. Then explain how people reach you from Riccarton, Sumner or Rolleston.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Hamilton, New Zealand',
    zones,
    overview:
      'Hamilton serves the Waikato’s farms, students and families who have moved south from Auckland. Tell us which one you want to hear from first.',
    websites: [
      'Help farm buyers find the right counter',
      'A farmer coming into Hamilton wants the part, holding time and loading door. Put stock and pick-up details ahead of a long account form.',
      demo.cars,
    ],
    'mobile-apps': [
      'Keep big event visitors moving',
      'During Fieldays at Mystery Creek, a supplier may need appointments, stand maps and quick lead forms. Test them on a crowded mobile network.',
      app.booking,
    ],
    'ai-automation': [
      'Follow up show leads while they are fresh',
      'A workflow can sort notes and business cards after an event, remove duplicates and draft a reply. The person who met the customer checks it.',
      ai.agencies,
    ],
    branding: [
      'More than a cow on a green hill',
      'Dairy images are everywhere around the Waikato. If you repair pumps, show precision. If you teach children, show that instead.',
      guides.logoStyles,
    ],
    seo: [
      'Use Waikato in the title when it helps',
      'Hamilton is also a city in Canada and a town in Scotland. “Hamilton, Waikato” tells local people and search engines which one you mean.',
      guides.locationPages,
    ],
  },
  {
    name: 'Tauranga',
    zones,
    overview:
      'Tauranga has a busy port, beach suburbs and many people who have moved there recently. Tell us whether they need a local service, a building or a shipment.',
    websites: [
      'Help new residents choose a trade',
      'Someone new to Pāpāmoa may not know who to call. Show the team, finished work and a clear first visit without expecting local knowledge.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Prepare drivers for the port',
      'A transport app can show the container, time slot and gate before a truck leaves. Add delays once, so the office and customer see the same update.',
      app.field,
    ],
    'ai-automation': [
      'Compare kiwifruit and freight records',
      'During harvest, a workflow can match lots, weights and destinations. It should stop when a label is unclear, not guess.',
      ai.transport,
    ],
    branding: [
      'Give beach and business equal weight',
      'A Mount Maunganui café can feel relaxed. An export adviser in Tauranga needs another tone, even if both share the same view.',
      guides.brandColours,
    ],
    seo: [
      'Tell people which side of the bridge you serve',
      'Traffic between Tauranga and the Mount can change a call-out. Give time ranges and parking details for each side if they differ.',
      guides.trades,
    ],
  },
  {
    name: 'Dunedin',
    zones,
    overview:
      'Dunedin takes its name from Edinburgh and shares more than a few street names. Tell us how students, wildlife visitors and residents use your business during the year.',
    websites: [
      'Make student move-in week simpler',
      'A storage, cleaning or furniture firm can show delivery streets, room access and dates together. Parents may be arranging it all from another city.',
      demo.cleaning,
    ],
    'mobile-apps': [
      'Keep wildlife groups quiet and informed',
      'An Otago Peninsula guide can share arrival rules, clothing and meeting details before the tour. Guests then need fewer instructions near the animals.',
      app.booking,
    ],
    'ai-automation': [
      'Sort academic and research orders',
      'A supplier may receive the same lab request from a student, office and purchasing team. A workflow can group likely duplicates and ask staff before removing one.',
      guides.documents,
    ],
    branding: [
      'Scottish, but in a Dunedin way',
      'We are Scottish too, so we’d be careful with thistles and tartan. The city’s students, stone buildings and wild coast may tell a better story.',
      guides.logoStyles,
    ],
    seo: [
      'Tell students and families different things',
      'A student searches near the campus, often late at night. A family in Mosgiel may need parking and a weekday visit. Give each a proper answer.',
      guides.customerWords,
    ],
  },
  {
    name: 'Palmerston North',
    zones,
    overview:
      'Palmerston North has a university, defence staff, freight and farm research nearby. Tell us which of them needs you and how the calendar changes when students leave.',
    websites: [
      'Help people arriving for a posting or course',
      'New residents may need storage, repairs and childcare before they arrive. Show what can be arranged online and who will meet them.',
      demo.cleaning,
    ],
    'mobile-apps': [
      'Track goods through a central hub',
      'A distributor can scan pallets as they arrive and leave for other parts of the North Island. Staff see a missing one before the next truck departs.',
      app.field,
    ],
    'ai-automation': [
      'Prepare research and trial records',
      'A farm supplier may receive results with different names for the same plot. A workflow can suggest matches, but the researcher should approve them.',
      guides.summaries,
    ],
    branding: [
      'Use “Palmy” with the right audience',
      'It can sound friendly on a local café and too casual on a national tender. We can keep one identity with a different line for each.',
      guides.stationery,
    ],
    seo: [
      'Don’t make people guess which Palmerston',
      'There is a Palmerston in Otago too. Use the full city name in directions and explain whether you cover Feilding or Levin.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Queenstown',
    zones,
    overview:
      'Queenstown fills for ski trips, summer adventures and weddings. Tell us which bookings you want more of and which season already stretches your staff.',
    websites: [
      'Let people change plans when weather changes',
      'A jump, flight or boat trip may be stopped by wind. Show who decides, when guests are told and how they can choose another time.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Keep rental gear from holding up the queue',
      'Guests can enter boot size and dates before reaching the shop. Staff check the fitting and safety settings, then hand over a prepared set.',
      app.booking,
    ],
    'ai-automation': [
      'Prepare a wedding plan from many emails',
      'Couples may be planning a Lake Wakatipu wedding from another country. A workflow can gather names, dates and transport, then show conflicts to the planner.',
      ai.hotels,
    ],
    branding: [
      'Quiet confidence beside an adventure town',
      'Bright arrows and jumping figures already shout from many shopfronts. A smaller mark and one good photograph can make a premium lodge easier to notice.',
      guides.logoStyles,
    ],
    seo: [
      'Give residents a way past tourist results',
      'Someone living in Frankton needs a dentist, plumber or childcare. Local hours, parking and reviews help more than views of the Remarkables.',
      guides.reviews,
    ],
  },
  {
    name: 'Northland',
    region,
    zones,
    overview:
      'Northland has summer visitors, long coastlines and small communities with their own local names. Tell us whether you serve Whangārei, the Bay of Islands or the Far North.',
    websites: [
      'Tell boat guests what to do in poor weather',
      'A Paihia operator should explain the forecast decision, refund choice and next sailing in plain words. Guests can check before driving to the wharf.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Reach homes after the signal fades',
      'A nurse or repair worker near Kaitaia needs the address, notes and form saved on the phone. Protect them and send updates once back in range.',
      guides.offline,
    ],
    'ai-automation': [
      'Handle holiday-home jobs from Auckland owners',
      'Owners may send repair notes, gate codes and photos in different messages. A workflow can gather them by property and remove access details after the job.',
      ai.property,
    ],
    branding: [
      'Give Waitangi more respect than a slogan',
      'It is a place of deep importance. If your business has a real connection, speak with the right people before using its name, image or language.',
      guides.logoBrief,
    ],
    seo: [
      'Use Whangārei with the correct macron',
      'Write the name correctly on the page, while accepting that many people search without the macron. Do the same with other Māori place names.',
      guides.customerWords,
    ],
  },
  {
    name: 'Waikato',
    region,
    inText: 'the Waikato',
    zones,
    overview:
      'The Waikato includes dairy country, film visitors, caves and a surf town. Tell us which part you know, because Raglan and Matamata don’t attract the same day out.',
    websites: [
      'Plan around Hobbiton and Waitomo visitors',
      'A café or hotel near either place can show tour times, parking and coach space. Make clear when you are a separate business.',
      demo.food,
    ],
    'mobile-apps': [
      'Record milking equipment checks',
      'A technician can store readings, photos and the next service by farm. The app should be quick enough to use before the herd returns.',
      app.field,
    ],
    'ai-automation': [
      'Prepare farm account records',
      'A workflow can match feed, vet and repair invoices with a supplier list. The farmer or accountant confirms where each belongs.',
      ai.accounting,
    ],
    branding: [
      'Avoid a hobbit in the logo',
      'Film names and characters have owners, even near the set. We can help visitors remember you with something that belongs to your own business.',
      guides.logoStyles,
    ],
    seo: [
      'Give Cambridge its New Zealand address',
      'Cambridge in the Waikato shares its name with a famous English city. Use the region, then describe horse, cycling or home services only if you offer them.',
      guides.locationPages,
    ],
  },
  {
    name: 'Bay of Plenty',
    region,
    inText: 'the Bay of Plenty',
    zones,
    overview:
      'The Bay of Plenty has kiwifruit, a major port, beaches and Rotorua’s hot springs. Tell us which one keeps your team busy, and in which month.',
    websites: [
      'Prepare geothermal visitors before they arrive',
      'A Rotorua operator can explain smell, heat, footwear and access without spoiling the visit. Keep safety advice beside the ticket.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Organise picking teams by orchard',
      'A Te Puke contractor can send the start time, block and weather change to each group. Offer the languages workers prefer.',
      guides.appLanguages,
    ],
    'ai-automation': [
      'Track fruit from bin to packhouse',
      'A workflow can compare bin numbers and weights from different records. Anything missing stays on a list for someone at the packhouse.',
      ai.manufacturing,
    ],
    branding: [
      'Kiwifruit isn’t your only option',
      'It is a good symbol for a grower, but weaker for a Whakatāne builder or Rotorua clinic. Start with the service people need.',
      guides.logoBrief,
    ],
    seo: [
      'Separate Rotorua and Whakatāne visitors',
      'They come for different sights and may never see each other’s town. Give distance, season and activity details that belong to one place.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Gisborne',
    region,
    zones,
    overview:
      'Gisborne, or Tairāwhiti, is known for early sunrises, wine and surf. Tell us how road closures and distance affect the way you deliver or welcome people.',
    websites: [
      'Update road and opening details quickly',
      'Storm damage can change routes into Gisborne. Let staff post one short notice across the site and point travellers to the official road page.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Plan coast visits with fewer return trips',
      'A service team travelling towards Ruatoria should check tools, access and forms before leaving. The app can also show nearby customers on the route.',
      app.field,
    ],
    'ai-automation': [
      'Compare forestry and freight records',
      'Loads, weights and destinations may come from several contractors. A workflow can put them in order and send odd entries to the office.',
      ai.transport,
    ],
    branding: [
      'Don’t depend on “first to see the sun”',
      'Many Gisborne businesses use the sunrise. Yours may stand out more through a family name, a grape variety or the way you work.',
      guides.logoStyles,
    ],
    seo: [
      'Use Gisborne and Tairāwhiti naturally',
      'Customers may use either name. Include both where it is respectful and useful, and don’t turn every sentence into a list of searches.',
      guides.customerWords,
    ],
  },
  {
    name: 'Hawke’s Bay',
    region,
    zones,
    overview:
      'Hawke’s Bay has orchards, wineries and Napier’s Art Deco streets. Tell us if you serve growers, visitors or families in Hastings and Havelock North.',
    websites: [
      'Help cyclists move between wineries',
      'Show distance, bike parking, food and closing time beside the map. A visitor on two wheels plans differently from one arriving by coach.',
      demo.food,
    ],
    'mobile-apps': [
      'Keep fruit picking teams up to date',
      'A grower can send block, start time and rain changes to seasonal staff. Test the wording with workers who speak different languages.',
      guides.push,
    ],
    'ai-automation': [
      'Prepare export fruit documents',
      'A workflow can check lots, labels and destinations against the order. A trained person confirms every food and border requirement.',
      ai.transport,
    ],
    branding: [
      'Art Deco needs more than thin gold lines',
      'Napier’s buildings make the style popular, and copies can look alike. We choose one shape with care and keep the name readable.',
      guides.logoStyles,
    ],
    seo: [
      'Give Napier and Hastings separate directions',
      'They are close enough to combine on a map but not in a customer’s day. Name the entrance, parking and hours for each branch.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Taranaki',
    region,
    zones,
    overview:
      'Taranaki has dairy farms, energy firms and surf roads around the mountain. Tell us whether your work follows the coast, the road inland or New Plymouth’s calendar.',
    websites: [
      'Show engineers what you can handle',
      'A New Plymouth supplier should list machinery, certificates and maximum sizes. Technical buyers can rule you in quickly and call with a better question.',
      demo.consultants,
    ],
    'mobile-apps': [
      'Follow jobs around the mountain',
      'A crew can see visits in Ōpunake and Stratford in a sensible order. Let the office move jobs when weather affects one side.',
      app.field,
    ],
    'ai-automation': [
      'Find dates in energy project papers',
      'Contracts, inspections and permits may contain different deadlines. A workflow can list each date with its page for the project manager to check.',
      guides.documents,
    ],
    branding: [
      'Ask before using the maunga',
      'Taranaki Maunga is an ancestor to local iwi and recognised as a legal person. If you want to show it, seek local guidance and consider whether another idea would do.',
      guides.logoBrief,
    ],
    seo: [
      'Write for surfers and residents separately',
      'Someone searching for Surf Highway breaks needs conditions and parking. A New Plymouth household needs a trade that answers. Keep each page useful to one of them.',
      guides.customerWords,
    ],
  },
  {
    name: 'Manawatū-Whanganui',
    region,
    zones,
    overview:
      'Manawatū-Whanganui includes a river, a university city and farms beneath the volcanoes. Tell us which towns see you as local and which need a planned visit.',
    websites: [
      'Help river travellers prepare',
      'A Whanganui canoe company should show days, kit, transport and river conditions. Explain what is included before asking for each person’s details.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Give rural contractors one daily plan',
      'Shearing, fencing and vet teams may change farms after rain. An app can update the stop, animals and gate notes without a chain of messages.',
      app.field,
    ],
    'ai-automation': [
      'Match rural orders with delivery days',
      'A workflow can group feed or fencing orders around Taihape and Marton. A dispatcher checks access and weight before setting the truck.',
      ai.transport,
    ],
    branding: [
      'Give a joined region a simple name',
      'The full regional name is long on a van. We can use the correct name in formal places and a clear business name everywhere else.',
      guides.brandLocations,
    ],
    seo: [
      'Use Whanganui’s correct spelling',
      'The city and region are now written with an h. Update old pages and business listings, while allowing for people who still search for the older form.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Tasman',
    region,
    zones,
    overview:
      'Tasman has orchards near Motueka, beaches at Abel Tasman and quiet Golden Bay beyond the hill. Tell us how visitors and suppliers reach you.',
    websites: [
      'Explain boats, tracks and last pick-ups',
      'An Abel Tasman trip can combine walking and a water taxi. Show the last return, tide advice and what guests must carry before they choose.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Keep Golden Bay trips worthwhile',
      'A repair firm crossing Tākaka Hill can group jobs before travelling. The app should save parts, photos and customer notes for the full day.',
      app.field,
    ],
    'ai-automation': [
      'Arrange hop and fruit deliveries',
      'Growers may send weights and changed collection times by text. A workflow can build a list and ask about any load without a clear farm.',
      ai.transport,
    ],
    branding: [
      'Keep turquoise for something important',
      'Clear water photographs already bring strong colour. A calm logo in one dark shade may work better beside them than more blue.',
      guides.brandColours,
    ],
    seo: [
      'Know the region from the national park',
      'Someone may search “Tasman” for the sea, park, district or glacier. Add Motueka, Richmond or Golden Bay when it helps the reader know where you are.',
      guides.locationPages,
    ],
  },
  {
    name: 'Nelson',
    region,
    zones,
    overview:
      'Nelson has artists, fishing firms and plenty of sunshine for visitors. Tell us whether people should visit your studio, book your team or order from elsewhere.',
    websites: [
      'Show makers how the work is made',
      'A jeweller, potter or furniture maker can show material, size and process beside the finished piece. Say when it is one of a kind.',
      demo.joiners,
    ],
    'mobile-apps': [
      'Keep port and fishing teams informed',
      'A supplier can send berth, order and collection changes to one crew. Make the latest message obvious and keep earlier ones in the record.',
      guides.push,
    ],
    'ai-automation': [
      'Prepare orders from several markets',
      'A maker may sell in person, online and through galleries. A workflow can compare the orders with one stock list and flag the last item.',
      ai.retail,
    ],
    branding: [
      'Let craft show in the details',
      'A rough paper texture isn’t enough to look handmade. We can use a tool mark, repeated shape or material that customers really touch.',
      guides.print,
    ],
    seo: [
      'Separate Nelson from other Nelsons',
      'England, Canada and other countries have a Nelson. Put New Zealand in the title or profile where visitors could mix them up.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Marlborough',
    region,
    zones,
    overview:
      'Marlborough makes wine, farms salmon and welcomes ferries at Picton. Tell us if you sell to visitors, growers or buyers who may never see the region.',
    websites: [
      'Give wine buyers the technical facts',
      'Trade buyers need vintage, volume, tasting notes and labels to download. Visitors need opening times. Put the two groups on different paths.',
      demo.consultants,
    ],
    'mobile-apps': [
      'Help Sounds customers without a road',
      'Deliveries in the Marlborough Sounds may go by boat. An app should record the jetty, tide or access note and the person receiving the goods.',
      app.field,
    ],
    'ai-automation': [
      'Compare harvest blocks and tanks',
      'A workflow can match grape weights with the planned tank and show a gap. The winemaker checks and decides what to do.',
      ai.manufacturing,
    ],
    branding: [
      'Stand out from the next sauvignon blanc',
      'White labels, vines and hills repeat along the shelf. We look at the bottle from a distance and choose one strong idea before adding detail.',
      guides.print,
    ],
    seo: [
      'Help ferry passengers who have an hour',
      'Someone waiting in Picton needs walking time, food hours and luggage space. A Blenheim resident needs different information, even from the same company.',
      guides.holidayHours,
    ],
  },
  {
    name: 'West Coast',
    region,
    inText: 'the West Coast of New Zealand',
    zones,
    overview:
      'The West Coast has rain, long roads and small towns such as Hokitika, Greymouth and Westport. Tell us which stretch you cover and how visitors should prepare.',
    websites: [
      'Tell drivers where the next service is',
      'A café, garage or motel can show fuel, food and phone coverage nearby. That helps someone decide whether to stop now or keep driving.',
      demo.cars,
    ],
    'mobile-apps': [
      'Save glacier trip details offline',
      'Guests near Franz Josef may need the time, clothing and weather plan without signal. Keep them on the phone and make the last update clear.',
      guides.offline,
    ],
    'ai-automation': [
      'Watch stock when the road closes',
      'A small shop can use a workflow to compare what is left with the next confirmed delivery. A person decides what to order or limit.',
      ai.retail,
    ],
    branding: [
      'Pounamu needs knowledge and permission',
      'Greenstone has deep meaning for Ngāi Tahu. If you work with it, explain the source correctly. If not, don’t use it only to look local.',
      guides.logoBrief,
    ],
    seo: [
      'Say which West Coast you mean',
      'Many countries have one, so “West Coast” alone won’t do. Use New Zealand or a town such as Hokitika in titles, directions and business details.',
      guides.locationPages,
    ],
  },
  {
    name: 'Canterbury',
    region,
    zones,
    overview:
      'Canterbury has plains, ski fields and farms as well as Christchurch. Tell us how far from the city you work and what snow or harvest does to your diary.',
    websites: [
      'Help Tekapo guests on a clear night',
      'A tour or lodge should explain cloud, warm clothes and road conditions. Give people an easy way to change plans when the stars don’t appear.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Track irrigators across the plains',
      'A service team near Ashburton can record faults, parts and readings by machine. Keep the previous visit available when there is no signal.',
      app.field,
    ],
    'ai-automation': [
      'Prepare ski season staff records',
      'A workflow can check forms, dates and missing certificates before Methven gets busy. A manager reviews every person and makes the decision.',
      guides.documents,
    ],
    branding: [
      'Not to be confused with Kent',
      'Canterbury in England has the cathedral and the older tales. A New Zealand brand can lead with braided rivers, wide plains or its own work.',
      guides.logoStyles,
    ],
    seo: [
      'Give Timaru and Ashburton useful pages',
      'They aren’t suburbs of Christchurch. Say how often you visit, what can be done remotely and which rural customers you can reach.',
      guides.trades,
    ],
  },
  {
    name: 'Otago',
    region,
    zones,
    overview:
      'Otago includes Dunedin’s students, Queenstown’s visitors and Central Otago’s orchards. Tell us which season and landscape your customers have in mind.',
    websites: [
      'Prepare rail trail riders day by day',
      'A Central Otago host can show distance from the trail, bike storage and dinner time. Riders shouldn’t have to discover a five-kilometre detour after dark.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Warn growers before a frosty night',
      'An orchard near Cromwell can use an app to share sensor readings and tasks. Test alerts often, and never rely on one phone for a critical decision.',
      guides.push,
    ],
    'ai-automation': [
      'Match cherry orders with the harvest',
      'Weather can change size and pick-up dates quickly. A workflow can compare orders with available boxes and ask staff which customer to move.',
      ai.retail,
    ],
    branding: [
      'Use Central Otago’s colours with restraint',
      'Dry gold hills, old stone and dark sky make beautiful photographs. The logo can stay simple and let them do their work.',
      guides.brandColours,
    ],
    seo: [
      'Separate Wānaka from the coast',
      'A Wānaka visitor may care about snow and lake access. An Ōamaru visitor may want penguins or old streets. They need different pages.',
      guides.locationPages,
    ],
  },
  {
    name: 'Southland',
    region,
    zones,
    overview:
      'Southland has Invercargill, oysters, farms and the road to Fiordland. Tell us whether your customers live nearby or are passing on the way to Milford Sound.',
    websites: [
      'Help Te Anau visitors before the long drive',
      'Show fuel, food, road advice and meeting time in one place. Link to the official Milford Road status, because it can change quickly.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Support Stewart Island deliveries',
      'An order for Rakiura may move from truck to ferry or plane. An app can show each handover and who received it.',
      app.field,
    ],
    'ai-automation': [
      'Prepare oyster and seafood orders',
      'Demand can arrive before the season opens. A workflow can list size, date and delivery needs, while staff confirm stock and food safety.',
      ai.retail,
    ],
    branding: [
      'Straightforward can still be beautiful',
      'Southland firms may prefer plain words to a clever slogan. Good spacing, strong lettering and one useful sentence can look better than decoration.',
      guides.stationery,
    ],
    seo: [
      'Give Gore and Invercargill their real distance',
      'A one-hour drive matters when someone needs a repair today. Show travel days, urgent options and nearby towns for each.',
      guides.trades,
    ],
  },
];
