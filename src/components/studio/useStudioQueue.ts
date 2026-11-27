"use client";

// 관리자 화면(Overview·Inbox)이 같이 쓰는 팬 기록 목록. 화면을 옮겨도 다시 받지 않게 모듈에 둔다.
import { useCallback, useEffect, useState } from "react";
import { loadCreatorQueue } from "@/server/actions";
import type { StudioRecord } from "@/lib/types";

export interface StudioQueue {
  records: StudioRecord[];
  replies: Record<string, string>;
}

let cache: StudioQueue | null = null;
const listeners = new Set<(q: StudioQueue) => void>();

function publish(q: StudioQueue) {
  cache = q;
  listeners.forEach((l) => l(q));
}

/** Overview에서 고른 사진·도전을 Inbox가 열 때 이어받는다 */
export const inboxFocus: { id?: string; challenge?: string; tab?: "waiting" | "sent" } = {};

export function useStudioQueue() {
  const [queue, setQueue] = useState<StudioQueue | null>(cache);

  useEffect(() => {
    listeners.add(setQueue);
    if (!cache) {
      loadCreatorQueue()
        .then(publish)
        .catch(() => publish({ records: [], replies: {} }));
    }
    return () => {
      listeners.delete(setQueue);
    };
  }, []);

  const markSent = useCallback((id: string, text: string) => {
    if (cache) publish({ ...cache, replies: { ...cache.replies, [id]: text } });
  }, []);

  return { queue, markSent };
}

/** 지금 시각. 미리 그리는 단계에서는 0, 화면에 붙은 뒤에 정한다 (Next 16 Cache Components) */
export function useNow(): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 화면에 붙은 뒤 한 번 정한다
    setNow(Date.now());
  }, []);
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

export function ageDays(createdAt: number | undefined, now: number): number {
  return createdAt && now ? (now - createdAt) / (24 * HOUR) : 0;
}
