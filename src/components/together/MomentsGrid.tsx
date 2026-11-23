"use client";

// 담당: Together 담당. 여러 화면이 같이 쓰는 컴포넌트 — 이름·props 모양은 바꾸지 말 것.
// 시안: app.js filterTabs() + visiblePosts() + postCard() — 필터 탭과 팬 결과 카드 묶음
/** limit: 보여줄 최대 카드 수(없으면 전부). showTabs: 필터 탭 표시 여부 */
export function MomentsGrid({ limit, showTabs = true }: { limit?: number; showTabs?: boolean }) {
  void [limit, showTabs];
  return <div className="card" style={{ padding: 24 }}>MomentsGrid — not ported yet</div>;
}
