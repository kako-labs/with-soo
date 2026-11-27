import type { Metadata } from "next";
import { StudioChallenges } from "@/components/studio/StudioChallenges";

export const metadata: Metadata = { title: "Challenges · Studio" };

export default function Page() {
  return <StudioChallenges />;
}
