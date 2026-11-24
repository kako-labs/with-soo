import type { ReactNode } from "react";
import { StudioShell } from "@/components/shell/StudioShell";

// SOO(크리에이터) 화면: 팬 앱과 메뉴·상단바가 따로다
export default function StudioLayout({ children }: { children: ReactNode }) {
  return <StudioShell>{children}</StudioShell>;
}
