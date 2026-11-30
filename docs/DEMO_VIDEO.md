# with soo — Demo video script

A walkthrough of under 3 minutes, in English, for the hackathon submission. The rules ask for a public video on YouTube or Vimeo. The narration below is about 360 words, which fits 3 minutes at a calm pace.

**Video link:** (add after upload)

## Before recording

- **Use only the app's own screens.** Do not include clips of Soo's videos or any music you do not own: the rules forbid copyrighted video and music. The photos of Soo that appear inside the app are allowed.
- **Start a fresh demo** on <https://with-soo.netlify.app> (**Try the demo, no account needed**) just before recording, so the sandbox has its full 24 hours.
- **Fan app at phone width** (about 390 px; browser device mode is fine). **Soo's studio at desktop width.**
- **Have one photo ready** that you took yourself, ideally a bowl of rice or noodles, so the upload looks real.
- Record at 1080p. Keep the cursor still while you speak, and leave half a second of silence between shots for editing.
- Today shows the first open challenge, the comfort bowl, unless a newer one has been published. If it differs, change the 0:25 line to match.
- Close other tabs and turn off notifications. The Netlify badge in the bottom-right corner is expected.

## Script

| Time | Screen | Narration |
|---|---|---|
| 0:00–0:15 | Title card: "with soo", then the login page with Soo's photo | LOVE SOO tells her viewers not to expect to fly right away, and to start with small steps. Her fans answer with their own stories, in the comments. But a fan's own try gets lost there, and Soo never sees most of them. |
| 0:15–0:25 | Press **Try the demo, no account needed** | with soo gives those tries a home. Anyone can look around, no account needed. |
| 0:25–0:50 | **Today with Soo** → **How to make it** (scroll the prep list and steps) | Every challenge starts from something Soo did. Today, it's kimchi fried rice, from one of her videos. There are steps, a prep list with links for hard-to-find items, and a small version, because a small version counts, too. Not every challenge is cooking: there's a slow walk, or a note to your future self. |
| 0:50–1:20 | **Share my photo** → choose the photo → type "First try, a little too spicy" → **Who can see it?** → tick the YouTube review box → send to Soo → save | I take one photo and write a line about how it went. It's private by default. Sharing it with other fans, and letting Soo feature it in a YouTube video, are two separate choices. And because I'm in Soo's Circle, I can send it straight to her. |
| 1:20–1:35 | **Our little moments** (scroll the wall, filter by challenge) → **My story** (the map) | Everyone's versions of the same challenge meet on one wall. And every attempt I make builds up on my own map, retries included. |
| 1:35–2:00 | **Soo's studio (demo)** → **Overview** → **Inbox** → the photo just sent → type a short note → send | Now Soo's side. Her studio shows members, revenue and photos. These are sample numbers in the demo. Her inbox is a stack of cards. She answers the ones that speak to her, one at a time. There's no quota, so the membership never turns into a queue she has to clear. |
| 2:00–2:10 | Switch back to the fan app → **My story** → Soo's note on the map | Back in the fan app, Soo's note is waiting on my map. |
| 2:10–2:35 | **Soo's Circle** page, then a title card with the price and the unit economics | Taking part is free. Soo's Circle is three ninety-nine a month, a test price, for a direct line to Soo, a members-only lounge and a vote on what we try next. After Stripe's fees, that's about three fifty-four per member. A YouTube membership at the same price would pay Soo two seventy-nine. Running the whole service costs about a hundred dollars a month, which thirty members cover. |
| 2:35–2:55 | Title card with the architecture diagram from `docs/ARCHITECTURE.md` and three numbers: 134 tests, 71 requests per second, instant rollback | When Soo posts, everyone arrives at once. with soo runs on Netlify's CDN and serverless functions, which scale with traffic. Every change runs 134 automated tests, deploys automatically and is smoke-tested in production. Health checks, rate limits, instant rollback and scheduled backups keep it up. |
| 2:55–3:00 | End card: "with soo · with-soo.netlify.app" | with soo. Try what Soo did today. |

## Optional shots

If there is time left after editing, in this order:

1. **The lounge** (2–3 seconds): Soo's pinned question at the top of the members' chat.
2. **Stripe checkout** (3 seconds): on **Soo's Circle**, press **Leave Circle**, then join again to show the test-mode checkout. Card `4242 4242 4242 4242`, any future date, any CVC.
3. **Challenges** in the studio (3 seconds): the editor with the fan-card preview.

## After uploading

- Set the video to **Public**.
- **Title:** with soo · Try what LOVE SOO did today (Extriver Hack the Audience 2026).
- **Description:** the live link, a one-line summary, and the test card for checkout.
- Paste the link at the top of this file and into the submission form.
