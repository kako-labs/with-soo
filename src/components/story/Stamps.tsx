"use client";

// 스탬프 (11/23): 도전마다 한 번이라도 사진을 올리면 그 도전의 스탬프가 찍힌다.
// 다시 올리면 횟수만 늘어난다. 강제·연속 기록(streak)은 없다.
import { challengeList } from "@/lib/mock/challenges";
import { usePreview } from "@/lib/preview-state";

/* eslint-disable @next/next/no-img-element */
export function Stamps() {
  const { state } = usePreview();
  const earned = challengeList.filter((c) => state.submissions.some((s) => s.challenge === c.id)).length;

  return (
    <section className="stamps" aria-label={`My stamps: ${earned} of ${challengeList.length}`}>
      <span className="stamps-title">MY STAMPS</span>
      {challengeList.map((c) => {
        const count = state.submissions.filter((s) => s.challenge === c.id).length;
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
