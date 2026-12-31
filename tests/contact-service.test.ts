import { describe, expect, it } from 'vitest';
import { parameterValues } from '../src/content/analytics-events';
import { contactServices } from '../src/content/contact-services';
import { customSoftwareService, services } from '../src/content/services';
import { contactService } from '../src/lib/contact-service';

const origin = 'https://fintaxtech.co.uk';
const from = (path: string) => contactService('', origin + path, origin);

describe('contact form services', () => {
  it('offers every service under its own name, and a choice for people who are not sure', () => {
    const names = Object.fromEntries(contactServices.map(({ id, label }) => [id, label]));
    for (const { id, name } of services) expect(names[id]).toBe(name);
    expect(names['custom-software']).toBe(customSoftwareService.name);
    expect(names['not-sure']).toBe('Not sure yet');
    expect(contactServices).toHaveLength(services.length + 2);
  });

  it('can report every choice with a lead', () => {
    for (const { id } of contactServices) expect(parameterValues.service).toContain(id);
  });

  it.each([
    ['/services/websites/', 'websites'],
    ['/services/seo/dundee/', 'seo'],
    ['/services/custom-software/', 'custom-software'],
    ['/services/prompt-services/', 'ai-automation'],
    ['/estimate/mobile/', 'mobile-apps'],
    ['/estimate/website/usd/', 'websites'],
    ['/templates/website/motion/gym-06/?name=Private', 'websites'],
    ['/enquiry/?service=branding', 'branding'],
  ])('chooses the service of the page before, %s', (path, service) => {
    expect(from(path)).toBe(service);
  });

  it.each([
    '/',
    '/services/',
    '/blog/',
    '/enquiry/?route=help',
    '/services/constructor/',
    '/work/',
  ])('leaves the choice to the visitor after %s', (path) => {
    expect(from(path)).toBeUndefined();
  });

  it('puts the service in the link first, so an advert can choose it', () => {
    const search = '?service=mobile-apps&utm_source=google&gclid=TEST-click-id';
    expect(contactService(search, '', origin)).toBe('mobile-apps');
    expect(contactService(search, origin + '/services/seo/', origin)).toBe('mobile-apps');
  });

  it('ignores unknown services and other websites', () => {
    expect(contactService('?service=%3Cscript%3E', '', origin)).toBeUndefined();
    expect(contactService('?service=toString', 'not an address', origin)).toBeUndefined();
    expect(contactService('', 'https://example.com/services/seo/', origin)).toBeUndefined();
    expect(contactService('', origin + '.example.com/services/seo/', origin)).toBeUndefined();
  });
});
