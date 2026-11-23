"use client";

// 담당: 올리기 담당. 다른 화면에서 이 훅을 불러 쓴다 — 이름·인자 모양은 바꾸지 말 것.
// 시안 openSubmit → withSooMobile.open (composeOpen).
import { useCallback } from "react";
import { useOverlay } from "@/components/ui/Overlay";
import { getChosenPath } from "@/components/challenge/chosenPath";
import { challenges, participationPaths } from "@/lib/mock/challenges";
import type { PathKind } from "@/lib/types";
import { ComposeBody, ComposeFooter } from "./ComposeForm";
import { getCompose, setCompose, STATUS_INITIAL, STATUS_KEEP, type ComposeStep } from "./store";

export function useOpenCompose() {
  const { openModal } = useOverlay();
  return useCallback(
    (opts?: { challengeId?: string; parentId?: string }) => {
      const s = getCompose();
      // 도전 id가 없으면 comfort. 단 Circle 안내에서 돌아오는 길이면 쓰던 도전을 이어서.
      const challengeId =
        opts?.challengeId && challenges[opts.challengeId]
          ? opts.challengeId
          : s.returning
            ? s.challengeId
            : "comfort";
      const c = challenges[challengeId];
      const chosen = challengeId === "comfort" ? getChosenPath() : undefined;
      const pathId: PathKind = chosen && participationPaths[chosen] ? chosen : "soo";
      const pathName = challengeId === "comfort" ? participationPaths[pathId].name : "Your own pace";
      const draft = {
        ...s.draft,
        title: s.draft.title || c.short,
        path: pathId,
        parentId: opts?.parentId ?? s.draft.parentId,
      };
      const step = (s.media ? Math.max(1, Math.min(3, s.step)) : 1) as ComposeStep;
      setCompose({
        challengeId,
        draft,
        step,
        ready: !!s.media?.type.startsWith("video"),
        busy: false,
        mediaError: false,
        error: "",
        captureStatus: s.media ? STATUS_KEEP : STATUS_INITIAL,
        review: { title: draft.title, note: draft.note },
        returning: false,
      });
      openModal({
        title: "Your little moment",
        body: <ComposeBody pathName={pathName} />,
        footer: <ComposeFooter />,
        className: "mobile-compose",
      });
    },
    [openModal],
  );
}
