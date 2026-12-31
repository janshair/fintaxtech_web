// The choices on the contact form. The label is saved with the message, so it matches the service
// names used by the project enquiries. The ID is what analytics and links use.
export const contactServices = [
  { id: 'websites', label: 'Website Design and Development' },
  { id: 'mobile-apps', label: 'Mobile App Development' },
  { id: 'custom-software', label: 'Custom Software Development' },
  { id: 'branding', label: 'Branding and Graphic Design' },
  { id: 'ai-automation', label: 'Software Automation' },
  { id: 'seo', label: 'SEO, AEO & GEO' },
  { id: 'not-sure', label: 'Not sure yet' },
] as const;
export type ContactServiceId = (typeof contactServices)[number]['id'];

// The form at the top of each service page. The example shows what to write.
export const quoteForms = {
  websites: {
    title: 'Get a website quote',
    example: 'For example, a new website for my plumbing business',
  },
  branding: {
    title: 'Get a branding quote',
    example: 'For example, a logo and colours for my new café',
  },
  'mobile-apps': {
    title: 'Get a mobile app quote',
    example: 'For example, an app where customers can book and pay',
  },
  'ai-automation': {
    title: 'Get an automation quote',
    example: 'For example, copy website enquiries into our job list',
  },
  'custom-software': {
    title: 'Get a software quote',
    example: 'For example, replace the spreadsheet we use to track jobs',
  },
  seo: {
    title: 'Get an SEO quote',
    example: 'For example, help local customers find my bakery on Google',
  },
} satisfies Partial<Record<ContactServiceId, { title: string; example: string }>>;
