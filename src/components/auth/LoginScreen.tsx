"use client";

import { SocialLogin } from "./SocialLogin";
import { signInWithGoogle } from "@/lib/identity-client";

/** Sign-in page wired to Netlify Identity (Google). */
export function LoginScreen() {
  return <SocialLogin onSignIn={async () => signInWithGoogle()} />;
}
