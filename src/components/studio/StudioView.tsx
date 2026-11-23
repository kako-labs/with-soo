"use client";

// SOO 화면: 반응 요청 목록(DB의 모든 팬 + 가상 팬) → 팬의 처음/지금 사진 → 반응 쓰고 보내기.
// (11/23 정리: 다음 영상 리뷰 초안·스토리보드·메모 내려받기는 뺐다)
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { usePreview } from "@/lib/preview-state";
import { loadCreatorQueue } from "@/server/actions";
import type { StudioRecord } from "@/lib/types";

// 화면을 떠났다 돌아와도 선택한 사람을 기억한다 (모듈 변수)
const memory: { person: string } = { person: "helen" };

const SAMPLE_REPLY = "You came back and made this your own. I love seeing that little bit of confidence grow.";

/* eslint-disable @next/next/no-img-element -- 시안과 같은 <img> */
export function StudioView() {
  const router = useRouter();
  const { reply } = usePreview();
  const [queue, setQueue] = useState<{ records: StudioRecord[]; replies: Record<string, string> } | null>(null);

  useEffect(() => {
    loadCreatorQueue()
      .then(setQueue)
      .catch(() => setQueue({ records: [], replies: {} }));
  }, []);
  const replies = queue?.replies ?? {};
  const { toast } = useOverlay();

  const [personId, setPersonState] = useState(memory.person);
  // 작성 중인 답장 (다시 그리면 사라지는 시안 동작과 같게 사람·탭이 바뀌면 지운다)
  const [replyDraft, setReplyDraft] = useState<{ id: string; text: string } | null>(null);

  useEffect(() => {
    memory.person = personId;
  }, [personId]);

  const setPerson = (id: string) => {
    setPersonState(id);
    setReplyDraft(null);
  };

  const personal = queue?.records ?? [];
  const studioPerson = personal.some((s) => s.id === personId) ? personId : personal[0]?.id;
  const person = personal.find((s) => s.id === studioPerson);

  const replyText =
    person && replyDraft?.id === person.id ? replyDraft.text : (person && replies[person.id]) || "";

  const keepReply = async (id: string) => {
    const text = replyText.trim();
    if (!text) {
      document.getElementById("creator-reply")?.focus();
      toast("Add a little response first.");
      return;
    }
    if (!(await reply(id, text))) {
      toast("The reply could not be sent. Please try again.");
      return;
    }
    setQueue((q) => (q ? { ...q, replies: { ...q.replies, [id]: text } } : q));
    setReplyDraft(null);
    toast("Reply sent. The fan sees it on their map and in notifications.");
  };

  return (
    <>
      <div className="studio-heading">
        <div>
          <span className="eyebrow">CREATOR PREVIEW · DEMO</span>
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
      <div className="studio-replies">
          <aside className="reply-queue">
            <h2>Moments waiting to be seen</h2>
            {personal.map((s) => (
              <button key={s.id} className={s.id === studioPerson ? "active" : ""} onClick={() => setPerson(s.id)}>
                <img src={s.image} alt={s.title} />
                <span>
                  <strong>{s.author}</strong>
                  <small>{s.changed ? "Came back for another try" : "A first little beginning"}</small>
                  <small>{replies[s.id] ? "Replied" : "Waiting for your reply"}</small>
                </span>
              </button>
            ))}
            <p>{queue && !personal.length ? "No reaction requests yet." : "Demo creator account. Sample fans are mixed in."}</p>
          </aside>
          {person ? (
            <section className="reply-workspace">
              <div className="workspace-person">
                <span className="eyebrow">{`${person.author.toUpperCase()}’S STORY`}</span>
                <h2>{person.changed ? "Notice what changed." : "A little courage, seen."}</h2>
                <span className="privacy-chip">
                  {person.visibility === "private" ? (
                    <>
                      <Icon name="lock" />
                      Private · asked for a reaction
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
                    Send reply
                  </button>
                </div>
                <small>Text reply for now. The fan sees it on their map and in notifications.</small>
              </div>
            </section>
          ) : null}
        </div>

    </>
  );
}
