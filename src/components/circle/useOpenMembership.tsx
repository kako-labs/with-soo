"use client";

// 담당: Circle·Studio 담당. 다른 화면에서 이 훅을 불러 쓴다 — 이름·인자 모양은 바꾸지 말 것.
import { useCallback } from "react";
import { useOverlay } from "@/components/ui/Overlay";

export function useOpenMembership() {
  const { toast } = useOverlay();
  return useCallback((opts?: { returnTo?: "submit" }) => {
    void [opts];
    toast("Not ported yet: useOpenMembership");
  }, [toast]);
}
