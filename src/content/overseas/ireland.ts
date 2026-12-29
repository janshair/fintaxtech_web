import { ai, app, demo, guides } from './links';
import type { PlaceCopy } from './place';

const zones = 'Europe/Dublin';
const county = (name: string) => ({ name, inText: `County ${name}`, region: true as const, zones });

export const irelandPlaces: PlaceCopy[] = [
  {
    name: 'Galway',
    zones,
    overview:
      'Galway can mean a busy festival city or a county that reaches out to Clifden and the Aran Islands. Tell us which one you serve, and what July does to your bookings.',
    websites: [
      'Get ready for race week and the arts festival',
      'A Galway guest house or restaurant may fill in July and be quiet in February. Show live opening times, group limits and cancellation terms clearly, so staff aren’t answering the same question at the busiest point of the year.',
      demo.food,
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Help visitors out west with no signal',
      'A tour from Galway into Connemara soon leaves good coverage behind. Save the route, stops and pick-up point on the phone, and let the driver send one message to the whole group when plans change.',
      guides.offline,
      app.booking,
    ],
    'ai-automation': [
      'Tidy up ferry, tour and room requests',
      'A visitor may ask about a room, an island ferry and a bike in one email. A workflow can split the request into parts and draft a reply, while your team confirms sailings and availability.',
      ai.hotels,
    ],
    branding: [
      'Use Irish with confidence',
      'Irish is an everyday language in parts of County Galway. If it appears in your name or signs, we give it proper space and correct accents, not a small line under the English.',
      guides.logoStyles,
    ],
    seo: [
      'Separate Salthill from Connemara',
      'People booking a weekend in Salthill and people walking near Letterfrack need different pages. Say where you are, how long it takes to reach you and what is open out of season.',
      guides.holidayHours,
    ],
  },
  {
    name: 'Limerick',
    zones,
    overview:
      'Limerick businesses serve the city, the county and the industrial estates towards Shannon. Tell us whether your buyers are households or purchasing teams, because each needs a different first page.',
    websites: [
      'Speak to factory buyers as well as households',
      'An electrical or maintenance firm near Raheen may do factory shutdown work and house calls. Give each its own route on the site, with certificates and site experience for one and prompt booking for the other.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Keep shift teams on the same page',
      'A Limerick manufacturer running shifts can lose details at handover. An app can hold the open jobs, photos and notes from the last shift, and ask the next one to confirm they have read them.',
      app.training,
    ],
    'ai-automation': [
      'Compare delivery notes with purchase orders',
      'When goods arrive with paper delivery notes, someone has to match them to an order. A workflow can read both, list shortages and leave the decision to your stores team.',
      ai.manufacturing,
    ],
    branding: [
      'One identity for the van and the tender',
      'A Limerick contractor may be seen first on a van in Castletroy or in a tender pack. We design both together, so the formal document still looks like the company people know.',
      guides.stationery,
    ],
    seo: [
      'Explain how far beyond the city you go',
      'Adare, Newcastle West and Shannon customers may all search for Limerick services. Tell them which days you travel and which jobs suit the distance.',
      guides.locationPages,
    ],
  },
  {
    name: 'Waterford',
    zones,
    overview:
      'Waterford brings together a port city, seaside towns and the Greenway to Dungarvan. Tell us which visitors, residents or exporters you want to reach, and when each group is busiest.',
    websites: [
      'Help Greenway visitors plan the day',
      'A bike hire shop or café along the Waterford Greenway should show distance, opening times, toilets and how to get back. Those answers turn a nice photo into a booking.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Rental returns without the paper form',
      'For bikes, boards or kayaks, an app can record the size, deposit rules and condition photos at pick-up. Staff in Tramore then have the same record when the item comes back.',
      app.booking,
    ],
    'ai-automation': [
      'Prepare export details before loading',
      'A food or engineering exporter using the port may copy the same weights and references into several forms. A workflow can fill a draft from the order and mark anything a person needs to confirm.',
      ai.transport,
    ],
    branding: [
      'Respect the glass without copying it',
      'Crystal shapes are closely linked with Waterford. Unless glass is your trade, a cut-crystal logo may point to someone else, so we look for an idea closer to your own work.',
      guides.logoStyles,
    ],
    seo: [
      'Reach Tramore in July and Dungarvan in March',
      'Seaside searches rise with the weather, but local services are needed all year. Keep seasonal pages apart from everyday ones, and update hours before the first warm weekend.',
      guides.holidayHours,
    ],
  },
  {
    name: 'Kilkenny',
    zones,
    overview:
      'Kilkenny is known for craft, medieval streets and weekends away. Tell us whether people visit your shop, order online or commission work, and how long each piece takes.',
    websites: [
      'Sell handmade work with honest timings',
      'A Kilkenny maker may have ten pieces ready and a long list of commissions. Show what can be sent today, what is made to order and how a customer approves the details.',
      demo.joiners,
    ],
    'mobile-apps': [
      'Decide whether a craft business needs an app',
      'Most small workshops need a good mobile website first. An app makes more sense for repeat classes, members or a trail between studios in Bennettsbridge and Thomastown.',
      guides.appOrWebsite,
    ],
    'ai-automation': [
      'Track commissions from message to dispatch',
      'Custom orders can start on Instagram and finish by email. A workflow can gather the size, material, date and approval into one record, so nothing important stays in a private message.',
      guides.aiFirst,
    ],
    branding: [
      'Let the material lead',
      'Clay, wood, leather and wool each suggest a different mark. We ask to see how you stamp, stitch or label a piece before drawing a logo that has to fit on it.',
      guides.print,
    ],
    seo: [
      'Answer the weekend visitor and the online buyer',
      'Someone near Kilkenny Castle wants to know if you are open now. Someone in Boston wants to know about delivery. Give each a clear page, not one long story.',
      guides.googleMaps,
    ],
  },
  {
    name: 'Drogheda',
    zones,
    overview:
      'Drogheda sits beside the M1 between Dublin and the border, with many residents commuting and others working locally. Tell us which direction your customers come from.',
    websites: [
      'Serve commuters after they get home',
      'Customers in Drogheda may only look for a dentist or tradesperson once the train gets in. Let them request a time at nine in the evening and explain when they will hear back.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Collect, park and go',
      'A click-and-collect app for a Drogheda shop should tell staff when a customer has parked, not only when they ordered. Keep it to two taps, because people are stopping on the way home.',
      app.loyalty,
    ],
    'ai-automation': [
      'Give evening enquiries a proper first reply',
      'If most messages arrive after closing, a workflow can sort them, answer opening-hours questions from approved text and leave the rest ready for the morning.',
      guides.aiReceptionist,
    ],
    branding: [
      'Look settled in a fast-growing town',
      'New estates bring new customers who don’t know the old names. A clear sign, van and profile picture help a long-standing Drogheda business introduce itself again.',
      guides.rebrand,
    ],
    seo: [
      'Cover both sides of the Boyne',
      'Drogheda is mostly in Louth, with part of the town reaching into Meath. Name the estates and villages you serve, such as Bettystown or Termonfeckin, only where you really go.',
      guides.locationPages,
    ],
  },
  {
    name: 'Dundalk',
    zones,
    overview:
      'Dundalk is close enough to Newry for customers and staff to cross the border every day. Tell us which side they come from and which currency they expect to see.',
    websites: [
      'Make cross-border shopping clear',
      'A customer from Newry needs to know whether you quote in euro, deliver north and accept returns from there. Put it beside the product, before the basket.',
      demo.kitchens,
    ],
    'mobile-apps': [
      'Handle two currencies and two phone formats',
      'A Dundalk delivery app should accept +353 and +44 numbers and both types of address. Testing it on each side of the border catches problems that a single test phone won’t show.',
      guides.appLanguages,
    ],
    'ai-automation': [
      'Keep euro and sterling invoices apart',
      'Suppliers on both sides of the border can use similar layouts with different currencies. A workflow can record which is which and stop when the document doesn’t say.',
      ai.accounting,
    ],
    branding: [
      'One brand on both sides of the border',
      'Decide whether the name works in Newry as well as Dundalk before you order signs. A small change to the location line can be enough, without a second identity.',
      guides.brandLocations,
    ],
    seo: [
      'Say who you serve north and south',
      'Google may show different results a few miles apart. Clear pages about delivery, currency and call-out areas help people in Louth, Armagh and Down decide whether to contact you.',
      guides.customerWords,
    ],
  },
  {
    ...county('Carlow'),
    overview:
      'County Carlow customers often compare local firms with ones in Kilkenny and Kildare. Tell us where your work comes from and what makes a customer choose the closer option.',
    websites: [
      'Show gardens, farms and homes separately',
      'A landscaper in Carlow may care for a large garden one day and a new estate the next. Separate galleries help each customer find work like their own.',
      demo.gardeners,
    ],
    'mobile-apps': [
      'Start with the job your crew repeats most',
      'For a small Carlow contractor, one well-made checklist can be more useful than a full system. Build the inspection your crew does every week, then decide what to add.',
      guides.firstVersion,
    ],
    'ai-automation': [
      'Turn farm supply messages into orders',
      'Orders for feed or parts may arrive by text before seven in the morning. A workflow can list product, quantity and farm name, then ask staff about anything unclear.',
      ai.retail,
    ],
    branding: [
      'A mark that reads from a field gate',
      'Farm and garden businesses are often seen on a gate, a trailer or muddy workwear. We test the logo small, dirty and in one colour before adding detail.',
      guides.logoStyles,
    ],
    seo: [
      'Use Tullow, Bagenalstown and Borris properly',
      'Customers may know the town better than the county. Describe the work you do in each place instead of repeating the county name through the page.',
      guides.locationPages,
    ],
  },
  {
    ...county('Cavan'),
    overview:
      'County Cavan has lakes, small towns and a long border. Tell us whether you serve anglers, farms, homeowners or all three, because their questions have little in common.',
    websites: [
      'Tell anglers what they need before they travel',
      'A lakeside guest house in Cavan can show boat access, bait storage, drying space and the nearest fishing stand. That is more useful to an angler than another photo of the bedroom.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Record visits where coverage is thin',
      'A vet or farm adviser between Belturbet and Ballyconnell may be offline at the gate. Save notes and photos on the phone and show clearly when they have been sent.',
      guides.offline,
    ],
    'ai-automation': [
      'Prepare repeat orders for food producers',
      'A Cavan food business may supply the same shops each week with small changes. A workflow can compare the new order with the last one and point out what is different.',
      ai.manufacturing,
    ],
    branding: [
      'More than a drawing of a lake',
      'Water, fish and drumlins are obvious choices in Cavan. We look at what visitors remember about you, which might be the boat, the bread or the welcome.',
      guides.logoBrief,
    ],
    seo: [
      'Name the lake as well as the town',
      'Visitors often search for Lough Sheelin or Lough Ramor before they search for a village. Put the lake, the access point and the season on the page if they apply to you.',
      guides.customerWords,
    ],
  },
  {
    ...county('Clare'),
    overview:
      'County Clare gets coach parties at the Cliffs of Moher, surfers in Lahinch and music lovers in Doolin. Tell us which visitors you want more of, and which residents you serve all year.',
    websites: [
      'Plan for Atlantic weather and quick changes',
      'A boat trip or surf lesson in Clare can be cancelled by the sea on the day. Put the decision time, refund terms and today’s status where people can see them from a car park.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Tell a whole class when the swell changes',
      'A Lahinch surf school can move a lesson by two hours and tell everyone at once. The app should ask each person to confirm, so the instructor isn’t left counting wetsuits.',
      guides.push,
    ],
    'ai-automation': [
      'Sort coach, group and family enquiries',
      'A coach operator needs numbers and parking. A family needs a high chair. A workflow can spot which type of enquiry it is and ask for the missing details.',
      ai.hotels,
    ],
    branding: [
      'Stand apart from every cliff photo',
      'Almost every tourism brand in Clare has a cliff or a wave. A strong name and one unusual colour can be easier to remember on a roadside sign.',
      guides.brandColours,
    ],
    seo: [
      'Write pages for the Burren, not just the cliffs',
      'Visitors who have seen the Cliffs of Moher look for what to do next. A useful page on walking, food or music near Ballyvaughan or Doolin can meet that need.',
      guides.googleMaps,
    ],
  },
  {
    ...county('Donegal'),
    overview:
      'County Donegal is large, rural and close to Derry. Tell us how far you really travel, whether you serve the islands and which customers cross the border to reach you.',
    websites: [
      'Be honest about distance in Donegal',
      'Letterkenny to Malin Head or Glencolmcille is a serious drive. Give travel days and a minimum job for each area, so customers understand your answer before they ask.',
      demo.roofers,
    ],
    'mobile-apps': [
      'Work offline from Inishowen to the Rosses',
      'Home care, repair and delivery staff can lose signal on the coast road. The app should hold the full day’s visits and explain what is waiting to upload.',
      app.field,
    ],
    'ai-automation': [
      'Match enquiries to the right travel day',
      'If you visit Dungloe on Tuesdays and Buncrana on Thursdays, a workflow can read the location and suggest the right day. Your office still confirms the booking.',
      ai.construction,
    ],
    branding: [
      'Tweed, sea and a story that is really yours',
      'Donegal tweed is known around the world, so using its texture sets an expectation. If you don’t work with cloth, choose something your customer will actually find when they arrive.',
      guides.logoStyles,
    ],
    seo: [
      'Reach customers searching from Derry',
      'Many Donegal shops and restaurants depend on visitors from across the border. Mention currency, parking and journey time from Derry if that is where people are coming from.',
      guides.locationPages,
    ],
  },
  {
    ...county('Kerry'),
    overview:
      'County Kerry has a short, intense visitor season and residents who need services all winter. Tell us what fills up first in June and what you would like more of in November.',
    websites: [
      'Show the Ring of Kerry season clearly',
      'A Killarney or Kenmare business may change hours several times a year. Let staff update one calendar that feeds the whole site, so an old summer notice doesn’t send people to a closed door.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Give walkers what they need before the hill',
      'For a guided walk near Carrauntoohil, the kit list, forecast link and emergency details belong on the phone before anyone sets off. The app shouldn’t need a signal to open them.',
      guides.offline,
    ],
    'ai-automation': [
      'Answer the same summer question once',
      'Is the Skellig boat running? Is there parking in Dingle? A workflow can draft answers from facts you keep up to date, and pass weather decisions to a person.',
      ai.hotels,
    ],
    branding: [
      'Skip the shamrock and keep the welcome',
      'Visitors to Kerry see green shamrocks on every second shopfront. We look for the detail guests talk about afterwards and build the brand around that.',
      guides.rebrand,
    ],
    seo: [
      'Give Tralee and Dingle different reasons to click',
      'Residents of Tralee search for everyday services, while many Dingle searches come from people planning a trip. One page can’t answer both well.',
      guides.customerWords,
    ],
  },
  {
    ...county('Kildare'),
    overview:
      'County Kildare mixes commuter towns, racing and large employers. Tell us whether your customers live in Naas or Maynooth, own horses at the Curragh or buy for a factory.',
    websites: [
      'Make room for the racing trade',
      'A farrier, vet or transport firm near the Curragh needs a quick way for yards to request repeat visits. A form that remembers the yard and horse details saves time every week.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Book around the school run and the train',
      'Families in Celbridge and Leixlip plan in short gaps. Let them book, move or cancel a class in under a minute, and show the next free place without a phone call.',
      app.booking,
    ],
    'ai-automation': [
      'Sort supplier paperwork for busy sites',
      'A contractor working at a large plant may send method statements, insurance and training records again and again. A workflow can track which version each client holds and what is due to expire.',
      ai.construction,
    ],
    branding: [
      'Suit the yard and the business park',
      'A Kildare company can have very different customers ten minutes apart. We design one mark that looks right stitched on a rug and printed on a formal proposal.',
      guides.stationery,
    ],
    seo: [
      'Commuter towns search for themselves',
      'A parent in Newbridge won’t look for a swimming lesson in “Kildare”. Use the town, the venue and the days, and keep them current each term.',
      guides.googleMaps,
    ],
  },
  {
    ...county('Laois'),
    overview:
      'County Laois sits where main roads and rail lines meet. Tell us whether customers are local, passing through or relying on you for deliveries across the midlands.',
    websites: [
      'Turn a central location into a clear promise',
      'A Portlaoise distributor can explain cut-off times and delivery days by county. Customers care about when the parcel arrives, not that you are “centrally located”.',
      demo.cars,
    ],
    'mobile-apps': [
      'Prove each drop without paper dockets',
      'A driver covering the midlands can collect a photo, name and time at each stop. The office in Laois sees a problem the same day, not when the dockets come back on Friday.',
      app.field,
    ],
    'ai-automation': [
      'Spot late loads before the customer does',
      'A workflow can compare planned and actual delivery times and list the ones at risk. A person then calls the customer with a real update.',
      ai.transport,
    ],
    branding: [
      'Big enough for a trailer',
      'If trucks are your main advert, the logo has to work on a curtain side at motorway speed. We design that first, then the version for an email signature.',
      guides.logoStyles,
    ],
    seo: [
      'Be found by people leaving the motorway',
      'For a garage, café or hotel near Portlaoise or Mountrath, the junction, parking and closing time matter most. Keep them the same on Google and the website.',
      guides.businessProfile,
    ],
  },
  {
    ...county('Leitrim'),
    overview:
      'County Leitrim has few people, plenty of water and customers spread over a wide area. Tell us how you reach them now and which journeys aren’t worth making.',
    websites: [
      'Help boating visitors in Carrick-on-Shannon',
      'Someone hiring a cruiser wants to know the handover time, where to park and how to buy food on the first evening. Put it on one page they can save.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Combine small jobs into one trip',
      'A plumber near Drumshanbo may group visits by valley to save driving. An app can show nearby requests together and let the office offer the same day to each.',
      app.field,
    ],
    'ai-automation': [
      'Help a very small team keep up',
      'With one person in the office, even ten unread emails matter. A workflow can list who needs an answer today and draft the simple ones for approval.',
      guides.aiFirst,
    ],
    branding: [
      'Small county, specific story',
      'A Leitrim maker or guest house rarely competes on size. We focus on one thing visitors can’t get elsewhere, then use it on the sign, label and booking email.',
      guides.logoBrief,
    ],
    seo: [
      'Don’t promise the whole county by lunchtime',
      'Say how often you are in Manorhamilton or Mohill and how to arrange a shared visit. Honest limits stop poor enquiries and help the right customers wait.',
      guides.trades,
    ],
  },
  {
    ...county('Longford'),
    overview:
      'County Longford businesses often know their customers by name. Tell us what those customers ask most, because the website should answer in the same plain way.',
    websites: [
      'Answer the regular customer’s question first',
      'A Longford hardware shop may be asked all day whether something is in stock. Even a short, current list of popular lines can save calls and a wasted trip from Granard.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Reward regulars without a plastic card',
      'For a café or shop on Main Street, an app is worthwhile only if regulars will open it weekly. We’d test a simple loyalty idea with a few of them before building more.',
      app.loyalty,
    ],
    'ai-automation': [
      'Move the paper order book gently',
      'If orders still live in a notebook, begin by photographing each page and checking what a workflow can read. Keep the notebook going until everyone trusts the new record.',
      guides.documents,
    ],
    branding: [
      'Refresh a family name without losing it',
      'Where a surname has been over the door for decades, a complete change can worry people. We can redraw the lettering and keep what customers recognise.',
      guides.rebrand,
    ],
    seo: [
      'Keep the basics right',
      'For many Longford searches there are only a few local businesses to compare. Correct hours, recent photos and a clear list of services can set you apart from the rest.',
      guides.businessProfile,
    ],
  },
  {
    ...county('Louth'),
    overview:
      'County Louth packs two large towns, a port, the Cooley peninsula and the border into a small area. Tell us which of them brings you work.',
    websites: [
      'Welcome walkers and cyclists to Carlingford',
      'Weekend visitors to Carlingford want to know about parking, bike storage and when the kitchen stops serving. Put those above the history of the building.',
      demo.food,
    ],
    'mobile-apps': [
      'Keep adventure groups organised',
      'An outdoor centre on the Cooley peninsula may run kayaks, walks and stag parties on one day. An app can show each group its time, place and what to wear.',
      app.booking,
    ],
    'ai-automation': [
      'Plan freight updates around the border',
      'A haulier in Louth can receive the same status request from several customers. A workflow can prepare updates from the driver’s record and flag loads that need a call.',
      ai.transport,
    ],
    branding: [
      'Choose between county pride and wider reach',
      'The “Wee County” is well loved locally and unknown elsewhere. If you sell in Dublin or Belfast, the name and tagline need to make sense there too.',
      guides.logoBrief,
    ],
    seo: [
      'Give Ardee and Blackrock their own answers',
      'Drogheda and Dundalk take most of the attention. If you regularly work in Ardee, Blackrock or Dunleer, a short, specific page can help people there find you.',
      guides.locationPages,
    ],
  },
  {
    ...county('Mayo'),
    overview:
      'County Mayo runs from Westport’s busy streets to quiet roads on Achill and Belmullet. Tell us where your customers are and which places need an extra day.',
    websites: [
      'Help people cycle, stay and eat in the right order',
      'A visitor on the Great Western Greenway plans by stage. Show how far you are from Newport or Mulranny, where bikes can go and what time food stops.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Keep island and coast visits running',
      'A nurse, engineer or courier heading for Achill or Clare Island needs the day’s notes even without signal. The app must open offline first and sync later.',
      guides.offline,
    ],
    'ai-automation': [
      'Prepare Reek Sunday and festival replies',
      'Big days around Croagh Patrick bring a flood of parking and food questions. Approved answers can be drafted in advance, with a person watching for changes.',
      ai.hotels,
    ],
    branding: [
      'A west coast look that isn’t borrowed',
      'Rough stone textures and wild waves appear on many labels from the west. Bring us something from your own workshop, farm or family instead, and we can start there.',
      guides.print,
    ],
    seo: [
      'Tell customers whether Ballina is close enough',
      'Castlebar, Ballina and Westport each have their own local searches. List call-out days and typical jobs for each, and leave out any place you wouldn’t visit.',
      guides.trades,
    ],
  },
  {
    ...county('Meath'),
    overview:
      'County Meath has ancient sites, farmland and fast-growing commuter towns. Tell us whether your customers are visitors to the Boyne Valley, new homeowners or farms.',
    websites: [
      'Help new homeowners finish the house',
      'In Navan, Ashbourne or Dunboyne, a new owner may need blinds, a patio and a shed in the same year. Show finished work on similar houses, with the choices each owner made.',
      demo.kitchens,
    ],
    'mobile-apps': [
      'Follow a snag list from room to room',
      'A builder handing over houses in Meath can record each snag with a photo and location. Trades see only their own items, and the owner can see what has been fixed.',
      app.field,
    ],
    'ai-automation': [
      'Sort school and club registrations',
      'Clubs in growing towns can receive hundreds of forms each September. A workflow can spot missing details and duplicates, while volunteers decide on places.',
      guides.documents,
    ],
    branding: [
      'Think before using the Newgrange spiral',
      'The triple spiral is linked with Newgrange and used by many Meath businesses. If you want an ancient reference, we can look for a less familiar one with proper advice.',
      guides.logoStyles,
    ],
    seo: [
      'Write for new residents who don’t know the names',
      'Someone who has just moved to Ratoath may search “near me” because they know nobody. Good photos, clear services and honest reviews will do more than a slogan.',
      guides.reviews,
    ],
  },
  {
    ...county('Monaghan'),
    overview:
      'County Monaghan has strong food, furniture and engineering firms, many selling far beyond the county. Tell us who buys from you and where your lorries go.',
    websites: [
      'Show trade buyers what you can really make',
      'A furniture maker in Monaghan should give dimensions, materials, minimum orders and lead times. A buyer in Britain can then tell whether to call without asking for a brochure.',
      demo.joiners,
    ],
    'mobile-apps': [
      'Check quality at the end of the line',
      'A short checklist with photos can catch a scratched panel before it leaves Carrickmacross. Keep it on a shared tablet and record who checked what.',
      app.field,
    ],
    'ai-automation': [
      'Read orders from north and south',
      'Orders may arrive in euro and sterling, with different product codes for the same item. A workflow can match them to your own codes and stop on anything it can’t match.',
      ai.manufacturing,
    ],
    branding: [
      'A trade brand that can face the public',
      'Plenty of Monaghan firms are well known to buyers and invisible to shoppers. If you plan to sell direct, the name, box and website need to explain what trade customers already know.',
      guides.rebrand,
    ],
    seo: [
      'Rank for the product, not the county',
      'Your buyer may never type Monaghan. They will search for poultry equipment, a kitchen door or a steel part, so product pages should carry the detail and the county should add trust.',
      guides.customerWords,
    ],
  },
  {
    ...county('Offaly'),
    overview:
      'County Offaly is changing from peat to other kinds of work, with Birr and Tullamore drawing visitors as well. Tell us what your business does now and what you want to be known for next.',
    websites: [
      'Explain a change of direction',
      'If a Tullamore contractor has moved from bog machinery to renewables or land work, the site should say so plainly. Old customers need reassurance and new ones need proof.',
      demo.consultants,
    ],
    'mobile-apps': [
      'Retrain a crew in short lessons',
      'When a team learns new equipment, an app can hold ten-minute lessons, checks and sign-off records. People can finish them in the van or canteen.',
      app.training,
    ],
    'ai-automation': [
      'Pull dates out of grant and tender papers',
      'Long application documents hide deadlines and conditions. A workflow can list them with page numbers, so the person applying can check the source.',
      guides.documents,
    ],
    branding: [
      'Let an established name grow into new work',
      'A complete rebrand may hide decades of experience. We can keep the familiar name, change the description and show the new services through colour and photographs.',
      guides.rebrand,
    ],
    seo: [
      'Give Birr visitors a reason to stay',
      'People coming for the castle or telescope may leave by three. A page about food, rooms or things to do nearby can catch them while they are planning.',
      guides.googleMaps,
    ],
  },
  {
    ...county('Roscommon'),
    overview:
      'County Roscommon businesses can have customers in four or five neighbouring counties. Tell us where the boundary is for you, because the county line may not be it.',
    websites: [
      'Draw your own service area',
      'A Roscommon town firm may be closer to jobs in Athlone or Longford than to Boyle. List places by travel day, not by county, and let customers check theirs first.',
      demo.plumbers,
    ],
    'mobile-apps': [
      'Help mart and farm customers move quickly',
      'If customers buy and collect on mart day, they want a short list and a loading time. An app can take the order the night before and tell the yard who has arrived.',
      app.booking,
    ],
    'ai-automation': [
      'Keep farm paperwork findable',
      'Receipts, tags and delivery slips are easy to lose. A workflow can file photos by date and supplier, then list items your accountant still needs.',
      ai.accounting,
    ],
    branding: [
      'Keep it plain and make it last',
      'For farm services, a sturdy name on a gate or trailer may matter more than a social media look. We begin with the hardest place to print and work back.',
      guides.print,
    ],
    seo: [
      'Use nearby towns with care',
      'Mention Athlone, Castlerea or Ballaghaderreen where you have real work to describe. A page full of place names and no detail gives customers nothing to trust.',
      guides.locationPages,
    ],
  },
  {
    ...county('Sligo'),
    overview:
      'County Sligo draws surfers, walkers and readers of Yeats, and its main town serves the wider north-west. Tell us which crowd you know best.',
    websites: [
      'Put the tide and the changing room on the page',
      'A sauna, surf hire or café at Strandhill gets asked about tides, towels and parking. Answer them near the booking button, so people arrive ready.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Sell the last two places on a class',
      'When a morning yoga or surf class has gaps, an app can tell regulars nearby. Limit how often it does, or they’ll turn the messages off.',
      guides.push,
    ],
    'ai-automation': [
      'Help a clinic serving several counties',
      'Sligo clinics may see patients from Leitrim, Donegal and Mayo. A workflow can check that referral forms are complete, while clinical staff make every medical decision.',
      guides.documents,
    ],
    branding: [
      'Benbulben is already taken',
      'The mountain’s flat top appears on signs all over Sligo. If you still want it, we’ll need a fresh way to draw it and a name that does more of the work.',
      guides.logoStyles,
    ],
    seo: [
      'Write for the north-west as well as the town',
      'Someone in Bundoran or Ballymote may see Sligo as their nearest large town. Explain parking, appointment times and what they can finish in one visit.',
      guides.businessProfile,
    ],
  },
  {
    ...county('Tipperary'),
    overview:
      'County Tipperary is wide, with Nenagh in the north and Clonmel in the south each serving its own area. Tell us which half you work in and whether you ever cross to the other.',
    websites: [
      'Treat north and south as different trips',
      'A tradesperson in Clonmel is unlikely to take a small job in Nenagh. Ask for the town first and offer the nearest day, or say no kindly before the form gets longer.',
      demo.electricians,
    ],
    'mobile-apps': [
      'Help dairy and machinery teams record service',
      'A milking machine engineer needs parts history and a clean checklist at five in the morning. The app should open to today’s farm and work with wet hands.',
      app.field,
    ],
    'ai-automation': [
      'Keep service reminders accurate',
      'A workflow can read past job sheets, find the next service date and draft a reminder. Someone checks the list, because a sold machine shouldn’t get another message.',
      ai.construction,
    ],
    branding: [
      'Make a rural brand clear at a distance',
      'Machinery and food firms in Tipperary are often seen at shows and marts. We test the logo on a banner across a field before we worry about the business card.',
      guides.logoStyles,
    ],
    seo: [
      'Help visitors look beyond the Rock of Cashel',
      'Many people stop at the Rock of Cashel for an hour and move on. If you have food, rooms or a tour nearby, show the distance and what to do next.',
      guides.googleMaps,
    ],
  },
  {
    ...county('Westmeath'),
    overview:
      'County Westmeath has Athlone on the Shannon and Mullingar among the lakes. Tell us which town you are based in and whether people come to you or you go to them.',
    websites: [
      'Use Athlone’s place in the middle',
      'Families and companies from both coasts meet in Athlone because it is halfway. A hotel or venue can show rail times, parking and room layouts on one page for the organiser.',
      guides.bookingOrForm,
    ],
    'mobile-apps': [
      'Run an event without a paper list',
      'A conference or sports day in Athlone may bring people from ten counties. An app can check them in, show changes and collect feedback before they drive home.',
      app.booking,
    ],
    'ai-automation': [
      'Build a clean brief from event emails',
      'An event request may change five times by email. A workflow can keep the latest numbers, room layout and menu together, with the date of each change.',
      ai.hotels,
    ],
    branding: [
      'One name for the lake and the town',
      'A Westmeath marina, café or shop may serve boat owners in summer and residents in winter. We look for a brand that still feels right on a wet Tuesday in January.',
      guides.brandColours,
    ],
    seo: [
      'Don’t let Athlone hide Mullingar',
      'Each town has its own shops, clubs and services. If you work in both, give each a page with staff, hours and directions instead of swapping the name.',
      guides.locationPages,
    ],
  },
  {
    ...county('Wexford'),
    overview:
      'County Wexford has beaches, soft fruit, opera and a ferry port. Tell us whether your busiest week is in August, in October or all year, so we can plan around it.',
    websites: [
      'Prepare holiday homes and shops for August',
      'In Curracloe or Courtown, August questions are about keys, beaches, bins and dogs. A clear guest page can answer them before the phone starts.',
      guides.holidayHours,
    ],
    'mobile-apps': [
      'Take fruit and farm shop orders early',
      'Strawberry season moves with the weather. An app can open orders only when the crop is ready, set a limit and give each customer a collection time.',
      app.loyalty,
    ],
    'ai-automation': [
      'Get ferry freight details in one place',
      'A firm using Rosslare may receive booking references, trailer numbers and arrival changes by email. A workflow can keep the latest version together and show what changed.',
      ai.transport,
    ],
    branding: [
      'Fresh food needs a label that moves fast',
      'Seasonal producers often need small runs with new dates and varieties. We design a fixed brand area and a simple space you can update yourself.',
      guides.print,
    ],
    seo: [
      'Give Gorey and New Ross their due',
      'Gorey has many commuters, while New Ross looks towards Waterford. Describe services in each by how people there live, not just by distance from Wexford town.',
      guides.customerWords,
    ],
  },
  {
    ...county('Wicklow'),
    overview:
      'County Wicklow has mountain walkers, film crews and commuters in Bray and Greystones. Tell us which of them you serve, because they rarely look at the same page.',
    websites: [
      'Make a mountain venue easy to reach',
      'A wedding or retreat near Glendalough should show the last bus, taxi options, road conditions and where the signal stops. Guests will thank the couple for it.',
      demo.photographers,
    ],
    'mobile-apps': [
      'Share a call sheet that works in the hills',
      'Film and event crews in Wicklow may have no coverage at the location. Keep maps, times and contacts on the phone, with a clear note of the version.',
      guides.offline,
    ],
    'ai-automation': [
      'Turn location requests into a short list',
      'An owner renting land or buildings for filming may get long emails about access, power and dates. A workflow can pull out those points and show what is missing.',
      ai.agencies,
    ],
    branding: [
      'The garden of Ireland, without the cliché',
      'Leaves and mountains are everywhere in Wicklow branding. A garden business can still use green, but its name, lettering and photographs need to do something different.',
      guides.brandColours,
    ],
    seo: [
      'Split Bray and Greystones from the mountains',
      'A resident of Greystones wants a dentist this week. A visitor to Laragh wants a walk on Saturday. Keep the two journeys on separate pages, each with current details.',
      guides.businessProfile,
    ],
  },
];
