"use client";

// 담당: My story 담당. 다른 화면에서 이 훅을 불러 쓴다 — 이름·인자 모양은 바꾸지 말 것.
// 시안 app.js openReaction(): experience.js가 있으면 곧바로 experienceProgress()
// (Olivia의 이어진 이야기 창)를 연다. 시안에서 실제로 보이는 것은 그 창뿐이라 그것을 쓴다.
// 그 창은 Today 담당의 useOpenProgressStory 가 이미 옮겨 두었다.
import { useCallback } from "react";
import { useOpenProgressStory } from "@/components/challenge/useOpenProgressStory";

export function useOpenReaction() {
  const openProgress = useOpenProgressStory();
  // id: 시안 openReaction()은 인자를 쓰지 않는다 — 모양만 맞춰 둔다
  return useCallback(
    (id?: string) => {
      void id;
      openProgress();
    },
    [openProgress],
  );
}
