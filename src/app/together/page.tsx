import type { Metadata } from "next";
import { TogetherView } from "@/components/together/TogetherView";

export const metadata: Metadata = { title: "Our little moments" };

export default function Page() {
  return <TogetherView />;
}
