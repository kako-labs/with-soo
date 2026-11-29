"use client";

// 사이드바 · 상단바 · 아래 탭바 · 푸터. class 이름은 시안과 같다.
// (11/23 정리: 검색·설정·소개·사이드바 문구는 뺐다. 알림은 SOO 반응만)
// 팬(구독자) 앱 전용. SOO 화면은 StudioShell (11/24: 두 화면을 분리)
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Flower, Icon, type IconName } from "@/components/ui/Icon";
import { PreviewStatus } from "./PreviewStatus";
import { DemoBanner, DemoSwitch, SignOutButton } from "./DemoControls";
import { usePreview } from "@/lib/preview-state";
import { useOpenNotifications } from "@/components/global/useOpenNotifications";
import { ROUTES, routeKeyFromPath, type RouteKey } from "@/components/shell/routes";

const NAV: { key: RouteKey; icon: IconName; label: string; mobileLabel: string }[] = [
  { key: "today", icon: "sun", label: "Today with Soo", mobileLabel: "Today" },
  { key: "together", icon: "people", label: "Our little moments", mobileLabel: "Together" },
  { key: "moments", icon: "book", label: "My story", mobileLabel: "My story" },
  { key: "circle", icon: "circle", label: "Soo’s Circle", mobileLabel: "Circle" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const current = routeKeyFromPath(pathname);
  const { state, hydrated } = usePreview();
  const openNotifications = useOpenNotifications();
  const hasNote = state.submissions.some((s) => state.creatorReplies?.["local:" + s.id]);

  // 주소가 바뀌면 맨 위로 (시안의 hashchange 처리)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const navProps = (key: RouteKey) => ({
    href: ROUTES[key].href,
    "data-nav": key,
    className: current === key ? "active" : undefined,
    "aria-current": current === key ? ("page" as const) : undefined,
  });

  return (
    <>
      <aside className="sidebar" aria-label="Main navigation">
        <Link className="brand" href="/" aria-label="with soo home">
          <Flower />
          <span>
            with <b>soo</b>
            <span className="brand-dot">.</span>
          </span>
        </Link>
        <div className="side-caption">A LITTLE MORE TOGETHER</div>
        <nav className="primary-nav">
          {NAV.map((item) => (
            <Link key={item.key} {...navProps(item.key)}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.key === "moments" && state.submissions.length > 0 && (
                <span className="nav-badge" id="story-badge">
                  {state.submissions.length}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile">
            <span className="avatar olive">Y</span>
            <div>
              <strong>You</strong>
              <small id="profile-plan">{state.circle ? "Soo’s Circle · preview" : "Your little corner"}</small>
            </div>
            <span className="profile-flower">✳</span>
          </div>
        </div>
      </aside>

      <DemoBanner />
      <div className="app-shell">
        <header className="topbar">
          <div className="mobile-brand">
            <Flower />
            with <b>soo.</b>
          </div>
          <div className="breadcrumb" id="breadcrumb">
            {ROUTES[current].breadcrumb}
          </div>
          <div className="topbar-actions">
            <Link className="header-sign-in" href="/login">Sign in</Link>
            <button className="icon-button notification-button" disabled={!hydrated} onClick={openNotifications} aria-label="Open notifications">
              <Icon name="bell" />
              {hasNote ? <span className="notification-dot" /> : null}
            </button>
            <Link className="avatar olive header-avatar" href="/me" aria-label="Your story">
              Y
            </Link>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          <div className="view-in" key={pathname}>
            <PreviewStatus>{children}</PreviewStatus>
          </div>
        </main>
        <footer className="app-footer">
          <span>
            <Icon name="flower" />
            Made of small, shared moments.
          </span>
          <span>Independent concept · Sample community &amp; notes</span>
          {/* Demo visitors switch to their demo Soo; real creators get a plain link. */}
          <DemoSwitch to="creator">Soo’s studio (demo) →</DemoSwitch>
          <SignOutButton />
        </footer>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {NAV.map((item) => (
          <Link key={item.key} {...navProps(item.key)}>
            <Icon name={item.icon} />
            {item.mobileLabel}
          </Link>
        ))}
      </nav>
    </>
  );
}
