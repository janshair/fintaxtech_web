// What the 3D and motion website pages for each trade say about booking, prices and what we build.
// Only name a booking system after checking that it can be linked to or added to a customer's own
// website. Every system below was checked on 1 January 2027.
import { templatePriceLabel, templatePrices } from './pricing';
import { paymentStages } from './site';

interface TradeBooking {
  /** One business, mid-sentence: "a juice bar". */
  noun: string;
  /** Completes "See how …" in the search description. */
  goal: string;
  question: string;
  answer: string;
  /** From the simplest to the most complete. */
  options: [string, string][];
  /** Systems the trade may already use. */
  tools: string[];
}

const tradeBooking: Record<string, TradeBooking> = {
  'juice-and-smoothie-bars': {
    noun: 'a juice bar',
    goal: 'customers can order ahead',
    question: 'What kind of online ordering can a juice bar website have?',
    answer:
      'A juice bar website can show the menu and ask people to call, send them to an ordering page you already use, or take a drink they built on the site through to a paid collection order. You can start with a link and add the rest later.',
    options: [
      ['Menu and call to order', 'Customers choose on the site, then phone or message the shop.'],
      ['Order ahead', 'A button opens your ordering page, where customers pay and pick a time.'],
      ['Drink builder orders', 'The size and extras they chose go into your ordering system.'],
    ],
    tools: ['Square Online'],
  },
  'kitchen-and-bathroom-fitters': {
    noun: 'a kitchen or bathroom fitter',
    goal: 'homeowners can ask for a design visit',
    question: 'How can homeowners book a design visit on a kitchen fitter’s website?',
    answer:
      'Homeowners can send a visit request with the room, location and planned work, or pick a time from a live calendar. A request suits most first visits, because you can check the area and the size of the job before you agree a date.',
    options: [
      [
        'Visit request',
        'A form asks for the room, postcode, planned work and a few preferred days.',
      ],
      ['Live calendar', 'Homeowners pick a free visit or showroom time that you have opened up.'],
      ['Job system link', 'The request goes straight into the system you use for quotes and jobs.'],
    ],
    tools: ['Calendly', 'Jobber', 'ServiceM8'],
  },
  'pasta-shops-and-takeaways': {
    noun: 'a pasta shop or takeaway',
    goal: 'customers can order for collection',
    question: 'What online ordering can a takeaway website have?',
    answer:
      'A takeaway website can show a phone-friendly menu, link to the ordering page you already use, or let customers build a bowl and pay for collection. Collection times should match what the kitchen can cook, so agree those limits first.',
    options: [
      ['Menu and phone orders', 'The menu, opening hours and a tap-to-call button for collection.'],
      [
        'Collection orders',
        'A button opens your ordering page, with payment and a collection time.',
      ],
      [
        'Bowl builder orders',
        'The pasta, sauce and extras they chose go into your ordering system.',
      ],
    ],
    tools: ['Square Online'],
  },
  'gadget-repair-shops': {
    noun: 'a gadget repair shop',
    goal: 'customers can book a drop-off',
    question: 'Which booking options work for a phone repair website?',
    answer:
      'A phone repair website can take a drop-off request with the device and fault, or show free appointment times from your repair system. Ask for the make, model and symptoms in both cases, so you can check parts before the customer arrives.',
    options: [
      [
        'Drop-off request',
        'A short form with the device, fault and preferred time. You confirm it.',
      ],
      ['Live appointments', 'Customers pick a free time and get a confirmation straight away.'],
      [
        'Repair system booking',
        'The booking opens a ticket in the system your workshop already uses.',
      ],
    ],
    tools: ['RepairDesk', 'Square Appointments'],
  },
  'driving-schools': {
    noun: 'a driving school',
    goal: 'learners can book lessons',
    question: 'Can learners book driving lessons on your website?',
    answer:
      'Yes. Learners can send an enquiry with their pickup area and availability, or book a time from a live calendar. An enquiry works well for the first lesson, and live booking suits learners you already teach.',
    options: [
      ['Lesson enquiry', 'Asks for pickup area, manual or automatic, experience and free times.'],
      ['Live lesson booking', 'Current learners choose from the times each instructor has opened.'],
      ['Lesson packages', 'Learners pay for a block of lessons, then book each one.'],
    ],
    tools: ['SimplyBook.me', 'Calendly'],
  },
  'business-consultants': {
    noun: 'a business consultant',
    goal: 'clients can book a discovery call',
    question: 'How can clients book a discovery call on a consultant’s website?',
    answer:
      'Clients can pick a time from a calendar on your website, or send a short brief first and wait for you to reply. A calendar is quicker. A brief gives you a chance to check the work is a good fit before you meet.',
    options: [
      ['Short brief', 'The challenge, company size and timing, sent to you by email.'],
      ['Live calendar', 'Free times come from your own diary, so nobody double-books you.'],
      ['Brief, then calendar', 'Clients answer a few questions before they see your free times.'],
    ],
    tools: ['Calendly', 'Google Calendar'],
  },
  'gardeners-and-landscapers': {
    noun: 'a gardener or landscaper',
    goal: 'customers can ask for a site visit',
    question: 'How can customers book a garden visit online?',
    answer:
      'Customers can send a visit request with the address, the work they want and photos of the garden. Regular jobs such as mowing can go on a live calendar, but a new project usually needs a request, so you can group visits by area.',
    options: [
      ['Visit request', 'A form with the postcode, garden size, planned work and photos.'],
      ['Regular visits', 'Customers choose how often they need you and a day that suits.'],
      ['Job system link', 'New requests go straight into your quoting and scheduling system.'],
    ],
    tools: ['Jobber', 'ServiceM8', 'Calendly'],
  },
  'accountants-and-bookkeepers': {
    noun: 'an accountant or bookkeeper',
    goal: 'clients can book a consultation',
    question: 'How can new clients book a consultation with an accountant online?',
    answer:
      'New clients can pick a consultation time from a calendar, or send an enquiry that says what kind of help they need. Keep tax references and financial documents out of both, and collect them later through a secure route.',
    options: [
      ['Consultation enquiry', 'The type of client, the help they need and how to reach them.'],
      ['Live calendar', 'Clients choose a phone, video or office meeting from your free times.'],
      [
        'Separate meeting types',
        'New clients, tax return help and existing clients each get their own times.',
      ],
    ],
    tools: ['Calendly', 'Google Calendar'],
  },
  'carpenters-and-joiners': {
    noun: 'a carpenter or joiner',
    goal: 'customers can ask for a measuring visit',
    question: 'How can customers book a measuring visit with a joiner online?',
    answer:
      'Customers can send the piece they want, rough sizes and photos, then ask for a measuring visit. You check the details and confirm a day. A live calendar also works if you keep set days for visits.',
    options: [
      ['Measuring visit request', 'The piece, timber, rough sizes and photos of the space.'],
      ['Set visit days', 'Customers choose a free slot on the days you keep for measuring.'],
      ['Job system link', 'The request arrives in your quoting and job system.'],
    ],
    tools: ['Jobber', 'ServiceM8', 'Calendly'],
  },
  'graphic-designers-and-video-editors': {
    noun: 'a designer or video editor',
    goal: 'clients can send a brief',
    question: 'How can clients start a project on a creative studio’s website?',
    answer:
      'Clients can send a brief with the deliverables, channels and deadline, or book a call to talk it through. Offering both helps: some people arrive with a clear brief, and others need a conversation first.',
    options: [
      ['Project brief', 'What they need made, where it will be used and the deadline.'],
      ['Introductory call', 'Clients pick a free time from your calendar.'],
      ['Brief, then call', 'The brief is sent first, so you can read it before you speak.'],
    ],
    tools: ['Calendly', 'Google Calendar'],
  },
  roofers: {
    noun: 'a roofer',
    goal: 'customers can ask for an inspection',
    question: 'How can customers book a roof inspection online?',
    answer:
      'Customers can send an inspection request with the roof type, where the problem is and how urgent it feels. Keep your phone number next to the form for active leaks, and confirm each visit yourself, because weather and access change the plan.',
    options: [
      ['Inspection request', 'The roof type, problem area, photos and postcode.'],
      ['Urgent call button', 'A tap-to-call number for active leaks and storm damage.'],
      ['Job system link', 'Requests go into the system you use to quote and plan jobs.'],
    ],
    tools: ['Jobber', 'ServiceM8'],
  },
  'dog-groomers': {
    noun: 'a dog groomer',
    goal: 'owners can book a groom',
    question: 'Which booking systems can a dog grooming website use?',
    answer:
      'A dog grooming website can take a drop-off request with the dog’s size and coat, or connect to a grooming booking system that shows free times. New dogs often suit a request, and regulars can book straight into the diary.',
    options: [
      ['Drop-off request', 'The dog’s size, coat, temperament and preferred day. You confirm it.'],
      [
        'Live diary booking',
        'Owners choose a groom and a free time, with a deposit if you take one.',
      ],
      ['Repeat booking', 'Regulars ask for the same groom again with only a new date to pick.'],
    ],
    tools: ['MoeGo', 'Fresha'],
  },
  electricians: {
    noun: 'an electrician',
    goal: 'customers can request a visit',
    question: 'How can customers book an electrician on a website?',
    answer:
      'Customers can request a visit with the type of job, the property and the problem, or book set jobs such as safety reports from a calendar. Put your phone number first for anything urgent or unsafe.',
    options: [
      ['Visit request', 'The job, type of property, rough age and which circuit is affected.'],
      [
        'Set jobs on a calendar',
        'Safety reports and similar jobs, where the length is predictable.',
      ],
      ['Landlord repeat booking', 'Saved property details make the next booking quicker.'],
    ],
    tools: ['Jobber', 'ServiceM8'],
  },
  photographers: {
    noun: 'a photographer',
    goal: 'clients can book a shoot',
    question: 'Can clients book and pay for a shoot on a photographer’s website?',
    answer:
      'Yes, for shoots with a set length and price, such as headshots or mini sessions. Clients choose a time and can pay a deposit through your booking system. Weddings and larger jobs work better as an enquiry, because the price depends on the day.',
    options: [
      ['Shoot enquiry', 'The kind of shoot, place, date and the look they want.'],
      ['Session booking', 'Clients pick a free time for a shoot with a set length.'],
      [
        'Booking with a deposit',
        'Your booking or payment provider takes the deposit to hold the date.',
      ],
    ],
    tools: ['Light Blue', 'Calendly'],
  },
  dentists: {
    noun: 'a dental practice',
    goal: 'patients can book a visit',
    question: 'Can patients book dental appointments on a website?',
    answer:
      'Yes. Patients can request a visit for your team to confirm, or book a live slot if your practice software offers online booking. Keep medical questions out of the website form and put your phone number first for emergencies.',
    options: [
      ['Visit request', 'New or returning patient, the kind of appointment and when suits them.'],
      ['Live booking', 'Free times from your practice software, shown or linked on your own page.'],
      [
        'Quick repeat booking',
        'Returning patients book the next check-up without filling in everything again.',
      ],
    ],
    tools: ['Dentally', 'Software of Excellence'],
  },
  opticians: {
    noun: 'an optician',
    goal: 'customers can book a visit',
    question: 'Can customers book an eye examination on a website?',
    answer:
      'Yes. Customers can request a visit for your team to confirm, or book a live slot if your practice software offers online booking. Keep questions about their eyes out of the website form, and tell people with urgent problems who to call.',
    options: [
      ['Visit request', 'The kind of appointment, who it is for and when suits them.'],
      ['Live booking', 'Free times from your practice software, shown or linked on your own page.'],
      [
        'Quick repeat booking',
        'Returning customers book the next visit, or a quick adjustment, without filling in everything again.',
      ],
    ],
    tools: ['Optix', 'Ocuco'],
  },
  physiotherapists: {
    noun: 'a physiotherapy clinic',
    goal: 'patients can book a visit',
    question: 'Can patients book physiotherapy on a website?',
    answer:
      'Yes. Patients can request a visit for your team to confirm, or book a live slot if your clinic software offers online booking. Keep symptoms and medical history out of the website form, and tell people with urgent problems who to call.',
    options: [
      ['Visit request', 'The kind of appointment, who it is for and when suits them.'],
      ['Live booking', 'Free times from your clinic software, shown or linked on your own page.'],
      [
        'Quick repeat booking',
        'Returning patients pick a time for the next session without filling in everything again.',
      ],
    ],
    tools: ['Cliniko', 'TM3'],
  },
  barbershops: {
    noun: 'a barbershop',
    goal: 'customers can book a cut',
    question: 'Which booking systems can a barbershop website use?',
    answer:
      'A barbershop website can link to the booking app you already use, or show its booking panel on your own page. If you are walk-in only, the site can show opening hours and directions instead.',
    options: [
      ['Walk-ins', 'Opening hours, directions and a phone number, with nothing to manage.'],
      ['Booking button', 'Opens your booking app, where customers choose a barber and a time.'],
      [
        'Booking on your page',
        'Your app’s booking panel sits inside the website, where the app offers one.',
      ],
    ],
    tools: ['Booksy', 'Fresha', 'Square Appointments'],
  },
  'tailors-and-alterations': {
    noun: 'a tailor or alteration shop',
    goal: 'customers can book a fitting',
    question: 'How can customers book a fitting on a tailor’s website?',
    answer:
      'Customers can ask for a fitting with the garment, the change they want and the date they need it, or pick a free time from a calendar. A request is safer for wedding wear and tight deadlines, because you can check your workload first.',
    options: [
      ['Fitting request', 'The garment, alteration, deadline and preferred times.'],
      ['Live fitting calendar', 'Customers choose a free slot for a standard fitting.'],
      ['Collection reminder', 'Your booking system can remind customers about their next visit.'],
    ],
    tools: ['Square Appointments', 'Calendly'],
  },
  'car-repair-garages': {
    noun: 'a garage',
    goal: 'drivers can book an MOT',
    question: 'Which booking systems can a garage website use?',
    answer:
      'A garage website can take MOT and service bookings through an online booking tool, and use a quote form for faults that need a look first. Keeping the two apart stops a diagnosis being booked into a slot meant for an MOT.',
    options: [
      ['Repair quote request', 'The vehicle, symptoms, photos and when the driver can come in.'],
      ['MOT and service booking', 'Drivers pick a free day for work with a known length.'],
      [
        'Workshop calendar link',
        'Your garage system’s booking calendar appears on the website, where it offers one.',
      ],
    ],
    tools: ['BookMyGarage', 'Garage Services Online’s RampUp widget'],
  },
  'cleaning-companies': {
    noun: 'a cleaning company',
    goal: 'customers can ask for a quote',
    question: 'Can customers book a clean on your website?',
    answer:
      'Yes. Regular cleans with a set price can be booked online, while deep and end-of-tenancy cleans usually start with a quote request. Ask for the postcode, property size and extras, so the price you confirm covers the whole job.',
    options: [
      ['Quote request', 'The service, postcode, rooms, access and preferred day.'],
      ['Regular clean booking', 'Customers choose how often, which day and how many hours.'],
      ['Job system link', 'Bookings reach the system your team already uses for its rounds.'],
    ],
    tools: ['Jobber', 'ServiceM8'],
  },
  'gyms-and-fitness-centres': {
    noun: 'a gym',
    goal: 'members can book classes',
    question: 'Which class booking systems can a gym website use?',
    answer:
      'A gym website can show the live timetable from your gym system and let people book a class from it. New visitors can ask for a tour or a first session with a short form, without joining first.',
    options: [
      ['Tour or first visit', 'A short form with the visitor’s goals and a preferred time.'],
      ['Live class timetable', 'Classes and free places come from your gym system.'],
      ['Joining online', 'Visitors go to your gym system to choose and pay for a membership.'],
    ],
    tools: ['Glofox', 'Gymcatch', 'ClubRight'],
  },
  'consultants-and-freelancers': {
    noun: 'a freelancer or consultant',
    goal: 'clients can book a call',
    question: 'What is the simplest way to take bookings on a freelancer’s website?',
    answer:
      'The simplest way is a calendar link that shows your free times and sends a meeting invitation. If you get many calls that are not a good fit, put two or three questions in front of the calendar.',
    options: [
      ['Calendar link', 'Clients pick a free time and both of you get an invitation.'],
      ['Questions first', 'The budget, timing and type of work, before they see your calendar.'],
      ['Paid sessions', 'Clients pay when they book, through your calendar or payment provider.'],
    ],
    tools: ['Calendly', 'Google Calendar'],
  },
  'beauty-nail-and-lash-salons': {
    noun: 'a beauty, nail or lash salon',
    goal: 'clients can book treatments',
    question: 'Which booking systems can a salon website use?',
    answer:
      'A salon website can link each treatment to the booking app you already use, or show the app’s booking panel on your own page. Put patch test and cancellation information beside the treatment, before the client reaches the booking.',
    options: [
      ['Treatment enquiry', 'The treatment, preferred day and whether they are a new client.'],
      ['Booking button', 'Opens your booking app for a live choice of staff and times.'],
      ['Booking with a deposit', 'Your booking app takes the deposit, if you have switched it on.'],
    ],
    tools: ['Fresha', 'Treatwell', 'Booksy'],
  },
  'wedding-photographers': {
    noun: 'a wedding photographer',
    goal: 'couples can check a date',
    question: 'How can couples check a date with a wedding photographer online?',
    answer:
      'Couples can send a date enquiry with the venue and hours they want, and you confirm whether you are free. A consultation can be booked from a live calendar. Leave the wedding itself as an enquiry, because it needs a contract and a deposit.',
    options: [
      ['Date enquiry', 'The date, venue and hours of coverage. You reply with availability.'],
      ['Consultation booking', 'Couples pick a time for a call or a meeting.'],
      ['Studio system link', 'Enquiries or bookings go to the system you use to manage weddings.'],
    ],
    tools: ['Light Blue', 'Calendly'],
  },
  'wedding-florists': {
    noun: 'a wedding florist',
    goal: 'couples can book a consultation',
    question: 'How can couples book a wedding flower consultation online?',
    answer:
      'Couples can send the date, venue and colours with a few reference pictures, then book a consultation once you know you are free. Checking the date first saves both of you a meeting that cannot go further.',
    options: [
      ['Date and style enquiry', 'The date, venue, palette and the flowers they need.'],
      [
        'Consultation booking',
        'Couples choose a studio, phone or video meeting from your free times.',
      ],
      ['Enquiry, then calendar', 'You send the booking link once you have checked the date.'],
    ],
    tools: ['Calendly', 'Google Calendar'],
  },
  'wedding-cake-makers': {
    noun: 'a wedding cake maker',
    goal: 'couples can book a tasting',
    question: 'Can couples book a cake tasting on your website?',
    answer:
      'Yes. Tastings have a set length, so they work well on a live calendar, and a payment can be taken if you charge for them. Keep the cake order as an enquiry, because the price depends on the design, servings and delivery.',
    options: [
      ['Cake enquiry', 'The date, venue, guest count, design ideas and dietary needs.'],
      ['Tasting booking', 'Couples pick from the tasting times you have opened.'],
      ['Paid tasting', 'Your booking or payment provider takes the fee when they book.'],
    ],
    tools: ['Calendly', 'Square Appointments'],
  },
  'plumbers-and-heating-engineers': {
    noun: 'a plumber or heating engineer',
    goal: 'customers can book a service',
    question: 'How can customers book a plumber on a website?',
    answer:
      'Customers can book routine work such as a boiler service from a calendar, and send a photo quote request for everything else. Emergencies should go to your phone number, so place it above any form.',
    options: [
      ['Photo quote request', 'The job, postcode and pictures, so you can judge what it needs.'],
      ['Boiler service booking', 'Customers choose a day for work with a predictable length.'],
      ['Job system link', 'Bookings go into your job system, ready to assign to an engineer.'],
    ],
    tools: ['Jobber', 'ServiceM8'],
  },
};

const kinds = {
  threeD: {
    route: '/templates/website/3d/',
    /** How the design is named in search descriptions and structured data. */
    name: '3D website design',
    website: 'A 3D website',
    build: [
      'Your logo, colours, wording and photos in place of the sample ones',
      'A layout that works on phones, tablets and computers',
      '3D scenes prepared for phones, with text or pictures for visitors who cannot load them',
      'A domain that stays in your name',
    ],
    priceChanges: 'extra pages, custom 3D models and live connections such as booking or payments',
  },
  motion: {
    route: '/templates/website/motion/',
    name: 'Animated website design',
    website: 'An animated website',
    build: [
      'Your logo, colours, wording and photos in place of the sample ones',
      'A layout that works on phones, tablets and computers',
      'Animation that settles down for visitors whose device asks for less motion',
      'A domain that stays in your name',
    ],
    priceChanges: 'extra pages, custom animation and live connections such as booking or payments',
  },
} as const;

/** Everything a trade's page adds to its own introduction, demo and question. */
export function websiteGuide(
  kindId: keyof typeof kinds,
  industry: { slug: string; title: string; question: string; answer: string },
  alternative?: [string, string],
) {
  const booking = tradeBooking[industry.slug];
  if (!booking) throw new Error(`Missing booking options for ${industry.slug}`);
  const kind = kinds[kindId];
  const price = templatePriceLabel(kind.route);
  const from = price.replace('From', 'from');
  const audience = industry.title.split(' for ')[1].toLowerCase();
  const faqs: [string, string][] = [
    [
      `How much does ${kind.website.toLowerCase().replace('3d', '3D')} for ${booking.noun} cost?`,
      `${kind.website} for ${booking.noun} starts ${from} with FinTaxTech. The price goes up with ${kind.priceChanges}. We write the full scope and price in a proposal before any work starts.`,
    ],
    [industry.question, industry.answer],
    [booking.question, booking.answer],
  ];
  if (alternative) faqs.push(alternative);
  return {
    booking,
    build: kind.build,
    audience,
    price,
    /** In pounds, before VAT. */
    amount: templatePrices[kind.route],
    serviceType: kind.name,
    faqs,
    description: `${kind.name} for ${audience}, ${from}. See what to include, how ${booking.goal}, and a live demo to try.`,
  };
}

export const websiteGuideCopy = {
  priceLabel: 'Starting price',
  priceNote: 'The final price depends on your pages and features.',
  bookingLabel: 'What customers could do',
  paymentLabel: 'Payment',
  paymentValue: 'In three stages',
  paymentNote: `${paymentStages.websites}.`,
  buildTitle: 'What we do on every website',
  extras:
    'Domain registration, hosting and ongoing care are separate. So are the fees your booking or payment provider charges.',
  toolsNote:
    'These are separate services that you sign up for, and the account stays yours. Using another one? Send us its name and we will check what it allows.',
};
