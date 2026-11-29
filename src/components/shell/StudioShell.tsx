"use client";

// SOO(크리에이터) 관리자 화면 틀 — 팬 앱(AppShell)과 따로. (11/24 사용자: "soo 화면이랑 구독자 화면이 섞여 있다")
// 11/27: 관리자 화면으로 재설계 — Overview(숫자판) · Inbox(답장할 사진) · Challenges(도전 등록). 휴대폰은 위쪽 탭.
import { DemoBanner, DemoSwitch } from "./DemoControls";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Flower, Icon, type IconName } from "@/components/ui/Icon";
import { useNow, useStudioQueue } from "@/components/studio/useStudioQueue";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/studio", label: "Overview", icon: "sun" },
  { href: "/studio/inbox", label: "Inbox", icon: "message" },
  { href: "/studio/challenges", label: "Challenges", icon: "leaf" },
];

export function StudioShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { queue } = useStudioQueue();
  const now = useNow();
  const waiting = queue?.records.filter((r) => !r.sample && !queue.replies[r.id]).length ?? 0;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const links = (cls: string) =>
    NAV.map((n) => {
      const active = pathname === n.href;
      return (
        <Link key={n.href} href={n.href} className={`${cls}${active ? " active" : ""}`} aria-current={active ? "page" : undefined}>
          <Icon name={n.icon} />
          <span>{n.label}</span>
          {n.href === "/studio/inbox" && waiting ? <em className="nav-count">{waiting}</em> : null}
        </Link>
      );
    });

  return (
    <div className="studio-app">
      <DemoBanner />
      <aside className="sidebar" aria-label="Studio navigation">
        <Link className="brand" href="/studio" aria-label="Soo’s studio home">
          <Flower />
          <span>
            with <b>soo</b>
            <span className="brand-dot">.</span>
          </span>
        </Link>
        <div className="side-caption">SOO’S STUDIO</div>
        <nav className="primary-nav">{links("")}</nav>
        <div className="sidebar-bottom">
          <div className="profile">
            <span className="soo-avatar studio-avatar" aria-hidden="true" />
            <div>
              <strong>Soo</strong>
              <small>Creator</small>
            </div>
          </div>
        </div>
      </aside>

      <div className="app-shell">
        <header className="topbar">
          <div className="mobile-brand">
            <Flower />
            <span>
              with <b>soo.</b> studio
            </span>
          </div>
          <nav className="studio-mobile-nav" aria-label="Studio">
            {links("")}
          </nav>
          <div className="topbar-actions">
            <span className="studio-date">
              <Icon name="calendar" />
              {now ? new Date(now).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) : ""}
            </span>
            <span className="studio-badge">Creator</span>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          <div className="view-in" key={pathname}>
            {children}
          </div>
        </main>
        <footer className="app-footer">
          <span>
            <Icon name="flower" />
            Seen by Soo. Sent back with care.
          </span>
          <DemoSwitch to="fan">← Fan app (demo)</DemoSwitch>
        </footer>
      </div>
    </div>
  );
}
