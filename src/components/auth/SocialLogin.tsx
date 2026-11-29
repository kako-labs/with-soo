"use client";

import Link from "next/link";
import { useState } from "react";
import { Flower } from "@/components/ui/Icon";

/** The infrastructure owner supplies the social sign-in handler here. */
export type SocialProvider = "google";
export type SocialSignIn = (provider: SocialProvider) => Promise<void>;

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="login-google-mark">
      <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.89-1.74 2.98-4.3 2.98-7.36Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.51c-.9.6-2.05.97-3.38.97-2.6 0-4.81-1.76-5.6-4.12H3.05v2.59A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.4 13.93a6 6 0 0 1 0-3.86V7.48H3.05a10 10 0 0 0 0 9.04l3.35-2.59Z" />
      <path fill="#EA4335" d="M12 5.95c1.47 0 2.79.5 3.82 1.5l2.86-2.87A9.59 9.59 0 0 0 12 2a10 10 0 0 0-8.95 5.48l3.35 2.59A5.98 5.98 0 0 1 12 5.95Z" />
    </svg>
  );
}

/** Presentation only: no session, cookies, account creation or provider SDK. */
export function SocialLogin({ onSignIn }: { onSignIn?: SocialSignIn }) {
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  async function signIn() {
    if (pending) return;
    setNotice("");
    if (!onSignIn) {
      setNotice("Google sign-in is coming soon. You can keep exploring for now.");
      return;
    }
    setPending(true);
    try {
      await onSignIn("google");
    } catch {
      setNotice("We couldn’t open Google sign-in. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="login-page">
      <header className="login-header">
        <Link href="/" className="login-brand" aria-label="with soo home">
          <Flower /><span>with <b>soo.</b></span>
        </Link>
        <Link className="login-back" href="/">Back to exploring <span aria-hidden="true">↗</span></Link>
      </header>
      <main id="main" className="login-main" tabIndex={-1}>
        <div className="login-photo" aria-hidden="true">
          <div className="login-photo-caption">
            <span>A LITTLE MORE TOGETHER</span>
            <p>A little of her day.<br /><em>A little of yours.</em></p>
          </div>
        </div>
        <section className="login-content" aria-labelledby="login-title">
          <div className="login-flower"><Flower /></div>
          <p className="login-eyebrow">YOUR LITTLE CORNER</p>
          <h1 id="login-title">Make yourself<br /><em>at home.</em></h1>
          <p className="login-intro">Keep the little things you try.<br />Share a little of your day with Soo.</p>
          <button className="login-social" onClick={() => void signIn()} disabled={pending} aria-busy={pending} aria-describedby="login-notice">
            <GoogleMark /><span>{pending ? "Opening Google…" : "Continue with Google"}</span>
          </button>
          <p className="login-account-note">New here or coming back? Start in the same place.</p>
          <p id="login-notice" className="login-notice" role="status" aria-live="polite">{notice}</p>
          <div className="login-divider"><span>or take a little look first</span></div>
          <Link className="login-explore" href="/">Explore with soo <span aria-hidden="true">→</span></Link>
        </section>
      </main>
      <footer className="login-footer">Small things, worth keeping.</footer>
    </div>
  );
}
