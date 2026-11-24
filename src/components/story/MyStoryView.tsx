"use client";

// 내 기록: 도전별 스탬프 + 날짜별 참여 지도. 사진을 누르면 그때 기록과 SOO 반응.
// (11/23 정리: Saved moments 탭·저널·연결된 시도 비교 창은 뺐다)
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ParticipationMap } from "@/components/map/ParticipationMap";
import { Stamps } from "./Stamps";

function StoryMap() {
  const params = useSearchParams();
  return <ParticipationMap embedded requestedMomentId={params.get("moment")} />;
}

export function MyStoryView() {
  return (
    <>
      <Stamps />
      <Suspense fallback={null}>
        <StoryMap />
      </Suspense>
    </>
  );
}
