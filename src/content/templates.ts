import { templatePriceLabel } from './pricing';
import { booking } from './site';

export interface MotionTemplate {
  id: string;
  name: string;
  industry: string;
  description: string;
  route: `/templates/website/${'motion' | '3d' | 'placeholder' | 'landing'}/${string}/`;
  preview: { src: string; alt: string; width: number; height: number };
  seoTitle: string;
  seoDescription: string;
  previewAction?: string;
  invitation?: string;
  // Motion templates: the trade named in their neutral link preview.
  trade?: string;
}

// Required for all public demos. Landing and placeholder cards keep the default preview label.
type PublicDemo = MotionTemplate & Required<Pick<MotionTemplate, 'previewAction' | 'invitation'>>;

export const websiteDemoNotice =
  'Fictional business shown in a FinTaxTech website demo. Sample forms do not send enquiries, make bookings or take payments.';

// Link previews (Open Graph and Twitter) for the motion templates. Crawlers do not
// run the page script, so ?name= cannot change them: they name no business at all.
// Regenerate the images with pnpm og-images after changing a template's THEME.
export const templateSocial = (template: MotionTemplate) => ({
  image: `/og/${template.id}.png`,
  width: 1200,
  height: 630,
  alt: `${template.trade} website demo by FinTaxTech: “Your business name here” in the template’s colours.`,
  description: 'Preview a website made for your business. Designed by FinTaxTech.',
});

export const demoActions = {
  personalise: 'Enquire & personalise',
  brief: 'Start my website brief',
  contact: 'Ask FinTaxTech a question',
  offer: 'Like this design?',
  help: 'Complete your brief in one sitting. You can review your answers before sending them.',
  tryName: 'Try my business name',
  closing: 'Like the design? Let’s plan your version.',
  consultation:
    'Bring a demo you like and one task your customers need to complete. In a 30-minute Google Meet, we’ll discuss what to keep, what to change and which tools you already use.',
};

const galleryNotice =
  'These demos feature fictional businesses. The sample forms inside them do not send enquiries, make bookings, place orders or take payments. Quote requests and consultation bookings go to FinTaxTech.';

// Register only implemented demos. Use a real capture, with intrinsic dimensions,
// from a tracked source/public folder for each preview.
export const motionTemplates: readonly PublicDemo[] = [
  {
    id: 'barber-01',
    name: 'The Brass Standard',
    industry: 'Barbershops',
    description: 'Pick a skin fade or beard trim, check the time it takes and try choosing a slot.',
    previewAction: 'Try a sample booking',
    invitation:
      'We can put your cuts, prices and booking link together so a first-time customer knows what to choose.',
    route: '/templates/website/motion/barber-01/',
    preview: {
      src: '/templates/website/motion/barber-01/preview.webp',
      alt: 'The Brass Standard barber demo: a charcoal and brass hero with “A cut above the ordinary” beside an illustrated barber pole.',
      width: 1200,
      height: 833,
    },
    trade: 'Barber',
    // No demo business name: link previews are read before ?name= applies.
    seoTitle: 'Barber Website Template, Animated | FinTaxTech',
    seoDescription:
      'Preview a fictional barbershop website by FinTaxTech. Try animated tools, browse example services and test a sample booking.',
  },
  {
    id: 'tailoring-02',
    name: 'The Fold Atelier',
    industry: 'Tailoring & alterations',
    description: 'Follow the stitched seam, choose an alteration and try arranging a fitting.',
    previewAction: 'Try a fitting request',
    invitation:
      'We can show the work you take on and explain what customers should bring to a fitting.',
    route: '/templates/website/motion/tailoring-02/',
    preview: {
      src: '/templates/website/motion/tailoring-02/preview.webp',
      alt: 'The Fold Atelier tailoring demo: an ivory editorial hero reading “A better fit. A longer story.” beside an illustrated jacket and measuring tape.',
      width: 1200,
      height: 900,
    },
    trade: 'Tailoring',
    // No demo business name: link previews are read before ?name= applies.
    seoTitle: 'Tailoring Website Template, Animated | FinTaxTech',
    seoDescription:
      'Preview a fictional tailoring website by FinTaxTech with garment illustrations, scroll-driven stitching and a sample fitting request.',
  },
  {
    id: 'automotive-03',
    name: 'Vector Motorworks',
    industry: 'Car repair garages & mechanics',
    description:
      'Follow the car through the workshop services, then try a sample vehicle quote request.',
    previewAction: 'Try the garage quote',
    invitation:
      'We can ask for the vehicle and the problem up front so the right person can call back.',
    route: '/templates/website/motion/automotive-03/',
    preview: {
      src: '/templates/website/motion/automotive-03/preview.webp',
      alt: 'Vector Motorworks garage demo: a midnight-blue hero reading “For the road ahead” alongside an original silver car illustration and an amber quote button.',
      width: 1200,
      height: 900,
    },
    trade: 'Garage',
    // No demo business name: link previews are read before ?name= applies.
    seoTitle: 'Garage Website Template, Animated | FinTaxTech',
    seoDescription:
      'Preview a fictional garage website by FinTaxTech with an animated car, example repair services and a sample quote request.',
  },
  {
    id: 'cleaning-04',
    name: 'Fresh Start',
    industry: 'Cleaning companies',
    description:
      'Watch the room change as you scroll, then choose the space and frequency for a sample quote.',
    previewAction: 'Try the cleaning quote',
    invitation:
      'We can ask about room count, frequency and the type of clean before you price the work.',
    route: '/templates/website/motion/cleaning-04/',
    preview: {
      src: '/templates/website/motion/cleaning-04/preview.webp',
      alt: 'Fresh Start cleaning demo: Little Sunday Cleaning, a cream and mint hero reading “A clean home. A little more Sunday.” beside an illustrated living room.',
      width: 1200,
      height: 900,
    },
    trade: 'Cleaning',
    // No demo business name: link previews are read before ?name= applies.
    seoTitle: 'Cleaning Website Template, Animated | FinTaxTech',
    seoDescription:
      'Preview a fictional cleaning company website by FinTaxTech. Scroll through an animated clean and try an example quote request.',
  },
  {
    id: 'gym-06',
    name: 'Full Circuit',
    industry: 'Gyms & fitness centres',
    description:
      'Find a class that fits your week, compare memberships and try booking a first visit.',
    previewAction: 'Plan a sample gym visit',
    invitation:
      'We can put your timetable, joining options and first visit in one place for prospective members.',
    route: '/templates/website/motion/gym-06/',
    preview: {
      src: '/templates/website/motion/gym-06/preview.webp',
      alt: 'Full Circuit gym demo: Hillmoor Fitness Club, a chalk-white hero reading “Stronger starts round the corner.” beside an illustrated plum kettlebell marked HF.',
      width: 1200,
      height: 900,
    },
    trade: 'Gym',
    // No demo business name: link previews are read before ?name= applies.
    seoTitle: 'Gym Website Template, Animated | FinTaxTech',
    seoDescription:
      'Preview a fictional gym website by FinTaxTech with a scroll-driven barbell, example class timetable and sample visit booking.',
  },
  {
    id: 'consultant-07',
    name: 'Signature',
    industry: 'Freelancers & consultants',
    description:
      'Watch a tangle turn into a plan, browse example projects and pick a topic for a discovery call.',
    previewAction: 'Try the discovery call',
    invitation:
      'We can connect your strongest project examples to a call about the kind of help a client needs.',
    route: '/templates/website/motion/consultant-07/',
    preview: {
      src: '/templates/website/motion/consultant-07/preview.webp',
      alt: 'Signature consultant demo: Morgan Ellis, Business consultant in Dundee, in large serif type beside an arched ink-blue card with the monogram ME, a rose signature line and a “Your photo here” placeholder.',
      width: 1200,
      height: 900,
    },
    trade: 'Consultant',
    // No demo business name: link previews are read before ?name= applies.
    seoTitle: 'Consultant Website Template, Animated | FinTaxTech',
    seoDescription:
      'Preview a fictional consultant website by FinTaxTech. Explore the animated personal brand, sample case studies and discovery call flow.',
  },
  {
    id: 'beauty-08',
    name: 'Top Coat',
    industry: 'Beauty, nail & lash salons',
    description: 'Compare treatments, check timings and choose a technician in a sample booking.',
    previewAction: 'Try a salon booking',
    invitation:
      'We can show clients which treatment to choose and when to allow extra time for removal.',
    route: '/templates/website/motion/beauty-08/',
    preview: {
      src: '/templates/website/motion/beauty-08/preview.webp',
      alt: 'Top Coat beauty salon demo: Plum & Polish Studio in large plum serif type with a painted underline, beside a plum nail-polish bottle on a rose arch and an “Open till 8:30pm” example card.',
      width: 1200,
      height: 900,
    },
    trade: 'Beauty salon',
    // No demo business name: link previews are read before ?name= applies.
    seoTitle: 'Beauty salon Website Template, Animated | FinTaxTech',
    seoDescription:
      'Preview a fictional beauty salon website by FinTaxTech with animated nail, lash and brow treatments and a sample appointment form.',
  },
  {
    id: 'wedding-09',
    name: 'Save the Date',
    industry: 'Wedding photographers, florists & cake makers',
    description:
      'Watch a shutter open, a bouquet take shape or a cake rise tier by tier. Try a sample wedding date enquiry.',
    previewAction: 'Try the wedding demo',
    invitation: 'Show couples your style and ask for the date, venue and plans for their day.',
    route: '/templates/website/motion/wedding-09/',
    preview: {
      src: '/templates/website/motion/wedding-09/preview.webp',
      alt: 'Save the Date wedding demo: Hazel & Wren, wedding photography in Perthshire, in large serif type beside an illustrated sage camera whose lens shows a couple under a flower arch.',
      width: 1200,
      height: 900,
    },
    trade: 'Wedding supplier',
    // No demo business name: link previews are read before ?name= applies.
    seoTitle: 'Wedding supplier Website Template, Animated | FinTaxTech',
    seoDescription:
      'Preview a fictional wedding supplier website by FinTaxTech. Explore the animated photography, floristry or cake design and try a sample date check.',
  },
  {
    id: 'plumbing-10',
    name: 'Copperwell',
    industry: 'Plumbers & heating engineers',
    description:
      'Try a photo quote for a repair, then see how a boiler service reminder could work.',
    previewAction: 'Try the photo quote',
    invitation:
      'We can make your number easy to find for urgent jobs and offer a photo enquiry for planned work.',
    route: '/templates/website/motion/plumbing-10/',
    preview: {
      src: '/templates/website/motion/plumbing-10/preview.webp',
      alt: 'Copperwell plumbing and heating demo: a deep blue hero reading “No heat? A leak? Sorted, properly.” beside a water drop holding a copper flame.',
      width: 1200,
      height: 900,
    },
    trade: 'Plumbing',
    // No demo business name: link previews are read before ?name= applies.
    seoTitle: 'Plumbing Website Template, Animated | FinTaxTech',
    seoDescription:
      'Preview a fictional plumbing and heating website by FinTaxTech with an animated hero, a sample photo quote and a boiler reminder demo.',
  },
];

export const barberRedirect = {
  route: '/website/motion/templates/barber-01/',
  destination: '/templates/website/motion/barber-01/',
  title: 'The barber template has moved',
  message:
    'Continue to The Brass Standard at its new address. Use the link below if you are not redirected automatically.',
  label: 'Preview The Brass Standard',
};

// Parallel categories share one card contract; allTemplates is the SEO/uniqueness source.
export const threeDTemplates: readonly PublicDemo[] = [
  {
    id: 'juice-bar-05',
    name: 'Tumble Cup',
    industry: 'Juice and smoothie bars',
    description:
      'Build a smoothie, pick a collection time and see the ticket your team would work from.',
    previewAction: 'Try the drink builder',
    invitation:
      'Which extras do customers ask for at the counter? We can put those choices on your menu before they arrive.',
    route: '/templates/website/3d/juice-bar-05/',
    preview: {
      src: '/templates/website/3d/juice-bar-05/preview.webp',
      alt: 'Tumble Cup juice bar demo: “Pick the fruit. We’ll do the noisy bit.” beside a 3D mango smoothie cup with a stripy straw on a lemon-yellow page.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Tumble Cup — Juice bar website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional juice bar. Spin a smoothie cup, build a drink and try a sample collection order.',
  },
  {
    id: 'kitchens-13',
    name: 'Plinth & Plumb',
    industry: 'Kitchen and bathroom fitters',
    description: 'Compare oak and slate in the same kitchen, then try requesting a design visit.',
    previewAction: 'Compare kitchen finishes',
    invitation:
      'Show us the finishes you offer. We can help homeowners narrow down a look before you visit.',
    route: '/templates/website/3d/kitchens-13/',
    preview: {
      src: '/templates/website/3d/kitchens-13/preview.webp',
      alt: 'Plinth & Plumb kitchen fitter demo: “Measured twice. Fitted once.” beside a 3D model kitchen with sage shaker doors and an oak island.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Plinth & Plumb — Kitchen and bathroom website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional kitchen and bathroom fitter. Compare materials in a kitchen visualiser and try a sample design visit request.',
  },
  {
    id: 'pasta-14',
    name: 'Saucy Shapes',
    industry: 'Pasta shops and takeaways',
    description: 'Pick a pasta shape, add sauce and extras, then see the collection ticket.',
    previewAction: 'Build a pasta order',
    invitation:
      'We can turn your menu into a step-by-step order that follows the way your kitchen works.',
    route: '/templates/website/3d/pasta-14/',
    preview: {
      src: '/templates/website/3d/pasta-14/preview.webp',
      alt: 'Saucy Shapes pasta shop demo: “Sauce first. Questions later.” beside a 3D bowl of peri peri chicken penne on a tomato-red splash.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Saucy Shapes — Pasta shop website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional pasta shop. Spin the bowl, choose ingredients and try a sample order-ahead ticket.',
  },
  {
    id: 'repairs-15',
    name: 'Spudger & Co',
    industry: 'Phone, laptop and gadget repair shops',
    description:
      'Choose a device and a fault. See the parts come apart in 3D, then try the drop-off request.',
    previewAction: 'Try a repair request',
    invitation:
      'Which devices do you repair? We can ask customers for the model and fault before they come in.',
    route: '/templates/website/3d/repairs-15/',
    preview: {
      src: '/templates/website/3d/repairs-15/preview.webp',
      alt: 'Spudger & Co gadget repair demo: “Dropped it. Sat on it. Bring it in.” beside a 3D phone on a green repair mat.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Spudger & Co — Gadget repair website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional gadget repair shop. Pick a device and fault, explore the repair sequence and try a sample drop-off request.',
  },
  {
    id: 'driving-16',
    name: 'Steady On',
    industry: 'Driving schools and instructors',
    description:
      'Watch a car take a roundabout, then see how a learner can ask for help with a manoeuvre.',
    previewAction: 'Try a sample lesson request',
    invitation:
      'Tell us where you teach and what learners ask about. We can build those answers into your lesson enquiry.',
    route: '/templates/website/3d/driving-16/',
    preview: {
      src: '/templates/website/3d/driving-16/preview.webp',
      alt: 'Steady On driving school demo: “Mirror. Signal. Breathe.” beside a floating 3D road island with a mini roundabout and a white learner car with L plates.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Steady On — Driving school website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional driving school. Explore parking, roundabouts and hill starts, then try a sample lesson request.',
  },
  {
    id: 'consulting-17',
    name: 'Hartley & Lane',
    industry: 'Business consultants and small consultancies',
    description:
      'Pick a business challenge, watch the blocks fall into place and try requesting a discovery call.',
    previewAction: 'Explore a business challenge',
    invitation:
      'We can use the problems your clients recognise to guide them towards the right conversation.',
    route: '/templates/website/3d/consulting-17/',
    preview: {
      src: '/templates/website/3d/consulting-17/preview.webp',
      alt: 'Hartley & Lane consultant demo: “It’s not a mess. It’s just in the wrong order.” beside five coloured wooden blocks in a jumbled pile on a linen page.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Hartley & Lane — Business consultant website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional consultancy. Pick a business challenge, watch five blocks settle and try a sample discovery call request.',
  },
  {
    id: 'garden-18',
    name: 'Bramble & Edge',
    industry: 'Gardeners and landscapers',
    description:
      'Compare decking, patio and planting ideas in one garden, then try arranging a visit.',
    previewAction: 'Explore the garden',
    invitation:
      'Show the work you want more of, from regular maintenance to full garden redesigns.',
    route: '/templates/website/3d/garden-18/',
    preview: {
      src: '/templates/website/3d/garden-18/preview.webp',
      alt: 'Bramble & Edge gardener demo: “Bit of a jungle? Give us a morning.” beside a 3D back garden half mown into stripes, with a brick wall, back door, hedge and fence.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Bramble & Edge — Gardener and landscaper website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional landscaping firm. Compare patio, decking and planting options and try a sample garden visit request.',
  },
  {
    id: 'accounts-19',
    name: 'Kettle & Ledger',
    industry: 'Accountants and bookkeepers',
    description:
      'Watch receipts sort into a binder, then choose the help you need and try requesting a call.',
    previewAction: 'Explore the 3D binder',
    invitation:
      'We can turn the questions clients ask about bookkeeping, payroll and VAT into a clear first enquiry.',
    route: '/templates/website/3d/accounts-19/',
    preview: {
      src: '/templates/website/3d/accounts-19/preview.webp',
      alt: 'Kettle & Ledger accountant demo: “You run the business. We’ll run the numbers.” beside a swirl of receipts, bank statements and invoices settling into an open marbled lever arch binder with five coloured tabs.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Kettle & Ledger — Accountant and bookkeeper website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional accountancy firm. Watch receipts organise into a binder and try a sample consultation request.',
  },
  {
    id: 'joinery-20',
    name: 'Scribe & Shaving',
    industry: 'Carpenters and joiners',
    description:
      'See a piece come together joint by joint. Choose timber and size, then try a measuring request.',
    previewAction: 'Plan a sample commission',
    invitation:
      'Show how you make each piece and give customers a way to describe the fit and finish they want.',
    route: '/templates/website/3d/joinery-20/',
    preview: {
      src: '/templates/website/3d/joinery-20/preview.webp',
      alt: 'Scribe & Shaving joinery demo: “Measured in your house. Made in ours.” beside a 3D oak dining table with square legs and a glued-up top, on a pale plinth.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Scribe & Shaving — Carpenter and joiner website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional joinery business. Watch furniture assemble, choose the timber and try a sample measuring visit request.',
  },
  {
    id: 'design-21',
    name: 'Kern & Cut',
    industry: 'Graphic designers and video editors',
    description:
      'Explore a logo, colours and video together, then put together a sample creative brief.',
    previewAction: 'Try the creative brief',
    invitation:
      'We can connect each portfolio piece to a brief for the kind of work you want to win.',
    route: '/templates/website/3d/design-21/',
    preview: {
      src: '/templates/website/3d/design-21/preview.webp',
      alt: 'Kern & Cut design and video demo: “Make it look like you meant it.” beside a 3D brand block showing a logo face and a vertical video playing, with an editing timeline underneath.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Kern & Cut — Graphic designer and video editor website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional design studio. Try the interactive brand block, watch a short edit and explore the sample project brief.',
  },
  {
    id: 'roofing-22',
    name: 'Tingle & Batten',
    industry: 'Roofers',
    description:
      'Lift the layers of a roof, follow a leak and try marking the problem for an inspection.',
    previewAction: 'Explore the cutaway roof',
    invitation:
      'We can help customers describe what they’ve noticed from indoors or ground level before you call back.',
    route: '/templates/website/3d/roofing-22/',
    preview: {
      src: '/templates/website/3d/roofing-22/preview.webp',
      alt: 'Tingle & Batten roofing demo: “Drips here. Leaks up there.” beside a 3D cut-away slate roof in the rain, with one slipped slate and a drip into a bucket.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Tingle & Batten — Roofer website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional roofer. Mend a slipped slate, pull the roof apart layer by layer and try a sample roof inspection booking.',
  },
  {
    id: 'grooming-23',
    name: 'The Big Shake',
    industry: 'Dog groomers',
    description:
      'Watch a full groom, choose a coat type and try booking a drop-off for a sample dog.',
    previewAction: 'Try the grooming preview',
    invitation:
      'We can show owners what each groom includes and ask the coat and size questions you usually cover by phone.',
    route: '/templates/website/3d/grooming-23/',
    preview: {
      src: '/templates/website/3d/grooming-23/preview.webp',
      alt: 'The Big Shake dog grooming demo: “Drop off a mop. Pick up a dog.” beside a scruffy 3D dog with a leaf in its fur, standing on a round mint grooming table.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'The Big Shake — Dog groomer website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional dog groomer. Bath, dry and trim a scruffy dog, then choose a coat, name your dog and try a sample drop-off booking.',
  },
  {
    id: 'electrical-24',
    name: 'Upstairs Lights',
    industry: 'Electricians',
    description:
      'Switch a circuit in the model house, see which rooms go dark and try a visit request.',
    previewAction: 'Try the virtual fuse board',
    invitation:
      'We can help customers describe the rooms affected and ask for a visit in plain English.',
    route: '/templates/website/3d/electrical-24/',
    preview: {
      src: '/templates/website/3d/electrical-24/preview.webp',
      alt: 'The Upstairs Lights electrician demo: “Blame the kettle. Then book us.” above a 3D consumer unit on a green wall, with a drawing of a home whose rooms are lit by its circuits.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Upstairs Lights — Electrician website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional electrician. Flip the breakers, look inside a consumer unit, tap the circuit that trips and try a sample visit booking.',
  },
  {
    id: 'photography-25',
    name: 'Shoot by Inse',
    industry: 'Photographers',
    description: 'Swap lenses and compare four edits of one photo before trying a shoot request.',
    previewAction: 'Compare photo styles',
    invitation: 'Give clients a way to show you the look they want when they ask about a shoot.',
    route: '/templates/website/3d/photography-25/',
    preview: {
      src: '/templates/website/3d/photography-25/preview.webp',
      alt: 'The Shoot by Inse photographer demo: “Don’t look at the camera.” beside a 3D camera with a large portrait lens, standing on a plinth in front of a red disc.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Shoot by Inse — Photographer website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional photographer. Open the aperture, swap lenses, look inside one, then pick a shoot and a look and try a sample booking.',
  },
  {
    id: 'dental-26',
    name: 'Hushwell',
    industry: 'Dental practices',
    description: 'Look inside a model tooth, explore a treatment and try requesting a visit.',
    previewAction: 'Explore the model tooth',
    invitation:
      'We can bring your practice’s own explanations and appointment options together on one page.',
    route: '/templates/website/3d/dental-26/',
    preview: {
      src: '/templates/website/3d/dental-26/preview.webp',
      alt: 'The Hushwell dental practice demo: “Been a while? Come in anyway.” beside a 3D porcelain tooth on a round white plinth, in front of an ultramarine panel.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Hushwell — Dental practice website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional dental practice. Watch how each treatment works, take a tooth apart layer by layer and try a sample booking.',
  },
  {
    id: 'optical-27',
    name: 'Small Print',
    industry: 'Opticians',
    description:
      'Change the shape and colour of a frame, save a shortlist and try a sample appointment.',
    previewAction: 'Try the frame selector',
    invitation:
      'We can help visitors narrow down styles online and plan a visit to try frames in person.',
    route: '/templates/website/3d/optical-27/',
    preview: {
      src: '/templates/website/3d/optical-27/preview.webp',
      alt: 'The Small Print optician demo: “No, the menu didn’t get smaller.” below round tortoiseshell glasses in 3D on an emerald block. The blurred name behind them turns sharp through the lenses.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Small Print — Optician website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional optician. See blurred letters turn sharp through the lenses, change the frames, save your picks and try a sample booking.',
  },
  {
    id: 'physio-28',
    name: 'Give & Take',
    industry: 'Physiotherapists',
    description:
      'Move the model knee, explore its layers and see how a first appointment request could work.',
    previewAction: 'Explore the joint model',
    invitation:
      'We can pair your clinicians’ explanations with a simple route to a first appointment.',
    route: '/templates/website/3d/physio-28/',
    preview: {
      src: '/templates/website/3d/physio-28/preview.webp',
      alt: 'The Give & Take physiotherapy demo: “Clever things, knees.” beside a bent 3D knee in pale wood with coral and teal bands for muscles, on a dark stand that carries the clinic’s name.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Give & Take — Physiotherapy website demo by FinTaxTech',
    seoDescription:
      'Preview a 3D website demo for a fictional physiotherapy clinic. Bend a knee, shoulder, ankle or back, lift the layers apart and try a sample booking.',
  },
];
// Use the same descriptive heading on catalogue cards and their structured data.
export const threeDTemplateHeading = (template: MotionTemplate) =>
  `3D website template for ${template.industry.toLowerCase()}`;

export const motionGallery = {
  route: '/templates/website/motion/',
  title: 'Motion Website Templates',
  seoTitle: `Motion Website Templates | ${motionTemplates.length} Animated Demos | FinTaxTech`,
  headline: 'Help customers choose a service and take the next step.',
  intro:
    'See how a new client could pick a haircut, find a gym class or ask a garage for a quote. Choose a design and FinTaxTech will build it around your services, prices and how you take enquiries.',
  description: `Explore animated website design for UK businesses. Try a barber, gym or garage demo. FinTaxTech builds your site ${templatePriceLabel('/templates/website/motion/').replace('From', 'from')}.`,
  explore: `Explore ${motionTemplates.length} animated demos`,
  priceNote:
    'Demos are free to try. We’ll agree the pages, animation, booking tools and third-party costs in writing before we build your website.',
  quoteTitle: 'How should customers get in touch?',
  bookingLabel: booking.label,
  previewLabel: 'Preview template',
  backLabel: 'Browse motion templates',
  note: galleryNotice,
  quotePrompt:
    'Tell us which template you like and whether you want calls, quote requests or bookings.',
  quoteExample:
    'We run a salon. We’d like to show treatment times and link to our booking calendar.',
  contactLabel: 'Discuss your website',
};

export const threeDGallery = {
  ...motionGallery,
  route: '/templates/website/3d/',
  title: '3D Website Templates',
  seoTitle: `3D Website Templates | ${threeDTemplates.length} Interactive Demos | FinTaxTech`,
  headline: 'Let customers try the options before they ask for a quote.',
  intro:
    'Compare kitchen finishes or take a phone apart on screen. Pick a demo that fits the way you sell. FinTaxTech can build it around your products, services and the questions you need answered.',
  description: `Explore ${threeDTemplates.length} interactive 3D website templates. Compare finishes, build sample orders and see how FinTaxTech can tailor a site to your business ${templatePriceLabel('/templates/website/3d/').replace('From', 'from')}.`,
  explore: `Explore ${threeDTemplates.length} interactive demos`,
  priceNote:
    'Demos are free to try. We’ll confirm the cost of your website, 3D models, integrations and any third-party fees in a written proposal.',
  quoteTitle: 'What would you like customers to try?',
  quotePrompt:
    'Tell us which template caught your eye and what you’d like customers to choose or compare.',
  quoteExample:
    'We fit kitchens. We’d like customers to compare door finishes and request a design visit.',
  questionsTitle: 'Planning a 3D website for your business',
  costGuide: {
    href: '/blog/how-much-does-a-3d-website-cost/',
    label: 'How much does a 3D website cost?',
  },
  planningGuide: {
    href: '/blog/three-d-and-interactive-websites/',
    label: 'When is a 3D or interactive website worth building?',
  },
  questions: [
    {
      question: 'Can I try a 3D website template for free?',
      answer:
        'Yes. You can try every sample without giving contact details. To personalise a demo without sending an enquiry, change the business name inside it. Explore the interactive scenes and sample enquiry or order forms in your browser. FinTaxTech can adapt your preferred design as a custom website under an agreed project scope.',
    },
    {
      question: 'How much does a 3D website cost?',
      answer:
        'A 3D website from FinTaxTech starts from £999 + VAT. The price depends on the pages, 3D models, artwork and integrations you need. We confirm the scope, price and delivery plan in writing.',
    },
    {
      question: 'Can a 3D website work well on a mobile phone?',
      answer:
        'Yes. Use responsive layouts, optimise models and textures, and give essential tasks accessible alternatives when 3D or animations are unavailable. Test the experience on real phones and agree performance requirements before launch.',
    },
    {
      question: 'What kinds of websites can FinTaxTech build?',
      answer:
        'FinTaxTech builds business websites, interactive 3D websites and animated websites. The 3D demos show how an accountant could explain services and take consultation enquiries, or how a gadget repair shop could help customers identify a fault and request a drop-off.',
    },
    {
      question: 'When is interactive 3D worth using on a website?',
      answer:
        'Use 3D when customers need to compare options or see how something works. A repair shop could show how a device comes apart. If customers mainly want prices and a way to book, consider a simpler animated website.',
    },
    {
      question: 'How do I choose a 3D website design agency?',
      answer:
        'Try the agency’s working demos on a phone and check whether you can navigate and complete common tasks with a keyboard. Ask how the site will load on slower connections, what visitors see if 3D is unavailable, and who will handle updates after launch.',
    },
  ],
  backLabel: 'Browse 3D templates',
};
export const allTemplates = [...motionTemplates, ...threeDTemplates];

// Single-screen placeholder sites: the fixed-scope Placeholder Website package.
// Kept out of allTemplates, which also feeds the template website brief.
export const placeholderGallery = {
  ...motionGallery,
  route: '/templates/website/placeholder/',
  title: 'Placeholder Website Templates',
  intro:
    'One page that puts your business online quickly: your logo, name and tagline, with an email address and a WhatsApp button. Preview it with your own business name.',
  description:
    'Explore placeholder website templates by FinTaxTech: a single responsive page with your logo, business name, tagline, email and WhatsApp button.',
  backLabel: 'Browse placeholder templates',
  note: 'This is a demonstration with an invented business. The email address is an example; the WhatsApp button opens a chat with FinTaxTech.',
};
export const placeholderTemplates: readonly MotionTemplate[] = [
  {
    id: 'placeholder-11',
    name: 'Lights On',
    industry: 'Any new business',
    description:
      'A bold single-screen page in near-black with your name set large, a scan-line reveal, your tagline, and email and WhatsApp buttons.',
    route: '/templates/website/placeholder/placeholder-11/',
    preview: {
      src: '/templates/website/placeholder/placeholder-11/preview.webp',
      alt: 'Lights On placeholder demo: Alder & Rook in large white type on a near-black page, with a tagline, an example email address and an orange WhatsApp button.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Placeholder website demo – by FinTaxTech',
    seoDescription:
      'Explore a personalised single-page placeholder website demonstration by FinTaxTech, with a business name, tagline, email address and WhatsApp button.',
  },
];
// Single scrolling landing pages: the fixed-scope Single Landing Page package.
export const landingGallery = {
  ...motionGallery,
  route: '/templates/website/landing/',
  title: 'Landing Page Templates',
  intro:
    'One scrolling page built around your business: a headline and call to action, a short introduction, your services, and call, email and WhatsApp buttons. Preview it with your own business name.',
  description:
    'Explore landing page templates by FinTaxTech: one responsive scrolling page with a headline, introduction, services and a clear contact section.',
  backLabel: 'Browse landing page templates',
  note: 'This is a demonstration with an invented business. Its call, email and WhatsApp buttons reach FinTaxTech.',
};
export const landingTemplates: readonly MotionTemplate[] = [
  {
    id: 'landing-12',
    name: 'Live Wire',
    industry: 'Trades & local services',
    description:
      'A bold trade landing page in navy and electric yellow: a split hero, a statement that lights up as you scroll, a sticky services list and a WhatsApp-ready contact section.',
    route: '/templates/website/landing/landing-12/',
    preview: {
      src: '/templates/website/landing/landing-12/preview.webp',
      alt: 'Live Wire landing page demo: Brightwire in a large navy wordmark above “Safe power, neatly finished.” beside an illustrated fuse board with yellow cables.',
      width: 1200,
      height: 900,
    },
    seoTitle: 'Landing page website demo – by FinTaxTech',
    seoDescription:
      'Explore a personalised single landing page demonstration by FinTaxTech for trades and local services, with a hero, introduction, services and call, email and WhatsApp buttons.',
  },
];

// The placeholder demo was first published as placeholder-10, before plumbing-10 took
// that number. The old address stays as a redirect for links already shared.
export const placeholderRedirect = {
  route: '/templates/website/placeholder/placeholder-10/',
  destination: '/templates/website/placeholder/placeholder-11/',
  title: 'The placeholder template has moved',
  message:
    'Continue to Lights On at its new address. Use the link below if you are not redirected automatically.',
  label: 'Preview Lights On',
};
// Every demo with a gallery card, including the placement and landing page previews.
export const galleryTemplates = [...allTemplates, ...placeholderTemplates, ...landingTemplates];

export const websiteGallery = {
  route: '/templates/website/',
  title: 'Website Templates',
  description:
    'Browse 3D and motion website templates by FinTaxTech. Explore interactive product demos and scroll-driven designs for your business.',
};

export const websiteCategories = [
  {
    route: placeholderGallery.route,
    title: 'Placement Website',
    description:
      'Get online quickly with one page: your logo, name and tagline, plus email and WhatsApp buttons.',
    linkLabel: 'Explore placement websites',
    featuredId: 'placeholder-11',
  },
  {
    route: landingGallery.route,
    title: 'Landing Page',
    description:
      'One scrolling page with a headline, your services and a clear way to get in touch.',
    linkLabel: 'Explore landing pages',
    featuredId: 'landing-12',
  },
  {
    route: motionGallery.route,
    title: 'Motion Website',
    description:
      'Guide visitors through your site with scroll animations, smooth transitions and subtle hover effects.',
    linkLabel: 'Explore motion websites',
    featuredId: 'gym-06',
  },
  {
    route: threeDGallery.route,
    title: '3d Website',
    description: 'Let visitors explore your products from every angle with interactive 3D models.',
    linkLabel: 'Explore 3D websites',
    featuredId: 'juice-bar-05',
  },
];

export const templateDirectory = {
  route: '/templates/',
  title: 'Templates',
  breadcrumbLabel: 'templates',
  description: 'Browse FinTaxTech templates for branding, websites, mobile apps and AI automation.',
  pendingMessage: 'Uploading in progress',
};

export const templateCategories = [
  { title: 'Branding', service: 'branding', route: '/templates/branding/' },
  { title: 'Website', service: 'websites', route: websiteGallery.route },
  { title: 'Mobile Apps', service: 'mobile-apps', route: '/templates/mobile-apps/' },
  { title: 'Software Automation', service: 'ai-automation', route: '/templates/ai-automation/' },
] as const;
