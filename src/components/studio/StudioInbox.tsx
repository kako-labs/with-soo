"use client";

// SOO 관리자 화면 · Inbox (11/27 4차: 겹친 카드 더미).
// 흐름: 세로 나열(처음) → 격자+패널 → 사진 벽+크게 보기 → 사용자: “카드로 돼서 드래그할 수 있는 거 … 그 느낌으로”
// → 「겹친 카드 더미(스와이프)」를 고름. 가운데 큰 카드 한 장, 뒤에 다음 카드가 겹쳐 보이고,
//   끌어서 던지면 다음 장. 옆(휴대폰은 아래)에서 바로 note를 쓴다. 보내면 카드가 날아가고 다음 장.
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { usePreview } from "@/lib/preview-state";
import { challenges } from "@/lib/mock/challenges";
import { ageLabel, inboxFocus, useNow, useStudioQueue } from "./useStudioQueue";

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

/** 이만큼 끌면 카드를 던진다 (px) */
const THROW = 110;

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
  const [focusId] = useState(inboxFocus.id);
  const [index, setIndex] = useState(0);
  const [showFirst, setShowFirst] = useState(false);
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);
  // 끄는 중인 거리, 던지는 중인 방향
  const [drag, setDrag] = useState(0);
  const [flying, setFlying] = useState<0 | 1 | -1>(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; id: number } | null>(null);

  useEffect(() => {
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
  const deck = useMemo(() => (challenge === "all" ? inTab : inTab.filter((r) => r.challenge === challenge)), [inTab, challenge]);

  // Overview에서 고른 사진이 있으면 그 카드부터
  useEffect(() => {
    if (!focusId || !deck.length) return;
    const i = deck.findIndex((r) => r.id === focusId);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 목록이 처음 도착했을 때 한 번 맞춘다
    if (i > 0) setIndex(i);
  }, [focusId, deck]);

  const at = Math.min(index, Math.max(0, deck.length - 1));
  const card = deck[at];
  const sent = card ? replies[card.id] : undefined;

  const waitingCount = all.filter((r) => !replies[r.id]).length;
  const sentCount = all.length - waitingCount;
  const challengeCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of inTab) if (r.challenge) c[r.challenge] = (c[r.challenge] ?? 0) + 1;
    return c;
  }, [inTab]);

  const reset = () => {
    setShowFirst(false);
    setDraft("");
    setEditing(false);
    setDrag(0);
  };
  const setTab = (t: Tab) => {
    setTabState(t);
    setIndex(0);
    reset();
  };
  const setChallenge = (c: string) => {
    setChallengeState(c);
    setIndex(0);
    reset();
  };

  /** 카드를 던진 뒤 다음 장으로. advance=false면 (보내서 목록에서 빠지는 경우) 자리 그대로 */
  const throwCard = useCallback(
    (dir: 1 | -1, advance: boolean) => {
      setFlying(dir);
      window.setTimeout(() => {
        setFlying(0);
        setDrag(0);
        setShowFirst(false);
        setDraft("");
        setEditing(false);
        if (advance) setIndex((i) => i + 1);
      }, 260);
    },
    [],
  );
  const next = useCallback(() => {
    if (at < deck.length - 1) throwCard(-1, true);
  }, [at, deck.length, throwCard]);
  const prev = useCallback(() => {
    if (at > 0) {
      setIndex(at - 1);
      reset();
    }
  }, [at]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  // 끌기
  const onDown = (e: ReactPointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    start.current = { x: e.clientX, id: e.pointerId };
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent) => {
    if (start.current?.id === e.pointerId) setDrag(e.clientX - start.current.x);
  };
  const onUp = () => {
    if (!start.current) return;
    start.current = null;
    setDragging(false);
    if (Math.abs(drag) > THROW && at < deck.length - 1) throwCard(drag > 0 ? 1 : -1, true);
    else setDrag(0);
  };

  const text = draft || (editing ? sent ?? "" : "");
  const send = async () => {
    if (!card) return;
    if (!text.trim()) {
      document.getElementById("creator-reply")?.focus();
      return;
    }
    if (!(await reply(card.id, text.trim()))) {
      toast("The note could not be sent. Please try again.");
      return;
    }
    const name = card.author;
    if (tab === "waiting") {
      // 보낸 카드는 오른쪽으로 날아가고 목록에서 빠진다 → 같은 자리에 다음 카드
      throwCard(1, false);
      window.setTimeout(() => markSent(card.id, text.trim()), 260);
    } else {
      markSent(card.id, text.trim());
      setEditing(false);
      setDraft("");
    }
    toast(`Note sent to ${name}.`);
  };

  const stack = deck.slice(at, at + 3);

  return (
    <div className="inbox-page">
      <header className="inbox-head">
        <h1>
          Moments <em>for you.</em>
        </h1>
        <p>{queue ? (waitingCount ? `${waitingCount} fans are waiting to hear from you.` : "You’re all caught up.") : " "}</p>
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
          <button aria-pressed={challenge === "all"} onClick={() => setChallenge("all")}>
            Everything
          </button>
          {Object.values(challenges).map((c) => (
            <button key={c.id} aria-pressed={challenge === c.id} onClick={() => setChallenge(c.id)}>
              <img src={c.cover} alt="" />
              {c.short} <span>{challengeCounts[c.id] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {!queue ? <p className="inbox-empty">Loading…</p> : null}
      {queue && !card ? (
        <div className="inbox-empty">
          <Icon name={tab === "waiting" ? "check" : "message"} />
          <p>{tab === "waiting" ? "All caught up. Every fan has heard from you." : "No notes sent yet."}</p>
        </div>
      ) : null}

      {card ? (
        <div className="deck-layout">
          <section className="deck-area" aria-label="Moments">
            <div className="deck">
              {stack
                .map((r, depth) => {
                  const top = depth === 0;
                  const dx = top ? (flying ? flying * 700 : drag) : 0;
                  const pull = Math.min(Math.abs(drag) / THROW, 1);
                  const style = top
                    ? {
                        transform: `translateX(${dx}px) rotate(${dx / 22}deg)`,
                        transition: dragging ? "none" : "transform .26s ease, opacity .26s",
                        opacity: flying ? 0 : 1,
                      }
                    : {
                        // 위 카드를 끌수록 뒤 카드가 앞으로 나온다
                        transform: `translateY(${(depth - pull) * 16}px) scale(${1 - (depth - pull) * 0.05})`,
                      };
                  return (
                    <article
                      key={r.id}
                      className={`deck-card${top ? " top" : ""}`}
                      style={{ ...style, zIndex: 3 - depth }}
                      aria-hidden={!top}
                      onPointerDown={top ? onDown : undefined}
                      onPointerMove={top ? onMove : undefined}
                      onPointerUp={top ? onUp : undefined}
                      onPointerCancel={top ? onUp : undefined}
                    >
                      <div className="deck-photo">
                        <img src={top && showFirst && r.firstImage ? r.firstImage : r.image} alt={top ? `${r.author}’s photo` : ""} draggable={false} />
                        {top && r.changed && r.firstImage ? (
                          <div className="deck-switch" role="tablist" aria-label="Attempt">
                            <button role="tab" aria-selected={showFirst} onClick={() => setShowFirst(true)}>
                              First try
                            </button>
                            <button role="tab" aria-selected={!showFirst} onClick={() => setShowFirst(false)}>
                              Now
                            </button>
                          </div>
                        ) : null}
                        {top && drag !== 0 ? <span className="deck-hint" style={{ opacity: pull }}>Later</span> : null}
                      </div>
                      <div className="deck-info">
                        <div className="deck-who">
                          <span className={`avatar ${fanColor(r.author)}`}>{r.author.slice(0, 1)}</span>
                          <div>
                            <strong>{r.author}</strong>
                            <small>
                              {challengeName(r.challenge)} · {ago(ageLabel(r.createdAt, now))}
                            </small>
                          </div>
                          {r.visibility === "private" ? (
                            <span className="deck-private" title="Shared just with you">
                              <Icon name="lock" />
                            </span>
                          ) : null}
                        </div>
                        <p className="deck-words">{top && showFirst && r.firstNote ? r.firstNote : r.note || "A little moment, kept."}</p>
                      </div>
                    </article>
                  );
                })
                .reverse()}
            </div>
            <div className="deck-nav">
              <button onClick={prev} disabled={at === 0} aria-label="Previous moment">
                ←
              </button>
              <span>
                {at + 1} <small>/ {deck.length}</small>
              </span>
              <button onClick={next} disabled={at >= deck.length - 1} aria-label="Next moment">
                →
              </button>
            </div>
          </section>

          <aside className="deck-side" aria-label={`Note to ${card.author}`}>
            {!sent || editing ? (
              <>
                <h2>
                  A note to <em>{card.author}</em>
                </h2>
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
                  aria-label={`Note to ${card.author}`}
                  maxLength={600}
                  placeholder="In your own words…"
                  value={text}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <div className="compose-actions">
                  {tab === "waiting" && at < deck.length - 1 ? (
                    <button className="text-button" onClick={next}>
                      Later
                    </button>
                  ) : null}
                  <button className="btn btn-primary" onClick={send}>
                    <Icon name="heart" />
                    {sent ? "Update note" : "Send note"}
                  </button>
                </div>
              </>
            ) : (
              <div className="moment-sent">
                <span>
                  <Icon name="heart" /> Your note to {card.author}
                </span>
                <p>{sent}</p>
                <button className="text-button" onClick={() => setEditing(true)}>
                  Edit
                </button>
              </div>
            )}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
