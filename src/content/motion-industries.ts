import { motionGallery, motionTemplates } from './templates';
import type { IndustryCopy } from './three-d-industries';

const industries: Record<string, (IndustryCopy & { demoType?: string })[]> = {
  'barber-01': [
    {
      slug: 'barbershops',
      title: 'Animated Website Design for Barbershops',
      description:
        'Explore a FinTaxTech barbershop website with animated tools and a sample booking. Plan a mobile site with cuts, prices, opening hours and appointments.',
      intro:
        'FinTaxTech can build a barbershop website where customers can choose a cut, check prices and find your shop or book from their phone.',
      demo: 'The Brass Standard uses animated barber tools to introduce the shop and shows how a visitor can choose a service and try an appointment flow.',
      question: 'Can a barbershop website link to my existing booking system?',
      answer:
        'Yes. We can link to your existing booking page or explore an integration supported by your provider. Agree how you handle walk-ins, barber selection and cancellations before setting up the customer journey.',
      scope: [
        'A price list for cuts, beard trims and packages',
        'Photos of your work alongside information about the barbers',
        'Appointment links, opening hours and directions to the shop',
      ],
    },
  ],
  'tailoring-02': [
    {
      slug: 'tailors-and-alterations',
      title: 'Animated Website Design for Tailors and Alteration Shops',
      description:
        'See an animated tailoring website with scroll-driven stitching and a sample fitting journey. Plan your alteration services, timings and fitting enquiries.',
      intro:
        'FinTaxTech can build a tailoring website that shows the garments you work with, explains your alterations and helps customers prepare for a first fitting.',
      demo: 'The Fold Atelier uses a seam that stitches as visitors scroll, with garment illustrations and an example fitting request.',
      question: 'What information should customers provide before a fitting?',
      answer:
        'Ask about the garment, the alteration they want and the date they need it. Explain what to bring and confirm costs after seeing the garment where the work depends on its construction or condition.',
      scope: [
        'Services grouped by garment or alteration type',
        'Close-up photographs showing the finish of your work',
        'A fitting enquiry for garment details, deadlines and preferred times',
      ],
    },
  ],
  'automotive-03': [
    {
      slug: 'car-repair-garages',
      title: 'Animated Website Design for Garages and Mechanics',
      description:
        'Try an animated garage website with a sample quote request. FinTaxTech can build a site for servicing, MOT information and vehicle repair enquiries.',
      intro:
        'FinTaxTech can build a garage website that helps drivers find servicing and repair information and describe a problem before calling or requesting a quote.',
      demo: 'Vector Motorworks uses an animated car and a service journey drawn as a road. Visitors can try a sample enquiry for work on their vehicle.',
      question: 'Should a garage website let drivers book an MOT or request a repair quote?',
      answer:
        'Offer a booking route for work you can schedule in advance, and an enquiry route for faults that need assessment. Make it clear when the workshop needs to confirm availability or inspect the vehicle.',
      scope: [
        'Separate information for servicing, MOTs and repairs you offer',
        'Workshop opening hours, directions and a tap-to-call number',
        'A quote request that captures the vehicle and symptoms',
      ],
    },
  ],
  'cleaning-04': [
    {
      slug: 'cleaning-companies',
      title: 'Animated Website Design for Cleaning Companies',
      description:
        'Preview an animated cleaning company website with illustrated rooms and a sample quote form. Plan a site for services, coverage and property enquiries.',
      intro:
        'FinTaxTech can build a cleaning website that explains what each service includes and helps customers describe their property before you prepare a quote.',
      demo: 'Fresh Start demonstrates a scroll-driven cleaning pass through an illustrated room and a sample quote process.',
      question: 'What should a cleaning quote form ask for?',
      answer:
        'Ask for the service type, postcode, property size and preferred timing. For a move-out clean, also ask about extras such as appliances or carpets so you can confirm what the quote covers.',
      scope: [
        'Lists of tasks covered by regular, deep and end-of-tenancy cleans',
        'Service areas and customer preparation instructions',
        'A quote form with property and access details',
      ],
    },
  ],
  'gym-06': [
    {
      slug: 'gyms-and-fitness-centres',
      title: 'Animated Website Design for Gyms and Fitness Centres',
      description:
        'Explore an animated gym website with a class timetable and sample visit booking. Plan a mobile-friendly site for memberships, facilities and first visits.',
      intro:
        'FinTaxTech can build a gym website that helps prospective members compare memberships, check classes and see what to expect on their first visit.',
      demo: 'Full Circuit loads a barbell as you scroll, then introduces example memberships, a class timetable and a sample gym visit booking.',
      question: 'Can a gym website use the timetable we already manage?',
      answer:
        'It can link to or display a timetable from your current gym platform where that platform supports it. Choose who updates it and how members will see cancellations before launch.',
      scope: [
        'An easy-to-find class timetable with prices and ability levels',
        'Membership information, facilities and opening hours',
        'A first-visit or gym tour request connected to your chosen process',
      ],
    },
  ],
  'consultant-07': [
    {
      slug: 'consultants-and-freelancers',
      title: 'Animated Website Design for Consultants and Freelancers',
      description:
        'Try a motion website for freelancers and consultants with example services, case studies and a discovery call flow. Plan your personal brand website.',
      intro:
        'FinTaxTech can build a personal website that shows what you specialise in, backs it up with examples and gives prospective clients a way to discuss their project.',
      demo: 'Signature introduces a fictional consultant with a personal monogram and uses scroll-driven motion to turn a tangle into a plan, followed by a sample discovery-call flow.',
      question: 'What should a freelance consultant website show before asking people to book?',
      answer:
        'Explain who you help and what you deliver, then show a relevant case study or sample. A clear description of the first call helps clients decide whether to book and what to bring.',
      scope: [
        'A personal introduction and clearly scoped services',
        'Case studies that explain the problem, work and outcome',
        'A discovery call link or short enquiry form',
      ],
    },
  ],
  'beauty-08': [
    {
      slug: 'beauty-nail-and-lash-salons',
      title: 'Animated Website Design for Beauty, Nail and Lash Salons',
      description:
        'Try an animated beauty salon website with treatment information and a sample booking. Plan your nail, lash and brow menu and appointment journey.',
      intro:
        'FinTaxTech can build a salon website that makes treatments, prices and preparation instructions clear before customers choose an appointment.',
      demo: 'Top Coat paints its name with an animated polish bottle and illustrates manicure, lash and brow treatments before taking visitors through a sample booking.',
      question: 'How should a salon website help customers choose an appointment?',
      answer:
        'Group similar treatments and show the duration, price and preparation for each. Put any patch-test information next to the relevant treatment and link customers to the right booking option.',
      scope: [
        'A treatment menu covering services, durations and prices',
        'A gallery and client instructions for selected treatments',
        'Appointment links that match your staff and the treatments you offer',
      ],
    },
  ],
  'wedding-09': [
    {
      slug: 'wedding-photographers',
      demoType: 'photographer',
      title: 'Animated Website Design for Wedding Photographers',
      description:
        'Explore an animated wedding photography website with a portfolio, sample packages and a date enquiry. Plan your own photography website with FinTaxTech.',
      intro:
        'FinTaxTech can build a wedding photographer website that shows how you cover a whole day, explains your packages and helps couples enquire about their date.',
      demo: 'The photographer version of Save the Date uses an animated camera shutter, with example packages and a sample date checker.',
      question: 'What should a wedding photographer’s date enquiry collect?',
      answer:
        'Collect the date, planned venue and the hours of coverage the couple has in mind. Confirm availability directly and explain what happens between the enquiry and a confirmed booking.',
      scope: [
        'Wedding galleries showing a range of moments and venues',
        'Coverage options and what couples receive after the wedding',
        'A date enquiry that captures the venue and preferred hours',
      ],
    },
    {
      slug: 'wedding-florists',
      demoType: 'florist',
      title: 'Animated Website Design for Wedding Florists',
      description:
        'Preview an animated wedding florist website with a bouquet that builds as you scroll. Plan galleries, flower packages and venue enquiries with FinTaxTech.',
      intro:
        'FinTaxTech can build a wedding florist website that helps couples see your style, explore ceremony and reception flowers and share a brief before the first consultation.',
      demo: 'The florist version of Save the Date builds a bouquet as visitors scroll and offers a sample wedding date enquiry.',
      question: 'What should couples include in a wedding flower enquiry?',
      answer:
        'Ask for the wedding date, venue, colour preferences and the arrangements they need. A few reference images can help you discuss the style and what is practical for the season and venue.',
      scope: [
        'Galleries for bouquets, ceremony flowers and reception installations',
        'Information on seasonal choices, delivery and setup',
        'A consultation enquiry about venue, palette and types of arrangements',
      ],
    },
    {
      slug: 'wedding-cake-makers',
      demoType: 'cakes',
      title: 'Animated Website Design for Wedding Cake Makers',
      description:
        'Explore an animated wedding cake website with a cake that builds on scroll. Plan your design gallery, flavour information and date enquiries with FinTaxTech.',
      intro:
        'FinTaxTech can build a wedding cake website that helps couples explore your designs and flavours and send the details needed for an initial quote.',
      demo: 'The cake maker version of Save the Date builds a cake as visitors scroll and lets couples try a sample date enquiry.',
      question: 'What should a wedding cake enquiry include?',
      answer:
        'Ask for the date, venue, approximate guest count and design preferences. Give couples a way to raise dietary requirements so you can discuss what your kitchen can accommodate before confirming the order.',
      scope: [
        'A design gallery and information on sizes, servings and flavours',
        'Delivery, setup and tasting information',
        'A date enquiry covering guest count and requested design',
      ],
    },
  ],
  'plumbing-10': [
    {
      slug: 'plumbers-and-heating-engineers',
      title: 'Animated Web Design for Plumbers and Heating Engineers',
      description:
        'Try an animated plumbing website with a photo quote demo and boiler service reminder. Plan a site for service areas, calls and job enquiries.',
      intro:
        'FinTaxTech can build a plumbing and heating website that puts your phone number and service area within easy reach and helps customers describe routine jobs clearly.',
      demo: 'Copperwell uses falling water drops and a flickering flame, with a sample photo quote request and boiler service reminder.',
      question: 'How should a plumbing website handle urgent and routine enquiries?',
      answer:
        'Show how to call and when someone answers, then use a separate form for routine jobs. Ask for the postcode, type of issue and useful photos if your team can receive them securely.',
      scope: [
        'Service areas, opening hours and a prominent phone link',
        'Pages covering the plumbing and heating jobs you offer',
        'A quote request or service reminder flow matched to your process',
      ],
    },
  ],
};

export const motionIndustryPages = motionTemplates.flatMap((template) => {
  const guides = industries[template.id];
  if (!guides?.length) throw new Error(`Missing motion industry page for ${template.id}`);
  return guides.map((industry) => ({
    ...industry,
    template,
    route: `${motionGallery.route}${industry.slug}/`,
    demoHref: industry.demoType
      ? `${template.route}?${new URLSearchParams({ type: industry.demoType })}`
      : template.route,
  }));
});
