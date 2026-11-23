"use client";

// 담당: Today·도전 담당. 여러 화면이 같이 쓰는 컴포넌트 — 이름·props 모양은 바꾸지 말 것.
// 시안: app.js nextCards() — 다른 도전 카드 목록
import { Icon } from "@/components/ui/Icon";
import { challenges } from "@/lib/mock/challenges";
import { useOpenChallenge } from "./useOpenChallenge";

export function NextCards() {
  const openChallenge = useOpenChallenge();
  return (
    <section className="up-next">
      <div className="section-heading">
        <h2>A little more to look forward to</h2>
        <span className="sample-label">COMING UP</span>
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
              <Icon name="bookmark" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
