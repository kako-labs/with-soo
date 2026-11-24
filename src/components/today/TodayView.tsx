"use client";

// Today(메인): 오늘의 도전 하나 + 바로 찍기 + 다른 사람 사진 몇 장 + 다른 도전.
// (11/23 정리: 진행 설명·흐름 줄·사진 스토리·리뷰 소개·투표는 뺐다)
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { posts, sampleJoinedToday } from "@/lib/mock/community";
import { challenges } from "@/lib/mock/challenges";
import { momentHref } from "@/lib/records";
import { NextCards } from "@/components/challenge/NextCards";
import { useOpenChallenge } from "@/components/challenge/useOpenChallenge";
import { useOpenWatch } from "@/components/challenge/useOpenWatch";
import { useOpenPost } from "@/components/together/useOpenPost";
import { useOpenCompose } from "@/components/compose/useOpenCompose";
import styles from "./TodayView.module.css";

/* eslint-disable @next/next/no-img-element */

export function TodayView() {
  const { state } = usePreview();
  const challenge = challenges.comfort;
  const router = useRouter();
  const openChallenge = useOpenChallenge();
  const openWatch = useOpenWatch();
  const openPost = useOpenPost();
  const openCompose = useOpenCompose();
  const own = state.submissions.find((s) => s.challenge === challenge.id && s.privacy === "community");
  const comfortPosts = posts.filter((p) => p.challenge === "comfort");
  const pick = comfortPosts.find((p) => p.sooPick);
  const others = comfortPosts.filter((p) => p !== pick && p.twist).slice(0, 4);
  const joined = sampleJoinedToday.comfort + (own ? 1 : 0);

  const sharePhoto = () => openCompose({ challengeId: challenge.id });

  return (
    <>
      <header className={styles.intro}>
        <span className={styles.eyebrow}>Today with Soo</span>
        <h1>{challenge.short}</h1>
        <p>Make kimchi fried rice with what you have, then share your bowl.</p>
        <div className={styles.actions}>
          <button className="btn btn-secondary" onClick={() => openChallenge(challenge.id)}>
            <Icon name="book" />
            How to make it
          </button>
          <button className="btn btn-primary" onClick={sharePhoto}>
            <Icon name="camera" />
            Share my photo
          </button>
        </div>
      </header>

      <section className="together-hero">
        <div className="soo-scene">
          <img src="/assets/soo-cooking.jpg" alt="Soo at her table in her original published video" />
          <div className="scene-shade" />
          <span className="scene-label">IT STARTED AT SOO’S TABLE</span>
          <button className="scene-play" onClick={openWatch} aria-label="Watch Soo’s original kitchen story">
            <Icon name="play" />
          </button>
          <div className="scene-bottom">
            <span className="soo-avatar" />
            <div>
              <strong>A little comfort, made together.</strong>
              <small>Inspired by Soo’s original kitchen story</small>
            </div>
          </div>
        </div>
        <div className="our-scene">
          {/* 다른 사람들이 한 것 — 몇 명이 / 어떻게 다르게 / SOO가 본 것 (11/24) */}
          <div className="table-head">
            <div className="table-faces" aria-hidden="true">
              {comfortPosts.slice(0, 5).map((p) => (
                <span key={p.id} className={`avatar ${p.color}`}>{p.initial}</span>
              ))}
            </div>
            <div>
              <strong>{joined} tables joined today</strong>
              <small>Same bowl, everyone’s own way · sample</small>
            </div>
          </div>
          <div className="table-mosaic">
            {pick ? (
              <button className="mosaic-pick" onClick={() => openPost(pick.id)} aria-label={`Open ${pick.name}’s moment, Soo’s pick`}>
                <img src={pick.image} alt={pick.title} />
                <span className="pick-badge">♡ Soo’s pick</span>
                <span className="pick-note">
                  <span className="soo-avatar" />
                  <span>“{pick.sooPick}”</span>
                </span>
              </button>
            ) : null}
            {others.map((p) => (
              <button key={p.id} className="mosaic-tile" onClick={() => openPost(p.id)} aria-label={`Open ${p.name}’s moment`}>
                <img src={p.image} alt={p.title} />
                <span className="twist">{p.twist}</span>
              </button>
            ))}
          </div>
          {/* 내 자리 — 다른 팬 사진과 섞이지 않게 따로 (11/24) */}
          <button
            className={`my-turn${own ? " done" : ""}`}
            onClick={() => (own ? router.push(momentHref(own.id)) : sharePhoto())}
          >
            {own ? (
              <img src={own.image || "/assets/rice-1.jpg"} alt="Your shared moment" />
            ) : (
              <span className="my-turn-avatar">O</span>
            )}
            <span className="my-turn-text">
              <small>{own ? "YOU’RE AT THE TABLE" : "YOUR TURN"}</small>
              <strong>{own ? "Your bowl is here, too." : "Add your version here."}</strong>
            </span>
            <span className="my-turn-action">{own ? "See it" : "+ Add photo"}
            </span>
          </button>
        </div>
      </section>

      <NextCards />
    </>
  );
}
