"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { loadCreatorQueue, loadStudioChallenges, loadStudioStats } from "@/server/actions";
import { guarded } from "@/lib/session-guard";
import { createStudioResource } from "./studio-resource";

const queueResource = createStudioResource(() => guarded(loadCreatorQueue));
const challengesResource = createStudioResource(() => guarded(loadStudioChallenges));
const statsResource = createStudioResource(() => guarded(loadStudioStats));

function useStudioResource<T>(resource: ReturnType<typeof createStudioResource<T>>) {
  const pathname = usePathname();
  const snapshot = useSyncExternalStore(resource.subscribe, resource.getSnapshot, resource.getServerSnapshot);
  useEffect(() => resource.connect(window, pathname), [resource, pathname]);
  return { ...snapshot, refresh: resource.refresh, update: resource.update };
}

/** Overview에서 고른 사진·도전을 Inbox가 열 때 이어받는다 */
export const inboxFocus: { id?: string; challenge?: string | null; tab?: "waiting" | "sent" } = {};

function markSent(id: string, text: string) {
  queueResource.update((queue) => queue && { ...queue, replies: { ...queue.replies, [id]: text } });
  void queueResource.refresh();
}

export function useStudioQueue() {
  const { data: queue, pending, error, refresh } = useStudioResource(queueResource);
  return { queue, pending, error, refresh, markSent };
}

export function useStudioChallenges() {
  return useStudioResource(challengesResource);
}

export function useStudioStats() {
  return useStudioResource(statsResource);
}

/** 지금 시각. 미리 그리는 단계에서는 0, 화면에 붙은 뒤에 정한다 (Next 16 Cache Components) */
export function useNow(revision?: unknown): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const onFocus = () => setNow(Date.now());
    // Read the browser clock after hydration and each refresh.
    onFocus();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [revision]);
  return now;
}

const HOUR = 3_600_000;

/** 기다린 시간: 5h · 2d */
export function ageLabel(createdAt: number | undefined, now: number): string {
  if (!createdAt || !now) return "";
  const h = Math.max(0, Math.floor((now - createdAt) / HOUR));
  if (h < 1) return "now";
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}
