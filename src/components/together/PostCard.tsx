"use client";

// 시안 postCard() + .moment-visual 키보드(Enter/Space로 열기)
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
        <span className="moment-badge">
          <Icon name={post.kind === "again" ? "heart" : post.kind === "first" ? "sun" : "leaf"} />
          {post.label}
        </span>
        <span className="moment-duration">{post.duration}</span>
        <span className="play-dot">
          <Icon name="play" />
        </span>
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
          <span className="moment-kind">{post.label}</span>
        </div>
      </div>
    </article>
  );
}
