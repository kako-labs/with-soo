"use client";

// Netlify shows a fixed "Powered by Netlify" badge in the bottom-right corner of public Free-plan
// projects, on top of the page. When it is present we mark <html data-nl-badge="on"> and the
// styles (additions.css) lift bottom navigation, footers and sheet actions above it.
import { useEffect } from "react";

export const hasNetlifyBadge = (doc: Pick<Document, "getElementById">): boolean => !!doc.getElementById("nl-badge-frame");

export function NetlifyBadgeSpace() {
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      root.dataset.nlBadge = hasNetlifyBadge(document) ? "on" : "off";
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);
  return null;
}
