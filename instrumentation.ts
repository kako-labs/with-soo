// Server-side error monitoring (Sentry). Disabled when SENTRY_DSN is not set.
import * as Sentry from "@sentry/nextjs";

export function register() {
  if (!process.env.SENTRY_DSN) return;
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.CONTEXT ?? process.env.NODE_ENV,
    release: process.env.COMMIT_REF,
    tracesSampleRate: 0.1,
  });
}

export const onRequestError = Sentry.captureRequestError;
