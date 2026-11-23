// 시안 index.html의 SVG 아이콘 묶음(<symbol>)을 그대로 옮김.
// 쓰는 법: <Icon name="sun" />  →  <svg class="icon"><use href="#i-sun"/></svg>

export type IconName =
  | "flower" | "sun" | "people" | "heart" | "book" | "circle" | "play" | "plus" | "close" | "check"
  | "clock" | "camera" | "bell" | "search" | "bookmark" | "leaf" | "message" | "lock" | "upload"
  | "setting" | "calendar" | "volume";

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg className={`icon ${className}`.trim()} aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}

/** 시안의 flower() — class 없는 꽃 아이콘 */
export function Flower() {
  return (
    <svg aria-hidden="true">
      <use href="#i-flower" />
    </svg>
  );
}

export function IconSprite() {
  return (
    <svg className="icon-library" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <symbol id="i-flower" viewBox="0 0 32 32"><path d="M16 12C7-2 1 10 12 16-2 25 10 31 16 20c9 14 15 2 4-4C34 7 22 1 16 12Z" fill="currentColor" /><circle cx="16" cy="16" r="3" fill="var(--flower-center,#fff)" /></symbol>
        <symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></symbol>
        <symbol id="i-people" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3" /><path d="M3 20v-2a6 6 0 0 1 12 0v2m2-15a3 3 0 0 1 0 6m1 3a5 5 0 0 1 3 4v2" /></symbol>
        <symbol id="i-heart" viewBox="0 0 24 24"><path d="m12 20-8-7C-2 7 6 0 12 7c6-7 14 0 8 6Z" /></symbol>
        <symbol id="i-book" viewBox="0 0 24 24"><path d="M12 5c-3-3-7-2-9-1v15c3-2 6-2 9 0 3-2 6-2 9 0V4c-2-1-6-2-9 1Zm0 0v14" /></symbol>
        <symbol id="i-circle" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="m12 6 1.8 3.7 4.2.6-3 2.9.7 4.1-3.7-2-3.7 2 .7-4.1-3-2.9 4.2-.6Z" /></symbol>
        <symbol id="i-play" viewBox="0 0 24 24"><path d="m9 5 11 7-11 7Z" fill="currentColor" stroke="none" /></symbol>
        <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></symbol>
        <symbol id="i-close" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></symbol>
        <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></symbol>
        <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></symbol>
        <symbol id="i-camera" viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="13" rx="3" /><path d="m16 11 5-3v9l-5-3M7 6l1-3h4l1 3" /></symbol>
        <symbol id="i-bell" viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10m-11 13h4" /></symbol>
        <symbol id="i-search" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></symbol>
        <symbol id="i-bookmark" viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4Z" /></symbol>
        <symbol id="i-leaf" viewBox="0 0 24 24"><path d="M20 3c-1 8 2 15-8 16C1 20 1 8 10 6c4-1 7-1 10-3ZM4 21 16 9" /></symbol>
        <symbol id="i-message" viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 1-9 9 10 10 0 0 1-4-1l-5 1 1-5a10 10 0 0 1-1-4 9 9 0 0 1 18 0Z" /><path d="M8 10h8m-8 4h5" /></symbol>
        <symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" /></symbol>
        <symbol id="i-upload" viewBox="0 0 24 24"><path d="M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5" /></symbol>
        <symbol id="i-setting" viewBox="0 0 24 24"><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="3" fill="var(--surface,#fff)" /><circle cx="15" cy="17" r="3" fill="var(--surface,#fff)" /></symbol>
        <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 11h18m-14 4h3m4 0h3" /></symbol>
        <symbol id="i-volume" viewBox="0 0 24 24"><path d="m11 4-6 5H2v6h3l6 5Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" /></symbol>
      </defs>
    </svg>
  );
}
