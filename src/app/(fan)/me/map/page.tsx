import type { Metadata } from "next";
import { ParticipationMap } from "@/components/map/ParticipationMap";

// 시안 map.html / participation-map.html — 참여 지도 단독 화면
export const metadata: Metadata = { title: "Participation map" };

export default function Page() {
  return <ParticipationMap />;
}
