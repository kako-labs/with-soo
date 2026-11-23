"use client";

// 내 기록: 날짜별 참여 지도 하나. 사진을 누르면 그때 기록과 SOO 반응.
// (11/23 정리: Saved moments 탭·저널·연결된 시도 비교 창은 뺐다)
import { ParticipationMap } from "@/components/map/ParticipationMap";

export function MyStoryView() {
  return <ParticipationMap embedded />;
}
