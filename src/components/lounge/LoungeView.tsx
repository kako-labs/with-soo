"use client";

// Circle 라운지 (11/25): 유료 구독자(Circle)만 들어오는 대화방. 팬 앱·SOO 화면과 따로 된 화면.
// 사용자 11/25: "커뮤니티 기능은 유료구독한 사람들만" → "디자인 퀄리티 좋게" → "글자가 너무 커서 몇 개 못 본다,
//   나눠놓지 말고 그냥 한 채팅방으로".
// 레퍼런스: Substack Chat — 크리에이터(SOO)가 연 질문이 맨 위에 고정되고, 모두가 한 방에서 이야기한다.
// SOO의 글은 같은 흐름 안에 편지 카드로 섞여 보인다.
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Flower, Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { lounge, sampleMembers } from "@/lib/mock/chat";
import { DraftRequest } from "@/lib/draft-request";
import { LatestRead } from "@/lib/latest-read";
import { PreviewStatus } from "@/components/shell/PreviewStatus";
import { loadChannel, sendMessage, toggleMessageHeart } from "@/server/actions";
import { guarded } from "@/lib/session-guard";
import type { ChatMessage } from "@/lib/types";
import { useOpenMembership } from "@/components/circle/useOpenMembership";

/* eslint-disable @next/next/no-img-element */

const here = sampleMembers.filter((m) => m.online);

export function LoungeView() {
  return <PreviewStatus><Lounge /></PreviewStatus>;
}

function Lounge() {
  const { state } = usePreview();
  if (!state.circle) return <LoungeLocked />;

  return (
    <div className="lx">
      <header className="lx-top">
        <Link href="/circle" className="lx-home" aria-label="Back to with soo">
          <span>←</span>
          <Flower />
          <b>with soo</b>
        </Link>
        <div className="lx-title">
          <small>SOO’S CIRCLE</small>
          <strong>The lounge</strong>
        </div>
        <div className="lx-here" title="Sample Circle members">
          <div>
            {here.map((m) => (
              <span key={m.name} className={`avatar ${m.color}`}>
                {m.initial}
              </span>
            ))}
            <span className="avatar olive">Y</span>
          </div>
          <small>
            <i /> Sample members
          </small>
        </div>
      </header>
      <Room />
    </div>
  );
}

function LoungeLocked() {
  const openMembership = useOpenMembership();
  return (
    <div className="lx-locked">
      <div className="lx-locked-art">
        {["/assets/rice-1.jpg", "/assets/walk.jpg", "/assets/table.jpg", "/assets/noodles.jpg"].map((src, i) => (
          <img key={src} src={src} alt="" style={{ ["--i" as string]: i }} />
        ))}
        <img className="soo" src="/assets/soo-story.jpg" alt="" />
      </div>
      <span className="lx-eyebrow">SOO’S CIRCLE · MEMBERS ONLY</span>
      <h1>
        Pull up a chair in <em>the lounge.</em>
      </h1>
      <p>One room for Circle members. Soo opens the conversation with a question, drops in with little notes, and you talk it through together.</p>
      <button className="lx-join" onClick={() => openMembership()}>
        Join the Circle · $3.99 / month
      </button>
      <Link href="/" className="lx-back-link">
        Back to with soo
      </Link>
    </div>
  );
}

function dayKey(t: number) {
  const d = new Date(t);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(d)) / 86_400_000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

function clock(t: number) {
  return new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function Room() {
  const { state } = usePreview();
  const [msgs, setMsgs] = useState<ChatMessage[] | null>(null);
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState("");
  const [sending, setSending] = useState(false);
  const [savingHeart, setSavingHeart] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const [sendRequest] = useState(() => new DraftRequest());
  const [reads] = useState(() => new LatestRead());
  const myPhoto = state.submissions.find((s) => s.image)?.image ?? "";

  const refresh = useCallback(() => reads.run(() => guarded(() => loadChannel(lounge.id)), (messages) => {
    setMsgs(messages);
    setLoadError(false);
  }, () => setLoadError(true)), [reads]);

  useEffect(() => {
    void refresh();
    // Poll only while the tab is visible: every poll keeps the database awake (Free plan hours).
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 20_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisible);
      reads.invalidate();
    };
  }, [reads, refresh]);

  const lastMessage = msgs?.at(-1)?.id;
  useLayoutEffect(() => {
    if (atBottom.current && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [lastMessage]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setActionError("");
    try {
      const input = sendRequest.identify({ channel: lounge.id, text: body, image: attachment || undefined });
      const saved = await guarded(() => sendMessage(input));
      sendRequest.clear();
      reads.invalidate();
      atBottom.current = true;
      setMsgs((m) => [...(m ?? []).filter((item) => item.id !== saved.id), saved]);
      setText("");
      setAttachment("");
      void refresh();
    } catch {
      setActionError("We couldn’t confirm your message was sent. Your draft is here. Try sending again.");
      void refresh();
    } finally {
      setSending(false);
    }
  };

  const toggleHeart = async (id: string) => {
    if (savingHeart) return;
    setSavingHeart(id);
    setActionError("");
    try {
      const hearted = await guarded(() => toggleMessageHeart(id));
      reads.invalidate();
      setMsgs((m) => m?.map((item) => item.id === id ? {
        ...item, hearted, hearts: Math.max(0, (item.hearts ?? 0) + Number(hearted) - Number(!!item.hearted)),
      } : item) ?? null);
      void refresh();
    } catch {
      setActionError("We couldn’t confirm your heart was saved. Check its current state before trying again.");
      await refresh();
    } finally {
      setSavingHeart(null);
    }
  };

  let prevWho = "";
  let prevDay = "";

  return (
    <section className="lx-panel" aria-label="The lounge">
      <div className="lx-pin">
        <img src="/assets/soo-story.jpg" alt="" />
        <p>
          <small>SOO ASKS</small> “{lounge.prompt}”
        </p>
        <span className="lx-pin-tag">
          <Icon name="bookmark" /> Pinned
        </span>
      </div>

      {loadError && <div className="lx-feedback" role="alert">
        The lounge could not be refreshed. <button className="text-button" onClick={() => void refresh()}>Try again</button>
      </div>}
      <div className="lx-msgs" ref={list} onScroll={(event) => {
        const el = event.currentTarget;
        atBottom.current = el.scrollHeight - el.clientHeight - el.scrollTop < 48;
      }}>
        {msgs === null && !loadError ? <p className="lx-empty">Opening the door…</p> : null}
        {msgs?.length === 0 && !loadError ? <p className="lx-empty">It’s quiet in here. Say hello.</p> : null}
        {msgs?.map((m) => {
          const day = dayKey(m.createdAt);
          const newDay = day !== prevDay;
          prevDay = day;
          const who = m.soo ? "soo" : m.mine ? "me" : m.author;
          const cont = !newDay && prevWho === who && !m.soo;
          prevWho = who;
          const on = !!m.hearted;
          const hearts = m.hearts ?? 0;
          const tag = m.tag ? state.challenges.find((c) => c.id === m.tag)?.short : "";
          return (
            <div key={m.id}>
              {newDay ? <div className="lx-day">{day}</div> : null}
              {m.soo ? (
                <article className="lx-letter">
                  <img className="lx-letter-face" src="/assets/soo-story.jpg" alt="" />
                  <div>
                    <header>
                      <strong>Soo</strong>
                      <em>{m.sample ? "Creator · Sample" : "Creator"}</em>
                      <time>{clock(m.createdAt)}</time>
                    </header>
                    <p>{m.text}</p>
                    {m.image ? <img className="lx-letter-photo" src={m.image} alt="" /> : null}
                    <button aria-label={on ? "Remove heart" : "Send a heart"} className={`lx-heart ${on ? "on" : ""}`} disabled={savingHeart !== null} aria-pressed={on} onClick={() => toggleHeart(m.id)}>
                      <Icon name="heart" /> {hearts}
                    </button>
                  </div>
                </article>
              ) : (
                <div className={`lx-msg ${m.mine ? "mine" : ""} ${cont ? "cont" : ""}`}>
                  {!m.mine ? <span className={`avatar ${m.color}`}>{cont ? "" : m.initial}</span> : null}
                  <div className="lx-stack">
                    {!cont ? (
                      <small className="lx-name">
                        {m.mine ? "You" : m.author}{m.sample ? " · Sample" : ""} <time>{clock(m.createdAt)}</time>
                      </small>
                    ) : null}
                    {m.image ? (
                      <span className="lx-photo">
                        <img src={m.image} alt="" />
                        {tag ? <b>{tag}</b> : null}
                      </span>
                    ) : tag ? (
                      <b className="lx-tag">{tag}</b>
                    ) : null}
                    <div className="lx-bubble">
                      <p>{m.text}</p>
                      <button className={`lx-heart ${on ? "on" : ""} ${hearts ? "" : "ghost"}`} disabled={savingHeart !== null} aria-pressed={on} onClick={() => toggleHeart(m.id)} aria-label={on ? "Remove heart" : "Send a heart"}>
                        <Icon name="heart" />
                        {hearts ? <span>{hearts}</span> : null}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {actionError && <p className="lx-feedback" role="alert">{actionError}</p>}
      <form className="lx-write" aria-busy={sending} onSubmit={send}>
        {attachment || myPhoto ? (
          <button type="button" className={`lx-attach ${attachment ? "on" : ""}`} disabled={sending} onClick={() => setAttachment((current) => current ? "" : myPhoto)} aria-pressed={!!attachment} title="Add my latest photo">
            <img src={attachment || myPhoto} alt="" />
            {attachment ? <Icon name="check" /> : <Icon name="plus" />}
          </button>
        ) : null}
        <input aria-label="Message" disabled={sending} value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something to the Circle…" maxLength={500} />
        <button className="lx-send" disabled={!text.trim() || sending || msgs === null} aria-label={sending ? "Sending…" : "Send"}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h13M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>
      <p className="lx-sample">{sending ? "Sending your message…" : "Only Circle members can read this room."}</p>
    </section>
  );
}
