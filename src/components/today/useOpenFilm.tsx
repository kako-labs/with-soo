"use client";

// 시안 experience.js experienceFilm / renderExperienceFilm / stopExperienceFilm
// ("See our photo story" — 장면 4개를 1.7초마다 넘기는 사진 이야기)
import { useCallback, useEffect, useRef, useState } from "react";
import { useOverlay } from "@/components/ui/Overlay";
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { posts } from "@/lib/mock/community";
import { useOpenChallenge } from "@/components/challenge/useOpenChallenge";

/* eslint-disable @next/next/no-img-element */

const SCENES = 4;

function Scene({ index }: { index: number }) {
  const { state } = usePreview();
  const own = state.submissions.find((s) => s.privacy === "community");
  if (index === 0)
    return (
      <div className="film-single soo-film">
        <img src="/assets/soo-cooking.jpg" alt="Soo’s original kitchen story" />
        <span>It started with a little of her day.</span>
      </div>
    );
  if (index === 1)
    return (
      <div className="film-grid">
        {posts.slice(0, 4).map((p) => (
          <img key={p.id} src={p.image} alt={p.title} />
        ))}
        <span>And became a little of ours.</span>
      </div>
    );
  if (index === 2)
    return (
      <div className="film-single">
        <img
          src={own?.image || "/assets/rice-1.jpg"}
          alt={own ? "Your locally shared sample" : "A fictional first attempt"}
        />
        <span>{own ? "Your shared little moment belongs, too." : "There is a little place for you, too."}</span>
      </div>
    );
  return (
    <div className="film-grid film-return">
      <img src="/assets/rice-1.jpg" alt="Fictional first attempt" />
      <img src="/assets/noodles.jpg" alt="Fictional return" />
      <span>A first try. A return. A little moment back.</span>
    </div>
  );
}

function FilmBody() {
  const [scene, setScene] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  // 창이 닫히거나 다른 창으로 바뀌면 타이머를 멈춘다
  useEffect(() => stop, [stop]);

  const play = () => {
    stop();
    let n = 0;
    setScene(0);
    timer.current = setInterval(() => {
      n++;
      if (n > SCENES - 1) {
        stop();
        return;
      }
      setScene(n);
    }, 1700);
  };

  return (
    <>
      <div id="photo-story">
        <Scene index={scene} />
      </div>
      <div className="photo-story-controls">
        <div id="photo-story-dots" role="group" aria-label="Choose photo-story scene">
          {Array.from({ length: SCENES }, (_, i) => (
            <button
              key={i}
              aria-label={`Show scene ${i + 1}`}
              aria-pressed={scene === i}
              onClick={() => {
                stop();
                setScene(i);
              }}
            >
              <span />
            </button>
          ))}
        </div>
        <button className="btn btn-soft" onClick={play}>
          <Icon name="play" />
          Play photo story
        </button>
      </div>
      <p className="field-help">
        A photo storyboard of the proposed experience. The fan stories and reaction are illustrative. It is not a
        rendered video or a real creator announcement.
      </p>
    </>
  );
}

function FilmFooter() {
  const { closeModal } = useOverlay();
  const openChallenge = useOpenChallenge();
  return (
    <>
      <button className="text-button" onClick={closeModal}>
        Keep exploring
      </button>
      <button className="btn btn-primary" onClick={() => openChallenge("comfort")}>
        <Icon name="plus" />
        Make my version
      </button>
    </>
  );
}

let openCount = 0;

export function useOpenFilm() {
  const { openModal } = useOverlay();
  return useCallback(() => {
    // FilmBody가 사라질 때(useEffect 정리) 타이머가 멈추므로 onClose는 따로 필요 없다
    openModal({
      title: "One little thing. All our different lives.",
      body: <FilmBody key={++openCount} />,
      footer: <FilmFooter />,
    });
  }, [openModal]);
}
