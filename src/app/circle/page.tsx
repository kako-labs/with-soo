import type { Metadata } from "next";
import { CircleView } from "@/components/circle/CircleView";

export const metadata: Metadata = { title: "Soo’s Circle" };

export default function Page() {
  return <CircleView />;
}
