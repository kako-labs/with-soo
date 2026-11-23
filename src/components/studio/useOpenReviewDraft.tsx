"use client";

// 시안 experience.js: experienceBuildReview(keep) + 'download-review'(experienceDownload) + experienceAllowed.
// 'build-review' = openReviewDraft(true), 'review-preview' = openReviewDraft() — 다른 화면에서도 쓸 수 있다.
import { useCallback } from "react";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { useOpenReaction } from "@/components/story/useOpenReaction";
import { downloadText } from "@/components/circle/download";
import { usePreview } from "@/lib/preview-state";
import { experienceRecords } from "@/lib/records";
import type { PreviewState, StudioRecord } from "@/lib/types";

/** YouTube 동의(yt)가 있는 기록만 고른다 — 시안의 experienceAllowed */
export function experienceAllowed(state: PreviewState, ids: string[]): StudioRecord[] {
  return experienceRecords(state).filter((s) => s.yt && ids.includes(s.id));
}

/** 시안의 experienceSelected (YouTube 동의 있는 것만 남김) */
export function selectedReviewIds(state: PreviewState): string[] {
  const records = experienceRecords(state);
  return (state.reviewSelection || []).filter((id) => records.some((s) => s.id === id && s.yt));
}

function reviewNotes(selected: StudioRecord[]): string {
  return [
    "# with soo — concept review draft",
    "Fictional stories and reference photos. Not a published episode.",
    "",
    ...selected.flatMap((s) => [
      "## " + s.author + " — " + s.title,
      s.note || "",
      s.changed ? "Earlier attempt: " + (s.firstNote || "included") : "First attempt",
      "YouTube review consent: selected in this local demo.",
      "App visibility: " + s.visibility,
      "",
    ]),
  ].join("\n");
}

/* eslint-disable @next/next/no-img-element -- 시안과 같은 <img> */
function ReviewBody({ chosen }: { chosen: StudioRecord[] }) {
  return (
    <>
      <div className="review-draft-title">
        <span className="dialog-eyebrow">LOCAL PHOTO STORYBOARD · NOT A PUBLISHED EPISODE</span>
        <h3>
          From their tables
          <br />
          <em>to a story you tell.</em>
        </h3>
      </div>
      <div className="review-storyboard">
        <article>
          <span>YOUR OPENING</span>
          <img src="/assets/soo-cooking.jpg" alt="Reference to Soo’s published kitchen story" />
          <h4>The little thing we tried</h4>
          <p>Introduce the activity in your own words. Confirm any source media rights before real production.</p>
        </article>
        {chosen.map((s) => (
          <article key={s.id}>
            <span>{s.author.toUpperCase()}’S MOMENT</span>
            <img src={s.image} alt={s.title} />
            <h4>{s.title}</h4>
            <p>{s.note || "A little moment to introduce."}</p>
            {s.changed ? (
              <div className="draft-before">
                <img src={s.firstImage || s.image} alt="Earlier reference attempt" />
                <small>Earlier attempt and story included</small>
              </div>
            ) : null}
            <small className="permission-ok">
              <Icon name="check" />
              Separate YouTube permission selected
            </small>
          </article>
        ))}
      </div>
      <div className="muted-box">
        This draft uses fictional stories and reference photos. No episode has been produced or published. In a real
        product, media and permission must be checked before use.
      </div>
    </>
  );
}

function ReviewFooter({ chosen }: { chosen: StudioRecord[] }) {
  const { toast } = useOverlay();
  const openReaction = useOpenReaction();

  const download = () => {
    if (!chosen.length) return;
    downloadText(reviewNotes(chosen), "with-soo-review-draft.md", "text/markdown;charset=utf-8");
    toast("Local review notes downloaded. Nothing was published.");
  };

  return (
    <>
      <button className="text-button" onClick={download}>
        Download review notes
      </button>
      {/* 'progress-story' = 시안 openReaction → experienceProgress */}
      <button className="btn btn-primary" onClick={() => openReaction()}>
        See the fan’s connected story
      </button>
    </>
  );
}

export function useOpenReviewDraft() {
  const { state, update } = usePreview();
  const { openModal, toast } = useOverlay();
  return useCallback(
    (keep = false) => {
      const selected = selectedReviewIds(state);
      const ids = keep ? selected : state.reviewDraft?.length ? state.reviewDraft : selected;
      const chosen = experienceAllowed(state, ids);
      if (!chosen.length) {
        toast("Choose a moment with YouTube permission first.");
        return;
      }
      if (keep) update((prev) => ({ ...prev, reviewDraft: chosen.map((s) => s.id) }));
      openModal({
        title: "Our next little story",
        body: <ReviewBody chosen={chosen} />,
        footer: <ReviewFooter chosen={chosen} />,
      });
    },
    [state, update, openModal, toast],
  );
}
