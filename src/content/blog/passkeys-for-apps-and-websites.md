---
title: 'Passkeys: Should Your App or Website Let Customers Sign In Without a Password?'
seoTitle: 'Passkeys for Apps and Websites: Should You Add Them?'
description: 'Passkeys let customers sign in with a fingerprint, face or PIN instead of a password. Learn how they work and what to ask a developer before adding them.'
summary: 'A passkey lets someone sign in to your app or website by unlocking their phone or computer with a fingerprint, face scan or PIN, instead of typing a password. Each passkey only works on the genuine site, so it resists phishing. Most businesses add passkeys alongside existing sign-in methods rather than replacing them.'
slug: passkeys-for-apps-and-websites
pubDate: 2027-01-02
author: FinTaxTech Ltd.
category: Mobile App Development
tags: [passkeys, app sign-in, account security]
featuredImage: ../../assets/blog/passkeys-for-apps-and-websites/passkeys-for-apps-and-websites-hero.jpg
imageAlt: A hand unlocking a smartphone on a wooden counter next to a glass mug of tea.
faqs:
  - question: 'Are passkeys safer than passwords?'
    answer: 'Generally, yes. A password can be guessed, reused or typed into a fake site. A passkey is tied to the genuine site or app, and your server stores only a public key, so a breach gives attackers little they can reuse. No method is perfect, and device security still matters.'
  - question: 'What happens if a customer loses their phone?'
    answer: 'It depends on how the passkey was saved. Many are synced through the customer''s Apple or Google account, or a password manager, so they appear on a new device. Your app should still offer a recovery route, such as an email link, so nobody is locked out for good.'
  - question: 'Do passkeys work on older phones and browsers?'
    answer: 'Not everywhere. Support is broad on current devices, but older phones, older operating systems and some shared computers may not manage them. That is why passkeys are usually added beside existing sign-in methods, and why your developer should test the devices your customers actually use.'
  - question: 'Do I need to store biometric data to use passkeys?'
    answer: 'No. The fingerprint or face scan is checked on the customer''s own device and is not sent to you. Your server holds only a public key that cannot be used to sign in by itself. You should still explain this in plain words on your sign-in screen.'
  - question: 'Can a small business add passkeys without rebuilding its app?'
    answer: 'Often, yes, if the app already has a sensible account system. Passkeys can be added as another sign-in option. Whether that is straightforward depends on how your current login was built, so ask your developer to review it before quoting.'
draft: false
cta: general
---

Passwords are the weak point in many customer accounts. People reuse them, forget them, and type them into convincing fake pages. Every reset email and locked-out customer also lands on your support inbox.

Passkeys are the industry's answer, and they are now built into the phones and computers your customers already own. This guide explains what they are in plain words, what they change for you, and what to ask a developer before you add them.

## What is a passkey?

A passkey is a sign-in credential that replaces the password. Instead of typing something they remember, the customer confirms it is them by unlocking their device: a fingerprint, a face scan, a PIN or a pattern.

Behind the scenes, the device creates a matching pair of digital keys for your app or site. The private key stays on the customer's device. Your server keeps only the public key. When someone signs in, the device proves it holds the private key, and your server checks that proof. No password is sent anywhere.

The [FIDO Alliance](https://fidoalliance.org/passkeys/), the industry body behind the standard, describes passkeys as built on the FIDO2 standards and supported across all major operating systems and browsers. [Apple](https://support.apple.com/en-gb/102195) and [Google](https://developers.google.com/identity/passkeys) both publish their own explanations of how passkeys work on their devices.

## Why do passkeys stop most password phishing?

A passkey is bound to the real address of your site or app. If a customer lands on a lookalike page, their device has no matching passkey to offer, so there is nothing to hand over. With a password, the customer can be tricked into typing it into the fake page.

There is a second benefit. Because your server stores only public keys, a data breach on your side gives criminals little they can use to sign in as your customers. That is a very different position from a leaked list of passwords. If you want to see how to respond when a supplier is breached, read [what to do when a supplier has a data breach](https://fintaxtech.co.uk/blog/supplier-data-breach-what-to-do/).

Passkeys do not make an account invincible. Someone who can unlock the customer's phone, or who takes over their Apple or Google account, may still reach it. They reduce one big risk rather than removing every risk.

## What will customers actually see?

The experience is short. On a phone, it usually looks like this:

1. The customer taps "Sign in" and chooses their account.
2. The phone asks them to confirm with Face ID, a fingerprint or their screen lock.
3. They are in.

Creating a passkey is a one-off step, usually offered after a normal sign-in or when a new account is made. On a laptop, a customer can often approve the sign-in using a passkey on their nearby phone.

Passkeys can sync between a person's devices. Apple's passkeys sync through iCloud Keychain, and on Android and Chrome they can sync through Google Password Manager. Some third-party password managers also store them. Passkeys can also be tied to a single device, such as a hardware security key.

## Should you replace passwords or add passkeys alongside them?

For most small businesses, add passkeys alongside your existing sign-in, and do not remove anything on day one. Customers will arrive with different devices, habits and levels of comfort, and some will not be able to use a passkey at all.

| Approach | What it means | Fits when |
| --- | --- | --- |
| Passkeys only | No password option at all | A new app with a technical, up-to-date audience and strong recovery |
| Passkeys alongside existing sign-in | Customers choose; you encourage passkeys | Most businesses with an existing app or website |
| Stay as you are | No passkeys for now | Very few accounts, or a brand-new app still being planned |

Nudging people towards passkeys at a natural moment, such as just after they sign in, tends to work better than forcing a change. It is also worth planning how the [sign-up and login decisions in your app](https://fintaxtech.co.uk/blog/do-you-need-user-accounts-in-your-app/) fit together, because passkeys sit on top of an account system rather than replacing the need for one.

## What about customers who lose a device or cannot use passkeys?

This is the question that decides whether passkeys help or hurt your support inbox. Plan for three groups:

- **People who lose or replace a phone.** Synced passkeys usually move to the new device through the customer's own Apple or Google account. Device-bound ones do not, so the customer needs another way in.
- **People on older phones, older browsers or shared computers.** Some will simply not be able to create a passkey.
- **People who do not want to use one.** Some customers will prefer what they know.

For all three, keep a safe fallback, such as a one-time code or a link sent to a verified email address. Make sure the recovery route is not weaker than the passkey, or attackers will simply use the recovery route instead. How to design that balance is a decision for you and your developer, and it is worth writing down.

## What should you ask a developer before adding passkeys?

Use this short list when you brief a developer or ask for a quote:

- **Will passkeys sit alongside our current sign-in?** Ask for a clear answer, and for what happens to existing accounts.
- **How will account recovery work?** Ask them to describe the steps a locked-out customer goes through.
- **Which devices and browsers will you test?** Include older phones and the ones your customers really use.
- **How are customers told what is happening?** A line such as "your fingerprint stays on your device" reassures people.
- **Who holds the accounts and the sign-in service?** Clients should own their own accounts. Ask what third-party services are involved and who pays for them.
- **How will we measure whether it helps?** Fewer reset requests is a sensible thing to watch.

Testing matters more here than with most features, because a sign-in that fails on one phone model becomes a lost customer. Our guide to [testing an app or website before launch](https://fintaxtech.co.uk/blog/how-to-test-an-app-or-website-before-launch/) covers how to plan it. For wider protection of the tools your business connects, see [website and automation security checks](https://fintaxtech.co.uk/blog/website-and-automation-security-checks/).

Platform rules and device support change, so ask your developer to confirm the current Apple, Google and browser requirements at the time of the build. This article is general guidance, not security or legal advice.

## Is it worth it for a small business?

It depends on what an account protects. If customers store payment details, bookings, health-related notes or business records, a sign-in that is harder to steal is worth serious thought. If your app only saves a favourite list, a simple email sign-in may be plenty.

A fair way to decide is to ask three questions. How damaging would a hijacked account be? How many support requests do passwords cause today? And how comfortable are your customers with their phones? If the answers are "very", "many" and "comfortable", passkeys are probably worth adding.

## Passkey planning checklist

- [ ] We know what an account in our app or site protects, and how serious a break-in would be.
- [ ] We have decided to add passkeys alongside existing sign-in, or to wait.
- [ ] Account recovery is designed, written down and no weaker than the passkey.
- [ ] A fallback exists for older devices and customers who opt out.
- [ ] The devices and browsers to be tested are agreed.
- [ ] The sign-in screen explains in plain words what happens to fingerprints and face scans.
- [ ] We own the accounts and services behind sign-in, and know who pays for them.
- [ ] Someone will check support requests after launch to see whether they fall.

## Talk it through with us

If you are planning a new app, or a complete rebuild, and want sign-in designed sensibly from the start, we are happy to talk it through. We build new apps and rebuild existing ones; we do not repair other people's legacy code. Store approval can never be guaranteed, but we can help you prepare for it.

**[Tell us about your app →](/enquiry/?service=mobile-apps)**
