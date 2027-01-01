# Google Analytics 4 and Google Ads setup

The website can report confirmed leads to Google Analytics 4 (GA4) and Google Ads. Everything is off until you add your own IDs and rebuild. This guide covers the accounts, the settings, the checks and how to switch it all off.

Google's menu names were checked against its help pages on 30 December 2026. They change often, so use the linked page when a label differs. Nothing here has been tested against a live Google account yet.

## Quick start

1. Create the GA4 property and web data stream. Turn Enhanced Measurement off.
2. Add `PUBLIC_GA4_MEASUREMENT_ID` as a GitHub repository variable and deploy.
3. Accept analytics on the live site and check that a page view appears in Realtime.
4. Send one real test enquiry. When `generate_lead` appears, mark it as a key event.
5. Link Google Ads to GA4 with auto-tagging on.
6. Import `generate_lead` into Google Ads. Make it **Primary** and set Count to **One**.

You need no Google Ads ID or label for this route. It is the recommended one.

## How it works

- **Nothing loads before consent.** This is Google's [basic consent mode](https://developers.google.com/tag-platform/security/concepts/consent-mode). Analytics and advertising are separate choices.
- **A lead is counted only when the enquiry script confirms a new entry.** Showing a success message, creating a PDF or clicking a phone number is never a lead.
- **Everything sent is on a fixed list** in [analytics-events.ts](../src/content/analytics-events.ts). Unknown events, parameters and values are dropped.
- **Settings are read in one place**, [google-tag.ts](../src/content/google-tag.ts). A missing, invalid or `XXXX` value counts as not set.

### Leads

All three use the GA4 event `generate_lead`, with a `lead_type`:

| `lead_type`            | Sent when                                                | `service` included |
| ---------------------- | -------------------------------------------------------- | ------------------ |
| `project_enquiry`      | A finished questionnaire is submitted and saved          | Yes                |
| `contact_form`         | A contact message or service quote request is saved      | Yes                |
| `consultation_booking` | A meeting on `/book/` is confirmed                       | No, it is not asked |

### Interactions

These never count as leads. Do not make them primary conversions.

| Area          | Events                                                                                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contact       | `phone_click`, `whatsapp_click`, `email_click`, `contact_form_started`, `booking_started`, `enquiry_link_click`                                                                              |
| Questionnaire | `service_selected`, `questionnaire_started`, `question_step_completed`, `questionnaire_completed`, `pdf_generation_started`, `pdf_generated`, `pdf_generation_failed`, `device_share_selected` |
| Pricing       | `pricing_viewed`, `package_selected`, `estimate_started`, `estimate_completed`                                                                                                               |
| Work          | `template_preview`, `demo_form_opened`, `demo_preview_requested`, `case_study_viewed`, `external_project_viewed`                                                                            |
| Offer         | `promo_viewed`, `promo_application_started`                                                                                                                                                 |
| Other         | `theme_changed` and the `project_assistant_…` events                                                                                                                                        |

**Businesses that try a demo.** On the 3D template gallery and the 3D and motion pages for each trade, `demo_form_opened` is the form opening and `demo_preview_requested` is the form being sent. Google's rules do not allow names, email addresses or phone numbers in Analytics, so it only counts them by page. Who they are is in the enquiry register: the type is `Contact form` and the message starts with `Demo preview:`. They are not counted in `generate_lead`, so leave those rows out when you compare the two.

`package_selected` is a click on a package on `/pricing/`, which opens examples. It is interest, not an order.

### Page types

Each page has a content group, so landing pages can be compared by type: `home`, `services`, `service`, `service_location`, `location`, `pricing`, `estimate`, `enquiry`, `contact`, `booking`, `promo`, `work`, `case_study`, `concept_project`, `template_gallery`, `template_demo`, `own_product`, `blog`, `careers`, `company`, `legal` or `other`.

- **`template_demo`** is a demonstration for a fictional business. Its page views are recorded, but its phone, email and WhatsApp clicks are not, and it can never record a lead.
- **`concept_project`** covers the garage and plumbing concepts. Only client work is a `case_study`.
- **`own_product`** covers Safos and Metoni.

`/client/…`, `/forms/` and `/unsub/` are never measured and contain no Google tag.

## Google Analytics 4

### 1. Property and data stream

1. Open **Admin → Create → Property**. Choose the United Kingdom time zone and pounds sterling. ([Google's steps](https://support.google.com/analytics/answer/9304153))
2. Open **Admin → Data collection and modification → Data streams → Add stream → Web**. Enter `https://fintaxtech.co.uk`.
3. Open the stream and copy the **Measurement ID**, which starts with `G-`. ([Where to find it](https://support.google.com/analytics/answer/12270356))

If a property for this website already exists, use it. A second one splits the history. Do not paste Google's tag into the site: it is already built in.

### 2. Privacy settings

1. In the stream, turn **Enhanced measurement** off. If the switch cannot turn everything off, open the settings icon and turn off each option, including **Page changes based on browser history events** under the page view settings. The site sends its own events, and the automatic ones can include link addresses and form details. ([Enhanced measurement](https://support.google.com/analytics/answer/9216061))
2. Leave **Google signals** and **user-provided data collection** off.
3. In the stream's **Redact data** settings, keep email redaction on. The site already removes addresses, so this is a second check. ([Avoid sending personal information](https://support.google.com/analytics/answer/6366371))

### 3. Custom dimensions

Open **Admin → Data display → Custom definitions → Create custom dimension**. Use the scope **Event**. ([Google's steps](https://support.google.com/analytics/answer/14239696))

| Dimension name    | Event parameter     |
| ----------------- | ------------------- |
| Lead type         | `lead_type`         |
| Service           | `service`           |
| Enquiry stage     | `enquiry_stage`     |
| Step number       | `step_number`       |
| Package           | `package_id`        |
| Template category | `template_category` |
| Destination       | `destination`       |

Do this before you advertise, because dimensions do not apply to earlier data. Content group, landing page, source, medium and campaign are built in.

`enquiry_stage` is `first`, `detailed`, `short` or `promo`: the set of questions used.

### 4. Key events

1. When `generate_lead` has arrived once, open **Admin → Data display → Events** and select its star. You can also create it in advance with **Create event** and **Mark as key event**. ([Key events](https://support.google.com/analytics/answer/13128484))
2. Choose the counting method **once per event**. The site already prevents repeats.
3. Do not add a default value until you know what a lead is worth. The site sends none.
4. Do not mark any other event as a key event for advertising.

**To separate the lead types in Google Ads**, create three events from `generate_lead` with a condition on `lead_type`, for example `lead_project_enquiry` where `event_name` equals `generate_lead` and `lead_type` equals `project_enquiry`. Mark those as key events. ([Create events](https://support.google.com/analytics/answer/12844695)) Then import either `generate_lead` **or** the three separate events, never both as primary, or each lead counts twice.

### 5. Reports

- **Campaigns that bring enquiries:** Reports → Acquisition → Traffic acquisition, with the key event `generate_lead`.
- **Landing pages:** Reports → Engagement → Landing page, or an exploration with Landing page, Content group and Lead type.
- **Services:** an exploration with Service as rows, Lead type as columns and Event count as values.
- **Where people stop:** a funnel exploration with `service_selected`, `questionnaire_started`, `question_step_completed`, `questionnaire_completed` and `generate_lead`. Break `question_step_completed` down by Step number and Service. Some questions depend on earlier answers, so the same step number can be a different question for two visitors.

Only visitors who allow analytics are included. Compare the totals with the enquiry register, which is complete.

## Google Ads

### Choose one route

|                 | GA4 import (recommended)                       | Direct                                                    |
| --------------- | ---------------------------------------------- | --------------------------------------------------------- |
| Setting         | `ga4_import`, or leave it empty                | `direct`                                                  |
| Consent needed  | Analytics and advertising                      | Advertising only                                          |
| Set up          | Link the accounts and import the key event     | Create up to three conversion actions and copy the labels |
| Repeat checking | The enquiry script and the page                | The same, plus a transaction ID                           |
| GA4 reports     | Yes                                            | Yes, `generate_lead` is still sent to GA4                 |

Never use both for the same leads. The site sends nothing to Google Ads in the import mode, even if an ID and labels are set. It cannot see what you have imported in the account. If you switch to `direct`, set the imported GA4 conversions to **Secondary** or remove them first.

### Link the accounts and turn on auto-tagging

1. In GA4 open **Admin → Product links → Google Ads links → Link** and choose the account. You need to be an Editor in GA4 and an administrator in Google Ads. ([Google's steps](https://support.google.com/analytics/answer/9379420))
2. Keep **Auto-tagging** on. In Google Ads it is under **Admin → Account settings → Auto-tagging**. ([Google's steps](https://support.google.com/google-ads/answer/3095550))
3. **Personalised advertising** is on by default in the link. Turn it off unless you intend to use GA4 audiences.

### Import the lead (recommended route)

1. In Google Ads open **Goals → Summary → Create conversion action**, choose the GA4 property and select `generate_lead`. ([Google's steps](https://support.google.com/google-ads/answer/2375435))
2. Choose a lead category such as **Submit lead form**.
3. Under **Edit goal**, make it **Primary**. Conversions created from the Analytics side start as Secondary. ([Primary and secondary](https://support.google.com/google-ads/answer/11461796))
4. Edit the conversion action and set **Count** to **One**. The default for imports is Every. ([Count](https://support.google.com/google-ads/answer/3438531))
5. Set the value to **Don't use a value**.

Imported data can take a day to appear.

### Direct route (optional)

1. Open **Goals → Summary → Create conversion action → Conversions on a website**. Choose **Manually using code**. ([Google's steps](https://support.google.com/google-ads/answer/16560108))
2. Create one action each for **Project enquiry**, **Contact form** and **Consultation booking**. Use the category Submit lead form, or Book appointment for the last. Set Count to **One** and the value to **Don't use a value**.
3. Select **See event snippet**. Find the line `'send_to': 'AW-123456789/AbC-D_efG'`. The part before the slash is the conversion ID and the part after it is the label.
4. Set the mode to `direct` and add the ID and labels below. Do not paste the snippet into the site.
5. Leave **enhanced conversions** and automatic collection of user-provided data off. This site does not send customer details.

A type without a label is reported to GA4 only. In this mode the script's reference, such as `FTT-1A2B3C4D5E`, goes to Google Ads as the [transaction ID](https://support.google.com/google-ads/answer/6386790), so Google can ignore a repeat. It contains nothing about the person.

If you later know what a lead is worth, set a pound value on the conversion action in Google Ads. No code change is needed.

## Settings

All of these are public: anyone can read them in the page. They are fixed when the site is built, so **every change needs a rebuild and deployment**.

| Variable                            | Example            | Needed for                    |
| ----------------------------------- | ------------------ | ----------------------------- |
| `PUBLIC_GA4_MEASUREMENT_ID`         | `G-XXXXXXXXXX`     | GA4, and the import route     |
| `PUBLIC_GOOGLE_ADS_CONVERSION_MODE` | `ga4_import`       | Optional. `direct` changes it |
| `PUBLIC_GOOGLE_ADS_ID`              | `AW-XXXXXXXXXX`    | Direct only                   |
| `PUBLIC_GOOGLE_ADS_ENQUIRY_LABEL`   | The part after `/` | Direct only                   |
| `PUBLIC_GOOGLE_ADS_CONTACT_LABEL`   | The part after `/` | Direct only                   |
| `PUBLIC_GOOGLE_ADS_BOOKING_LABEL`   | The part after `/` | Direct only                   |
| `PUBLIC_ANALYTICS_DEBUG`            | `true`             | Local testing only            |
| `PUBLIC_ENQUIRY_ATTRIBUTION`        | Leave empty        | Not ready. See below          |

An older `.env` may contain `PUBLIC_GA_MEASUREMENT_ID`. The site does not read it. The current name has `GA4`.

### Live site

1. In GitHub open **Settings → Secrets and variables → Actions → Variables** and add the variables you need. They are not secrets. [deploy.yml](../.github/workflows/deploy.yml) passes them to the build.
2. Run **Actions → Deploy static website to GitHub Pages → Run workflow**, or push to `main`. Changing a variable does not deploy by itself.
3. No server or Google Apps Script change is needed for tracking. The current website still needs version 3 of the enquiry script. See "Deployment order" in the README.

### Local development

The site measures nothing on `localhost`, even with a valid ID. To test there, put a **separate test property's** ID in `.env`, add `PUBLIC_ANALYTICS_DEBUG=true` and restart `pnpm dev`. Set `PUBLIC_ENQUIRY_URL` too, because a form sent locally is otherwise real. Never set the debug variable for the live site.

### Switch it off or roll back

- **Everything:** delete `PUBLIC_GA4_MEASUREMENT_ID` and `PUBLIC_GOOGLE_ADS_ID` from the variables and run the deployment. No tag loads afterwards.
- **Direct reporting only:** delete `PUBLIC_GOOGLE_ADS_CONVERSION_MODE` and deploy.
- **The code:** revert the commit that added this guide and deploy. The enquiry script and the sheet are not affected.

Enquiries, bookings and messages work the same with tracking on, off or blocked.

## Campaigns

- **Auto-tagging is enough for Google Ads.** For other sources add `utm_source`, `utm_medium` and `utm_campaign`, in lower case. `utm_id`, `utm_content` and `utm_term` also work.
- **To see the campaign's name in the register,** also set the campaign's *Final URL suffix* to `utm_source=google&utm_medium=cpc&utm_campaign=your-campaign-name&utm_id={campaignid}`. Google fills in the ID. Auto-tagging alone gives the register only a click ID.
- **Use the page's exact address with its final slash**, such as `https://fintaxtech.co.uk/services/websites/`. Old addresses that redirect, such as `/contact.html`, lose the campaign. An old `/start/?service=…` link keeps it.
- **Only those parameters and `gclid`, `gbraid` and `wbraid` are read.** Labels may have up to 100 letters, numbers, spaces and `_ - . | + : ~`. Anything like an email address or phone number is dropped. The site cannot recognise a person's name, so never put one in a campaign.
- **GA4 and Google Ads keep the campaign from page to page** in their own cookies. The site adds nothing to its links and saves nothing itself.
- **Click IDs are sent only with advertising consent.** With analytics alone, a visit from a Google ad is reported as `google / cpc` with no campaign name.
- **Consent on the second page still counts.** If someone accepts there, the campaign is read from the address of the page they came from. If they accept later than that, the campaign is unknown and is not guessed.

## Leads: campaigns, qualified leads and sales

Version 4 of the enquiry script adds one row for every new entry to a `Leads` tab. It is written and tested in the repository but **not deployed**, and the website's part is **switched off**. Version 3 refuses any request with an extra field, so turning it on early would stop **every** enquiry, message and booking.

| Columns | Filled in by |
| --- | --- |
| Reference, Received (UTC), Type, Service, Lead status (`New`) | The script, for every entry |
| Landing page, Source, Medium, Campaign, Campaign ID, Click ID type, Click ID, Ad consent | The script, only when the visitor allowed advertising and came from a campaign |
| Lead status, Qualified date, Proposal sent date, Won date, Lost date, Lost reason, Project value (GBP before VAT) | You |

- **Statuses:** New, Contacted, Qualified, Proposal sent, Won, Lost, Not a lead, Duplicate.
- **Qualified** means a real enquiry you can reply to, for a service you offer, with a budget at or above your starting price.
- **No personal details:** find the person in `Fintaxtech Enquiries` by the reference. Do not type names or contact details here.
- **The enquiry comes first.** It is saved and emailed before the lead. If the `Leads` tab is missing, its first 19 headings change or Google fails, only the lead row is missing. Add it by hand.
- **Bad campaign details are left blank.** They never refuse an enquiry and are not used to find duplicates.
- **The script only adds rows.** You can sort the tab, edit your columns and add more columns at the end.
- **Retention:** clear the Click ID 90 days after the enquiry. When you delete an enquiry early at someone's request, delete its lead row too.

On the website, [attribution.ts](../src/lib/attribution.ts) saves the first page, the campaign and the click ID in the browser for 90 days. It does so only with advertising consent, and deletes them when consent is withdrawn. It adds one field, `attribution`, to a request:

```json
{ "ad_consent": "granted", "landing": "/services/websites/", "utm_source": "google", "gclid": "…" }
```

### Switch it on

Each part needs the owner's approval. Keep this order.

1. In Apps Script, replace `Code.gs`, choose `setupLeads` and select **Run**. It adds the `Leads` tab and changes no other tab.
2. Deploy a new version of the **existing** deployment and check that `?view=version` shows `{"version":4}`. The website works as before, and new entries appear in `Leads` without a campaign.
3. Update the privacy and cookie pages to say that the campaign and advert identifier are kept in the browser for 90 days and stored with the enquiry.
4. Add `PUBLIC_ENQUIRY_ATTRIBUTION: script-v4` to the build in `deploy.yml` and deploy the website.
5. Send one test enquiry from an address with a campaign, check both tabs, then delete the rows.

**To undo it,** remove that line and deploy the website first. Only then go back to an older script. The `Leads` tab can stay.

### Sending outcomes to Google Ads

Do this only after a privacy review. Google Ads can take qualified leads and sales as [offline conversions](https://support.google.com/google-ads/answer/2998031), matched by click ID. For new set-ups Google recommends enhanced conversions for leads, which uses hashed customer details. This site does not do that. Google now recommends its [Data Manager](https://support.google.com/google-ads/answer/15707550), which can read a Google Sheet. Give it a separate sheet with only the click ID, conversion name, time, value and currency, never the customer workbook. Check the current limits first, including how long after a click a sale is accepted. Create separate conversion actions, such as **Qualified lead** and **Customer**. Keep them Secondary until there is enough data, then decide which one to bid on. Nothing is uploaded automatically.

## Check it yourself

Use a private window. A real test enquiry creates a real row and email, so agree a clear test name and delete the row afterwards.

1. **Before a choice:** open the developer tools, select **Network** and filter by `google`. Load the live site. There should be no request to `googletagmanager.com` or `google-analytics.com`.
2. **Reject:** choose **Reject all** and open a few pages. There should still be none, and no `_ga` or `_gcl` cookie under **Application → Cookies**.
3. **Accept:** use **Manage cookies** and allow both. There should be one request for `gtag/js` and one `page_view` to `/g/collect`. In that request `dl` is the page address, `dt` the page title and `dr` only a site name.
4. **Personal data:** open a page with `?email=test@example.com&utm_source=test`. The `dl` value must contain `utm_source=test` and not the email.
5. **Tag Assistant:** connect [tagassistant.google.com](https://tagassistant.google.com/) to the site, accept cookies and check that there is one Google tag and that the consent tab shows your choice. ([Help](https://support.google.com/tagassistant/answer/10039345))
6. **DebugView:** with Tag Assistant connected, open **Admin → Data display → DebugView**. Events appear within seconds. ([Help](https://support.google.com/analytics/answer/7201382)) **Realtime** shows them for ordinary visits.
7. **A campaign:** open `/services/websites/?utm_source=test&utm_medium=cpc&utm_campaign=setup-check`, accept, go to pricing and then the enquiry. All of it should be one session from `test / cpc`.
8. **A lead:** submit one finished enquiry, one contact message and one booking. Each gives one `generate_lead` with the right `lead_type`. Check that `/enquiry/` sends none before you press Submit Enquiry.
9. **No repeats:** on the same enquiry, download the PDF twice, reopen the review and double-click Submit. Reload and send the same answers again. There should be no second `generate_lead`.
10. **Withdraw:** turn both choices off in **Manage cookies**. Requests stop at once and the `_ga` and `_gcl` cookies go.
11. **Google Ads:** in **Goals → Summary** the status should become Recording conversions once a real ad click leads to an enquiry. For the direct route use the diagnostics on the conversion action.

If you link a real ad, do not click it to test. That costs money. Use the ad preview tool for the ad and the address above for the site.

## Known limits

- Visitors who refuse cookies or block Google are not counted. The register is the true total.
- A booking on Google's own appointment page, the fallback when times cannot load, is saved but not reported as a lead.
- If the script saves an enquiry but its answer is lost, and the visitor then reloads and sends it again, the register has one row and Google has no lead.
- One person who sends a message and then books a meeting is two leads of different types. Count set to One limits this to one conversion per ad click and conversion action.
- The tag loads after consent, so a visitor who leaves without choosing is not measured.
- This is a technical guide, not legal advice. Have the privacy and cookie wording reviewed before you advertise.
