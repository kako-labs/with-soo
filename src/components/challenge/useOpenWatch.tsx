"use client";

// 시안 app.js data-action="watch" — SOO 원본 유튜브 영상 창
import { useCallback } from "react";
import { useOverlay } from "@/components/ui/Overlay";

function WatchBody() {
  return (
    <>
      <iframe
        className="video-embed"
        src="https://www.youtube-nocookie.com/embed/pIykyhR2Jgs?rel=0"
        title="LOVE SOO’s original kimchi fried rice story"
        allow="accelerometer; encrypted-media; picture-in-picture"
        allowFullScreen
      />
      <p className="legal-source">
        Soo’s original YouTube video: “I’m older than him… and I worry about this…”. This independent concept links to
        her published story; it is not a new challenge announcement.{" "}
        <a href="https://www.youtube.com/watch?v=pIykyhR2Jgs" target="_blank" rel="noopener noreferrer">
          Open the original on YouTube
        </a>
      </p>
    </>
  );
}

export function useOpenWatch() {
  const { openModal } = useOverlay();
  return useCallback(() => {
    openModal({ title: "A real moment from Soo", body: <WatchBody /> });
  }, [openModal]);
}
