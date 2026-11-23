"use client";

// 올리기(compose) 상태 저장소 — 시안의 전역 변수 draft / selectedMedia / composeStep / composeBusy / composeReady 자리.
// 모달 밖(모듈)에 두어서 Circle 안내 모달로 갔다 와도 사진·글이 그대로 남는다.

import { useSyncExternalStore } from "react";
import type { ChallengeId, PathKind, Visibility } from "@/lib/types";

export interface SelectedMedia {
  name: string;
  type: string;
  url: string;
  file?: File;
  source?: "camera" | "library";
  sample?: boolean;
}

export interface ComposeDraft {
  title: string;
  note: string;
  privacy: Visibility;
  youtube: boolean;
  request: boolean;
  path: PathKind;
  parentId: string;
}

export type ComposeStep = 1 | 2 | 3;

export interface ComposeState {
  challengeId: ChallengeId;
  draft: ComposeDraft;
  media: SelectedMedia | null;
  step: ComposeStep;
  /** 사진이 열렸는지 (시안 composeReady) */
  ready: boolean;
  /** 저장 중 (시안 composeBusy) */
  busy: boolean;
  mediaError: boolean;
  error: string;
  captureStatus: string;
  /** 단계가 바뀔 때만 갱신되는 작은 미리보기 (시안 composeRenderStep 시점의 값) */
  review: { title: string; note: string };
  /** Circle 안내에서 돌아올 때 같은 도전을 이어서 연다 */
  returning: boolean;
}

export const STATUS_INITIAL = "Camera not available? You can choose from your photo library.";
export const STATUS_KEEP = "Keep it, choose a different one, or take another photo.";

export const emptyDraft = (): ComposeDraft => ({
  title: "",
  note: "",
  privacy: "private",
  youtube: false,
  request: false,
  path: "soo",
  parentId: "",
});

let current: ComposeState = {
  challengeId: "comfort",
  draft: emptyDraft(),
  media: null,
  step: 1,
  ready: false,
  busy: false,
  mediaError: false,
  error: "",
  captureStatus: STATUS_INITIAL,
  review: { title: "", note: "" },
  returning: false,
};
const initial = current;

/** 설정의 「Reset sample experience」 — 쓰던 초안도 지운다 (시안 reset) */
export function resetCompose() {
  revokeMedia(current.media);
  current = { ...initial, draft: emptyDraft() };
  listeners.forEach((l) => l());
}
const listeners = new Set<() => void>();

export function getCompose(): ComposeState {
  return current;
}

export function setCompose(patch: Partial<ComposeState>) {
  current = { ...current, ...patch };
  listeners.forEach((l) => l());
}

export function setDraft(patch: Partial<ComposeDraft>) {
  setCompose({ draft: { ...current.draft, ...patch } });
}

/** 시안 composeRenderStep 의 미니 미리보기 갱신 */
export function snapReview() {
  setCompose({ review: { title: current.draft.title, note: current.draft.note } });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCompose(): ComposeState {
  return useSyncExternalStore(subscribe, getCompose, () => initial);
}

export function revokeMedia(media: SelectedMedia | null) {
  if (media?.url.startsWith("blob:")) URL.revokeObjectURL(media.url);
}

export function focusTitle() {
  // 패널이 다시 보인 뒤 포커스
  requestAnimationFrame(() => document.getElementById("moment-title")?.focus());
}

/** 시안 composeAdvance */
export function composeAdvance() {
  const s = current;
  if (s.busy) return;
  if (s.step === 1 && !s.ready) {
    setCompose({ error: "Take a photo or choose one from your library first." });
    return;
  }
  if (s.step === 2 && !s.draft.title.trim()) {
    setCompose({ error: "Give your moment a little name." });
    focusTitle();
    return;
  }
  setCompose({ error: "", step: Math.min(3, s.step + 1) as ComposeStep });
  snapReview();
}
