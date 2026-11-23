"use client";

// 팬 사진 카드: 사진 · 이름 · 한 줄 · 좋아요. (11/23 정리: 종류 배지·영상 길이 표시는 뺐다)
import type { KeyboardEvent } from "react";
import type { CommunityPost } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { useOpenPost } from "./useOpenPost";
import { useToggleLike } from "./useToggleLike";

export function PostCard({ post }: { post: CommunityPost }) {
  const { state } = usePreview();
  const openPost = useOpenPost();
  const toggleLike = useToggleLike();
  const liked = state.likes.includes(post.id);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
      e.preventDefault();
      openPost(post.id);
    }
  };
  return (
    <article className="moment-card card">
      <div
        className="moment-visual"
        role="button"
        tabIndex={0}
        aria-label={`Open ${post.name}’s sample moment`}
        onClick={() => openPost(post.id)}
        onKeyDown={onKeyDown}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- 시안과 같은 <img> */}
        <img src={post.image} alt={post.title} loading="lazy" />
      </div>
      <div className="moment-body">
        <div className="moment-author">
          <span className={`avatar ${post.color}`}>{post.initial}</span>
          <strong>{post.name}</strong>
          <span>Today</span>
        </div>
        <p className="moment-title">{post.title}</p>
        <div className="moment-actions">
          <button
            className={`like-button ${liked ? "liked" : ""}`}
            aria-label={`${liked ? "Unlike" : "Like"} ${post.name}’s moment`}
            aria-pressed={liked}
            onClick={() => toggleLike(post.id)}
          >
            <Icon name="heart" />
            <span>{post.likes + (liked ? 1 : 0)}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
