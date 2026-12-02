---
title: 'How to Test Your App or Website Before Launch: A Testing Strategy for Business Owners'
seoTitle: 'App and Website Testing Strategy: A Pre-Launch Guide'
description: 'A plain-English testing strategy for business owners: what your developer should test, how to run your own final check and what to agree before launch.'
summary: 'A testing strategy is a short written plan of what will be checked before launch, on which devices, by whom, and which problems would hold it up. Your developer tests features, devices, accessibility, speed and security. You then work through real tasks on a test version before accepting the work, and every later update is checked again.'
slug: how-to-test-an-app-or-website-before-launch
pubDate: 2026-12-02
author: FinTaxTech Ltd.
category: Mobile App Development
tags: [Software testing, User acceptance testing, App launch]
featuredImage: ../../assets/blog/how-to-test-an-app-or-website-before-launch/how-to-test-an-app-or-website-before-launch-hero.png
imageAlt: A smartphone and a browser window beside a clipboard of checkboxes, two of them ticked, with a magnifying glass over the phone screen
faqs:
  - question: 'How long should testing take before an app or website launches?'
    answer: 'There is no fixed figure worth quoting. It depends on how many screens and user journeys there are, how many devices you support, whether payments or accounts are involved and how quickly problems are fixed. Plan time for at least one full round of your own checks, fixes, and a second look at whatever was fixed.'
  - question: 'Do I need to hire a separate tester or QA company?'
    answer: 'Not always. For many small business projects, the developer tests as they build and the business owner runs the final acceptance check. An independent tester can be worth it for complex apps, apps that handle payments or sensitive data, or when no one in your team has time to test properly.'
  - question: 'Do automated tests replace testing by a person?'
    answer: 'No. Automated tests are good at repeatedly checking that things which worked before still work after a change. They are poor at noticing that a screen is confusing, a button is hard to reach or the wording is wrong. Most projects need both, in proportions agreed with the developer.'
  - question: 'What is regression testing?'
    answer: 'Regression testing means checking that a change has not broken something that already worked. Fixing one problem or adding a feature can affect another part of the app or site, so the most important user journeys are retested after every update, often with a mix of automated and manual checks.'
  - question: 'Who pays for bugs found after launch?'
    answer: 'It depends on your contract. Many agreements include a warranty period during which defects, meaning things that do not work as agreed, are fixed without extra charge. Improvements and new requests are usually priced separately. This is not legal advice, so confirm the warranty terms in writing before work begins.'
draft: false
cta: general
---

Most launch-day problems aren't caused by bad code. They're caused by something nobody thought to check: the booking form on an older iPhone, the confirmation email that lands in spam, or the checkout that works on office wifi but not on a train.

Testing is how you find those problems before your customers do. You don't need to be technical to take part, but you do need to know what to ask for and what your own role is. This guide explains it in plain terms, for both apps and websites.

## What does a testing strategy actually mean?

Developers often use the phrase "testing strategy", and it can sound like something only they need to worry about. For a business owner, it simply means a short written plan that answers five questions:

- **What:** Which features, pages and user journeys will be checked?
- **Where:** On which phones, tablets, browsers and screen sizes?
- **Who:** What will the developer test, and what will you test?
- **When:** At which points in the project, and how much time is set aside?
- **Ready:** Which kinds of problem would hold up launch, and which can wait?

The last question matters most. Without an agreed answer, every small issue becomes a debate about whether the project is finished.

![Four stages of testing: the developer tests while building, a test version goes onto real devices, the business owner runs an acceptance check, then the launch is monitored and every update is retested](../../assets/blog/how-to-test-an-app-or-website-before-launch/how-to-test-an-app-or-website-before-launch-stages.png)

## What should your developer test?

A good developer tests continuously while building, not just at the end. You don't need to know how each check is done, but it helps to know what should be covered so you can ask about it.

| Area | What it checks | What to ask for |
|---|---|---|
| Features | Each feature works as agreed in the scope | A list of the user journeys that will be tested |
| Devices and browsers | Screens display and respond properly on the devices your customers use | The list of devices, operating systems and browsers supported |
| Accessibility | People using larger text, screen readers or keyboards can complete key tasks | Which accessibility standard the work aims to meet |
| Speed | Screens and pages load and respond quickly on ordinary connections | Speed results for key pages or screens, tested on mobile data |
| Security and data | Personal data is protected and only the right people can see it | How sign-in, passwords and stored data are protected |
| Integrations | Payments, emails, maps and other services work end to end | Proof that each service was tested in its test mode |
| Regression | Changes have not broken what already worked | Which checks are repeated after each update, and whether any are automated |

Two of these areas have their own guides: our articles on [website accessibility basics](https://fintaxtech.co.uk/blog/website-accessibility-basics-for-business-owners/) and [what to ask for on speed](https://fintaxtech.co.uk/blog/website-speed-what-to-ask-for/) go into more detail.

### Test with realistic content

Designs often look perfect with short placeholder text and tidy sample photos. Real content is messier: long product names, unusual surnames, large photos taken on a phone. Ask for testing to use your real content, or something close to it, as early as possible.

### Test payments and emails without real money or real customers

Payment providers offer test modes, so a checkout can be tried end to end without charging anyone. Email and text messages should go only to your team during testing. Ask your developer to confirm that the test version can't send messages to real customers or take real payments.

## What is user acceptance testing, and what is your part?

User acceptance testing, often shortened to UAT, is the final check you carry out before you accept the work as finished. Your developer has tested that things work. You're checking that they work for your business and your customers.

The most useful way to do it is to work through real tasks rather than clicking around. For example (illustrative only):

- **A new customer:** Finds a service, books a time, pays and receives a confirmation.
- **A returning customer:** Signs in, changes a booking and updates their details.
- **A member of staff:** Sees the new booking, updates it and exports the day's list.

Write the tasks down before you start, and include the awkward cases too: a wrong password, a cancelled payment, a form submitted with something missing. Ask one or two people who weren't involved in the project to try the same tasks. They'll stumble over things you no longer notice.

### How to report a problem so it can be fixed

A report like "the booking page is broken" can take longer to investigate than to fix. A useful report includes:

- **Where:** The page or screen, and the device and browser or app version.
- **Steps:** Exactly what you did, in order.
- **Expected:** What you thought would happen.
- **Actual:** What happened instead, with a screenshot or screen recording.

Agree with your developer where reports go, whether that's a shared spreadsheet, a project tool or a single email thread. Scattered messages are how problems get lost.

## How do you get a test version onto real phones?

For websites, developers usually provide a staging site: a private copy at a separate address, often password-protected and hidden from search engines. Check that it's kept out of search results and that nothing on it reaches real customers.

For apps, both stores provide official ways to share test versions before release:

- **Apple:** [TestFlight](https://developer.apple.com/testflight/) lets you invite internal team members and external testers by email or public link. At the time of writing, Apple allows up to 10,000 external testers, and each test build expires after 90 days.
- **Google Play:** The Play Console offers [internal, closed and open testing](https://support.google.com/googleplay/android-developer/answer/9845334). Internal testing is limited to 100 testers and suits your own team.

Google also has a rule for newer personal developer accounts: at the time of writing, they must run a closed test with at least 12 testers opted in for 14 days before applying for production access. Check the [official requirement](https://support.google.com/googleplay/android-developer/answer/14151465) when planning your timetable, as these rules change. The rule is for personal accounts, not organisation accounts, which is one more reason to set up store accounts in your company's name. Our [app store submission checklist](https://fintaxtech.co.uk/blog/app-store-and-google-play-submission-checklist/) covers the rest of what to have ready.

## Which problems should hold up launch?

No app or website launches with zero known issues. The aim is to launch with no issues that matter. Agree three levels before testing starts, so every problem found can be sorted quickly:

| Level | Meaning | Example (illustrative) |
|---|---|---|
| Blocker | Stops a key task or risks data or money | Payments fail, or customers can see each other's details |
| Must fix before launch | Noticeable and damaging, but has a workaround | A form error message is confusing or missing |
| Can wait | Minor, cosmetic or a nice-to-have | Spacing is slightly uneven on one tablet size |

Be honest about which list each item belongs on. A new idea that came up during testing is usually a change request, not a defect, and is normally scoped and priced separately.

## What should you agree before the build starts?

- **Devices:** Which phones, operating system versions and browsers will be supported?
- **Responsibilities:** What will the developer test, and what is expected from you?
- **Time:** How much time is set aside for your acceptance check and for fixes?
- **Test data:** Will testing use real content, test payments and test accounts?
- **Reporting:** Where do you report problems, and how quickly are they acknowledged?
- **Launch criteria:** What counts as a blocker, and who makes the final decision to launch?
- **Warranty:** How long are defects fixed after launch, and what counts as a defect? This isn't legal advice, so confirm the terms in writing.

## Testing doesn't stop at launch

Every update, operating system release and change to a connected service is a chance for something that worked to stop working. That's why the key user journeys should be checked again after each release, often with a mix of automated and manual checks. Our guide to [what happens after an app launches](https://fintaxtech.co.uk/blog/mobile-app-maintenance-after-launch/) covers who usually looks after this.

## Your pre-launch testing checklist

- [ ] A written list of the user journeys that will be tested
- [ ] Supported devices, operating systems and browsers agreed
- [ ] Testing uses real content, test payments and test accounts
- [ ] The test version can't email, message or charge real customers
- [ ] A staging site hidden from search engines, or test builds shared through TestFlight and Google Play testing
- [ ] Your own acceptance tasks written down, including awkward cases
- [ ] At least one person outside the project has tried the key tasks
- [ ] One agreed place for reporting problems
- [ ] Blocker, must-fix and can-wait levels agreed before testing starts
- [ ] Every fix checked again before launch
- [ ] A plan for retesting after each update, and warranty terms confirmed in writing

## Planning an app or website?

Our project questionnaire asks about your users, devices and key tasks, which is exactly what a sensible testing plan is built on. It helps us propose a scope that includes testing from the start, not as an afterthought.

**[Describe your mobile app project →](/enquiry/?service=mobile-apps)**
