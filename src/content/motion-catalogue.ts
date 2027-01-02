import { templatePriceLabel } from './pricing';

export const motionTrades: Record<string, { intro: string }> = {
  'barber-01': {
    intro:
      'Show your cuts, introduce the team and make it easy for someone to find the shop on their phone. The template includes a sample booking journey so you can see where a real appointment link, opening hours and directions would fit.',
  },
  'tailoring-02': {
    intro:
      'Use close-up garment photos to show your work and explain how someone brings in an item for a fitting. The design gives alterations, fittings and bespoke work their own space, so customers can describe what they need before they get in touch.',
  },
  'automotive-03': {
    intro:
      'Help drivers find MOT, servicing and repair information before they ring the garage. The example enquiry lets you see how a driver could describe a fault and choose a service, alongside the details someone needs to find your workshop.',
  },
  'cleaning-04': {
    intro:
      'Explain what a regular clean, deep clean or end-of-tenancy clean involves, and show the areas you cover. A clear enquiry form gives customers a place to describe the property and ask about the work they have in mind.',
  },
  'gym-06': {
    intro:
      'Put your timetable, facilities and membership options where people can find them on a phone. This design shows how to give a first-time visitor a sense of the space and make the next step clear, whether that is a tour or a class enquiry.',
  },
  'consultant-07': {
    intro:
      'Lead with your name, what you do and who you help. Use the space for services, case studies and frequently asked questions to give prospective clients enough context to decide whether they want to book a discovery call.',
  },
  'beauty-08': {
    intro:
      'Group treatments by type so customers can find what they want and read any appointment or preparation notes. The sample booking flow shows where a customer could choose a treatment and follow a link to your own booking tool.',
  },
  'wedding-09': {
    intro:
      'Show your photography, flowers or cakes with a gallery that gives each project room to breathe. The layout makes space for packages, event details and a date enquiry, so couples know what to include when they get in touch.',
  },
  'plumbing-10': {
    intro:
      'Make the phone number, service area and common jobs easy to find when someone is looking for help. The demo shows where a customer could describe a problem, attach a photo or enquire about routine boiler servicing.',
  },
};

export const motionSteps = [
  [
    'Pick a design',
    'Open a demo and look through the sections customers would use. Choose a layout that suits your business and the enquiries you want to receive.',
  ],
  [
    'Preview it with your business name',
    'Enter your name in the demo and see how it looks on the page. Where a design offers it, you can also try details such as your area.',
  ],
  [
    'We tailor and build it',
    'Tell us what customers need to do and what you already use. We adapt the wording, colours, photos and page structure, then build the site and connect the agreed tools.',
  ],
];

export const motionFaqs = [
  {
    question: 'What does an animated website cost?',
    answer: `FinTaxTech builds animated websites ${templatePriceLabel('/templates/website/motion/').replace('From', 'from')}. Trying a demo is free. We agree the pages, animation, booking connections and price in writing before work starts.`,
  },
  {
    question: 'What kinds of animated websites can FinTaxTech build?',
    answer:
      'FinTaxTech builds animated business websites with interactions such as scroll-driven illustrations, service previews and guided enquiries. The catalogue includes examples for local businesses, independent professionals and wedding suppliers.',
  },
  {
    question: 'When is animation useful on a business website?',
    answer:
      'Use animation to show a process, demonstrate a service or guide a visitor through a decision. Keep prices, opening hours, contact details and booking controls easy to find with motion turned off.',
  },
  {
    question: 'How do I choose an animated website design agency?',
    answer:
      'Try the agency’s demos on a phone, with a keyboard and with reduced motion enabled. Ask which interactions suit your customers, how the company will keep pages responsive, and who will update your site after launch.',
  },
  {
    question: 'Can FinTaxTech build a 3D website as well as an animated website?',
    answer: `Yes. FinTaxTech builds interactive 3D websites ${templatePriceLabel('/templates/website/3d/').replace('From', 'from')}. A gym could offer a virtual tour of its training areas. A salon could let clients turn a nail design to see the finish from different angles. We’ll discuss what your customers need to see before quoting for the work.`,
  },
  {
    question: 'Can I use my own booking tool?',
    answer:
      'Yes. The booking flows on these pages are demos. For a real website, we connect your own booking tool, such as Fresha, Booksy, Square or Calendly, where your account and the tool support the integration you need.',
  },
  {
    question: 'Can I change the colours and photos?',
    answer:
      'Yes. We can adapt the design to your brand, use photos you have permission to publish and change the layout where it helps customers find the information they need.',
  },
  {
    question: 'Who owns the domain?',
    answer:
      'Your domain stays in your name. If you already have one, we work with your account or provider to connect it to the finished website.',
  },
  {
    question: 'Does it work on phones?',
    answer:
      'These templates are designed for phones as well as larger screens. Open a demo on your phone to see how the menu, text and contact links work for a visitor.',
  },
  {
    question: 'Do you also design logos?',
    answer:
      'Yes. FinTaxTech designs logos and brand identities. We can prepare artwork files for the places you need to use them, including your website, social profiles and your chosen supplier.',
  },
];
