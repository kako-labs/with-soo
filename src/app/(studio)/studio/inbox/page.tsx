import type { Metadata } from "next";
import { StudioInbox } from "@/components/studio/StudioInbox";

export const metadata: Metadata = { title: "Inbox · Studio" };

export default function Page() {
  return <StudioInbox />;
}
