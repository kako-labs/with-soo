"use client";

// 담당: Together 담당. 여러 화면이 같이 쓰는 컴포넌트 — 이름·props 모양은 바꾸지 말 것.
// 시안: app.js filterTabs() + visiblePosts() + postCard() — 필터 탭과 팬 결과 카드 묶음
// Today(experience.js today): <MomentsGrid limit={3} /> → filterTabs + <div class="moment-grid">
import { posts } from "@/lib/mock/community";
import { FilterTabs } from "./FilterTabs";
import { PostCard } from "./PostCard";
import { useActiveFilter } from "./filter-store";

/** 시안 visiblePosts(limit) — 카드들, 없으면 empty-state */
export function VisiblePosts({ limit }: { limit?: number }) {
  const filter = useActiveFilter();
  const list = posts.filter((p) => filter === "all" || p.kind === filter).slice(0, limit);
  if (!list.length) return <div className="empty-state">No moments here yet. You could be the first.</div>;
  return (
    <>
      {list.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </>
  );
}

/** limit: 보여줄 최대 카드 수(없으면 전부). showTabs: 필터 탭 표시 여부 */
export function MomentsGrid({ limit, showTabs = true }: { limit?: number; showTabs?: boolean }) {
  return (
    <>
      {showTabs && <FilterTabs />}
      <div className="moment-grid">
        <VisiblePosts limit={limit} />
      </div>
    </>
  );
}
