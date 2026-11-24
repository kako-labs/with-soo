"use client";

// 구독(Circle). 11/24: 일반 앱 카드 대신 "원"이 주인공인 화면.
// 가운데 SOO, 둘레 궤도에 팬들 사진이 천천히 돈다.
//   구독 전 = 원 + 가입 / 구독 후 = 궤도 안의 나 + SOO 둘레 고리(남은 답장) + 요청 원 + 투표 원
import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { challenges } from "@/lib/mock/challenges";
import { posts } from "@/lib/mock/community";
import { voteOptions } from "@/lib/mock/circle";
import { dayLabel, submittedAt } from "@/lib/records";
import { useOpenCompose } from "@/components/compose/useOpenCompose";
import { useOverlay } from "@/components/ui/Overlay";
import { useOpenMembership } from "./useOpenMembership";

/* eslint-disable @next/next/no-img-element */

const PRICE = "$3.99";

// 궤도에 놓을 팬 사진 (중복 없는 사진만)
const INNER = ["/assets/rice-2.jpg", "/assets/walk.jpg", "/assets/noodles.jpg"];
const OUTER = ["/assets/meal-2.jpg", "/assets/table.jpg", "/assets/rice-1.jpg", "/assets/meal-1.jpg", "/assets/chicken.jpg"];

function Orbit({ you, sent, replied }: { you?: string; sent?: number; replied?: number }) {
  const inner = you ? [you, ...INNER.slice(1)] : INNER;
  const place = (i: number, n: number, offset: number) => ({ "--a": `${(360 / n) * i + offset}deg` }) as CSSProperties;
  return (
    <div className="co-orbit" aria-hidden="true">
      <span className="co-glow g1" />
      <span className="co-glow g2" />
      <span className="co-ring r1" />
      <span className="co-ring r2" />
      <span className="co-ring r3" />
      <div className="co-track outer">
        {OUTER.map((src, i) => (
          <span key={src} className="co-sat sm" style={place(i, OUTER.length, 18)}>
            <img src={src} alt="" />
          </span>
        ))}
      </div>
      <div className="co-track inner">
        {inner.map((src, i) => (
          <span key={src + i} className={`co-sat ${you && i === 0 ? "you" : ""}`} style={place(i, inner.length, -30)}>
            <img src={src} alt="" />
            {you && i === 0 ? <b>You</b> : null}
          </span>
        ))}
      </div>
      {typeof sent === "number" ? <RepliedRing sent={sent} replied={replied ?? 0} /> : null}
      <span className="co-center">
        <img src="/assets/soo-story.jpg" alt="" />
      </span>
    </div>
  );
}

/** SOO 둘레의 고리: 보낸 사진 중 SOO가 답장한 만큼 빛난다 (횟수 제한 없음, 11/24) */
function RepliedRing({ sent, replied }: { sent: number; replied: number }) {
  const r = 46, c = 2 * Math.PI * r;
  const part = sent ? (replied / sent) * c : 0;
  return (
    <svg className="co-allow" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r={r} className="off" />
      {part > 0 ? (
        <circle cx="50" cy="50" r={r} className="on" strokeDasharray={`${part} ${c - part}`} strokeDashoffset={c / 4} />
      ) : null}
    </svg>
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
      <section className="co-stage">
        <Orbit />
        <div className="co-copy">
          <span className="co-eyebrow">SOO’S CIRCLE</span>
          <h1>
            Step inside
            <br />
            <em>Soo’s Circle.</em>
          </h1>
          <p>Send what you tried straight to Soo, as often as you like. She writes back when a moment speaks to her. And you help choose what we all try next.</p>
          <button className="co-join" onClick={() => openMembership()}>
            Join for {PRICE} <span>/ month</span>
          </button>
          <small>Sample pricing · no payment in this preview</small>
        </div>
      </section>

      <section className="co-perks">
        <div className="co-bubble">
          <Icon name="heart" />
          <strong>A direct line to Soo</strong>
          <span>Send your photos straight to Soo, as many as you like. She sends a note to the ones that speak to her.</span>
        </div>
        <div className="co-bubble alt">
          <Icon name="people" />
          <strong>Your say in what’s next</strong>
          <span>Vote on the next little thing we all try</span>
        </div>
      </section>

      <section className="co-path">
        {[
          ["Share a photo", "Try today’s challenge your way"],
          ["Send it to Soo", "Tick “send to Soo” when you share"],
          ["Maybe a note back", "When it speaks to her · on your story and in 🔔"],
        ].map(([t, s], i) => (
          <div key={t} className="co-step">
            <span>{i + 1}</span>
            <strong>{t}</strong>
            <small>{s}</small>
          </div>
        ))}
      </section>
    </div>
  );
}

function MyCircle() {
  const { state, hydrated, vote, leaveCircle } = usePreview();
  const openCompose = useOpenCompose();
  const { toast } = useOverlay();
  const requests = state.submissions.filter((s) => s.request).sort((a, b) => submittedAt(b) - submittedAt(a));
  const mine = state.submissions[0];
  const repliedCount = requests.filter((s) => state.creatorReplies?.["local:" + s.id]).length;
  const renews = hydrated
    ? new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : "";

  return (
    <div className="co">
      <section className="co-stage member">
        <Orbit you={mine?.image || posts[0].image} sent={requests.length} replied={repliedCount} />
        <div className="co-copy">
          <span className="co-eyebrow">YOU’RE IN SOO’S CIRCLE</span>
          <h1>
            <em>{requests.length}</em> sent to Soo
            <br />
            <em>{repliedCount}</em> {repliedCount === 1 ? "note" : "notes"} back
          </h1>
          <p>
            Send as many as you like. Soo replies to the moments that speak to her, so not every photo gets a note, and that’s okay.
          </p>
          <button className="co-join" onClick={() => openCompose({})}>
            <Icon name="camera" /> Share & send to Soo
          </button>
          <small>
            {PRICE} / month{renews ? ` · renews ${renews}` : ""} · sample, no payment
          </small>
        </div>
      </section>

      <section className="co-requests">
        <h2>Sent to Soo</h2>
        {requests.length ? (
          <div className="co-req-row">
            {requests.map((s) => {
              const reply = state.creatorReplies?.["local:" + s.id];
              const c = challenges[s.challenge];
              return (
                <article key={s.id} className={`co-req ${reply ? "replied" : "waiting"}`}>
                  <span className="co-req-photo">
                    <img src={s.image || c?.cover} alt="" />
                    {reply ? <img className="co-req-soo" src="/assets/soo-story.jpg" alt="Note from Soo" /> : null}
                  </span>
                  <small>{dayLabel(submittedAt(s))} · {c?.short ?? s.title}</small>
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
              onClick={() => {
                vote(o.id);
                toast("Your vote is in.");
              }}
            >
              <img src={o.image} alt="" />
              <span>{o.title}</span>
            </button>
          ))}
        </div>
      </section>

      <button className="co-leave" onClick={() => leaveCircle()}>
        Leave Circle (preview)
      </button>
    </div>
  );
}
