"use client";

import { useEffect, useSyncExternalStore } from "react";
import { SocialLogin } from "./SocialLogin";
import { completeIdentityCallback, signInWithGoogle } from "@/lib/identity-client";

/** Sign-in page wired to Netlify Identity (Google). Also finishes the Google return (#access_token=…). */
const noop = () => () => {};
const demoBusy = () => new URLSearchParams(window.location.search).get("demo") === "busy";

export function LoginScreen() {
  const busy = useSyncExternalStore(noop, demoBusy, () => false);
  useEffect(() => {
    void completeIdentityCallback().then((done) => {
      // Full reload so the server sees the new session cookie.
      if (done) window.location.replace("/");
    });
  }, []);
  return <SocialLogin onSignIn={async () => signInWithGoogle()} notice={busy ? "busy" : undefined} />;
}
