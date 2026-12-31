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
