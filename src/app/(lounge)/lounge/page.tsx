import type { Metadata } from "next";
import { LoungeView } from "@/components/lounge/LoungeView";

export const metadata: Metadata = { title: "Circle lounge" };

export default function Page() {
  return <LoungeView />;
}
