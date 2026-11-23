"use client";

// 시안 experience.js experienceProgress() — data-action="progress-story" (Olivia의 이어진 이야기 창)
// Today와 My story(Saved moments)가 같이 쓴다.
import { useCallback } from "react";
import Link from "next/link";
import { useOpenReviewDraft } from "@/components/studio/useOpenReviewDraft";
import { useOverlay } from "@/components/ui/Overlay";
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { useOpenChallenge } from "./useOpenChallenge";

/* eslint-disable @next/next/no-img-element */

function ProgressBody() {
  const { state } = usePreview();
  const openReviewDraft = useOpenReviewDraft();
  const reply = state.creatorReplies?.olivia;
  const featured = (state.reviewDraft || []).includes("olivia");
  return (
    <>
      <div className="connected-heading">
        <span className="dialog-eyebrow">OLIVIA’S COMFORT-BOWL STORY · FICTIONAL</span>
        <h3>
          She made a little room.
          <br />
          <em>Then she came back.</em>
        </h3>
      </div>
      <div className="comparison-pair">
        <figure>
          <img src="/assets/rice-1.jpg" alt="Reference photo of fictional first attempt" />
          <figcaption>
            <b>Dec 10</b> · My first little try
          </figcaption>
          <p>I finally made dinner from what I already had.</p>
        </figure>
        <figure>
          <img src="/assets/noodles.jpg" alt="Reference photo of fictional later attempt" />
          <figcaption>
            <b>Dec 19</b> · I made it mine
          </figcaption>
          <p>No rice this time. A noodle bowl still counted.</p>
        </figure>
      </div>
      <div className="connected-reply">
        <div>
          <span className="soo-avatar" />
          <strong>A reaction that sees the whole story</strong>
        </div>
        <blockquote>
          “
          {reply ||
            "You made space for yourself, then came back and made it your own. I love seeing that little bit of confidence grow."}
          ”
        </blockquote>
        <small>{reply ? "TEXT ADDED IN THE CREATOR PREVIEW" : "ILLUSTRATIVE REPLY"} · NOT A REAL MESSAGE FROM SOO</small>
      </div>
      {featured ? (
        // 시안: experienceBuildReview(false) — 리뷰 초안 창
        <button className="episode-status" onClick={() => openReviewDraft()}>
          This story is in the sample episode draft · Open
        </button>
      ) : null}
      <p className="field-help">
        This fictional example shows how a personal reaction could connect to earlier attempts. No creator recording is
        simulated.
      </p>
    </>
  );
}

function ProgressFooter() {
  const openChallenge = useOpenChallenge();
  const { closeModal } = useOverlay();
  return (
    <>
      {/* 시안 map.html → 단독 지도 화면 */}
      <Link className="text-button" href="/me/map" onClick={() => closeModal()}>
        See the participation map
      </Link>
      <button className="btn btn-primary" onClick={() => openChallenge("comfort")}>
        <Icon name="camera" />
        Try my own version
      </button>
    </>
  );
}

export function useOpenProgressStory() {
  const { openModal } = useOverlay();
  return useCallback(() => {
    openModal({ title: "A first try. A story that keeps going.", body: <ProgressBody />, footer: <ProgressFooter /> });
  }, [openModal]);
}
