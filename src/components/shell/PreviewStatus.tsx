"use client";

import { useState, type ReactNode } from "react";
import { usePreview } from "@/lib/preview-state";

export function PreviewStatus({ children }: { children: ReactNode }) {
  const { hydrated, loadError, refresh } = usePreview();
  const [retrying, setRetrying] = useState(false);
  async function retry() {
    setRetrying(true);
    try { await refresh(); }
    finally { setRetrying(false); }
  }
  return (
    <>
      {loadError ? (
        <div className="empty-state preview-status" role="alert">
          {loadError} {hydrated && "Showing your last loaded information."}{" "}
          <button className="text-button" disabled={retrying} onClick={retry}>{retrying ? "Loading…" : "Try again"}</button>
        </div>
      ) : !hydrated ? <p className="empty-state preview-status" role="status">Loading your moments…</p> : null}
      {hydrated ? children : null}
    </>
  );
}
