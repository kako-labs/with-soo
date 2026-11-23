"use client";

// 담당: Circle·Studio 담당. 시안: experience.js experienceStudio()
// + 'studio-tab' / 'studio-person' / 'sample-reply' / 'keep-reply' / [data-review-id] change / 'build-review'
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { usePreview } from "@/lib/preview-state";
import { experienceRecords } from "@/lib/records";
import { experienceAllowed, selectedReviewIds, useOpenReviewDraft } from "./useOpenReviewDraft";

type StudioMode = "replies" | "episode";

// 시안처럼 화면을 떠났다 돌아와도 탭·선택한 사람을 기억한다 (모듈 변수)
const memory: { mode: StudioMode; person: string } = { mode: "replies", person: "olivia" };

/** 설정의 초기화 때 Studio 탭·사람 선택도 처음으로 (시안 reset) */
export function resetStudioMemory() {
  memory.mode = "replies";
  memory.person = "olivia";
}

const SAMPLE_REPLY = "You came back and made this your own. I love seeing that little bit of confidence grow.";

/* eslint-disable @next/next/no-img-element -- 시안과 같은 <img> */
export function StudioView() {
  const router = useRouter();
  const { state, update } = usePreview();
  const { toast } = useOverlay();
  const openReviewDraft = useOpenReviewDraft();

  const [mode, setModeState] = useState<StudioMode>(memory.mode);
  const [personId, setPersonState] = useState(memory.person);
  // 작성 중인 답장 (다시 그리면 사라지는 시안 동작과 같게 사람·탭이 바뀌면 지운다)
  const [replyDraft, setReplyDraft] = useState<{ id: string; text: string } | null>(null);

  useEffect(() => {
    memory.mode = mode;
    memory.person = personId;
  }, [mode, personId]);

  const setMode = (m: StudioMode) => {
    setModeState(m);
    setReplyDraft(null);
  };
  const setPerson = (id: string) => {
    setPersonState(id);
    setReplyDraft(null);
  };

  const records = experienceRecords(state);
  const personal = records.filter((s) => s.request);
  const studioPerson = personal.some((s) => s.id === personId) ? personId : personal[0]?.id;
  const person = personal.find((s) => s.id === studioPerson);
  const selected = selectedReviewIds(state);
  const chosen = experienceAllowed(state, selected);

  const replyText =
    person && replyDraft?.id === person.id ? replyDraft.text : (person && state.creatorReplies?.[person.id]) || "";

  const keepReply = (id: string) => {
    const text = replyText.trim();
    if (!text) {
      document.getElementById("creator-reply")?.focus();
      toast("Add a little response first.");
      return;
    }
    update((prev) => ({ ...prev, creatorReplies: { ...prev.creatorReplies, [id]: text } }));
    setReplyDraft(null);
    toast("Demo response kept locally. Nothing was sent to a fan.");
  };

  const toggleReview = (id: string, checked: boolean) => {
    const s = records.find((r) => r.id === id);
    if (!s?.yt) return;
    const next = new Set(selected);
    if (checked) next.add(id);
    else next.delete(id);
    update((prev) => ({ ...prev, reviewSelection: [...next] }));
  };

  return (
    <>
      <div className="studio-heading">
        <div>
          <span className="eyebrow">CREATOR PREVIEW · FICTIONAL QUEUE</span>
          <h1>
            A little care.
            <br />
            <em>A story that comes back.</em>
          </h1>
          <p>See the person behind an attempt. Carry the moments forward.</p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => {
            router.push("/");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          Return to the fan experience
        </button>
      </div>
      <div className="studio-tabs" role="group" aria-label="Creator workspace">
        <button aria-pressed={mode === "replies"} onClick={() => setMode("replies")}>
          Personal replies <span>{personal.length}</span>
        </button>
        <button aria-pressed={mode === "episode"} onClick={() => setMode("episode")}>
          Our next video <span>{chosen.length}</span>
        </button>
      </div>
      {mode === "replies" ? (
        <div className="studio-replies">
          <aside className="reply-queue">
            <h2>Moments waiting to be seen</h2>
            {personal.map((s) => (
              <button key={s.id} className={s.id === studioPerson ? "active" : ""} onClick={() => setPerson(s.id)}>
                <img src={s.image} alt={s.title} />
                <span>
                  <strong>{s.author}</strong>
                  <small>{s.changed ? "Came back for another try" : "A first little beginning"}</small>
                  <small>{state.creatorReplies?.[s.id] ? "Demo reply kept" : "Personal-reaction request · sample"}</small>
                </span>
              </button>
            ))}
            <p>Demo workspace. No real creator account or service queue is connected.</p>
          </aside>
          {person ? (
            <section className="reply-workspace">
              <div className="workspace-person">
                <span className="eyebrow">{person.author.toUpperCase()}’S STORY</span>
                <h2>{person.changed ? "Notice what changed." : "A little courage, seen."}</h2>
                <span className="privacy-chip">
                  {person.visibility === "private" ? (
                    <>
                      <Icon name="lock" />
                      Soo-only submission
                    </>
                  ) : (
                    <>
                      <Icon name="people" />
                      Shared in the app
                    </>
                  )}
                </span>
              </div>
              <div className="comparison-pair">
                {person.changed ? (
                  <figure>
                    <img src={person.firstImage || person.image} alt="Earlier reference attempt" />
                    <figcaption>
                      <b>{person.firstDay}</b> · First try
                    </figcaption>
                    <p>{person.firstNote || "An earlier little beginning."}</p>
                  </figure>
                ) : null}
                <figure>
                  <img src={person.image} alt="Latest reference attempt" />
                  <figcaption>
                    <b>{person.day}</b> · {person.changed ? "Came back" : "First try"}
                  </figcaption>
                  <p>{person.note || "A little moment, kept."}</p>
                </figure>
              </div>
              <div className="reply-compose">
                <label htmlFor="creator-reply">A little response, in your own words</label>
                <textarea
                  className="form-field"
                  id="creator-reply"
                  maxLength={600}
                  placeholder="What did you notice in this attempt?"
                  value={replyText}
                  onChange={(e) => setReplyDraft({ id: person.id, text: e.target.value })}
                />
                <div>
                  <button className="text-button" onClick={() => setReplyDraft({ id: person.id, text: SAMPLE_REPLY })}>
                    Use an illustrative reply
                  </button>
                  <button className="btn btn-primary" onClick={() => keepReply(person.id)}>
                    <Icon name="heart" />
                    Keep demo reply
                  </button>
                </div>
                <small>
                  Text-only role preview. Nothing is recorded, uploaded or sent. Personal-reaction quantity and response
                  time are still undecided.
                </small>
              </div>
            </section>
          ) : null}
        </div>
      ) : (
        <div className="episode-workspace">
          <div>
            <div className="section-heading">
              <div>
                <h2>Little moments. The next shared story.</h2>
                <p>Only separately permitted submissions can enter the review draft.</p>
              </div>
            </div>
            <div className="review-grid">
              {records.map((s) => (
                <article key={s.id} className={`review-candidate ${s.yt ? "" : "not-permitted"}`}>
                  <img src={s.image} alt={s.title} />
                  <div>
                    <span className="eyebrow">{s.author.toUpperCase()}</span>
                    <h3>{s.title}</h3>
                    <p>{s.visibility === "private" ? "Only Soo can view in the app" : "Shared in the app"}</p>
                    <label>
                      <input
                        type="checkbox"
                        data-review-id={s.id}
                        checked={s.yt && selected.includes(s.id)}
                        disabled={!s.yt}
                        onChange={(e) => toggleReview(s.id, e.target.checked)}
                      />
                      <span>{s.yt ? "YouTube review permitted" : "No YouTube permission"}</span>
                    </label>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <aside className="draft-panel">
            <span className="eyebrow">OUR NEXT VIDEO · CONCEPT</span>
            <h2>
              From their tables
              <br />
              <em>to your next story.</em>
            </h2>
            <div className="draft-thumbs">
              {chosen.length ? (
                chosen.map((s) => <img key={s.id} src={s.image} alt={s.title} />)
              ) : (
                <span>Choose a permitted moment to start.</span>
              )}
            </div>
            <strong>
              {chosen.length} {chosen.length === 1 ? "moment" : "moments"} selected
            </strong>
            <p>Photos, personal notes, earlier attempts and permission status come together in one review draft.</p>
            <button className="btn btn-primary" disabled={!chosen.length} onClick={() => openReviewDraft(true)}>
              Build a photo review draft
            </button>
            <small>
              Creates a local storyboard and notes. It does not render clips, publish to YouTube, or establish copyright
              clearance.
            </small>
          </aside>
        </div>
      )}
    </>
  );
}
