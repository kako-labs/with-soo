import type { Metadata } from "next";
import { StudioOverview } from "@/components/studio/StudioOverview";

export const metadata: Metadata = { title: "Studio" };

export default function Page() {
  return <StudioOverview />;
}
