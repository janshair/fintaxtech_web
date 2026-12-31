import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  bookSlot,
  getSlots,
  messageLimit,
  sendEnquiry,
  type Booking,
  EnquiryRefused,
  type ContactEnquiry,
  type ProjectEnquiry,
} from '../src/lib/enquiry-delivery';
import {
  formName,
  missingPart,
  projectEnquiry,
  type Customer,
} from '../src/lib/enquiry-submission';
import { meaningful, validContactEmail, validWhatsAppNumber } from '../src/lib/validation';
import { promoQuestions } from '../src/content/questionnaire';
import { contactField } from '../src/lib/enquiry-contact';
import { visibleQuestions } from '../src/lib/rules';
import { contactServices } from '../src/content/contact-services';
import { services } from '../src/content/services';
import type { Journey } from '../src/lib/types';
import { groupByDay, monthDays, timeLabel } from '../src/lib/booking-days';

// A Saturday.
const start = Date.UTC(2026, 11, 26, 9);
const calendarId = 'bookings@example.com';
const headers = [
  'Submission ID',
  'Reference',
  'Received (UTC)',
  'Type',
  'Name',
  'Email',
  'Phone',
  'Service',
  'Message',
  'Appointment (UK time)',
  'Notification',
];
const leadHeaders = [
  'Reference',
  'Received (UTC)',
  'Type',
  'Service',
  'Landing page',
  'Source',
  'Medium',
  'Campaign',
  'Campaign ID',
  'Click ID type',
  'Click ID',
  'Ad consent',
  'Lead status',
  'Qualified date',
  'Proposal sent date',
  'Won date',
  'Lost date',
  'Lost reason',
  'Project value (GBP before VAT)',
];
const message: ContactEnquiry = {
  type: 'contact',
  name: 'Test Visitor',
  email: 'visitor@example.com',
  phone: '+44 7700 900123',
  service: 'Not sure yet',
  message: '=1+1\nSecond line',
};
const project: ProjectEnquiry = {
  ...message,
  type: 'project',
  status: 'complete',
  service: 'Website Design and Development',
  form: 'websites-1',
  answers: JSON.stringify({
    'websites-1-1': 'Not sure',
    'websites-1-2': ['Generate enquiries'],
    'websites-1-4': ['Forms', 'Bookings'],
  }),
  message: 'Goal?: Enquiries\nPages?: Five\nFeatures?: Forms',
};
/** The project request of the website published on 30 December 2026. */
function labelled({ form: _form, answers: _answers, ...request }: ProjectEnquiry) {
  return request as ProjectEnquiry;
}

function fakeAppsScript() {
  const rows: string[][] = [headers.slice()];
  const tabs = [{ properties: { sheetId: 7, title: 'Fintaxtech Enquiries' } }];
  const leads: string[][] = [leadHeaders.slice()];
  const appendLead = vi.fn((record: { values: string[][] }) => void leads.push(...record.values));
  const events: Record<string, any>[] = [];
  const access = { role: 'writer' };
  let locked = false;
  let now = start;
  const sendEmail = vi.fn();
  const quota = vi.fn(() => 50);
  const listEvents = vi.fn((_calendar: string, _options: Record<string, unknown>) => ({
    items: events,
    accessRole: access.role,
  }));
  const insertEvent = vi.fn((event: Record<string, any>, calendar: string, options: unknown) => {
    expect(locked).toBe(true);
    expect(calendar).toBe(calendarId);
    expect(options).toEqual({ conferenceDataVersion: 1, sendUpdates: 'all' });
    if (events.some(({ id }) => id === event.id)) throw new Error('409');
    const saved = {
      ...event,
      status: 'confirmed',
      created: new Date(now).toISOString(),
      organizer: { email: calendarId },
      hangoutLink: 'https://meet.google.com/new-meet-ing',
    };
    events.push(saved);
    return saved;
  });
  const batchUpdate = vi.fn();
  const append = vi.fn((record, _id, _range, _options) => {
    rows.push(...record.values);
    const range = `'Fintaxtech Enquiries'!A${rows.length}:K${rows.length}`;
    return { updates: { updatedRows: 1, updatedRange: range } };
  });
  const properties: Record<string, string> = {
    SHEET_ID: 'TEST_SHEET',
    SHEET_TAB_ID: '7',
    BUSINESS_INBOX: 'inbox@example.com',
    BOOKING_CALENDAR: calendarId,
    BOOKINGS_SINCE: new Date(start).toISOString(),
  };
  const script = runInNewContext(
    readFileSync('scripts/google-apps-script/enquiries/Code.gs', 'utf8') +
      '\n({ doGet, doPost, syncBookings, setup, setupLeads, FORMS, PROMO_REQUIRED, validPhone_, contactableEmail_, meaningful_ });',
    {
      Date: class extends Date {
        constructor(value: string | number = now) {
          super(value);
        }
        static now() {
          return now;
        }
      },
      PropertiesService: { getScriptProperties: () => ({ getProperties: () => properties }) },
      LockService: {
        getScriptLock: () => ({
          waitLock: () => {
            expect(locked).toBe(false);
            locked = true;
          },
          releaseLock: () => {
            locked = false;
          },
        }),
      },
      Utilities: {
        getUuid: randomUUID,
        formatDate: (date: Date, timeZone: string, format: string) => {
          if (format === 'H')
            return new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit' }).format(date);
          expect(format).toBe('EEE d MMM yyyy, HH:mm');
          return date.toLocaleString('en-GB', { timeZone });
        },
      },
      ContentService: {
        MimeType: { JSON: 'json' },
        createTextOutput: (text: string) => ({ setMimeType: () => text }),
      },
      MailApp: { sendEmail, getRemainingDailyQuota: quota },
      Calendar: { Events: { list: listEvents, insert: insertEvent } },
      Sheets: {
        Spreadsheets: {
          get: () => ({ sheets: tabs }),
          batchUpdate,
          Values: {
            get: (_id: string, range: string) => ({
              values: range.startsWith("'Leads'!")
                ? leads.slice(0, 1)
                : rows.map((row) => row.slice()),
            }),
            append: (
              record: { values: string[][] },
              id: string,
              range: string,
              options: object,
            ) => {
              expect(locked).toBe(true);
              expect(options).toEqual({ valueInputOption: 'RAW', insertDataOption: 'OVERWRITE' });
              return range === "'Leads'!A:S"
                ? appendLead(record)
                : append(record, id, range, options);
            },
            update: (body: { values: string[][] }, _id: string, range: string) => {
              const cell = range.match(/!K(\d+)$/);
              if (cell) rows[Number(cell[1]) - 1][10] = body.values[0][0];
              else rows[0] = body.values[0].slice();
            },
          },
        },
      },
    },
  );
  const post = (fields: Record<string, string>, queryString = '') =>
    JSON.parse(
      script.doPost({
        queryString,
        parameters: Object.fromEntries(
          Object.entries(fields).map(([name, value]) => [name, [value]]),
        ),
      }),
    );
  return {
    rows,
    tabs,
    leads,
    appendLead,
    events,
    properties,
    sendEmail,
    quota,
    listEvents,
    insertEvent,
    access,
    batchUpdate,
    append,
    post,
    script,
    sync: script.syncBookings as () => void,
    setup: script.setup as () => void,
    setupLeads: script.setupLeads as () => void,
    advance(ms: number) {
      now += ms;
    },
    // The website's own request, answered by the script.
    fetcher: (async (url, request) =>
      Response.json(
        request?.body
          ? post(Object.fromEntries(request.body as URLSearchParams))
          : JSON.parse(
              script.doGet({
                parameter: Object.fromEntries(new URL(String(url)).searchParams),
              }),
            ),
      )) as typeof fetch,
  };
}

const booking = (id: string, changes: Record<string, unknown> = {}) => ({
  id,
  status: 'confirmed',
  created: new Date(start + 60000).toISOString(),
  organizer: { email: calendarId },
  start: { dateTime: '2027-07-01T13:00:00Z' },
  hangoutLink: 'https://meet.google.com/abc-defg-hij',
  attendees: [{ email: calendarId, organizer: true }, { email: 'guest@example.com' }],
  description:
    '<b>Booked by</b>\nGuest &amp; Co\nguest@example.com\n07700900123\n<br>Book appointments for fintaxtech website',
  ...changes,
});

describe('website enquiries', () => {
  it('saves a message as plain text and sends one email that replies to the visitor', async () => {
    const gs = fakeAppsScript();
    await sendEnquiry(message, randomUUID(), gs.fetcher);
    expect(gs.rows).toHaveLength(2);
    expect(gs.rows[1].slice(2)).toEqual([
      new Date(start).toISOString(),
      'Contact form',
      message.name,
      message.email,
      message.phone,
      message.service,
      message.message,
      '',
      'SENT',
    ]);
    expect(gs.sendEmail).toHaveBeenCalledOnce();
    expect(gs.sendEmail.mock.calls[0][0]).toMatchObject({
      to: 'inbox@example.com',
      replyTo: message.email,
      subject: 'New message from Test Visitor: Not sure yet',
      body: expect.stringContaining(message.message),
    });
  });

  it('treats a repeated request as the same entry and refuses changed details', async () => {
    const gs = fakeAppsScript();
    const id = randomUUID();
    await sendEnquiry(message, id, gs.fetcher);
    await sendEnquiry(message, id, gs.fetcher);
    await expect(sendEnquiry({ ...message, name: 'Other' }, id, gs.fetcher)).rejects.toThrow();
    expect(gs.rows).toHaveLength(2);
    expect(gs.sendEmail).toHaveBeenCalledOnce();
  });

  it('accepts a contact message for every service on the form', async () => {
    const { fetcher, rows, advance } = fakeAppsScript();
    for (const { label } of contactServices) {
      const receipt = await sendEnquiry({ ...message, service: label }, randomUUID(), fetcher);
      expect(receipt.status, label).toBe('saved');
      expect(rows.at(-1)![7]).toBe(label);
      // The script limits how many messages one address can send in ten minutes.
      advance(11 * 60 * 1000);
    }
  });

  it('accepts a project enquiry with one contact method and shortens very long answers', async () => {
    const gs = fakeAppsScript();
    await sendEnquiry(
      { ...project, name: '', email: '', message: project.message + 'a'.repeat(90_000) },
      randomUUID(),
      gs.fetcher,
    );
    await sendEnquiry({ ...project, name: '', phone: '' }, randomUUID(), gs.fetcher);
    expect(gs.rows).toHaveLength(3);
    expect(gs.rows[1][3]).toBe('Project enquiry');
    expect(gs.rows[1][8]).toHaveLength(messageLimit);
    expect(gs.rows[1][8]).toContain('Shortened');
    expect(gs.sendEmail.mock.calls[0][0]).not.toHaveProperty('replyTo');
  });

  const refuses = (gs: ReturnType<typeof fakeAppsScript>, requests: object[]) => {
    for (const fields of requests)
      expect(gs.post(fields as Record<string, string>), JSON.stringify(fields)).toEqual({
        saved: false,
        reason: 'invalid',
      });
    expect(gs.append).not.toHaveBeenCalled();
    expect(gs.sendEmail).not.toHaveBeenCalled();
  };

  it('rejects a project enquiry that is unfinished, empty or cannot be answered', () => {
    const gs = fakeAppsScript();
    const valid = { ...project, website: '', submissionId: randomUUID() };
    const { status: _status, ...noStatus } = valid;
    const { answers: _answers, ...noAnswers } = valid;
    const complete = JSON.parse(project.answers);
    const answers = (changes: object) => ({
      ...valid,
      answers: JSON.stringify({ ...complete, ...changes }),
    });
    refuses(gs, [
      noStatus,
      noAnswers,
      { ...valid, type: 'project ', status: 'draft' },
      { ...valid, status: 'draft' },
      { ...valid, status: '' },
      { ...valid, email: '', phone: '' },
      { ...valid, email: '', phone: '12345' },
      { ...valid, email: '', phone: '07700 900123 (home' },
      { ...valid, email: 'not-an-email' },
      { ...valid, email: 'name@example.c' },
      { ...valid, email: '.name@example.com' },
      { ...valid, phone: 'call me' },
      { ...valid, message: '' },
      // The service and the questions must belong together.
      { ...valid, service: '' },
      { ...valid, service: 'Consultation' },
      { ...valid, service: 'Mobile App Development' },
      { ...valid, form: 'websites-3' },
      { ...valid, form: 'constructor' },
      { ...valid, form: 'websites-2' },
      // Contact details, a long message and an optional answer are not requirements.
      { ...valid, answers: '{}' },
      {
        ...valid,
        answers: JSON.stringify({ 'websites-1-9': 'One: a\nTwo: b\nThree: c\nFour: d' }),
      },
      { ...valid, answers: '' },
      { ...valid, answers: 'null' },
      { ...valid, answers: '["websites-1-1"]' },
      { ...valid, answers: 'websites-1-1: Not sure' },
      // One required question at a time is missing, blank or a placeholder.
      ...Object.keys(complete).flatMap((id) =>
        [
          undefined,
          '',
          '  \n\t ',
          '-',
          '...',
          'Not provided',
          ' NOT PROVIDED ',
          [],
          [''],
          null,
          5,
          {},
          ['Forms', ' '],
        ].map((value) => answers({ [id]: value })),
      ),
      // Only project enquiries have a status, a form and answers.
      { ...valid, type: 'contact' },
      { ...message, website: '', submissionId: randomUUID(), form: 'websites-1', answers: '{}' },
    ]);
    expect(gs.post(valid)).toMatchObject({ saved: true });
  });

  it('requires the questions that follow a choice, and the promotion’s company details', () => {
    const gs = fakeAppsScript();
    const request = (form: string, service: string, answers: object) => ({
      ...project,
      form,
      service,
      answers: JSON.stringify(answers),
      website: '',
      submissionId: randomUUID(),
    });
    const app = {
      'mobile-apps-1-1': 'New app',
      'mobile-apps-1-2': 'Not sure',
      'mobile-apps-1-4': 'Customers',
      'mobile-apps-1-5': ['Accounts', 'Other'],
    };
    const appRequest = (extra: object) =>
      request('mobile-apps-1', 'Mobile App Development', { ...app, ...extra });
    const promo = {
      ...JSON.parse(project.answers),
      'promo-uk': 'Yes',
      'promo-recent': 'No',
      'promo-website': 'Not sure',
      company: 'Example Ltd',
      'company-number': 'sc 123456',
    };
    const promoRequest = (extra: object) =>
      request('websites-1-promo', project.service, { ...promo, ...extra });
    refuses(gs, [
      appRequest({}),
      appRequest({ 'mobile-apps-1-5-other-name': 'Loyalty' }),
      ...['promo-uk', 'promo-recent', 'promo-website', 'company', 'company-number'].map((id) =>
        promoRequest({ [id]: undefined }),
      ),
      promoRequest({ company: ' ' }),
      promoRequest({ 'company-number': '1234' }),
      request('branding-1-promo', 'Branding and Graphic Design', {
        ...promo,
        'branding-1-2': ['Logo'],
        'branding-1-design': ['Minimal'],
        'branding-1-4': 'New business',
      }),
    ]);
    expect(
      gs.post(
        appRequest({
          'mobile-apps-1-5-other-name': 'Loyalty',
          'mobile-apps-1-5-other-description': 'Points',
        }),
      ),
    ).toMatchObject({ saved: true });
    expect(gs.post(promoRequest({}))).toMatchObject({ saved: true });
  });

  it('lists exactly the questions that the website requires', () => {
    const { FORMS, PROMO_REQUIRED } = fakeAppsScript().script;
    const required = (journey: Journey) =>
      visibleQuestions(journey)
        .filter((question) => !question.optional && question.type !== 'contact')
        .map(({ id }) => id);
    const journeys: Journey[] = services.flatMap(({ id }) =>
      (['1', '2'] as const).map((stage) => ({
        service: id,
        stage,
        answers: {},
        promo: false,
        short: false,
      })),
    );
    journeys.push({ service: 'branding', stage: '2', answers: {}, promo: false, short: true });
    expect(Object.keys(FORMS).sort()).toEqual(journeys.map(formName).sort());
    for (const journey of journeys) {
      const name = formName(journey);
      const form = FORMS[name];
      expect(form.service, name).toBe(services.find(({ id }) => id === journey.service)!.name);
      const base = form.required.split(' ');
      expect([...base].sort(), name).toEqual(required(journey).sort());
      // Choosing any option must add the same questions on both sides.
      for (const question of visibleQuestions(journey))
        for (const option of question.type === 'contact' ? [] : (question.options ?? [])) {
          const answers = { [question.id]: question.type === 'multi' ? [option] : option };
          const added = ((form.when ?? []) as [string, string[], string][])
            .filter(([id, choices]) => id === question.id && choices.includes(option))
            .flatMap(([, , ids]) => ids.split(' '));
          expect([...base, ...added].sort(), `${name}: ${option}`).toEqual(
            required({ ...journey, answers }).sort(),
          );
        }
    }
    expect(PROMO_REQUIRED.split(' ')).toEqual([
      ...promoQuestions.map(({ id }) => id),
      'company',
      'company-number',
    ]);
  });

  it('agrees with the website about contact details and empty answers', () => {
    const { validPhone_, contactableEmail_, meaningful_ } = fakeAppsScript().script;
    for (const email of [
      'name@example.com',
      "o'brien+work@mail.example.co.uk",
      'NAME@EXAMPLE.COM',
      'a@xn--bcher-kva.example',
      'a@example.xn--p1ai',
      'a@b.c',
      '.a@example.com',
      'a.@example.com',
      'a..b@example.com',
      'a@-example.com',
      'a@example',
      'a@example.123',
      'a b@example.com',
      `${'a'.repeat(65)}@example.com`,
      `a@${'b'.repeat(64)}.com`,
      'a@@example.com',
      'name@example.com, other@example.com',
    ])
      expect(contactableEmail_(email), email).toBe(validContactEmail(email));
    for (const phone of [
      '07700 900123',
      '+44 7700 900123',
      '0044 7700 900123',
      '+44 (0)7700 900123',
      '(020) 7946 0000',
      '+92 300 1234567',
      '+1 (415) 555-0100',
      '12345',
      '7700900123',
      '(07700 900123',
      '+0 1234567890',
      '07700 900123 ext 4',
    ])
      expect(validPhone_(phone), phone).toBe(validWhatsAppNumber(phone));
    for (const answer of [
      '5',
      'no',
      'Not sure',
      'نعم',
      'Not provided yet',
      'Not provided',
      '-',
      ' ',
      '👍',
    ])
      expect(meaningful_(answer), answer).toBe(meaningful(answer));
  });

  it('still accepts a finished enquiry from the previous website version', async () => {
    const gs = fakeAppsScript();
    await sendEnquiry(labelled(project), randomUUID(), gs.fetcher);
    expect(gs.rows).toHaveLength(2);
    const old = { ...labelled(project), website: '', submissionId: randomUUID() };
    const { status: _status, ...oldest } = old;
    gs.append.mockClear();
    gs.sendEmail.mockClear();
    refuses(gs, [
      oldest,
      { ...old, status: 'draft' },
      { ...old, service: 'Consultation' },
      { ...old, message: 'Hello' },
      { ...old, message: 'Goal?: Enquiries\nPages?: Five\nFeatures?: Not provided' },
      { ...old, message: 'Goal?: One\nGoal?: Two\ngoal?: Three' },
      { ...old, message: 'Company name: A Ltd\nUK company number: SC123456\nGoal?: One' },
    ]);
  });

  it('records the same enquiry once, even with a new ID after a reload', async () => {
    const gs = fakeAppsScript();
    const send = async (enquiry = project, id = randomUUID()) =>
      (await sendEnquiry(enquiry, id, gs.fetcher)).status;
    const id = randomUUID();
    expect(await send(project, id)).toBe('saved');
    // The first answer may have been lost, so the same ID still counts as this lead.
    expect(await send(project, id)).toBe('saved');
    for (let i = 0; i < 8; i++) expect(await send()).toBe('repeated');
    expect(await send(labelled(project))).toBe('repeated');
    expect(gs.rows).toHaveLength(2);
    expect(gs.sendEmail).toHaveBeenCalledOnce();
    // Different content, or the same content sent on another day, is a separate entry.
    expect(await send({ ...project, message: project.message + '\nMore?: Yes' })).toBe('saved');
    expect(await send({ ...project, email: 'other@example.com' })).toBe('saved');
    expect(await send({ ...message, message: project.message } as never)).toBe('saved');
    gs.advance(25 * 60 * 60 * 1000);
    expect(await send()).toBe('saved');
    expect(gs.rows).toHaveLength(6);
  });

  it('tells a refusal apart from an unconfirmed answer', async () => {
    const gs = fakeAppsScript();
    await expect(
      sendEnquiry({ ...project, answers: '{}' }, randomUUID(), gs.fetcher),
    ).rejects.toBeInstanceOf(EnquiryRefused);
    gs.append.mockImplementationOnce(() => {
      throw new Error('Sheets is unavailable');
    });
    const id = randomUUID();
    const failure = await sendEnquiry(project, id, gs.fetcher).catch((error) => error);
    expect(failure).toBeInstanceOf(Error);
    expect(failure).not.toBeInstanceOf(EnquiryRefused);
    expect(await sendEnquiry(project, id, gs.fetcher)).toEqual({
      status: 'saved',
      reference: gs.rows[1][1],
    });
    expect(gs.rows).toHaveLength(2);
  });

  it('shows the deployed version without reading or writing anything', () => {
    const gs = fakeAppsScript();
    expect(JSON.parse(gs.script.doGet({ parameter: { view: 'version' } }))).toEqual({ version: 4 });
    expect(gs.listEvents).not.toHaveBeenCalled();
    expect(gs.append).not.toHaveBeenCalled();
  });

  it('saves the shortest finished questionnaire for every service, and only when finished', async () => {
    const nobody: Customer = { name: '', company: '', email: '', phone: '', companyNumber: '' };
    const variants = services.flatMap(({ id }) => [
      { service: id, stage: '1', short: false, promo: false },
      { service: id, stage: '2', short: false, promo: false },
    ]) as Omit<Journey, 'answers'>[];
    variants.push(
      { service: 'branding', stage: '2', short: true, promo: false },
      { service: 'websites', stage: '1', short: false, promo: true },
      { service: 'websites', stage: '2', short: false, promo: true },
    );
    const { FORMS } = fakeAppsScript().script;
    // Each choice that adds more questions, as well as the first option throughout.
    const branches = (variant: (typeof variants)[number]) => {
      const name = formName({ ...variant, answers: {}, promo: false });
      const when: [string, string[], string][] = FORMS[name].when ?? [];
      const choices = when.flatMap(([id, options]) => options.map((option) => ({ [id]: option })));
      return [{}, ...choices] as Record<string, string>[];
    };
    for (const [variant, chosen, method] of variants.flatMap((variant) =>
      branches(variant).flatMap((chosen) =>
        (['Email', 'WhatsApp'] as const).map((method) => [variant, chosen, method] as const),
      ),
    )) {
      const label = JSON.stringify({ ...variant, chosen, method });
      const journey: Journey = { ...variant, answers: {} };
      expect(missingPart(journey, nobody), label).toBe('answers');
      // Answer only what is required, following the branches that appear.
      for (let i = 0; i < visibleQuestions(journey).length; i++) {
        const question = visibleQuestions(journey)[i];
        if (question.optional) continue;
        const option =
          question.type === 'contact' ? method : (chosen[question.id] ?? question.options?.[0]);
        journey.answers[question.id] = question.type === 'multi' ? [option!] : (option ?? 'Text');
        const field = contactField(question, journey.answers);
        if (!field) continue;
        expect(missingPart(journey, nobody), label).toBe('answers');
        journey.answers[field.id] = method === 'Email' ? 'client@example.com' : '07700 900123';
      }
      const customer = { ...nobody };
      if (variant.promo) {
        expect(missingPart(journey, customer), label).toBe('company');
        Object.assign(customer, { company: 'Example Ltd', companyNumber: 'SC123456' });
      }
      if (!visibleQuestions(journey).some(({ type }) => type === 'contact')) {
        expect(missingPart(journey, customer), label).toBe('contact');
        expect(missingPart(journey, { ...customer, email: 'invalid' }), label).toBe('contact');
        expect(missingPart(journey, { ...customer, phone: '12345' }), label).toBe('contact');
        if (method === 'Email') customer.email = 'client@example.com';
        else customer.phone = '07700 900123';
      }
      expect(missingPart(journey, customer), label).toBeNull();
      if (variant.promo)
        expect(missingPart(journey, { ...customer, company: '-' }), label).toBe('company');
      const previous = fakeAppsScript();
      await sendEnquiry(
        labelled(projectEnquiry(journey, customer)),
        randomUUID(),
        previous.fetcher,
      );
      expect(previous.rows, label).toHaveLength(2);
      const gs = fakeAppsScript();
      await sendEnquiry(projectEnquiry(journey, customer), randomUUID(), gs.fetcher);
      expect(gs.rows, label).toHaveLength(2);
      expect(gs.rows[1].slice(5, 8), label).toEqual([
        method === 'Email' ? 'client@example.com' : '',
        method === 'Email' ? '' : '07700 900123',
        services.find(({ id }) => id === variant.service)!.name,
      ]);
      expect(gs.sendEmail).toHaveBeenCalledOnce();
    }
  });

  it('rejects spam and malformed requests without writing or emailing', () => {
    const gs = fakeAppsScript();
    const valid = { ...message, website: '', submissionId: randomUUID() } as Record<string, string>;
    const { phone: _phone, ...missing } = valid;
    for (const fields of [
      { ...valid, website: 'https://spam.example' },
      { ...valid, email: 'not-an-email' },
      { ...valid, email: '' },
      { ...valid, name: 'Name\nBcc: other@example.com' },
      { ...valid, message: ' ' },
      { ...valid, type: 'constructor' },
      { ...valid, submissionId: '1' },
      { ...valid, extra: 'field' },
      missing,
    ])
      expect(gs.post(fields)).toEqual({ saved: false, reason: 'invalid' });
    expect(gs.post(valid, 'a=b')).toEqual({ saved: false, reason: 'invalid' });
    expect(gs.append).not.toHaveBeenCalled();
    expect(gs.sendEmail).not.toHaveBeenCalled();
  });

  it('limits floods and recovers after ten minutes', async () => {
    const gs = fakeAppsScript();
    let count = 0;
    const send = () =>
      sendEnquiry({ ...message, message: `Message ${++count}` }, randomUUID(), gs.fetcher);
    for (let i = 0; i < 5; i++) await send();
    await expect(send()).rejects.toThrow();
    gs.advance(11 * 60 * 1000);
    await send();
    expect(gs.rows).toHaveLength(7);
  });

  it('never reports success when the sheet is not ready or the append is unconfirmed', async () => {
    const gs = fakeAppsScript();
    gs.append.mockReturnValueOnce({ updates: { updatedRows: 0, updatedRange: '' } });
    await expect(sendEnquiry(message, randomUUID(), gs.fetcher)).rejects.toThrow();
    gs.rows[0][0] = 'Changed';
    await expect(sendEnquiry(message, randomUUID(), gs.fetcher)).rejects.toThrow();
    expect(gs.sendEmail).not.toHaveBeenCalled();
  });

  it('keeps the entry when the email fails and sends it on a later run', async () => {
    const gs = fakeAppsScript();
    gs.sendEmail.mockImplementationOnce(() => {
      throw new Error('quota');
    });
    await sendEnquiry(message, randomUUID(), gs.fetcher);
    expect(gs.rows[1][10]).toBe('FAILED');
    gs.quota.mockReturnValueOnce(0);
    gs.sync();
    expect(gs.rows[1][10]).toBe('FAILED');
    gs.sync();
    gs.sync();
    expect(gs.rows[1][10]).toBe('SENT');
    expect(gs.sendEmail).toHaveBeenCalledTimes(2);
  });
});

describe('leads tab', () => {
  const clicked = 'EAIaIQobChMI_test-click';
  const sent = {
    ad_consent: 'granted',
    landing: '/services/websites/',
    utm_source: 'google',
    utm_medium: 'cpc',
    utm_campaign: 'dundee websites',
    utm_id: '21034567890',
    gclid: clicked,
  };
  const request = (attribution?: unknown) => {
    const fields: Record<string, string> = {
      ...message,
      website: '',
      submissionId: randomUUID(),
    };
    if (attribution !== undefined)
      fields.attribution =
        typeof attribution === 'string' ? attribution : JSON.stringify(attribution);
    return fields;
  };
  const blank = Array(8).fill('');

  it('adds one row for each kind of entry, with no personal details', async () => {
    const gs = fakeAppsScript();
    await sendEnquiry(message, randomUUID(), gs.fetcher);
    await sendEnquiry(project, randomUUID(), gs.fetcher);
    gs.events.push(booking('one'));
    gs.sync();
    gs.sync();
    expect(gs.leads.slice(1)).toEqual(
      gs.rows
        .slice(1)
        .map(([, reference, received, type, , , , service]) => [
          reference,
          received,
          type,
          service,
          ...blank,
          'New',
        ]),
    );
    expect(gs.leads).toHaveLength(4);
    for (const detail of [message.name, message.email, message.phone, 'Second line', 'guest@'])
      expect(JSON.stringify(gs.leads)).not.toContain(detail);
  });

  it('records the campaign that the visitor allowed', () => {
    const gs = fakeAppsScript();
    expect(gs.post(request(sent))).toMatchObject({ saved: true });
    expect(gs.leads[1].slice(4)).toEqual([
      '/services/websites/',
      'google',
      'cpc',
      'dundee websites',
      '21034567890',
      'gclid',
      clicked,
      'Granted',
      'New',
    ]);
    // The enquiry itself is stored exactly as before.
    expect(gs.rows[1]).toHaveLength(headers.length);
    expect(JSON.stringify(gs.rows)).not.toContain(clicked);
  });

  it('names Google as the source of a click without labels', () => {
    const gs = fakeAppsScript();
    gs.post(request({ ad_consent: 'granted', landing: '/', wbraid: clicked }));
    expect(gs.leads[1].slice(4, 12)).toEqual([
      '/',
      'google',
      'cpc',
      '',
      '',
      'wbraid',
      clicked,
      'Granted',
    ]);
  });

  it('never refuses an enquiry because of its campaign details', () => {
    const bad = [
      '',
      'not json',
      'null',
      '[]',
      'x'.repeat(2001),
      { ...sent, ad_consent: undefined },
      { ad_consent: 'granted', landing: '/' },
      {
        ad_consent: 'granted',
        landing: '/',
        utm_source: 'private@example.com',
        utm_campaign: '07700 900123',
        utm_id: 5,
        gclid: '=1+1',
      },
    ];
    for (const value of bad) {
      const gs = fakeAppsScript();
      expect(gs.post(request(value)), String(value).slice(0, 40)).toMatchObject({ saved: true });
      expect(gs.leads[1].slice(4, 12)).toEqual(blank);
    }
    const gs = fakeAppsScript();
    gs.post(request({ ...sent, landing: 'https://example.com/', extra: 'Private' }));
    expect(gs.leads[1][4]).toBe('');
    expect(JSON.stringify(gs.leads)).not.toContain('Private');
    // Any other extra field is still refused.
    expect(gs.post({ ...request(sent), extra: 'x' })).toMatchObject({ saved: false });
  });

  it('ignores the campaign when it looks for a repeat', () => {
    const gs = fakeAppsScript();
    const first = request(sent);
    const { reference } = gs.post(first);
    expect(gs.post({ ...first, attribution: JSON.stringify({ ...sent, utm_id: '9' }) })).toEqual({
      saved: true,
      reference,
    });
    expect(gs.post(request())).toEqual({ saved: true, reference, repeated: true });
    expect(gs.rows).toHaveLength(2);
    expect(gs.leads).toHaveLength(2);
  });

  it('saves and emails the enquiry even when the Leads tab is missing, changed or failing', async () => {
    for (const problem of ['missing', 'changed', 'failing']) {
      const gs = fakeAppsScript();
      if (problem === 'missing') gs.leads.length = 0;
      if (problem === 'changed') gs.leads[0][4] = 'Notes';
      if (problem === 'failing')
        gs.appendLead.mockImplementationOnce(() => {
          throw new Error('500');
        });
      expect(await sendEnquiry(message, randomUUID(), gs.fetcher)).toMatchObject({
        status: 'saved',
      });
      expect(gs.rows[1][10], problem).toBe('SENT');
      expect(gs.leads.length, problem).toBeLessThan(2);
    }
  });

  it('allows extra columns after its own', () => {
    const gs = fakeAppsScript();
    gs.leads[0].push('Notes');
    gs.post(request(sent));
    expect(gs.leads).toHaveLength(2);
  });

  it('creates the tab once, in one request, without touching the enquiries', () => {
    const gs = fakeAppsScript();
    gs.setupLeads();
    expect(gs.batchUpdate).toHaveBeenCalledOnce();
    const { requests } = gs.batchUpdate.mock.calls[0][0];
    const { sheetId } = requests[0].addSheet.properties;
    expect(sheetId).not.toBe(7);
    expect(requests[0].addSheet.properties).toMatchObject({ title: 'Leads' });
    expect(
      requests[1].updateCells.rows[0].values.map(
        (cell: { userEnteredValue: { stringValue: string } }) => cell.userEnteredValue.stringValue,
      ),
    ).toEqual(leadHeaders);
    // Every request is for the new tab only.
    for (const { updateCells, setDataValidation, repeatCell } of requests.slice(1))
      expect((updateCells?.start ?? setDataValidation?.range ?? repeatCell?.range).sheetId).toBe(
        sheetId,
      );
    gs.tabs.push({ properties: { sheetId, title: 'Leads' } });
    gs.setupLeads();
    expect(gs.batchUpdate).toHaveBeenCalledOnce();
    gs.leads[0][0] = 'Changed';
    expect(() => gs.setupLeads()).toThrow('Leads tab headers');
  });
});

describe('calendar bookings', () => {
  it('records each new booking once with UK time, contact details and one email', () => {
    const gs = fakeAppsScript();
    gs.events.push(booking('one'));
    gs.sync();
    gs.sync();
    expect(gs.listEvents.mock.calls[0][0]).toBe(calendarId);
    expect(gs.rows).toHaveLength(2);
    expect(gs.rows[1][0]).toBe('booking-one');
    expect(gs.rows[1].slice(3)).toEqual([
      'Booking',
      'Guest & Co',
      'guest@example.com',
      '07700900123',
      'Consultation',
      'Book appointments for fintaxtech website\nGoogle Meet: https://meet.google.com/abc-defg-hij',
      '01/07/2027, 14:00:00',
      'SENT',
    ]);
    expect(gs.sendEmail).toHaveBeenCalledOnce();
    expect(gs.sendEmail.mock.calls[0][0]).toMatchObject({ replyTo: 'guest@example.com' });
  });

  it('ignores ordinary, cancelled, older and other people’s events', () => {
    const gs = fakeAppsScript();
    gs.events.push(
      booking('private', { description: 'Dentist' }),
      booking('cancelled', { status: 'cancelled' }),
      booking('old', { created: new Date(start - 1).toISOString() }),
      { id: 'deleted', status: 'cancelled' },
      booking('imitation', { organizer: { email: 'other@example.com' } }),
    );
    gs.sync();
    expect(gs.rows).toHaveLength(1);
    expect(gs.sendEmail).not.toHaveBeenCalled();
  });
});

describe('website bookings', () => {
  const meeting: Booking = {
    name: 'Guest & Co',
    email: 'guest@example.com',
    phone: '',
    message: 'A new website',
    start: '2026-12-28T10:00:00.000Z',
  };
  const busy = (from: string, to: string, changes = {}) => ({
    id: from,
    start: { dateTime: from },
    end: { dateTime: to },
    ...changes,
  });

  it('offers UK hours at least 24 hours and at most 60 days ahead, across a clock change', async () => {
    const gs = fakeAppsScript();
    const slots = await getSlots(gs.fetcher);
    expect(slots.slice(0, 5)).toEqual([
      '2026-12-28T10:00:00.000Z',
      '2026-12-28T10:30:00.000Z',
      '2026-12-28T11:00:00.000Z',
      '2026-12-28T11:30:00.000Z',
      '2026-12-29T12:00:00.000Z',
    ]);
    expect(slots.at(-1)).toBe('2027-02-24T15:30:00.000Z');
    // Monday 28 December, 12:45: Tuesday's first two slots are now too soon.
    gs.advance((2 * 24 + 3.75) * 60 * 60 * 1000);
    expect((await getSlots(gs.fetcher))[0]).toBe('2026-12-29T13:00:00.000Z');
    // The UK clocks go forward on 28 March 2027.
    gs.advance(80 * 24 * 60 * 60 * 1000);
    const spring = await getSlots(gs.fetcher);
    expect(spring).toContain('2027-03-26T10:00:00.000Z');
    expect(spring).toContain('2027-03-29T09:00:00.000Z');
    expect(spring).not.toContain('2027-03-29T11:00:00.000Z');
  });

  it('leaves out busy times, and ignores free, declined and cancelled events', async () => {
    const gs = fakeAppsScript();
    const [from, to] = ['2026-12-28T10:00:00Z', '2026-12-28T11:00:00Z'];
    gs.events.push(
      busy(from, to, { transparency: 'transparent' }),
      busy(from, to, { status: 'cancelled' }),
      busy(from, to, { attendees: [{ self: true, responseStatus: 'declined' }] }),
    );
    expect(await getSlots(gs.fetcher)).toContain(meeting.start);
    gs.events.push(busy('2026-12-28T10:15:00Z', '2026-12-28T11:00:00Z'), {
      id: 'holiday',
      start: { date: '2026-12-29' },
      end: { date: '2026-12-30' },
    });
    expect((await getSlots(gs.fetcher)).slice(0, 3)).toEqual([
      '2026-12-28T11:00:00.000Z',
      '2026-12-28T11:30:00.000Z',
      '2026-12-30T14:00:00.000Z',
    ]);
  });

  it('creates one event, row and email, and a repeated request changes nothing', async () => {
    const gs = fakeAppsScript();
    const id = randomUUID();
    const first = await bookSlot(meeting, id, gs.fetcher);
    expect(first).toEqual({ status: 'booked', reference: gs.rows[1][1] });
    // A retry gets the same reference, so it cannot be counted as another booking.
    expect(await bookSlot(meeting, id, gs.fetcher)).toEqual(first);
    gs.sync();
    expect(gs.insertEvent).toHaveBeenCalledOnce();
    const [event] = gs.insertEvent.mock.calls[0];
    expect(event).toMatchObject({
      start: { dateTime: meeting.start },
      end: { dateTime: '2026-12-28T10:30:00.000Z' },
      attendees: [{ email: meeting.email }],
    });
    // The invitation must not carry a stranger's text to the address they typed.
    const { extendedProperties: _private, ...invitation } = event;
    expect(JSON.stringify(invitation)).not.toContain(meeting.message);
    expect(JSON.stringify(invitation)).not.toContain(meeting.name);
    expect(gs.rows).toHaveLength(2);
    expect(gs.rows[1].slice(3)).toEqual([
      'Booking',
      'Guest & Co',
      'guest@example.com',
      '',
      'Consultation',
      'A new website\nGoogle Meet: https://meet.google.com/new-meet-ing',
      '28/12/2026, 10:00:00',
      'SENT',
    ]);
    expect(gs.sendEmail).toHaveBeenCalledOnce();
    expect(gs.sendEmail.mock.calls[0][0]).toMatchObject({ replyTo: meeting.email });
    expect(await getSlots(gs.fetcher)).not.toContain(meeting.start);
  });

  it('records the campaign that led to a booking', () => {
    const gs = fakeAppsScript();
    const attribution = JSON.stringify({
      ad_consent: 'granted',
      landing: '/book/',
      utm_source: 'newsletter',
    });
    const request = { ...meeting, type: 'booking', service: 'Consultation', website: '' };
    expect(gs.post({ ...request, submissionId: randomUUID(), attribution })).toMatchObject({
      saved: true,
    });
    expect(gs.leads[1].slice(2)).toEqual([
      'Booking',
      'Consultation',
      '/book/',
      'newsletter',
      '',
      '',
      '',
      '',
      '',
      'Granted',
      'New',
    ]);
  });

  it('refuses a time that is taken, too soon or outside the hours', async () => {
    const gs = fakeAppsScript();
    await bookSlot(meeting, randomUUID(), gs.fetcher);
    for (const time of [
      meeting.start,
      '2026-12-26T10:00:00.000Z',
      '2026-12-28T10:15:00.000Z',
      '2026-12-28T15:00:00.000Z',
      '2027-06-07T09:00:00.000Z',
    ])
      expect(await bookSlot({ ...meeting, start: time }, randomUUID(), gs.fetcher)).toEqual({
        status: 'taken',
      });
    expect(gs.insertEvent).toHaveBeenCalledOnce();
    expect(gs.rows).toHaveLength(2);
  });

  it('completes a booking whose row was not saved, by a retry or the next sync', async () => {
    for (const finish of ['retry', 'sync']) {
      const gs = fakeAppsScript();
      const id = randomUUID();
      gs.append.mockReturnValueOnce({ updates: { updatedRows: 0, updatedRange: '' } });
      await expect(bookSlot(meeting, id, gs.fetcher)).rejects.toThrow();
      expect(gs.rows).toHaveLength(1);
      if (finish === 'sync') gs.sync();
      expect(await bookSlot(meeting, id, gs.fetcher)).toMatchObject({ status: 'booked' });
      expect(gs.insertEvent).toHaveBeenCalledOnce();
      expect(gs.rows).toHaveLength(2);
      expect(gs.rows[1][0]).toBe(id);
      expect(gs.rows[1][4]).toBe(meeting.name);
    }
  });

  it('limits repeated bookings and rejects malformed ones', async () => {
    const gs = fakeAppsScript();
    const slots = await getSlots(gs.fetcher);
    const book = (index: number, changes = {}) =>
      bookSlot({ ...meeting, start: slots[index], ...changes }, randomUUID(), gs.fetcher);
    await expect(book(0, { name: '' })).rejects.toThrow();
    await expect(book(0, { message: 'a'.repeat(901) })).rejects.toThrow();
    await expect(book(0, { start: 'tomorrow' })).rejects.toThrow();
    await expect(book(0, { website: 'https://spam.example' })).rejects.toThrow();
    await book(0);
    await book(1);
    await expect(book(2)).rejects.toThrow();
    for (let i = 2; i < 10; i++) await book(i, { email: `guest${i}@example.com` });
    await expect(book(10, { email: 'last@example.com' })).rejects.toThrow();
    expect(gs.insertEvent).toHaveBeenCalledTimes(10);
  });

  it('reports free times as unavailable when the calendar cannot be read', async () => {
    const gs = fakeAppsScript();
    gs.listEvents.mockImplementationOnce(() => {
      throw new Error('403');
    });
    await expect(getSlots(gs.fetcher)).rejects.toThrow();
  });
});

it('shows days and times in the visitor’s own time zone', () => {
  const slot = '2026-12-28T11:30:00.000Z';
  expect([...groupByDay([slot], 'Pacific/Auckland').keys()]).toEqual(['2026-12-29']);
  expect([...groupByDay([slot], 'America/New_York').keys()]).toEqual(['2026-12-28']);
  expect(timeLabel('2026-12-29T12:00:00.000Z', 'Europe/London')).toMatch(/^12:00\sPM$/);
  expect(monthDays('2027-02')).toMatchObject({ blanks: 0 });
  expect(monthDays('2027-02').days).toHaveLength(28);
  expect(monthDays('2027-01').blanks).toBe(4);
});

it('sets up an empty tab once and refuses the wrong tab', () => {
  const gs = fakeAppsScript();
  gs.rows.length = 0;
  gs.setup();
  gs.setup();
  expect(gs.rows).toEqual([headers]);
  expect(gs.batchUpdate).toHaveBeenCalledOnce();
  gs.properties.SHEET_TAB_ID = '8';
  expect(gs.setup).toThrow('Check SHEET_ID and SHEET_TAB_ID');
  gs.properties.SHEET_TAB_ID = '7';
  gs.access.role = 'reader';
  expect(gs.setup).toThrow('permission to make changes');
});
