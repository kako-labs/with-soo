"use client";

// SOO 관리자 화면 · Inbox (11/27 3차).
// 1차: 세로 나열 → 격자 + 오른쪽 패널. 2차 피드백: “너무 이렇게 있는 것도 부담스러울 거 같아.
// 내가 원하는 건 our little moments 같은 ui야. 대신 조금 담백하게, 그리고 하나씩 잘 볼 수 있게”.
// 지금: 팬 앱 「Our little moments」 같은 사진 벽(원래 비율, 글은 올렸을 때만) → 누르면 한 장씩 크게 보는 화면에서 note.
import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { usePreview } from "@/lib/preview-state";
import { challenges } from "@/lib/mock/challenges";
import type { StudioRecord } from "@/lib/types";
import { ageDays, ageLabel, inboxFocus, useNow, useStudioQueue } from "./useStudioQueue";

type Tab = "waiting" | "sent";

const QUICK_NOTES = [
  "This looks so calm. Thank you for sharing it with me.",
  "Small and real. That is exactly the point.",
  "You came back and made it your own. I love that.",
];

const COLORS = ["pink", "sage", "lilac", "olive"] as const;
export const fanColor = (name: string) => COLORS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
const challengeName = (id?: string) => (id && challenges[id]?.short) || "Challenge";
const ago = (label: string) => (!label ? "" : label === "now" ? "just now" : `${label} ago`);

// 화면을 떠났다 돌아와도 보던 탭·도전을 기억한다
const memory: { tab: Tab; challenge: string } = { tab: "waiting", challenge: "all" };

/* eslint-disable @next/next/no-img-element -- 시안과 같은 <img> */
export function StudioInbox() {
  const { reply } = usePreview();
  const { toast } = useOverlay();
  const { queue, markSent } = useStudioQueue();
  const now = useNow();

  const [tab, setTabState] = useState<Tab>(inboxFocus.tab ?? memory.tab);
  const [challenge, setChallengeState] = useState(inboxFocus.challenge ?? memory.challenge);
  /** 크게 보고 있는 사진 (없으면 사진 벽) */
  const [openId, setOpenId] = useState<string | undefined>(inboxFocus.id);

  useEffect(() => {
    // Overview에서 넘겨받은 값은 한 번만 쓴다
    delete inboxFocus.id;
    delete inboxFocus.challenge;
    delete inboxFocus.tab;
  }, []);
  useEffect(() => {
    Object.assign(memory, { tab, challenge });
  }, [tab, challenge]);

  const replies = useMemo(() => queue?.replies ?? {}, [queue]);
  const all = useMemo(() => queue?.records ?? [], [queue]);

  const inTab = useMemo(() => {
    const list = all.filter((r) => (tab === "sent" ? !!replies[r.id] : !replies[r.id]));
    // 기다리는 것은 오래 기다린 순, 보낸 것은 최근 순
    return list.sort((a, b) => (tab === "waiting" ? (a.createdAt ?? 0) - (b.createdAt ?? 0) : (b.createdAt ?? 0) - (a.createdAt ?? 0)));
  }, [all, replies, tab]);
  const visible = useMemo(() => (challenge === "all" ? inTab : inTab.filter((r) => r.challenge === challenge)), [inTab, challenge]);

  const waitingCount = all.filter((r) => !replies[r.id]).length;
  const sentCount = all.length - waitingCount;
  const challengeCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of inTab) if (r.challenge) c[r.challenge] = (c[r.challenge] ?? 0) + 1;
    return c;
  }, [inTab]);

  const setTab = (t: Tab) => {
    setTabState(t);
    setOpenId(undefined);
  };

  return (
    <div className="inbox-page">
      <header className="inbox-head">
        <div>
          <h1>
            Moments <em>for you.</em>
          </h1>
          <p>{queue ? (waitingCount ? `${waitingCount} fans are waiting to hear from you.` : "You’re all caught up.") : " "}</p>
        </div>
        {tab === "waiting" && visible.length ? (
          <button className="btn btn-primary inbox-start" onClick={() => setOpenId(visible[0].id)}>
            <Icon name="heart" />
            Answer one by one
          </button>
        ) : null}
      </header>

      <div className="inbox-bar">
        <div className="inbox-tabs" role="tablist" aria-label="Notes">
          <button role="tab" aria-selected={tab === "waiting"} onClick={() => setTab("waiting")}>
            To answer <span>{queue ? waitingCount : "–"}</span>
          </button>
          <button role="tab" aria-selected={tab === "sent"} onClick={() => setTab("sent")}>
            Sent <span>{queue ? sentCount : "–"}</span>
          </button>
        </div>
        <div className="inbox-filters" aria-label="Challenge">
          <button aria-pressed={challenge === "all"} onClick={() => setChallengeState("all")}>
            Everything
          </button>
          {Object.values(challenges).map((c) => (
            <button key={c.id} aria-pressed={challenge === c.id} onClick={() => setChallengeState(c.id)}>
              <img src={c.cover} alt="" />
              {c.short} <span>{challengeCounts[c.id] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {!queue ? <p className="inbox-empty">Loading…</p> : null}
      {queue && !visible.length ? (
        <div className="inbox-empty">
          <Icon name={tab === "waiting" ? "check" : "message"} />
          <p>{tab === "waiting" ? "All caught up." : "No notes sent yet."}</p>
        </div>
      ) : null}

      <div className="studio-wall">
        {visible.map((r) => {
          const age = ageLabel(r.createdAt, now);
          const sent = !!replies[r.id];
          return (
            <figure key={r.id} className="studio-wall-tile">
              <button
                className="studio-wall-open"
                style={r.ratio ? { aspectRatio: `1 / ${r.ratio}` } : undefined}
                onClick={() => setOpenId(r.id)}
                aria-label={`Open ${r.author}’s moment, ${challengeName(r.challenge)}`}
              >
                <img src={r.image} alt="" loading="lazy" />
              </button>
              {sent ? (
                <span className="wall-mark sent" title="Note sent">
                  <Icon name="check" />
                </span>
              ) : ageDays(r.createdAt, now) >= 5 ? (
                <span className="wall-mark old" title={`Waiting ${age}`} />
              ) : null}
              <figcaption>
                <span className={`avatar ${fanColor(r.author)}`}>{r.author.slice(0, 1)}</span>
                <span>
                  <strong>{r.author}</strong>
                  <small>{r.note || challengeName(r.challenge)}</small>
                </span>
                <em>{age}</em>
              </figcaption>
            </figure>
          );
        })}
      </div>

      {openId ? (
        <MomentView
          list={visible}
          startId={openId}
          tab={tab}
          replies={replies}
          now={now}
          onClose={() => setOpenId(undefined)}
          onSend={async (r, text) => {
            if (!(await reply(r.id, text))) {
              toast("The note could not be sent. Please try again.");
              return false;
            }
            markSent(r.id, text);
            toast(`Note sent to ${r.author}.`);
            return true;
          }}
        />
      ) : null}
    </div>
  );
}

/** 한 장씩 크게 보기: 사진이 주인공, 오른쪽(휴대폰은 아래)에 팬의 말과 note */
function MomentView({
  list: initial,
  startId,
  tab,
  replies,
  now,
  onClose,
  onSend,
}: {
  list: StudioRecord[];
  startId: string;
  tab: Tab;
  replies: Record<string, string>;
  now: number;
  onClose: () => void;
  onSend: (r: StudioRecord, text: string) => Promise<boolean>;
}) {
  // 연 순간의 목록을 고정한다 (보낸 사진이 목록에서 빠져도 앞뒤 이동이 흔들리지 않게)
  const [list] = useState(initial);
  const [index, setIndex] = useState(() => Math.max(0, initial.findIndex((r) => r.id === startId)));
  const [showFirst, setShowFirst] = useState(false);
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const r = list[index];
  const sent = r ? replies[r.id] : undefined;

  const go = useCallback(
    (d: number) => {
      const next = index + d;
      if (next < 0 || next >= list.length) return;
      setIndex(next);
      setShowFirst(false);
      setDraft("");
      setEditing(false);
    },
    [index, list.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if ((e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [go, onClose]);

  if (!r) return null;

  const text = draft || (editing ? sent ?? "" : "");
  const send = async () => {
    if (!text.trim()) {
      document.getElementById("creator-reply")?.focus();
      return;
    }
    if (!(await onSend(r, text.trim()))) return;
    setDraft("");
    setEditing(false);
    // 답장하는 중이면 다음 사진으로
    if (tab === "waiting" && index < list.length - 1) go(1);
    else if (tab === "waiting") onClose();
  };

  const stage = showFirst && r.firstImage ? r.firstImage : r.image;
  const composing = !sent || editing;

  return createPortal(
    <div className="moment-view" role="dialog" aria-modal="true" aria-label={`${r.author}’s moment`}>
      <div className="moment-top">
        <button className="moment-close" onClick={onClose} aria-label="Close">
          <Icon name="close" />
        </button>
        <span className="moment-count">
          {index + 1} <small>/ {list.length}</small>
        </span>
        <div className="moment-nav">
          <button onClick={() => go(-1)} disabled={index === 0} aria-label="Previous moment">
            ←
          </button>
          <button onClick={() => go(1)} disabled={index === list.length - 1} aria-label="Next moment">
            →
          </button>
        </div>
      </div>

      <div className="moment-body" key={r.id}>
        <div className="moment-stage">
          <img src={stage} alt={`${r.author}’s ${showFirst ? "first try" : "photo"}`} />
          {r.changed && r.firstImage ? (
            <div className="moment-switch" role="tablist" aria-label="Attempt">
              <button role="tab" aria-selected={showFirst} onClick={() => setShowFirst(true)}>
                <img src={r.firstImage} alt="" />
                <span>
                  First try <small>{r.firstDay}</small>
                </span>
              </button>
              <button role="tab" aria-selected={!showFirst} onClick={() => setShowFirst(false)}>
                <img src={r.image} alt="" />
                <span>
                  Now <small>{r.day}</small>
                </span>
              </button>
            </div>
          ) : null}
        </div>

        <aside className="moment-side">
          <div className="moment-who">
            <span className={`avatar ${fanColor(r.author)}`}>{r.author.slice(0, 1)}</span>
            <div>
              <strong>{r.author}</strong>
              <small>
                {challengeName(r.challenge)} · {ago(ageLabel(r.createdAt, now))}
              </small>
            </div>
          </div>

          <blockquote className="moment-words">{showFirst && r.firstNote ? r.firstNote : r.note || "A little moment, kept."}</blockquote>
          <div className="moment-tags">
            <span>{r.changed ? "Came back" : "First try"}</span>
            <span>
              <Icon name={r.visibility === "private" ? "lock" : "people"} />
              {r.visibility === "private" ? "Just for you" : "Shared"}
            </span>
          </div>

          {composing ? (
            <div className="moment-compose">
              <div className="quick-notes" aria-label="Quick notes">
                {QUICK_NOTES.map((q) => (
                  <button key={q} onClick={() => setDraft(q)}>
                    {q}
                  </button>
                ))}
              </div>
              <textarea
                className="form-field"
                id="creator-reply"
                aria-label={`Note to ${r.author}`}
                maxLength={600}
                placeholder={`A little note to ${r.author}…`}
                value={text}
                onChange={(e) => setDraft(e.target.value)}
              />
              <div className="compose-actions">
                {tab === "waiting" && index < list.length - 1 ? (
                  <button className="text-button" onClick={() => go(1)}>
                    Later
                  </button>
                ) : null}
                <button className="btn btn-primary" onClick={send}>
                  <Icon name="heart" />
                  {sent ? "Update note" : "Send note"}
                </button>
              </div>
            </div>
          ) : (
            <div className="moment-sent">
              <span>
                <Icon name="heart" /> Your note
              </span>
              <p>{sent}</p>
              <button className="text-button" onClick={() => setEditing(true)}>
                Edit
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>,
    document.body,
  );
}
