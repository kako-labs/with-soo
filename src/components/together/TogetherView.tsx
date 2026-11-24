"use client";

import Link from "next/link";
import { useMemo, type CSSProperties } from "react";
import { useOpenChallenge } from "@/components/challenge/useOpenChallenge";
import { useOpenCompose } from "@/components/compose/useOpenCompose";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { challengeList } from "@/lib/mock/challenges";
import { posts } from "@/lib/mock/community";
import { usePreview } from "@/lib/preview-state";
import { dayLabel, submittedAt } from "@/lib/records";
import type { Challenge, Submission } from "@/lib/types";
import { PostCard } from "./PostCard";
import { useDeckMotion } from "./useDeckMotion";
import styles from "./TogetherView.module.css";

/* eslint-disable @next/next/no-img-element -- Photos may come from the app's uploaded image route. */

function depthStyle(offset: number): CSSProperties {
  const distance = Math.abs(offset);
  const near = Math.min(distance, 1);
  const far = Math.max(0, distance - 1);
  const vertical = offset >= 0 ? -58 * near - 15 * far : 82 * near + 16 * far;
  return {
    "--deck-x": `${offset * 4}px`,
    "--deck-y": `${vertical}px`,
    "--deck-z": `${distance * -57}px`,
    "--deck-turn": `${Math.max(-5, Math.min(5, -offset * 1.7))}deg`,
    "--deck-tilt": `${Math.min(8, distance * 3.6)}deg`,
    "--deck-content": Math.max(0, Math.min(1, 1.36 - distance * 1.72)),
    "--deck-opacity": offset >= 0 ? 1 : Math.max(0, 1 - distance),
    zIndex: 100 - Math.round(distance * 18),
  } as CSSProperties;
}

function ArchiveCard({ challenge, offset, active, onOpen }: {
  challenge: Challenge;
  offset: number;
  active: boolean;
  onOpen: () => void;
}) {
  return (
    <button type="button" className={styles.deckCard} style={depthStyle(offset)}
      aria-hidden={!active} tabIndex={active ? 0 : -1} data-active={active ? "true" : undefined}
      aria-label={`Open challenge: ${challenge.short}`} onClick={onOpen}>
      <img src={challenge.cover} alt="" draggable={false} />
      <span className={styles.cardCopy}>
        <span className={styles.cardTitle}>{challenge.short}</span>
        <span className={styles.cardAction}>Open challenge <span aria-hidden="true">↗</span></span>
      </span>
    </button>
  );
}

function MyBranch({ challenge, submissions, onAdd, onPhoto, onCollection }: {
  challenge: Challenge;
  submissions: Submission[];
  onAdd: () => void;
  onPhoto: (submission: Submission) => void;
  onCollection: () => void;
}) {
  const visible = submissions.slice(0, 2);
  return (
    <aside className={styles.branch} aria-label={`My photos for ${challenge.short}`}>
      <div className={styles.branchItems} data-count={visible.length}>
        {visible.map((submission) => (
          <button className={styles.photo} type="button" key={submission.id}
            onClick={() => onPhoto(submission)} aria-label={`Open my photo: ${submission.note || submission.title}`}>
            <img src={submission.image || challenge.cover} alt="" draggable={false} />
            <span>{submission.note || submission.title}</span>
          </button>
        ))}
        {!visible.length && (
          <button type="button" className={styles.emptyBranch} onClick={onAdd}
            aria-label={`Add my photo to ${challenge.short}`}>
            <span className={styles.camera}><Icon name="camera" /></span>
            <span>Add a photo</span>
          </button>
        )}
      </div>
      {visible.length > 0 && (
        <div className={styles.branchActions}>
          <button type="button" className={styles.addPhoto} onClick={onAdd}
            aria-label={`Add my photo to ${challenge.short}`}>+ Add a photo</button>
          {submissions.length > visible.length && (
            <button type="button" className={styles.more} onClick={onCollection}>
              View all {submissions.length}
            </button>
          )}
        </div>
      )}
    </aside>
  );
}

export function TogetherView() {
  const { state, hydrated } = usePreview();
  const { openModal, closeModal } = useOverlay();
  const openChallenge = useOpenChallenge();
  const openCompose = useOpenCompose();
  const { surface, position, selected, navigation } = useDeckMotion(challengeList.length);
  const current = challengeList[selected];
  const nearest = Math.round(position);
  const first = Math.max(0, nearest - 1);
  const visible = challengeList.slice(first, nearest + 5);
  const guide = challengeList.length === 1 ? "" : selected === 0 ? "Pull down for next"
    : selected === challengeList.length - 1 ? "Push up to go back" : "Drag to browse";
  const photosByChallenge = useMemo(() => {
    const groups = new Map<string, Submission[]>();
    for (const submission of state.submissions) {
      const group = groups.get(submission.challenge) ?? [];
      group.push(submission);
      groups.set(submission.challenge, group);
    }
    for (const group of groups.values()) group.sort((a, b) => submittedAt(b) - submittedAt(a));
    return groups;
  }, [state.submissions]);

  function openOwnPhoto(submission: Submission, challenge: Challenge) {
    openModal({
      title: "My photo",
      body: (
        <div className="detail-layout">
          <img className="detail-image" src={submission.image || challenge.cover} alt={submission.title} />
          <div>
            <div className="dialog-eyebrow">{dayLabel(submittedAt(submission))}</div>
            <h3>{submission.title}</h3>
            {submission.note && <p>{submission.note}</p>}
          </div>
        </div>
      ),
      footer: <Link className="btn btn-secondary" href="/me" onClick={closeModal}>Open My story</Link>,
    });
  }

  function openCollection(challenge: Challenge, submissions: Submission[]) {
    openModal({
      title: `My photos · ${challenge.short}`,
      body: (
        <div className={styles.collection}>
          {submissions.map((submission) => (
            <button type="button" className={styles.collectionCard} key={submission.id}
              onClick={() => openOwnPhoto(submission, challenge)}>
              <img src={submission.image || challenge.cover} alt="" loading="lazy" />
              <span>{submission.note || submission.title}</span>
            </button>
          ))}
        </div>
      ),
    });
  }

  const currentPhotos = current ? photosByChallenge.get(current.id) ?? [] : [];

  return (
    <div className={styles.page} data-photos-loading={!hydrated ? "" : undefined}>
      <section className={styles.gallery}>
        <header className={styles.heading}>
          <h1>Little things <em>with Soo.</em></h1>
        </header>

        {current ? (
          <div className={styles.stage} data-category={current.category} aria-label="Drag up or down to browse challenges" role="region" tabIndex={0}
            ref={surface} {...navigation}>
            <div className={styles.laneLabels} aria-hidden="true">
              <span>Soo’s challenges</span>
              <span>My photos</span>
            </div>
            <div className={styles.lanes}>
              <div className={styles.deck}>
                {visible.map((challenge, visibleIndex) => {
                  const index = first + visibleIndex;
                  return <ArchiveCard key={challenge.id} challenge={challenge} offset={index - position}
                    active={index === nearest} onOpen={() => openChallenge(challenge.id)} />;
                })}
              </div>
              <MyBranch key={current.id} challenge={current} submissions={currentPhotos}
                onAdd={() => openCompose({ challengeId: current.id })}
                onPhoto={(submission) => openOwnPhoto(submission, current)}
                onCollection={() => openCollection(current, currentPhotos)} />
            </div>
            <div className={styles.guide}>
              <span className={styles.dragHint}><i aria-hidden="true" />{guide}</span>
              <span aria-live="polite" className={styles.counter}>{selected + 1} / {challengeList.length}</span>
            </div>
          </div>
        ) : (
          <p>No challenges yet.</p>
        )}
      </section>

      <details className={styles.community}>
        <summary>Community photos</summary>
        {challengeList.map((challenge) => {
          const challengePosts = posts.filter((post) => post.challenge === challenge.id);
          const sharedPhotos = (photosByChallenge.get(challenge.id) ?? []).filter(
            (submission) => submission.privacy === "community",
          );
          if (!challengePosts.length && !sharedPhotos.length) return null;
          return (
            <section className="wide-community challenge-feed" key={challenge.id}>
              <div className="section-heading"><h2>{challenge.short}</h2></div>
              <div className="moment-grid">
                {sharedPhotos.map((submission) => (
                  <button type="button" key={submission.id} className={styles.collectionCard}
                    onClick={() => openOwnPhoto(submission, challenge)}>
                    <img src={submission.image || challenge.cover} alt="" loading="lazy" />
                    <span>{submission.note || submission.title}</span>
                  </button>
                ))}
                {challengePosts.map((post) => <PostCard key={post.id} post={post} />)}
              </div>
            </section>
          );
        })}
      </details>
    </div>
  );
}
