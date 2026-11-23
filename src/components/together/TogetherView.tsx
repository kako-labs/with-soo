"use client";

// 함께(커뮤니티): 도전별로 다른 사람들이 올린 사진을 모아 본다. 좋아요.
// 내가 "Share with our table"로 올린 사진도 같이 보인다.
// (11/23 정리: 첫 시도/나만의 방식/재도전 필터는 뺐다)
import { useRouter } from "next/navigation";
import { challengeList } from "@/lib/mock/challenges";
import { posts } from "@/lib/mock/community";
import { usePreview } from "@/lib/preview-state";
import { useOpenChallenge } from "@/components/challenge/useOpenChallenge";
import { PostCard } from "./PostCard";
import { dayLabel, submittedAt } from "@/lib/records";

/* eslint-disable @next/next/no-img-element */

export function TogetherView() {
  const { state } = usePreview();
  const openChallenge = useOpenChallenge();
  const router = useRouter();
  const mine = state.submissions.filter((s) => s.privacy === "community");

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">SAME LITTLE THING, YOUR OWN WAY</div>
          <h1>
            Our little <em>moments.</em>
          </h1>
          <p>Different days, different homes. The same little things, tried together.</p>
        </div>
      </div>

      {challengeList.map((c) => {
        const own = mine.filter((s) => s.challenge === c.id);
        const others = posts.filter((p) => p.challenge === c.id);
        if (!own.length && !others.length) return null;
        return (
          <section className="wide-community challenge-feed" key={c.id}>
            <div className="section-heading">
              <div>
                <h2>{c.short}</h2>
                <p>
                  {c.categoryLabel} · {own.length + others.length} {own.length + others.length === 1 ? "moment" : "moments"}
                </p>
              </div>
              <button className="text-button" onClick={() => openChallenge(c.id)}>
                Try this one
              </button>
            </div>
            <div className="moment-grid">
              {own.map((s) => (
                <article className="moment-card card" key={s.id}>
                  <div
                    className="moment-visual"
                    role="link"
                    tabIndex={0}
                    aria-label="Open your moment in My story"
                    onClick={() => router.push("/me")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") router.push("/me");
                    }}
                  >
                    <img src={s.image || c.cover} alt={s.title} />
                  </div>
                  <div className="moment-body">
                    <div className="moment-author">
                      <span className="avatar olive">O</span>
                      <strong>You</strong>
                      <span>{dayLabel(submittedAt(s))}</span>
                    </div>
                    <p className="moment-title">{s.note || s.title}</p>
                  </div>
                </article>
              ))}
              {others.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
