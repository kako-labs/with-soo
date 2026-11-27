"use client";

// SOO 관리자 화면 · Inbox (11/27 재설계).
// 전: 팬 사진이 이름·상태와 함께 세로로 끝없이 나열 → 답장할 것과 보낸 것이 섞이고 같은 팬이 반복됐다.
// 지금: 「To answer / Sent」 탭 · 도전별 거르기 · 사진 격자 또는 팬별 묶음 · 오른쪽 답장 패널 · 보내면 다음 사진으로.
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { usePreview } from "@/lib/preview-state";
import { challenges } from "@/lib/mock/challenges";
import type { StudioRecord } from "@/lib/types";
import { ageDays, ageLabel, inboxFocus, useNow, useStudioQueue } from "./useStudioQueue";

type Tab = "waiting" | "sent";
type Layout = "grid" | "fans";

const QUICK_NOTES = [
  "You came back and made this your own. I love seeing that.",
  "This looks so calm. Thank you for sharing it with me.",
  "Small and real. That is exactly the point.",
];

const COLORS = ["pink", "sage", "lilac", "olive"] as const;
export const fanColor = (name: string) => COLORS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
const challengeName = (id?: string) => (id && challenges[id]?.short) || "Challenge";

// 화면을 떠났다 돌아와도 보던 자리를 기억한다
const memory: { tab: Tab; layout: Layout; challenge: string; id?: string } = { tab: "waiting", layout: "grid", challenge: "all" };

/* eslint-disable @next/next/no-img-element -- 시안과 같은 <img> */
export function StudioInbox() {
  const { reply } = usePreview();
  const { toast } = useOverlay();
  const { queue, markSent } = useStudioQueue();
  const now = useNow();

  const [tab, setTabState] = useState<Tab>(inboxFocus.tab ?? memory.tab);
  const [layout, setLayoutState] = useState<Layout>(memory.layout);
  const [challenge, setChallengeState] = useState(inboxFocus.challenge ?? memory.challenge);
  const [selected, setSelected] = useState<string | undefined>(inboxFocus.id ?? memory.id);
  // 휴대폰에서는 고르면 답장 패널이 화면을 덮는다
  const [sheetOpen, setSheetOpen] = useState(!!inboxFocus.id);
  const [draft, setDraft] = useState<{ id: string; text: string } | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    // Overview에서 넘겨받은 값은 한 번만 쓴다
    delete inboxFocus.id;
    delete inboxFocus.challenge;
    delete inboxFocus.tab;
  }, []);
  useEffect(() => {
    Object.assign(memory, { tab, layout, challenge, id: selected });
  }, [tab, layout, challenge, selected]);

  const replies = useMemo(() => queue?.replies ?? {}, [queue]);
  const all = useMemo(() => queue?.records ?? [], [queue]);
  const isSent = (r: StudioRecord) => !!replies[r.id];

  const inTab = useMemo(() => {
    const list = all.filter((r) => (tab === "sent" ? !!replies[r.id] : !replies[r.id]));
    // 기다리는 것은 오래 기다린 순, 보낸 것은 최근 순
    return list.sort((a, b) => (tab === "waiting" ? (a.createdAt ?? 0) - (b.createdAt ?? 0) : (b.createdAt ?? 0) - (a.createdAt ?? 0)));
  }, [all, replies, tab]);
  const visible = challenge === "all" ? inTab : inTab.filter((r) => r.challenge === challenge);

  const waitingCount = all.filter((r) => !replies[r.id]).length;
  const sentCount = all.length - waitingCount;
  const challengeCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of inTab) if (r.challenge) c[r.challenge] = (c[r.challenge] ?? 0) + 1;
    return c;
  }, [inTab]);

  // 고른 것이 지금 목록에 없으면 첫 번째를 보여 준다 (PC)
  const person = visible.find((r) => r.id === selected) ?? visible[0];
  const index = person ? visible.indexOf(person) : -1;

  const fans = useMemo(() => {
    const m = new Map<string, StudioRecord[]>();
    for (const r of visible) {
      const k = r.fanId ?? r.author;
      m.set(k, [...(m.get(k) ?? []), r]);
    }
    return [...m.values()].sort((a, b) => b.length - a.length);
  }, [visible]);

  const pick = (id: string) => {
    setSelected(id);
    setSheetOpen(true);
    setDraft(null);
    setEditing(false);
  };
  const setTab = (t: Tab) => {
    setTabState(t);
    setSelected(undefined);
    setSheetOpen(false);
    setEditing(false);
  };
  const setChallenge = (c: string) => {
    setChallengeState(c);
    setSelected(undefined);
  };
  const step = (d: number) => {
    const next = visible[index + d];
    if (next) pick(next.id);
  };

  const text = person && draft?.id === person.id ? draft.text : person && editing ? replies[person.id] ?? "" : "";

  const send = async () => {
    if (!person) return;
    const body = text.trim();
    if (!body) {
      document.getElementById("creator-reply")?.focus();
      toast("Add a little note first.");
      return;
    }
    if (!(await reply(person.id, body))) {
      toast("The note could not be sent. Please try again.");
      return;
    }
    // 보내면 이 목록에서 빠지므로 다음 사진을 고른다
    const rest = visible.filter((r) => r.id !== person.id);
    const next = tab === "waiting" ? rest[Math.min(index, rest.length - 1)] : person;
    markSent(person.id, body);
    setDraft(null);
    setEditing(false);
    setSelected(next?.id);
    if (!next) setSheetOpen(false);
    toast(tab === "waiting" && next ? `Note sent to ${person.author}. Next: ${next.author}` : `Note sent to ${person.author}.`);
  };

  return (
    <div className="inbox-page">
      <header className="inbox-head">
        <h1>Inbox</h1>
        <div className="inbox-tabs" role="tablist" aria-label="Notes">
          <button role="tab" aria-selected={tab === "waiting"} onClick={() => setTab("waiting")}>
            To answer <span>{queue ? waitingCount : "–"}</span>
          </button>
          <button role="tab" aria-selected={tab === "sent"} onClick={() => setTab("sent")}>
            Sent <span>{queue ? sentCount : "–"}</span>
          </button>
        </div>
        <div className="inbox-layout" aria-label="Layout">
          <button aria-pressed={layout === "grid"} onClick={() => setLayoutState("grid")} title="All photos">
            <GridGlyph />
          </button>
          <button aria-pressed={layout === "fans"} onClick={() => setLayoutState("fans")} title="By fan">
            <Icon name="people" />
          </button>
        </div>
      </header>

      <div className="inbox-filters" aria-label="Challenge">
        <button aria-pressed={challenge === "all"} onClick={() => setChallenge("all")}>
          All <span>{inTab.length}</span>
        </button>
        {Object.values(challenges).map((c) => (
          <button key={c.id} aria-pressed={challenge === c.id} onClick={() => setChallenge(c.id)}>
            <img src={c.cover} alt="" />
            {c.short} <span>{challengeCounts[c.id] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="inbox-body">
        <section className="inbox-list" aria-label={tab === "waiting" ? "Photos to answer" : "Notes sent"}>
          {!queue ? <p className="inbox-empty">Loading…</p> : null}
          {queue && !visible.length ? (
            <div className="inbox-empty">
              <Icon name={tab === "waiting" ? "check" : "message"} />
              <p>{tab === "waiting" ? "All caught up." : "No notes sent yet."}</p>
            </div>
          ) : null}

          {layout === "grid" ? (
            <div className="inbox-grid">
              {visible.map((r) => (
                <Tile key={r.id} r={r} now={now} active={r.id === person?.id} sent={isSent(r)} onPick={pick} />
              ))}
            </div>
          ) : (
            <div className="inbox-fans">
              {fans.map((list) => (
                <div className="fan-row" key={list[0].fanId ?? list[0].author}>
                  <div className="fan-who">
                    <span className={`avatar ${fanColor(list[0].author)}`}>{list[0].author.slice(0, 1)}</span>
                    <strong>{list[0].author}</strong>
                    <span className="fan-count">{list.length}</span>
                  </div>
                  <div className="fan-strip">
                    {list.map((r) => (
                      <Tile key={r.id} r={r} now={now} active={r.id === person?.id} sent={isSent(r)} onPick={pick} compact />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {person ? (
          <aside className={`inbox-panel${sheetOpen ? " open" : ""}`} aria-label={`${person.author}’s photo`}>
            <div className="panel-top">
              <button className="panel-back" onClick={() => setSheetOpen(false)} aria-label="Back to the list">
                <Icon name="close" />
              </button>
              <span className={`avatar ${fanColor(person.author)}`}>{person.author.slice(0, 1)}</span>
              <div className="panel-who">
                <strong>{person.author}</strong>
                <small>
                  {challengeName(person.challenge)} · {ageLabel(person.createdAt, now) === "now" ? "just now" : `${ageLabel(person.createdAt, now)} ago`}
                </small>
              </div>
              <div className="panel-step">
                <button onClick={() => step(-1)} disabled={index <= 0} aria-label="Previous">
                  ‹
                </button>
                <span>
                  {index + 1}/{visible.length}
                </span>
                <button onClick={() => step(1)} disabled={index >= visible.length - 1} aria-label="Next">
                  ›
                </button>
              </div>
            </div>

            <div className="panel-tags">
              {person.changed ? (
                <span className="tag tag-back">
                  <RetryGlyph /> Came back
                </span>
              ) : (
                <span className="tag">First try</span>
              )}
              <span className="tag">
                <Icon name={person.visibility === "private" ? "lock" : "people"} />
                {person.visibility === "private" ? "Just Soo" : "Public"}
              </span>
              {person.yt ? (
                <span className="tag">
                  <Icon name="play" /> OK for video
                </span>
              ) : null}
            </div>

            <div className={`panel-compare${person.changed ? " pair" : ""}`}>
              {person.changed ? (
                <figure>
                  <img src={person.firstImage || person.image} alt={`${person.author}’s first try`} />
                  <figcaption>
                    <b>{person.firstDay}</b> First try
                  </figcaption>
                  {person.firstNote ? <p>{person.firstNote}</p> : null}
                </figure>
              ) : null}
              <figure>
                <img src={person.image} alt={`${person.author}’s photo`} />
                <figcaption>
                  <b>{person.day}</b> {person.changed ? "Now" : "First try"}
                </figcaption>
                {person.note ? <p>{person.note}</p> : null}
              </figure>
            </div>

            {isSent(person) && !editing ? (
              <div className="panel-sent">
                <span className="eyebrow">
                  <Icon name="heart" /> Your note
                </span>
                <p>{replies[person.id]}</p>
                <button className="text-button" onClick={() => setEditing(true)}>
                  Edit note
                </button>
              </div>
            ) : (
              <div className="panel-compose">
                <div className="quick-notes" aria-label="Quick notes">
                  {QUICK_NOTES.map((q) => (
                    <button key={q} onClick={() => setDraft({ id: person.id, text: q })}>
                      {q}
                    </button>
                  ))}
                </div>
                <textarea
                  className="form-field"
                  id="creator-reply"
                  aria-label={`Note to ${person.author}`}
                  maxLength={600}
                  placeholder={`A note to ${person.author}…`}
                  value={text}
                  onChange={(e) => setDraft({ id: person.id, text: e.target.value })}
                />
                <div className="compose-actions">
                  <small>{text.length}/600</small>
                  {tab === "waiting" && index < visible.length - 1 ? (
                    <button className="btn btn-secondary" onClick={() => step(1)}>
                      Skip
                    </button>
                  ) : null}
                  <button className="btn btn-primary" onClick={send}>
                    <Icon name="heart" />
                    {isSent(person) ? "Update note" : "Send note"}
                  </button>
                </div>
              </div>
            )}
          </aside>
        ) : null}
      </div>
    </div>
  );
}

function Tile({
  r,
  now,
  active,
  sent,
  onPick,
  compact,
}: {
  r: StudioRecord;
  now: number;
  active: boolean;
  sent: boolean;
  onPick: (id: string) => void;
  compact?: boolean;
}) {
  const old = !sent && ageDays(r.createdAt, now) >= 3;
  return (
    <button
      className={`inbox-tile${active ? " active" : ""}${compact ? " compact" : ""}`}
      onClick={() => onPick(r.id)}
      aria-label={`${r.author}, ${challengeName(r.challenge)}${sent ? ", note sent" : ""}`}
    >
      <img src={r.image} alt="" loading="lazy" />
      <span className="tile-badges">
        {r.changed ? (
          <span className="tile-badge" title="Came back">
            <RetryGlyph />
          </span>
        ) : null}
        {r.visibility === "private" ? (
          <span className="tile-badge" title="Just Soo">
            <Icon name="lock" />
          </span>
        ) : null}
      </span>
      {sent ? (
        <span className="tile-sent" title="Note sent">
          <Icon name="check" />
        </span>
      ) : (
        <span className={`tile-age${old ? " old" : ""}`}>{ageLabel(r.createdAt, now)}</span>
      )}
      {compact ? null : (
        <span className="tile-name">
          <strong>{r.author}</strong>
          <small>{challengeName(r.challenge)}</small>
        </span>
      )}
    </button>
  );
}

export function RetryGlyph() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5" />
    </svg>
  );
}

function GridGlyph() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </svg>
  );
}
