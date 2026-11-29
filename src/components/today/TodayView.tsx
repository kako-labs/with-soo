"use client";

// Today(메인): 오늘의 도전 하나 + 바로 찍기 + 다른 사람 사진 몇 장 + 다른 도전.
// (11/23 정리: 진행 설명·흐름 줄·사진 스토리·리뷰 소개·투표는 뺐다)
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { todayParticipation } from "./participation";
import { NextCards } from "@/components/challenge/NextCards";
import { useOpenChallenge } from "@/components/challenge/useOpenChallenge";
import { useOpenWatch } from "@/components/challenge/useOpenWatch";
import { useOpenPost } from "@/components/together/useOpenPost";
import { useOpenCompose } from "@/components/compose/useOpenCompose";

/* eslint-disable @next/next/no-img-element */

/** mobile-compose.js composeCameraIcon() */
function ComposeCameraIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 6 9.5 3h5L16 6h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="12.5" r="4" />
    </svg>
  );
}

export function TodayView() {
  const { state, hydrated } = usePreview();
  const router = useRouter();
  const openChallenge = useOpenChallenge();
  const openWatch = useOpenWatch();
  const openPost = useOpenPost();
  const openCompose = useOpenCompose();
  const featured = state.challenges[0];
  if (!featured) return <p className="empty-state">There are no open challenges yet.</p>;
  const { own, joined, thisWeek } = todayParticipation(state, featured.id);
  const posts = state.community.filter((p) => p.challenge === featured.id && !p.mine);
  const pick = posts.find((p) => p.sooPick);
  const others = posts.filter((p) => p !== pick).slice(0, 4);
  const comfort = featured.id === "comfort";

  const go = (href: string) => {
    router.push(href);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">WITH SOO, IN REAL LIFE</div>
          <h1>
            A little of her day.
            <br />
            <em>A little of yours.</em>
          </h1>
          <p>One little thing from Soo’s day. So many ways to make it your own.</p>
        </div>
      </div>

      <section className="together-hero">
        <div className="soo-scene">
          <img src={featured.image} alt={featured.title} />
          <div className="scene-shade" />
          <span className="scene-label">{comfort ? "IT STARTED AT SOO’S TABLE" : featured.categoryLabel}</span>
          {comfort && <button className="scene-play" onClick={openWatch} aria-label="Watch Soo’s original kitchen story">
            <Icon name="play" />
          </button>}
          <div className="scene-bottom">
            <span className="soo-avatar" />
            <div>
              <strong>{featured.title}</strong>
              <small>{comfort ? "Inspired by Soo’s original kitchen story" : featured.categoryLabel}</small>
            </div>
          </div>
        </div>
        <div className="our-scene">
          {/* 다른 사람들이 한 것 — 몇 명이 / 어떻게 다르게 / SOO가 본 것 (11/24) */}
          <div className="table-head">
            <div className="table-faces" aria-hidden="true">
              {posts.slice(0, 5).map((p) => (
                <span key={p.id} className={`avatar ${p.color}`}>{p.initial}</span>
              ))}
            </div>
            <div>
              <strong>{joined ? joined : thisWeek} {(joined || thisWeek) === 1 ? "person" : "people"} shared {joined ? "today" : "this week"}</strong>
              <small>Public photos from this challenge</small>
            </div>
          </div>
          <div className="table-mosaic" data-empty={!posts.length || undefined} data-single={posts.length === 1 || undefined}>
            {!posts.length && <p className="empty-state">Photos from other fans will appear here.</p>}
            {pick ? (
              <button className="mosaic-pick" onClick={() => openPost(pick.id)} aria-label={`Open ${pick.name}’s moment, Soo’s pick`}>
                <img src={pick.image} alt={pick.title} />
                <span className="pick-badge">♡ Soo’s pick{pick.sample ? " · Sample" : ""}</span>
                <span className="pick-note">
                  <span className="soo-avatar" />
                  <span>“{pick.sooPick}”</span>
                </span>
              </button>
            ) : null}
            {others.map((p) => (
              <button key={p.id} className="mosaic-tile" onClick={() => openPost(p.id)} aria-label={`Open ${p.name}’s moment`}>
                <img src={p.image} alt={p.title} />
                <span className="twist">{p.twist || p.title}{p.sample ? " · Sample" : ""}</span>
              </button>
            ))}
          </div>
          {/* 내 자리 — 다른 팬 사진과 섞이지 않게 따로 (11/24) */}
          <button
            className={`my-turn${own ? " done" : ""}`}
            onClick={() => (own ? go(`/me?moment=${encodeURIComponent(own.id)}`) : openCompose({ challengeId: featured.id }))}
          >
            {own ? (
              <img src={own.image || featured.cover} alt="Your saved moment" />
            ) : (
              <span className="my-turn-avatar">Y</span>
            )}
            <span className="my-turn-text">
              <small>{own ? "YOUR SAVED MOMENT" : "YOUR TURN"}</small>
              <strong>{own ? (own.privacy === "private" ? "Kept in your story." : "Your photo is here, too.") : "Add your version here."}</strong>
            </span>
            <span className="my-turn-action">{own ? "See it" : "+ Add photo"}
            </span>
          </button>
        </div>
        <div className="hero-invite">
          <div>
            <span className="eyebrow">A CHALLENGE WE COULD TRY TOGETHER</span>
            <strong>{featured.short}</strong>
            <span>Take a photo when you’re done. A small version counts, too.</span>
          </div>
          <div>
            <button className="btn btn-secondary" onClick={() => openChallenge(featured.id)}>
              <Icon name="book" />
              {comfort ? "How to make it" : "See the challenge"}
            </button>
            <button className="btn btn-primary" onClick={() => openCompose({ challengeId: featured.id })}>
              <Icon name="camera" />
              Share my photo
            </button>
          </div>
        </div>
      </section>

      <NextCards />

      {/* mobile-compose.js composeSyncRoute — 시안처럼 body 끝에 붙인다.
          (.view-in 애니메이션의 transform 안에 두면 position:fixed가 깨짐) CSS가 모바일에서만 보여 준다. */}
      {hydrated &&
        createPortal(
          <div className="mobile-join">
            <span>
              {featured.short}<small>A little moment, your own way.</small>
            </span>
            <button className="btn btn-primary" onClick={() => openCompose({ challengeId: featured.id })}>
              <ComposeCameraIcon />
              Make my version
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}
