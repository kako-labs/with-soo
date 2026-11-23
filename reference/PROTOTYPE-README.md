# with soo — interactive HTML concept

## Mobile capture and sharing

The submission flow is now photo first: take a photo or choose from the library, confirm the image and optional story, then select visibility. It uses a separate `capture="environment"` image input to request a rear-camera photo, with a library alternative. Native behavior depends on the device/browser; see [MDN capture](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture). Desktop generally exposes a file picker. This is an HTML prototype, not an installed native app.

The mobile sheet fills the screen, keeps the main action at the bottom and accounts for safe-area insets. Today has a thumb-friendly challenge entry above the bottom navigation. Retaking/cancelling, removing, going back, closing/reopening and exploring Circle keep the current in-page photo and draft. Unfinished drafts are not durable across page reload or OS page eviction.

Saved photographs are normalized to a maximum 1280px JPEG preview at quality 0.78, so large-dimension phone photos can remain visible after reload. Originals are not backed up. Saving is guarded against double activation, and a storage-limit failure rolls back the new record without discarding the draft. Video persistence remains metadata-only. All saving is local; no actual server upload occurs.

Twenty-one focused browser checks passed, including injected camera-input photos, preview/cancellation/replacement, step navigation, sharing defaults, upgrade return, storage failure/retry, double activation, resize and reload persistence. Actual camera hardware, OS permission prompts/denial, shutter operation and return from a phone camera were **not tested**. iOS/Android, keyboard/safe-area and background-lifecycle testing remain necessary. The earlier full 31-flow app and map suites were not rerun for this form change. `mobile-compose.js` and `mobile-compose.css` are bundled into the portable HTML.

## My story opens the map first

The map contains horizontal panning only; vertical wheel/trackpad scrolling chains to the app page. A reported vertical-scroll trap was reproduced with native browser wheel input and fixed using `overscroll-behavior-x: contain; overscroll-behavior-y: auto`. Five targeted native-wheel checks passed across embedded/standalone and narrow layouts. A physical trackpad was not operated; the previous full suites were not rerun.

My story now starts with the participation photo map inside the app. **My map** is the default on direct entry, repeated My story navigation and return from another section. **Saved moments** retains local records, linked attempts, the connected-story preview and the journal. The old launch-card step is removed.

`build-map-component.mjs` generates the isolated `dist/map-component.js` from the standalone map source. `make-portable.mjs` runs this generator and embeds the component into the portable main HTML; the separate map file is also retained. Run the component generator after editing map source if serving `dist/` without rebuilding the portable files. The map still shows fictional December data and does not automatically import saved local attempts.

Ten focused browser checks passed for inline entry, photographs, exact-moment dialog/Escape, tab preservation, re-entry and mobile layout. Desktop and 390px mobile screenshots were visually inspected. The earlier 31-flow main suite and 21-check map suite were not rerun for this navigation change. Human review of the resulting screen remains necessary.

## Shared experience and creator workspace (November 21)

The main app now leads with Soo’s original kitchen-story reference alongside fictional fan attempts and a place for the user’s own shared attempt. A four-scene photo storyboard demonstrates the proposed cycle; it is not a rendered video. Three illustrated participation paths feed the same challenge: cook along, use existing ingredients, or make a smaller start. Estimates and instructions are illustrative.

Local submissions can connect to an earlier attempt through a parent selector. Private submissions stay out of the main shared-photo slot. My story can compare linked local attempts and show a text reply created in the role preview. The separate December map remains fictional and does not automatically import these local submissions.

Use **Creator preview** in the top bar for two workspaces: compare earlier/latest attempts and keep a local demo text response; or select separately permitted fan moments to build a photo-review storyboard and download Markdown review notes. Public-in-app and YouTube permissions are independent, and missing YouTube permission blocks selection. A saved sample episode draft links back to Olivia’s fictional story. No real content has been featured or published.

`dist/experience.js` and `dist/experience.css` extend the main app. `make-portable.mjs` bundles these into `with-soo.html`. All member allowances, activity dates, fan identities and replies are illustrative. The creator view is a role prototype, not an authenticated admin application. No camera recording, video editing/rendering, server delivery, real creator response, charge or YouTube upload is connected. Media rights and actual consent require verification before any real publication.

Validation: 31 browser checks passed for the integrated flow, including real local image selection, required fields, path and retry preservation through membership preview, private/public display, local creator-demo replies, independent YouTube permission, permitted-only storyboard and matching Markdown export. Photo-story playback was checked separately. Desktop and 390px mobile screens were visually inspected, with no page overflow in home, guide and creator workspace. Existing browser state was restored after QA. The separate map’s 21 checks and the previous main-app 23-check suite were not rerun. Human review of the new design and actual fan/creator testing remain necessary.

An English-language fan app concept for LOVE SOO. The central loop is visible on the first screen: something Soo does, your own attempt, and a personal response back. This is an independent hackathon prototype, not an official product or creator agreement.

Open `with-soo.html` for the portable version, or serve `dist/` with any static HTTP server. No dependencies or build are needed. Regenerate the portable file with `node make-portable.mjs` after changing `dist/`.

## Participation-map concept (November 21)

After the image-led revision, the user responded positively and requested a GitHub push. Earlier “pending review” notes below describe the earlier development stage. This feedback does not establish fan demand, retention effects or production readiness.

Before that push, the current image-led version passed the complete 21-check map browser flow once. Both JavaScript syntax checks and both portable-file/source consistency checks passed. The earlier nine focused visual checks were reused; the main app’s full 23 checks were not rerun.

Latest visual revision: in response to “more images, less text,” each attempt is now a larger rounded photo tile. Repeated on-map titles/dates and week subtitles are hidden; native hover titles, accessible names and the selected-attempt drawer retain the details. The note uses a paper illustration, and the attempt thread includes photo thumbnails. Nine focused browser checks passed, including photo non-overlap on desktop/mobile, loading, hover labels, exact-attempt selection, keyboard focus and filtering. Both screenshots were visually inspected. The earlier complete 21-check suite was not rerun for this revision. User visual approval is pending.

Open `participation-map.html` directly, or `dist/map.html` when serving the source. The existing app links to it from My story. Olivia’s fictional December has six activities, ten attempts and three illustrative creator notes. The first radial-card design received negative feedback on appearance and readability. The current design gives every attempt its own photo dot, arranges the month from left to right and separates three activity areas into rows. Solid lines connect retries of the same challenge. Selecting a dot opens a drawer for that exact attempt, its corresponding reply if any, and the other attempts in its thread. Details start closed. Category filters, a week slider, growth playback and map/list views explore this sample history. Mobile uses a horizontal map with readable text. The retry action previews where another attempt would connect; it does not create an entry.

Older challenges remain available after a new one opens. Weekly opening dates are illustrative, not an agreed schedule. Fictional submissions and replies are not real fan data or creator statements. Reference photos are reused across some sample attempts. This map does not read or alter browser submissions from the main app. Its visual design and effect on retention await user review and testing.

The redesigned map passed 21 browser checks covering distinct attempt dots and retry connections, derived counts, exact-attempt drawer selection, reply association, thread navigation, keyboard focus, category/list/date filtering, empty states, growth playback, keyboard slider, retry disclosure, portable assets, mobile scrolling/drawer size and navigation from the main app. Desktop, drawer and 390px mobile screenshots were visually inspected. The superseded map’s 19 checks and the main app’s complete 23 checks were not rerun; navigation from the main app was checked. User review of the new visual design and how clearly it communicates progress is still required.

## Explore

- **Today:** a shared everyday challenge, a small/full way to participate, preparation checklist, fan examples and a personal-reaction preview.
- **Our little moments:** first attempts, personal variations and retries; like and open sample stories.
- **My story:** your attempts, reaction-request status and a private reflection.
- **Soo’s Circle:** personal reactions, voting on the next activity and a monthly-table concept. Preview membership unlocks these without taking payment.

The upload flow keeps personal visibility and optional YouTube reuse as separate choices. Privacy starts with “Just me and Soo.” There is no streak to lose. Food, walking and reflection examples show that the idea extends beyond cooking.

## Prototype boundaries

All state is kept in this browser using localStorage. No account, server upload, payment, notifications, real creator response or live event is connected. Community stories, membership quantities and event times are illustrative. The reaction text is explicitly a sample, not a quote or recording from Soo. Small photo previews can be saved locally; larger photos/videos retain metadata only after reload. Reset the experience in Preview settings. Price and creator workload are intentionally unresolved.

`ASSETS.md` and `prepare-assets.mjs` identify the original YouTube thumbnails, reference photography and fonts. Images and fonts are bundled in the portable HTML; only the optional original YouTube playback needs network access.

## Validation

Browser checks cover the challenge, required-field validation, privacy defaults, membership activation with draft preservation, local submission and reaction request, sample reaction disclosure, journal, search, voting, feed filters, likes, responsive overflow and image loading. Desktop and mobile screenshots are manually inspected during development. This verifies a concept flow, not production services or creator availability. A person should still view the app and judge its look and feel.
