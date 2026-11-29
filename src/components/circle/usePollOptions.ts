"use client";

import { usePreview } from "@/lib/preview-state";

/** Options of the open "what next" poll, shaped like the original vote cards. */
export function usePollOptions(): { id: string; image: string; title: string }[] {
  const { state } = usePreview();
  return (state.poll?.options ?? []).map((o) => ({ id: o.id, image: o.image, title: o.label }));
}
