"use client";

// 도전 상세: 사진 · 할 일 · 준비물(제휴 링크 칸) · 순서 · "작게 해도 괜찮아요" · 참여 버튼.
// (11/23 정리: 참여 방법 3가지 고르기와 저장 버튼은 뺐다)
import { useCallback } from "react";
import { useOverlay } from "@/components/ui/Overlay";
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { useOpenCompose } from "@/components/compose/useOpenCompose";
import type { ChallengeId } from "@/lib/types";

/* eslint-disable @next/next/no-img-element */

function ChallengeFooter({ id }: { id: ChallengeId }) {
  const openCompose = useOpenCompose();
  const { state } = usePreview();
  if (!state.challenges.some((c) => c.id === id)) return null;
  return (
    <button className="btn btn-primary" onClick={() => openCompose({ challengeId: id })}>
      <Icon name="camera" />
      Share my photo
    </button>
  );
}

function DetailBody({ id }: { id: ChallengeId }) {
  const { state } = usePreview();
  const c = state.challenges.find((challenge) => challenge.id === id);
  if (!c) return <p>This challenge is no longer available.</p>;
  const cut = c.title.indexOf(". ");
  const titleHead = cut >= 0 ? c.title.slice(0, cut + 1) : c.title;
  const titleTail = cut >= 0 ? c.title.slice(cut + 2) : "";
  const hasShopLinks = c.ingredients.some((item) => item.link);
  return (
    <>
      <div className="detail-layout">
        <img className="detail-image" src={c.image} alt={c.short} />
        <div>
          <div className="dialog-eyebrow">{c.categoryLabel}</div>
          <h3>
            {titleHead}
            {cut >= 0 && <br />}
            <em>{titleTail}</em>
          </h3>
          <p>{c.description}</p>
          <div className="meta-chips">
            <span className="meta-chip">
              <Icon name="clock" />
              {c.time}
            </span>
          </div>
        </div>
      </div>

      <h4 className="detail-subtitle">A little preparation</h4>
      <div className="checklist">
        {c.ingredients.map((item, i) => (
          <label key={i}>
            <input type="checkbox" name={`ingredient-${i}`} />
            <span>
              {item.name}
              {item.link ? (
                <>
                  {" · "}
                  <a
                    className="shop-link"
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Shop
                  </a>
                </>
              ) : null}
            </span>
          </label>
        ))}
      </div>
      {hasShopLinks ? (
        <p className="shop-disclosure">Sample shop links. With a partner code, a small share could support Soo.</p>
      ) : null}

      <h4 className="detail-subtitle">Keep it simple</h4>
      <ol className="recipe-steps">
        {c.steps.map((text, i) => (
          <li key={i}>{text}</li>
        ))}
      </ol>

      <div className="muted-box">
        <strong>A small version counts, too.</strong> {c.tiny} — {c.tinyText}
      </div>
    </>
  );
}

// 다시 열 때 이전 체크가 남지 않게 새 key
let openCount = 0;

export function useOpenChallenge() {
  const { openModal } = useOverlay();
  return useCallback(
    (id: string) => {
      openModal({
        title: "A little thing to try",
        body: <DetailBody key={++openCount} id={id} />,
        footer: <ChallengeFooter id={id} />,
      });
    },
    [openModal],
  );
}
