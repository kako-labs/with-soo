"use client";

import { useState } from "react";
import { usePreview } from "@/lib/preview-state";
import { useOverlay } from "@/components/ui/Overlay";

export function useToggleLike() {
  const { state, like } = usePreview();
  const { toast } = useOverlay();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const toggleLike = async (id: string) => {
    if (pending) return;
    setError("");
    setPending(true);
    const ok = await like(id);
    setPending(false);
    if (!ok) {
      const message = "Your like could not be saved. Please try again.";
      setError(message);
      toast(message);
    }
    else if (!state.likes.includes(id)) toast("A little love, sent.");
  };
  return { toggleLike, pending, error };
}
