"use client";

import { useEffect } from "react";
import { SocialLogin } from "./SocialLogin";
import { completeIdentityCallback, signInWithGoogle } from "@/lib/identity-client";

/** Sign-in page wired to Netlify Identity (Google). Also finishes the Google return (#access_token=…). */
export function LoginScreen() {
  useEffect(() => {
    void completeIdentityCallback().then((done) => {
      // Full reload so the server sees the new session cookie.
      if (done) window.location.replace("/");
    });
  }, []);
  return <SocialLogin onSignIn={async () => signInWithGoogle()} />;
}
