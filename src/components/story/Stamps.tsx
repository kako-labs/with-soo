"use client";

import { challengeList } from "@/lib/mock/challenges";
import { usePreview } from "@/lib/preview-state";
import styles from "./Stamps.module.css";

/* eslint-disable @next/next/no-img-element */
export function Stamps() {
  const { state, hydrated } = usePreview();
  const attempts = new Map<string, number>();
  for (const submission of state.submissions) {
    attempts.set(submission.challenge, (attempts.get(submission.challenge) ?? 0) + 1);
  }
  const earned = challengeList.filter((challenge) => attempts.has(challenge.id)).length;

  return (
    <section className={styles.book} aria-labelledby="story-stamps-title" aria-busy={!hydrated}>
      <header className={styles.heading}>
        <h2 id="story-stamps-title">My stamps</h2>
        <span className={styles.count}>
          <strong>{earned}</strong> of {challengeList.length} collected
        </span>
      </header>
      <ul className={styles.collection} aria-label="Challenge stamps" tabIndex={0}>
        {challengeList.map((challenge) => {
          const count = attempts.get(challenge.id) ?? 0;
          return (
            <li
              key={challenge.id}
              className={styles.stamp}
              data-category={challenge.category}
              data-earned={count > 0 || undefined}
            >
              <div className={styles.cover} data-note={challenge.id === "note" || undefined}>
                {challenge.id === "note" ? (
                  <span className={styles.notePaper} aria-hidden="true" />
                ) : (
                  <img src={challenge.cover} alt="" loading="lazy" />
                )}
                {count > 0 && <span className={styles.seal} aria-hidden="true">✓</span>}
              </div>
              <span className={styles.caption}>
                <strong>{challenge.short}</strong>
                <small>{count ? count + (count === 1 ? " try" : " tries") : "Not stamped yet"}</small>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
