import { threeDGallery, threeDTemplates } from './templates';
import { websiteGuide } from './website-guides';

export interface IndustryCopy {
  slug: string;
  title: string;
  headline: string;
  intro: string;
  prompt: string;
  previewAction?: string;
  demo: string;
  question: string;
  answer: string;
  scope: [string, string, string];
}

const industries: Record<string, IndustryCopy> = {
  'juice-bar-05': {
    slug: 'juice-and-smoothie-bars',
    title: '3D Website Design for Juice and Smoothie Bars',
    headline: 'How would you like your customers to order ahead?',
    intro:
      'Let customers choose their ingredients while they’re still on the way. We can build a menu around your sizes, extras and collection times, with a clear handover to the person making the drinks.',
    prompt: 'How do you want new orders to reach the counter?',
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
    headline: 'Give the first design visit a starting point',
    intro:
      'A customer who likes a photo may struggle to explain why. Let them compare worktops and doors in the same room, then tell you which combination they’d like to discuss.',
    prompt: 'Which finishes would you show a homeowner first?',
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
    headline: 'Make a custom order easy to read at the pass',
    intro:
      'Start with your most popular bowls. Show which swaps cost extra and let customers check the whole order before choosing collection. We’ll agree how tickets should reach your kitchen.',
    prompt: 'What needs to appear on every kitchen ticket?',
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
    headline: 'Find out what’s broken before the drop-off',
    intro:
      '“My screen’s gone” could mean a cracked phone or a laptop that won’t turn on. We can guide customers through a few plain-English choices so your team has a useful starting point for a reply.',
    prompt: 'Which details do you need before you can discuss a repair?',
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
    headline: 'Help learners ask for the right lesson',
    intro:
      'Some learners want their first hour behind the wheel. Others want another go at parking. Show what you teach, where you collect and how to ask for a suitable lesson.',
    prompt: 'What do you ask a new pupil before offering a slot?',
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
    headline: 'Give a prospect a reason to book the first call',
    intro:
      'A business owner may recognise missed deadlines long before they search for process consulting. Start with the symptom, show a relevant example of your work and ask what they’ve tried.',
    prompt: 'Which client problem opens your most useful conversations?',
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
    headline: 'Separate a tidy-up from a full redesign',
    intro:
      'A homeowner after a monthly trim needs a different first conversation from someone planning a patio. We can show both paths, with local project photos and the right questions for each.',
    prompt: 'Which jobs are worth a site visit for your team?',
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
    headline: 'Help new clients choose the right conversation',
    intro:
      'Someone with a shoebox of receipts may have no idea which service to ask for. We can start with everyday tasks, explain where your team can help and invite a call without asking for financial documents.',
    prompt: 'What do you need to know before a first call?',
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
    headline: 'Give a bespoke enquiry some shape',
    intro:
      '“Can you build me a wardrobe?” is a start. Show fitted examples, offer a choice of timber and ask for rough dimensions before you arrange a measuring visit.',
    prompt: 'Which details help you decide whether to visit?',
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
    headline: 'Turn “I like this” into a useful creative brief',
    intro:
      'Show how one identity works on packaging, on screen and in motion. A buyer can then point to an example, choose the assets they need and explain where they’ll use them.',
    prompt: 'What would you like a new client to send with their brief?',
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
  'roofing-22': {
    slug: 'roofers',
    title: '3D Website Design for Roofers',
    headline: 'Find out what the homeowner can see',
    intro:
      'A damp patch is easier to describe than a failed flashing. Use a roof model to explain the work, then ask where the problem shows up and when it started. Keep the inspection with your team.',
    prompt: 'Which details help you prioritise a call-back?',
    demo: 'Tingle & Batten shows a cut-away roof in the rain. Visitors mend a slipped slate, pull the roof apart layer by layer, then mark where they think the problem is and request a sample inspection visit.',
    question: 'How can a roofing website help customers describe a leak?',
    answer:
      'Let them point at a picture of a roof and say what they have noticed. That gives you the area, the roof type and the urgency before you call. Confirm the cause with an inspection, because water often shows up away from where it gets in.',
    scope: [
      'Pages for repairs, new roofs, flat roofs, gutters and chimney work',
      'An interactive roof that explains the layers and common faults',
      'An inspection enquiry with the roof type, problem area and urgency',
    ],
  },
  'grooming-23': {
    slug: 'dog-groomers',
    title: '3D Website Design for Dog Groomers',
    headline: 'Help owners choose between a tidy-up and a full groom',
    intro:
      'Show what happens at each stage, from bath to trim. We can tailor the enquiry to the dog’s size and coat so you can advise on the right appointment length.',
    prompt: 'What changes the time you allow for a groom?',
    demo: 'The Big Shake puts one scruffy dog on a grooming table. Visitors scroll to bath, dry and trim it, then enter their own dog’s name, size and coat, choose a groom and request a sample drop-off.',
    question: 'How can a dog grooming website cut down on phone calls?',
    answer:
      'Ask for the dog’s size, coat and condition up front, so you know what is coming before you reply. Then offer regulars the same groom again with only a new date to choose. Agree the final details at drop-off, because a coat always tells you more in person.',
    scope: [
      'Pages for full grooms, baths, puppy visits, nail trims and hand-stripping',
      'An interactive dog that shows each stage of a groom',
      'A drop-off enquiry with the dog’s coat, extras and preferred day',
    ],
  },
  'electrical-24': {
    slug: 'electricians',
    title: '3D Website Design for Electricians',
    headline: 'Get a clearer description of the job',
    intro:
      'Let a homeowner describe where the lights went out or where they want extra sockets. A simple diagram can explain the terms while your team handles the diagnosis.',
    prompt: 'What do you need to know before arranging a visit?',
    demo: 'Upstairs Lights puts one consumer unit on a wall beside a drawing of a home. Visitors flip breakers, watch rooms go dark, look inside the board, then tap the circuit that trips and request a sample visit.',
    question: 'What should an electrician’s website ask before a visit?',
    answer:
      'Ask what kind of job it is, what sort of property it is and roughly how old, and for a fault, which circuit is affected and what it does. That tells you what to bring. Leave testing and diagnosis for the visit, and never ask visitors to open or test anything themselves.',
    scope: [
      'Pages for fault finding, rewires, consumer units, EV chargers and safety reports',
      'An interactive board that shows what each part does',
      'A booking that remembers the property for landlords and repeat customers',
    ],
  },
  'photography-25': {
    slug: 'photographers',
    title: '3D Website Design for Photographers',
    headline: 'Let a client point to the look they love',
    intro:
      '“Natural” means something different to everyone. Show a few treatments of the same shot, then invite clients to share their favourite alongside the occasion, location and date.',
    prompt: 'Which shoots would you like to feature first?',
    demo: 'Shoot by Inse puts one camera on a plinth. Visitors open the aperture, swap the lens for each kind of shoot, see inside a lens, regrade a sample photo in four looks and finish with a contact sheet for a sample booking.',
    question: 'What should a photographer’s website ask before a shoot?',
    answer:
      'Ask what kind of shoot it is, where it will happen, how many people or items there are and what look the client likes. For weddings, ask the date, the type of venue and how much of the day to cover. That is enough to say yes and plan the light. Save the shot list for a conversation.',
    scope: [
      'A portfolio grouped by shoot type, using photos you have permission to show',
      'An interactive camera that changes lens and look as clients choose',
      'A booking that remembers returning clients on their own device',
    ],
  },
  'dental-26': {
    slug: 'dentists',
    title: '3D Website Design for Dentists',
    headline: 'Make the first visit easier to picture',
    intro:
      'Someone returning after years away may simply want to know what to expect. Use practice-approved illustrations, introduce the team and give patients a clear way to request a first appointment.',
    prompt: 'Which questions come up most often at reception?',
    demo: 'Hushwell puts one model tooth on a plinth. Visitors pick a treatment and watch it happen, take a tooth and an implant apart layer by layer, then try a sample booking that remembers them next time.',
    question: 'What should a dental website ask when someone books?',
    answer:
      'Ask whether they have been before, who the visit is for, what kind of appointment they want and when suits them. Offer a way to say they are nervous or need step-free access. Leave health questions for a private form or the visit itself, because an ordinary website booking is the wrong place for medical details.',
    scope: [
      'Plain-English pages for check-ups, hygiene, fillings, crowns, implants and emergencies',
      'An interactive tooth that shows how each treatment works',
      'A booking that makes the next check-up quick for returning patients',
    ],
  },
  'optical-27': {
    slug: 'opticians',
    title: '3D Website Design for Opticians',
    headline: 'Give shoppers a shortlist to bring into the practice',
    intro:
      'People can remember a shape more easily than a model number. Let them compare frames from your range and bring their choices to a fitting or ask about an eye examination.',
    prompt: 'Which collections would you put in the frame selector?',
    demo: 'Small Print puts one pair of glasses on a block, with the shop’s name blurred behind them and sharp through the lenses. Visitors change the shape, colour and lenses, see what a pair is made of, save three picks and try a sample booking that remembers them next time.',
    question: 'What should an optician’s website ask when someone books?',
    answer:
      'Ask what the visit is for, whether they have been before, who is coming and when suits them. If they have saved some frames, attach those to a styling visit. Ask them to bring their current glasses or contact lenses. Leave questions about their eyes for the visit itself, because an ordinary website booking is the wrong place for medical details.',
    scope: [
      'Plain-English pages for eye examinations, contact lenses, frame styling, repairs and collections',
      'An interactive pair of glasses that changes shape, colour and lenses',
      'A booking that remembers returning customers and their saved frames on their own device',
    ],
  },
  'physio-28': {
    slug: 'physiotherapists',
    title: '3D Website Design for Physiotherapists',
    headline: 'Explain the first session before a patient books',
    intro:
      'Show what an assessment involves, how long to allow and what to bring. An interactive joint can support your team’s explanation while visitors choose how to contact the clinic.',
    prompt: 'What do first-time patients ask before making an appointment?',
    demo: 'Give & Take puts one joint on a stand, with the clinic’s name on the front. Visitors bend a knee, shoulder, ankle or back, lift its layers apart and tap a part to hear what it does. A sample booking then remembers them next time.',
    question: 'What should a physiotherapy website ask when someone books?',
    answer:
      'Ask what sort of visit they want, whether it is at the clinic or by video, whether they have been before, who is coming and when suits them. Ask about step-free access too. Leave questions about symptoms and medical history for the visit, because an ordinary website booking is the wrong place for them. Tell people with urgent problems who to call.',
    scope: [
      'Plain-English pages for the areas you help with and what happens at a first visit',
      'Interactive joints that bend, name their parts and come apart in layers',
      'A booking that lets returning patients pick their next session quickly',
    ],
  },
};

export const threeDIndustryPages = threeDTemplates.map((template) => {
  const industry = industries[template.id];
  if (!industry) throw new Error(`Missing 3D industry page for ${template.id}`);
  const guide = websiteGuide('threeD', industry);
  return {
    ...industry,
    guide,
    description: guide.description,
    template,
    route: `${threeDGallery.route}${industry.slug}/`,
  };
});

export const threeDIndustryCopy = {
  linkSuffix: 'website planning guide',
  scopeTitle: 'What your website could include',
  demoNote:
    'The demo features a fictional business. Sample forms do not send enquiries, make bookings or take payments.',
};
