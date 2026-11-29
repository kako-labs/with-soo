# Social login UI handoff

The user's teammate clarified on 2026-11-29: build the login UI only; social login wiring (potentially through Netlify) and payment decisions belong to the teammate. The user accepted this split and asked to follow the supplied conversation. The earlier real-auth/billing implementation was stopped before product code was added; its dependency changes were reverted. No Better Auth/Stripe SDK is part of this change.

Add a responsive `/login` route in the existing lavender/cream style, a conventional Google social button, a shared entry for new/returning users, and a visible Sign in link in the fan header. Google is an implementer default based on the earlier conversation, not a provider mandated by the teammate. The infrastructure owner can add/change provider buttons.

`SocialLogin` accepts an optional `onSignIn(provider)` callback. The page itself does not call guessed endpoints, manipulate sessions, create users or claim login success. An unconnected button announces availability honestly. An injected callback gets a pending state and a retry message if it rejects. No new auth, payment, hosting dependencies, DB migrations or access gates. Existing demo navigation and SQLite/photos stay available.

Verify narrow mobile and desktop layout, keyboard navigation and the unconnected-button notice; run existing tests/lint/build before pushing. Real OAuth remains explicitly unimplemented and is the teammate's responsibility. Do not restore the canceled authentication/billing plan.

Follow-up clarification from the user: the teammate will connect Google login only. Subsequent mobile refinements use current official Google brand assets and local Google Sans, adaptive decorative photo height, landscape prioritization of the login action, and at least 48 CSS px touch heights. Evidence and references: `docs/verification/2026-11-29-mobile-login-audit.md`.
