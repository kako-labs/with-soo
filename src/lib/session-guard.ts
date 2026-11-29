"use client";

// Client-side session handling shared by every screen: server calls and uploads that fail
// because the 1-hour Identity token ran out are retried once after refreshing it.
import { sessionStatus } from "@/server/actions";
import { refreshIdentity } from "@/lib/identity-client";
import { retryFetchOnce, withSessionRetry, type SessionControls } from "@/lib/session-retry";

const session: SessionControls = {
  refresh: refreshIdentity,
  isSignedIn: async () => (await sessionStatus()).signedIn,
  // Full reload so no stale signed-in state survives.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  signIn: () => window.location.assign("/login"),
};

/** Runs a server call; on failure while signed out, refreshes the session once and retries. */
export const guarded = <T,>(run: () => Promise<T>): Promise<T> => withSessionRetry(run, session);

/** fetch() that retries a 401 once after refreshing the Identity session. */
export const fetchWithSession = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> =>
  retryFetchOnce(() => fetch(input, init), refreshIdentity);
