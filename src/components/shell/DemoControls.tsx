"use client";

// Demo-only controls: a slim banner while exploring a demo, and the switch between the
// fan app and Soo's studio inside the same demo sandbox.
import Link from "next/link";
import { useState } from "react";
import { usePreview } from "@/lib/preview-state";

export function DemoBanner() {
  const { state } = usePreview();
  const [leaving, setLeaving] = useState(false);
  if (state.viewer?.kind !== "guest") return null;
  async function exit() {
    setLeaving(true);
    await fetch("/api/demo", { method: "DELETE" }).catch(() => null);
    // Full reload: the session cookie changed, so every server read must start over.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }
  return (
    <div className="demo-banner" role="note">
      <span>You’re exploring a demo. Everything here disappears in 24 hours.</span>
      <button type="button" className="text-button" onClick={() => void exit()} disabled={leaving}>
        {leaving ? "Leaving…" : "Exit demo"}
      </button>
    </div>
  );
}

/** Link to the other side of the app: a demo switch for guests, a plain link for real creators. */
export function DemoSwitch({ to, children }: { to: "fan" | "creator"; children: React.ReactNode }) {
  const { state } = usePreview();
  if (state.viewer?.kind === "guest") {
    return (
      <form method="post" action="/api/demo/view" className="studio-switch-form">
        <input type="hidden" name="as" value={to} />
        <button type="submit" className="studio-switch">{children}</button>
      </form>
    );
  }
  if (to === "fan" || state.viewer?.role === "creator") {
    return <Link className="studio-switch" href={to === "fan" ? "/" : "/studio"}>{children}</Link>;
  }
  return null;
}
