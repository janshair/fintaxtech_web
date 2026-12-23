import {
  automationService,
  brandingService,
  customSoftwareService,
  mobileAppService,
  websiteService,
} from './services';
import { motionGallery, threeDGallery } from './templates';

export const searchMetadata: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Software Company in Dundee serving global clients | Branding, Automation, Websites & Apps | FinTaxTech',
    description:
      'FinTaxTech in Dundee builds websites, mobile apps, custom software, fintech tools like Safos, business automation and branding for UK and global clients.',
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
  [motionGallery.route]: {
    title: motionGallery.seoTitle,
    description: motionGallery.description,
  },
  [threeDGallery.route]: {
    title: threeDGallery.seoTitle,
    description: threeDGallery.description,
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
    title: 'Digital Services for Dundee Businesses | FinTaxTech',
    description:
      'Explore FinTaxTech services for Dundee businesses, including web design, logo design, mobile apps and AI automation. Based in Dundee, Scotland.',
  },
};
