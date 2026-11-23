import type { Metadata } from "next";
import { MyStoryView } from "@/components/story/MyStoryView";

export const metadata: Metadata = { title: "My story" };

export default function Page() {
  return <MyStoryView />;
}
