"use client";

// Circle 라운지 (11/25): 유료 구독자(Circle)만 들어오는 대화방. 팬 앱·SOO 화면과 따로 된 화면.
// 사용자 11/25: "커뮤니티 기능은 유료구독한 사람들만" → "디자인 퀄리티 좋게" → "글자가 너무 커서 몇 개 못 본다,
//   나눠놓지 말고 그냥 한 채팅방으로".
// 레퍼런스: Substack Chat — 크리에이터(SOO)가 연 질문이 맨 위에 고정되고, 모두가 한 방에서 이야기한다.
// SOO의 글은 같은 흐름 안에 편지 카드로 섞여 보인다.
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Flower, Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { lounge, sampleMembers } from "@/lib/mock/chat";
import { challenges } from "@/lib/mock/challenges";
import { loadChannel, sendMessage } from "@/server/actions";
import type { ChatMessage } from "@/lib/types";
import { useOpenMembership } from "@/components/circle/useOpenMembership";

/* eslint-disable @next/next/no-img-element */

const here = sampleMembers.filter((m) => m.online);

export function LoungeView() {
  const { state, hydrated } = usePreview();
  if (!hydrated) return <div className="lx lx-loading" />;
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
        <div className="lx-here" title="Members here now">
          <div>
            {here.map((m) => (
              <span key={m.name} className={`avatar ${m.color}`}>
                {m.initial}
              </span>
            ))}
            <span className="avatar olive">O</span>
          </div>
          <small>
            <i /> {here.length + 1} here now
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
  const [hearted, setHearted] = useState<Record<string, boolean>>({});
  const [text, setText] = useState("");
  const [attach, setAttach] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  // 내 가장 최근 사진 한 장을 같이 보낼 수 있다
  const myPhoto = state.submissions.find((s) => s.image)?.image ?? "";

  const refresh = useCallback(() => {
    loadChannel(lounge.id)
      .then(setMsgs)
      .catch(() => setMsgs((x) => x ?? []));
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 20_000);
    return () => clearInterval(t);
  }, [refresh]);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [msgs]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    const image = attach && myPhoto ? myPhoto : undefined;
    const temp: ChatMessage = { id: "temp-" + Date.now(), author: "Olivia", initial: "O", color: "olive", mine: true, circle: true, text: body, image: image ?? "", createdAt: Date.now() };
    setMsgs((m) => [...(m ?? []), temp]);
    setText("");
    setAttach(false);
    try {
      const saved = await sendMessage({ channel: lounge.id, text: body, image });
      setMsgs((m) => (m ?? []).map((x) => (x.id === temp.id ? saved : x)));
    } catch {
      setMsgs((m) => (m ?? []).filter((x) => x.id !== temp.id));
      setText(body);
    }
  };

  const toggleHeart = (id: string) => setHearted((h) => ({ ...h, [id]: !h[id] }));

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

      <div className="lx-msgs" ref={list}>
        {msgs === null ? <p className="lx-empty">Opening the door…</p> : null}
        {msgs?.length === 0 ? <p className="lx-empty">It’s quiet in here. Say hello.</p> : null}
        {msgs?.map((m) => {
          const day = dayKey(m.createdAt);
          const newDay = day !== prevDay;
          prevDay = day;
          const who = m.soo ? "soo" : m.mine ? "me" : m.author;
          const cont = !newDay && prevWho === who && !m.soo;
          prevWho = who;
          const on = !!hearted[m.id];
          const hearts = (m.hearts ?? 0) + (on ? 1 : 0);
          const tag = m.tag ? challenges[m.tag]?.short : "";
          return (
            <div key={m.id}>
              {newDay ? <div className="lx-day">{day}</div> : null}
              {m.soo ? (
                <article className="lx-letter">
                  <img className="lx-letter-face" src="/assets/soo-story.jpg" alt="" />
                  <div>
                    <header>
                      <strong>Soo</strong>
                      <em>Creator</em>
                      <time>{clock(m.createdAt)}</time>
                    </header>
                    <p>{m.text}</p>
                    {m.image ? <img className="lx-letter-photo" src={m.image} alt="" /> : null}
                    <button className={`lx-heart ${on ? "on" : ""}`} onClick={() => toggleHeart(m.id)}>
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
                        {m.mine ? "You" : m.author} <time>{clock(m.createdAt)}</time>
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
                      <button className={`lx-heart ${on ? "on" : ""} ${hearts ? "" : "ghost"}`} onClick={() => toggleHeart(m.id)} aria-label="Send a heart">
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

      <form className="lx-write" onSubmit={send}>
        {myPhoto ? (
          <button type="button" className={`lx-attach ${attach ? "on" : ""}`} onClick={() => setAttach((a) => !a)} aria-pressed={attach} title="Add my latest photo">
            <img src={myPhoto} alt="" />
            {attach ? <Icon name="check" /> : <Icon name="plus" />}
          </button>
        ) : null}
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something to the Circle…" maxLength={500} />
        <button className="lx-send" disabled={!text.trim()} aria-label="Send">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h13M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>
      <p className="lx-sample">Members and messages are samples.</p>
    </section>
  );
}
