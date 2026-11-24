import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";

// 팬(구독자) 앱: 오늘 · 함께 · 내 기록 · 구독
export default function FanLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
