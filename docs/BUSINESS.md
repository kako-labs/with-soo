# with soo — Business model

Free to take part, paid to be closer to Soo. Fans try Soo's everyday challenges and share their photos for free. Core fans pay for **Soo's Circle**, which puts their photos in front of Soo and gives them a members-only lounge. Revenue is the membership, and the free participation is what fills the funnel and feeds Soo's next videos.

Every number below is either measured (marked as such) or a stated assumption. The price is a test price; nothing here has been validated with paying fans yet. The research behind it is in [Audience research](AUDIENCE.md).

## What people pay for

| | Free | Soo's Circle, $3.99/month (test price) |
|---|---|---|
| Today's challenge, steps and prep list | ✓ | ✓ |
| Share a photo and a line, choose who sees it | ✓ | ✓ |
| The shared photo wall, likes | ✓ | ✓ |
| A personal map of every attempt | ✓ | ✓ |
| Send photos straight to Soo, as many as you like. She sends a note to the ones that speak to her | | ✓ |
| Members-only lounge, with Soo's question pinned | | ✓ |
| Vote on the next challenge | | ✓ |

The paid benefit is access to Soo, not a promised reply. The app says so plainly ("She sends a note to the ones that speak to her"), so Soo never owes a quota and the membership never turns into a queue she has to clear. Membership runs on Stripe checkout and Stripe's billing portal: fans can join and leave by themselves, and payment events update membership automatically. It is live in test mode today.

## The four questions judges ask

**1. Will anyone pay?** Fans already pay creators for closeness: YouTube channel memberships and Patreon both exist for this. Soo's audience already sends her their stories unprompted and she already asks for them (see [Audience research](AUDIENCE.md#what-she-says)). What has not been shown is that her fans will pay for this particular form. The pilot measures exactly that: the share of active fans who join, and retention after a member receives a note.

**2. Why Soo's followers?** Soo's message is small steps for yourself, and her content is her own day: a meal, the gym, a walk with her husband. That turns directly into challenges anyone can do at home, in a small version. Her fans watch her for companionship as much as for recipes, so a place to "do it together" fits them better than another recipe archive.

**3. How is it different?** See [Alternatives](#alternatives). In short: every other option either lets fans watch Soo or lets them message her. with soo centres the fan's own attempt at the same thing Soo did, keeps the history of those attempts, and sends the best of them back into Soo's videos with permission.

**4. Can it grow?** The challenges come from what Soo already does and posts, so the product does not depend on her filming anything new. Each challenge can be featured in a review video, and that video brings new viewers to the next challenge. See [Growth loop](#growth-loop).

## Revenue

| Stream | Status | Role |
|---|---|---|
| Circle membership | Built (Stripe test mode) | Main revenue |
| Shop links in prep lists | Placeholder links only, no affiliate agreement yet | Small extra revenue; also answers "where do I buy this?" |
| Features in Soo's YouTube videos | Consent checkbox built | Not sold. Fans' permitted photos give Soo material for her videos, which earn ad revenue for her and bring in new fans |

Possible later, not built: an annual plan, and challenges Soo builds with a brand or around her own products. Featuring in a video is deliberately not a paid perk: Soo chooses by fit, and any fan who gave permission can be chosen.

## Unit economics

Per member per month at the test price, with Stripe's published US rates (2.9% + 30¢ per card charge, plus 0.7% for Stripe Billing on pay-as-you-go):

| | Amount |
|---|---|
| Price | $3.99 |
| Card processing (2.9% + $0.30) | −$0.42 |
| Stripe Billing (0.7%) | −$0.03 |
| **After payment fees** | **$3.54** (89%) |
| International cards (+1.5%) | a further −$0.06 |

For comparison, a $3.99 YouTube channel membership pays the creator 70%, or $2.79. Selling on the web rather than through in-app purchases also avoids app-store commissions. At this price, the fixed 30¢ is the largest fee, which is why an annual plan is worth testing later.

The payment provider sits behind an interface (`src/server/payments/`), so Stripe can be replaced by the payment service Extriver provides after the hackathon without changing the app.

## Costs

**Infrastructure (measured on our own deployment, plus Netlify's published prices).** with soo runs entirely on Netlify, which bills in credits. On a paid plan, extra credits cost $5 per 500, or $0.01 a credit.

| Item | Rate | Our numbers |
|---|---|---|
| Production deploy | 15 credits | 7 deploys on launch day: 105 credits |
| Database compute | 10 credits per compute-unit hour; sleeps after 5 idle minutes | Launch day QA and deploys: 1.9 hours. Always awake at 1 compute unit: 720 hours, 7,200 credits, about $72 a month |
| Bandwidth | 20 credits per GB | Photos are shrunk in the browser to a 1280 px JPEG before upload |
| Requests | 2 credits per 10,000 | Load test: 10,762 requests in 2 minutes |

So the fixed cost of running the service with an always-on database and a paid plan is roughly **$80–100 a month**. Variable cost per active user is small. Assuming 20 visits a month, 3 MB of photos and 50 requests per visit, it is about 2¢. The fixed cost is covered by about **30 members**.

**Creator time.** This is the cost that matters most, and the design limits it:

- Soo answers only what she wants to answer. There is no reply quota to fall behind on.
- The studio Inbox shows one photo at a time as a card stack, with the note box next to it and a switch to the fan's previous try. Sending a note brings up the next photo, and swiping one away skips it.
- Challenges reuse what she already did that day. Publishing one is a form in the studio, not a shoot.

We have not measured minutes per note. For planning only: if a note took 3 minutes, 100 notes a month would be 5 hours of Soo's time.

**Not modelled yet:** support and refunds, moderation of the lounge and photo wall, taxes, and how the partnership contract splits revenue between Soo, Extriver and the team. The hackathon terms give the team 20% of contracted net revenue for 24 months after launch. How net revenue is defined is not known yet.

## Scenarios

To show the shape of the model, not a forecast. Assumptions: the test price; US cards; five free active fans for every member, all costing infrastructure; a fixed cost of $100. Creator time, support and the revenue split are not included.

| Members | Revenue | Payment fees | Infrastructure | Left after these |
|---|---|---|---|---|
| 100 | $399 | $44 | $112 | $243 |
| 1,000 | $3,990 | $444 | $220 | $3,326 |
| 5,000 | $19,950 | $2,218 | $700 | $17,032 |

The infrastructure line grows slowly because photos are small and served from a CDN. What grows with members is the number of photos in Soo's inbox, which is why replies are optional.

## Growth loop

```mermaid
flowchart LR
  A[Soo posts something<br/>she did today] --> B[Fans open the challenge<br/>from the link]
  B --> C[They try it and share<br/>a photo, free]
  C --> D[Circle members send<br/>theirs to Soo]
  D --> E[Soo answers some,<br/>features permitted photos<br/>in a review video]
  E --> A
```

- **Acquisition** costs nothing beyond Soo's own posts. Each post links to the matching challenge.
- **Activation** is a first photo. A small version always counts, so the bar is low.
- **Retention** comes from the personal map, retries of the same challenge, new challenges, and notes from Soo.
- **Conversion** happens where the free experience ends: the "Want to send this to Soo? That's a Circle benefit." prompt when a fan shares a photo.
- **Referral** happens when Soo features fans' photos in a video, which shows new viewers what taking part looks like.

## Alternatives

| Alternative | What fans get there | What it lacks for this audience |
|---|---|---|
| YouTube comments, Instagram hashtags | Free, Soo sometimes reads them | Attempts are scattered and disappear; no history and no reply loop |
| YouTube channel memberships | Badges, emoji, members-only posts (creator keeps 70%) | Fans watch more Soo, but their own attempts have no place |
| Patreon | Paywalled posts and community (10% platform fee for new creators, plus processing) | Built around Soo's content, not fans' attempts |
| Cameo | A paid personal video, priced per request | One-off and expensive; not connected to something done together |
| Habit and challenge apps | Streaks and reminders | Generic, and built on streaks and pressure, which run against Soo's "small steps" message |

with soo does not claim a feature no one else has. Its difference is the combination: the challenge is what Soo did today, the fan's own attempt is the centre of the product, the history of attempts is kept, and the loop closes in Soo's own videos.

## Risks and how we handle them

| Risk | Response |
|---|---|
| Members expect a reply and do not get one | The copy never promises a reply. Track the share of members who received a note and churn among those who did not, and adjust (for example, a monthly note to every member) if churn is high |
| Watchers do not become doers | Small versions, no streaks, Just me by default. Measure the first-photo rate from each post |
| Soo's time does not scale | No quota, a fast inbox, challenges from her own day. Measure minutes per note before promising more |
| Public spaces need moderation | Photos are private by default and the lounge is for paying members only. Reporting and moderation tools are not built yet and come before launch |
| A launch spike from Soo's post | Netlify scales functions automatically and serves photos from the CDN, and every write is rate-limited. See [Operations](OPERATIONS.md) |
| Contract terms are unknown | The model above stops before the revenue split. Confirm the net-revenue definition and Soo's promotion commitments before launch |

## What is real today

- **Live:** the whole product loop, Google sign-in, Stripe checkout, the billing portal and payment webhooks (test mode), the studio and the challenge editor.
- **Sample:** the community of fans on the wall, the lounge conversation, and the business numbers in the demo studio (marked **Sample** in the app).
- **Placeholder:** the price ($3.99 is a test price) and the shop links (no affiliate agreement).

Sources for fees and prices: [Stripe pricing](https://stripe.com/pricing), [Stripe Billing pricing](https://stripe.com/billing/pricing), [YouTube channel memberships revenue share](https://support.google.com/youtube/answer/7491256), [Patreon creator fees](https://support.patreon.com/hc/en-us/articles/11111747095181-Creator-fees), [Netlify pricing](https://www.netlify.com/pricing/), [buying Netlify credits](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/buy-add-on-credits/), and the [hackathon terms](https://extriver.com/event1).
