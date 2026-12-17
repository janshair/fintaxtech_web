import { threeDGallery, threeDTemplates } from './templates';

export interface IndustryCopy {
  slug: string;
  title: string;
  description: string;
  intro: string;
  demo: string;
  question: string;
  answer: string;
  scope: [string, string, string];
}

const industries: Record<string, IndustryCopy> = {
  'juice-bar-05': {
    slug: 'juice-and-smoothie-bars',
    title: '3D Website Design for Juice and Smoothie Bars',
    description:
      'Explore a 3D juice bar website with an interactive drink builder. Plan a mobile menu and collection journey for your smoothie bar with FinTaxTech.',
    intro:
      'FinTaxTech can build a juice bar website that lets customers explore your drinks, choose their ingredients and see how to collect an order before they visit.',
    demo: 'Tumble Cup uses a rotating smoothie cup and a build-your-own drink flow to show how a customer can go from browsing a menu to choosing a collection time.',
    question: 'Can a smoothie bar website let customers customise a drink?',
    answer:
      'Yes. A drink builder can show your actual combinations, portion sizes and extras. Decide which options staff can prepare consistently before connecting it to live orders.',
    scope: [
      'A mobile menu with ingredients, sizes and prices',
      'A drink builder with choices drawn from your real menu',
      'Collection instructions or an order-ahead flow with your agreed ordering system',
    ],
  },
  'kitchens-13': {
    slug: 'kitchen-and-bathroom-fitters',
    title: '3D Web Design for Kitchen and Bathroom Fitters',
    description:
      'See a 3D kitchen fitter website with a room visualiser. Plan a site for showing finishes, explaining installations and taking design visit enquiries.',
    intro:
      'FinTaxTech can build a website that helps homeowners compare finishes, see examples of your installations and give you enough detail to prepare for a design visit.',
    demo: 'Plinth & Plumb lets visitors move around a sample kitchen, try different looks and step through a design visit request.',
    question: 'Can a 3D kitchen website help customers pick finishes?',
    answer:
      'It can show how a curated set of doors, worktops and colours look together. Use real swatches to confirm finishes and a site survey to confirm measurements before quoting.',
    scope: [
      'An installation portfolio organised by room or finish',
      'A visualiser for selected styles and material combinations',
      'A survey enquiry covering the room, location and planned work',
    ],
  },
  'pasta-14': {
    slug: 'pasta-shops-and-takeaways',
    title: '3D Website Design for Pasta Shops and Takeaways',
    description:
      'Try a 3D pasta takeaway website with a build-your-own bowl. Explore what a FinTaxTech website could do for your menu and collection orders.',
    intro:
      'FinTaxTech can build a takeaway website that shows what’s on the menu, helps customers put together a meal and makes your collection process clear on a phone.',
    demo: 'Saucy Shapes pairs a 3D pasta bowl with a flow for choosing a pasta, sauce and extras, followed by a sample collection ticket.',
    question: 'How could a pasta takeaway website handle busy collection times?',
    answer:
      'The site can offer collection slots that reflect the kitchen’s capacity. Agree how staff confirm orders and handle unavailable items before connecting a live ordering system.',
    scope: [
      'A readable menu with prices, portions and your ingredient information',
      'A bowl builder with allowed combinations and extras',
      'Collection time options and a clear handover to the ordering system',
    ],
  },
  'repairs-15': {
    slug: 'gadget-repair-shops',
    title: '3D Website Design for Gadget Repair Shops',
    description:
      'Explore a 3D website demo for phone, laptop and gadget repair shops. Plan a site that explains repairs and collects device and drop-off enquiries.',
    intro:
      'FinTaxTech can build a gadget repair website that helps customers identify their device, explain the fault and request a drop-off before bringing it in.',
    demo: 'Spudger & Co shows phones and other devices in an interactive exploded view, then lets visitors choose a device, select a fault and try the drop-off flow.',
    question: 'Can a phone repair website collect enough detail before a drop-off?',
    answer:
      'A short form can collect the make, model, symptoms and preferred drop-off time. Your team can then confirm parts, prices and timing after assessing the device.',
    scope: [
      'Repair services organised by device and common fault',
      'A 3D explainer for selected devices with a plain-text alternative',
      'A drop-off request with device details and shop instructions',
    ],
  },
  'driving-16': {
    slug: 'driving-schools',
    title: '3D Website Design for Driving Schools',
    description:
      'Try a 3D driving school website with a road scene and sample lesson booking. Plan a site for lesson information, pickup areas and learner enquiries.',
    intro:
      'FinTaxTech can build a driving school website where learners can check lesson types, see where instructors pick up and enquire with the details you need to respond.',
    demo: 'Steady On uses a miniature road scene to show manoeuvres such as roundabouts and parking, then takes visitors through a sample lesson booking.',
    question: 'What should a driving lesson enquiry ask for?',
    answer:
      'Start with the learner’s pickup area, preferred transmission, experience and availability. Your team can then match the enquiry to an instructor and confirm a suitable lesson.',
    scope: [
      'Lesson types, pickup areas and answers for new learners',
      'An interactive illustration of selected practice manoeuvres',
      'A lesson enquiry built around instructor availability and learner needs',
    ],
  },
  'consulting-17': {
    slug: 'business-consultants',
    title: '3D Website Design for Business Consultants',
    description:
      'Explore a 3D consultancy website that helps visitors identify a business problem and request a discovery call. See what FinTaxTech can customise.',
    intro:
      'FinTaxTech can build a consultancy website that explains the problems you solve, presents relevant evidence and helps prospective clients prepare for a discovery call.',
    demo: 'Hartley & Lane uses wooden blocks that settle into order as visitors choose a business challenge. The interaction leads into a sample discovery call request.',
    question: 'How can a consulting website help prospects decide which service they need?',
    answer:
      'Describe the problems clients recognise and show the next step for each one. A short guide can suggest a useful starting point before someone books an introductory call.',
    scope: [
      'Service pages organised around client problems and outcomes',
      'An interactive guide that helps visitors choose what to discuss',
      'A discovery call enquiry with a short brief for your team',
    ],
  },
  'garden-18': {
    slug: 'gardeners-and-landscapers',
    title: '3D Website Design for Gardeners and Landscapers',
    description:
      'Try a 3D landscaping website with a garden transformation demo. Plan a site for showing projects, comparing features and taking garden visit enquiries.',
    intro:
      'FinTaxTech can build a landscaping website that helps customers explore what they could change in their garden and provide enough context for a first visit.',
    demo: 'Bramble & Edge shows a garden transformation and lets visitors try features such as decking, planting and a patio before making a sample visit request.',
    question: 'Can a landscaping website show clients different garden options?',
    answer:
      'A visualiser can illustrate the difference between options such as decking, a patio and planting. Final layouts and materials can be agreed after checking access, dimensions and ground conditions.',
    scope: [
      'A gallery of completed work and the areas you serve',
      'An interactive garden scene showing selected features',
      'A visit enquiry that captures the property location and desired improvements',
    ],
  },
  'accounts-19': {
    slug: 'accountants-and-bookkeepers',
    title: '3D Website Design for Accountants and Bookkeepers',
    description:
      'Explore a 3D accountant website demo that explains services and guides visitors to a consultation. Plan your accounting or bookkeeping website with FinTaxTech.',
    intro:
      'FinTaxTech can build an accountant or bookkeeper website that explains who you help, makes your services easy to compare and guides prospective clients to an initial consultation.',
    demo: 'Kettle & Ledger files receipts and invoices into a 3D binder, then lets visitors choose the kind of help they need and try a consultation request.',
    question: 'What should an accounting practice ask for on its website enquiry form?',
    answer:
      'Ask what kind of client is enquiring, which services they’re interested in and how to reach them. Arrange a secure handover for financial records after the initial conversation.',
    scope: [
      'Clear service descriptions for the clients you work with',
      'A 3D visual that introduces the process alongside readable copy',
      'A consultation enquiry that avoids collecting financial documents',
    ],
  },
  'joinery-20': {
    slug: 'carpenters-and-joiners',
    title: '3D Website Design for Carpenters and Joiners',
    description:
      'Try a 3D joinery website that shows how bespoke furniture goes together. Plan a project gallery, material selector and measuring visit enquiry.',
    intro:
      'FinTaxTech can build a joinery website that shows the quality of your work, explains material choices and helps customers describe a bespoke commission.',
    demo: 'Scribe & Shaving assembles a piece of furniture joint by joint, then lets visitors choose a piece, timber and size before requesting a sample measuring visit.',
    question: 'Can customers configure bespoke furniture before requesting a quote?',
    answer:
      'Yes. A configurator can capture preferred timber, approximate dimensions and other choices. Check room measurements, access and construction details before confirming a final quote.',
    scope: [
      'A portfolio of fitted work and freestanding commissions',
      'An interactive furniture model showing selected materials or construction details',
      'A measuring visit enquiry with the intended piece and approximate dimensions',
    ],
  },
  'design-21': {
    slug: 'graphic-designers-and-video-editors',
    title: '3D Web Design for Graphic Designers and Video Editors',
    description:
      'Explore a 3D website for design and video studios, with an interactive brand showcase. Plan your portfolio and creative project enquiries with FinTaxTech.',
    intro:
      'FinTaxTech can build a creative studio website that shows your work in context, helps clients understand your services and captures the basics of a creative brief.',
    demo: 'Kern & Cut uses a 3D block to show a logo, colours, typography and a short video together before inviting visitors to try a creative enquiry.',
    question: 'How can a creative studio show branding and video in the same portfolio?',
    answer:
      'Group related work into projects. Show the brief, how the identity carries across formats, and a short clip or stills. Give visitors captions or written context so they can understand the work at their own pace.',
    scope: [
      'Project pages combining brand artwork, stills and selected clips',
      'An interactive showcase for how a design works across formats',
      'A brief that captures deliverables, intended channels and timing',
    ],
  },
};

export const threeDIndustryPages = threeDTemplates.map((template) => {
  const industry = industries[template.id];
  if (!industry) throw new Error(`Missing 3D industry page for ${template.id}`);
  return { ...industry, template, route: `${threeDGallery.route}${industry.slug}/` };
});

export const threeDIndustryCopy = {
  linkSuffix: 'website planning guide',
  demoLabel: 'Open interactive demo',
  scopeTitle: 'What your website could include',
  demoNote:
    'This is an example website. The demo does not send enquiries, make bookings or take payments.',
};
