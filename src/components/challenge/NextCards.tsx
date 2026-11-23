"use client";

// 다른 도전 카드 (지난 도전도 계속 참여할 수 있다)
import { challenges } from "@/lib/mock/challenges";
import { useOpenChallenge } from "./useOpenChallenge";

export function NextCards() {
  const openChallenge = useOpenChallenge();
  return (
    <section className="up-next">
      <div className="section-heading">
        <h2>A little more to try</h2>
        <span className="sample-label">EARLIER CHALLENGES STAY OPEN</span>
      </div>
      <div className="next-grid">
        {["walk", "note"].map((id) => {
          const c = challenges[id];
          return (
            <button key={id} className="next-card" onClick={() => openChallenge(id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.cover} alt="" />
              <div>
                <small>{c.categoryLabel}</small>
                <strong>{c.short}</strong>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
