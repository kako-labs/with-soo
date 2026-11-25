"use client";

// 담당: Together 담당. 다른 화면에서 이 훅을 불러 쓴다 — 이름·인자 모양은 바꾸지 말 것.
// 시안 openPost(id): 팬 결과 상세 모달
import { useCallback } from "react";
import { useOverlay } from "@/components/ui/Overlay";
import { Icon } from "@/components/ui/Icon";
import { getPost } from "@/lib/mock/community";
import { usePreview } from "@/lib/preview-state";
import { useOpenChallenge } from "@/components/challenge/useOpenChallenge";
import type { CommunityPost } from "@/lib/types";
import { useToggleLike } from "./useToggleLike";

function PostBody({ p }: { p: CommunityPost }) {
  return (
    <div className="detail-layout">
      {/* eslint-disable-next-line @next/next/no-img-element -- 시안과 같은 <img> */}
      <img className="detail-image" style={{ height: 280 }} src={p.image} alt={p.title} />
      <div>
        <div className="dialog-eyebrow">SAMPLE STORY</div>
        <h3 style={{ fontSize: 27 }}>{p.title}</h3>
        {p.note !== p.title ? <p>{p.note}</p> : null}
        <div className="moment-author">
          <span className={`avatar ${p.color}`}>{p.initial}</span>
          <strong>{p.name}</strong>
          <span>{p.place}</span>
        </div>
        <div className="muted-box">
          An illustrative community moment. The story and food photograph are sample content for this concept.
        </div>
      </div>
    </div>
  );
}

function PostFooter({ id }: { id: string }) {
  const { state } = usePreview();
  const toggleLike = useToggleLike();
  const openChallenge = useOpenChallenge();
  return (
    <>
      <button className="btn btn-secondary" onClick={() => toggleLike(id)}>
        <Icon name="heart" />
        <span>{state.likes.includes(id) ? "A little love, sent" : "Send a little love"}</span>
      </button>
      <button className="btn btn-primary" onClick={() => openChallenge(getPost(id)?.challenge ?? "comfort")}>
        Try my own version
      </button>
    </>
  );
}

export function useOpenPost() {
  const { openModal } = useOverlay();
  return useCallback(
    (id: string) => {
      const p = getPost(id);
      if (!p) return;
      openModal({
        title: `${p.name}’s little moment`,
        body: <PostBody p={p} />,
        footer: <PostFooter id={p.id} />,
      });
    },
    [openModal],
  );
}
