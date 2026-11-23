"use client";

// 시안의 전역 변수 activeFilter — Today·Together 화면이 같은 필터를 공유하고,
// 화면을 옮겨도(새로고침 전까지) 유지된다. reset 때 'all'로 돌아간다.
import { useSyncExternalStore } from "react";
import type { PostKind } from "@/lib/types";

export type MomentFilter = "all" | PostKind;

let activeFilter: MomentFilter = "all";
const listeners = new Set<() => void>();

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function setActiveFilter(value: MomentFilter) {
  activeFilter = value;
  listeners.forEach((fn) => fn());
}

export function resetActiveFilter() {
  setActiveFilter("all");
}

export function useActiveFilter(): MomentFilter {
  return useSyncExternalStore(subscribe, () => activeFilter, () => "all");
}
