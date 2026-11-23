import type { Metadata } from "next";
import { TodayView } from "@/components/today/TodayView";

export const metadata: Metadata = { title: "Today with Soo" };

export default function Page() {
  return <TodayView />;
}
