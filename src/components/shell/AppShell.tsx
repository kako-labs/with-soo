"use client";

// 시안 index.html의 사이드바 · 상단바 · 아래 탭바 · 푸터를 옮김. class 이름은 시안과 같다.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Flower, Icon, type IconName } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { useGlobalDialogs } from "@/components/global/useGlobalDialogs";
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
  const { state } = usePreview();
  const { openSearch, openNotifications, openSettings, openAbout } = useGlobalDialogs();

  // ⌘K / Ctrl+K 검색
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openSearch]);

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
              {item.key === "moments" && (
                <span className="nav-badge" id="story-badge">
                  {state.submissions.length + 1}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="side-note">
          <div className="mini-flower">
            <Flower />
          </div>
          <p>
            A little courage.
            <br />
            A little company.
            <br />
            <em>A little more you.</em>
          </p>
          <span>That’s what we’re here for.</span>
        </div>
        <div className="sidebar-bottom">
          <button className="settings-link" onClick={openSettings}>
            <Icon name="setting" />
            Preview settings
          </button>
          <div className="profile">
            <span className="avatar olive">O</span>
            <div>
              <strong>Olivia</strong>
              <small id="profile-plan">{state.circle ? "Soo’s Circle · preview" : "Your little corner"}</small>
            </div>
            <span className="profile-flower">✳</span>
          </div>
        </div>
      </aside>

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
            <Link className="studio-entry" href="/studio">
              <Icon name="camera" />
              Creator preview
            </Link>
            <button className="search-button" onClick={openSearch}>
              <Icon name="search" />
              <span>Find a little inspiration</span>
              <kbd>⌘ K</kbd>
            </button>
            <button className="icon-button notification-button" onClick={openNotifications} aria-label="Open notifications">
              <Icon name="bell" />
              <span className="notification-dot" />
            </button>
            <button className="avatar olive header-avatar" onClick={openSettings} aria-label="Olivia’s preview profile">
              O
            </button>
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
            Made of small, shared moments.
          </span>
          <span>Independent concept · Sample community &amp; reactions</span>
          <button onClick={openAbout}>About this preview</button>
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
