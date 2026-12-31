# FinTaxTech website

An Astro + TypeScript website that builds into ordinary HTML, CSS, JavaScript, images and fonts. GitHub Pages serves those files. Website demo/production brief delivery additionally requires the separate Node service and same-origin proxy described below. There is no enquiry database, upload endpoint or payment system.

For a mobile developer: an Astro component is similar to a reusable view. A layout is the shared screen frame. TypeScript content files are the equivalent of your strings/resources. The build creates one HTML file for each page; the browser only runs JavaScript for interactive features.

## Run it on your computer

Install Node.js 22.12 or newer (Node 24 LTS recommended) and pnpm 11.19.0. From this repository:

```sh
npm install --global pnpm@11.19.0
pnpm install --frozen-lockfile
pnpm dev
```

Open the local address printed by the command, usually `http://localhost:4321`. Changes to source files appear automatically. Stop the server with Control+C.

```sh
pnpm check          # Astro and TypeScript diagnostics
pnpm test           # Business rules, validation and questionnaire branching
pnpm build          # Generate the publishable dist folder
pnpm preview        # Open the actual built website locally
pnpm verify         # Check, unit tests, build and output-integrity check
```

To run browser checks:

```sh
pnpm exec playwright install chromium firefox webkit
pnpm test:browser
```

On Linux CI use `pnpm exec playwright install --with-deps chromium firefox webkit`. Browser tests build and serve the actual static output on port 4323, then exercise all services, PDF downloads, conditional editing, the separate branding tab, consent, accessibility, themes and small screens. WebKit emulates the Safari engine; it is not a substitute for physical iPhone testing. Safari may use Option+Tab for full keyboard navigation, depending on the user's keyboard settings.

## Find things quickly

| Location                       | Purpose                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------- |
| `src/pages/`                   | Routes. `about/`, for example, is generated from the shared information-page route.   |
| `src/layouts/SiteLayout.astro` | One HTML document frame, metadata, shared header/footer/consent.                      |
| `src/components/`              | Reusable header, footer, logo, service cards, consent and questionnaire shell.        |
| `src/content/site.ts`          | Company details, navigation, homepage, shared interface and consent wording.          |
| `src/content/services.ts`      | Four service descriptions, capabilities, ownership and exclusions.                    |
| `src/content/pages.ts`         | About, process, pricing, contact, Selected Work and legal page content.               |
| `src/content/questions.ts`     | Both stages of all four approved questionnaires.                                      |
| `src/content/questionnaire.ts` | Form controls, errors, contact labels, PDF wording and extra conditional questions.   |
| `src/content/promo.ts`         | Manual promotion status and campaign wording.                                         |
| `src/styles/tokens.css`        | Shared type, spacing, dimensions and the original light and dark palette.             |
| `src/styles/brand-theme.css`   | Main-site light and dark brand colours and interactive shades.                        |
| `postcss.config.cjs`           | Named mobile/tablet/desktop breakpoints used by the CSS.                              |
| `src/styles/site.css`          | Layout and reusable visual styles, using the tokens.                                  |
| `src/design/`                  | Shared logo path and PDF design tokens.                                               |
| `src/lib/rules.ts`             | Visibility, branching, routing, campaign gating and summary selection.                |
| `src/lib/validation.ts`        | Required answers, limits, exclusive choices and contact validation.                   |
| `src/lib/pdf.ts`               | A4 PDF layout and browser-side generation, loaded on demand.                          |
| `src/lib/storage.ts`           | Only preferences, one-use campaign intent and opt-in attribution. No answers.         |
| `src/lib/analytics.ts`         | Consent gate, page views, leads and the allowlisted event calls.                      |
| `src/lib/sharing.ts`           | Download, mailto, WhatsApp and device-share handoffs.                                 |
| `src/scripts/`                 | Browser interaction and questionnaire screen composition.                             |
| `public/`                      | Files copied unchanged to the build, including CNAME, the social image and PDF fonts. |
| `legacy-site/`                 | Optional local archive, ignored by Git and excluded from the build.                   |
| `docs/`                        | Implementation decisions, validation results and visual comparison captures.          |

`dist/` is generated output. Do not edit it to change website content; the next build overwrites it.

## Service location pages

The four main service URLs remain the starting points for browsing or searching for a service.

- `/services/websites/`
- `/services/mobile-apps/`
- `/services/ai-automation/`
- `/services/branding/`
- `/services/seo/`

Astro builds `/services/<service>/<location>/` for each canonical location in `src/content/locations.ts`. Existing location pages link to their five service variants. Each variant links back to its main service and location page.

### Shared content

Edit the service's component under `src/components/services/` to update the main page and every location variant together. The shared component renders the hero benefits, demonstrations, project examples, imagery, capabilities, FAQs and booking CTAs. The location model supplies the local heading, delivery introduction and any supported local evidence.

Add supported areas and aliases only in `src/content/locations.ts`. Use `src/content/service-locations.ts` for evidence tied to an existing service and canonical location. An entry can add a practical local explanation, a supporting link and a tailored description. Indexing eligibility requires an explicit reason backed by the visible local evidence.

### Indexing policy

| URLs                                                                     | Treatment                                                                                                                   | Reason                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The four main service URLs                                               | Self-canonical and in the sitemap                                                                                           | Each gives the complete service description and its supporting material.                                                                                                                                                                                                                                     |
| `/services/websites/london/`                                             | Self-canonical and in the sitemap                                                                                           | Ask Appliance Repairs serves London and Surrey. Its website contains a postcode coverage checker and guided enquiry. The local page uses that work to explain decisions businesses should make when they cover selected London postcodes.                                                                    |
| All other service location variants                                      | Self-canonical, `noindex,follow` and outside the sitemap                                                                    | Shared service content and delivery information help visitors using the location pages. The evidence available does not justify a separate search result. The London automation and branding variants provide local context from the same client project, which is also covered on their main service pages. |
| Existing `/locations/<location>/` pages with recorded Search impressions | Self-canonical and in the sitemap                                                                                           | The 30 November 2026 audit retained 26 existing location URLs with impressions in the three-month Google Search Console report.                                                                                                                                                                              |
| Other standalone `/locations/<location>/` pages                          | Self-canonical, `noindex,follow` and outside the sitemap                                                                    | Seventeen generic pages had no recorded impressions in the report and no distinct local case for indexing. The London website variant carries the verified London evidence.                                                                                                                                  |
| `ni` and `northernireland` under `/locations/` and each service          | Static instant redirect with a fallback link, canonical set to the matching `northern-ireland` URL, and outside the sitemap | Both spellings lead to the same area.                                                                                                                                                                                                                                                                        |
| Unknown service or location combinations                                 | HTTP 404 on static hosting                                                                                                  | Astro generates only routes supported by the existing service and location data.                                                                                                                                                                                                                             |

Regional service pages describe a service area. The provider remains the Dundee company, with remote delivery across the UK. The sitemap uses query-free HTTPS URLs. The About page links to the supported areas for visitors. In `locations.ts`, `indexable: true` records an explicit decision for a standalone location. Review local evidence and search performance before expanding eligibility.

Google Search Central describes [doorway abuse](https://developers.google.com/search/docs/essentials/spam-policies#doorway-abuse) and [how to exclude a crawlable page with noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing).

## Motion website templates

The gallery is at `/templates/website/motion/` and uses the shared FinTaxTech layout, themes and footer. Add an implemented template to the typed registry in `src/content/templates.ts`; its card is generated automatically. Each entry needs a unique ID, name, industry, description, route, preview image with alt text and dimensions, and demo SEO title/description. The gallery and the nine motion demos are indexable and appear in the sitemap.

The Brass Standard is at `/templates/website/motion/barber-01/`. Its standalone Astro page lives in `src/pages/templates/website/motion/barber-01/index.astro`, with CSS, JavaScript and the optimised gallery screenshot in `public/templates/website/motion/barber-01/`. Keep required media in tracked `src/assets/` or `public/` folders, never ignored `docs/`. The old `/website/motion/templates/barber-01/` address is a static compatibility redirect that preserves query strings and fragments.

Run `pnpm dev` to review both pages, or `pnpm build` followed by `pnpm preview` to inspect production output. Business-name personalisation is stored in the preview URL and page memory; reloading reapplies the URL parameters; the example booking flow does not create appointments or send data. The demo keeps its own visual design and reduced-motion support. When updating the gallery screenshot, capture the default sample with its name dialog closed, optimise it to WebP and update the registry dimensions. Do not capture a customer's personalised name. Promotional reels remain a later deliverable.

## Change words or add a page

Edit the corresponding TypeScript content file, keeping the quotes and commas. Components render those values; do not add business copy directly to a component. Questions use stable IDs so business rules and tests can refer to them. Change a question's wording freely, but review its rules and tests before changing its ID or option values.

An information page is an entry in `src/content/pages.ts` with a title, introduction and sections. The shared page route renders it, and the sitemap includes it automatically. Legal entries appear in the legal footer. Service pages follow one shared template. Add a main navigation link separately in `site.ts` when appropriate.

The homepage and `/start` render the same `ServiceSelector.astro`, `ServiceCards.astro`, `ServiceCard.astro`, and `ServiceHelp.astro`. The `mode` property changes navigation behaviour only. Keep card markup in those components; the questionnaire controller enhances their links instead of rebuilding cards. See `docs/service-selector-refactor.md` for the visual regression checks.

Stage 1 is the short default enquiry for preparing a first conversation: five branding questions, five website questions, six mobile-app questions and five Software Automation topics. Branding keeps required items, an illustrated design preference, business context, contact and optional notes. The seventeen design cards show existing logos and accept more than one choice. They are followed by “Not sure — help me choose” and “Other — share a reference later” (no reference upload or extra field is required); see `public/images/logo-references/credits.txt` and `public/images/branding-styles/sources.json`. All four Stage 1 enquiries offer Email or WhatsApp, revealing a required field on that same step. Email addresses and UK/international phone-number formats are checked before continuing; the selected contact detail is included in review and PDF. The later details screen only asks for the remaining optional name/company information. Website goals and automation results allow up to two choices. Mobile-app Other features add a required name and short description; automation project Other requests brief clarification. Conditional questions use the same navigation and summary/PDF helpers, and progress totals include the visible follow-ups. Stage 2 is linked from each service page for customers ready to provide a detailed brief. Its no-assets website answer offers a separate short branding questionnaire in a new tab. The original page retains its answers; the branding PDF stays separate.

Public Stage 1 enquiries use `src/scripts/enquiry-motion.ts` and `src/styles/enquiry-motion.css` for the Phase 3 experience. They scale the shared Phase 1/2 motion tokens to 240ms, with a 20px directional question transition, a first-question fade/rise, contact-field expansion, dynamic progress announcements and a short review stagger. Navigation locks during transitions and focuses the new heading; outgoing content is inert and hidden from screen readers. Reduced motion applies immediately, including when changed mid-transition. The Stage 2 renderer bypasses this presentation layer; client briefs, question definitions and PDF generation remain independent. No animation library or browser-history entries are added.

Check public enquiries with `pnpm exec playwright test tests/browser/enquiry-submission.spec.ts tests/browser/enquiry-motion.spec.ts tests/browser/stage1-enquiry.spec.ts tests/browser/enquiry-contact.spec.ts tests/browser/branding-design.spec.ts tests/browser/journeys.spec.ts`. Coverage includes all services, routing, conditional totals and contact fields, forward/back/edit navigation, rapid clicks, keyboard-only PDF downloads, light/dark phone/tablet/desktop layouts, reduced motion and excluded Stage 2/client routes. Run `pnpm verify` for the existing type/content checks, unit tests, production build and static-output/SEO checks.

## Change colours, type or spacing

Edit the main-site palette in `src/styles/brand-theme.css`. The shared layout activates it for the main site and the template catalogues. Template detail pages that use the shared layout inherit their original light and dark palette from `src/styles/tokens.css`. Standalone demos load their own styles. The `--space-*` values in `tokens.css` form the spacing scale, and `--h1`, `--h2`, `--lead` and font tokens control type. Fonts are installed locally with Fontsource.

Responsive thresholds live in `postcss.config.cjs`. CSS uses names such as `@media (--tablet)`, which the build turns into real browser media queries. PDF dimensions and its fixed light colours are in `src/design/pdf-tokens.ts`.

The F/π vector path lives in `src/design/brand.ts`. After editing it run `pnpm assets` to regenerate the favicon, print mark and social-sharing image. Generated brand assets are committed so a normal build does not need to regenerate them. Customer-facing brand wording comes from `site.ts`.

## Answers, PDF files and privacy

Answers and generated PDF blobs stay in this page's memory. Refreshing or closing clears answers; a browser warning protects unfinished work where supported. “Save PDF for later” downloads an unfinished summary. No PDF action sends anything; only Submit Enquiry on a finished questionnaire does. “Save PDF for later” does not create a resumable account or store an enquiry. Downloaded files remain on the user's device until they delete them.

The PDF package, font and print logo load only when PDF creation is requested. The PDF is always light A4, includes visible answers only and never includes a standard price or reference number. The font supports many scripts but not every Unicode character. Emoji that cannot be rendered safely are written as readable descriptions in square brackets using locally bundled Unicode CLDR 48 English labels (`src/content/pdf-emoji-labels.json`, licence in `public/licenses/unicode-cldr.txt`). A note explains this in PDFs containing those descriptions; original answers, review and submission text keep the exact emoji. Unsupported non-emoji characters still cause an explicit failure rather than a silently corrupted PDF. The readable HTML review remains available. Generated PDFs are not fully tagged accessible PDFs; the accessibility page explains the alternative.

Password protection is deliberately unavailable. The installed jsPDF encryption implementation uses legacy 40-bit RC4. A disabled, unchecked option explains that downloads are unprotected. Do not enable it merely because a library exposes a `password` setting. A future implementation must demonstrate modern encryption, reject wrong passwords, open with the correct password in real readers, and keep passwords out of persistent state, analytics and the PDF text.

Email and WhatsApp links prepare generic messages with the approved contact details. The visitor attaches the PDF themselves. Device file sharing appears only if supported. The site never claims a message was sent.

## Post-payment logo brief

The `/client/logo-brief/` page is for clients whose advance payment you have confirmed manually. Send its link yourself after payment. It is not access-controlled: anyone with the URL can open it. It has a self-referencing canonical and `noindex,nofollow`, and is linked from `/forms/` and excluded from the sitemap, Blog and RSS. The public `/start/` enquiry remains separate.

Edit logo questions and specific wording in `src/content/logo-brief.ts`; shared controls and messages live in `src/content/client-brief.ts`. `LogoBriefShell.astro` uses the same `ClientBriefShell.astro` as the website brief, inside the existing site layout. Shared branching, validation and PDF layout live in `src/lib/client-brief/`; local image processing remains in `src/lib/logo-brief/images.ts`. Both briefs use `src/scripts/client-brief.ts` and `src/styles/client-brief.css`, with the existing theme tokens. The four logo-format illustrations live in `public/images/logo-brief/`. The 17 design reference cards reuse `src/content/branding-design.ts` and the existing images/source credits in `public/images/branding-styles/`.

Draft answers, original image files and resized image copies stay in page memory, and analytics is disabled on this route even with existing consent. Review sends nothing. **Submit brief** validates a detached canonical snapshot, generates its PDF and structured UTF-8 TXT independently, then sends the TXT and canonical answer metadata to `/api/logo-brief/`. The server validates the answers again and verifies the TXT matches before posting it to the server-only `SLACK_WEBHOOK`. Download PDF, TXT/ZIP, email and WhatsApp do not submit this brief. Repeated clicks and retries reuse delivery tickets; the successful submit button is disabled.

Review offers **Download TXT** when no images are attached, or **Download ZIP (TXT + attachments)** when current-logo or reference images are present. Names use the trading name, for example `acme-studio-fintaxtech-logo-brief.txt` or `.zip`. The ZIP includes the UTF-8 brief and original image bytes in `attachments/`, with a manifest mapping files to their roles. Indexed, sanitised filenames keep duplicate image names separate. Only currently applicable attachments are exported; replacing, removing or hiding images updates the download. Originals remain outside the serialisable brief state and submission metadata, and are cleared with the page. This export uses the same reviewed answers and completion date as the PDF but does not load the PDF generator or font. ZIP support uses a lazy import of `fflate`, storing already-compressed images without worker or server requirements. Coverage is in `tests/logo-download.test.ts` and the TXT/ZIP cases in `tests/browser/logo-brief.spec.ts`.

The logo questionnaire has six sections: project/name, business/customers, personality, design direction, colours/use, and references/inspiration (which ends with the optional “Anything else we should know?” note). It removes repeated legal-name, service-category, future-services, positioning, geography, boundaries, feelings, voice, primary-use and deadline-reason questions. A single business description replaces the three separate product/service inputs; an optional free-text avoidance field replaces the visual avoidance checklist. The shared design question offers the same 17 illustrated styles plus “Not sure — help me choose” and “Other — share a reference later”; neither guidance choice requires an upload. Redesign problems, improvements, retained elements/current logo, exact-name confirmation, tagline, idea priority, and optional competitors remain. The final-approver and deadline questions were removed in schema v4; approval and timing are agreed separately. Colours to avoid are optional and available even when the designer chooses the palette. Reference explanations still require ten trimmed characters, and references can be shared later. Submission text uses schema `fintaxtech-logo-brief-v4` (v4 drops the `[APPROVAL]` and `[DEADLINE]` blocks); rebuild the brief server alongside the static site when deploying schema changes. Up to five reference images plus one current logo are accepted as PNG/JPEG/WebP, 5 MB each; browser processing resizes copies to a maximum 1,600-pixel side for the PDF. Images remain local: only filenames and explanations are submitted, and clients are told to share the PDF to supply the actual images. Refreshing/navigation clears the local form and delivery tracking, but does not delete submitted text.

The PDF generator loads on Submit brief or Download PDF, reuses the bundled Unicode font and colours, and does not retain the generated PDF in journey state. Both PDF and TXT use the same canonical answers and completion date; edits require another review. A PDF generation failure stops submission and leaves the answers available. Password protection is deliberately absent because the current library does not provide verified modern encryption. Emoji are represented by readable descriptions in the PDF while original answers and submission text remain unchanged. Unsupported non-emoji characters produce a clear error instead of corrupt PDF text. Customers download the PDF and attach it manually in email or WhatsApp; the links do not send answers or attach a file automatically.

For a quick manual check: open the route at desktop and phone widths; use Tab/Space and Back/Next; select and deselect Other; choose five personality traits; select a design style or share a reference later; add, replace and remove an image; review the brief and download its PDF. Check captions and page breaks, then reload and confirm the form is empty. Automated coverage is in `tests/logo-brief.test.ts` and `tests/browser/logo-brief.spec.ts`; run `pnpm verify` and `pnpm exec playwright test tests/browser/logo-brief.spec.ts`.

## Post-payment website production brief

Send `/client/website-brief/` manually after confirming advance payment. Like the logo brief, it is listed on `/forms/` with `noindex,nofollow`, a self-referencing canonical, and no sitemap or RSS entry. It is not secure access control. The public `/start/` form is unchanged.

Website questions and page-specific wording live in `src/content/website-brief.ts`. The shared definition registry is `src/lib/client-brief/definitions.ts`; shared identity, approval and website-direction fields live in `src/content/client-brief-fields.ts`. The redesign-only section is skipped for new websites, and deselected conditional answers are excluded from review/PDF. Other requires a short detail; None is exclusive. The primary goal is one choice, with up to two optional secondary goals. Users confirm launch pages, add up to ten additional launch pages, and list later pages separately. Added names are required and unique after normalising case, surrounding/repeated spaces and equivalent Unicode characters; standard page names must use the existing checkboxes. Purposes are optional. All applicable answers appear in review and PDF.

Owner-confirmed production requirements (11 October 2026): operation and a valid contact/approver email are required, even when a business email service is not needed. Choosing “Help me define my main offering” requires an idea; choosing “I have examples” requires at least one reference URL/explanation pair. Blank optional production details are omitted from review, PDF and Slack without a “Missing information” warning. Empty website summary sections are omitted; edit buttons retain their original form-step positions.

Optional production details include: business-name confirmation, priority services/products, differentiators, up to three reference URL/explanation pairs when examples are chosen, design preferences, source-material descriptions, asset permission, later features, content updates and launch/approval confirmation. Conditional details distinguish a catalogue from checkout/payments and a third-party booking integration from custom booking. Language requirements and existing URLs/redirect instructions appear only when applicable. Domain names, domain providers, email providers and business email addresses are separate fields; hosting/DNS responsibility is recorded without credentials. Clients approve business facts and claims, and selected pages/features do not expand the agreed scope.

The no-assets option opens the logo brief in a new tab, preserving this website brief. It does not add branding to scope. Accounts, online payments and complex booking are flagged for manual scope review. Domain and email costs remain the customer's responsibility. The PDF explicitly says answers do not automatically change the agreed scope or price. Payment and approval are not verified by submission; additional work and deployment still require agreement/authorization. All `/client/` routes are excluded from analytics, even after consent.

Manual check: try both project types, add duplicate and unique pages, reach the ten-page limit, then remove a page. Check primary/secondary goals, Other and None, reference URLs and explanations, conditional payment/booking/language details, independent domain/email fields, the separate branding tab, and deadline visibility. Review and download the PDF in light/dark mode at phone width; edit the project back to New website and confirm old redesign details disappear. Refresh should clear answers. Run `pnpm verify` and `pnpm exec playwright test tests/browser/website-brief.spec.ts tests/browser/logo-brief.spec.ts`. PDFs remain unencrypted, and downloads must be attached manually by the customer; the same font and browser-leave-warning limitations as the logo brief apply.

## Template website brief

Send `/client/website-brief/templates/` to let a customer choose one of the nine website templates and enter the real content for their business. `?template=<template-id>` starts with that template chosen; an unknown id leaves the picker empty. Links shared to the old per-template addresses (`/client/website-brief/templates/<template-id>/`) are small `noindex` pages that redirect to `?template=<template-id>`, keeping the other query values.

Every template demo's final "Want this for …? Talk to FinTaxTech" button opens the brief with `template`, `name`, `area`, `phone` and `ref` from the demo link. consultant-07 also passes `role`, and wedding-09 passes `type`. A smaller "Or ask FinTaxTech a question first" link beneath the button still goes to `/contact/`. barber-01's "Enquire about this template" link opens the brief too.

Query values are trimmed, length-capped and rendered as text. A phone is kept only if it contains phone characters, a `ref` only if it is 1–32 letters, numbers, `-` or `_`, and `template` only if it names a registered template. `role` pre-fills consultant-07's role, and `type` picks wedding-09's supplier type using the same patterns as the demo. `ref`, `role` and `type` are also kept as hidden fields: they go into the Slack submission and the .txt header, never into the form.

It is the existing brief engine with a `template` kind. Core sections (business, contact, opening hours, online, brand, reviews and qualifications, files to send, approval) live in `src/content/template-brief.ts`. Each template's own sections are in `src/content/template-briefs/<template-id>.ts`. Each optional content group offers "Use the template’s sample for now" (or "Keep the template’s steps"), so nobody is blocked. Reviews, qualifications and consultant case studies need a ticked permission and are left out entirely when there are none: examples never go live. Automotive mentions MOTs only for a DVSA-approved test station. Plumbing shows boiler and gas work, and the yearly service reminder sign-up, only for a Gas Safe registered business. The juice bar and gym ask for no health or nutrition claims, and the beauty template covers nails, lashes and brows only (no injectables). The juice bar's allergen line and the beauty patch-test wording are confirmed, as is the wedding cake allergen line for cake makers.

Inputs are checked and tidied for every template:

- **Opening hours** use a fixed Monday–Sunday grid. Each day is Open (with 24-hour opening and closing times), Closed or By appointment, with an optional note of up to 40 characters. Closing must be after opening unless "Closes after midnight" is ticked. "Copy Monday to Tuesday–Friday" and "Same every day" follow Monday. The data groups consecutive identical days: `[["Monday – Friday", "09:00 – 19:00"], ["Sunday", "Closed"]]`.
- **Durations** accept minutes or hours (`40`, `1 h 30`, `+15` for an add-on) and become `40 min`, `1 hr 30 min`, `+15 min`. 0 and over 10 hours are rejected.
- **Prices** accept `£30` and `From £30`, plus a unit (`£20 / hour`) or wording (`By quotation`, `POA`, `Quote on request`) where the template uses them. `£ 30` becomes `£30`.
- **Addresses** are street, town and postcode. Postcodes are checked and upper-cased (`dd2 4dx` → `DD2 4DX`), and the data has the one-line `79 Yarrow Terrace, Dundee DD2 4DX` plus the parts.
- Text is trimmed and double spaces are removed when you leave a field. Spelling and punctuation are never changed. The review screen asks the customer to read everything carefully instead.

After review, **Download .txt** saves `FinTaxTech-template-brief-<template-id>-<business-slug>.txt` (UTF-8, LF). The file contains a readable brief, with all seven days of hours, and the template's files-to-send checklist, followed by a JSON block between `BEGIN TEMPLATE DATA` and `END TEMPLATE DATA`. In the JSON, skipped or sample content is `null`, so the build keeps the demo's copy. `content` follows the template's content file: the same keys, nesting and item fields. Icons and illustrations are reused from the template in order, or chosen by the customer where the template has a fixed set (garage illustrations, juice bar colour tones). Each schema's comment lists the few keys it adds because the content file has no place for them yet: barber `booking`; tailoring `turnaround` and `appointments`; automotive `price`, `mot`, `makes`, `courtesyCar` and `collection`; cleaning `products`; juice bar `ordering`; gym `timetableLink` and `firstVisit`; beauty `technicians`; wedding `fairDates`; plumbing `gasSafe` and `reminders`. Download .txt, Download PDF, email and WhatsApp send the same text to Slack through the existing delivery. The JSON is built in `src/lib/client-brief/template-brief.ts`, and the input formats are in `src/lib/client-brief/formats.ts`.

To add a schema for a new template:

1. Move any business content still hard-coded in the template's page (services, prices, hours, policies) into its `src/content/*-demo.ts` file, and confirm with before/after screenshots that the page renders unchanged.
2. Create `src/content/template-briefs/<template-id>.ts` exporting a schema with `prefix`, `sections`, `files` and `toTemplateData(answers, rows)`. The data must match the keys of that content file. Prefix field ids with the template (like `barberServices`), use the helpers in `shared.ts` (`sampleChoice`, `stepsChoice`, `stepRows`, `faqRows`, `captionRows`, and the `price` and `duration` formats), and set `bookingLinkWhen` if a choice makes the booking link required.
3. Register it in `src/content/template-briefs/index.ts`. The picker, the redirect page and the SEO entries follow automatically.
4. Point the demo's final offer link at `/client/website-brief/templates/?template=<template-id>` with its current values, and keep `/contact/` as a secondary link.
5. Add a fixture in `tests/fixtures/template-brief.ts`, the content file and any added keys to `contentFiles` in `tests/template-brief.test.ts`. The browser spec then completes, downloads and checks the new template automatically.

Like the other briefs, the route is listed on `/forms/`, `noindex,nofollow`, outside the sitemap, has no analytics, and keeps answers only in page memory.

## Client brief delivery and hosting setup

`/client/website-brief/` and `/client/logo-brief/` use the server-side delivery service. The logo brief has an explicit Submit brief action as described above. For the website production brief, the review screen explains that **Download PDF**, **Open email** and **Open WhatsApp** send the reviewed text to FinTaxTech. Entering review, editing, Back, theme changes and other incidental actions do not submit. PDF generation/download runs independently: a Slack failure never prevents the download or clears answers, and a PDF font error never cancels Slack delivery. Slack receives structured plain text, not the PDF file. Email/WhatsApp still open blank messages for manual attachments. Mobile-app and Software Automation production briefs retain their local-only behaviour.

Astro exposes `PUBLIC_` configuration to browser code. The retired `PUBLIC_SLACK_WEBHOOK` environment variable is rejected at build/dev startup, and output checks reject webhook URLs in static bundles. The ignored local `.env` has been migrated without changing its value. The **GitHub secret can retain the name `PUBLIC_SLACK_WEBHOOK`**: the deploy workflow references that existing secret as `SLACK_WEBHOOK`, so no GitHub secret rename or deletion is needed. Only the environment variable name passed to Astro changes. The static build does not embed or use this private value for delivery, and GitHub Pages does not retain it as runtime configuration. Separately configure **`SLACK_WEBHOOK` in the delivery service's runtime secret store**. Rotate the webhook in Slack before deploying: the previous contact/enquiry implementation exposed it to browsers. Those direct browser Slack notifications have been removed; the contact form and enquiry questionnaire now use the script described under Website enquiries and bookings. The service handles both website client briefs and the logo brief.

GitHub Pages serves static files and cannot execute this endpoint. Keep the static build if desired, but put a capable edge/reverse proxy in front of the same public origin, routing both `/api/website-brief/*` and `/api/logo-brief/*` to the same Node service and other paths to the static site. Alternatively move the frontend to hosting that can route both. A GitHub Pages deployment alone leaves Slack unavailable; the PDF remains usable and the interface reports unavailable online delivery. No production hosting, DNS or proxy configuration is changed by this implementation.

For **local development**, `pnpm dev` now serves the API on the same port as the website (normally `http://localhost:4321`). `pnpm preview` also serves it through the preview launcher. Both load the ignored `.env` on the server and use its `SLACK_WEBHOOK`; an existing process environment value takes precedence. No extra service, proxy or `BRIEF_ORIGIN` is needed locally. Restart the dev/preview process after changing secrets or adding the integration, then reload the page. During development, changes to the brief schema, shared rules or server code now restart the local API along with the page; otherwise Astro page hot reload can leave the API validating an older questionnaire. A restart clears in-memory delivery tickets and may reload open forms, so finish or download drafts before editing questionnaire code. Preview and deployed services still need a restart after rebuilding. Local final review actions send to the configured webhook, so use the test suite's mock when testing. The middleware accepts only loopback website hosts on its actual port. PDF dependencies are prebundled during development to avoid a first-download dependency reload clearing page-memory answers.

Build the server separately using Node 22.12+:

```sh
pnpm build:brief-server
pnpm start:brief-server
```

Supply these runtime settings (see `.env.example`):

- `SLACK_WEBHOOK`: the existing Slack incoming webhook, configured as a secret.
- `BRIEF_ORIGIN`: the exact frontend origin, e.g. `https://fintaxtech.co.uk`, without a path or trailing slash. Requests from other origins are rejected; no cross-origin CORS is enabled.
- `BRIEF_API_HOST` / `BRIEF_API_PORT`: default `127.0.0.1` / `4324`. Keep the service private behind the proxy and expose the API through HTTPS on the frontend origin.
- `BRIEF_TRUSTED_PROXIES`: comma-separated, exact proxy socket IP addresses. Leave empty when connecting directly. A trusted proxy must **overwrite** `X-Forwarded-For` with one verified client IP; forwarded lists or invalid addresses are rejected. Untrusted forwarded headers are ignored. Configure the proxy's body cap at 256 KiB and request timeout above 45 seconds. Disable API request-body logging, and apply the host's rate/WAF controls as well.

The standalone production service uses environment variables supplied by its host; it does not load `.env` automatically. For local manual use of that standalone service, Node supports `node --env-file=.env server-dist/website-brief.mjs`; do not do a real submission during tests. The integrated dev/preview API is for local testing, not a replacement for the production Node service and same-origin proxy.

Run **one long-lived service process**, with no replicas or serverless cold starts. In-memory tickets and delivery acknowledgements last one hour, so concurrent/repeated final actions share one submission ID and retries resume after the last acknowledged part. Changed reviewed answers receive a new ID; returning to already delivered answers in the same page does not resend them. There is no database or browser persistence. The process keeps temporary hashes, opaque tickets, counters and acknowledgements; it retains answer text only while handling a request. Slack stores delivered text according to the workspace's retention/access settings. Clearing the local form does not delete Slack messages.

Input uses the shared questionnaire rules, server-side conditional filtering and strict field/row limits. Both endpoints reject oversized bodies, malformed/unrecognised fields and incomplete applicable answers. Website submissions also reject recognised credential patterns; logo submissions verify the complete TXT against the canonical answer metadata. It uses exact-origin checks, expiring random tickets, a honeypot and bounded per-client/global request, ticket and message limits. Clients should supply only needed business/approval information, never credentials or sensitive records. This is a public endpoint: rate limits reduce abuse but are not authentication. Message text escapes mentions/formatting and disables Slack parsing/unfurls. Long answers are preserved without silent truncation. Website messages use numbered parts with a common ID/time; logo text is split into bounded consecutive messages when necessary.

Transient definite rejections have bounded retries. If a webhook times out after possibly delivering a part, Slack offers no receipt lookup or idempotency key: the service reports **unconfirmed delivery** and does not risk repeating that part. The client can retry an existing action to recover a lost browser response; it cannot force an uncertain Slack part to resend. On process restart or ticket expiry, it reports expired tracking rather than starting another possibly duplicate submission. Use the submission ID to check Slack, or share the PDF manually. Deploying/restarting during an active delivery can lose acknowledgement state, so arrange restarts when no submissions are running.

Run `pnpm verify`, `pnpm build:brief-server` and `pnpm test:browser`. Logo coverage is in `tests/logo-submission.test.ts` and `tests/browser/logo-brief.spec.ts`. Focused website delivery coverage is in `tests/website-submission.test.ts`, `tests/website-server.test.ts` and `tests/browser/website-delivery.spec.ts`. `tests/browser/website-delivery-http.spec.ts` exercises the actual preview HTTP endpoint without intercepting API requests; only the server's outbound Slack transport is mocked. Run that same test against development using `BRIEF_BROWSER_SERVER=dev pnpm exec playwright test tests/browser/website-delivery-http.spec.ts`. Test processes use a dummy webhook and never contact real Slack. Do not send live test messages unless explicitly authorized.

## Analytics and consent

Google Analytics 4 and Google Ads are off until their public IDs are set for the build. [docs/google-ads-ga4-setup.md](docs/google-ads-ga4-setup.md) covers the accounts, variables, deployment, checks and rollback. `.env.example` lists every variable.

- **Consent:** no Google tag loads before a visitor allows analytics or advertising. They are separate choices, always changeable from the footer. An acceptance saved before they were separated is asked for again; a rejection still stands.
- **Leads:** `generate_lead` means the enquiry script confirmed a new contact message, project enquiry or booking. Its `lead_type` says which. Only `trackLead()` sends it. Never treat `email_click`, `whatsapp_click`, `phone_click` or `questionnaire_completed` as a lead: a click cannot prove that anything was sent.
- **Google Ads:** import `generate_lead` from GA4, or set `PUBLIC_GOOGLE_ADS_CONVERSION_MODE=direct` with an ID and labels. Use one, or each lead counts twice.
- **Data:** every event, parameter and value is listed in `src/content/analytics-events.ts`, and anything else is dropped. Do not add form answers, names, contact details, filenames or free text. The address sent to Google is the canonical path plus approved campaign parameters; the referrer is cut to its origin.
- **Pages:** `src/lib/measured-page.ts` keeps the tag off `/client/`, `/forms/` and `/unsub/`, and labels template demonstrations so they never record a lead. The live host is the only one measured.
- **Failures:** a blocked or broken tag never reaches the forms.

## Campaign changes

`src/content/promo.ts` contains one manually controlled status: `available`, `final-place` or `closed`. The owner closed the promotion on 31 December 2026, so the current status is `closed`. Until then it was a £999 offer for the first five eligible customers accepted. Before opening any future offer, confirm its price and places with the owner. The build check allows prices only on the Packages and service pages. Confirm availability manually before accepting payment; update the price, allocation terms, payment amounts and PDF wording together before publishing any future offer. If an allocation closes or its terms cease to apply, set `closed` and rebuild/publish promptly. There is no automatic expiry or live capacity counter.

The active page's action sets a one-use local campaign flag and opens the ordinary website questionnaire without a campaign URL parameter. Company fields and eligibility declarations support manual review; no eligibility or reservation is granted automatically. The questionnaire contains no price. Only its campaign PDF includes the offer. A closed build rejects stale campaign intent and prevents new campaign PDFs. Already-open older builds and already-downloaded PDFs cannot be retroactively withdrawn by a static host; the availability disclaimer applies to all of them.

The campaign route is now a public, indexable offer page with a self-referencing canonical, a sitemap entry and an internal link from Pricing. This reverses the earlier hidden-promotion policy. Its terms remain readable in the generated HTML even when the current allocation is closed; the closed page clearly stops applications and links to a standard enquiry. Keep robots.txt crawlable. No live availability or appraised customer count is advertised.

## GitHub Pages: preserve the current setup

The existing root `CNAME` still contains `fintaxtech.co.uk`. `public/CNAME` is an identical copy and the build puts it at `dist/CNAME`. Keep those values aligned. The original invoice and Metoni policy URLs are preserved. No DNS, Pages source branch, remote settings or production deployment was changed during implementation.

The existing `.github/workflows/deploy.yml` builds and deploys GitHub Pages on a push to `main` or a manual run. `.github/workflows/check.yml` runs validation. This SEO update does not change either workflow or the custom domain.

When an authorised release is ready, run `pnpm verify` and `pnpm test:browser`, review the changes, and use the existing release process. A push to `main` triggers deployment, so do not push merely to preview a change. Afterwards, check the production homepage, questionnaire/PDF download, Contact links, sitemap, app-policy URLs and `/promo/` indexability and current offer status. Keep HTTPS and the existing Pages configuration enabled.

## Roll back

The original commit is protected by the local annotated tag `legacy-before-astro-2026-09-07`. Existing tags remain untouched. To inspect it without resetting current work:

```sh
git worktree add ../fintaxtech-legacy legacy-before-astro-2026-09-07
```

Publish that checkout's original files through the same existing Pages path if rollback is needed. Push the tag to the remote when you choose to retain the release backup there; nothing was pushed automatically.

## Content before public launch

The implementation is testable locally. Professionally approved legal text and AI-provider disclosures, confirmed campaign availability, fuller approved case-study evidence, and an optional Analytics ID remain owner-supplied inputs. The site makes no unverified work or legal-compliance claims. See `docs/implementation-plan.md` for the exact decisions and `docs/validation.md` for checks and limits.

Proprietary to Fintaxtech Ltd. Font licences are included with their packages and `public/fonts/LICENSE-DejaVu.txt`.

## SEO and social profiles

Edit page search titles and descriptions in `src/content/seo.ts`. Most information-page entries start with their title and introduction from `pages.ts`; focused overrides live in `seo.ts`. The approved search and Open Graph overrides are in `src/content/search-metadata.ts`. Keep a distinct description for each public page. The sitemap reads the same registry; utility entries marked `noindex` are excluded. A new public route needs an entry here, and `pnpm verify` catches omissions, duplicate metadata and broken links in the actual built HTML.

Edit social names and URLs in `src/content/social.ts`. The shared `SocialLinks.astro` component appears in the footer and Contact page, and the same URLs populate the Organisation’s `sameAs` data. The shared layout provides canonical URLs, sharing tags and structured data. `src/lib/seo.ts` describes the relationships between the company, website, pages, services and breadcrumbs. The existing 1200×630 `public/social.png` is the default sharing image. Theme metadata and the adaptive favicon read the central colour tokens.

The three app-policy pages now use the shared layout. Their policy wording lives in `src/content/app-policies.ts`; the root `invoice/` and `Metoni/` HTML files are retained as historical references. A small build integration preserves the exact `.html` public URLs. Output checks compare policy text against those references so a wording change must be deliberate.

`pnpm check:seo` checks a production build. `pnpm audit:lighthouse https://fintaxtech.co.uk live` runs desktop and mobile SEO checks and writes local diagnostic reports under the ignored `docs/seo-audit/` folder. Run it against a local production preview to check unreleased changes. Scores do not prove indexation or search rankings. The optional local `SEO-AUDIT.md` report and `audit/` snapshots are ignored by Git.

After an authorised deployment, select the verified `fintaxtech.co.uk` property in Google Search Console, open **Indexing → Sitemaps**, enter `https://fintaxtech.co.uk/sitemap.xml` (or just `sitemap.xml` if the prefix is displayed), and click **Submit**. Confirm **Success**. The public `/start/` sales page is indexable. Request indexing for the canonical `/promo/` offer page as well. Keep `/enquiry/` (including all questionnaire query URLs) and `/client/` production briefs out of indexing requests. Those utility routes deliberately remain noindex.

## Keeping the repository light

Git ignores generated output, dependencies, local audit reports, the retired website archive and Markdown other than blog source files under `src/content/blog/`, `README.md`, `AGENTS.md` and `SKILL.md`. Ignored files can remain on your computer without entering future commits. Source code, tests, the dependency lockfile, deployment configuration, asset/font licences and the root app-policy reference files remain tracked because development or validation needs them. The previous website remains available in Git history; ignoring it does not erase that history or reduce its existing size.

The `/start/` sales page renders its explanation and four choices as static HTML. Its links open the separate, noindex `/enquiry/` questionnaire. Review and PDF screens exist only in browser memory there. Old `/start/?service=…` bookmarks redirect in the browser to the appropriate enquiry; the static sales-page canonical consolidates query aliases onto `/start/`. GitHub Pages cannot send different robots headers for different query strings.

## Adding a blog article

Create a Markdown file in `src/content/blog/`, for example `planning-your-app.md`. Markdown is plain text: `##` starts a section, a blank line starts a paragraph, and `[link text](/services/mobile-apps/)` creates a link. Start with this metadata between the two `---` lines:

```yaml
---
title: Planning your business app
description: Questions to help your business define the users, features and ongoing support its next app will need.
pubDate: 2026-09-09
author: FinTaxTech
category: Mobile App Development
tags: [App planning, Android, iOS]
draft: true
cta: mobile-apps
---
```

Write the article below it, starting with `##` headings. The layout supplies the only H1 from `title`. Use descriptive link text and standard Markdown tables; tables automatically become keyboard-scrollable on small screens. The category links back to a service when it exactly matches a service name in `src/content/services.ts`.

For a shorter search and social-sharing title, add an optional `seoTitle` without the `| FinTaxTech` suffix (the shared layout adds that). The full `title` still supplies the article heading, card title and breadcrumbs. Company authors such as `FinTaxTech` or `FinTaxTech Ltd.` use the site's Organisation structured data.

The filename becomes `/blog/planning-your-app/`. Optionally add `slug: a-different-address` to override it; use lowercase words separated by hyphens. Published slugs must be unique. Add `updatedDate: 2026-09-10` after a substantive update; it cannot precede publication. Dates are displayed consistently in UK English. `cta: mobile-apps` selects the existing mobile questionnaire; omit it or use `cta: general` for the shared project CTA.

Images are optional. If you have a real image, put it in `src/assets/blog/` and add `featuredImage: ../../assets/blog/your-image.png` and an accurate `imageAlt: ...` to the metadata. Supply both fields or neither. Astro creates optimised WebP assets for cards, the article and social sharing. Body images can use ordinary Markdown with a relative path and useful alt text. Without a featured image, sharing uses the existing FinTaxTech brand image. The first article's supplied illustrations are stored as compressed WebP files in its own folder under `src/assets/blog/`.

Run `pnpm dev` to preview and change `draft` to `false` when ready to include the post. Drafts are excluded from article routes, Blog, Latest Articles, RSS and the sitemap, including during local preview. A publication date is descriptive, not a scheduling switch: `draft: false` publishes in the next build even if the date is in the future. Never put confidential content in this public repository, including draft files.

Before releasing, run `pnpm verify` and `pnpm test:browser`. Check `/blog/` and your article in light and dark modes. The collection automatically updates the list (newest first), homepage's latest three, `/rss.xml`, and `/sitemap.xml`; there is no per-article page file or SEO registry entry to edit. Publishing still follows the existing authorised GitHub Pages release process.

Blog interface wording lives in `src/content/blog.ts`, the validated collection in `src/content.config.ts`, publishing rules in `src/lib/blog-posts.ts`, reusable components in `src/components/blog/`, and the article layout in `src/layouts/ArticleLayout.astro`. Article typography and table styling live in `src/styles/blog.css` and reuse the existing design tokens. The shared site layout provides social metadata and structured data without adding a browser runtime to the blog.

### Mobile app production brief

Send `/client/mobile-app-brief/` manually after confirming advance payment. It uses the shared client-brief shell, navigation, theme tokens, review screen and locally generated PDF. It has `noindex,nofollow`, a self-referencing canonical, a link from `/forms/` and no direct site-wide navigation, sitemap or RSS entry. Anyone with its URL can open it: there is no access control or payment verification. The public `/start/` enquiry is unchanged.

Edit questions and wording in `src/content/mobile-app-brief.ts`. Its definition is registered in `src/lib/client-brief/definitions.ts`. Shared rules support conditional fields, dynamically selected first-release priorities and repeatable rows. Phone platforms are a single choice, with tablet support asked separately when a platform is known. Tasks are limited to three and success measures to two. Each Other choice requires detail; Other features use up to ten rows with a unique name, purpose and release priority. Feature names cannot duplicate listed standard features, including differences only in case, whitespace or equivalent Unicode characters. Connected systems have repeatable required name/purpose fields. Changing controlling answers removes hidden data from review and PDF.

Answers remain in page memory, clear on refresh/navigation and never enter analytics, browser storage or a server. This brief has no file picker: File upload is a requested app capability, not a request to upload client documents. None is exclusive for assets and information categories. The no-assets link opens the existing logo brief in another tab without adding branding to scope. Developer accounts should belong to the client. Sensitive data categories and other requirements are flagged for manual scope/privacy review; users should never enter actual customer records or credentials. The PDF says the brief does not alter the written proposal or guarantee app-store approval.

Customers download the PDF and attach it manually to their own email or WhatsApp message. Nothing sends automatically. Password protection is not offered because the shared PDF generator does not implement verified encryption; PDFs are unencrypted. The existing font-support and browser-leave-warning limitations also apply.

Run `pnpm verify` and `pnpm exec playwright test tests/browser/mobile-app-brief.spec.ts tests/browser/website-brief.spec.ts tests/browser/logo-brief.spec.ts` when changing shared brief logic. For a manual check, complete both project types, test Other, None, feature duplicates and ten-row limit, remove/edit custom features and systems, change standard features to check priorities update, and download a PDF from review. Test both themes on a phone, keyboard navigation, and refresh clearing the answers. Automated browser checks also confirm no answer-bearing requests or storage and no analytics on the route.

### Indexing investigation (20 September 2026)

Direct HTTP checks of the deployed `/start/`, Blog and all 14 published articles found 200 responses, self-referencing HTTPS canonical URLs, crawlable HTML content, no robots/header indexing blocks and canonical sitemap entries. All articles were linked from the static Blog listing; the Start page and Blog have shared navigation links. HTTP, www and slashless Start variants resolve to the canonical origin/path. `/start/index.html` is a duplicate with the correct canonical, not another landing page. No speculative copy or schema changes were made to those pages. The four supplied social profiles already match both the footer and Organization `sameAs`; the existing genuine GitHub profile is retained.

This cannot determine Google’s current exclusion reason. For `/start/` and two or three affected canonical article URLs, collect URL Inspection’s exact indexing reason, last crawl, crawl/fetch/indexing permissions, referring page/sitemap, user-declared canonical and Google-selected canonical. Compare **Test live URL** with the indexed/crawled result; inspect the tested HTML if Google sees different content. Include any manual-action or security warnings. Sitemap inclusion and valid HTML do not guarantee indexing.

The base `/enquiry/` is a JavaScript questionnaire shell, not a distinct search landing page. Indexing it would add little value alongside `/start/` and the service pages. Preserve `noindex,follow`, the query-free `/enquiry/` canonical and sitemap exclusion for all service query variants.

### Software Automation production brief

Send `/client/prompt-brief/` manually after confirming advance payment. The customer-facing title is **Software Automation Production Brief**. Like the other client briefs, it uses the shared shell, conditional validation, review screen and lazy-loaded local PDF generator. It is listed on `/forms/`, has `noindex,nofollow`, is excluded from analytics and is excluded from the sitemap and RSS. Anyone with the link can open the form.

Edit its copy and questions in `src/content/prompt-brief.ts`; registration lives in `src/lib/client-brief/definitions.ts`. All Other choices require short details, another language requires a language name, and a fixed deadline requires a valid date and reason. Tone allows up to three choices, or FinTaxTech to recommend alone. Source formats are optional when no material is available or formats are unknown. Reviewer and approver identities are agreed separately, so customers need not enter personal details.

No source documents are uploaded or stored. Answers stay in page memory and clear on refresh or leaving. Customers download `FinTaxTech-software-automation-production-brief.pdf` and manually share it and their sources separately through the agreed channel. The PDF includes permissions/sensitivity notes and the scope disclaimer. The existing PDF is unencrypted; no password-protection control or security claim is added. The public enquiry is unchanged.

Run `pnpm verify` and `pnpm test:browser`. New coverage lives in `tests/prompt-brief.test.ts` and `tests/browser/prompt-brief.spec.ts`, with a reusable sample in `tests/fixtures/prompt-brief.ts`. It covers required conditional details, tone limits, review/editing, local downloads, mobile keyboard access, both themes, reload clearing, and absence of answer-bearing requests or storage.

### Software Automation and compatibility

The fourth service is defined in `src/content/services.ts`, with shared positioning and workflow questions in `src/content/ai-automation.ts`. Its public route is `/services/ai-automation/`. The old `/services/prompt-services/` route is a static, noindex redirect with the new canonical and a clickable fallback. JavaScript uses `location.replace()` and preserves query parameters and fragments. GitHub Pages serves this fallback with HTTP 200; it is not an HTTP 301 redirect. The old route is excluded from the sitemap.

New enquiry links use `service=ai-automation`. Both `/start/` legacy links and `/enquiry/` also accept `service=prompt-services`, normalising it to the current service before rendering. Enquiry URLs remain noindex. Existing content articles retain their original URLs and wording; their category is AI Automation, which is also the service's search name.

The unlinked `/client/prompt-brief/` route remains available, now titled Software Automation Production Brief. Both public enquiry stages and the production brief first ask what should be automated. Stage 1 then asks only the hoped-for results (up to two), information sensitivity, contact preference and optional notes. Its project Other field asks for clarification without introducing detailed workflow questions. Stage 2 and the production brief retain the detailed content/workflow branches: content/document projects keep their content questions, while other projects collect process, trigger, inputs, steps, systems/access, output, frequency, volume, approvals, exceptions and sensitivity, with extra assistant-knowledge or system-connection details when relevant. Switching project type removes hidden answers from review and PDF. No documents, credentials or actual customer records should be entered. Answers stay local; PDFs are downloaded and shared manually.

### Metoni marketing and support

- Marketing URL: `https://fintaxtech.co.uk/metoni/`
- Support URL: `https://fintaxtech.co.uk/metoni/support/`
- Existing policies remain at `/metoni/privacy.html` and `/metoni/terms.html`.

Edit the product wording, FAQs and store links in `src/content/metoni.ts`. The shared site layout supplies the header, footer, themes, SEO and breadcrumbs. The two pages are registered in `src/content/seo.ts`, so the existing static sitemap includes them automatically. Selected Work links to the marketing page and keeps a secondary Google Play action.

The App Store link is deliberately absent until `metoni.appStoreURL` has a real public URL. Set that field only after the iOS release is available, then rebuild; the download component, support availability copy and application schema use that setting. Do not use a placeholder App Store URL.

`src/assets/metoni/` contains optimised WebP images from the supplied Android Play Store material. `src/content/metoni-media.ts` imports those images and holds their alt text and captions. Astro produces responsive image sizes with explicit dimensions; screenshots are not cropped or stretched. The product social image is also reused on support.

The promotional video is hosted on YouTube. Set `metoniMedia.video.youtubeId` in `src/content/metoni-media.ts` to change it. The page initially loads only a small local WebP poster. Choosing “Load YouTube video” inserts a privacy-enhanced YouTube player; there are no YouTube requests before that choice and no autoplay. A direct YouTube link remains available when JavaScript or embedding is blocked. The player preserves the HTTP referrer required by YouTube. No local MP4 or caption file is shipped; manage video captions in YouTube Studio.

The old 9.79 MiB MP4 was removed from the website assets. This reduces future builds and checkouts, but does not erase the file from past Git commits.

Run `pnpm verify` and `pnpm test:browser`. Metoni tests cover public routes, the portfolio link, policy compatibility, sitemap, application metadata, contact actions, keyboard focus, both themes and narrow screens. The existing app privacy policy describes Firebase analytics and diagnostics; do not change the marketing into a blanket “no data collected” claim without verifying the released app and store declarations.

### Careers and vacancies

Vacancies live in `src/content/jobs/*.md`. The file name becomes the URL: `frontend-developer.md` is published at `/careers/frontend-developer/`. Use lower-case words separated by hyphens. The careers index and footer link use the existing shared layout; shared careers labels live in `src/content/careers.ts`.

Start a new file with this frontmatter, followed by the job description in Markdown:

```yaml
---
title: Front-End Developer
summary: Help build accessible, fast static websites with Astro and TypeScript.
location: Remote or Dundee, Scotland
active: true
publishedDate: 2026-10-07
---
```

`active` is a required Boolean: use `true` or `false` without quotes. Only `active: true` jobs appear in the listing, sitemap and generated detail pages. They are sorted newest first. When a role closes, set `active: false`, rebuild and deploy: its old detail URL then returns the site's 404 page. If all roles are inactive, `/careers/` shows “There are currently no active vacancies”. Publication and closing dates are descriptive; they do not replace the active flag or schedule a deployment.

Optional fields are `department`, `employmentType` and `closingDate`. Employment types use `FULL_TIME`, `PART_TIME`, `CONTRACTOR`, `TEMPORARY`, `INTERN`, `VOLUNTEER`, `PER_DIEM` or `OTHER`; the page displays readable labels. A closing date cannot precede the publication date. Omit unknown details rather than guessing them.

For a known physical location, optional `jobLocation` fields `locality`, `region` and a two-letter `country` code provide structured address data. The first vacancy uses Dundee, Scotland, GB. No remote applicant-country restrictions or fully remote classification are inferred from the display location. Confirm these details before adding more specific remote-job search metadata.

Start Markdown headings at `##`: the layout supplies the only H1, metadata and final plain-text CV email instruction. Do not add an application form or repeat that instruction in each Markdown file. Active detail pages receive JobPosting data from the rendered description; the index does not. The existing SEO output checks validate the generated HTML and schema.

Run `pnpm verify` and `pnpm test:browser`. Unit tests validate the schema and active-job filter. A separate build test copies the site into a temporary directory, tests active/inactive fixtures and the no-vacancies state, then removes the copy. It never changes real vacancies or the normal build output. Job Markdown is explicitly allowed by `.gitignore` so new vacancies can be committed.

### Optional barber campaign visit counts

The barber demo can count loads of links such as `/templates/website/motion/barber-01/?ref=DEMO01&name=Geej%20Barber`. Counting is **disabled by default**. No third-party script, cookies, browser storage, fingerprint or GA event is added. Only an approved opaque `ref` is sent; name, area, phone, page title, URL and referrer are omitted. Do not use names, email addresses, phone numbers or person-identifying codes. Prefer campaign/business codes. Even a code can become identifying when matched to a named prospect; these are approximate campaign counts, not proof of who opened a link.

The browser attempts one POST per visible document load, honours Do Not Track and Global Privacy Control, and silently ignores errors without retrying. Missing, unknown or duplicate `ref` parameters are ignored. Reloads count again; scanners, blockers and abuse affect totals. The allowlist is public, not an authentication secret. The endpoint accepts only the website's Origin and at most 60 POST attempts a minute globally, but Origin can be spoofed outside a browser. It deliberately does not identify visitors for deduplication or rate limiting.

GitHub Pages cannot run the counter. No hosting, DNS or production settings are changed by this code. To enable it after reviewing the preview:

1. Provision a small Node 22.12+ service with a **private persistent disk** and an HTTPS reverse proxy on a subdomain you control, for example `counts.fintaxtech.co.uk`. Keep the main website on GitHub Pages.
2. Run `pnpm build:visit-server`. Set runtime `BARBER_REF_CODES=DEMO01,DEMO02`, `BARBER_COUNTS_FILE=/var/lib/fintaxtech/barber-counts.json` and optionally `BARBER_VISIT_PORT=4326`. Run `pnpm start:visit-server` as one non-root process. The service binds to loopback; proxy only `/visits` to it. It has no public read/reporting endpoint and does not need the Slack credentials. Runtime variables are not loaded automatically from `.env`.
3. Disable request/access/body/header logging, tracing and analytics on the proxy, host and any CDN in front of this endpoint. Do not retain IPs, User-Agent or URLs. The application does not log them, but network infrastructure necessarily receives connection information; verify your provider's policy before enabling. Apply a small request-body limit (64 bytes), request timeouts and an infrastructure-level global rate limit without storing identifiers. Do not publicly serve the counts file.
4. Test the endpoint with an approved code and `Origin: https://fintaxtech.co.uk`; expect HTTP 204. Confirm a private JSON bucket such as `{"2026-10-17":{"DEMO01":1}}`. Access totals through your host's authenticated terminal, not a public URL. No report credentials belong in the browser.
5. Set **build-time** `PUBLIC_BARBER_VISIT_ENDPOINT=https://counts.fintaxtech.co.uk/visits` and `PUBLIC_BARBER_REF_CODES=DEMO01,DEMO02` in the website's build environment. Rebuild and deploy only when authorised. Both allowlists must match. The example hostname is not provisioned. A short notice appears in the demo footer when configured.
6. Remove the public endpoint setting and rebuild to disable the browser counter. Stop the separate service to disable collection immediately. Daily totals older than 90 UTC calendar days are pruned on the next accepted visit; remove the private file/backups manually if collection has stopped and you want retained totals erased. Keep that data outside the repository and public web root.

There is no automatic deployment or change to the existing GitHub workflows. Endpoint failures never prevent personalisation or the sample booking. Run `pnpm verify`, `pnpm build:visit-server` and `pnpm exec playwright test tests/browser/barber-visits.spec.ts tests/browser/barber-sales.spec.ts tests/browser/motion-templates.spec.ts`. Tests use temporary files and mocked browser requests, not a live collection service.

### The Fold Atelier — premium tailoring demonstration

`tailoring-02` is the tailoring and alterations demo at `/templates/website/motion/tailoring-02/`. It is registered in `src/content/templates.ts`, so the existing gallery and SEO rules pick it up automatically. It has a query-free canonical and a sitemap entry. The barber demo and compatibility redirect are unchanged.

Edit wording in `src/content/tailoring-demo.ts`, the Astro page under `src/pages/templates/website/motion/tailoring-02/`, and its standalone CSS/JavaScript in `public/templates/website/motion/tailoring-02/`. `TailoringArtwork.astro` holds original garment artwork. The seam's needle and drawn thread follow scroll position; reduced motion displays the finished seam and every step without scroll effects. No new dependency or external font/image is required.

Build a personalised link with URL-encoded values, for example:

`/templates/website/motion/tailoring-02/?name=Tayside%20Alterations&area=Broughty%20Ferry&phone=01382%20000000&ref=LETTER02`

`name` and `area` are capped at 100 characters and rendered as text. Phone input is limited to 20 characters, digits, spaces, a leading plus and brackets; valid UK national numbers are converted for `tel:` and WhatsApp links. Invalid values use the sample placeholders. Editing a name replaces the URL without adding a history entry; restoring the sample removes only `name`. Back/forward navigation restores the URL's values. Names are hidden briefly until the blocking initialisation script applies the URL, avoiding a flash of the sample name.

An optional opaque `ref` of 3–32 letters/digits/underscores/hyphens is retained in the preview URL and carried only by deliberate FinTaxTech contact-link navigation. It is never displayed, counted or sent automatically. The contact form does not currently read it or a template context, so there is no automatic prospect attribution or form prefill. No template-ID query is added. Use campaign codes, not names or personal information. The fitting demo stores and submits no sample answers. Google click events follow the site's consent settings. Normal page navigation necessarily includes its own query string.

Capture `preview.webp` from the actual page with the default name, dialog closed and no development toolbar, at 1200 × 900. Keep it under 200,000 bytes. Use `pnpm verify` and the motion/tailoring browser tests when editing it. The fitting journey is a demonstration, not a real appointment system; prices, hours, services and illustrations are explicitly examples. Changes remain local until an authorised release.

#### Tailoring: One Thread motion

The tailoring demo's `motion.js` progressively enhances the static SVG artwork. It controls the once-only entrance and name stitching, lazy viewport reveals, scroll-measured fitting phases and before/after garment examples. `app.js` still owns personalisation, URLs and fitting steps; it emits local DOM events for the visual layer. No animation library, network call or storage is added. All motion is confined to this template.

Geometry is cached on resize/content changes and scroll updates share one requestAnimationFrame callback. Ambient CSS loops pause offscreen and in hidden tabs. On phones, name/headline entrances finish within 500ms and the overlapping assembly finishes within 1.5s. Reveal targets are never fully clipped before observation; an independent one-second viewport watchdog reveals any missed target. Content remains visible if the motion script fails to load. Reduced motion, including a live preference change, shows completed artwork with no loops or scroll effects. The mobile contact bar enters after the hero; its first entrance bounces once, and hidden controls are inert. With JavaScript disabled, all content and finished artwork remain visible.

Run `pnpm verify` and `pnpm exec playwright test tests/browser/tailoring-template.spec.ts tests/browser/tailoring-motion.spec.ts tests/browser/motion-templates.spec.ts`. Motion tests cover 320–1440px widths, default/personalised URLs, reduced motion, all fitting phases, literal name edits, hidden-tab/offscreen pauses and keyboard access. Local Lighthouse reports, screenshots and recordings belong under ignored `audit/tailoring-motion/`, not in shipped assets.

### Vector Motorworks — premium garage demonstration

`automotive-03` is the car repair and servicing demo at `/templates/website/motion/automotive-03/`. Its gallery card and indexable SEO entry come from the template registry. The standalone navy, ivory and amber design uses original SVG illustrations and system fonts, with no external images or new dependencies.

Edit its copy in `src/content/automotive-demo.ts`, artwork in `AutomotiveArtwork.astro`, and the page/assets in their respective `automotive-03/` folders. `app.js` handles personalisation and the quote demo; `motion.js` handles the car-outline entrance, road line, wheel/service sequence, before/after parts and micro-interactions. Scroll updates share one animation frame and cached geometry. Ambient motion stops offscreen or in hidden tabs. Reduced motion (including live changes) and disabled JavaScript show complete static content. The mobile workshop is unpinned, with its graphic above all three steps.

Example personalised link:

`/templates/website/motion/automotive-03/?name=Tayside%20Motorworks&area=Broughty%20Ferry&phone=01382%20000000&ref=LETTER03`

Use URL-encoded `name` and `area` values (up to 100 characters). Phone input is validated and limited to 20 characters; a valid UK number enables Call and WhatsApp. An optional opaque `ref` is carried only when the visitor chooses the FinTaxTech contact link, never automatically tracked. There is no contact-form prefill. Names are rendered as text, initials follow the name, edits replace the URL, and the canonical stays clean. The demo does not persist form data. Google click events follow the site's consent settings.

The quote demonstration is service → made-up registration and preferred day → an explicit “Demo only, nothing is sent” confirmation. Use `DEMO 01`, not actual vehicle information. It performs no registration lookup or network submission and clears sample details when closed. Hours and service illustrations are examples; there are no MOT, certification, real-review or guaranteed-repair claims. Call, WhatsApp and Directions navigate externally only when selected.

Capture the actual default-name page at 1200 × 900 with the name dialog closed for `preview.webp` (under 200,000 bytes). Run `pnpm verify` and `pnpm exec playwright test tests/browser/automotive-template.spec.ts tests/browser/tailoring-template.spec.ts tests/browser/motion-templates.spec.ts`. Browser coverage includes 320–1440px, safe personalisation, quote validation, privacy, keyboard access, reduced motion and gallery/metadata integration. Keep local screenshots and audit reports under ignored `audit/automotive-03/`.

### Fresh Start cleaning demo

`cleaning-04` (Fresh Start, `friendly-local`) lives at `/templates/website/motion/cleaning-04/`. Edit its copy in `src/content/cleaning-demo.ts`, original SVG rooms in `src/components/templates/CleaningArtwork.astro`, page under `src/pages/templates/website/motion/cleaning-04/` and browser assets under the matching `public/` folder. The template registry supplies its gallery card and indexable metadata.

Build a personalised link with URL-encoded `?name=`, `&area=`, `&phone=` and optional opaque `&ref=`:

`/templates/website/motion/cleaning-04/?name=Tayside%20Home%20Cleaning&area=Broughty%20Ferry&phone=01382%20000000&ref=LETTER04`

Name and area are trimmed and limited to 100 Unicode characters. Phone values allow digits, spaces, plus signs and brackets, with a 20-character limit. An opaque ref accepts 1–32 letters, digits, underscores or hyphens. The blocking identity script applies link values before paint. Edits use `history.replaceState`, keeping other parameters; restoring the sample removes `name`. No parameters enter storage, analytics or background requests. Only deliberate FinTaxTech enquiry navigation carries `ref`; the existing contact page does not prefill it, and no template-context parameter is added.

Call, WhatsApp and Directions open clearly labelled previews with the supplied number/area, without placing calls, opening chats or loading a map. The three-step quote demo collects only a service, room count and frequency; it sends nothing. All prices, hours and work illustrations are examples. Scroll wipes away the kitchen's dust in less than one mobile screen; reduced motion shows the completed clean, including when preferences change live. Without JavaScript the artwork and all content remain readable.

Capture the default sample, dialog closed, at 1200 × 900 for the actual `preview.webp` (under 200,000 bytes). Run `pnpm verify` and `pnpm exec playwright test tests/browser/cleaning-template.spec.ts tests/browser/motion-templates.spec.ts`. Keep other QA captures in ignored `audit/cleaning-04/`. Leave source changes uncommitted until reviewed.

The cleaning demo’s pictures are framed by large four-point sparkles that grow and shrink continuously in a staggered three-second loop. `PictureSparkles.astro` supplies the original SVG overlay for the hero, three work illustrations and map placeholder. The rooms, plants, sunlight, taps, mirror, stamp and map pin stay still; the previous ambient loops and “Pause motion” control have been removed. CSS handles the sparkle loops without extra JavaScript; reduced motion shows static sparkles. The original cleaning pass remains driven by scroll.

### Full Circuit gym demo

`gym-06` (Full Circuit, `friendly-local`) lives at `/templates/website/motion/gym-06/`. Edit its copy, classes and memberships in `src/content/gym-demo.ts`, the original SVG kettlebell, barbell and gym scenes in `src/components/templates/GymArtwork.astro`, the page under `src/pages/templates/website/motion/gym-06/` and browser assets under the matching `public/` folder. The template registry supplies its gallery card and indexable metadata. Headings use the locally bundled Archivo 800.

Build a personalised link with URL-encoded `?name=`, `&area=`, `&phone=` and optional opaque `&ref=`:

`/templates/website/motion/gym-06/?name=Tayside%20Strength%20Club&area=Broughty%20Ferry&phone=01382%20000000&ref=LETTER06`

`name` and `area` are trimmed and capped at 100 characters; `phone` allows digits, spaces, `+` and brackets up to 20 characters. UK numbers display nationally (`07526 699217`) and Call/WhatsApp link to `tel:+447526699217` and `https://wa.me/447526699217`. Without a valid phone, Call and WhatsApp open a preview explaining that the number goes there. `ref` (1–32 letters, digits, `_` or `-`) is never shown and is appended to every FinTaxTech enquiry link as `/contact/?ref=…`. The contact page does not read it, so no template parameter is added. The initials monogram (also on the hero kettlebell) follows the name. Edits use `history.replaceState` and keep the other parameters, and restoring the sample removes `name`. Nothing is stored or sent.

Scroll loads the barbell in three equal stages: large plates, then small plates and collars, then the bar lifts off the rack. The progress runs from the graphic entering the bottom of the screen to its centre at 35% from the top, about 560px on a 375 × 812 phone. The matching step card is highlighted, with a caption under the graphic on phones. Reduced motion and no-JavaScript show the loaded, lifted bar. The timetable lists every day without JavaScript. Each "Book a taster", service arrow, membership button and booking control opens the pre-filled three-step visit demo, which ends with “Want this for [business name]? Talk to FinTaxTech”. Prices (`data-sample-price`), hours, classes, facilities and the three tagged example reviews (`data-sample-review`) are samples.

The hero kettlebell is animated in `motion.js` with the Web Animations API on nested SVG groups (scroll swing › tap swing › sway › entrance), using transform and opacity only. Its entrance (about 1.4s) plays once when 40% of the kettlebell is above the contact bar. On phones, where the badge and kettlebell top already peek above the bar, it waits for the dumbbell row so the monogram stamp, plates and card are seen. The entrance is followed by a sway, sparkle and badge loop, which pauses off-screen or in a hidden tab. A 0 → 35° → 0 swing follows the hero scrolling away, and the "Play kettlebell animation" button replays a swing. The "Next · example" class follows the visitor's clock. Reduced motion and no-JavaScript show the settled illustration.

Below the hero, each phone screen gets one scroll scene on the same loop. Each runs from entering above the contact bar to its centre at 35% of the viewport, about 500–660px on a 375 × 812 phone, and no two overlap:

- the one-to-one card's hanging kettlebell swings;
- the barbell loads, over about 640px on phones;
- a pulse line draws down the timetable with a beat beside each class;
- each gallery picture's curtain wipes off as it drifts into place;
- the opening-hours timer ring fills while each time ticks in.

Triggered touches fill the gaps: the day highlight slides and lists slide between days; membership cards rise in turn, the popular one gets a single shine, and "What's included" expands each card; the free-visit demo's pass card slides out and its tick draws itself. Reduced motion paints every scene finished, and without JavaScript all content, including the perks lists, is shown.

Capture the default sample, dialog closed, at 1200 × 900 for `preview.webp` (under 200,000 bytes); recapture it if the default `THEME` changes. Run `pnpm verify` and `pnpm exec playwright test tests/browser/gym-template.spec.ts tests/browser/motion-templates.spec.ts`. The spec includes the 375 × 812 letter test (300ms screenshot, no-JavaScript hero, logged scroll progress, reveal completion, tap-through booking, `ref` and phone links).

### Signature consultant demo

`consultant-07` (Signature, `premium`) lives at `/templates/website/motion/consultant-07/`, for freelancers and consultants of any profession. Edit its copy in `src/content/consultant-demo.ts`, the original SVG board, portrait placeholder and case-study art in `src/components/templates/ConsultantArtwork.astro`, the page under `src/pages/templates/website/motion/consultant-07/` and browser assets under the matching `public/` folder. The template registry supplies its gallery card and indexable metadata. The person is the brand: a large serif name (the H1), a monogram card, an "About me" with a "Your photo here" placeholder, and labelled placeholders for qualifications, memberships, insurance and client logos. Case studies are tagged as examples, with placeholders for credentials, client logos and feedback.

Build a personalised link with URL-encoded `?name=`, `&role=`, `&area=`, `&phone=` and optional opaque `&ref=`:

`/templates/website/motion/consultant-07/?name=Sarah%20Reid&role=Bookkeeper&area=Dundee&phone=01382%20000000&ref=LETTER07`

`role` (default "Business consultant") follows the same text-only rules as `area`, capped at 60 characters. It appears in the hero, the monogram card, the contact heading, the footer and the title ("Name · Role — Website demo by FinTaxTech"). The phone, ref and name-editing behaviour match gym-06.

`role` also picks a preset from `rolePresets` in `consultant-demo.ts`, by the first `match` pattern found in the role text (ignoring case): bookkeeper/accountant, coach/trainer, designer/marketing, IT/developer/tech, otherwise consultant. A preset supplies the hero promise line, the four package names, descriptions and example prices, the three case studies, the "who I work with" chips and the call-demo topics; the role itself is always shown as given. `identity.js` swaps this copy before first paint from the JSON in `<head>`, and elements opt in with `data-copy="services.0.name"`-style paths. Presets contain no qualifications, regulators or results.

Scroll drives "From tangle to clear line" in three equal stages: Listen (the scribble starts to unravel and the line reaches milestone 1), Plan (the scattered notes line up), and Deliver (the line finishes and a tick draws). It runs over about 560px on a 375 × 812 phone, with the active step highlighted. Reduced motion and no-JavaScript show the finished board. One shared scroll loop in `motion.js` also drives, in order down a phone: the hero arch rising as the hero leaves; the four service cards dealing out of a stack (~500px); a before → after line or pile on each case study; the About portrait frame drawing with its silhouette fading in, then the placeholder credentials sliding in; and example free slots ticking into the contact calendar. The signature draws once it is fully on screen, the monogram float and "This week" dot pause off screen or in a hidden tab, cards lift when tapped, and the call demo's last screen draws a tick on the example slot card. The demo flow books a free 15-minute discovery call: topic → sample day and time → "This is where clients would book a call. Demo only, nothing is booked." Capture `preview.webp` from the default sample at 1200 × 900 and recapture it if the default `THEME` changes. Run `pnpm verify` and `pnpm exec playwright test tests/browser/consultant-template.spec.ts tests/browser/motion-templates.spec.ts`.

### Top Coat beauty salon demo

`beauty-08` (Top Coat, `premium`) lives at `/templates/website/motion/beauty-08/`, for nail, lash and brow salons. Edit treatments and copy in `src/content/beauty-demo.ts`, the original polish-bottle, hand, eye, brow and gallery illustrations in `src/components/templates/BeautyArtwork.astro`, the page under `src/pages/templates/website/motion/beauty-08/` and browser assets under the matching `public/` folder. The template registry supplies its gallery card and indexable metadata. Treatments sit in Nails / Lashes / Brows / Extras tabs (without JavaScript every list shows), each row with a duration, an enquiry label and a Book button that opens the demo with that treatment chosen. The page also has an Instagram-style gallery placeholder, before-your-appointment and aftercare tips, the lash and brow patch-test note, a cancellation/deposit policy placeholder, an example gift voucher, example opening hours with late evenings, and the Fresha / Booksy / Treatwell line. No injectables, longevity or safety claims, qualifications or real before/after photos appear; every illustration is tagged as an example.

Build a personalised link with URL-encoded `?name=`, `&area=`, `&phone=` and optional opaque `&ref=`:

`/templates/website/motion/beauty-08/?name=The%20Lash%20Loft&area=Broughty%20Ferry&phone=01382%20000000&ref=LETTER08`

Motion: on load the bottle's cap lifts and its brush paints the underline under the business name (1.3s); the bottle then turns slowly and the "late evenings" dot pulses, only while the hero is on screen. One shared scroll loop in `motion.js` drives, in order down a phone: the price rows sliding in with a shimmer across each price (~300px, and again after a tab change); "Your appointment, start to finish", where the hand goes from bare nails to base coat, colour and a glossy top coat with sparkles in four equal stages (~620px, step 01–04 highlighted); the lashes extending and curling; the brow outline drawing and filling with tint; and the gallery tiles dealing out of a fanned swatch stack. The booking demo (treatment → sample technician, day and time → "This is where clients would book and pay a deposit on your finished website. Demo only — nothing is booked or charged.") ends with sparkles around a booked card carrying the business name. Reduced motion and no-JavaScript show every scene finished. Capture `preview.webp` from the default sample at 1200 × 900 and recapture it if the default `THEME` changes. Run `pnpm verify` and `pnpm exec playwright test tests/browser/beauty-template.spec.ts tests/browser/motion-templates.spec.ts`.

### Save the Date wedding supplier demo

`wedding-09` (Save the Date, `premium`) lives at `/templates/website/motion/wedding-09/`, for wedding photographers, florists and cake makers. Edit `THEME`, the three supplier presets and shared copy in `src/content/wedding-demo.ts`, the original illustrations in `src/components/templates/WeddingArtwork.astro` (with `WeddingBloom.astro` and `WeddingCouple.astro`), the page under `src/pages/templates/website/motion/wedding-09/` and browser assets under the matching `public/` folder. The template registry supplies its gallery card and indexable metadata.

Build a personalised link with URL-encoded `?name=`, `&type=`, `&area=`, `&phone=` and optional opaque `&ref=`:

`/templates/website/motion/wedding-09/?name=Rose%20%26%20Thistle&type=florist&area=Perthshire&phone=01382%20000000&ref=LETTER09`

`type` (trimmed, up to 40 characters, text only) picks a preset by case-insensitive contains: `photo` → photographer, `florist`/`flower`/`floral` → florist, `cake`/`baker`/`bakery` → cakes. Anything else uses the photographer preset and shows the type text as given (for example `?type=Videographer`). Each preset supplies the hero line, signature scroll scene, six gallery captions, three packages, process steps, FAQs, existing-tools line and demo wording. The page renders all three variants; `identity.js` sets `<html data-type>` before the body paints and CSS hides the others, so there is no flash and no-JavaScript shows the photographer copy. The name dialog also has a "What do you do?" select that updates `?type`. Name, area, phone and ref follow the same rules as the other demos (100/100/20 characters; ref never shown, appended only to FinTaxTech enquiry links). Nothing is stored or sent.

Sections: hero with "Now booking 2027 weddings · example", the signature scroll scene, portfolio placeholders ("Your own photos go here", illustrated only), example packages, "How it works" timeline, a customer feedback placeholder, FAQs (travel, deposits, availability, plus seasonal flowers for florists and dietary needs for cakes, with the allergen line "Ask about allergens and dietary requirements — your baker will confirm."), a wedding fairs / "Meet us" placeholder, Instagram and Pinterest previews, contact (Call / WhatsApp / Directions, map placeholder, example hours) and the sticky Call + Check your date bar. No venues, awards, magazines, wedding counts, real couples or allergen-free claims.

Motion: the photographer hero's camera shutter opens once (750ms); the florist hero's petals drift only while it is on screen; the cake hero pipes its top tier and settles the topper. One shared scroll loop in `motion.js` drives the signature scene in three equal stages (~560px on a 375 × 812 phone, step highlighted): a film strip slides as three frames develop; a bouquet assembles (choose colours → pick blooms → tie the ribbon); or tiers stack with piping, then the topper drops on. It also drives the gallery reveal per type (develop / petal unfold / rise), the viewfinder tightening on photographer packages (cards rise for the others) and the story timeline drawing between steps. "Check your date" (sample calendar May–September 2027 with dates marked "example: booked" → event, package and guests → "This is where couples would check availability and send an enquiry on your finished website. Demo only — nothing is sent.") fills its calendar with soft highlights and ends with a developing print, falling petals or sprinkles. Reduced motion and no-JavaScript show every scene finished. Capture `preview.webp` from the default sample at 1200 × 900 and recapture it if the default `THEME` changes. Run `pnpm verify` and `pnpm exec playwright test tests/browser/wedding-template.spec.ts tests/browser/motion-templates.spec.ts`.

The nine motion demos have query-free canonicals and appear in the sitemap. Personalisation remains local. The Northern Ireland legacy URL uses an immediate HTML redirect on GitHub Pages. An HTTP 301 requires a proxy or host that supports forwarding rules.

## Template colours

Each demo's content file starts with `THEME.brand` and `THEME.accent`: `barber-demo.ts`, `tailoring-demo.ts`, `automotive-demo.ts`, `cleaning-demo.ts`, `juice-bar-demo.ts`, `gym-demo.ts`, `consultant-demo.ts` and `beauty-demo.ts` under `src/content/`. Change the two `#RRGGBB` values and rebuild. Astro writes `--brand`, `--accent`, derived tints/shades and readable foregrounds into the page before first paint. There is no visitor colour control or URL parameter. Invalid values warn at build time and fall back independently to the original colours.

`src/lib/template-theme.ts` derives the palette from the authored references in `src/content/template-palettes.ts`; the current themes preserve the original colours exactly. Physical illustration colours stay separate. On the 3D demo, both live labels and masked poster sleeves follow the theme. Original geometry, texture details, validation and QA results are documented in `src/pages/templates/website/3d/juice-bar-05/_checks/README.md`. Image provenance and the optional cut-out generation brief are in `public/templates/website/3d/juice-bar-05/images/SOURCES.md`.

Run `node scripts/check-template-themes.mjs` against the local dev server (default port 4322; override `THEME_ORIGIN`). It edits the actual content files, checks rendered styles/contrast and captures all nine demos at 390px with default and blue/red test colours, then restores the exact original source bytes in `finally`. Do not run a production build concurrently with this deliberately mutating check. Reports go to ignored `docs/template-themes/`.

## 3D website templates

The official-theme gallery is `/templates/website/3d/`; its first demo is **Daybreak Blend**, ID **`juice-bar-05`**, at `/templates/website/3d/juice-bar-05/`. It uses a friendly-local cream/citrus/forest palette, a procedural smoothie cup and three equal scroll stages: ingredients fall, liquid fills, then lid/straw arrive and the finished drink turns forward. Coffee has a separate cup and subtle steam in the same renderer. The café, menu, prices, hours, loyalty card and ordering are explicitly fictional examples.

`threeDTemplates` shares the existing card interface with `motionTemplates`; `allTemplates` combines them for SEO and global uniqueness tests. This keeps existing motion entries intact. IDs use one sequence across categories: inspect all entries and route folders before choosing the next numeric suffix. Both galleries and all registered demos are indexable and in the sitemap, with production-origin canonicals and social metadata.

Personalised link example:

```text
https://fintaxtech.co.uk/templates/website/3d/juice-bar-05/?name=Jay%27s%20Juice%20%26%20Co&area=Kirkcaldy&phone=07526%20699217&ref=L-TEST
```

`name` and `area` are trimmed and capped at 100 Unicode characters; `phone` accepts the documented characters up to 20, then validates/normalises UK numbers for display, `tel:` and WhatsApp. Invalid values use the sample. `ref` follows the existing safe 32-character letter/digit/underscore/hyphen convention and appears only in enquiry URLs. Name updates use text nodes and CanvasTexture text, never HTML. A blocking local identity script applies link values before paint; there is no name prompt when a valid name is supplied. Without a name, the dialog opens once after five seconds or the first scroll. Editing/restoring replaces the URL, retaining other parameters. The demo uses local models and does not store or send personalisation. Google click events follow the site's consent settings. The initial page navigation necessarily includes its query; clicking enquiry/phone/WhatsApp deliberately opens that chosen destination. With JavaScript disabled, complete sample content and all scene posters remain; URL personalisation and the order demo require JavaScript on this static site.

The three-step drink builder requests no customer or payment details and submits nothing. Its cup colour/fruit responds to choices; a labelled colour swatch remains in poster mode. Capture hooks cover `hero`, `menu`, `build`, `story`, `gallery` and `contact`.

All meshes, fruit, label and contact-shadow texture are original procedural work in `src/pages/templates/website/3d/juice-bar-05/_runtime/scene.ts`. The posters are WebP captures of that actual renderer, rather than stock assets. There are no downloaded models, textures, HDRs or model licences to obtain. Three.js is MIT; its licence is distributed beside the demo as `three-LICENSE.txt`. `@types/three` is development-only. No other runtime dependency was added.

Performance budgets: scene and loader together ≤250 KB gzipped; transferred 3D assets ≤1.5 MB total / ≤600 KB hero; each poster ≤120 KB; gallery preview <200,000 bytes. Mobile target 60 fps, with fallback after sustained <30 fps for two seconds. Lighthouse mobile targets Performance ≥85, Accessibility ≥95, CLS <0.05 and LCP <2.5 s. A single antialiased WebGL renderer moves between fixed-size frames; DPR is capped at 1.5 below 768px and 2 otherwise. No post-processing or real-time shadows. Rendering stops off-screen, when the tab hides and when the short entry/interaction animation settles. Passive scroll/rAF reads live geometry over a 620px sequence, above the sticky action bar. Reduced motion (including live preference changes), Save-Data, ≤2GB reported memory, WebGL failure and low frame rates show posters. Context loss shows posters and allows one restoration; GPU resources are disposed on teardown.

Reproduce checks/captures after building:

```sh
pnpm verify
pnpm exec playwright test tests/browser/three-d-templates.spec.ts tests/browser/motion-templates.spec.ts
pnpm preview --host 127.0.0.1 --port 4324
# In another terminal; all requests stay local:
PREVIEW_ORIGIN=http://localhost:4324 node src/pages/templates/website/3d/juice-bar-05/_checks/capture.mjs
pnpm build
PREVIEW_ORIGIN=http://localhost:4324 node src/pages/templates/website/3d/juice-bar-05/_checks/labels.mjs
PREVIEW_ORIGIN=http://localhost:4324 node src/pages/templates/website/3d/juice-bar-05/_checks/verify.mjs
```

The template-local capture script regenerates tracked scene posters, selective theme masks and the gallery preview. The local checks create reports and screenshots in ignored `docs/juice-bar-05-labels/` and `docs/juice-bar-05-enhancement/`; recapture/build again if public assets change. Browser tests retain 300ms letter screenshots, no-JavaScript captures, network evidence, scroll logs and any screenshot-driver diagnostic in `test-results/`. Chromium can report “GPU stall due to ReadPixels” during screenshots; tests record that exact capture diagnostic while failing on other warnings. Physical mid-range Android/iPhone hardware, real Safari and production hosting still require a final check. CPU throttling is an emulation, and the visibility audit explicitly simulates `document.hidden` to exercise the pause handler.

Before any letter, QR code or social post uses this template, deploy it and open https://fintaxtech.co.uk/templates/website/3d/juice-bar-05/ on a phone. It must load the template, not 'This page could not be found'. Letters take 2–3 working days to arrive, so deploy before posting them.

## Project proposals

The calculators are available at `/estimate/branding/`, `/estimate/website/`, `/estimate/mobile/` and `/estimate/ai-automation/`. Each base route uses GBP; append `usd/` or `pkr/` for the corresponding currency. These are static pages with self-referencing canonicals and noindex/nofollow, excluded from the sitemap. They open the shared questionnaire/calculator directly rather than forwarding customers to an enquiry entry page.

They reuse the existing shared estimate shell, local calculation models and PDF generators. Answers stay in tab memory and nothing is submitted automatically. The mobile calculator fetches the static `/estimate/mobile/catalogue.json` resource after confirmation; it exposes only necessary calculation data, excluding source metadata and reviewer overrides. Browser pricing is publicly inspectable.

Run `pnpm verify` and `pnpm exec playwright test tests/browser/proposal-routes.spec.ts tests/browser/mobile-estimate.spec.ts tests/browser/estimate-currency-routes.spec.ts` to verify entry routes, complete journeys, currency totals and PDF downloads.

## Website enquiries and bookings

The contact form, the `/enquiry/` questionnaire and the `/book/` page all add a row to the `Fintaxtech Enquiries` tab of the private FinTaxTech Sales CRM workbook and send an email to the business inbox. The Google Apps Script project is **FinTaxTech Enquiries**. Its source is [Code.gs](scripts/google-apps-script/enquiries/Code.gs) and [appsscript.json](scripts/google-apps-script/enquiries/appsscript.json).

- **Forms** post to the web app address in [enquiry-delivery.ts](src/lib/enquiry-delivery.ts). The address is public configuration, so GitHub needs no secret. The page confirms a message only after the row is saved. Each request has an ID, so a repeat is not saved twice.
- **Project enquiries** are sent only by Submit Enquiry on a finished questionnaire. Creating or downloading a PDF never sends anything. [enquiry-submission.ts](src/lib/enquiry-submission.ts) decides when an enquiry is complete. The request has the contact form's fields plus `status=complete`, `form` (the set of questions, such as `websites-1`, `branding-short` or `websites-1-promo`) and `answers` (JSON by question ID, used only for checking). The script looks up `form` in `FORMS` in `Code.gs` and saves nothing unless the service matches, every required question has a real answer, including the questions that follow a choice, and there is a valid email address or phone number. A promotion also needs the company name and number. Blank text, punctuation alone and "Not provided" are not answers; "Not sure" is.
- **Bookings** on `/book/` use the same script. It lists free times, checks the chosen time again, creates a 30-minute event with a Google Meet link in the booking calendar, and Google emails the invitation. The bookable UK hours, 24 hours' notice and 60-day limit are `BOOKING_HOURS`, `NOTICE` and `DAYS_AHEAD` at the top of `Code.gs`. To block other times, such as a holiday, add an event marked **Busy** to the booking calendar.
- **Google's appointment page** is the fallback link when the times cannot load. It cannot call a script, so a time trigger runs `syncBookings` every five minutes and adds bookings created since `BOOKINGS_SINCE`. Its hours are set separately in Google Calendar; keep them the same. No row is updated when a booking is later moved or cancelled.
- **Emails** come from the Google account that owns the script and reply to the visitor. `Notification` shows `SENT`, `FAILED` (tried again on the next run) or `SENDING` (unconfirmed: check the inbox, then change it to `FAILED` to send it again).

Keep the header row, the column order and the tab name. Text is stored as written, so a visitor cannot add a formula. Requests are validated, have a honeypot and are limited to 30 in ten minutes, or five from one email address. Bookings are limited to ten a day, or two from one email address. Delete rows when the retention period in the privacy notice ends. For a booking made or changed in the last seven days, delete the calendar event first: while the event exists, `syncBookings` treats a missing row as unsaved and adds it again.

### Set up or update the script

1. In the Apps Script project, copy both files and set these Script Properties: `SHEET_ID`, `SHEET_TAB_ID` (the `gid` in the tab's address), `BUSINESS_INBOX`, `BOOKING_CALENDAR` (the calendar's email address) and `BOOKINGS_SINCE` (an ISO date and time).
2. The account that owns the booking calendar must share it with the script owner, with permission to **make changes to events**.
3. Run `setup` once, then add a time-driven trigger for `syncBookings`, every five minutes.
4. Deploy as a web app that runs as the owner, with access set to **Anyone**. For later changes, deploy a new version of the **existing** deployment so the address stays the same.

#### Changing the questions

`FORMS` lists question IDs only, so labels, help text and the order can change without a script update. A unit test fails when `FORMS` and the questions differ. The option texts in `when`, such as "Other", must also match. The website and the script are deployed separately, so:

- **Removing or renaming** a required question, or making it optional: deploy the script first.
- **Adding** a required question, or making one required: publish the website first, then the script the next day, when open tabs have closed.
- **Adding a service or questionnaire**: deploy the script first.

#### Repeated and corrected enquiries

- The website keeps one submission ID for the same content while the page is open. A double click shares one request, and a retry sends the same ID, so the script answers with the existing row.
- Reloading the page loses that ID, because nothing personal is kept in browser storage. The script therefore also compares the content: an identical contact message or project enquiry within 24 hours (`REPEAT_WINDOW`) returns the first reference with `repeated: true` and adds no row, email or lead.
- A corrected enquiry is a separate row and email, so the original is never overwritten and nobody can change a saved enquiry from the public address. It is not another lead. Changing the answers back shows the enquiry as already received.
- `generate_lead` is recorded once per enquiry, after the script confirms a new row. Start another enquiry, choosing a service again or reloading the page begins a new one.
- If the script's reply is lost and the visitor then reloads the page and sends the same content again, there is one row but no lead is counted. The script cannot tell this from a duplicate.

#### Deployment order

GitHub Pages and the script are deployed separately. `https://…/exec?view=version` shows which script is live without sending anything. The address is `enquiryURL` in [enquiry-delivery.ts](src/lib/enquiry-delivery.ts).

| Website                                                     | Script before version 2         | Version 2                       | Version 3 |
| ----------------------------------------------------------- | ------------------------------- | ------------------------------- | --------- |
| Before 30 December 2026: sends on PDF creation, no `status` | Saved, even unfinished          | Refused                         | Refused   |
| `576562d`: `status=complete`, no `answers`                  | Refused, with a visible message | Saved                           | Saved     |
| Current: `form` and `answers`                               | Refused, with a visible message | Refused, with a visible message | Saved     |

Version 4 accepts everything version 3 does, plus an optional campaign, and adds a row to a `Leads` tab. It is not deployed yet: see [Leads](docs/google-ads-ga4-setup.md#leads-campaigns-qualified-leads-and-sales). Only version 3 and later show a version; earlier ones answer with a line of text. The contact form and bookings use the same request in every version.

1. Deploy the script first. In Apps Script, replace `Code.gs`, then use **Deploy → Manage deployments**, edit the existing deployment, choose **New version** and **Deploy**. Leave `appsscript.json`, the Script Properties, the sheet and the trigger alone.
2. Open the address with `?view=version` and check that it shows the `VERSION` in `Code.gs`.
3. Publish the website. There is no gap: version 3 accepts the previous page too, so open tabs keep working.
4. Submit one real enquiry on the live site. Check the row, the email and that Submit Enquiry disappears on the review page. Send a contact message too, then delete both rows.
5. Once the website has been live for a week, delete `MINIMUM_ANSWERS`, `labelledAnswers_()` and the code that calls it from `Code.gs`, with its test, and deploy again. Until then a hand-made request can still use the weaker check for `576562d`.

A page opened before 30 December 2026 sends when a PDF is created, finished or not, and does not show that it was refused. The script cannot tell those apart from an intended enquiry, so it refuses them. Only tabs left open since then are affected.

To roll back the website, publish the previous version and leave the script alone. To roll back the script as well, do the website first, then choose the earlier version in **Manage deployments**. Never put an older script behind the current website.

Browser tests build with `PUBLIC_ENQUIRY_URL` set to an address that never resolves, so they cannot reach the sheet, calendar or inbox. A form or booking sent from `pnpm dev` is real unless you set that variable in `.env`.

## Marketing email opt-outs

The existing private FinTaxTech Sales CRM workbook has an `Unsubscribed` tab. Its columns are `Email`, `Channel`, `Source`, `Unsubscribed At (UTC)` and `Status`. Keep the header row and order. The sole active record type is `Email / Website / Unsubscribed`, with an ISO 8601 UTC timestamp from the server. Email matching trims whitespace and lowercases the complete address. It preserves dots and plus aliases. No lead or campaign history is consulted.

### Deploy the Apps Script web app

1. Open the existing FinTaxTech Unsubscribe Connector project in Apps Script. Keep the workbook ID and the matching 32-byte hex shared key in Script Properties as `UNSUBSCRIBE_SPREADSHEET_ID` and `UNSUBSCRIBE_SCRIPT_SECRET`. Keep the workbook and project private.
2. Copy [Code.gs](scripts/google-apps-script/unsubscribe/Code.gs) and [appsscript.json](scripts/google-apps-script/unsubscribe/appsscript.json) when updating the project from this repository. The manifest enables the advanced Google Sheets v4 service. Deploy a new version of the **existing** web app as the authorised owner, with access set to **Anyone** so recipients can submit without signing into Google. Retain the deployed HTTPS `/exec` URL.
3. If the URL changes, update `unsubscribeScriptURL` in [unsubscribe.ts](src/lib/unsubscribe.ts) before publishing the static site. It is public configuration. GitHub Pages needs no secret and no separate server for this form.

The browser posts only the email or opaque prefill token to the Google web app. The page allows connections to the deployed endpoint and Google's response origin, uses `no-referrer`, and runs no analytics or advertising tags. A conventional form POST can still display a confirmation on the Google-hosted result page if JavaScript is disabled. An HTTP GET never changes preferences. For the website, successful repeated submissions return the same confirmation.

The public write accepts only an unsubscribe request. Reading suppression state or issuing links requires a trusted caller with the shared key. Public form submissions are validated and have a honeypot plus a best-effort script-wide rate limit. Google Apps Script quotas still apply. A script-wide lock covers the duplicate check and write. All writers should use this script project. The Sheets API uses `RAW` so values are stored as strings. Escape formula-like cells separately when exporting to CSV.

### Generate a personalised link

Keep the shared key in the trusted tool's environment. If working locally, keep it in the ignored `.env` file. The CLI uses the deployed production URL by default and accepts an explicit `UNSUBSCRIBE_SCRIPT_URL` override.

```sh
node --env-file=.env --experimental-strip-types scripts/create-unsubscribe-link.mjs
```

Enter the recipient address at the prompt. Treat the returned link as recipient-specific. The equivalent API is `createSheetsSuppressionStore(url, secret).createLink(email)`. It registers an unpredictable token with the authenticated Apps Script endpoint before returning the link. Apps Script stores a hash of the token, the address and the expiry privately. Links expire after one year. Expired registrations are removed as new links are created. This store supports up to 1,000 active links. Plan a larger token store before issuing campaigns beyond that size.

The default `#token=…` fragment keeps the token out of the initial HTTP request. The CLI's `--query` option is available where required, with the trade-off that query tokens may appear in initial hosting logs. Disable click tracking and link rewriting for unsubscribe URLs. The page removes the token from the address before making a read-only prefill POST. Invalid, expired and unavailable links leave manual entry available. A separate successful submission is required to unsubscribe.

### Check suppression before any future campaign

Use `createSheetsSuppressionStore(url, secret).isSuppressed(email)` from [sheets.ts](src/server/unsubscribe/sheets.ts) in a trusted server process. Check every normalised address immediately before sending, including retries. Skip a suppressed address. If the store throws, returns unexpected data or cannot be reached, hold the send and retry the check when the register is healthy. Never rely on an earlier export, eligibility result or absence from a mailing list as permission to send. For example

```ts
async function passesSuppressionCheck(email: string): Promise<boolean> {
  try {
    return !(await store.isSuppressed(email));
  } catch {
    return false;
  }
}
```

The register check is independent of any other campaign consent or eligibility checks. Only server-side workflows with the shared secret can check the register. Keep the sheet private, retain the records needed to honour opt-outs, and use the same writer for any future intake. The ICO explains [how suppression supports direct marketing preferences](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/direct-marketing-guidance/respect-peoples-preferences/).
