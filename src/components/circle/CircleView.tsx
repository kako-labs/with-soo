"use client";

// 구독(Circle).
// 11/25 v3: 궤도 원 대신 "회원 카드 + SOO가 쓴 note 한 장"이 주인공 (사용자: "이것도 사실 별로야").
//   레퍼런스: 멤버십 카드 디자인(카드 한 장이 소속감을 준다) + 손편지처럼 겹친 note.
//   구독 전 = 이름이 비어 있는 카드 + 가입 / 구독 후 = 내 이름이 찍힌 카드 + 최근 note + 숫자 3개
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { useState } from "react";
import { usePollOptions } from "./usePollOptions";
import { sampleMembers } from "@/lib/mock/chat";
import { dayLabel, submittedAt } from "@/lib/records";
import { useOpenCompose } from "@/components/compose/useOpenCompose";
import { useOverlay } from "@/components/ui/Overlay";
import { useOpenMembership } from "./useOpenMembership";
import Link from "next/link";

/* eslint-disable @next/next/no-img-element */

const PRICE = "$3.99";

/** 회원 카드 + 뒤에 겹친 SOO의 note */
function MemberCard({ name, note, empty }: { name?: string; note?: string; empty?: boolean }) {
  return (
    <div className={`mc-visual ${empty ? "empty" : ""}`} aria-hidden="true">
      <div className="mc-note">
        <small>A NOTE FROM SOO</small>
        <p>{note ? `“${note}”` : "“When a moment speaks to me, I write back. It might be yours.”"}</p>
        <span>— Soo</span>
      </div>
      <div className="mc-card">
        <div className="mc-card-top">
          <span className="mc-logo">
            with <b>soo</b>.
          </span>
          <span className="mc-tier">CIRCLE</span>
        </div>
        <img className="mc-face" src="/assets/soo-story.jpg" alt="" />
        <div className="mc-card-name">{name ?? "Your name"}</div>
        <div className="mc-card-row">
          <span>
            <small>MEMBERSHIP</small>
            {empty ? "—" : "Circle"}
          </span>
          <span>
            <small>MODE</small>
            Preview
          </span>
        </div>
        <i className="mc-sheen" />
      </div>
    </div>
  );
}

export function CircleView() {
  const { state } = usePreview();
  return state.circle ? <MyCircle /> : <JoinCircle />;
}

function JoinCircle() {
  const openMembership = useOpenMembership();
  return (
    <div className="co">
      <section className="mc-stage">
        <MemberCard empty />
        <div className="mc-copy">
          <span className="co-eyebrow">SOO’S CIRCLE</span>
          <h1>
            A little closer
            <br />
            <em>to Soo.</em>
          </h1>
          <p>Send what you tried straight to Soo, as often as you like. She writes back when a moment speaks to her. Talk it through with other members in the lounge, and help choose what we all try next.</p>
          <div className="co-actions">
            <button className="co-join" onClick={() => openMembership()}>
              Join for {PRICE} <span>/ month</span>
            </button>
          </div>
          <small className="mc-fine">Sample pricing · no payment in this preview</small>
        </div>
      </section>

      <section className="mc-perks">
        {[
          ["heart", "A direct line to Soo", "Send your photos straight to Soo, as many as you like. She sends a note to the ones that speak to her."],
          ["message", "The Circle lounge", "A members-only room. Soo opens each conversation with a question."],
          ["people", "Your say in what’s next", "Vote on the next little thing we all try."],
        ].map(([icon, t, s], i) => (
          <div key={t} className="mc-perk">
            <span className="mc-perk-n">0{i + 1}</span>
            <Icon name={icon as "heart"} />
            <strong>{t}</strong>
            <p>{s}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

function MyCircle() {
  const { state, vote, leaveCircle } = usePreview();
  const voteOptions = usePollOptions();
  const openCompose = useOpenCompose();
  const { toast } = useOverlay();
  const requests = state.submissions.filter((s) => s.request).sort((a, b) => submittedAt(b) - submittedAt(a));
  const replied = requests.filter((s) => state.creatorReplies?.["local:" + s.id]);
  const latestNote = replied[0] ? state.creatorReplies["local:" + replied[0].id] : undefined;
  const [pending, setPending] = useState<"vote" | "leave" | null>(null);
  const [error, setError] = useState("");
  async function saveVote(id: string) {
    if (pending) return;
    setError("");
    setPending("vote");
    const ok = await vote(id);
    setPending(null);
    if (ok) toast("Your vote is in.");
    else setError("Your vote could not be saved. Choose an option to try again.");
  }
  async function leave() {
    if (pending) return;
    setError("");
    setPending("leave");
    const ok = await leaveCircle();
    setPending(null);
    if (ok) toast("You left the Circle preview.");
    else setError("Your membership could not be updated. Please try again.");
  }
  const here = sampleMembers.filter((m) => m.online);

  return (
    <div className="co">
      <section className="mc-stage member">
        <MemberCard name="You" note={latestNote} />
        <div className="mc-copy">
          <span className="co-eyebrow">YOU’RE IN SOO’S CIRCLE</span>
          <h1>
            Welcome back
            <br />
            <em>to the Circle.</em>
          </h1>
          <div className="mc-stats">
            <div>
              <strong>{requests.length}</strong>
              <small>sent to Soo</small>
            </div>
            <div>
              <strong>{replied.length}</strong>
              <small>{replied.length === 1 ? "note back" : "notes back"}</small>
            </div>
            <div>
              <strong>{state.vote ? "1" : "0"}</strong>
              <small>vote cast</small>
            </div>
          </div>
          <p>Send as many as you like. Soo writes back to the moments that speak to her, so not every photo gets a note, and that’s okay.</p>
          <div className="co-actions">
            <button className="co-join" onClick={() => openCompose({})}>
              <Icon name="camera" /> Share & send to Soo
            </button>
            <Link className="mc-lounge" href="/lounge">
              <span className="mc-lounge-faces">
                {here.slice(0, 3).map((m) => (
                  <span key={m.name} className={`avatar ${m.color}`}>
                    {m.initial}
                  </span>
                ))}
              </span>
              <span>
                <strong>The lounge</strong>
                <small>Sample members</small>
              </span>
              <span className="mc-arrow">→</span>
            </Link>
          </div>
          <small className="mc-fine">Sample membership · no payment in this preview</small>
        </div>
      </section>

      <section className="co-requests">
        <h2>Sent to Soo</h2>
        {requests.length ? (
          <div className="co-req-row">
            {requests.map((s) => {
              const reply = state.creatorReplies?.["local:" + s.id];
              const c = state.challenges.find((challenge) => challenge.id === s.challenge);
              return (
                <article key={s.id} className={`co-req ${reply ? "replied" : "waiting"}`}>
                  <span className="co-req-photo">
                    <img src={s.image || c?.cover} alt="" />
                    {reply ? <img className="co-req-soo" src="/assets/soo-story.jpg" alt="Note from Soo" /> : null}
                  </span>
                  <small>
                    {dayLabel(submittedAt(s))} · {c?.short ?? s.title}
                  </small>
                  {reply ? <p>“{reply}”</p> : <p className="wait">With Soo</p>}
                </article>
              );
            })}
          </div>
        ) : (
          <p className="co-empty">Photos you send to Soo appear here as little circles.</p>
        )}
      </section>

      <section className="co-vote">
        <h2>What should we try next?</h2>
        <div className="co-vote-row">
          {voteOptions.map((o) => (
            <button
              key={o.id}
              className={`co-vote-opt ${state.vote === o.id ? "picked" : ""}`}
              aria-pressed={state.vote === o.id}
              disabled={pending !== null}
              onClick={() => void saveVote(o.id)}
            >
              <img src={o.image} alt="" />
              <span>{o.title}</span>
            </button>
          ))}
        </div>
      </section>

      {error && <p className="form-error" role="alert">{error}</p>}
      {pending === "vote" && <p role="status">Saving your vote…</p>}
      <button className="co-leave" disabled={pending !== null} onClick={leave}>
        {pending === "leave" ? "Leaving…" : "Leave Circle (preview)"}
      </button>
    </div>
  );
}
