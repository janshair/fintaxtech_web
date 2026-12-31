---
title: 'In-App Purchases or a Web Checkout? How to Take Payments Through Your App'
seoTitle: 'In-App Purchases or Web Checkout? Taking App Payments'
description: 'Should your app use in-app purchases or a web checkout? See what Apple and Google require, how the two compare and what to decide before the build.'
summary: 'It depends on what you sell. Digital content, subscriptions and features unlocked inside the app generally have to use the app store''s in-app purchase system. Physical goods and services used outside the app can usually take payment by card or another provider. Check the current Apple and Google rules before you design the flow.'
slug: in-app-purchases-or-web-checkout
pubDate: 2026-12-31
author: FinTaxTech Ltd.
category: Mobile App Development
tags: [App payments, In-app purchases, App store rules]
featuredImage: ../../assets/blog/in-app-purchases-or-web-checkout/in-app-purchases-or-web-checkout-hero.jpg
imageAlt: Hands holding a smartphone with a payment app next to a card payment terminal.
faqs:
  - question: 'Do I have to use Apple in-app purchase for everything I sell in my app?'
    answer: 'No. Apple''s guidelines point digital content, subscriptions and unlocked features towards in-app purchase, but physical goods and services consumed outside the app can use other methods, such as Apple Pay or a card. Which rule applies depends on what exactly is being sold, so check the current guidelines.'
  - question: 'Can my app link to my website to take payment instead?'
    answer: 'It depends on the store, the country and what you sell. Apple''s published guidelines currently say that, outside the United States storefront, apps may not include buttons or links that direct customers to other ways of buying. Rules can change, so check the latest wording on Apple and Google''s own pages.'
  - question: 'Do I pay the app store a fee on every sale?'
    answer: 'Where in-app purchase is used for digital items, the store takes a commission. Physical goods and services paid for by other methods are generally outside it. Rates and programmes change, so check Apple''s and Google''s official pages for current figures rather than relying on a quoted percentage.'
  - question: 'What should I sell through the app if I run a shop or booking business?'
    answer: 'Orders for physical goods and bookings for services delivered in person are normally paid for with card, wallet or a payment provider rather than store in-app purchase. If you also sell digital extras, such as a premium membership unlocked in the app, those may be treated differently.'
  - question: 'Will the app store approve my payment setup?'
    answer: 'Nobody can guarantee approval. Reviewers apply the guidelines to each app, and a payment flow that does not match what you sell is a common reason for a rejection. Describing the flow clearly in your review notes and following the current rules gives the best chance.'
draft: false
cta: general
---

Taking money is the point of many business apps, and it is also where plans most often collide with app store rules. A customer pays for a haircut, a monthly plan or a premium feature, and the right payment route is different for each one.

Choosing between the app store's own payment system and a payment page on your website is not only a technical choice. It affects what customers see, what you keep from each sale and how easily the app passes review. This article sets out the options and the questions to settle before development starts.

## What is the difference between in-app purchase and a web checkout?

**In-app purchase** uses the app store's own system. The customer confirms with the same Apple or Google account they already use, and the store handles the payment and takes a commission.

**Web checkout** means the customer pays through a payment provider you choose. That can be a payment form inside the app, a wallet such as Apple Pay or Google Pay, or a page on your website.

The two are not always alternatives. Which one is allowed, and sometimes required, depends mostly on what is being bought.

## What do Apple and Google require?

The stores draw the line between digital items and things used outside the app. This is a summary of the published rules at the time of writing, so read the originals before you plan:

- **Apple:** [Guideline 3.1.1](https://developer.apple.com/app-store/review/guidelines/) says that unlocking features or functionality inside the app, such as subscriptions, premium content or a full version, must use in-app purchase. Guideline 3.1.3(e) says that physical goods and services consumed outside the app must use other methods, such as Apple Pay or a card.
- **Google:** the [Google Play Payments policy](https://support.google.com/googleplay/android-developer/answer/10281818) requires Play's billing system for digital items, subscriptions and app features. Physical goods and services, such as groceries, food delivery or transport, are exempt from it.

Both stores are cautious about apps that point customers to a different way of paying for digital items. Apple's guidelines currently say that, in storefronts other than the United States, apps may not include buttons, external links or other calls to action that direct customers to purchasing methods other than in-app purchase. Google's policy also limits this inside the app, with exceptions in certain regions and programmes.

### What is changing in the UK?

In October 2025 the Competition and Markets Authority designated Apple and Google with strategic market status for their mobile platforms. Part of its work looks at whether developers should be allowed to steer customers to other ways of paying. We could not confirm the final position on an official CMA page on the day of writing, so treat the UK picture as one that may change. The [CMA's website](https://www.gov.uk/government/organisations/competition-and-markets-authority) is the place to check.

This is not legal advice. If payments are central to your business model, take professional advice and confirm the current rules before you commit.

## How do the two options compare?

| | In-app purchase | Web or card checkout |
| --- | --- | --- |
| Typical use | Subscriptions, premium features, digital content | Physical goods, bookings, services used outside the app |
| Customer experience | Familiar store sign-in, one tap | Card, wallet or a payment page |
| Store commission | Normally applies | Generally not for items the store allows this for |
| Refunds | Often handled through the store's process | Handled by you and your payment provider |
| Customer records | Held in part by the store | Held by you |
| Review risk | Low if used for digital items | Higher if the item is digital and the rules require in-app purchase |

Check the current fee schedule on the official Apple and Google pages. We have not quoted figures here because programmes and rates change.

## Which one suits what you sell?

Work through the products you actually offer, one at a time.

### Digital items used inside the app

A premium tier, an unlocked feature, a subscription to content in the app: these normally point to in-app purchase. If you also want customers to be able to buy on your website, take care over how the app refers to it, because of the linking rules above.

### Physical goods and services

A shop's orders, a restaurant booking, a deposit for a service delivered in person: these are usually paid for by card or wallet. This is the route many local businesses use, and it keeps the customer's payment relationship with you.

### A mix of both

Some apps sell a physical product and also a digital extra, such as a coaching plan or a members' area. In that case treat each item separately, and be ready to explain the split to the reviewer. Google's policy notes that where an app sells both, the treatment depends on whether an item is mainly digital.

### Membership or subscription for a real-world service

A gym membership or a class pass is a good example of something that needs care. The store rules look at what the customer is receiving, so describe it accurately in your review notes and check the current wording.

## What does the customer experience?

Customers notice friction at payment more than anywhere else.

- **In-app purchase:** the customer is already signed in with their store account, and cancelling a subscription happens in the store's settings. That is convenient, although it means they may not think of cancelling with you.
- **Web or card checkout:** the customer may have to type details, although wallets reduce this. You control the receipts, the wording and the follow-up, and you can offer the payment options your audience prefers.

If the app asks people to sign in before they pay, read [our guide to user accounts in apps](https://fintaxtech.co.uk/blog/do-you-need-user-accounts-in-your-app/) so the two decisions fit together.

## What about refunds, records and support?

Payments create obligations that continue after the sale. Decide these early:

- **Refunds:** who decides, and where does the customer ask? With in-app purchase the store is often involved. With your own checkout it is you and your payment provider.
- **Receipts and accounting:** where will you see each sale, and how does it reach your accounts?
- **Support:** which email address or form handles "I was charged twice"?
- **Customer data:** which payment and personal details do you hold, and what does your privacy notice say about them?

Whichever route you choose, someone has to look after it once the app is live, as covered in [what happens after your app launches](https://fintaxtech.co.uk/blog/mobile-app-maintenance-after-launch/).

## How should you decide?

Start with the product, not the technology.

1. List everything a customer can pay for in the app.
2. Mark each item as digital and used in the app, or physical or used outside it.
3. Read the current Apple and Google rules for each group.
4. Choose the payment route per group, and note anything that is unclear.
5. Write down how refunds and records will work.
6. Plan the review notes you will give the stores.

Even with all of this done, approval cannot be guaranteed. Our [store submission checklist](https://fintaxtech.co.uk/blog/app-store-and-google-play-submission-checklist/) covers what to have ready.

If your sales are mostly bookings or orders, ask whether a [mobile-friendly website could do the job](https://fintaxtech.co.uk/blog/mobile-app-or-mobile-friendly-website/) instead, since that can sidestep the question for some businesses.

## Checklist before you decide

- [ ] I have listed every item customers can pay for
- [ ] Each item is marked as digital or physical and where it is used
- [ ] I have read the current Apple and Google rules for each group
- [ ] I know what the store commission means for my prices
- [ ] I have decided who handles refunds and complaints
- [ ] Payments will reach my accounts in a form my accountant can use
- [ ] I have a plain-English description of the payment flow for app review
- [ ] I have taken advice where the rules affect my business model

## Talk it through before you build

If you are planning an app that takes payments, we can help you map your products to a sensible payment flow, then design and build it as a new app. Clients own their store and payment provider accounts, and no store approval can be promised, but a clear plan makes review smoother.

**[Plan your app's payments with us →](/enquiry/?service=mobile-apps)**
