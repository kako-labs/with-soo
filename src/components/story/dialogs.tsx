"use client";

// My story 의 창들: app.js openSubmission / openJournal(+save-journal),
// experience.js experienceLinkedAttempt (linked-attempt).
import { useCallback } from "react";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { useOpenChallenge } from "@/components/challenge/useOpenChallenge";
import { usePreview } from "@/lib/preview-state";
import { challenges } from "@/lib/mock/challenges";
import type { Submission } from "@/lib/types";

/* eslint-disable @next/next/no-img-element */

const coverOf = (s: Submission) => s.image || challenges[s.challenge]?.cover || challenges.comfort.cover;

/** 「Keep looking back」/「Back to my story」 + 「Try again, my way」 */
function TryAgainFooter({ closeLabel, challenge, camera }: { closeLabel: string; challenge: string; camera: boolean }) {
  const { closeModal } = useOverlay();
  const openChallenge = useOpenChallenge();
  return (
    <>
      <button className="text-button" onClick={closeModal}>
        {closeLabel}
      </button>
      <button className="btn btn-primary" onClick={() => openChallenge(challenge)}>
        {camera && <Icon name="camera" />}
        Try again, my way
      </button>
    </>
  );
}

/** 시안 openSubmission(id) — 「Open my moment」 */
export function useOpenSubmission() {
  const { state } = usePreview();
  const { openModal } = useOverlay();
  return useCallback(
    (id: string) => {
      const s = state.submissions.find((item) => item.id === id);
      if (!s) return;
      const c = challenges[s.challenge] ?? challenges.comfort;
      openModal({
        title: "Your own little moment",
        body: (
          <>
            <div className="dialog-eyebrow">{c.short}</div>
            <h3 className="membership-title">{s.title}</h3>
            {s.image ? (
              <img className="detail-image" style={{ height: 240 }} src={s.image} alt="Your saved moment" />
            ) : null}
            <p>{s.note || "A little thing you made time for. That counts."}</p>
            <div className="meta-chips">
              <span className="meta-chip">
                <Icon name={s.privacy === "private" ? "lock" : "people"} />
                {s.privacy === "private" ? "Just me and Soo" : "Shared with the table"}
              </span>
              {s.request ? <span className="meta-chip">Personal reaction requested · demo</span> : null}
            </div>
            <div className="muted-box">Saved locally in this preview. No media was uploaded or sent to Soo.</div>
          </>
        ),
        footer: <TryAgainFooter closeLabel="Keep looking back" challenge={s.challenge} camera />,
      });
    },
    [state.submissions, openModal],
  );
}

function JournalFooter({ box }: { box: { value: string } }) {
  const { update } = usePreview();
  const { closeModal, toast } = useOverlay();
  return (
    <>
      <button className="text-button" onClick={closeModal}>
        Come back later
      </button>
      <button
        className="btn btn-primary"
        onClick={() => {
          const journal = box.value.trim();
          update((prev) => ({ ...prev, journal }));
          closeModal();
          toast("A little note, kept just for you.");
        }}
      >
        <Icon name="book" />
        Keep this little note
      </button>
    </>
  );
}

/** 시안 openJournal() + 'save-journal' */
export function useOpenJournal() {
  const { state } = usePreview();
  const { openModal } = useOverlay();
  return useCallback(() => {
    // 창 본문(입력칸)과 아래 버튼이 같은 값을 본다
    const box = { value: state.journal };
    openModal({
      title: "A little note to yourself",
      body: (
        <>
          <div className="dialog-eyebrow">JUST YOUR OWN CORNER</div>
          <h3 className="membership-title">
            What did you make
            <br />
            room for today?
          </h3>
          <label className="form-label" htmlFor="journal-text">
            Something small is enough.
          </label>
          <textarea
            id="journal-text"
            className="form-field"
            style={{ minHeight: 180 }}
            maxLength={2000}
            placeholder="Today, I made a little room for…"
            defaultValue={state.journal}
            onChange={(e) => {
              box.value = e.target.value;
            }}
          />
          <p className="field-help">This note stays in your browser. It is not shared with Soo or the community.</p>
        </>
      ),
      footer: <JournalFooter box={box} />,
    });
  }, [state.journal, openModal]);
}

/** 시안 experienceLinkedAttempt(id) — 이어진 내 시도 비교 + Studio에서 남긴 답장 */
export function useOpenLinkedAttempt() {
  const { state } = usePreview();
  const { openModal } = useOverlay();
  return useCallback(
    (id: string) => {
      const s = state.submissions.find((item) => item.id === id);
      if (!s) return;
      const parent = state.submissions.find((p) => p.id === s.parentId);
      const reply = state.creatorReplies?.["local:" + id];
      openModal({
        title: "Your little story, connected",
        body: (
          <>
            <div className="connected-heading">
              <span className="dialog-eyebrow">YOUR LOCALLY SAVED MOMENTS</span>
              <h3>{s.title}</h3>
            </div>
            <div className="comparison-pair">
              {parent ? (
                <figure>
                  <img src={coverOf(parent)} alt="Your earlier locally saved attempt" />
                  <figcaption>EARLIER · {parent.title}</figcaption>
                  <p>{parent.note || "Your first little beginning."}</p>
                </figure>
              ) : null}
              <figure>
                <img src={coverOf(s)} alt="Your later locally saved attempt" />
                <figcaption>
                  {parent ? "CAME BACK" : "FIRST TRY"} · {s.title}
                </figcaption>
                <p>{s.note || "A little moment, kept."}</p>
              </figure>
            </div>
            {reply ? (
              <div className="connected-reply">
                <strong>Reply added in the creator preview</strong>
                <blockquote>{reply}</blockquote>
                <small>LOCAL ROLE PREVIEW · NOT A REAL SOO MESSAGE</small>
              </div>
            ) : null}
            <p className="field-help">
              These attempts remain in this browser. They are not sent to a creator or automatically added to the
              separate fictional December map.
            </p>
          </>
        ),
        footer: <TryAgainFooter closeLabel="Back to my story" challenge={s.challenge} camera={false} />,
      });
    },
    [state.submissions, state.creatorReplies, openModal],
  );
}
