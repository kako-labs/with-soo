"use client";

// 담당: Circle·Studio 담당. 여러 화면이 같이 쓰는 컴포넌트 — 이름·props 모양은 바꾸지 말 것.
// 시안: app.js voteCard() + 'vote' 액션
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { usePreview } from "@/lib/preview-state";
import { usePollOptions } from "./usePollOptions";
import { useOpenMembership } from "./useOpenMembership";

export function VoteCard() {
  const { state, vote: saveVote } = usePreview();
  const voteOptions = usePollOptions();
  const { toast } = useOverlay();
  const openMembership = useOpenMembership();

  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const vote = async (id: string) => {
    if (pending) return;
    if (!state.circle) {
      openMembership();
      return;
    }
    setError(false);
    setPending(true);
    const ok = await saveVote(id);
    setPending(false);
    if (ok) toast("Your little say is saved.");
    else setError(true);
  };

  return (
    <section className="vote-card card">
      <div className="eyebrow">A VOICE IN WHAT’S NEXT</div>
      <h3>
        What should we
        <br />
        try together next?
      </h3>
      <p>
        A little fresh air, or a little time for you?
        <br />
        Help Soo choose our next moment.
      </p>
      {voteOptions.map((o) => (
        <button
          key={o.id}
          className={`vote-option ${state.vote === o.id ? "selected" : ""}`}
          aria-pressed={state.vote === o.id}
          disabled={pending} onClick={() => vote(o.id)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- 시안과 같은 <img> */}
          <img src={o.image} alt="" />
          <strong>{o.title}</strong>
          <span className="vote-ring"></span>
        </button>
      ))}
      {error && <p role="alert">Your vote could not be saved. Please try again.</p>}
      <div className="vote-note">
        <Icon name={state.circle ? "check" : "circle"} />
        {pending ? "Saving…" : state.vote
          ? "Your choice is saved"
          : state.circle
            ? "Your Circle, your say"
            : "A little perk of Soo’s Circle"}
      </div>
    </section>
  );
}
