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
import { REACTIONS_PER_MONTH, dayLabel, reactionsLeft, submittedAt } from "@/lib/records";
import { useOpenCompose } from "@/components/compose/useOpenCompose";
import { useOverlay } from "@/components/ui/Overlay";
import { useOpenMembership } from "./useOpenMembership";

/* eslint-disable @next/next/no-img-element */

const PRICE = "$3.99";

// 궤도에 놓을 팬 사진 (중복 없는 사진만)
const INNER = ["/assets/rice-2.jpg", "/assets/walk.jpg", "/assets/noodles.jpg"];
const OUTER = ["/assets/meal-2.jpg", "/assets/table.jpg", "/assets/rice-1.jpg", "/assets/meal-1.jpg", "/assets/chicken.jpg"];

function Orbit({ you, left }: { you?: string; left?: number }) {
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
      {typeof left === "number" ? <AllowanceRing left={left} /> : null}
      <span className="co-center">
        <img src="/assets/soo-story.jpg" alt="" />
      </span>
    </div>
  );
}

/** SOO 둘레의 고리: 이번 달 답장 (남은 칸은 빛나고, 쓴 칸은 옅게) */
function AllowanceRing({ left }: { left: number }) {
  const r = 46, c = 2 * Math.PI * r, gap = 6;
  const seg = c / REACTIONS_PER_MONTH - gap;
  return (
    <svg className="co-allow" viewBox="0 0 100 100">
      {Array.from({ length: REACTIONS_PER_MONTH }, (_, i) => (
        <circle
          key={i}
          cx="50"
          cy="50"
          r={r}
          className={i < left ? "on" : "off"}
          strokeDasharray={`${seg} ${c - seg}`}
          strokeDashoffset={-(i * (seg + gap)) + c / 4}
        />
      ))}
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
          <p>Share what you tried. Soo looks at it and writes back to you. And you help choose what we all try next.</p>
          <button className="co-join" onClick={() => openMembership()}>
            Join for {PRICE} <span>/ month</span>
          </button>
          <small>Sample pricing · no payment in this preview</small>
        </div>
      </section>

      <section className="co-perks">
        <div className="co-bubble">
          <Icon name="heart" />
          <strong>A reply, just for you</strong>
          <span>Soo writes back to your photo · {REACTIONS_PER_MONTH} a month, within 7 days</span>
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
          ["Ask Soo", "Tick “ask Soo to react”"],
          ["Soo writes back", "On your story and in 🔔"],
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
  const left = reactionsLeft(state);
  const requests = state.submissions.filter((s) => s.request).sort((a, b) => submittedAt(b) - submittedAt(a));
  const mine = state.submissions[0];
  const renews = hydrated
    ? new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : "";

  return (
    <div className="co">
      <section className="co-stage member">
        <Orbit you={mine?.image || posts[0].image} left={left} />
        <div className="co-copy">
          <span className="co-eyebrow">YOU’RE IN SOO’S CIRCLE</span>
          <h1>
            <em>{left}</em> of {REACTIONS_PER_MONTH}
            <br />
            replies left
          </h1>
          <p>
            {left
              ? "Share a photo and tick “ask Soo to react”. She writes back within 7 days."
              : "You’ve used this month’s replies. New ones arrive on the 1st."}
          </p>
          <button className="co-join" disabled={!left} onClick={() => openCompose({})}>
            <Icon name="camera" /> Share & ask Soo
          </button>
          <small>
            {PRICE} / month{renews ? ` · renews ${renews}` : ""} · sample, no payment
          </small>
        </div>
      </section>

      <section className="co-requests">
        <h2>Your requests</h2>
        {requests.length ? (
          <div className="co-req-row">
            {requests.map((s) => {
              const reply = state.creatorReplies?.["local:" + s.id];
              const c = challenges[s.challenge];
              return (
                <article key={s.id} className={`co-req ${reply ? "replied" : "waiting"}`}>
                  <span className="co-req-photo">
                    <img src={s.image || c?.cover} alt="" />
                    {reply ? <img className="co-req-soo" src="/assets/soo-story.jpg" alt="Soo replied" /> : null}
                  </span>
                  <small>{dayLabel(submittedAt(s))} · {c?.short ?? s.title}</small>
                  {reply ? <p>“{reply}”</p> : <p className="wait">Waiting for Soo…</p>}
                </article>
              );
            })}
          </div>
        ) : (
          <p className="co-empty">When you ask Soo about a photo, it appears here as a little circle.</p>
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
