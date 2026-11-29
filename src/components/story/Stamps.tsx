"use client";

// 스탬프 (11/23): 도전마다 한 번이라도 사진을 올리면 그 도전의 스탬프가 찍힌다.
// 다시 올리면 횟수만 늘어난다. 강제·연속 기록(streak)은 없다.
import { usePreview } from "@/lib/preview-state";

/* eslint-disable @next/next/no-img-element */
export function Stamps() {
  const { state } = usePreview();
  const stamps = new Map(state.challenges.map((c) => [c.id, {
    id: c.id, short: c.short, cover: c.cover, categoryLabel: c.categoryLabel, count: 0,
  }]));
  for (const submission of state.submissions) {
    const stamp = stamps.get(submission.challenge) ?? {
      id: submission.challenge, short: submission.title, cover: submission.image, categoryLabel: "Past challenge", count: 0,
    };
    stamp.count++;
    stamps.set(stamp.id, stamp);
  }
  const challengeList = [...stamps.values()];
  const earned = challengeList.filter((c) => c.count > 0).length;

  return (
    <section className="stamps" aria-label={`My stamps: ${earned} of ${challengeList.length}`}>
      <span className="stamps-title">MY STAMPS</span>
      {challengeList.map((c) => {
        const count = c.count;
        return (
          <span key={c.id} className={`stamp${count ? " earned" : ""}`}>
            <img src={c.cover} alt="" />
            <span>
              {c.short}
              <small>{count ? (count === 1 ? "Stamped" : `Stamped · ${count} tries`) : c.categoryLabel}</small>
            </span>
          </span>
        );
      })}
    </section>
  );
}
