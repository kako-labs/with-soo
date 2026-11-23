"use client";

// 담당: My story 담당. 시안 experience.js experienceMyStory():
// 「My map」(기본, 들어올 때마다 이 탭) / 「Saved moments」 탭.
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { ParticipationMap } from "@/components/map/ParticipationMap";
import { SavedMoments } from "./SavedMoments";

export function MyStoryView() {
  const { state } = usePreview();
  const [view, setView] = useState<"map" | "saved">("map");
  const count = state.submissions.length;

  // 이미 My story에 있을 때 메뉴의 My story를 다시 눌러도 지도로 (시안과 같음)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('[data-nav="moments"]')) setView("map");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <>
      <div className="my-story-tabs" role="group" aria-label="My story view">
        <button aria-pressed={view === "map"} onClick={() => setView("map")}>
          <Icon name="circle" />
          My map
        </button>
        <button aria-pressed={view === "saved"} onClick={() => setView("saved")}>
          <Icon name="book" />
          Saved moments{count ? <> <span>{count}</span></> : null}
        </button>
        {view === "map" ? <small>FICTIONAL DECEMBER · PHOTO MAP</small> : null}
      </div>
      {view === "map" ? <ParticipationMap embedded /> : <SavedMoments />}
    </>
  );
}
