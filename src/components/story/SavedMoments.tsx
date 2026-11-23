"use client";

// 「Saved moments」 탭: app.js renderSavedMoments + submissionEntry,
// experience.js experienceMomentsExtra(머리말 바로 뒤) + experienceDecorateMoments(이어진 시도 표시)를 합쳐 그린다.
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { challenges } from "@/lib/mock/challenges";
import { useOpenChallenge } from "@/components/challenge/useOpenChallenge";
import { useOpenProgressStory } from "@/components/challenge/useOpenProgressStory";
import { useOpenReviewDraft } from "@/components/studio/useOpenReviewDraft";
import type { Submission } from "@/lib/types";
import { useOpenReaction } from "./useOpenReaction";
import { useOpenJournal, useOpenLinkedAttempt, useOpenSubmission } from "./dialogs";

/* eslint-disable @next/next/no-img-element */

function SubmissionEntry({ s, all }: { s: Submission; all: Submission[] }) {
  const { state } = usePreview();
  const openSubmission = useOpenSubmission();
  const openLinked = useOpenLinkedAttempt();
  const c = challenges[s.challenge] || challenges.comfort;
  const parent = all.find((p) => p.id === s.parentId);
  return (
    <article className="story-entry card">
      <img src={s.image || c.cover} alt="Your saved challenge moment" />
      <div className="story-entry-content">
        <small>{c.categoryLabel} · Your preview</small>
        <h3>{s.title}</h3>
        <span className={`status ${s.request ? "lavender" : ""}`}>
          <Icon name={s.request ? "clock" : "check"} />
          {s.request ? "Reaction requested · demo" : "A little moment, saved"}
        </span>
        <p>
          {s.privacy === "private" ? "Only you and Soo" : "Shared with the table"}
          {s.youtube ? " · Video-review permission included" : ""}
        </p>
        <button className="text-button" onClick={() => openSubmission(s.id)}>
          Open my moment
        </button>
        {parent ? (
          <>
            <p className="linked-attempt-label">Continues “{parent.title}”</p>
            <button className="text-button" onClick={() => openLinked(s.id)}>
              View the connected attempts
            </button>
          </>
        ) : null}
        {state.creatorReplies?.["local:" + s.id] ? (
          <button className="text-button" onClick={() => openLinked(s.id)}>
            A reply is ready in this role preview
          </button>
        ) : null}
      </div>
    </article>
  );
}

/** experienceMomentsExtra() */
function StoryExperienceCard() {
  const { state } = usePreview();
  const openProgress = useOpenProgressStory();
  const openReview = useOpenReviewDraft();
  return (
    <div className="story-experience-card">
      <span className="eyebrow">A STORY, WITH A LITTLE MOMENT BACK</span>
      <div>
        <img src="/assets/rice-1.jpg" alt="Fictional first attempt" />
        <img src="/assets/noodles.jpg" alt="Fictional later attempt" />
        <button className="btn btn-secondary" onClick={() => openProgress()}>
          Open Olivia’s connected story
        </button>
      </div>
      {(state.reviewDraft || []).includes("olivia") ? (
        <button className="text-button" onClick={() => openReview(false)}>
          Selected for the sample episode draft
        </button>
      ) : null}
    </div>
  );
}

export function SavedMoments() {
  const { state } = usePreview();
  const openReaction = useOpenReaction();
  const openChallenge = useOpenChallenge();
  const openJournal = useOpenJournal();
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR OWN PACE, YOUR OWN STORY</div>
          <h1>
            This little story <em>is yours.</em>
          </h1>
          <p>The things you tried. The courage it took. The little moments you kept.</p>
        </div>
      </div>
      <StoryExperienceCard />
      <div className="story-layout">
        <section>
          <div className="story-intro card">
            <Icon name="leaf" />
            <div>
              <h2>Showing up looks different every day.</h2>
              <p>No streak to protect. Just a place to begin, and begin again.</p>
            </div>
          </div>
          <div className="story-timeline">
            {state.submissions.map((s) => (
              <SubmissionEntry key={s.id} s={s} all={state.submissions} />
            ))}
            <article className="story-entry card">
              <img src="/assets/rice-2.jpg" alt="A sample comfort bowl" />
              <div className="story-entry-content">
                <small>A sample of your story</small>
                <h3>My first comfort bowl</h3>
                <span className="status lavender">
                  <Icon name="heart" />
                  Personal reaction preview
                </span>
                <p>A little glimpse of what it feels like to hear back.</p>
                <button className="btn btn-soft" onClick={() => openReaction()}>
                  <Icon name="play" />
                  Open my reaction
                </button>
              </div>
            </article>
            <article className="story-entry card">
              <img src="/assets/walk.jpg" alt="A green woodland path" />
              <div className="story-entry-content">
                <small>A new little beginning</small>
                <h3>There’s no rush to catch up.</h3>
                <p>Today’s challenge will be here when you are ready.</p>
                <button className="text-button" onClick={() => openChallenge("comfort")}>
                  Find my next little thing
                </button>
              </div>
            </article>
          </div>
        </section>
        <aside>
          <div className="journal-note card">
            <div className="eyebrow">A NOTE TO YOURSELF</div>
            <h3>
              “What did you make
              <br />a little room for today?”
            </h3>
            <p>A sentence is enough. This little note stays in your own corner.</p>
            <button className="btn btn-secondary" onClick={openJournal}>
              <Icon name="book" />
              {state.journal ? "Read my note" : "Leave myself a note"}
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
