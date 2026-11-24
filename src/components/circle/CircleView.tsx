"use client";

// 구독(Circle). 11/24: 구독 전 = 소개·가입, 구독 후 = 「내 Circle」(남은 반응 요청 · 요청 현황 · 투표 · 다음 결제일)
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { challenges } from "@/lib/mock/challenges";
import { REACTIONS_PER_MONTH, dayLabel, reactionsLeft, submittedAt } from "@/lib/records";
import { useOpenCompose } from "@/components/compose/useOpenCompose";
import { useOpenMembership } from "./useOpenMembership";
import { VoteCard } from "./VoteCard";

/* eslint-disable @next/next/no-img-element */

const PRICE = "$3.99";

export function CircleView() {
  const { state } = usePreview();
  return state.circle ? <MyCircle /> : <JoinCircle />;
}

/** 구독 전: 무엇을 받는지 한눈에 + 가입 */
function JoinCircle() {
  const openMembership = useOpenMembership();
  return (
    <div className="cx">
      <section className="cx-hero">
        <div className="cx-hero-copy">
          <span className="cx-eyebrow">SOO’S CIRCLE</span>
          <h1>
            Your moment,
            <br />
            <em>seen by Soo.</em>
          </h1>
          <p>Share what you tried. Soo looks at it and writes back to you, personally. And you help choose what we all try next.</p>
          <div className="cx-price">
            <strong>{PRICE}</strong>
            <span>a month · sample pricing</span>
          </div>
          <button className="btn btn-primary cx-join" onClick={() => openMembership()}>
            <Icon name="circle" />
            Join Soo’s Circle
          </button>
          <small className="cx-fine">Free: challenges, sharing photos, cheering others on. Circle adds Soo’s reply and your vote.</small>
        </div>

        {/* 받게 될 것을 그림으로: 내 사진 + SOO 한마디 */}
        <div className="cx-preview" aria-hidden="true">
          <div className="cx-photo-card">
            <img src="/assets/noodles.jpg" alt="" />
            <span className="cx-photo-meta">Your bowl · Dec 19</span>
          </div>
          <div className="cx-note-card">
            <div className="cx-note-head">
              <img src="/assets/soo-story.jpg" alt="" />
              <span>
                <strong>Soo</strong>
                <small>replied to your moment</small>
              </span>
            </div>
            <p>“Noodles instead of rice? I love that you made it yours. That’s exactly the point.”</p>
          </div>
        </div>
      </section>

      <section className="cx-perks">
        <article>
          <span className="cx-perk-icon"><Icon name="heart" /></span>
          <h3>A reply, just for you</h3>
          <p>Ask Soo to look at a photo you shared. She writes back within 7 days.</p>
          <span className="cx-tag">{REACTIONS_PER_MONTH} requests a month</span>
        </article>
        <article>
          <span className="cx-perk-icon"><Icon name="people" /></span>
          <h3>Your say in what’s next</h3>
          <p>Vote on the next little thing we’ll all try together.</p>
          <span className="cx-tag">Every new challenge</span>
        </article>
      </section>

      <section className="cx-steps">
        <h2>How it works</h2>
        <ol>
          <li><span>1</span><strong>Share a photo</strong><small>Try today’s challenge your way.</small></li>
          <li><span>2</span><strong>Ask Soo</strong><small>Tick “ask Soo to react” when you share.</small></li>
          <li><span>3</span><strong>Soo writes back</strong><small>Find her note on your story and in 🔔.</small></li>
        </ol>
      </section>
    </div>
  );
}

/** 구독 후: 내 Circle */
function MyCircle() {
  const { state, hydrated, leaveCircle } = usePreview();
  const openCompose = useOpenCompose();
  const left = reactionsLeft(state);
  const used = REACTIONS_PER_MONTH - left;
  const requests = state.submissions
    .filter((s) => s.request)
    .sort((a, b) => submittedAt(b) - submittedAt(a));
  // 다음 결제일은 브라우저에서만 계산 (서버 렌더와 날짜가 달라지지 않게)
  const renews = hydrated
    ? new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : "";

  return (
    <div className="cx">
      <section className="cx-member-head">
        <div>
          <span className="cx-eyebrow">SOO’S CIRCLE · MEMBER</span>
          <h1>
            Your <em>Circle.</em>
          </h1>
        </div>
        <div className="cx-plan">
          <span className="cx-plan-dot" />
          <span>
            <strong>{PRICE} / month</strong>
            <small>{renews ? `Renews ${renews} · sample, no payment` : "Sample, no payment"}</small>
          </span>
        </div>
      </section>

      <div className="cx-grid">
        <section className="cx-card cx-allowance">
          <span className="cx-card-label">SOO’S REPLIES THIS MONTH</span>
          <div className="cx-allow-row">
            <div className="cx-dots" aria-label={`${used} of ${REACTIONS_PER_MONTH} used`}>
              {Array.from({ length: REACTIONS_PER_MONTH }, (_, i) => (
                <span key={i} className={i < used ? "used" : ""} />
              ))}
            </div>
            <strong>
              {left} <span>of {REACTIONS_PER_MONTH} left</span>
            </strong>
          </div>
          <p>{left ? "Share a photo and tick “ask Soo to react”." : "You’ve used this month’s requests. New ones arrive on the 1st."}</p>
          <button className="btn btn-primary" disabled={!left} onClick={() => openCompose({})}>
            <Icon name="camera" />
            Share & ask Soo
          </button>
        </section>

        <section className="cx-card cx-requests">
          <span className="cx-card-label">YOUR REQUESTS</span>
          {requests.length ? (
            <ul>
              {requests.map((s) => {
                const reply = state.creatorReplies?.["local:" + s.id];
                const c = challenges[s.challenge];
                return (
                  <li key={s.id} className={reply ? "replied" : ""}>
                    <img src={s.image || c?.cover} alt="" />
                    <div>
                      <span className="cx-req-top">
                        <strong>{c?.short ?? s.title}</strong>
                        <small>{dayLabel(submittedAt(s))}</small>
                      </span>
                      {reply ? (
                        <p className="cx-reply">
                          <img src="/assets/soo-story.jpg" alt="Soo" />“{reply}”
                        </p>
                      ) : (
                        <p className="cx-waiting">
                          <Icon name="clock" />
                          Waiting for Soo · usually within 7 days
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="cx-empty">No requests yet. When you ask Soo about a photo, it shows up here.</p>
          )}
        </section>

        <div className="cx-vote">
          <VoteCard />
        </div>
      </div>
      <button className="cx-leave" onClick={() => leaveCircle()}>
        Leave Circle (preview)
      </button>
    </div>
  );
}
