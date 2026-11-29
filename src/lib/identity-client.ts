"use client";

// Browser side of Netlify Identity: Google sign-in, the OAuth return, and token refresh.
import { handleAuthCallback, hydrateSession, logout, oauthLogin, refreshSession } from "@netlify/identity";

export function signInWithGoogle(): void {
  oauthLogin("google");
}

/** Finishes an OAuth/confirmation return (#access_token=… in the URL). True when it did. */
export async function completeIdentityCallback(): Promise<boolean> {
  if (!/(access_token|confirmation_token|recovery_token|invite_token|error)=/.test(window.location.hash)) return false;
  const result = await handleAuthCallback().catch(() => null);
  return !!result;
}

export async function refreshIdentity(): Promise<void> {
  await refreshSession().catch(() => null);
}

/** Restores the browser session from the auth cookies and schedules automatic token refresh. */
export async function startIdentitySession(): Promise<void> {
  await hydrateSession().catch(() => null);
}

export async function signOut(): Promise<void> {
  await logout().catch(() => null);
}
