# with soo — Demo video

**Watch:** <https://youtu.be/DHpnxmKUonA> (2:52, English)

The video tells the story in on-screen text over original music. There is no narration. Every app shot is a real recording of the live site, <https://with-soo.netlify.app>, made in a fresh demo sandbox: the fan app at phone width, Soo's studio at desktop width.

## Chapters

The same chapters are in the YouTube description.

| Time | Chapter | What you see |
|---|---|---|
| 0:00 | Why with soo | Soo's advice to her viewers: "Don't expect to fly right away. Start with small steps." Her fans answer with their own tries, but in the comments those tries get lost, and Soo never sees most of them. The fan messages shown here are illustrative and labelled so on screen. Then the title: "Try the little thing Soo did today. Share your version. Get a note back from Soo." |
| 0:18 | Today with Soo | **Try the demo** with no account. Today's challenge is kimchi fried rice from one of Soo's videos. Not every challenge is cooking: a walk with no rush, a note to your future self. Steps and a prep list with shop links, and a small version that counts, too. |
| 0:49 | Share my photo | One photo and a line about how it went ("First try, a little too spicy"). Private by default. Sharing with other fans and letting Soo feature it in a YouTube video are two separate choices. Circle members send it straight to Soo. |
| 1:08 | Our little moments | Everyone's version of the same challenge on one wall. Filter by challenge and send a little love. |
| 1:19 | My story | Every try builds up on a personal map. Retries are linked, and Soo's notes live there too. |
| 1:30 | Soo's studio and her note | Soo's side of the same sandbox: members, revenue and photos (sample numbers in the demo), then her inbox, a stack of cards with the photo just sent on top. She answers the ones that speak to her: no quota, no queue. Back in the fan app, her note is waiting on the map next to the photo. |
| 1:51 | Soo's Circle | A direct line to Soo: members send as many photos as they like. A members-only lounge, and a vote on what to try next. |
| 2:05 | Business model | Free to take part; Soo's Circle is $3.99 a month (test price, Stripe test mode). Per member per month after payment fees: $3.54 through Stripe, against $2.79 from a YouTube channel membership at the same price. About $100 a month runs the whole service, so 30 members cover it. Details: [Business model](BUSINESS.md). |
| 2:26 | Built for the moment Soo posts | "When Soo posts, everyone arrives at once." The architecture (Netlify CDN, serverless functions, Postgres, Blobs, Identity, Stripe, Sentry) and four numbers: 134 automated tests on every change, 71 requests per second in a load test with p95 484 ms, uptime checks every 5 minutes with an email for every new issue, and one-click rollback. Details: [Operations](OPERATIONS.md). |
| 2:42 | End card | "Try what Soo did today." with-soo.netlify.app. |

## How it was made

- **App footage.** A browser script (Playwright driving Chrome) starts a fresh demo on the live site and records every shot at 2× pixel density. It enters Soo's studio through the fan app's **Soo's studio (demo)** button, as a visitor would, and answers the photo it has just sent.
- **Editing and motion graphics.** [Remotion](https://www.remotion.dev/) (React), 1920×1080 at 30 fps.
- **Music and sound effects.** Synthesised in code for this video. No third-party music is used.
- **Content use.** No clips from Soo's videos. The only photo of Soo is the official thumbnail the app itself uses (see Credits in the [README](../README.md#credits-and-content-use)).

The video's source project (recording scripts, scenes and the music generator) is kept outside this repository.
