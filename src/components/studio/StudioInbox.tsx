"use client";

// SOO 관리자 화면 · Inbox (11/27 4차: 겹친 카드 더미).
// 흐름: 세로 나열(처음) → 격자+패널 → 사진 벽+크게 보기 → 사용자: “카드로 돼서 드래그할 수 있는 거 … 그 느낌으로”
// → 「겹친 카드 더미(스와이프)」를 고름. 가운데 큰 카드 한 장, 뒤에 다음 카드가 겹쳐 보이고,
//   끌어서 던지면 다음 장. 옆(휴대폰은 아래)에서 바로 note를 쓴다. 보내면 카드가 날아가고 다음 장.
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { usePreview } from "@/lib/preview-state";
import type { StudioRecord } from "@/lib/types";
import { StudioRefresh } from "./StudioRefresh";
import { buildChallengeFilters, locateStudioCard, studioCardMedia, type StudioCardCursor } from "./studio-inbox-model";
import { ageLabel, inboxFocus, useNow, useStudioChallenges, useStudioQueue } from "./useStudioQueue";

type Tab = "waiting" | "sent";

const COLORS = ["pink", "sage", "lilac", "olive"] as const;
const fanColor = (name: string) => COLORS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
const ago = (label: string) => (!label ? "" : label === "now" ? "just now" : `${label} ago`);

/** 이만큼 끌면 카드를 던진다 (px) */
const THROW = 110;

type Vec = { x: number; y: number };
const ZERO: Vec = { x: 0, y: 0 };
type Flight = { direction: Vec; deck: StudioRecord[]; at: number };

// Keep the chosen tab and filter when returning from another Studio screen.
const memory: { tab: Tab; challenge: string | null; examples: boolean } = { tab: "waiting", challenge: null, examples: false };

/* eslint-disable @next/next/no-img-element -- 시안과 같은 <img> */
export function StudioInbox() {
  const { reply } = usePreview();
  const { toast } = useOverlay();
  const { queue, pending, error, refresh, markSent } = useStudioQueue();
  const catalog = useStudioChallenges();
  const now = useNow(catalog.data);

  const [tab, setTab] = useState<Tab>(inboxFocus.tab ?? memory.tab);
  const [challenge, setChallenge] = useState(inboxFocus.challenge === undefined ? memory.challenge : inboxFocus.challenge);
  const [examples, setExamples] = useState(inboxFocus.tab ? false : memory.examples);
  const [cursor, setCursor] = useState<StudioCardCursor>({ id: inboxFocus.id, index: 0 });
  const [showPreviousId, setShowPreviousId] = useState<string>();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string>();
  const [sending, setSending] = useState(false);
  const sendInProgress = useRef(false);
  const [drag, setDrag] = useState<Vec>(ZERO);
  const [flight, setFlight] = useState<Flight | null>(null);
  const flightTimer = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);

  useEffect(() => {
    delete inboxFocus.id;
    delete inboxFocus.challenge;
    delete inboxFocus.tab;
    return () => {
      if (flightTimer.current !== null) window.clearTimeout(flightTimer.current);
    };
  }, []);
  useEffect(() => {
    Object.assign(memory, { tab, challenge, examples });
  }, [tab, challenge, examples]);

  const replies = useMemo(() => queue?.replies ?? {}, [queue]);
  const hasExamples = queue?.records.some((r) => r.sample) ?? false;
  const showExamples = hasExamples && examples;
  const all = useMemo(() => queue?.records.filter((r) => Boolean(r.sample) === showExamples) ?? [], [queue, showExamples]);
  const filters = useMemo(() => buildChallengeFilters(catalog.data, all, now), [catalog.data, all, now]);

  const inTab = useMemo(() => {
    const list = all.filter((r) => (tab === "sent" ? Boolean(replies[r.id]) : !replies[r.id]));
    return list.sort((a, b) => (tab === "waiting" ? (a.createdAt ?? 0) - (b.createdAt ?? 0) : (b.createdAt ?? 0) - (a.createdAt ?? 0)));
  }, [all, replies, tab]);
  const challengeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of inTab) {
      if (r.challenge) counts.set(r.challenge, (counts.get(r.challenge) ?? 0) + 1);
    }
    return counts;
  }, [inTab]);
  const knownFilters = queue !== null && catalog.data !== null;
  const activeChallenge = knownFilters && challenge !== null && !filters.has(challenge) ? null : challenge;
  const filtered = useMemo(() => activeChallenge === null ? inTab : inTab.filter((r) => r.challenge === activeChallenge), [inTab, activeChallenge]);

  const deck = flight?.deck ?? filtered;
  const at = flight?.at ?? locateStudioCard(deck, cursor);
  const card = deck[at];
  // An incoming photo can reorder the deck. Keep the visible record selected by ID.
  if (!flight && card && (cursor.id !== card.id || cursor.index !== at)) {
    setCursor({ id: card.id, index: at });
  }

  const sent = card && tab === "sent" ? replies[card.id] : undefined;
  const editing = Boolean(card && editingId === card.id);
  const showPrevious = Boolean(card?.changed && card.firstImage && showPreviousId === card.id);
  const flying = flight?.direction;
  const busy = sending || Boolean(flight);
  const waitingCount = all.filter((r) => !replies[r.id]).length;
  const sentCount = all.length - waitingCount;

  const resetCursor = () => {
    setCursor({ index: 0 });
    setShowPreviousId(undefined);
    setDrag(ZERO);
  };

  const throwCard = useCallback((direction: Vec, destination: number) => {
    if (flightTimer.current !== null) return;
    setFlight({ direction, deck, at });
    flightTimer.current = window.setTimeout(() => {
      flightTimer.current = null;
      setCursor({ id: deck[destination]?.id, index: destination });
      setFlight(null);
      setDrag(ZERO);
      setShowPreviousId(undefined);
    }, 260);
  }, [at, deck]);

  const next = useCallback(() => {
    if (!busy && at < deck.length - 1) throwCard({ x: -1, y: 0 }, at + 1);
  }, [at, busy, deck.length, throwCard]);
  const prev = useCallback(() => {
    if (!busy && at > 0) {
      setCursor({ id: deck[at - 1].id, index: at - 1 });
      setShowPreviousId(undefined);
      setDrag(ZERO);
    }
  }, [at, busy, deck]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("textarea, input, button")) return;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  const onDown = (e: ReactPointerEvent) => {
    if (busy || (e.target as HTMLElement).closest("button")) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent) => {
    if (start.current?.id === e.pointerId) setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y });
  };
  const onUp = (e: ReactPointerEvent) => {
    if (start.current?.id !== e.pointerId) return;
    start.current = null;
    setDragging(false);
    const dist = Math.hypot(drag.x, drag.y);
    if (e.type !== "pointercancel" && dist > THROW && at < deck.length - 1) {
      throwCard({ x: drag.x / dist, y: drag.y / dist }, at + 1);
    } else {
      setDrag(ZERO);
    }
  };

  const text = card ? drafts[card.id] ?? (editing ? sent ?? "" : "") : "";
  const send = async () => {
    if (!card || sendInProgress.current || flightTimer.current !== null) return;
    const body = text.trim();
    if (!body) {
      document.getElementById("creator-reply")?.focus();
      return;
    }
    sendInProgress.current = true;
    setSending(true);
    try {
      if (!(await reply(card.id, body))) {
        toast("The note could not be sent. Please try again.");
        return;
      }
      if (tab === "waiting") {
        throwCard({ x: 0, y: -1 }, at < deck.length - 1 ? at + 1 : Math.max(0, at - 1));
      }
      markSent(card.id, body);
      setEditingId(undefined);
      setDrafts((previous) => {
        const remaining = { ...previous };
        delete remaining[card.id];
        return remaining;
      });
      toast(card.sample ? "Sample note saved." : `Note sent to ${card.author}.`);
    } finally {
      sendInProgress.current = false;
      setSending(false);
    }
  };

  const stack = deck.slice(at, at + 3);
  const refreshing = pending || catalog.pending;
  const failed = error || catalog.error;
  const selectedLabel = activeChallenge === null ? null : filters.get(activeChallenge)?.label;
  const refreshInbox = () => { void refresh(); void catalog.refresh(); };

  return (
    <div className="inbox-page">
      <header className="inbox-head">
        <h1>
          Moments <em>for you.</em>
        </h1>
        {queue && !failed && !refreshing ? (
          <p>{showExamples ? "Demo examples." : waitingCount ? `${waitingCount} moments are waiting for a note.` : "You’re all caught up."}</p>
        ) : null}
      </header>

      <div className="inbox-controls">
        {hasExamples ? (
          <div className="inbox-tabs" role="group" aria-label="Inbox source">
            <button aria-pressed={!showExamples} disabled={busy} onClick={() => { setExamples(false); setChallenge(null); resetCursor(); }}>
              Fan submissions
            </button>
            <button aria-pressed={showExamples} disabled={busy} onClick={() => { setExamples(true); setChallenge(null); resetCursor(); }}>
              Demo examples
            </button>
          </div>
        ) : null}
        <StudioRefresh
          refresh={refreshInbox}
          pending={refreshing}
          error={error ? "Couldn’t load the Inbox." : catalog.error ? "Couldn’t load challenge filters." : ""}
        />
      </div>
      <div className="inbox-bar">
        <div className="inbox-tabs" role="tablist" aria-label="Notes">
          <button role="tab" aria-selected={tab === "waiting"} disabled={busy} onClick={() => { setTab("waiting"); resetCursor(); }}>
            To answer <span>{queue ? waitingCount : "–"}</span>
          </button>
          <button role="tab" aria-selected={tab === "sent"} disabled={busy} onClick={() => { setTab("sent"); resetCursor(); }}>
            Sent <span>{queue ? sentCount : "–"}</span>
          </button>
        </div>
        <div className="inbox-filters" role="group" aria-label="Challenge">
          <button aria-pressed={activeChallenge === null} disabled={busy} onClick={() => { setChallenge(null); resetCursor(); }}>
            Everything
          </button>
          {[...filters.values()].map((c) => (
            <button key={c.id} aria-pressed={activeChallenge === c.id} disabled={busy} onClick={() => { setChallenge(c.id); resetCursor(); }}>
              {c.cover ? <img src={c.cover} alt="" /> : <i className="studio-challenge-thumb"><Icon name="camera" /></i>}
              {c.label} <span>{queue ? challengeCounts.get(c.id) ?? 0 : "–"}</span>
            </button>
          ))}
        </div>
      </div>

      {!queue && !failed ? <p className="inbox-empty" role="status">Loading moments…</p> : null}
      {queue && !card && !failed && !refreshing ? (
        <div className="inbox-empty">
          <Icon name={tab === "waiting" ? "check" : "message"} />
          <p>{tab === "waiting"
            ? selectedLabel ? `No moments waiting for ${selectedLabel}.` : "No moments waiting for a note."
            : selectedLabel ? `No notes sent for ${selectedLabel} yet.` : "No notes sent yet."}</p>
        </div>
      ) : null}

      {card ? (
        <div className="deck-layout">
          <section className={`deck-area${dragging || flying ? " lifted" : ""}`} aria-label="Moments">
            <div className="deck">
              {stack
                .map((r, depth) => {
                  const top = depth === 0;
                  const { image, note } = studioCardMedia(r, top && showPrevious);
                  const dx = top ? (flying ? flying.x * 900 : drag.x) : 0;
                  const dy = top ? (flying ? flying.y * 900 : drag.y) : 0;
                  const pull = Math.min(Math.hypot(drag.x, drag.y) / THROW, 1);
                  const style = top
                    ? {
                        transform: `translate(${dx}px, ${dy}px) rotate(${dx / 22}deg)`,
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
                        {image ? (
                          <img src={image} alt={top ? `${r.author}’s photo` : ""} draggable={false} />
                        ) : <span className="ch-cover-empty"><Icon name="camera" /></span>}
                        {top && r.changed && r.firstImage ? (
                          <div className="deck-switch" role="tablist" aria-label="Attempt">
                            <button role="tab" aria-selected={showPrevious} onClick={() => setShowPreviousId(r.id)}>
                              Previous try
                            </button>
                            <button role="tab" aria-selected={!showPrevious} onClick={() => setShowPreviousId(undefined)}>
                              Now
                            </button>
                          </div>
                        ) : null}
                        {top && (drag.x || drag.y) ? <span className="deck-hint" style={{ opacity: pull }}>Later</span> : null}
                      </div>
                      <div className="deck-info">
                        <div className="deck-who">
                          <span className={`avatar ${fanColor(r.author)}`}>{r.author.slice(0, 1)}</span>
                          <div>
                            <strong>{r.author}</strong>
                            <small>
                              {(r.challenge && filters.get(r.challenge)?.label) || r.title || "Challenge"}
                              {now && r.createdAt ? ` · ${ago(ageLabel(r.createdAt, now))}` : ""}
                            </small>
                          </div>
                          {r.visibility === "private" ? (
                            <span className="deck-private" title="Shared just with you">
                              <Icon name="lock" />
                            </span>
                          ) : null}
                        </div>
                        <p className="deck-words">{note}</p>
                      </div>
                    </article>
                  );
                })
                .reverse()}
            </div>
            <div className="deck-nav">
              <button onClick={prev} disabled={busy || at === 0} aria-label="Previous moment">
                ←
              </button>
              <span>
                {at + 1} <small>/ {deck.length}</small>
              </span>
              <button onClick={next} disabled={busy || at >= deck.length - 1} aria-label="Next moment">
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
                <textarea
                  className="form-field"
                  id="creator-reply"
                  aria-label={`Note to ${card.author}`}
                  maxLength={600}
                  placeholder="In your own words…"
                  value={text}
                  disabled={busy}
                  onChange={(e) => setDrafts({ ...drafts, [card.id]: e.target.value })}
                />
                <div className="compose-actions">
                  {tab === "waiting" && at < deck.length - 1 ? (
                    <button className="text-button" onClick={next} disabled={busy}>
                      Later
                    </button>
                  ) : null}
                  <button className="btn btn-primary" onClick={send} disabled={busy}>
                    <Icon name="heart" />
                    {sending ? "Sending…" : sent ? "Update note" : "Send note"}
                  </button>
                </div>
              </>
            ) : (
              <div className="moment-sent">
                <span>
                  <Icon name="heart" /> Your note to {card.author}
                </span>
                <p>{sent}</p>
                <button className="text-button" onClick={() => setEditingId(card.id)} disabled={busy}>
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
