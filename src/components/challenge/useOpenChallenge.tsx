"use client";

// 담당: Today·도전 담당. 다른 화면에서 이 훅을 불러 쓴다 — 이름·인자 모양은 바꾸지 말 것.
// 시안: app.js openChallenge() + experience.js experienceGuide() (comfort는 참여 방법 3가지 안내)
import { useCallback, useState } from "react";
import { useOverlay } from "@/components/ui/Overlay";
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { challenges, participationPaths } from "@/lib/mock/challenges";
import { useOpenCompose } from "@/components/compose/useOpenCompose";
import type { ChallengeId, PathKind } from "@/lib/types";
import { getChosenPath, setChosenPath } from "./chosenPath";

/** 시안 data-action="save" — 저장 토글 버튼 (창 아래쪽) */
function SaveButton({ id }: { id: ChallengeId }) {
  const { state, update } = usePreview();
  const { toast } = useOverlay();
  const saved = state.saved.includes(id);
  return (
    <button
      className="btn btn-secondary"
      aria-pressed={saved}
      onClick={() => {
        update((prev) => ({
          ...prev,
          saved: prev.saved.includes(id) ? prev.saved.filter((x) => x !== id) : [...prev.saved, id],
        }));
        toast(saved ? "Removed from your saved little things." : "A little thing, saved for later.");
      }}
    >
      <Icon name="bookmark" />
      <span>{saved ? "Saved for later" : "Save for later"}</span>
    </button>
  );
}

function ChallengeFooter({ id }: { id: ChallengeId }) {
  const openCompose = useOpenCompose();
  return (
    <>
      <SaveButton id={id} />
      <button className="btn btn-primary" onClick={() => openCompose({ challengeId: id })}>
        <Icon name="camera" />
        Share my attempt
      </button>
    </>
  );
}

/** experienceGuide('comfort') 본문 */
function GuideBody() {
  const [path, setPath] = useState<PathKind>(() => getChosenPath());
  // 시안은 방법을 고를 때마다 창을 다시 그려 체크가 풀린다 — key로 같게 맞춤
  const [round, setRound] = useState(0);
  const p = participationPaths[path];
  const choose = (id: PathKind) => {
    setChosenPath(id);
    setPath(id);
    setRound((r) => r + 1);
    const modal = document.getElementById("modal");
    if (modal) modal.scrollTop = 0;
  };
  return (
    <>
      <div className="guide-heading">
        <span className="dialog-eyebrow">YOUR KIND OF COMFORT BOWL · CONCEPT</span>
        <h3>
          What feels possible <em>today?</em>
        </h3>
        <p>Choose a way in. Every version joins the same challenge.</p>
      </div>
      <div className="path-grid">
        {(Object.entries(participationPaths) as [PathKind, (typeof participationPaths)[PathKind]][]).map(([id, item]) => (
          <button
            key={id}
            className={`path-option ${path === id ? "selected" : ""}`}
            aria-pressed={path === id}
            onClick={() => choose(id)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.image} alt={item.name} />
            <span>{item.time}</span>
            <strong>{item.name}</strong>
          </button>
        ))}
      </div>
      <div className="path-details" key={round}>
        <div>
          <span className="dialog-eyebrow">{p.tag}</span>
          <p>{p.text}</p>
          <small>Illustrative guide · {p.time} is an estimate.</small>
        </div>
        <div>
          <h4>A little preparation</h4>
          {p.prep.map((text, i) => (
            <label className="prep-check" key={i}>
              <input type="checkbox" name={`path-prep-${i}`} />
              {text}
            </label>
          ))}
        </div>
      </div>
      <ol className="recipe-steps">
        {p.steps.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>
      <div className="muted-box">
        The guide is a concept, not a new challenge announcement or a transcript of Soo’s recipe. Older challenges stay
        open, and retries are welcome.
      </div>
    </>
  );
}

/** app.js openChallenge() 본문 (comfort 외 도전) */
function DetailBody({ id }: { id: ChallengeId }) {
  const c = challenges[id] ?? challenges.comfort;
  const cut = c.title.indexOf(". ");
  const titleHead = cut >= 0 ? c.title.slice(0, cut + 1) : c.title;
  const titleTail = cut >= 0 ? c.title.slice(cut + 2) : "";
  return (
    <>
      <div className="detail-layout">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="detail-image" src={c.image} alt={c.short} />
        <div>
          <div className="dialog-eyebrow">{c.categoryLabel}</div>
          <h3>
            {titleHead}
            {cut >= 0 && <br />}
            <em>{titleTail}</em>
          </h3>
          <p>{c.description}</p>
          <div className="meta-chips">
            <span className="meta-chip">
              <Icon name="clock" />
              {c.time}
            </span>
            <span className="meta-chip">
              <Icon name="leaf" />
              Room to make it yours
            </span>
          </div>
        </div>
      </div>
      <h4 className="detail-subtitle">What feels right for you?</h4>
      <div className="choice-grid">
        <label className="choice">
          <input type="radio" name="challenge-level" value="little" defaultChecked />
          <strong>{c.tiny}</strong>
          <span>{c.tinyText}</span>
        </label>
        <label className="choice">
          <input type="radio" name="challenge-level" value="full" />
          <strong>{c.full}</strong>
          <span>{c.fullText}</span>
        </label>
      </div>
      <h4 className="detail-subtitle">A little preparation</h4>
      <div className="checklist">
        {c.ingredients.map((text, i) => (
          <label key={i}>
            <input type="checkbox" name={`ingredient-${i}`} />
            <span>{text}</span>
          </label>
        ))}
      </div>
      <h4 className="detail-subtitle">Keep it simple</h4>
      <ol className="recipe-steps">
        {c.steps.map((text, i) => (
          <li key={i}>{text}</li>
        ))}
      </ol>
      <div className="muted-box">
        Your version belongs here. A happy accident, a smaller start, or a second try are all welcome.
        {c.id === "comfort"
          ? " This is an illustrative cooking guide; you can watch Soo’s original story from the home screen."
          : ""}
      </div>
    </>
  );
}

// 다시 열 때 이전 입력(체크 등)이 남지 않게 새 key
let openCount = 0;

export function useOpenChallenge() {
  const { openModal } = useOverlay();
  return useCallback(
    (id: string) => {
      const cid = challenges[id] ? id : "comfort";
      if (cid === "comfort") {
        openModal({
          title: "Your version belongs here",
          body: <GuideBody key={++openCount} />,
          footer: <ChallengeFooter id="comfort" />,
        });
        return;
      }
      openModal({
        title: "A little thing to try",
        body: <DetailBody key={++openCount} id={cid} />,
        footer: <ChallengeFooter id={cid} />,
      });
    },
    [openModal],
  );
}
