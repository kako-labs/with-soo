"use client";

// 담당: Together 담당. 상단바의 검색(⌘K)·알림·설정·소개 대화상자.
// 이름·반환 모양은 바꾸지 말 것 (AppShell이 쓴다).
import { useMemo } from "react";
import { useOverlay } from "@/components/ui/Overlay";

export function useGlobalDialogs() {
  const { toast } = useOverlay();
  return useMemo(
    () => ({
      openSearch: () => toast("Not ported yet: search"),
      openNotifications: () => toast("Not ported yet: notifications"),
      openSettings: () => toast("Not ported yet: settings"),
      openAbout: () => toast("Not ported yet: about"),
    }),
    [toast],
  );
}
