export const socialCopy = {
  title: 'Find FinTaxTech online',
  navigation: 'FinTaxTech social profiles',
  footerNavigation: 'Footer social profiles',
};
export const socialProfiles = [
  { id: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/fintaxtechuk' },
  { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/fintaxtechuk' },
  { id: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/@fintaxtechuk' },
  { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/company/fintaxtechuk' },
  { id: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@fintaxtechuk' },
  { id: 'github', label: 'GitHub', url: 'https://github.com/Fintaxtech-Ltd' },
] as const;

// This identifies the business; it is not a claim of a customer-facing office.
export const googleBusinessProfile = {
  id: 'google-business',
  label: 'Google Business Profile',
  url: 'https://share.google/3Ogzng7jH5l6DhgV4',
} as const;
export const publicProfiles = [...socialProfiles, googleBusinessProfile];
