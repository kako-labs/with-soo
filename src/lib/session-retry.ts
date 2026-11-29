// Netlify Identity tokens last an hour. When a server call fails we ask the server whether
// we are still signed in (production hides server error messages), refresh the Identity
// session once and retry; if that does not help, go to /login.
export interface SessionControls {
  /** Refreshes the Identity session (no-op when there is none). */
  refresh(): Promise<unknown>;
  /** Asks the server whether the current request is signed in. */
  isSignedIn(): Promise<boolean>;
  /** Sends the browser to the sign-in page. */
  signIn(): void;
}

export async function withSessionRetry<T>(run: () => Promise<T>, session: SessionControls): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (await session.isSignedIn().catch(() => true)) throw error;
    await session.refresh().catch(() => {});
    if (await session.isSignedIn().catch(() => false)) return run();
    session.signIn();
    throw error;
  }
}
