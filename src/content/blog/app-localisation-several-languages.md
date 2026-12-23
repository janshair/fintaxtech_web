---
title: 'Planning an App for Several Languages and Countries: Localisation Explained'
seoTitle: 'App Localisation Explained: Planning for Several Markets'
description: 'Launching an app in several countries? Learn what localisation covers beyond translation and what to decide before the build, in plain English.'
summary: 'Localisation means adapting an app for each language and country, not only translating the words. It also covers dates, currency, text direction, store listings, legal pages and support. Deciding which markets you want before the build is much cheaper than retrofitting them afterwards, because the app has to be designed to accept new languages.'
slug: app-localisation-several-languages
pubDate: 2026-12-23
author: FinTaxTech Ltd.
category: Mobile App Development
tags: [App localisation, App planning, International apps]
featuredImage: ../../assets/blog/app-localisation-several-languages/app-localisation-several-languages-hero.jpg
imageAlt: Two young travellers with backpacks looking at their smartphones in a station.
faqs:
  - question: 'What is the difference between localisation and translation?'
    answer: 'Translation converts words from one language to another. Localisation adapts the whole experience for a place: wording, dates, currency, units, images, legal pages and store listings. A translated app can still feel wrong or confusing in a new country if the rest has not been adapted.'
  - question: 'Can I add more languages to my app after launch?'
    answer: 'Often yes, but only if the app was built to allow it. Text kept separate from the code makes new languages straightforward to add. Text written directly into screens has to be found and moved first, which takes extra work. Tell your developer about your plans before the build starts.'
  - question: 'Do I need a separate app for each country?'
    answer: 'Usually not. One app can support several languages and regions, and the store listing can be adapted for each country. Separate apps are occasionally chosen for legal, brand or business reasons, but they multiply the maintenance work, so it is worth confirming the reasons before deciding.'
  - question: 'Will the app store translate my listing automatically?'
    answer: 'No. Store listings are written by you, and each language or country version needs its own text and, ideally, its own screenshots. If you supply nothing for a language, people there see your default listing. Check the current options on the Apple and Google developer pages.'
  - question: 'Should I use machine translation for my app?'
    answer: 'It can be a useful first draft, but someone who reads the language well should review it, especially for buttons, error messages and anything legal. Short app phrases often lose their meaning without context, so give reviewers screenshots to work from.'
draft: false
cta: general
---

An app that works well in one country can feel awkward in another, even when every word has been translated. The date reads the wrong way round, the price has the wrong symbol, a button label is too long for its space, and the store listing is in a language nobody there speaks.

Planning for several markets is far easier at the start than after launch. This article explains what localisation covers, what to decide before development begins, and how to think about choosing a provider for the translation work.

## What does localisation actually mean for an app?

Localisation is the work of adapting an app so it feels natural to people in a particular language and place. Translation is one part of it. The rest is everything that sits around the words.

Two ideas are useful to know, because developers and translators use them:

- **Internationalisation.** Building the app so that it can support different languages and regions without redesigning it each time.
- **Localisation.** Producing the actual versions for each language and country, once the app is built to allow it.

Both Apple and Google publish guidance for developers on this. Apple's overview is on its [localization page](https://developer.apple.com/localization/), and Android's is in [Localize your app](https://developer.android.com/guide/topics/resources/localization).

The important point for you as the owner: internationalisation has to be planned into the build. It is much harder to add later.

## What changes besides the words?

People expect translation. The other changes are the ones that catch businesses out. The table below is a starting point for your own list.

| Area | What can differ between markets | Question to settle |
| --- | --- | --- |
| **Dates and times** | Order of day and month, 12 or 24 hour clock, first day of the week | Will the app follow each phone's regional settings? |
| **Currency and numbers** | Symbols, decimal separators, how prices are shown | Which currencies will you charge in, and who handles payments? |
| **Text length** | Some languages need much more space than English | Have the screens been designed with room to grow? |
| **Text direction** | Arabic and Hebrew read right to left, so layouts mirror | Is any right-to-left market planned? |
| **Names and addresses** | Different formats, postcodes and phone numbers | Do your forms accept real addresses from each country? |
| **Images and symbols** | Pictures, colours and gestures can mean different things | Does anything need to change for a market? |
| **Legal and privacy pages** | Different rules and different wording | Who confirms what applies in each country? |
| **Support** | Language, hours and contact routes | Who answers customers, and in which language? |

The World Wide Web Consortium explains the reasoning behind right-to-left text in its [guidance on text direction](https://www.w3.org/International/questions/qa-html-dir). The principle applies to apps as well as websites.

## Which countries and languages should come first?

Resist the urge to launch everywhere at once. Each extra language adds writing, review, testing and support, and every one of them needs maintaining when the app changes.

A sensible way to choose:

- **Start with evidence.** Where are your customers, or where do your enquiries come from today? Use real information from your business, not guesses.
- **Separate language from country.** English is used in many countries with different spellings, currencies and rules. Spanish in Spain and Spanish in Mexico are not identical either.
- **Pick a first wave and a possible second.** Build for the first, and make sure the design leaves room for the second.
- **Decide what "supported" means.** Is it the app only, or also the website, emails, notifications and customer support?

If you are still deciding the scope of a first release, our guide to [an MVP versus a full mobile app](https://fintaxtech.co.uk/blog/mvp-vs-full-mobile-app/) is a useful companion. One language done properly is often better than four done badly.

## What should you decide before the build?

These decisions shape the design and the quote, so they belong in the brief rather than being left until later.

### Which languages are in the first release?

Name them. "International" is not a requirement a developer can price. Our article on [why mobile app quotes vary](https://fintaxtech.co.uk/blog/why-mobile-app-quotes-vary/) explains how vague briefs lead to quotes that cannot be compared.

### Where does the text live and who edits it?

Ask that all wording is kept separate from the code, in a form translators can work with. Decide who approves changes, because once there are several languages every new button or message needs a version in each.

### How will new text be translated after launch?

An app changes over time. Each update that adds wording needs translating, or some people will see a mixture of languages. Agree a simple routine for this, and budget for it.

### What happens when a language is missing?

If a message has not been translated yet, the app needs a sensible fallback, usually a default language, rather than a blank space or an internal code.

### Does anything about your service change by country?

Prices, delivery, opening hours, regulated products, tax and age rules can all differ. If sign-in is involved, our article on [whether you need user accounts](https://fintaxtech.co.uk/blog/do-you-need-user-accounts-in-your-app/) covers decisions that matter more once you hold customer details from several countries.

## How do store listings work for different countries?

The app itself is only part of what people see. Each store listing is a page in its own right, and both stores let you provide different text for different languages. Apple explains how in [Localize app information](https://developer.apple.com/help/app-store-connect/manage-app-information/localize-app-information/) and Google in [Translate and localize your app](https://support.google.com/googleplay/android-developer/answer/9844778).

Plan to prepare, for each language you support:

- **The name, subtitle and description.** Written for that market, not copied word for word.
- **Screenshots.** Showing the app in that language if possible.
- **Keywords and search wording.** People in different countries search differently.
- **Privacy and support links.** Pointing to pages in a language the visitor can read.

Store requirements and the choice of languages change from time to time, so check the current pages before you submit. As with any release, app store approval can never be guaranteed, and our [submission checklist](https://fintaxtech.co.uk/blog/app-store-and-google-play-submission-checklist/) walks through what to prepare.

## Legal pages, privacy and support

Different countries can have different rules about privacy notices, terms, consumer rights and marketing. This article cannot tell you which apply to you, and it is not legal advice. Confirm what is required for each market with a suitably qualified adviser, and keep the decisions in writing.

Support is the part most often forgotten. If the app is in French but the only support email is answered in English, customers will notice. Decide the languages and hours you can realistically cover, and say so clearly in the app.

## How do you choose a provider for localisation work?

Many business owners search for exactly this: how to choose a provider when launching an app in several markets. There are really two kinds of work, and they are often done by different people.

- **Building the app to support several languages.** This is part of development, and should be in the brief and the quote.
- **Translating and reviewing the wording.** This can be done by a specialist translator, an agency, a trusted bilingual team member, or machine translation reviewed by a fluent reader.

Questions worth asking any provider:

- **Which languages and regions do you cover?** And are the reviewers native speakers of the one you need?
- **Can you work from our screens?** Words make more sense with context.
- **How do you handle updates?** Particularly small changes after launch.
- **How is quality checked?** Is there a review step before release?
- **How do you keep our terms consistent?** A short glossary helps.
- **Who owns the translations?** Confirm in writing that the agreed final wording passes to you.

If you also translate your website, the same brand voice questions apply. Our article on [translating your website without losing your brand voice](https://fintaxtech.co.uk/blog/translating-your-website-brand-voice/) covers them in more detail.

## Testing a multilingual app

Testing is where many problems show up. Ask how the app will be checked for:

- **Text that does not fit.** Long words cut off or overlapping.
- **Mixed languages.** A screen where part is translated and part is not.
- **Formats.** Dates, prices and numbers on phones set to each region.
- **Right-to-left layouts.** If relevant, on real devices.
- **The full journey.** Sign-up, payment, notifications and emails in each language.

## Localisation planning checklist

- [ ] I have listed the countries and languages for the first release, and a possible second.
- [ ] I know where my evidence for those markets comes from.
- [ ] The brief says the app must support several languages from the start.
- [ ] I have asked for wording to be kept separate from the code.
- [ ] I have decided how new text will be translated after launch.
- [ ] I have checked what changes by country: currency, tax, delivery, age rules.
- [ ] I have planned store listing text and screenshots for each language.
- [ ] I have asked an adviser to confirm legal and privacy requirements in writing.
- [ ] I know who will answer customer support in each language.
- [ ] I have agreed how the translations will be reviewed and tested.

## Talk it through before you build

If you are planning an app for more than one market and are unsure what to include in the brief, we are happy to talk it through. We build new apps and complete rebuilds for iOS and Android, and we can help you shape the requirements before development starts.

**[Discuss your app idea →](/enquiry/?service=mobile-apps)**
