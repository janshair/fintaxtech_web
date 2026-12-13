import {
  automationService,
  brandingService,
  customSoftwareService,
  mobileAppService,
  websiteService,
} from './services';

export const searchMetadata: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Software Company in Dundee serving global clients | Branding, Automation, Websites & Apps | FinTaxTech',
    description:
      'FinTaxTech is a software company in Dundee building websites, mobile apps, custom software and business automation, plus branding, for UK and global clients.',
  },
  [customSoftwareService.route]: {
    title: customSoftwareService.seoTitle,
    description: customSoftwareService.description,
  },
  [websiteService.route]: {
    title: websiteService.seoTitle,
    description: websiteService.description,
  },
  [mobileAppService.route]: {
    title: mobileAppService.seoTitle,
    description: mobileAppService.description,
  },
  [automationService.route]: {
    title: automationService.seoTitle,
    description: automationService.description,
  },
  [brandingService.route]: {
    title: brandingService.seoTitle,
    description: brandingService.description,
  },
  '/templates/website/motion/': {
    title: 'Animated Website Templates for Small Businesses',
    description:
      'Animated, phone-first website designs for barbers, salons, garages, plumbers, gyms and more. Preview any design with your business name.',
  },
  '/templates/website/3d/': {
    title: '3D Website Templates for Businesses | FinTaxTech',
    description:
      'Interactive 3D website designs, built and customised for your business by FinTaxTech. Preview the live templates and ask about yours.',
  },
  '/blog/logo-file-formats-explained/': {
    title: 'Logo File Formats Explained: PNG, SVG, JPG & PDF',
    description:
      'Which logo file to use where: website, social media, email signature and print shop. A plain-English guide for business owners.',
  },
  '/blog/what-to-include-in-brand-guidelines/': {
    title: 'What to Include in Brand Guidelines (Simple Checklist)',
    description:
      'A plain checklist of what brand guidelines should include: logo use, colours, fonts, imagery and tone of voice, with examples.',
  },
  '/locations/dundee/': {
    title: 'Web Developer & Designer in Dundee | FinTaxTech',
    description:
      'Dundee web developer for local businesses: websites, branding, mobile apps and AI automation. Talk to FinTaxTech on Google Meet or WhatsApp.',
  },
};
