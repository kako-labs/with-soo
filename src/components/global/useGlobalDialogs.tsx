"use client";

// 담당: Together 담당. 상단바의 검색(⌘K)·알림·설정·소개 대화상자.
// 이름·반환 모양은 바꾸지 말 것 (AppShell이 쓴다).
// 시안: app.js openSearch(), case 'notifications' / 'settings' / 'reset' / 'about'
import { useCallback, useMemo } from "react";
import { useOverlay } from "@/components/ui/Overlay";
import { SearchBody } from "./SearchBody";
import { NotificationsBody } from "./NotificationsBody";
import { SettingsBody } from "./SettingsBody";
import { AboutBody } from "./AboutBody";

export function useGlobalDialogs() {
  const { openModal } = useOverlay();

  const openSearch = useCallback(
    () => openModal({ title: "Find your next little thing", body: <SearchBody /> }),
    [openModal],
  );
  const openNotifications = useCallback(
    () => openModal({ title: "A little something for you", body: <NotificationsBody /> }),
    [openModal],
  );
  const openSettings = useCallback(
    () => openModal({ title: "Your little preview", body: <SettingsBody /> }),
    [openModal],
  );
  const openAbout = useCallback(
    () => openModal({ title: "A little about this concept", body: <AboutBody /> }),
    [openModal],
  );

  return useMemo(
    () => ({ openSearch, openNotifications, openSettings, openAbout }),
    [openSearch, openNotifications, openSettings, openAbout],
  );
}
