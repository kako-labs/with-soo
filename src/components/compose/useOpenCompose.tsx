"use client";

// 사진 올리기 창 열기. 다른 화면에서 불러 쓴다.
import { useCallback } from "react";
import { useOverlay } from "@/components/ui/Overlay";
import { challenges } from "@/lib/mock/challenges";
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
      const draft = { ...s.draft, parentId: opts?.parentId ?? s.draft.parentId };
      const step = (s.media ? Math.max(1, Math.min(2, s.step)) : 1) as ComposeStep;
      setCompose({
        challengeId,
        draft,
        step,
        ready: false, // 사진이 다시 그려지면서 onLoad에서 true가 된다
        busy: false,
        mediaError: false,
        error: "",
        captureStatus: s.media ? STATUS_KEEP : STATUS_INITIAL,
        review: { title: draft.title, note: draft.note },
        returning: false,
      });
      openModal({
        title: "Your little moment",
        body: <ComposeBody />,
        footer: <ComposeFooter />,
        className: "mobile-compose",
      });
    },
    [openModal],
  );
}
