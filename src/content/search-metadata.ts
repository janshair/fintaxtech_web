import {
  automationService,
  brandingService,
  customSoftwareService,
  mobileAppService,
  seoService,
  websiteService,
} from './services';
import { motionGallery, threeDGallery } from './templates';

export const searchMetadata: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Software Company in the UK serving global clients | Branding, Automation, Websites & Apps | FinTaxTech',
    description:
      'FinTaxTech is a UK company building websites, mobile apps, custom software, fintech tools like Safos, business automation and branding for global clients.',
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
  [seoService.route]: {
    title: seoService.seoTitle,
    description: seoService.description,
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
  '/locations/dundee/': {
    title: 'Digital Services for Dundee Businesses | FinTaxTech',
    description:
      'Explore FinTaxTech services for Dundee businesses, including web design, logo design, mobile apps and AI automation. Based in Dundee, Scotland.',
  },
};
