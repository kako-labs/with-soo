"use client";

// 상단바 알림 창. (11/23 정리: 검색·설정·소개 창은 뺐다)
import { useCallback } from "react";
import { useOverlay } from "@/components/ui/Overlay";
import { NotificationsBody } from "./NotificationsBody";

export function useOpenNotifications() {
  const { openModal } = useOverlay();
  return useCallback(() => openModal({ title: "Notes from Soo", body: <NotificationsBody /> }), [openModal]);
}
