"use client";

// 담당: Together 담당. 다른 화면에서 이 훅을 불러 쓴다 — 이름·인자 모양은 바꾸지 말 것.
// 시안 openPost(id): 팬 결과 상세 모달
import { useCallback } from "react";
import { useOverlay } from "@/components/ui/Overlay";
import { Icon } from "@/components/ui/Icon";
import { useRouter } from "next/navigation";
import { usePreview } from "@/lib/preview-state";
import { useOpenChallenge } from "@/components/challenge/useOpenChallenge";
import { dayLabel } from "@/lib/records";
import { useToggleLike } from "./useToggleLike";

function PostBody({ id }: { id: string }) {
  const { state } = usePreview();
  const p = state.community.find((post) => post.id === id);
  if (!p) return <p>This photo is no longer available.</p>;
  return (
    <div className="detail-layout">
      {/* eslint-disable-next-line @next/next/no-img-element -- 시안과 같은 <img> */}
      <img className="detail-image" style={{ height: 280 }} src={p.image} alt={p.title} />
      <div>
        <div className="dialog-eyebrow">{p.sample ? "SAMPLE STORY" : "COMMUNITY MOMENT"}</div>
        <h3 style={{ fontSize: 27 }}>{p.title}</h3>
        {p.note !== p.title ? <p>{p.note}</p> : null}
        <div className="moment-author">
          <span className={`avatar ${p.color}`}>{p.initial}</span>
          <strong>{p.name}</strong>
          <span>{p.createdAt ? dayLabel(p.createdAt) : p.place}</span>
        </div>
        {p.sooPick && <div className="muted-box"><strong>Soo’s note</strong><p>“{p.sooPick}”</p></div>}
        {p.sample && <p className="field-help">An illustrative community moment with a sample photo.</p>}
      </div>
    </div>
  );
}

function PostFooter({ id }: { id: string }) {
  const { state } = usePreview();
  const { toggleLike, pending, error } = useToggleLike();
  const openChallenge = useOpenChallenge();
  const post = state.community.find((p) => p.id === id);
  if (!post) return null;
  return (
    <>
      {error && <p role="alert">{error}</p>}
      <button className="btn btn-secondary" disabled={pending} aria-pressed={state.likes.includes(id)} onClick={() => toggleLike(id)}>
        <Icon name="heart" />
        <span>{pending ? "Saving…" : state.likes.includes(id) ? "A little love, sent" : "Send a little love"}</span>
      </button>
      <button className="btn btn-primary" onClick={() => openChallenge(post.challenge)}>
        Try my own version
      </button>
    </>
  );
}

export function useOpenPost() {
  const { openModal } = useOverlay();
  const { state } = usePreview();
  const router = useRouter();
  return useCallback(
    (id: string) => {
      const p = state.community.find((post) => post.id === id);
      if (!p) {
        openModal({ title: "Photo unavailable", body: <p>This photo is no longer shared with the table.</p> });
        return;
      }
      if (p.mine) {
        router.push(`/me?moment=${encodeURIComponent(id)}`);
        return;
      }
      openModal({
        title: `${p.name}’s little moment`,
        body: <PostBody id={id} />,
        footer: <PostFooter id={p.id} />,
      });
    },
    [openModal, router, state.community],
  );
}
