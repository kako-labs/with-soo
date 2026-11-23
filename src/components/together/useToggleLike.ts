"use client";

// 시안 toggleLike(): state.likes 에 넣고 빼기. 좋아요를 누른 경우에만 토스트.
import { useCallback } from "react";
import { usePreview } from "@/lib/preview-state";
import { useOverlay } from "@/components/ui/Overlay";

export function useToggleLike() {
  const { state, like } = usePreview();
  const { toast } = useOverlay();
  return useCallback(
    (id: string) => {
      const liked = !state.likes.includes(id);
      void like(id);
      if (liked) toast("A little love, sent.");
    },
    [state.likes, like, toast],
  );
}
