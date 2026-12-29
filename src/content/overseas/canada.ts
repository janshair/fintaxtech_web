import { ai, app, demo, guides } from './links';
import type { PlaceCopy } from './place';

const eastern = 'America/Toronto';
const atlantic = 'America/Halifax';
const alberta = 'America/Edmonton';
const pacific = 'America/Vancouver';
const saskatchewan = 'America/Regina';
const region = true as const;

export const canadaPlaces: PlaceCopy[] = [
  {
    name: 'Edmonton',
    zones: alberta,
    overview:
      'Edmonton has government offices, energy suppliers and festivals packed into a short summer. Tell us which of them brings customers to you and what a week at minus thirty does to your work.',
    websites: [
      'Put cold-weather help at the top',
      'When a furnace stops in an Edmonton January, nobody reads a company history. Show the emergency number, the areas covered tonight and what to do while waiting.',
      demo.plumbers,
    ],
    'mobile-apps': [
      'Send crews to the right side of the river',
      'The North Saskatchewan River and its bridges can shape an Edmonton route. An app can group jobs by side and let the office move one without calling every van.',
      app.field,
    ],
    'ai-automation': [
      'Prepare permit and inspection files',
      'A contractor may keep drawings, inspection notes and photos in separate inboxes. A workflow can gather them by address and list what is missing before the inspector arrives.',
      ai.construction,
    ],
    branding: [
      'Stand on your own, away from the oil derrick',
      'Energy shaped Edmonton, but a bakery or clinic doesn’t need to look like an oil supplier. We begin with who buys from you and what they notice first.',
      guides.logoStyles,
    ],
    seo: [
      'Reach Sherwood Park and St. Albert by name',
      'Both have their own residents and services close to Edmonton. Explain which jobs you take there and whether the visit costs more or takes longer.',
      guides.locationPages,
    ],
  },
  {
    name: 'Ottawa',
    zones: eastern,
    overview:
      'Ottawa works in English and French, with Gatineau across the river in Quebec. Tell us which language customers use and whether you serve both sides.',
    websites: [
      'Plan both languages before the first page',
      'Adding French later can break menus, buttons and forms. We leave space for both from the start, and ask a fluent speaker you trust to approve the wording.',
      guides.translate,
    ],
    'mobile-apps': [
      'Let each person keep their own language',
      'Two people in one Ottawa office may prefer different languages. Store the choice with the user, so alerts and receipts match it as well as the screens.',
      guides.appLanguages,
    ],
    'ai-automation': [
      'Compare bilingual documents side by side',
      'A workflow can point out where an English file has changed and its French version hasn’t. A qualified translator still decides what the new sentence should say.',
      guides.summaries,
    ],
    branding: [
      'Choose a name that works in both languages',
      'A clever English name can be awkward in French, or mean something else. Test it with speakers of both before paying for a sign or domain.',
      guides.logoBrief,
    ],
    seo: [
      'Give Gatineau searches a proper French page',
      'A French search deserves more than an English page with a translated title. Decide who will answer the phone in French before inviting the call.',
      guides.customerWords,
    ],
  },
  {
    name: 'Winnipeg',
    zones: 'America/Winnipeg',
    overview:
      'Winnipeg connects prairie farms, freight and a large city with serious winters. Tell us whether customers visit you, wait for a delivery or need someone at the house.',
    websites: [
      'Help customers choose a day before the freeze',
      'Eavestrough, driveway and furnace jobs all compete for autumn dates in Winnipeg. Show which month is nearly full, and keep emergency work separate.',
      demo.gardeners,
    ],
    'mobile-apps': [
      'Keep freight moving through the prairies',
      'A carrier can use an app to record trailer condition, pick-up and delay in one place. The next driver sees the note before leaving the yard.',
      app.field,
    ],
    'ai-automation': [
      'Match loads, receipts and customs papers',
      'Goods crossing south to the United States can have several documents with the same reference. A workflow can compare them and send differences to your customs contact.',
      ai.transport,
    ],
    branding: [
      'Make it readable through frosted glass',
      'A Winnipeg shop sign may be viewed through ice for months. Plain shapes and strong contrast can work better than fine lines or pale blue.',
      guides.brandColours,
    ],
    seo: [
      'Show parking and access around the seasons',
      'People heading for The Forks or the Exchange District need different directions in January and July. Keep those facts beside your hours.',
      guides.holidayHours,
    ],
  },
  {
    name: 'Hamilton, Canada',
    zones: eastern,
    overview:
      'Hamilton has steelmaking, healthcare and neighbourhoods above and below the escarpment. Tell us whether your customers are on the Mountain, downtown or across Burlington Bay.',
    websites: [
      'Ask if the job is on the Mountain',
      'Local people use “the Mountain” for the part of Hamilton above the escarpment. If travel, parking or timing changes there, say so in the words they use.',
      demo.roofers,
    ],
    'mobile-apps': [
      'Support healthcare suppliers without storing too much',
      'A delivery app for a Hamilton clinic can record the item, department and signature. It should avoid patient details unless there is a clear reason and proper protection.',
      app.field,
    ],
    'ai-automation': [
      'Find a part in years of factory notes',
      'A metal shop may have old drawings with names only two people understand. A workflow can suggest matches and leave the final check to someone who knows the part.',
      ai.manufacturing,
    ],
    branding: [
      'Use steel only when it means something',
      'Steel textures can suit a fabricator near the harbour. They tell people very little about a café on Locke Street or an accountant in Ancaster.',
      guides.logoStyles,
    ],
    seo: [
      'Tell Google which Hamilton you mean',
      'New Zealand, Scotland and Bermuda have Hamiltons as well. Use “Hamilton, Ontario” in your address, page title and directions where confusion could cost a call.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Halifax',
    zones: atlantic,
    overview:
      'Halifax has a naval port, several universities and visitors arriving by cruise ship. Tell us which group you want on the website and which ones only need directions.',
    websites: [
      'Make a two-hour cruise visit possible',
      'A passenger may have one afternoon in Halifax. Show the walk from the port, how long the visit takes and the last time you can serve them.',
      demo.food,
    ],
    'mobile-apps': [
      'Help students move in and out',
      'Storage, moving and cleaning firms can use an app to book one narrow time each. Let the student change the address when a room is confirmed late.',
      app.booking,
    ],
    'ai-automation': [
      'Follow a marine order through each supplier',
      'A ship repair job can include parts from several companies. A workflow can keep the vessel, part and due date together and ask staff about any mismatch.',
      ai.transport,
    ],
    branding: [
      'Look local without another anchor',
      'Anchors, lighthouses and schooners are all taken in Halifax. A story about your building, craft or first customer may be easier to own.',
      guides.logoStyles,
    ],
    seo: [
      'Avoid confusion with Halifax in Yorkshire',
      'A searcher may see results for the English town or the bank. Add Nova Scotia where it helps, and give Dartmouth and Bedford customers their own practical details.',
      guides.locationPages,
    ],
  },
  {
    name: 'Mississauga',
    zones: eastern,
    overview:
      'Mississauga is a large city in its own right, with an airport, warehouses and residents from around the world. Tell us who you serve before Toronto enters the conversation.',
    websites: [
      'Say Mississauga first and Toronto second',
      'Customers near Square One don’t want to search a Toronto page for local hours. Show parking, languages spoken by staff and the right address immediately.',
      demo.accountants,
    ],
    'mobile-apps': [
      'Time airport collections more clearly',
      'A parking, freight or courier app near Pearson needs a terminal, flight and changed time. Keep the last confirmed instruction on screen.',
      guides.push,
    ],
    'ai-automation': [
      'Sort warehouse requests by urgency',
      'A distributor may receive a routine stock question beside a missed flight shipment. A workflow can separate them, while staff approve any promise to the customer.',
      ai.transport,
    ],
    branding: [
      'Work well in several languages',
      'A short name with simple sounds can help in a city where families speak many languages. We test how people read and say it before drawing the logo.',
      guides.logoBrief,
    ],
    seo: [
      'Give Port Credit and Meadowvale their own facts',
      'One may bring visitors to the lakefront and the other office workers. Describe the journey and service for each instead of calling both the Toronto area.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Kelowna',
    zones: pacific,
    overview:
      'Kelowna fills with lake and wine visitors in summer, then turns towards skiing. Tell us whether you serve them, the orchards or residents who stay all year.',
    websites: [
      'Help winery guests plan a safe afternoon',
      'Show tasting length, food, group size and transport on the same page. Visitors can then plan three stops around Okanagan Lake without calling each one.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Change bookings when smoke or weather arrives',
      'A boat or bike company needs a clear way to move many guests. Send the reason and choices together, and let staff handle unusual requests.',
      app.booking,
    ],
    'ai-automation': [
      'Prepare orchard and cellar records',
      'Fruit weights, tank notes and labels can sit in separate files. A workflow can place them in one draft and flag dates that don’t agree.',
      ai.manufacturing,
    ],
    branding: [
      'Get noticed among hundreds of wine labels',
      'Mountains and vines won’t set an Okanagan bottle apart. Shape, paper and one memorable story may work better from two metres away.',
      guides.print,
    ],
    seo: [
      'Separate July visitors from November locals',
      'A Kelowna plumber and beach rental shop have different high seasons. Publish each page before the questions begin and keep temporary hours current.',
      guides.holidayHours,
    ],
  },
  {
    name: 'Saskatoon',
    zones: saskatchewan,
    overview:
      'Saskatoon serves farms, mines, university staff and the towns around it. Tell us whether people travel in for you or your team travels out.',
    websites: [
      'Let farm customers check before driving in',
      'Someone may drive for two hours to pick up a part. Show whether it is on the shelf, how long you will hold it and which door to use.',
      demo.cars,
    ],
    'mobile-apps': [
      'Record mine-site training before travel',
      'A supplier visiting a potash mine may need proof of safety training. An app can show which certificate is missing before the crew leaves Saskatoon.',
      app.training,
    ],
    'ai-automation': [
      'Compare seed and parts orders at busy times',
      'A workflow can match email orders with product codes and show unusual quantities. In spring, that gives counter staff fewer things to check by hand.',
      ai.retail,
    ],
    branding: [
      'Bridge city, but not another bridge',
      'Saskatoon’s bridges are an easy symbol. Before using one, ask whether customers would connect it with your business or with the city council.',
      guides.logoStyles,
    ],
    seo: [
      'Say when rural customers can visit',
      'People from Humboldt or Rosthern may combine several errands in one trip. Clear parking, Saturday hours and expected waiting time can bring them to you.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Regina',
    zones: saskatchewan,
    overview:
      'Regina has provincial offices, farm businesses and a football team that can fill the city. Tell us whether your buyers are departments, producers or households.',
    websites: [
      'Give public buyers a clean company summary',
      'A small Regina supplier may be compared through a formal process. Put the legal name, services, contacts and policies together, with a page buyers can save.',
      demo.consultants,
    ],
    'mobile-apps': [
      'Plan for a crowd on game day',
      'If you sell food or parking near Mosaic Stadium, test the app under heavy use. Offer a paper or staff route too, in case the mobile network struggles.',
      app.loyalty,
    ],
    'ai-automation': [
      'Track changes in public documents',
      'A workflow can compare two versions of a tender and list new dates or requirements. The person preparing the bid still reads the official notice.',
      guides.documents,
    ],
    branding: [
      'Support the team without becoming it',
      'Green and white are hard to separate from the Roughriders. If you use them, the name and shape should make clear that you are a different organisation.',
      guides.brandColours,
    ],
    seo: [
      'Help Moose Jaw customers decide',
      'Moose Jaw is close enough for some appointments and too far for others. Say what can be finished in one visit, and when you travel there.',
      guides.locationPages,
    ],
  },
  {
    name: 'Alberta',
    region,
    zones: alberta,
    overview:
      'Alberta businesses may work in Calgary, Edmonton, Fort McMurray or mountain towns. Tell us which places are normal for you and which need a planned trip.',
    websites: [
      'Show industrial buyers where you can mobilise',
      'A supplier in Red Deer or Grande Prairie should list equipment, certificates and travel areas. Buyers can then check a real capability before calling.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Keep remote site checks complete',
      'Crews may lose signal on the way to Fort McMurray or a well site. Forms should save on the device and show clearly if a photo is still waiting.',
      guides.offline,
    ],
    'ai-automation': [
      'Compare safety records with the site list',
      'A workflow can match names and certificate dates with the people due on site. A supervisor checks the result, because access is a safety decision.',
      ai.construction,
    ],
    branding: [
      'Don’t choose between a hat and a derrick',
      'Western wear and energy are only two sides of Alberta. We look at your present customers, which may lead to something neither symbol can say.',
      guides.logoBrief,
    ],
    seo: [
      'Treat Banff and Lethbridge as different markets',
      'A Banff visitor needs access and seasonal hours. A Lethbridge resident needs a dependable local service. Their pages should have little in common.',
      guides.locationPages,
    ],
  },
  {
    name: 'British Columbia',
    region,
    zones: pacific,
    overview:
      'British Columbia has islands, mountain passes and a crowded southwest corner. Tell us whether you serve Vancouver Island, the Interior, the north or only the Lower Mainland.',
    websites: [
      'Show which jobs need a ferry',
      'A Victoria customer may not know that a mainland team has to book a sailing. Explain the travel day, minimum work and storm plan before taking the request.',
      demo.kitchens,
    ],
    'mobile-apps': [
      'Help crews when the road closes',
      'A slide, fire or snowfall can close a route in British Columbia. An app can move affected jobs and keep each customer’s latest choice together.',
      guides.push,
    ],
    'ai-automation': [
      'Prepare forestry and export records',
      'Species, sizes and load numbers may appear in different systems. A workflow can bring them into one draft and mark anything that must be checked at the yard.',
      ai.transport,
    ],
    branding: [
      'Use Indigenous art only with the artist',
      'Northwest Coast forms are not general decoration. If they belong in your project, work with the right artist and agree how the design may be used.',
      guides.logoBrief,
    ],
    seo: [
      'Give Victoria, Prince George and Kamloops room',
      'These cities have different weather, travel and nearby towns. Build a page only when you can explain how your service works there.',
      guides.customerWords,
    ],
  },
  {
    name: 'Manitoba',
    region,
    zones: 'America/Winnipeg',
    overview:
      'Manitoba has most of its people around Winnipeg and important customers a very long way north. Tell us which journeys are by road, rail or plane.',
    websites: [
      'Prepare polar bear visitors for Churchill',
      'A tour page should explain flights, clothing, room sharing and weather delays before payment. Visitors need those facts months before the bears.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Send northern crews with everything saved',
      'A technician flying to Thompson can’t return for a missing form. Download the job, parts list and safety notes before leaving, then check them off.',
      guides.offline,
    ],
    'ai-automation': [
      'Check grain records from several farms',
      'An office in Brandon may receive tickets in different formats. A workflow can read weights and dates, then list anything that doesn’t match the contract.',
      ai.accounting,
    ],
    branding: [
      'Leave the bear to Churchill',
      'A polar bear makes sense for a northern tour. For a Steinbach manufacturer, it may win attention for the wrong reason.',
      guides.logoStyles,
    ],
    seo: [
      'Describe service outside the Perimeter Highway',
      'Rural customers want to know if you really leave Winnipeg. Name the days for Selkirk, Brandon or Gimli and mention any travel limit.',
      guides.trades,
    ],
  },
  {
    name: 'New Brunswick',
    region,
    zones: 'America/Moncton',
    overview:
      'New Brunswick is officially bilingual, and customers may switch languages in one conversation. Tell us how your team works in Moncton, Saint John or Fredericton.',
    websites: [
      'Write English and French with equal care',
      'French shouldn’t lead to an unfinished page or an English form. We plan matching journeys and ask a local French speaker to check the words.',
      guides.translate,
    ],
    'mobile-apps': [
      'Tell Bay of Fundy visitors when to arrive',
      'Tides change what people can see and where they can walk. An app should show the day’s local times and the official safety advice before the ticket.',
      guides.push,
    ],
    'ai-automation': [
      'Send each message to the right language queue',
      'A workflow can suggest whether an enquiry is in English or French and pass it on. Staff check names, mixed messages and the final reply.',
      guides.aiReceptionist,
    ],
    branding: [
      'Avoid treating Acadian culture as decoration',
      'The Acadian star and colours carry meaning. If they are part of your history, involve people from the community in deciding how they appear.',
      guides.brandColours,
    ],
    seo: [
      'Know Saint John from St. John’s',
      'Saint John is in New Brunswick and St. John’s is in Newfoundland. Use the province, address and correct spelling, so a customer doesn’t book in the wrong one.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Newfoundland and Labrador',
    region,
    zones: 'America/St_Johns',
    overview:
      'Newfoundland and Labrador has its own time zone, scattered communities and strong visitor seasons. Tell us whether you serve the island, Labrador or both.',
    websites: [
      'Help visitors understand the distance',
      'St. John’s to Gros Morne is a full day by road. Tour and room pages should show realistic travel and ferry advice before someone books both for one afternoon.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Display the extra half hour',
      'Newfoundland is thirty minutes ahead of the Maritimes, while most of Labrador isn’t. An app should name the local time on every appointment.',
      app.booking,
    ],
    'ai-automation': [
      'Prepare fishery and shipping details',
      'A processor may gather boat, species and weight information from several places. A workflow can build a draft and ask about any missing number.',
      ai.manufacturing,
    ],
    branding: [
      'Use more than jellybean colours',
      'The bright row houses of St. John’s are loved and often copied. A business in Corner Brook or Gander may have a better colour story nearby.',
      guides.brandColours,
    ],
    seo: [
      'Answer iceberg and whale questions honestly',
      'Sightings change by month, ice and weather. Explain the usual season, avoid promises and point visitors to current local information.',
      guides.customerWords,
    ],
  },
  {
    name: 'Nova Scotia',
    region,
    zones: atlantic,
    overview:
      'Nova Scotia has Halifax, Cape Breton, fishing towns and vineyards. Tell us which ones you serve and what stays open after the summer visitors leave.',
    websites: [
      'Help Cabot Trail visitors make the next stop',
      'A café or inn in Cape Breton can show distance, fuel, parking and kitchen hours. Drivers may not have good signal when they need to decide.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Take seafood orders after the catch',
      'A Lunenburg supplier can open an order list when the quantity is known. Customers should see the pick-up window and any change before travelling.',
      app.loyalty,
    ],
    'ai-automation': [
      'Prepare group stays around the province',
      'A tour operator may need rooms, meals and coach times from many owners. A workflow can combine confirmed details and list the ones still waiting.',
      ai.hotels,
    ],
    branding: [
      'Tartan needs a real connection',
      'Scottish history is visible across Nova Scotia, but tartan on every label can feel borrowed. If it is yours, tell the story. If not, choose another pattern.',
      guides.logoStyles,
    ],
    seo: [
      'Give Sydney its province',
      'Sydney, Nova Scotia, is easily lost beside Sydney, Australia. Put the province in the title, address and first paragraph if you serve customers there.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Ontario',
    region,
    zones: eastern,
    overview:
      'Ontario stretches from Windsor to communities reached only by air. Tell us whether you work around the Great Lakes, in cottage country or in the far north.',
    websites: [
      'Help cottage owners before the long weekend',
      'A Muskoka contractor should ask for the lake, dock access and road condition. Owners in Toronto can then send useful photos before booking.',
      demo.joiners,
    ],
    'mobile-apps': [
      'Keep suppliers moving across the border',
      'A driver between Windsor and Detroit needs the correct dock, papers and contact. An app can hold them together and record a delay when it happens.',
      app.field,
    ],
    'ai-automation': [
      'Compare factory orders with changed schedules',
      'Manufacturers in Kitchener, London or Windsor may receive several versions of the same request. A workflow can highlight changes for a planner to approve.',
      ai.manufacturing,
    ],
    branding: [
      'Give branches one identity from Kingston to Sudbury',
      'Different signs and email styles can make one company look like four. Agree the fixed parts, then allow a clear local line for each branch.',
      guides.brandLocations,
    ],
    seo: [
      'Don’t send London customers overseas',
      'London, Ontario, shares its name with a rather larger place. Add the province in titles and directions, and do the same for Cambridge or Windsor.',
      guides.locationPages,
    ],
  },
  {
    name: 'Prince Edward Island',
    region,
    zones: atlantic,
    overview:
      'Prince Edward Island is small, but its summer, winter and shoulder seasons feel like different places. Tell us what you sell in each and which visitors return.',
    websites: [
      'Tell Anne fans what is open',
      'Many people come to Cavendish because of Anne of Green Gables. Show dates, distance and family details clearly, without suggesting an official link you don’t have.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Help visitors order for the cottage',
      'A food shop near Charlottetown can take the order before the family arrives. Ask for the collection day and cottage area, not a long customer profile.',
      app.loyalty,
    ],
    'ai-automation': [
      'Track potato lots and buyer requests',
      'A farm or packer can match varieties, weights and dates from several emails. A workflow points out a mismatch, and a person checks the record.',
      ai.transport,
    ],
    branding: [
      'Red soil, white sand, new idea',
      'The island’s colours are distinctive, so many businesses use them. Try them in the photographs and let the name or symbol say something else.',
      guides.brandColours,
    ],
    seo: [
      'Write “PEI” and the full name',
      'Residents often say PEI, while visitors may search for Prince Edward Island. Use both naturally on the page and in directions, without repeating every sentence.',
      guides.customerWords,
    ],
  },
  {
    name: 'Quebec',
    region,
    zones: eastern,
    overview:
      'Quebec customers usually expect French first, and language rules may apply to your business. Tell us who will write, approve and answer in French before design begins.',
    websites: [
      'Begin with French, not a translated afterthought',
      'A Montréal or Québec City business may need the French version ready before anything else. We build the structure, and a qualified local writer should approve the language.',
      guides.translate,
    ],
    'mobile-apps': [
      'Check every message in French',
      'Buttons are only part of the job. Errors, receipts, emails and store descriptions need French too, and some will need more space than their English versions.',
      guides.appLanguages,
    ],
    'ai-automation': [
      'Keep people in charge of French replies',
      'A workflow can sort messages and prepare a French draft from approved facts. Someone fluent must check tone, meaning and anything with legal weight.',
      guides.aiFirst,
    ],
    branding: [
      'Test the name with Quebec speakers first',
      'A name that works in France may still sound strange in Quebec. Ask local customers, and get advice on signs and trademarks before ordering them.',
      guides.logoBrief,
    ],
    seo: [
      'Research the words people use in Quebec',
      'Don’t copy a keyword list from France. Listen to local customers, check spelling and write separate French content for Montréal, Laval or Québec City where needed.',
      guides.customerWords,
    ],
  },
  {
    name: 'Saskatchewan',
    region,
    zones: saskatchewan,
    overview:
      'Saskatchewan has large farms, mines and small towns with long roads between them. Tell us where you travel and what a customer should do when you aren’t near.',
    websites: [
      'Offer remote help before a long drive',
      'A machinery dealer can ask for the model, fault and a short video. Some problems can be solved from Swift Current without sending a van to the field.',
      demo.cars,
    ],
    'mobile-apps': [
      'Keep a field record after dark',
      'Large text, a low-light screen and few steps can help during harvest. Save each record offline and make edits easy to see the next morning.',
      app.field,
    ],
    'ai-automation': [
      'Turn spray and seed notes into a clean list',
      'A workflow can read the field, product and date from messages. The grower or qualified adviser must confirm the record before relying on it.',
      guides.documents,
    ],
    branding: [
      'Wheat is only one part of the story',
      'Yellow fields and grain elevators are common in Saskatchewan logos. A clear drawing of your tool, name or finished product may be less expected.',
      guides.logoStyles,
    ],
    seo: [
      'Use towns, distances and road days',
      'Customers in Yorkton and Prince Albert need to know if “province-wide” is true. Give days and minimum work where you have them.',
      guides.locationPages,
    ],
  },
  {
    name: 'Northwest Territories',
    region,
    inText: 'the Northwest Territories',
    zones: 'America/Yellowknife',
    overview:
      'In the Northwest Territories, travel, freight and internet access can decide the project. Tell us which communities you serve and what happens when a flight is delayed.',
    websites: [
      'Prepare aurora guests for real cold',
      'A Yellowknife tour should explain clothing, pick-up, waiting time and what happens under cloud. Clear facts matter more than another green sky photo.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Download first, travel second',
      'A worker visiting Inuvik or a fly-in community may have little data. The app should show that every file is ready before they leave.',
      guides.offline,
    ],
    'ai-automation': [
      'Track ice-road and air freight',
      'One supply order may depend on several carriers and a short road season. A workflow can compare the needed date with the latest confirmed movement.',
      ai.transport,
    ],
    branding: [
      'Ask communities about names and symbols',
      'The territories have many Indigenous languages and nations. If a word or design comes from one of them, involve the right people and credit it properly.',
      guides.logoBrief,
    ],
    seo: [
      'Tell southern customers what “nearby” means',
      'Yellowknife can look close to other places on a phone map. Explain roads, flights and seasons so visitors and buyers ask realistic questions.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Nunavut',
    region,
    zones: [
      ['Iqaluit', 'America/Iqaluit'],
      ['Rankin Inlet', 'America/Rankin_Inlet'],
    ],
    overview:
      'No roads connect Nunavut’s communities to each other or to the rest of Canada. Tell us which ones you serve, in what languages and how goods arrive.',
    websites: [
      'Keep the page light on slow connections',
      'Internet access can be costly or slow in Nunavut communities. We use small images, short pages and forms that don’t lose everything when the connection drops.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Test Inuktitut on the real screens',
      'Inuktut may be written in syllabics or Roman letters. Ask local speakers which form users need, then test names, keyboards and messages with them.',
      guides.appLanguages,
    ],
    'ai-automation': [
      'Plan early for sealift orders',
      'A missed item may have to wait or travel by air. A workflow can compare the list with approved quantities and flag missing sizes before the cut-off.',
      ai.transport,
    ],
    branding: [
      'Don’t borrow an inuksuk',
      'It has cultural meaning and is used far beyond the people it belongs to. Work with Inuit artists or advisers if your organisation has a proper reason to include it.',
      guides.logoBrief,
    ],
    seo: [
      'Give each community accurate access details',
      'Hours in Iqaluit don’t explain a visit to Cambridge Bay. Name the community, contact method and travel limits rather than promising “all Nunavut”.',
      guides.businessProfile,
    ],
  },
  {
    name: 'Yukon',
    region,
    zones: 'America/Whitehorse',
    overview:
      'Yukon has summer road trips, winter tours and work far from Whitehorse. Tell us which season you need help with and how people can contact you on the road.',
    websites: [
      'Help Alaska Highway drivers plan the stop',
      'Show fuel, food, repairs, campsite spaces and closing time in one place. Someone driving to Dawson City may save the page before losing signal.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Make a remote trip log worth using',
      'A guide or geologist can record the route, equipment and return time offline. Decide who receives an alert and what they should do before launch.',
      guides.offline,
    ],
    'ai-automation': [
      'Sort tour questions months ahead',
      'Winter and summer visitors ask about clothing, dates and transport. A workflow can draft answers from your current guide and leave exceptions to staff.',
      ai.hotels,
    ],
    branding: [
      'Move past the gold rush',
      'Old lettering and gold pans suit a museum or saloon. A Whitehorse clinic, builder or software firm can look northern without dressing up.',
      guides.rebrand,
    ],
    seo: [
      'Separate Yukon facts from Alaska facts',
      'Travellers often plan both on one route. Say Canada, show the local time and explain border or road details with a link to an official source.',
      guides.customerWords,
    ],
  },
];
