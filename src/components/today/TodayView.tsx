"use client";

// 담당: Today·도전 담당. 시안의 renderToday (+ experienceToday) 를 옮긴다.
// experience.js가 있으면 시안은 experienceToday()만 그린다 — 그 결과를 그대로 옮김.
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { posts } from "@/lib/mock/community";
import { NextCards } from "@/components/challenge/NextCards";
import { useOpenChallenge } from "@/components/challenge/useOpenChallenge";
import { useOpenWatch } from "@/components/challenge/useOpenWatch";
import { useOpenProgressStory } from "@/components/challenge/useOpenProgressStory";
import { MomentsGrid } from "@/components/together/MomentsGrid";
import { VoteCard } from "@/components/circle/VoteCard";
import { useOpenPost } from "@/components/together/useOpenPost";
import { useOpenFilm } from "./useOpenFilm";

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

/** experience.js experienceProgressCard() */
function ProgressCard() {
  const openProgress = useOpenProgressStory();
  return (
    <section className="experience-progress">
      <div className="progress-photos">
        <figure>
          <img src="/assets/rice-1.jpg" alt="Reference photo for Olivia’s fictional first attempt" />
          <figcaption>
            FIRST LITTLE TRY <span>Dec 10</span>
          </figcaption>
        </figure>
        <figure>
          <img src="/assets/noodles.jpg" alt="Reference photo for Olivia’s fictional return" />
          <figcaption>
            SHE CAME BACK <span>Dec 19</span>
          </figcaption>
        </figure>
        <span className="between-flower">✳</span>
      </div>
      <div className="progress-copy">
        <span className="eyebrow">THE LITTLE DIFFERENCE SHE NOTICED</span>
        <h2>
          A first try.
          <br />
          <em>Then a little more you.</em>
        </h2>
        <p>
          Olivia made a comfort bowl. Then she came back and made it her own. A personal reply has a little more meaning
          when it sees the whole story.
        </p>
        <div className="reply-teaser">
          <span className="soo-avatar" />
          <div>
            <strong>A little note from Soo</strong>
            <small>Illustrative personal-reaction concept</small>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openProgress}>
          <Icon name="heart" />
          Open the connected story
        </button>
        <span className="sample-footnote">Fictional story · reference photos · no real creator reply</span>
      </div>
    </section>
  );
}

export function TodayView() {
  const { state, hydrated } = usePreview();
  const router = useRouter();
  const openChallenge = useOpenChallenge();
  const openWatch = useOpenWatch();
  const openPost = useOpenPost();
  const openFilm = useOpenFilm();
  const own = state.submissions.find((s) => s.privacy === "community");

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
          <p>One kitchen story. So many ways to make it your own.</p>
        </div>
      </div>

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
          <div className="our-scene-title">
            <span>AND FOUND A PLACE AT OURS.</span>
            <span className="sample-label">SAMPLE MOMENTS</span>
          </div>
          <div className="our-photo-grid">
            {posts.slice(0, 3).map((p) => (
              <button key={p.id} onClick={() => openPost(p.id)} aria-label={`Open ${p.name}’s sample version`}>
                <img src={p.image} alt={p.title} />
                <span>
                  {p.name}
                  <small>{p.label}</small>
                </span>
              </button>
            ))}
            <button
              className="your-place"
              onClick={() => (own ? go("/me") : openChallenge("comfort"))}
              aria-label={own ? "Open your local shared moment" : "Make your own version"}
            >
              {own ? (
                <img src={own.image || "/assets/rice-1.jpg"} alt="Your locally shared preview" />
              ) : (
                <span className="place-flower">✳</span>
              )}
              <span>
                <strong>{own ? "Your little moment" : "There’s a place for you."}</strong>
                <small>{own ? "Shared in this browser’s preview" : "Your version belongs here."}</small>
              </span>
            </button>
          </div>
        </div>
        <div className="hero-invite">
          <div>
            <span className="eyebrow">A CHALLENGE WE COULD TRY TOGETHER</span>
            <strong>Your kind of comfort bowl.</strong>
            <span>Cook along, use what you have, or make a small start.</span>
          </div>
          <div>
            <button className="btn btn-secondary" onClick={openFilm}>
              <Icon name="play" />
              See our photo story
            </button>
            <button className="btn btn-primary" onClick={() => openChallenge("comfort")}>
              <Icon name="plus" />
              Make my version
            </button>
          </div>
        </div>
      </section>

      <div className="experience-loop">
        <span>
          <Icon name="sun" />
          Her little moment
        </span>
        <i />
        <span>
          <Icon name="camera" />
          Your own version
        </span>
        <i />
        <span>
          <Icon name="heart" />
          A moment back
        </span>
      </div>

      <ProgressCard />

      <section className="experience-community">
        <div className="section-heading">
          <div>
            <h2>
              Different versions. <em>The same little beginning.</em>
            </h2>
            <p>First tries, happy accidents, and the times we came back.</p>
          </div>
          <button className="text-button" onClick={() => go("/together")}>
            See all moments
          </button>
        </div>
        <MomentsGrid limit={3} />
      </section>

      <section className="episode-invite">
        <div className="episode-strip">
          {["/assets/rice-2.jpg", "/assets/rice-1.jpg", "/assets/noodles.jpg"].map((src) => (
            <img key={src} src={src} alt="Reference image for an illustrative community episode" />
          ))}
        </div>
        <div>
          <span className="eyebrow">OUR MOMENTS CAN BECOME THE NEXT STORY</span>
          <h2>
            From your table
            <br />
            <em>to a story we share.</em>
          </h2>
          <p>
            With your separate permission, your attempt could become part of a future review. Sharing in the app and
            appearing on YouTube are your own choices.
          </p>
          <button className="text-button" onClick={() => go("/studio")}>
            Explore the creator preview
          </button>
        </div>
      </section>

      <div className="experience-lower">
        <section>
          <div className="section-heading">
            <h2>A little more to try</h2>
            <small>Earlier challenges stay open.</small>
          </div>
          <NextCards />
        </section>
        <aside>
          <VoteCard />
        </aside>
      </div>

      {/* mobile-compose.js composeSyncRoute — 시안처럼 body 끝에 붙인다.
          (.view-in 애니메이션의 transform 안에 두면 position:fixed가 깨짐) CSS가 모바일에서만 보여 준다. */}
      {hydrated &&
        createPortal(
          <div className="mobile-join">
            <span>
              YOUR COMFORT BOWL<small>A little moment, your own way.</small>
            </span>
            <button className="btn btn-primary" onClick={() => openChallenge("comfort")}>
              <ComposeCameraIcon />
              Make my version
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}
