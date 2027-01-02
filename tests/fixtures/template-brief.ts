import { emptyBrief } from '../../src/lib/client-brief/rules';
import {
  colourOptions,
  filesFieldId,
  logoOptions,
  ownWords,
  qualificationOptions,
  reviewOptions,
  templateName,
  useSample,
} from '../../src/content/template-brief';
import { templateBriefSchemas } from '../../src/content/template-briefs';
import { keepSteps, writeSteps } from '../../src/content/template-briefs/shared';
import type { BriefAnswers } from '../../src/lib/client-brief/types';

// Made-up details for every template brief, used by unit and browser tests.
// Some values are typed loosely on purpose (dd2 4dx, 1 h 30, £ 15) to exercise tidying.
type Rows = Record<string, Record<string, string>[]>;
export const weeklyHours = [
  { status: 'Open', opens: '09:00', closes: '18:00' },
  { status: 'Open', opens: '09:00', closes: '18:00' },
  { status: 'Open', opens: '09:00', closes: '18:00' },
  { status: 'Open', opens: '09:00', closes: '20:00', note: 'Late night Thursday' },
  { status: 'Open', opens: '09:00', closes: '18:00' },
  { status: 'Open', opens: '09:00', closes: '16:00' },
  { status: 'Closed' },
];
export const groupedHours = [
  ['Monday – Wednesday', '09:00 – 18:00'],
  ['Thursday', '09:00 – 20:00 (Late night Thursday)'],
  ['Friday', '09:00 – 18:00'],
  ['Saturday', '09:00 – 16:00'],
  ['Sunday', 'Closed'],
];
export const barberServices = [
  {
    name: 'Skin fade',
    description: 'Clipper fade blended to the skin',
    duration: '40',
    price: '£18',
  },
  {
    name: 'Scissor cut',
    description: 'Cut and finish by hand',
    duration: '45 mins',
    price: '£ 20',
  },
  {
    name: 'Beard trim',
    description: 'Shape-up with a hot towel',
    duration: '20 min',
    price: '£12',
  },
  {
    name: 'Cut & beard',
    description: 'Any cut with a beard trim',
    duration: '1 h 10',
    price: 'from £28',
  },
];
export const barberReview = {
  name: 'Sam T.',
  text: 'Best fade I’ve had in years — Jay takes his time & it shows.',
  stars: '5',
  source: 'Google',
};

const fixtures: Record<
  string,
  { name: string; answers: BriefAnswers; rows: Rows; files: string[] }
> = {
  'barber-01': {
    name: "Jay's Cuts & Co",
    answers: {
      barberServicesSource: ownWords,
      barberBooking: 'Online booking link',
      bookingLink: 'https://booking.example/jays-cuts',
      barberRitualSource: keepSteps,
      barberLookbookSource: ownWords,
      hasReviews: reviewOptions.yes,
      reviewPermission: true,
      colours: colourOptions.own,
      brandColour: '#1F3A5F',
      accentColour: '#D9A441',
    },
    rows: {
      barberServices: barberServices,
      barberLookbook: [{ label: 'Skin fade' }, { label: 'Crop' }],
      reviews: [barberReview],
    },
    files: ['Logo', 'Gallery / work photos (up to 6)'],
  },
  'tailoring-02': {
    name: 'Needle & Thread Alterations',
    answers: {
      tailoringServicesSource: ownWords,
      tailoringAppointments: 'Both — appointments and walk-ins',
      tailoringProcessSource: keepSteps,
      tailoringWorkSource: ownWords,
    },
    rows: {
      tailoringServices: [
        {
          name: 'Trouser hems',
          description: 'Taken up or let down, keeping the original hem where possible',
          price: 'from £ 15',
          turnaround: '3–5 days',
        },
        {
          name: 'Dress alterations',
          description: 'Taken in or let out at the seams',
          price: 'By consultation',
        },
        { name: 'Zip replacement', description: 'Jackets, trousers and skirts', price: '£22' },
      ],
      tailoringWork: [
        { title: 'The wedding suit', caption: 'Sleeves shortened by two centimetres' },
        { title: 'The summer dress', caption: 'Taken in at the waist' },
        { title: 'The winter coat', caption: 'A new lining and buttons' },
      ],
    },
    files: ['Before-and-after photos (up to 3 pairs)'],
  },
  'automotive-03': {
    name: 'Tay Motor Works',
    answers: {
      automotiveServicesSource: ownWords,
      automotiveMot: 'Yes — we are a DVSA-approved MOT testing station',
      automotiveMakes: 'Ford  and Vauxhall specialists',
      automotiveExtras: ['Courtesy car'],
      automotiveProcessSource: keepSteps,
      automotiveWorkSource: useSample,
    },
    rows: {
      automotiveServices: [
        {
          name: 'MOT',
          description: 'Annual MOT test while you wait',
          job: 'A fixed-price job, like an MOT or service',
          price: 'From £45',
        },
        {
          name: 'Brakes',
          description: 'Pads, discs and brake fluid checked',
          job: 'A repair that depends on the car (always shows Free quote)',
          price: '£ 90',
        },
        {
          name: 'Tyres',
          description: 'Budget and premium tyres fitted',
          job: 'A fixed-price job, like an MOT or service',
          price: '£ 60',
        },
        {
          name: 'Diagnostics',
          description: 'Warning lights read and explained',
          job: 'A fixed-price job, like an MOT or service',
          price: 'From £40',
        },
      ],
    },
    files: ['Workshop photos (up to 3 before-and-after pairs)', 'Team photos'],
  },
  'cleaning-04': {
    name: 'Sparkle & Shine Dundee',
    answers: {
      cleaningServicesSource: ownWords,
      cleaningProducts: 'Either — customers choose',
      cleaningProcessSource: writeSteps,
      cleaningWorkSource: useSample,
      cleaningFaqSource: ownWords,
    },
    rows: {
      cleaningServices: [
        {
          name: 'Weekly clean',
          type: 'Regular cleaning',
          description: 'Kitchen, bathrooms, dusting and floors',
          price: '£18 per hour',
          detail: '2-hour minimum',
        },
        {
          name: 'Deep clean',
          type: 'One-off',
          description: 'Skirting boards, cupboards and corners',
          price: 'From £120',
          detail: 'Scope agreed first',
        },
        {
          name: 'Office clean',
          type: 'Small office',
          description: 'Desks, kitchens and washrooms',
          price: 'by quotation',
          detail: 'After a walkthrough',
        },
      ],
      cleaningProcess: [
        { title: 'Tell us about your home', line: 'Rooms, pets and how often you need us.' },
        { title: 'Agree a checklist', line: 'We confirm the price before the first visit.' },
        { title: 'Enjoy the time back', line: 'Same cleaner each week where we can.' },
      ],
      cleaningFaq: [
        { question: 'Do I need to be home?', answer: 'No. Many customers leave a key.' },
        { question: 'Do you bring products?', answer: 'Yes, or we can use yours.' },
        { question: 'Can I skip a week?', answer: 'Yes, with 48 hours’ notice.' },
      ],
    },
    files: ['Photos of your work (up to 3)'],
  },
  'juice-bar-05': {
    name: 'Squeeze & Co',
    answers: {
      juiceMenuSource: ownWords,
      juiceOrdering: 'Both',
      juiceAllergens: true,
    },
    rows: {
      juiceMenu: [
        {
          name: 'Berry start',
          ingredients: 'Strawberry, banana & oat drink',
          line: 'Pink and never in a rush.',
          price: '£5',
          tone: 'Berry',
        },
        {
          name: 'Sunrise',
          ingredients: 'Mango, orange & ginger',
          line: 'Everyone’s first order.',
          price: '£4.50',
          tone: 'Mango',
        },
        {
          name: 'Big green',
          ingredients: 'Spinach, apple & pineapple',
          line: 'Looks serious, tastes like a holiday.',
          price: '£5.20',
          tone: 'Green',
        },
        {
          name: 'Purple patch',
          ingredients: 'Blueberry, strawberry & apple',
          line: 'A little bit mysterious.',
          price: '£ 6',
          tone: 'Purple',
        },
      ],
    },
    files: ['Menu or product photos (up to 8)'],
  },
  'kitchens-13': {
    name: 'Grain & Grout',
    answers: {
      kitchensRooms: 'Kitchens and bathrooms',
      kitchensStylesSource: ownWords,
      kitchensVisits: 'Both',
    },
    rows: {
      kitchensStyles: [
        { name: 'Painted shaker', line: 'Classic doors, painted any colour you like.' },
        { name: 'Walnut slab', line: 'Plain walnut fronts with a stone top.' },
        { name: 'Wet room', line: 'Walk-in shower, wall-hung vanity, no lip to trip on.' },
      ],
    },
    files: ['Photos of finished kitchens or bathrooms (up to 8)'],
  },
  'gym-06': {
    name: 'Iron & Oak Fitness',
    answers: {
      gymServicesSource: ownWords,
      gymMembershipsSource: ownWords,
      gymFirstVisit: 'A paid day pass',
      gymDayPass: '£ 8',
      gymTimetableSource: 'I’ll add my classes',
      gymFacilitiesSource: ownWords,
      gymFacilities: ['Free weights & racks', 'Cardio zone', 'Other'],
      gymFacilitiesOther: 'Sauna',
      gymProcessSource: keepSteps,
      gymFaqSource: useSample,
    },
    rows: {
      gymServices: [
        {
          name: 'Gym floor',
          type: 'Train your way',
          description: 'Racks, free weights and cardio',
          price: 'From £25 per month',
          detail: 'Off-peak option',
        },
        {
          name: 'Classes',
          type: 'Train together',
          description: 'Spin, circuits and kettlebells',
          price: '£6 per class',
          detail: 'Included with Anytime',
        },
        {
          name: 'Induction',
          type: 'Start here',
          description: 'A coach shows you the kit',
          price: 'free',
          detail: 'With any membership',
        },
      ],
      gymMemberships: [
        {
          name: 'Anytime',
          price: '£35',
          period: '/ month',
          note: 'All opening hours',
          perk1: 'Gym floor',
          perk2: 'All classes',
          popular: 'Yes',
        },
        {
          name: 'Day pass',
          price: '£8',
          period: '/ visit',
          note: 'Try it out',
          perk1: 'Gym floor',
          popular: 'No',
        },
      ],
      gymTimetable: [
        { day: 'Tuesday', time: '18:30', name: 'Spin', length: '45' },
        { day: 'Monday', time: '19:00', name: 'Kettlebells', length: '1 h' },
        { day: 'Monday', time: '07:00', name: 'Circuits', length: '45 mins' },
      ],
    },
    files: ['Gym floor and studio photos (up to 3)', 'Coach or team photos'],
  },
  'consultant-07': {
    name: 'Rowan Hart Bookkeeping',
    answers: {
      consultantRole: 'Bookkeeper',
      consultantServicesSource: ownWords,
      consultantClientsSource: ownWords,
      consultantCasesChoice: 'Yes — real ones, with my clients’ permission',
      consultantCasesPermission: true,
      consultantAboutSource: ownWords,
      consultantAbout:
        'I help small firms keep their books tidy.\n\nMost clients stay for years because the monthly routine just works.',
      consultantCallSource: ownWords,
      consultantCallLength: '30 minutes',
      consultantCallDays: ['Tuesday', 'Thursday'],
      consultantTopicsSource: useSample,
    },
    rows: {
      consultantServices: [
        {
          name: 'Monthly bookkeeping',
          type: 'Ongoing',
          description: 'Your books kept up to date each month',
          price: 'From £150 per month',
          note: 'Rolling monthly',
        },
        {
          name: 'Year-end tidy-up',
          type: 'One-off',
          description: 'Records ready for your accountant',
          price: 'From £400',
          note: 'Scope agreed first',
        },
        {
          name: 'Software set-up',
          type: 'Project',
          description: 'Xero or QuickBooks set up properly',
          price: 'by quotation',
          note: 'Online or in person',
        },
      ],
      consultantClients: [{ label: 'Trades & local services' }, { label: 'Family businesses' }],
      consultantCases: [
        {
          sector: 'Local café',
          title: 'From shoebox to monthly routine',
          problem: 'Receipts piled up for months.',
          outcome: 'A routine the owner follows in an hour.',
        },
      ],
    },
    files: ['Portrait photo (for About me)'],
  },
  'beauty-08': {
    name: 'Polished & Pretty',
    answers: {
      beautyTreatmentsSource: ownWords,
      beautyTechniciansSource: 'I’ll add my technicians',
      beautyPolicySource: ownWords,
      beautyPolicy:
        'A £10 deposit secures your appointment. Please give 24 hours’ notice to cancel.',
      beautyPatchTest: true,
      beautyVouchers: 'Yes, we sell gift vouchers',
      beautyVoucherFrom: '£ 20',
      beautyAftercareSource: useSample,
    },
    rows: {
      beautyTreatments: [
        {
          group: 'Nails',
          name: 'Gel manicure',
          description: 'Shaped and finished in gel',
          duration: '45',
          price: '£28',
        },
        {
          group: 'Nails',
          name: 'Nail art',
          description: 'Dots, French tips or chrome',
          duration: '+15',
          price: 'From £5',
        },
        {
          group: 'Lashes',
          name: 'Classic lashes',
          description: 'One extension per natural lash',
          duration: '1 h 30',
          price: '£45',
        },
        {
          group: 'Lashes',
          name: 'Lash lift',
          description: 'Your own lashes lifted and tinted',
          duration: '60',
          price: '£40',
        },
        {
          group: 'Brows',
          name: 'Brow shape',
          description: 'Waxed and tidied',
          duration: '20',
          price: '£14',
        },
        {
          group: 'Extras',
          name: 'Bridal trial',
          description: 'Nails and lashes before the day',
          duration: '2 h',
          price: 'POA',
        },
      ],
      beautyTechnicians: [{ name: 'Amira', specialism: 'Lashes' }, { name: 'Jess' }],
    },
    files: ['Treatment photos — nails, lashes, brows (up to 6)', 'Salon photos'],
  },
  'wedding-09': {
    name: 'Bloom & Bough Flowers',
    answers: {
      weddingType: 'Florist',
      weddingBadgeSource: ownWords,
      weddingBadge: 'Now booking 2027 weddings',
      weddingPackagesSource: ownWords,
      weddingGallerySource: ownWords,
      weddingProcessSource: keepSteps,
      weddingFaqSource: useSample,
      weddingFairs: 'Yes, add our wedding fairs',
    },
    rows: {
      weddingPackages: [
        {
          name: 'Bridal bouquet',
          price: '£ 180',
          detail: 'Seasonal flowers',
          item1: 'Consultation',
          item2: 'Delivery',
          popular: 'No',
        },
        {
          name: 'Ceremony flowers',
          price: '£650',
          detail: 'Bouquets and buttonholes',
          item1: 'Two bouquets',
          item2: 'Six buttonholes',
          item3: 'Arch flowers',
          popular: 'Yes',
        },
        {
          name: 'The whole day',
          price: '£1,400',
          detail: 'Ceremony to reception',
          item1: 'Everything above',
          item2: 'Table flowers',
          popular: 'No',
        },
      ],
      weddingGallery: [
        { label: 'Bridal bouquets' },
        { label: 'Buttonholes' },
        { label: 'Ceremony arch' },
        { label: 'Table centres' },
        { label: 'Flower crowns' },
        { label: 'Cake flowers' },
      ],
      weddingFairDates: [
        { event: 'Perth Wedding Fair', date: 'Sunday 14 March 2027', place: 'Perth Concert Hall' },
      ],
    },
    files: ['Portfolio photos (up to 6)'],
  },
  'plumbing-10': {
    name: 'Tayside Pipe & Boiler',
    answers: {
      plumbingServicesSource: ownWords,
      plumbingGasSafe: 'Yes — our engineers are Gas Safe registered',
      plumbingProcessSource: writeSteps,
      plumbingReminders: 'Yes — we’ll message customers when their service is due',
      plumbingFaqSource: useSample,
    },
    rows: {
      plumbingServices: [
        { name: 'Boiler repairs', description: 'No heat or hot water, fixed  fast' },
        { name: 'Boiler servicing', description: 'A yearly safety check' },
        { name: 'Leaks & bursts', description: 'From drips to ceilings' },
        { name: 'Bathrooms', description: 'Showers, toilets and full fits' },
      ],
      plumbingProcess: [
        { title: 'Send a photo', line: 'Snap the problem and add your postcode.' },
        { title: 'Get a fixed quote', line: 'You know the price before we start.' },
        { title: 'We fix it', line: 'Dust sheets down and tidied up after.' },
      ],
    },
    files: ['Photos of your work (up to 6)', 'Van photos'],
  },
  'pasta-14': {
    name: 'Bowl Street Pasta',
    answers: {
      pastaMenuSource: ownWords,
      pastaOrdering: 'Order ahead for collection',
    },
    rows: {
      pastaMenu: [
        { name: 'The Usual', line: 'Tomato rigatoni with  chicken', price: '£9' },
        { name: 'Green One', line: 'Pesto fusilli and spinach', price: '£8.50' },
        { name: 'Hot Shells', line: 'Arrabbiata conchiglie', price: '£9' },
        { name: 'Mac Night', line: 'Four-cheese macaroni', price: '£8' },
      ],
    },
    files: ['Food photos (up to 8)', 'Shop or counter photos'],
  },
  'repairs-15': {
    name: 'Bench Mark Repairs',
    answers: {
      repairsFixesSource: ownWords,
      repairsBooking: 'Drop-off or wait in store',
    },
    rows: {
      repairsFixes: [
        { device: 'Phone', q: 'Cracked screen?', a: 'Bring it in and  we will show you the part.' },
        { device: 'Laptop', q: 'Noisy fan?', a: 'Usually dust. We clean it out.' },
        { device: 'Watch', q: 'Snapped strap?', a: 'New strap, same pins.' },
        { device: 'Controller', q: 'Stick drift?', a: 'We fit a fresh stick.' },
      ],
    },
    files: ['Bench or repair photos (up to 6)', 'Shopfront or counter photos'],
  },  'driving-16': {
    name: 'Clutch & Co Driving',
    answers: {
      drivingLessonsSource: ownWords,
      drivingGearbox: 'Manual and automatic',
    },
    rows: {
      drivingLessons: [
        { name: 'First lessons', line: 'Quiet roads  first, main roads later.' },
        { name: 'Refreshers', line: 'Back behind the wheel at your pace.' },
        { name: 'Motorway', line: 'Slip roads and lane discipline.' },
      ],
    },
    files: ['Photos of your tuition car (up to 4)', 'Instructor photos'],
  },
  'consulting-17': {
    name: 'Calder Business Help',
    answers: {
      consultingAreasSource: ownWords,
      consultingVoice: '“I”: just me',
    },
    rows: {
      consultingAreas: [
        { label: 'Cash flow', problem: 'Never sure what is in the bank.', help: 'A weekly  ten-minute look at money in and out.' },
        { label: 'Hiring', problem: 'I hire in a panic.', help: 'A simple way to plan the next hire.' },
        { label: 'Focus', problem: 'Too many ideas at once.', help: 'One page on what comes first.' },
      ],
    },
    files: ['Photos of where you meet people (up to 4)', 'Photos of you or your team'],
  },
  'garden-18': {
    name: 'Fernside Gardening',
    answers: {
      gardenScope: 'Garden care and landscaping',
      gardenTidySource: ownWords,
      gardenNewSource: ownWords,
    },
    rows: {
      gardenTidy: [
        { label: 'Mowing', line: 'Every other week from spring to autumn.' },
        { label: 'Hedges', line: 'Cut twice a year and the clippings taken away.' },
      ],
      gardenNew: [
        { label: 'Turf', line: 'Ground dug over, levelled and turfed.' },
        { label: 'Raised beds', line: 'Sleeper beds for veg, filled and ready.' },
      ],
    },
    files: ['Photos of gardens you’ve worked on (up to 6)', 'Photos of you or your team'],
  },
  'accounts-19': {
    name: 'Moorside Books',
    answers: {
      accountsServicesSource: ownWords,
      accountsMeet: 'Video and phone only',
    },
    rows: {
      accountsServices: [
        { label: 'Bookkeeping', line: 'Monthly books  kept up to date.' },
        { label: 'Payroll', line: 'Payslips for small teams.' },
        { label: 'Self Assessment', line: 'Your tax return, done with you.' },
      ],
    },
    files: ['Photos of where you meet clients (up to 4)', 'Photos of you or your team'],
  },
  'joinery-20': {
    name: 'Ridge & Rebate',
    answers: {
      joineryPiecesSource: ownWords,
      joineryVisits: 'Customers send sizes and photos first, then we visit',
    },
    rows: {
      joineryPieces: [
        { label: 'Alcove units', line: 'Cupboards and shelves cut to your walls.' },
        { label: 'Wardrobes', line: 'Built in, floor  to ceiling.' },
        { label: 'Tables', line: 'Solid timber, made to seat your family.' },
        { label: 'Window seats', line: 'Storage under, cushion on top.' },
        { label: 'Bookcases', line: 'Housed shelves, no pegs.' },
      ],
    },
    files: ['Photos of pieces you’ve made (up to 6)', 'Photos of you, your team or the workshop'],
  },
  'design-21': {
    name: 'Fold & Frame',
    answers: {
      designOffer: 'Design and video',
      designServicesSource: ownWords,
      designVideoServicesSource: useSample,
    },
    rows: {
      designServices: [
        { label: 'Logos', line: 'Simple marks  that work small.' },
        { label: 'Guidelines', line: 'One page, not fifty.' },
        { label: 'Social graphics', line: 'Templates you can fill in.' },
        { label: 'Packaging', line: 'Labels and sleeves.' },
        { label: 'Signs', line: 'Fascias and van sides.' },
        { label: 'Digital', line: 'Banners and icons.' },
      ],
    },
    files: ['Finished work you have permission to show (up to 8)', 'A photo of you or your studio'],
  },
  'roofing-22': {
    name: 'Up & Over Roofing',
    answers: {
      roofingServicesSource: ownWords,
      roofingVisits: 'We come and look, then write down what we found',
    },
    rows: {
      roofingServices: [
        { label: 'Leaks', line: 'We find where it  gets in.' },
        { label: 'New roofs', line: 'Stripped back and done again.' },
        { label: 'Flat roofs', line: 'Extensions, garages and dormers.' },
        { label: 'Gutters', line: 'Cleared, mended or replaced.' },
        { label: 'Chimneys', line: 'Lead, pointing and pots.' },
        { label: 'Roof windows', line: 'Fitted and flashed in.' },
        { label: 'Moss', line: 'Brushed off by hand.' },
      ],
    },
    files: ['Photos of roofs you’ve worked on (up to 8)', 'Photos of you, your team or the van'],
  },
  'grooming-23': {
    name: 'Scrub & Tumble',
    answers: {
      groomingServicesSource: ownWords,
      groomingVisits: 'Owners drop the dog off and collect it later',
    },
    rows: {
      groomingServices: [
        { label: 'The works', line: 'Bath to  bandana.' },
        { label: 'Bath', line: 'Washed, dried and brushed.' },
        { label: 'First visit', line: 'A short one for puppies.' },
        { label: 'Tidy', line: 'Face, feet and bottom.' },
        { label: 'Nails', line: 'Just the tips.' },
        { label: 'De-shed', line: 'Out with the undercoat.' },
        { label: 'Hand-strip', line: 'For wiry coats.' },
      ],
    },
    files: [
      'Photos of dogs you’ve groomed, with their owners’ permission (up to 8)',
      'Photos of you, your team or your salon',
    ],
  },
  'electrical-24': {
    name: 'Kettle & Son Electrical',
    answers: {
      electricalServicesSource: ownWords,
      electricalClients: 'Homes, landlords and small businesses',
    },
    rows: {
      electricalServices: [
        { label: 'Faults', line: 'We  find it, then fix it.' },
        { label: 'New boards', line: 'Out with the fuse wire.' },
        { label: 'Rewires', line: 'One room or the lot.' },
        { label: 'Sockets', line: 'Where you need them.' },
        { label: 'EV chargers', line: 'Board checked first.' },
        { label: 'Reports', line: 'Each circuit in turn.' },
        { label: 'Outside', line: 'Lights, sheds and sockets.' },
      ],
    },
    files: [
      'Photos of boards and jobs you’ve finished, with the owner’s permission (up to 8)',
      'Photos of you, your team or the van',
    ],
  },
  'photography-25': {
    name: 'Marsh & Moss Photography',
    answers: { photographyShootsSource: ownWords },
    rows: {
      photographyShoots: [
        { name: 'Portraits', line: 'We  walk, we talk, I click.' },
        { name: 'Families', line: 'Bring snacks.' },
        { name: 'Headshots', line: 'Ten faces, one lunch break.' },
        { name: 'Weddings', line: 'I stay out of the way.' },
        { name: 'Events', line: 'Back of the room.' },
        { name: 'Products', line: 'One item at a time.' },
        { name: 'Food', line: 'Shot before it wilts.' },
        { name: 'Property', line: 'Lights on, bins out.' },
      ],
    },
    files: [
      'Your best photos, two to four for each kind of shoot, with permission from everyone in them',
      'A photo of you, if you can bear it',
    ],
  },
  'dental-26': {
    name: 'Hazel Street Dental',
    answers: { dentalTreatmentsSource: ownWords },
    rows: {
      dentalTreatments: [
        { name: 'Check-ups', line: 'A look  round, then a plain answer.' },
        { name: 'Hygienist', line: 'A clean and a polish.' },
        { name: 'Fillings', line: 'We show you first.' },
        { name: 'Crowns', line: 'A cap for a weak tooth.' },
        { name: 'Implants', line: 'We start with a chat.' },
        { name: 'Whitening', line: 'If it suits you.' },
        { name: 'Aligners', line: 'Clear trays, small steps.' },
        { name: 'Emergencies', line: 'Ring us early.' },
      ],
    },
    files: [
      'Photos of the practice: the front door, the waiting room and the team, with permission',
    ],
  },
  'optical-27': {
    name: 'Alder Lane Opticians',
    answers: { opticalServicesSource: ownWords },
    rows: {
      opticalServices: [
        { name: 'Eye examinations', line: 'A proper look,  then a plain answer.' },
        { name: 'Contact lenses', line: 'We show you how.' },
        { name: 'Frame styling', line: 'Honest opinions, kindly put.' },
        { name: 'Sunglasses', line: 'Your prescription, tinted.' },
        { name: 'Repairs', line: 'Pop in. It takes minutes.' },
        { name: 'Collections', line: 'Try them on before you go.' },
      ],
    },
    files: ['Photos of the shop: the window, the counter and the frames you’re proudest of'],
  },
  'physio-28': {
    name: 'Canal Street Physio',
    answers: { physioHelpSource: ownWords },
    rows: {
      physioHelp: [
        { name: 'Knees', line: 'We’ll watch you walk,  then talk.' },
        { name: 'Shoulders', line: 'We start with how yours moves.' },
        { name: 'Ankles and feet', line: 'Bring your usual shoes.' },
        { name: 'Backs and necks', line: 'We’ll look at how you bend.' },
        { name: 'Sports injuries', line: 'Tell us what you play.' },
        { name: 'After an operation', line: 'Bring your notes.' },
        { name: 'Work aches', line: 'Tell us about your day.' },
      ],
    },
    files: ['Photos of the clinic: the front door, the waiting area and the rooms'],
  },

};
export const templateIds = Object.keys(fixtures);

const rows = (values: Record<string, string>[]) =>
  values.map((row, index) => ({ id: `row-${index}`, values: { ...row } }));

// A complete, valid brief for one template: shared answers plus that template's own.
export function completeTemplateBrief(id = 'barber-01') {
  const fixture = fixtures[id];
  const slug = fixture.name.toLowerCase().replace(/[^a-z]+/g, '');
  const state = emptyBrief();
  state.answers = {
    templateChoice: templateName(id),
    ref: 'L-TEST',
    businessName: fixture.name,
    businessArea: 'Dundee',
    heroSource: ownWords,
    heroLine: 'Friendly, local and  easy to book.',
    introSource: useSample,
    contactPhone: '01382 000000',
    whatsapp: 'Same as my phone number',
    contactEmail: `hello@${slug}.example`,
    addressChoice: 'Show my address',
    street: '79 Yarrow Terrace',
    town: 'Dundee',
    postcode: 'dd2 4dx',
    hoursSource: ownWords,
    instagram: `https://instagram.com/${slug}.example`,
    googleProfile: 'I need one',
    colours: colourOptions.template,
    logo: logoOptions.monogram,
    hasReviews: reviewOptions.no,
    hasQualifications: qualificationOptions.no,
    [filesFieldId(templateBriefSchemas[id])]: fixture.files,
    approve: true,
    ...fixture.answers,
  };
  state.rows = {
    hours: rows(weeklyHours),
    ...Object.fromEntries(Object.entries(fixture.rows).map(([key, value]) => [key, rows(value)])),
  };
  return state;
}
