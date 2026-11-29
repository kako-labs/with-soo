"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Flower } from "@/components/ui/Icon";

/** The infrastructure owner supplies the social sign-in handler here. */
export type SocialProvider = "google";
export type SocialSignIn = (provider: SocialProvider) => Promise<void>;

function GoogleMark() {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- official local Google brand asset
    <img src="/assets/google-g.png" width={20} height={20} alt="" className="login-google-mark" />
  );
}

/** Presentation only: no session, cookies, account creation or provider SDK. */
const NOTICES = {
  busy: "Too many demos were started from your network just now. Try again in a little while, or continue with Google.",
} as const;

export function SocialLogin({ onSignIn, notice: initialNotice }: { onSignIn?: SocialSignIn; notice?: keyof typeof NOTICES }) {
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  async function signIn() {
    if (pending) return;
    setNotice("");
    if (!onSignIn) {
      setNotice("Google sign-in isn’t available yet.");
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
      </header>
      <main id="main" className="login-main" tabIndex={-1}>
        <div className="login-photo" aria-hidden="true" />
        <section className="login-content" aria-labelledby="login-title">
          <div className="login-flower"><Flower /></div>
          <h1 id="login-title">Welcome to<br /><span>with soo.</span></h1>
          <p className="login-intro">Save your photos and share<br />your day with Soo.</p>
          <button className="login-social" onClick={() => void signIn()} disabled={pending} aria-busy={pending} aria-describedby="login-notice">
            <GoogleMark /><span>{pending ? "Opening Google…" : "Continue with Google"}</span>
          </button>
          <p className="login-account-note">Sign in or create an account with Google.</p>
          <p id="login-notice" className="login-notice" role="status" aria-live="polite">{notice || (initialNotice ? NOTICES[initialNotice] : "")}</p>
          <DemoStart />
        </section>
      </main>
    </div>
  );
}

/** Lets the first submit through and cancels the rest (a double click would start two demos). */
export function submitOnce(started: { current: boolean }, event: { preventDefault(): void }): boolean {
  if (started.current) {
    event.preventDefault();
    return false;
  }
  started.current = true;
  return true;
}

function DemoStart() {
  const started = useRef(false);
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    // Coming back with the browser's Back button restores this page as it was: allow a new start.
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) {
        started.current = false;
        setStarting(false);
      }
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  return (
    <form method="post" action="/api/demo" onSubmit={(event) => { if (submitOnce(started, event)) setStarting(true); }}>
      <button type="submit" className="login-explore" aria-busy={starting}>
        {starting ? "Starting the demo…" : <>Try the demo, no account needed <span aria-hidden="true">→</span></>}
      </button>
    </form>
  );
}
