// Website messages, project enquiries and bookings: one row in the sheet, one email, and one row in
// the Leads tab for following up. The Leads tab never holds a name, contact detail or message.
// It also lists free times and creates the calendar event for a booking.
// Script Properties: SHEET_ID, SHEET_TAB_ID, BUSINESS_INBOX, BOOKING_CALENDAR, BOOKINGS_SINCE.
// Increase this whenever the request or its checks change.
const VERSION = 4;
const TAB_TITLE = 'Fintaxtech Enquiries';
const TABLE = "'" + TAB_TITLE + "'!A:K";
const HEADERS = [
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
const COLUMN = Object.fromEntries(HEADERS.map((heading, index) => [heading, index]));
const LEADS_TITLE = 'Leads';
// The script fills these in once for each entry and never changes them again.
const LEAD_HEADERS = [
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
  // You fill these in.
  'Qualified date',
  'Proposal sent date',
  'Won date',
  'Lost date',
  'Lost reason',
  'Project value (GBP before VAT)',
];
const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal sent',
  'Won',
  'Lost',
  'Not a lead',
  'Duplicate',
];
const LOST_REASONS = ['Price', 'Timing', 'Chose someone else', 'No reply', 'Not a fit', 'Other'];
const CLICK_IDS = ['gclid', 'gbraid', 'wbraid'];
const FIELDS = ['submissionId', 'type', 'name', 'email', 'phone', 'service', 'message', 'website'];
const TYPES = { contact: 'Contact form', project: 'Project enquiry' };
const BOOKING = 'Booking';
// Only a finished questionnaire that the visitor chose to submit has this status.
const COMPLETE = 'complete';
// What a finished questionnaire must contain. The website sends the form name and its answers by
// question ID, so wording can change freely. "when" adds the questions that follow a choice.
// A unit test compares this list with the website's questions. If a required question is removed
// or renamed, deploy this script first. If one is added, publish the website first.
const FORMS = {
  'branding-1': {
    service: 'Branding and Graphic Design',
    required: 'branding-1-2 branding-1-design branding-1-4',
  },
  'branding-2': {
    service: 'Branding and Graphic Design',
    required:
      'branding-2-1 branding-2-2 branding-2-3 branding-2-4 branding-2-5 branding-2-6 ' +
      'branding-2-7 branding-2-8 branding-2-9 branding-2-10',
  },
  'branding-short': {
    service: 'Branding and Graphic Design',
    required: 'branding-2-1 branding-2-2 branding-2-3 branding-2-4 branding-2-5',
  },
  'websites-1': {
    service: 'Website Design and Development',
    required: 'websites-1-1 websites-1-2 websites-1-4',
  },
  'websites-2': {
    service: 'Website Design and Development',
    required:
      'websites-1-1 websites-2-1 websites-2-2 websites-2-3 websites-2-4 websites-2-5 ' +
      'websites-2-6 websites-2-7 websites-2-8 websites-2-10',
    when: [['websites-1-1', ['Complete redesign and rebuild'], 'websites-2-9']],
  },
  'mobile-apps-1': {
    service: 'Mobile App Development',
    required: 'mobile-apps-1-1 mobile-apps-1-2 mobile-apps-1-4 mobile-apps-1-5',
    when: [
      [
        'mobile-apps-1-5',
        ['Other'],
        'mobile-apps-1-5-other-name mobile-apps-1-5-other-description',
      ],
    ],
  },
  'mobile-apps-2': {
    service: 'Mobile App Development',
    required:
      'mobile-apps-2-1 mobile-apps-2-2 mobile-apps-2-3 mobile-apps-2-4 mobile-apps-2-5 ' +
      'mobile-apps-2-6 mobile-apps-2-7 mobile-apps-2-8 mobile-apps-2-9',
  },
  'ai-automation-1': {
    service: 'Software Automation',
    required: 'ai-automation-1-kind ai-automation-1-3 ai-automation-1-8',
    when: [['ai-automation-1-kind', ['Other'], 'ai-automation-1-kind-other']],
  },
  'ai-automation-2': {
    service: 'Software Automation',
    required: 'ai-automation-2-kind',
    when: [
      ['ai-automation-2-kind', ['Other'], 'ai-automation-2-kind-other'],
      [
        'ai-automation-2-kind',
        ['Content or document processing'],
        'ai-automation-2-1 ai-automation-2-2 ai-automation-2-3 ai-automation-2-4 ' +
          'ai-automation-2-5 ai-automation-2-6 ai-automation-2-7 ai-automation-2-8 ' +
          'ai-automation-2-9 ai-automation-2-10 ai-automation-2-11',
      ],
      [
        'ai-automation-2-kind',
        [
          'Data extraction or classification',
          'Repetitive administrative workflow',
          'AI assistant or knowledge helper',
          'Connection between business systems',
          'Not sure',
          'Other',
        ],
        'ai-automation-2-process ai-automation-2-trigger ai-automation-2-inputs ' +
          'ai-automation-2-steps ai-automation-2-systems ai-automation-2-access ' +
          'ai-automation-2-output ai-automation-2-frequency ai-automation-2-volume ' +
          'ai-automation-2-approval ai-automation-2-exceptions ai-automation-2-sensitivity',
      ],
      ['ai-automation-2-kind', ['AI assistant or knowledge helper'], 'ai-automation-2-knowledge'],
      [
        'ai-automation-2-kind',
        ['Connection between business systems'],
        'ai-automation-2-connection',
      ],
    ],
  },
  'seo-1': {
    service: 'SEO, AEO & GEO',
    required: 'seo-1-1 seo-1-2 seo-1-3 seo-1-4 seo-1-5',
  },
  'seo-2': {
    service: 'SEO, AEO & GEO',
    required: 'seo-2-1 seo-2-2 seo-2-3 seo-2-4 seo-2-5',
  },
};
// The launch promotion adds these to a website questionnaire.
const PROMO = '-promo';
const PROMO_REQUIRED = 'promo-uk promo-recent promo-website company company-number';
// The website published on 30 December 2026 sends no form or answers, only one "Question: answer"
// line for each answer. Its page checks that the questionnaire is finished. Delete this constant
// and labelledAnswers_() once the next version of the website has been live for a week.
const MINIMUM_ANSWERS = 3;
// The same enquiry sent again within this time, from a reloaded page for example, is one entry.
const REPEAT_WINDOW = 24 * 60 * 60 * 1000;
// A sheet cell holds at most 50,000 characters.
const MESSAGE_LIMIT = 45000;
const HOUR = 60 * 60 * 1000;
const BOOKING_WINDOW = 7 * 24 * HOUR;

// Bookable UK hours for each weekday (0 is Sunday), as [from, to]. 13.5 means 13:30.
// To block other times, add an event marked Busy to the booking calendar.
const BOOKING_HOURS = { 1: [10, 12], 2: [12, 14], 3: [14, 16], 4: [11, 13], 5: [10, 12] };
const MEETING = HOUR / 2;
const NOTICE = 24 * HOUR;
const DAYS_AHEAD = 60;
// The visitor's details are kept on the event, where one value holds at most 1,024 characters.
const BOOKING_MESSAGE_LIMIT = 900;

function doGet(event) {
  if (event && event.parameter && event.parameter.view === 'slots') {
    try {
      const config = settings_();
      return reply_({ slots: openSlots_(calendarEvents_(config)) });
    } catch (error) {
      return reply_({ slots: null });
    }
  }
  // Shows which version is deployed without sending an enquiry. See the README.
  if (event && event.parameter && event.parameter.view === 'version')
    return reply_({ version: VERSION });
  return ContentService.createTextOutput('Contact FinTaxTech at https://fintaxtech.co.uk/contact/');
}

function doPost(event) {
  const data = validate_(event);
  if (!data) return reply_({ saved: false, reason: 'invalid' });
  try {
    return reply_(
      locked_(() => (data.type === 'booking' ? saveBooking_(data) : saveSubmission_(data))),
    );
  } catch (error) {
    // Keep request contents and the sheet out of logs. A retry with the same ID is safe.
    return reply_({ saved: false, reason: 'uncertain' });
  }
}

function reply_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function validEmail_(email) {
  return (
    email.length <= 254 &&
    /^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(email)
  );
}

// Accepts exactly the numbers that validWhatsAppNumber() in src/lib/validation.ts accepts.
function validPhone_(phone) {
  if (phone.length > 32 || !/^[+0-9 ()-]+$/.test(phone)) return false;
  if (phone.split('(').length !== phone.split(')').length) return false;
  const number = phone.replace(/[ ()-]/g, '').replace(/^00/, '+');
  if (number.startsWith('+44')) return /^\+44[1-9]\d{9}$/.test(number);
  if (number.startsWith('+')) return /^\+[1-9]\d{7,14}$/.test(number);
  return /^0[1-9]\d{9}$/.test(number);
}

// Accepts exactly what validContactEmail() in src/lib/email.ts accepts.
function contactableEmail_(email) {
  return (
    validEmail_(email) &&
    /^(?!\.)[^@]{1,64}(?<!\.)@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/i.test(
      email,
    ) &&
    !email.includes('..')
  );
}

// The same rule as meaningful() in src/lib/validation.ts.
function meaningful_(value) {
  return (
    typeof value === 'string' && /[\p{L}\p{N}]/u.test(value) && !/^\s*not provided\s*$/i.test(value)
  );
}

// The questionnaire's answers as { questionId: [values] }, or null if they are malformed.
function answers_(json) {
  let answers;
  try {
    answers = JSON.parse(json);
  } catch (error) {
    return null;
  }
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return null;
  return Object.fromEntries(
    Object.entries(answers).map(([id, value]) => [id, Array.isArray(value) ? value : [value]]),
  );
}

// Every question that the visitor had to answer has a real answer.
function finished_(data) {
  const promo = data.form.endsWith(PROMO);
  const name = promo ? data.form.slice(0, -PROMO.length) : data.form;
  const form = Object.prototype.hasOwnProperty.call(FORMS, name) && FORMS[name];
  const answers = answers_(data.answers);
  if (!form || !answers || data.service !== form.service) return false;
  if (promo && !name.startsWith('websites-')) return false;
  const values = (id) => (Object.prototype.hasOwnProperty.call(answers, id) ? answers[id] : []);
  const required = [
    form.required,
    ...(form.when || [])
      .filter(([id, choices]) => values(id).some((value) => choices.includes(value)))
      .map(([, , ids]) => ids),
    ...(promo ? [PROMO_REQUIRED] : []),
  ].flatMap((ids) => ids.split(' '));
  return (
    required.every((id) => values(id).length > 0 && values(id).every(meaningful_)) &&
    (!promo || validCompanyNumber_(values('company-number')[0]))
  );
}

// The same rule as validCompanyNumber() in src/lib/validation.ts.
function validCompanyNumber_(value) {
  return /^(?:\d{8}|[A-Z]{2}\d{6})$/.test(value.toUpperCase().replace(/\s/g, ''));
}

// For MINIMUM_ANSWERS only. A repeated question, the company details and "Not provided" do not
// count. The last answer can run over several lines, so this is weaker than finished_().
function labelledAnswers_(message) {
  const labels = message
    .split('\n')
    .map((line) => line.match(/^(.*?\S):\s+(\S.*)$/))
    .filter((match) => match && meaningful_(match[2]))
    .map(([, label]) => label.trim().toLowerCase())
    .filter((label) => !['company name', 'uk company number'].includes(label));
  return new Set(labels).size;
}

function validProject_(data) {
  if (data.status !== COMPLETE) return false;
  // One contact method is enough, but anything given must be usable.
  if (!data.email && !data.phone) return false;
  if (data.email && !contactableEmail_(data.email)) return false;
  if (data.phone && !validPhone_(data.phone)) return false;
  if (data.form !== undefined) return finished_(data);
  return (
    Object.values(FORMS).some(({ service }) => service === data.service) &&
    labelledAnswers_(data.message) >= MINIMUM_ANSWERS
  );
}

// The same rule as safeLabel() in src/lib/campaign.ts. Drops anything like an email or phone number.
function campaignLabel_(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!/^[\p{L}\p{N} _.|+:~-]{1,100}$/u.test(text)) return '';
  return /\+\d{9}|(?:^|\D)(?:0\d{9}|44\d{10})/.test(text.replace(/[ .-]/g, '')) ? '' : text;
}

// The Landing page to Ad consent columns, or blanks. The website sends campaign details only when
// the visitor allowed advertising. They are optional, so a bad value is left out and never refuses
// the enquiry.
function campaign_(values) {
  const blank = Array(8).fill('');
  if (!Array.isArray(values) || values.length !== 1 || String(values[0]).length > 2000)
    return blank;
  let sent;
  try {
    sent = JSON.parse(values[0]);
  } catch (error) {
    return blank;
  }
  if (!sent || sent.ad_consent !== 'granted') return blank;
  const clickType =
    CLICK_IDS.find(
      (name) => typeof sent[name] === 'string' && /^[\w-]{10,250}$/.test(sent[name]),
    ) || '';
  const landing =
    typeof sent.landing === 'string' && /^\/[\w./-]{0,200}$/.test(sent.landing) ? sent.landing : '';
  const source = campaignLabel_(sent.utm_source);
  const details = [
    // An advert that Google tagged by itself has a click ID and no labels.
    source || (clickType && 'google'),
    campaignLabel_(sent.utm_medium) || (clickType && !source ? 'cpc' : ''),
    campaignLabel_(sent.utm_campaign),
    campaignLabel_(sent.utm_id),
    clickType,
    clickType && sent[clickType],
  ];
  return details.some(Boolean) ? [landing, ...details, 'Granted'] : blank;
}

function validate_(event) {
  const params = event && event.parameters;
  if (!params || event.queryString) return null;
  const type = String(params.type).trim();
  const booking = type === 'booking';
  const project = type === 'project';
  const fields = [
    ...FIELDS,
    ...(booking ? ['start'] : []),
    ...(project ? ['status'] : []),
    ...(project && params.form ? ['form', 'answers'] : []),
  ];
  // The campaign is the only optional field. Websites before version 4 of this script never send it.
  if (Object.keys(params).filter((name) => name !== 'attribution').length !== fields.length)
    return null;
  const data = {};
  for (const field of fields) {
    const values = params[field];
    if (!Array.isArray(values) || values.length !== 1 || typeof values[0] !== 'string') return null;
    data[field] = values[0].replace(/\r\n?/g, '\n').trim();
  }
  if (data.website) return null;
  if (!booking && !Object.prototype.hasOwnProperty.call(TYPES, data.type)) return null;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.submissionId)) return null;
  // Single-line values also go into the email subject.
  if ([data.name, data.phone, data.service].some((value) => /[\r\n]/.test(value))) return null;
  if (data.name.length > 200 || data.phone.length > 150) return null;
  if (!data.service || data.service.length > 100) return null;
  if (data.message.length > (booking ? BOOKING_MESSAGE_LIMIT : MESSAGE_LIMIT)) return null;
  if (!data.message && !booking) return null;
  if (booking && !/^\d{4}-\d\d-\d\dT\d\d:\d\d:00\.000Z$/.test(data.start)) return null;
  if (data.email && !validEmail_(data.email)) return null;
  if (project && !validProject_(data)) return null;
  // The questionnaire asks for one contact method. The other forms need a name and an email.
  if (!project && (!data.name || !data.email)) return null;
  data.campaign = campaign_(params.attribution);
  return data;
}

function settings_() {
  const properties = PropertiesService.getScriptProperties().getProperties();
  if (!properties.SHEET_ID || !validEmail_(properties.BUSINESS_INBOX || ''))
    throw new Error('Missing configuration');
  return properties;
}

function locked_(work) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    return work();
  } finally {
    lock.releaseLock();
  }
}

function rows_(config) {
  const rows =
    Sheets.Spreadsheets.Values.get(config.SHEET_ID, TABLE, {
      valueRenderOption: 'UNFORMATTED_VALUE',
    }).values || [];
  if (!rows.length || HEADERS.some((heading, index) => rows[0][index] !== heading))
    throw new Error('Check the enquiry tab headers');
  return rows;
}

function newReference_(rows) {
  const reference = 'FTT-' + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase();
  if (rows.some((row) => row[COLUMN.Reference] === reference))
    throw new Error('Reference collision');
  return reference;
}

function saveSubmission_(data) {
  const config = settings_();
  const rows = rows_(config);
  const fields = [data.name, data.email, data.phone, data.service, data.message];
  const same = (row) => fields.every((value, index) => (row[COLUMN.Name + index] || '') === value);
  const existing = rows.find((row) => row[0] === data.submissionId);
  if (existing)
    return same(existing)
      ? { saved: true, reference: existing[COLUMN.Reference] }
      : { saved: false, reason: 'conflict' };

  const now = Date.now();
  // A page that was reloaded has lost its submission ID, but the content is still the same.
  const repeated = rows.find(
    (row) =>
      row[COLUMN.Type] === TYPES[data.type] &&
      now - Date.parse(row[COLUMN['Received (UTC)']]) < REPEAT_WINDOW &&
      same(row),
  );
  if (repeated) return { saved: true, reference: repeated[COLUMN.Reference], repeated: true };

  const recent = rows
    .slice(1)
    .filter((row) => row[COLUMN.Type] !== BOOKING && now - Date.parse(row[2]) < 600000);
  const sameEmail = recent.filter(
    (row) => data.email && String(row[COLUMN.Email]).toLowerCase() === data.email.toLowerCase(),
  );
  if (recent.length >= 30 || sameEmail.length >= 5) return { saved: false, reason: 'limited' };

  const reference = newReference_(rows);
  const received = new Date(now).toISOString();
  record_(
    config,
    [data.submissionId, reference, received, TYPES[data.type], ...fields, ''],
    data.campaign,
  );
  return { saved: true, reference };
}

// A confirmed append is the receipt. An email problem never loses the entry.
function record_(config, values, campaign) {
  const row = [...values, 'SENDING'];
  // RAW stores text exactly as written, so a visitor cannot add a formula.
  const result = Sheets.Spreadsheets.Values.append({ values: [row] }, config.SHEET_ID, TABLE, {
    valueInputOption: 'RAW',
    // An inserted row would copy the bold header above it.
    insertDataOption: 'OVERWRITE',
  });
  const range = result.updates?.updatedRange?.match(/!A(\d+):K\d+$/);
  if (result.updates?.updatedRows !== 1 || !range) throw new Error('Unconfirmed append');
  try {
    notify_(config, row, Number(range[1]));
  } catch (error) {
    // The row stays at SENDING: check the inbox before changing it to FAILED for a retry.
  }
  try {
    addLead_(config, row, campaign);
  } catch (error) {
    // The enquiry is saved. Only its row in the Leads tab is missing, so add it by hand.
  }
}

function leadsRange_(cells) {
  return "'" + LEADS_TITLE + "'!" + cells;
}

// The first columns must be the script's own. Extra columns after them are fine.
function checkLeadHeaders_(config) {
  const [headings = []] =
    Sheets.Spreadsheets.Values.get(config.SHEET_ID, leadsRange_('A1:S1')).values || [];
  if (LEAD_HEADERS.some((heading, index) => headings[index] !== heading))
    throw new Error('Check the Leads tab headers');
}

// Only appends, so the tab can be sorted and edited freely.
function addLead_(config, row, campaign = Array(8).fill('')) {
  checkLeadHeaders_(config);
  const [reference, received, type, service] = [
    'Reference',
    'Received (UTC)',
    'Type',
    'Service',
  ].map((heading) => row[COLUMN[heading]]);
  Sheets.Spreadsheets.Values.append(
    { values: [[reference, received, type, service, ...campaign, LEAD_STATUSES[0]]] },
    config.SHEET_ID,
    leadsRange_('A:S'),
    { valueInputOption: 'RAW', insertDataOption: 'OVERWRITE' },
  );
}

function notify_(config, row, rowNumber) {
  const [, reference, , type, name, email, phone, service, message, appointment] = row;
  const from = name || email || phone || 'a website visitor';
  const details = [
    ['Reference', reference],
    ['Type', type],
    ['Appointment', appointment && appointment + ' (UK time)'],
    ['Name', name],
    ['Email', email],
    ['Phone', phone],
    ['Service', service],
  ];
  const mail = {
    to: config.BUSINESS_INBOX,
    name: 'FinTaxTech website',
    subject:
      type === BOOKING
        ? 'New booking from ' + from + ': ' + appointment
        : (type === TYPES.contact ? 'New message from ' : 'New project enquiry from ') +
          from +
          ': ' +
          service,
    body: [
      ...details.filter(([, value]) => value).map(([label, value]) => label + ': ' + value),
      '',
      message,
      '',
      'Saved in: https://docs.google.com/spreadsheets/d/' + config.SHEET_ID,
    ].join('\n'),
  };
  if (email) mail.replyTo = email;
  let status = 'SENT';
  try {
    MailApp.sendEmail(mail);
  } catch (error) {
    status = 'FAILED';
  }
  setStatus_(config, rowNumber, status);
}

function setStatus_(config, rowNumber, status) {
  Sheets.Spreadsheets.Values.update(
    { values: [[status]] },
    config.SHEET_ID,
    "'" + TAB_TITLE + "'!K" + rowNumber,
    { valueInputOption: 'RAW' },
  );
}

function listEvents_(config, options) {
  const events = [];
  let pageToken;
  do {
    const page = Calendar.Events.list(config.BOOKING_CALENDAR, {
      singleEvents: true,
      maxResults: 250,
      pageToken,
      ...options,
    });
    events.push(...(page.items || []));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return events;
}

function calendarEvents_(config) {
  if (!config.BOOKING_CALENDAR) throw new Error('Missing booking configuration');
  return listEvents_(config, {
    timeMin: new Date().toISOString(),
    timeMax: new Date(Date.now() + (DAYS_AHEAD + 1) * 24 * HOUR).toISOString(),
  });
}

// Start times that are inside BOOKING_HOURS, far enough ahead and free in the calendar.
function openSlots_(events) {
  const now = Date.now();
  const busy = events
    .filter(
      (event) =>
        event.status !== 'cancelled' &&
        event.transparency !== 'transparent' &&
        !(event.attendees || []).some(
          (person) => person.self && person.responseStatus === 'declined',
        ),
    )
    .map(({ start, end }) => [
      Date.parse(start.dateTime || start.date),
      Date.parse(end.dateTime || end.date),
    ]);
  const slots = [];
  const today = Math.floor(now / (24 * HOUR)) * 24 * HOUR;
  for (let day = 0; day <= DAYS_AHEAD; day++) {
    const noon = today + (day * 24 + 12) * HOUR;
    const hours = BOOKING_HOURS[new Date(noon).getUTCDay()];
    if (!hours) continue;
    // 12:00 UTC is 13:00 in the UK during British Summer Time.
    const ukNoon = Number(Utilities.formatDate(new Date(noon), 'Europe/London', 'H'));
    const [from, to] = hours.map((hour) => noon + (hour - ukNoon) * HOUR);
    for (let start = from; start + MEETING <= to; start += MEETING) {
      const free = !busy.some(([begins, ends]) => begins < start + MEETING && ends > start);
      if (free && start >= now + NOTICE) slots.push(new Date(start).toISOString());
    }
  }
  return slots;
}

// The event ID comes from the submission ID, so trying again cannot book twice.
function saveBooking_(data) {
  const config = settings_();
  const rows = rows_(config);
  const sameTime = (event) => Date.parse(event.start.dateTime) === Date.parse(data.start);
  const id = data.submissionId.toLowerCase();
  const existing = rows.find((row) => row[0] === id);
  if (existing) {
    const same =
      existing[COLUMN.Email] === data.email &&
      existing[COLUMN['Appointment (UK time)']] === appointment_(data.start);
    return same
      ? { saved: true, reference: existing[COLUMN.Reference] }
      : { saved: false, reason: 'conflict' };
  }

  const events = calendarEvents_(config);
  const eventId = id.replace(/-/g, '');
  let event = events.find((item) => item.id === eventId);
  if (event && !sameTime(event)) return { saved: false, reason: 'conflict' };
  if (!event) {
    // Each booking emails an invitation, so keep a tighter limit than for messages.
    const recent = rows
      .slice(1)
      .filter((row) => row[COLUMN.Type] === BOOKING && Date.now() - Date.parse(row[2]) < NOTICE);
    const sameEmail = recent.filter(
      (row) => String(row[COLUMN.Email]).toLowerCase() === data.email.toLowerCase(),
    );
    if (recent.length >= 10 || sameEmail.length >= 2) return { saved: false, reason: 'limited' };
    if (!openSlots_(events).includes(data.start)) return { saved: false, reason: 'taken' };
    event = createEvent_(config, eventId, data);
  }
  const reference = newReference_(rows);
  record_(
    config,
    [id, reference, new Date().toISOString(), BOOKING, ...websiteBooking_(event)],
    data.campaign,
  );
  return { saved: true, reference };
}

function createEvent_(config, eventId, data) {
  return Calendar.Events.insert(
    {
      id: eventId,
      summary: 'FinTaxTech consultation',
      // Google emails this to the address given, so it never repeats what the visitor typed.
      description:
        'A 30-minute Google Meet call with FinTaxTech to discuss your project.\n\n' +
        'To change or cancel, email ' +
        config.BUSINESS_INBOX +
        '.',
      start: { dateTime: data.start, timeZone: 'Europe/London' },
      end: {
        dateTime: new Date(Date.parse(data.start) + MEETING).toISOString(),
        timeZone: 'Europe/London',
      },
      attendees: [{ email: data.email }],
      guestsCanInviteOthers: false,
      conferenceData: {
        createRequest: { requestId: eventId, conferenceSolutionKey: { type: 'hangoutsMeet' } },
      },
      // Private properties are not shared with the guest.
      extendedProperties: {
        private: {
          submissionId: data.submissionId.toLowerCase(),
          name: data.name,
          email: data.email,
          phone: data.phone,
          message: data.message,
        },
      },
    },
    config.BOOKING_CALENDAR,
    { conferenceDataVersion: 1, sendUpdates: 'all' },
  );
}

function appointment_(start) {
  return Utilities.formatDate(new Date(start), 'Europe/London', 'EEE d MMM yyyy, HH:mm');
}

// The sheet's Name to Appointment columns for a booking made on the website.
function websiteBooking_(event) {
  const details = event.extendedProperties.private;
  const meet = event.hangoutLink && 'Google Meet: ' + event.hangoutLink;
  return [
    details.name,
    details.email,
    details.phone || '',
    'Consultation',
    [details.message, meet].filter(Boolean).join('\n'),
    appointment_(event.start.dateTime),
  ];
}

// Google's appointment page writes the visitor's details into the event description:
// <b>Booked by</b>, name, email, optional phone and answers, then the schedule's own text.
function booking_(event) {
  const description = event.description || '';
  if (event.status !== 'cancelled' && submissionId_(event)) return websiteBooking_(event);
  if (event.status === 'cancelled' || !/^\s*<b>Booked by<\/b>/i.test(description)) return null;
  if (!event.start || !event.start.dateTime) return null;
  const lines = description
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(1);
  const guest = (event.attendees || []).find((person) => !person.organizer && !person.resource);
  const email = lines.find(validEmail_) || (guest && guest.email) || '';
  const phone = lines.find((line) => /^\+?[\d ().-]{7,25}$/.test(line)) || '';
  const name = lines[0] && lines[0] !== email ? lines[0] : '';
  const rest = lines.filter((line) => ![name, email, phone].includes(line));
  if (event.hangoutLink) rest.push('Google Meet: ' + event.hangoutLink);
  return [
    name.slice(0, 200),
    email,
    phone,
    'Consultation',
    rest.join('\n').slice(0, MESSAGE_LIMIT),
    appointment_(event.start.dateTime),
  ];
}

function submissionId_(event) {
  return event.extendedProperties?.private?.submissionId;
}

// Runs from a time trigger. Adds bookings made on Google's own page, and any website booking
// whose row could not be saved, then retries any email that failed.
function syncBookings() {
  const config = settings_();
  const since = Date.parse(config.BOOKINGS_SINCE);
  if (!config.BOOKING_CALENDAR || !since) throw new Error('Missing booking configuration');
  const events = listEvents_(config, {
    updatedMin: new Date(Math.max(since, Date.now() - BOOKING_WINDOW)).toISOString(),
  });
  const bookings = events
    // An invitation from someone else could copy the wording of a booking.
    .filter((event) => event.organizer?.email === config.BOOKING_CALENDAR)
    .filter((event) => Date.parse(event.created) >= since)
    .map((event) => ({
      id: submissionId_(event) || 'booking-' + event.id,
      event,
      fields: booking_(event),
    }))
    .filter(({ fields }) => fields);

  locked_(() => {
    let rows = rows_(config);
    for (const { id, event, fields } of bookings) {
      if (rows.some((row) => row[0] === id)) continue;
      const received = new Date(event.created).toISOString();
      record_(config, [id, newReference_(rows), received, BOOKING, ...fields]);
      rows = rows_(config);
    }
    rows.forEach((row, index) => {
      if (row[COLUMN.Notification] !== 'FAILED' || MailApp.getRemainingDailyQuota() < 1) return;
      setStatus_(config, index + 1, 'SENDING');
      notify_(config, row, index + 1);
    });
  });
}

// Run once from the editor. It checks the destination before writing the header row.
function setup() {
  const config = settings_();
  const workbook = Sheets.Spreadsheets.get(config.SHEET_ID, {
    fields: 'sheets(properties(sheetId,title))',
  });
  const tab = workbook.sheets.find(({ properties }) => properties.title === TAB_TITLE);
  if (!tab || String(tab.properties.sheetId) !== config.SHEET_TAB_ID)
    throw new Error('Check SHEET_ID and SHEET_TAB_ID');
  locked_(() => {
    const existing = Sheets.Spreadsheets.Values.get(config.SHEET_ID, TABLE).values || [];
    if (!existing.length) {
      Sheets.Spreadsheets.Values.update({ values: [HEADERS] }, config.SHEET_ID, TABLE, {
        valueInputOption: 'RAW',
      });
      const sheetId = tab.properties.sheetId;
      Sheets.Spreadsheets.batchUpdate(
        {
          requests: [
            {
              updateSheetProperties: {
                properties: { sheetId, gridProperties: { frozenRowCount: 1 } },
                fields: 'gridProperties.frozenRowCount',
              },
            },
            {
              repeatCell: {
                range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
                cell: { userEnteredFormat: { textFormat: { bold: true } } },
                fields: 'userEnteredFormat.textFormat.bold',
              },
            },
          ],
        },
        config.SHEET_ID,
      );
    }
    rows_(config);
  });
  const { accessRole } = Calendar.Events.list(config.BOOKING_CALENDAR, { maxResults: 1 });
  if (!['writer', 'owner'].includes(accessRole))
    throw new Error('Share the booking calendar with permission to make changes to events');
}

// Run once from the editor before version 4 is deployed. It adds the Leads tab and changes no other
// tab. If the tab is already there, it only checks the headings.
function setupLeads() {
  const config = settings_();
  const workbook = Sheets.Spreadsheets.get(config.SHEET_ID, {
    fields: 'sheets(properties(sheetId,title))',
  });
  if (!workbook.sheets.some(({ properties }) => properties.title === LEADS_TITLE)) {
    const sheetId = Math.max(...workbook.sheets.map(({ properties }) => properties.sheetId)) + 1;
    const column = (heading) => {
      const startColumnIndex = LEAD_HEADERS.indexOf(heading);
      return { sheetId, startRowIndex: 1, startColumnIndex, endColumnIndex: startColumnIndex + 1 };
    };
    const choices = (heading, values) => ({
      setDataValidation: {
        range: column(heading),
        rule: {
          condition: {
            type: 'ONE_OF_LIST',
            values: values.map((value) => ({ userEnteredValue: value })),
          },
          strict: true,
          showCustomUi: true,
        },
      },
    });
    const format = (heading, type, pattern) => ({
      repeatCell: {
        range: column(heading),
        cell: { userEnteredFormat: { numberFormat: { type, pattern } } },
        fields: 'userEnteredFormat.numberFormat',
      },
    });
    // One request, so a problem leaves no half-made tab.
    Sheets.Spreadsheets.batchUpdate(
      {
        requests: [
          {
            addSheet: {
              properties: {
                sheetId,
                title: LEADS_TITLE,
                gridProperties: {
                  rowCount: 1000,
                  columnCount: LEAD_HEADERS.length,
                  frozenRowCount: 1,
                  frozenColumnCount: 1,
                },
              },
            },
          },
          {
            updateCells: {
              start: { sheetId, rowIndex: 0, columnIndex: 0 },
              rows: [
                {
                  values: LEAD_HEADERS.map((heading) => ({
                    userEnteredValue: { stringValue: heading },
                    userEnteredFormat: { textFormat: { bold: true } },
                  })),
                },
              ],
              fields: 'userEnteredValue,userEnteredFormat.textFormat.bold',
            },
          },
          choices('Lead status', LEAD_STATUSES),
          choices('Lost reason', LOST_REASONS),
          ...['Qualified date', 'Proposal sent date', 'Won date', 'Lost date'].map((heading) =>
            format(heading, 'DATE', 'yyyy-mm-dd'),
          ),
          format('Project value (GBP before VAT)', 'CURRENCY', '£#,##0.00'),
        ],
      },
      config.SHEET_ID,
    );
  }
  checkLeadHeaders_(config);
}
