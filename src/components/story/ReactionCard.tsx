"use client";

// 담당: My story 담당. 여러 화면이 같이 쓰는 컴포넌트 — 이름·props 모양은 바꾸지 말 것.
// 시안: app.js reactionCard()
import { Icon } from "@/components/ui/Icon";
import { useOpenReaction } from "./useOpenReaction";

/* eslint-disable @next/next/no-img-element */

export function ReactionCard() {
  const openReaction = useOpenReaction();
  return (
    <section className="reaction-card card">
      <div className="eyebrow">
        A LITTLE CLOSER<span className="sample-label">PREVIEW</span>
      </div>
      <h2>
        Your little moment.
        <br />
        <em>Seen by Soo.</em>
      </h2>
      <div className="reaction-art">
        <img className="reaction-portrait" src="/assets/soo-story.jpg" alt="Soo, pictured outdoors" />
        <span className="reaction-heart">
          <Icon name="heart" />
        </span>
        <img className="reaction-mini" src="/assets/rice-2.jpg" alt="A community comfort bowl" />
      </div>
      <p>
        Make something your own.
        <br />
        Hear something back from her.
      </p>
      <button className="btn" onClick={() => openReaction()}>
        <Icon name="play" />
        Open a personal reaction
      </button>
    </section>
  );
}
