"use client";

// SOO(크리에이터) 화면 틀 — 팬 앱(AppShell)과 따로. (11/24 사용자: "soo 화면이랑 구독자 화면이 섞여 있다")
// 메뉴는 SOO 일만: 반응 기다리는 팬들. 데모에서는 아래 링크로 팬 앱으로 돌아간다.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Flower, Icon } from "@/components/ui/Icon";

export function StudioShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="studio-app">
      <aside className="sidebar" aria-label="Studio navigation">
        <Link className="brand" href="/studio" aria-label="Soo’s studio home">
          <Flower />
          <span>
            with <b>soo</b>
            <span className="brand-dot">.</span>
          </span>
        </Link>
        <div className="side-caption">SOO’S STUDIO</div>
        <nav className="primary-nav">
          <Link href="/studio" className="active" aria-current="page">
            <Icon name="heart" />
            <span>Waiting for you</span>
          </Link>
        </nav>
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
          <div className="breadcrumb">Soo’s studio · the moments fans shared with you</div>
          <div className="topbar-actions">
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
          <Link className="studio-switch" href="/">
            ← Fan app (demo)
          </Link>
        </footer>
      </div>
    </div>
  );
}
