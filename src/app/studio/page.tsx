import type { Metadata } from "next";
import { StudioView } from "@/components/studio/StudioView";

export const metadata: Metadata = { title: "Creator preview" };

export default function Page() {
  return <StudioView />;
}
