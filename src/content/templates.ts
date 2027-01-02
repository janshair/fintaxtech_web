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
  // Keep this demo out of search results; the gallery still links to it.
  noindex?: boolean;
  // Motion templates: the trade named in their neutral link preview.
  trade?: string;
}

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

export const motionGallery = {
  route: '/templates/website/motion/',
  title: 'Motion Website Templates',
  seoTitle: 'Animated Website Design for UK Businesses | FinTaxTech',
  intro:
    'Explore animated websites for small businesses and try a demo with your business name. FinTaxTech can adapt the design and motion to your brand, services and the steps customers take to enquire or book.',
  description:
    'Explore animated website design for UK businesses. Try FinTaxTech motion demos for barbers, salons, garages and more, or book a call to discuss your site.',
  bookingLabel: booking.label,
  previewLabel: 'Preview template',
  backLabel: 'Browse motion templates',
  note: 'These demos feature fictional businesses. The sample forms inside them do not send enquiries or make bookings.',
  quotePrompt: 'Tell us which template you like and what you need.',
  quoteExample: 'For example, the barbershop template with my own prices',
  contactLabel: 'Discuss your website',
};

// Register only implemented demos. Use a real capture, with intrinsic dimensions,
// from a tracked source/public folder for each preview.
export const motionTemplates: readonly MotionTemplate[] = [
  {
    id: 'barber-01',
    name: 'The Brass Standard',
    industry: 'Barbershops',
    description:
      'A characterful barber website with brass tones, animated tools and a sample booking journey. Try it with your own business name.',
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
    description:
      'An editorial tailoring studio in warm ivory and ink, with garment illustrations, a scroll-stitched seam and a sample fitting journey.',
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
      'A premium garage website in midnight blue and amber, with an animated car, a road-line service journey and a sample quote request.',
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
      'A friendly local cleaning website in mint and coral, with original room illustrations, a scroll-driven cleaning pass and a complete sample quote journey.',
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
      'A friendly local gym website in plum and lime, with a barbell that loads as you scroll, an example class timetable and a sample free-visit booking.',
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
      'A refined personal-brand website in ink and rose, with a large name and monogram, a scroll that turns a tangle into a clear plan, and a free discovery-call demo.',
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
    description:
      'A soft boutique salon website in plum and rose, with a polish bottle that paints the name, a scroll-told manicure, lash and brow scenes, and a sample booking.',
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
      'A romantic editorial website in ivory, sage and blush for wedding suppliers, with a shutter, bouquet or cake that builds as you scroll and a “Check your date” demo.',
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
      'A phone-first plumbing and heating website in deep blue and copper, with falling water drops, a flickering flame mark, a photo quote demo and a boiler service reminder. Try it with your own business name.',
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
export const threeDTemplates: readonly MotionTemplate[] = [
  {
    id: 'juice-bar-05',
    name: 'Tumble Cup',
    industry: 'Juice and smoothie bars',
    description:
      'Lemon, berry and spinach green. Spin a 3D cup, meet six drinks with first names, then build your own cup and pick a collection time.',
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
    description:
      'Stone, slate, oak and one bold cobalt. Walk round a 3D kitchen, restyle it in six looks, design your own and book a design visit.',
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
    description:
      'Tomato, basil and parmesan cream. Spin a 3D pasta bowl, meet six signature bowls, then build your own in five steps and pick a collection time.',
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
  },  {
    id: 'repairs-15',
    name: 'Spudger & Co',
    industry: 'Phone, laptop and gadget repair shops',
    description:
      'Ink, cobalt and a green repair mat. Spin five 3D devices, watch them come apart in layers, then pick a fault, see it fixed and book a drop-off.',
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
      'Tarmac grey, L-plate red and indicator amber. A little learner car drives a 3D road island: roundabouts, parking and hill starts, then book a lesson in four steps.',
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
      'Linen, ink and five warm colours. Five wooden blocks sit in a jumbled pile: pick what’s stuck, watch them settle into order and book a discovery call.',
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
      'Dew green, hedge and clay. A floating back garden goes from jungle to striped lawn: add a patio, decking or planting, watch it go in and book a garden visit.',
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
      'Paper white, ink and five stationery tabs. A storm of receipts files itself into one marbled binder: say who you are, pick the help you need and book a call.',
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
      'Linen, timber and workshop red. One piece of furniture in real oak, walnut, ash or cherry that builds itself joint by joint: pick a piece, wood and size and book a measuring visit.',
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
      'Paper white, ink and playhead red. One brand block whose six faces redraw live: shape a logo, palette, type and a short branded video, then book a creative chat.',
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
      'Wet slate, chalk and lichen. One cut-away roof in the rain: mend the slipped slate, pull it apart layer by layer, then chalk a cross where it leaks and book a look.',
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
      'Oat, bath-time mint and tomato red. One scruffy dog on a grooming table: scroll to bath, dry and trim it, then name your own, pick its coat and book a drop-off.',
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
      'Clean white, graphite and earth green. One consumer unit on a wall: open the door, flip a breaker and watch part of the house go dark, then tap the one that trips and book a visit.',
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
    description:
      'Darkroom black, proof-paper cream and safelight red. One camera on a plinth: open the aperture, swap the lens for each kind of shoot, try four looks on the same photo and leave with a contact sheet.',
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
    description:
      'Porcelain white, soft stone and ultramarine. One model tooth on a plinth: pick a treatment to see how it works, take the tooth apart layer by layer, then book a visit, and the next one, without phoning.',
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
    noindex: true,
  },
  {
    id: 'optical-27',
    name: 'Small Print',
    industry: 'Opticians',
    description:
      'Warm ivory, espresso and emerald. One pair of glasses on a block, with your name behind them: blurred all around, sharp through the lenses. Change the frames, save three picks and book a visit, or the next one, without phoning.',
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
    noindex: true,
  },
  {
    id: 'physio-28',
    name: 'Give & Take',
    industry: 'Physiotherapists',
    description:
      'Heather, aubergine and a stretch of coral. A knee on a stand that bends as you drag, with your name on the front. Swap it for a shoulder, an ankle or a back, lift the layers apart, and book a visit or the next one without phoning.',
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
    noindex: true,
  },
];
// Use the same descriptive heading on catalogue cards and their structured data.
export const threeDTemplateHeading = (template: MotionTemplate) =>
  `3D website template for ${template.industry.toLowerCase()}`;

export const threeDGallery = {
  ...motionGallery,
  route: '/templates/website/3d/',
  title: '3D Website Templates',
  seoTitle: '3D Website Templates – Interactive Live Demos | FinTaxTech',
  intro:
    'Browse interactive 3D website templates by FinTaxTech, built for businesses such as repair shops, accountants and creative studios. Try the live demos with your business name and see how we can tailor the design, services and enquiry journey.',
  description:
    `Explore interactive 3D website templates for businesses. Try ${threeDTemplates.length} live demos, personalise them with your business name and discuss a custom website.`,
  bookingLabel: booking.label,
  quoteExample: 'For example, the dog groomer template for my salon',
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
        'Yes. Open a live demo and try it with your own business name. Explore the interactive scenes and sample enquiry or order forms in your browser. FinTaxTech can adapt your preferred design as a custom website under an agreed project scope.',
    },
    {
      question: 'How much does a 3D website cost?',
      answer:
        'A 3D website from FinTaxTech starts from £999 + VAT. The final price depends on the pages, complexity and number of 3D models, custom artwork, customer journeys and business integrations. Choose a demo you like and share your requirements. FinTaxTech agrees the design, functionality, price and delivery plan in a written proposal.',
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
        'Use 3D when it helps customers understand a product, see how something works or make a choice. A repair shop might show how a device comes apart, for example. Keep essential information and actions accessible through text and standard controls.',
    },
    {
      question: 'How do I choose a company to build a 3D website?',
      answer:
        'Try its working demos on a phone and check whether you can navigate and complete common tasks with a keyboard. Ask how the site will load on slower connections, what visitors see if 3D is unavailable, and who will handle updates after launch.',
    },
  ],
  backLabel: 'Browse 3D templates',
  note: 'These demos feature fictional businesses. The sample forms inside them do not place orders, make bookings or take payments.',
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
