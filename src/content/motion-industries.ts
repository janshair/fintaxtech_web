import { motionGallery, motionTemplates } from './templates';
import type { IndustryCopy } from './three-d-industries';
import { templatePriceLabel } from './pricing';
import { websiteGuide } from './website-guides';

interface MotionIndustry extends IndustryCopy {
  demoType?: string;
  threeDQuestion: string;
  threeDExample: string;
}

const industries: Record<string, MotionIndustry[]> = {
  'barber-01': [
    {
      slug: 'barbershops',
      threeDQuestion: 'Can you build a 3D website for my barbershop?',
      threeDExample: 'Let customers rotate a model head to compare the sides and back of a fade before choosing a cut.',
      title: 'Animated Website Design for Barbershops',
      headline: 'Make the right cut easy to book',
      intro:
        'A regular knows what to ask for. A first-time visitor might need a photo, a price and a sense of how long the cut takes. We can show all three beside your booking link.',
      prompt: 'Which services do new customers often mix up?',
      demo: 'The Brass Standard uses animated barber tools to introduce the shop and shows how a visitor can choose a service and try an appointment flow.',
      question: 'What if my barbershop takes walk-ins as well as bookings?',
      answer:
        'Show walk-in hours beside the booking link. Explain which cuts need an appointment, how customers can choose a barber and what to do if they need to cancel.',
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
      threeDQuestion: 'How could a 3D website help my tailoring clients?',
      threeDExample: 'Show how a jacket looks from the front, side and back. Clients could compare lapel shapes before requesting a fitting.',
      title: 'Animated Website Design for Tailors and Alteration Shops',
      headline: 'Get the garment and the deadline in the first enquiry',
      intro:
        'A trouser hem and a wedding dress call for different appointments. We can show close-ups of each type of work and ask what needs altering, when it’s needed and whether a fitting is required.',
      prompt: 'Which jobs need a fitting before you can quote?',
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
      threeDQuestion: 'Can my garage website show repairs in 3D?',
      threeDExample: 'Let drivers explore a model of a braking system to understand what a service covers before asking for a quote.',
      title: 'Animated Website Design for Garages and Mechanics',
      headline: 'Give your service desk a head start',
      intro:
        'A driver who needs an MOT already knows what to book. Someone hearing a rattle needs to describe it. We can separate routine bookings from repair enquiries and collect the details your workshop uses.',
      prompt: 'Which jobs can drivers book directly?',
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
      threeDQuestion: 'What could a 3D website show my cleaning customers?',
      threeDExample: 'Let customers explore a sample kitchen and tap the oven, cupboards or worktops to see what each cleaning package covers.',
      title: 'Animated Website Design for Cleaning Companies',
      headline: 'Make “How much for a clean?” easier to answer',
      intro:
        'A weekly clean and an end-of-tenancy clean can cover the same rooms but take very different amounts of time. Show what’s included, check the area and ask about the property before you quote.',
      prompt: 'Which extras affect your quotes most?',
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
      threeDQuestion: 'Can you build a 3D website for my gym?',
      threeDExample: 'Let prospective members explore your gym floor, find the free weights and see where classes take place before booking a tour.',
      title: 'Animated Website Design for Gyms and Fitness Centres',
      headline: 'Give a first-time visitor a reason to walk in',
      intro:
        'Can a beginner join after work? Show suitable classes, times and costs together, then offer a tour or induction so someone can try the gym before choosing a membership.',
      prompt: 'Which first visit would you recommend to a beginner?',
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
      threeDQuestion: 'How could a consultant use a 3D website?',
      threeDExample: 'Show how a project moves between teams with an interactive model. Prospects could explore each handover before booking a discovery call.',
      title: 'Animated Website Design for Consultants and Freelancers',
      headline: 'Show clients what it’s like to work with you',
      intro:
        'A recommendation may get someone to your site. A short example of a problem you solved can help them decide between a one-off session and ongoing support. Let them choose a topic before the call.',
      prompt: 'Which past project best explains the work you want next?',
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
      threeDQuestion: 'Can a 3D website show my salon’s nail designs?',
      threeDExample: 'Let clients rotate a sample nail design to compare shapes and finishes before choosing a treatment.',
      title: 'Animated Website Design for Beauty, Nail and Lash Salons',
      headline: 'Help clients allow enough time for their appointment',
      intro:
        'A fresh set and a removal followed by a new set can need different slots. Put photos, preparation notes, prices and timings together, with a link to your booking system.',
      prompt: 'Which treatments do clients most often book incorrectly?',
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
      threeDQuestion: 'What could a 3D website show wedding photography clients?',
      threeDExample: 'Let couples explore a model venue to see how you might frame the ceremony, group portraits and first dance.',
      demoType: 'photographer',
      title: 'Animated Website Design for Wedding Photographers',
      headline: 'Give couples a feel for the whole day',
      intro:
        'A favourite portrait can catch someone’s eye. A full gallery shows how you handle a dark ceremony, lively speeches and the first dance. Let couples choose the coverage they like before asking about their date.',
      prompt: 'Which wedding would you show from start to finish?',
      previewAction: 'Try the photography demo',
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
      threeDQuestion: 'Can a 3D website show my wedding flowers?',
      threeDExample: 'Let couples turn a virtual table arrangement to see how the flowers look from each seat before asking about their date.',
      demoType: 'florist',
      title: 'Animated Website Design for Wedding Florists',
      headline: 'Move from a favourite bouquet to a floral brief',
      intro:
        'Couples may know their colours before they know their flowers. Show bouquets, ceremony pieces and tables in real settings, then ask which spaces they need dressed and what they hope to spend.',
      prompt: 'What do you need before a floral consultation?',
      previewAction: 'Try the florist demo',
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
      threeDQuestion: 'Can you build a 3D website for my wedding cake business?',
      threeDExample: 'Let couples compare tiers, colours and finishes on a rotating cake before requesting a quote.',
      demoType: 'cakes',
      title: 'Animated Website Design for Wedding Cake Makers',
      headline: 'Get the details behind the dream cake',
      intro:
        'A photo gives you the style. A guest count, venue and date help you judge the size and delivery. Bring those details into one enquiry before you discuss flavours or a tasting.',
      prompt: 'What do you ask before giving a first estimate?',
      previewAction: 'Try the cake demo',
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
      threeDQuestion: 'How could a 3D website help my plumbing customers?',
      threeDExample: 'Show the difference between a combi boiler and a system with a hot water cylinder so homeowners can ask about the right installation.',
      title: 'Animated Web Design for Plumbers and Heating Engineers',
      headline: 'Give urgent calls and planned work different routes',
      intro:
        'A leaking pipe and a boiler service need different next steps. Put your phone number and coverage first, then give routine jobs a separate place for a photo and a preferred time.',
      prompt: 'Which jobs can you assess from a photo?',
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

const threeDPrice = templatePriceLabel('/templates/website/3d/').replace('From', 'from');

export const motionIndustryPages = motionTemplates.flatMap((template) => {
  const guides = industries[template.id];
  if (!guides?.length) throw new Error(`Missing motion industry page for ${template.id}`);
  return guides.map((industry) => {
    const threeDAnswer = `FinTaxTech can build a custom 3D website for your business. ${industry.threeDExample} 3D websites start ${threeDPrice}. We’ll quote for the models and features you need.`;
    const guide = websiteGuide('motion', industry, [industry.threeDQuestion, threeDAnswer]);
    return {
      ...industry,
      guide,
      description: guide.description,
      template,
      route: `${motionGallery.route}${industry.slug}/`,
      demoHref: industry.demoType
        ? `${template.route}?${new URLSearchParams({ type: industry.demoType })}`
        : template.route,
    };
  });
});
