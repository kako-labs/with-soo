"use client";

// 시안 map.html + map.js (+ 앱 안에 넣는 map-component.js) 를 옮김.
// 시안처럼 <soo-participation-map> 의 shadow DOM 안에 그려서 styles.css 와 섞이지 않게 한다.
//   embedded  — My story 「My map」 탭 안 (머리말·맺음말·푸터는 CSS로 숨김, 시안과 같음)
//   기본       — /me/map 단독 화면 (시안 map.html: 자체 상단바 포함, 앱 화면을 덮는다)

import Link from "next/link";
import { createPortal } from "react-dom";
import {
  useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DetailedHTMLProps, type HTMLAttributes, type ReactNode,
} from "react";
import {
  mapCaptions, mapCategoryMeta, mapRows, mapStories, type MapCategory, type MapEvent, type MapStory,
} from "@/lib/mock/map";
import { mapBaseCss, mapEmbeddedCss } from "./mapStyles";

/* eslint-disable @next/next/no-img-element */

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "soo-participation-map": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
    }
  }
}

type Filter = "all" | MapCategory;
type View = "map" | "list";

interface Moment {
  key: string;
  s: MapStory;
  e: MapEvent;
  index: number;
  x: number;
  y: number;
  caption: string;
  reply?: MapEvent;
}

/** 시안 moments(): week 주까지의 시도 하나하나 */
function momentsFor(week: number): Moment[] {
  const cutoff = week * 7;
  return mapStories
    .flatMap((s) => {
      const attempts = s.events.filter((e) => e.type !== "reply");
      return attempts.map((e, i) => ({
        key: s.id + "-" + e.day,
        s,
        e,
        index: i,
        x: 205 + ((e.day - 0.5) / 28) * 860,
        y: mapRows[s.id],
        caption: mapCaptions[s.id][i],
        reply: s.events.find(
          (r) => r.type === "reply" && r.day > e.day && r.day < (attempts[i + 1]?.day || 99) && r.day <= cutoff,
        ),
      }));
    })
    .filter((m) => m.e.day <= cutoff);
}

const keysFor = (week: number) => new Set(momentsFor(week).map((m) => m.key));
const pct = (v: number, total: number) => `${(v / total) * 100}%`;
const nodeColor = (color: string) => ({ "--node-color": color }) as CSSProperties;

type Detail = { kind: "moment"; key: string } | { kind: "retry"; id: string } | null;

const PAPER_NODE = (
  <span className="paper-node">
    <svg viewBox="0 0 80 70" aria-hidden="true">
      <rect x="17" y="8" width="48" height="54" rx="3" fill="#fffaf1" transform="rotate(-9 40 35)" />
      <path d="M26 23h28M25 31h29M24 39h25M23 47h19" stroke="#c7b3cf" strokeWidth="2" strokeLinecap="round" />
      <path d="M54 48c-6-9-13 2-1 8 12-7 5-17 1-8Z" fill="#bb8fae" />
    </svg>
  </span>
);

function MapContent({ embedded, root }: { embedded: boolean; root: ShadowRoot }) {
  const [week, setWeek] = useState(4);
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<View>("map");
  const [selected, setSelected] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  // 시안 lastKeys: 직전 화면에 있던 점 (없던 점에 is-new)
  const [lastKeys, setLastKeys] = useState<Set<string>>(() => new Set());
  const [detail, setDetail] = useState<Detail>(null);
  const [detailSeq, setDetailSeq] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<string | null>(null);

  const all = useMemo(() => momentsFor(week), [week]);
  const match = useCallback((m: Moment) => filter === "all" || m.s.category === filter, [filter]);
  const shown = all.filter(match);
  const activityCount = new Set(all.map((m) => m.s.id)).size;
  const replies = all.filter((m) => m.reply).length;
  const cutoff = week * 7;
  const returns = all.length - activityCount;

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  // 화면이 좁으면 처음에 조금 옆으로 (시안과 같음)
  useEffect(() => {
    if (window.innerWidth <= 700) {
      requestAnimationFrame(() => {
        if (windowRef.current) windowRef.current.scrollLeft = 90;
      });
    }
  }, []);

  // 「Watch it grow」 — 1주부터 1.4초마다 한 주씩
  useEffect(() => {
    if (!playing) return;
    let w = 1;
    const timer = setInterval(() => {
      setLastKeys(keysFor(w));
      w += 1;
      setWeek(w);
      if (w >= 4) setPlaying(false);
    }, 1400);
    return () => clearInterval(timer);
  }, [playing]);

  // 서랍(dialog) 열기
  useEffect(() => {
    if (!detailSeq) return;
    const d = dialogRef.current;
    if (!d) return;
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }, [detailSeq]);

  // 닫히면 고른 점으로 포커스를 돌려준다 / 바깥 클릭으로 닫기
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const onClose = () => {
      const key = selectedRef.current;
      const b = key ? root.querySelector<HTMLElement>(`.moment-node[data-moment="${key}"]`) : null;
      b?.focus({ preventScroll: true });
    };
    const onClick = (e: MouseEvent) => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    };
    d.addEventListener("close", onClose);
    d.addEventListener("click", onClick);
    return () => {
      d.removeEventListener("close", onClose);
      d.removeEventListener("click", onClick);
    };
  }, [root]);

  const stop = () => setPlaying(false);
  const touch = () => setLastKeys(new Set(all.map((m) => m.key)));

  const openMoment = (key: string) => {
    const m = all.find((a) => a.key === key);
    if (!m) return;
    touch();
    setSelected(key);
    if (!match(m)) setFilter("all");
    setDetail({ kind: "moment", key });
    setDetailSeq((n) => n + 1);
  };
  const openRetry = (id: string) => {
    setDetail({ kind: "retry", id });
    setDetailSeq((n) => n + 1);
  };
  const closeDetail = () => dialogRef.current?.close();

  // 연결선 · 분야 시작점 · 다시 해 본 표시
  const paths: ReactNode[] = [];
  const roots: ReactNode[] = [];
  const tags: ReactNode[] = [];
  for (const [cat, meta] of Object.entries(mapCategoryMeta) as [MapCategory, (typeof mapCategoryMeta)[MapCategory]][]) {
    const catMoments = all.filter((m) => m.s.category === cat);
    if (!catMoments.length) continue;
    roots.push(
      <span
        key={"root-" + cat}
        className="root-dot"
        style={{
          left: pct(170, 1120), top: pct(meta.y, 600), ...nodeColor(meta.color),
          opacity: filter === "all" || filter === cat ? 1 : 0.15,
        }}
      />,
    );
    for (const s of mapStories.filter((st) => st.category === cat)) {
      const thread = all.filter((m) => m.s.id === s.id);
      const first = thread[0];
      if (!first) continue;
      const dim = filter !== "all" && filter !== cat ? "dim" : "";
      paths.push(
        <path
          key={"o-" + s.id}
          className={`line-${cat} origin ${dim}`}
          d={`M170 ${meta.y} C225 ${meta.y},${first.x - 85} ${first.y},${first.x} ${first.y}`}
        />,
      );
      thread.slice(1).forEach((m, i) => {
        const prev = thread[i];
        paths.push(
          <path
            key={"r-" + m.key}
            className={`line-${cat} ${dim} retry-line`}
            data-thread={s.id}
            d={`M${prev.x} ${prev.y} C${prev.x + 80} ${prev.y},${m.x - 80} ${m.y},${m.x} ${m.y}`}
          />,
        );
      });
      const tagStyle = thread.length > 1
        ? { left: pct((thread[0].x + thread[1].x) / 2, 1120), top: pct(first.y - 22, 600) }
        : undefined;
      if (tagStyle && s.id === "chicken" && (filter === "all" || filter === cat))
        tags.push(
          <span key="tag-chicken" className="thread-tag" style={tagStyle}>
            <i>↻</i>Came back to this
          </span>,
        );
      if (tagStyle && s.id === "walk" && (filter === "all" || filter === cat))
        tags.push(
          <span key="tag-walk" className="thread-tag outside-tag" style={tagStyle}>
            <i>↻</i>A little more outside
          </span>,
        );
    }
  }

  const current = detail?.kind === "moment" ? all.find((a) => a.key === detail.key) : undefined;
  const thread = current ? all.filter((a) => a.s.id === current.s.id) : [];
  const retryStory = detail?.kind === "retry" ? mapStories.find((s) => s.id === detail.id) || mapStories[0] : undefined;

  const filterButton = (id: Filter, label: ReactNode) => (
    <button
      data-filter={id}
      aria-pressed={filter === id}
      onClick={() => {
        touch();
        setFilter(id);
      }}
    >
      {label}
    </button>
  );
  const viewButton = (id: View, label: ReactNode) => (
    <button
      data-view={id}
      aria-pressed={view === id}
      onClick={() => {
        touch();
        setView(id);
      }}
    >
      {label}
    </button>
  );

  return (
    <>
      <style>{mapBaseCss + (embedded ? "\n" + mapEmbeddedCss : "")}</style>
      {!embedded && (
        <>
          <a
            className="skip"
            href="#content"
            onClick={(e) => {
              e.preventDefault();
              root.getElementById("content")?.scrollIntoView();
            }}
          >
            Skip to my map
          </a>
          <header className="top">
            <Link className="brand" href="/me">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d="M16 12C7-2 1 10 12 16-2 25 10 31 16 20c9 14 15 2 4-4C34 7 22 1 16 12Z" fill="currentColor" />
                <circle cx="16" cy="16" r="3" fill="white" />
              </svg>
              with <b>soo.</b>
            </Link>
            <nav aria-label="Main navigation">
              <Link href="/">Today</Link>
              <Link href="/together">Together</Link>
              <Link href="/me/map" className="active" aria-current="page">
                My story
              </Link>
            </nav>
            <Link className="profile" href="/me">
              <span>O</span>
              <strong>Olivia</strong>
              <span className="profile-label">MY CORNER</span>
            </Link>
          </header>
        </>
      )}
      <main id="content">
        <section className="page-heading">
          <div>
            <span className="eyebrow">LITTLE THINGS. A LIFE THAT’S YOURS.</span>
            <h1>
              My December<span className="title-dot">.</span>
            </h1>
            <p>You tried. You came back. Look how much you’ve made room for.</p>
          </div>
          <div className="month-summary" aria-label="Your sample month">
            <div>
              <strong id="moment-count">{all.length}</strong>
              <span>moments</span>
            </div>
            <div>
              <strong id="activity-count">{activityCount}</strong>
              <span>challenges</span>
            </div>
            <div className="reply-stat">
              <strong id="reaction-count">{replies}</strong>
              <span>notes from Soo</span>
            </div>
          </div>
        </section>
        <section className="map-card" aria-label="Your December participation map">
          <div className="toolbar">
            <div className="filters" role="group" aria-label="Filter moments">
              {filterButton("all", <>Everything <span id="all-count">{all.length}</span></>)}
              {filterButton("kitchen", <><i className="color-dot kitchen" />Kitchen</>)}
              {filterButton("outside", <><i className="color-dot outside" />Outside</>)}
              {filterButton("self", <><i className="color-dot self" />For me</>)}
            </div>
            <div className="view-switch" role="group" aria-label="Choose your view">
              {viewButton(
                "map",
                <>
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M5 5l10 4-8 6M5 5l2 10" />
                    <circle cx="5" cy="5" r="2" />
                    <circle cx="15" cy="9" r="2" />
                    <circle cx="7" cy="15" r="2" />
                  </svg>
                  Map
                </>,
              )}
              {viewButton(
                "list",
                <>
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M7 5h9M7 10h9M7 15h9M3 5h.1M3 10h.1M3 15h.1" />
                  </svg>
                  List
                </>,
              )}
            </div>
          </div>
          <div id="map-view" hidden={view !== "map"}>
            <div
              className="map-viewport"
              id="map-window"
              ref={windowRef}
              tabIndex={0}
              aria-label="December map. Each photo is one attempt. Scroll sideways on smaller screens."
            >
              <div className="map-scene" id="map-scene">
                <div className="week-grid" aria-hidden="true">
                  <div>DEC 1—7<span>A little beginning</span></div>
                  <div>DEC 8—14<span>Making it my own</span></div>
                  <div>DEC 15—21<span>Finding a rhythm</span></div>
                  <div>DEC 22—28<span>Look how far I’ve come</span></div>
                </div>
                <div className="lane lane-kitchen"><span>IN THE KITCHEN</span></div>
                <div className="lane lane-outside"><span>A LITTLE OUTSIDE</span></div>
                <div className="lane lane-self"><span>TIME FOR ME</span></div>
                <svg id="connections" viewBox="0 0 1120 600" preserveAspectRatio="none" aria-hidden="true">
                  {paths}
                </svg>
                <div id="map-nodes">
                  {roots}
                  {tags}
                  {all.map((m) => (
                    <button
                      key={m.key}
                      className={`moment-node ${match(m) ? "" : "dim"} ${m.key === selected ? "is-active" : ""} ${lastKeys.has(m.key) ? "" : "is-new"}`}
                      data-moment={m.key}
                      style={{ left: pct(m.x, 1120), top: pct(m.y, 600), ...nodeColor(mapCategoryMeta[m.s.category].color) }}
                      title={`${m.caption} · Dec ${m.e.day}`}
                      aria-label={`December ${m.e.day}: ${m.s.title}, attempt ${m.index + 1}${m.reply ? ", Soo left a note" : ""}`}
                      aria-pressed={selected === m.key}
                      onClick={() => openMoment(m.key)}
                    >
                      <span className="node-photo">{m.e.image ? <img src={m.e.image} alt="" /> : PAPER_NODE}</span>
                      {m.index > 0 ? <span className="attempt-number">{m.index + 1}</span> : null}
                      {m.reply ? (
                        <span className="soo-pin">
                          <img src="/assets/soo-story.jpg" alt="Soo left a sample reply" />
                        </span>
                      ) : null}
                      <span className="node-caption">
                        <strong>{m.caption}</strong>
                        <small>
                          DEC {m.e.day}
                          {m.index === 0 ? " · FIRST TRY" : " · TRY " + (m.index + 1)}
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
                <div id="map-empty" hidden={shown.length > 0}>
                  No moments in this part of your story yet.
                </div>
              </div>
            </div>
            <p className="mobile-hint">Swipe to explore · Tap a photo</p>
          </div>
          <div id="list-view" hidden={view !== "list"}>
            <div id="moments-list">
              {[...shown]
                .sort((a, b) => b.e.day - a.e.day)
                .map((m) => (
                  <button key={m.key} className="list-moment" data-moment={m.key} onClick={() => openMoment(m.key)}>
                    {m.e.image ? (
                      <img src={m.e.image} alt="Reference photo for this fictional moment" />
                    ) : (
                      <span className="list-paper">Dear future me…</span>
                    )}
                    <div>
                      <small>
                        DEC {m.e.day} · {m.index ? "TRY " + (m.index + 1) : "FIRST TRY"}
                      </small>
                      <strong>{m.e.title}</strong>
                      <p>
                        {m.s.title}
                        {m.reply ? " · A note from Soo" : ""}
                      </p>
                    </div>
                  </button>
                ))}
            </div>
            <p className="empty" id="empty" hidden={shown.length > 0}>
              This part of the story is still to come. Try a later date.
            </p>
          </div>
          <div className="map-legend">
            <div>
              <span>
                <i className="legend-photo" />A moment
              </span>
              <span>
                <i className="legend-line" />
                Tried again
              </span>
              <span>
                <img src="/assets/soo-story.jpg" alt="" />
                Soo replied
              </span>
            </div>
            <span className="map-tip">Tap a photo to open it</span>
          </div>
          <div className="time-bar">
            <button
              id="play"
              aria-pressed={playing}
              onClick={() => {
                if (playing) {
                  stop();
                  return;
                }
                setWeek(1);
                setLastKeys(new Set());
                setPlaying(true);
              }}
            >
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="m7 4 8 6-8 6Z" />
              </svg>
              <span>{playing ? "Pause" : "Watch it grow"}</span>
            </button>
            <span className="range-date">Dec 7</span>
            <input
              type="range"
              id="week"
              min={1}
              max={4}
              value={week}
              step={1}
              aria-label="Explore December by week"
              onChange={(e) => {
                stop();
                setLastKeys(new Set(all.map((m) => m.key)));
                setWeek(Number(e.target.value));
              }}
            />
            <span className="range-date">Dec 28</span>
            <output id="week-label" htmlFor="week" aria-live="polite">
              Through Dec {cutoff}
            </output>
          </div>
        </section>
        <section className="reflection">
          <div className="reflection-art" aria-hidden="true">
            <span>✳</span>
            <i />
            <i />
            <i />
          </div>
          <div>
            <span className="eyebrow">THE LITTLE THINGS ADD UP</span>
            <p id="reflection-text">
              {activityCount} little {activityCount === 1 ? "beginning" : "beginnings"}. {returns}{" "}
              {returns === 1 ? "time" : "times"} you came back.
              <br />
              <strong>That’s a story worth keeping.</strong>
            </p>
          </div>
          <button id="next-try" onClick={() => openRetry(selected?.split("-")[0] || "chicken")}>
            Make another memory <span>+</span>
          </button>
        </section>
        <footer>
          <span className="sample-mark">DESIGN PREVIEW</span>
          <span>Olivia’s fictional December. Reference photos and illustrative Soo replies.</span>
          <Link href="/me">Back to the app</Link>
        </footer>
      </main>
      <dialog id="story-dialog" ref={dialogRef} aria-labelledby="story-title">
        <div id="story-detail">
          {current && (
            <>
              <div className="detail-head">
                <span>{mapCategoryMeta[current.s.category].name.toUpperCase()} · YOUR MOMENT</span>
                <button className="close" aria-label="Close moment" onClick={closeDetail}>
                  ×
                </button>
              </div>
              <div className="detail-body">
                <span className="detail-date">
                  DECEMBER {current.e.day} · {current.index ? "ATTEMPT " + (current.index + 1) : "YOUR FIRST TRY"}
                </span>
                <h2 id="story-title">{current.e.title}</h2>
                {current.e.image ? (
                  <img className="detail-photo" src={current.e.image} alt="Reference photograph for this fictional attempt" />
                ) : (
                  <div className="detail-paper">“{current.e.title}”</div>
                )}
                <p className="detail-note">{current.e.note}</p>
                {current.reply ? (
                  <section className="soo-reply">
                    <div>
                      <img src="/assets/soo-story.jpg" alt="Soo’s original YouTube portrait" />
                      <strong>A little note from Soo</strong>
                    </div>
                    <blockquote>“{current.reply.note}”</blockquote>
                    <small>DEC {current.reply.day} · ILLUSTRATIVE REPLY, NOT A REAL MESSAGE</small>
                  </section>
                ) : null}
                <h3 className="thread-heading">THE {current.s.title.toUpperCase()} STORY</h3>
                {thread.map((a) => (
                  <button
                    key={a.key}
                    className={`thread-step ${a.key === current.key ? "is-selected" : ""}`}
                    data-moment={a.key}
                    aria-pressed={a.key === current.key}
                    onClick={() => openMoment(a.key)}
                  >
                    <span className="thread-thumb">
                      {a.e.image ? <img src={a.e.image} alt="" /> : "✎"}
                      <i>{a.index + 1}</i>
                    </span>
                    <span>
                      <strong>{a.caption}</strong>
                      <small>
                        Dec {a.e.day}
                        {a.reply ? " · Soo replied" : ""}
                      </small>
                    </span>
                  </button>
                ))}
                <button className="detail-action" data-retry={current.s.id} onClick={() => openRetry(current.s.id)}>
                  ↻ Give this another try
                </button>
                <p className="detail-disclosure">
                  A fictional participant story. Reference photos may be reused. Nothing has been uploaded or sent to
                  Soo.
                </p>
              </div>
            </>
          )}
          {retryStory && (
            <>
              <div className="detail-head">
                <span>YOUR NEXT LITTLE BEGINNING</span>
                <button className="close" aria-label="Close moment" onClick={closeDetail}>
                  ×
                </button>
              </div>
              <div className="detail-body">
                <span className="detail-date">{retryStory.title.toUpperCase()}</span>
                <h2 className="retry-heading" id="story-title">
                  One more dot.
                  <br />A little more you.
                </h2>
                <p className="detail-note">
                  Your next attempt would join the earlier moments on this same thread. This challenge stays open when
                  Soo posts something new.
                </p>
                <p className="retry-notice">This is a design preview. No new attempt is saved or uploaded here.</p>
                <Link className="detail-action" href="/" onClick={closeDetail}>
                  Explore the participation flow
                </Link>
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}

/**
 * 참여 사진 지도. embedded면 My story 안, 아니면 /me/map 단독 화면.
 */
export function ParticipationMap({ embedded = false }: { embedded?: boolean }) {
  const [root, setRoot] = useState<ShadowRoot | null>(null);
  const attach = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    setRoot(el.shadowRoot ?? el.attachShadow({ mode: "open" }));
  }, []);

  // 단독 화면은 앱 화면을 덮으므로 뒤쪽 페이지가 같이 스크롤되지 않게
  useEffect(() => {
    if (embedded) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [embedded]);

  const host = (
    <soo-participation-map
      ref={attach}
      aria-label={embedded ? "Your participation photo map" : undefined}
      style={embedded ? undefined : STANDALONE_HOST}
    >
      {root && createPortal(<MapContent embedded={embedded} root={root} />, root)}
    </soo-participation-map>
  );
  if (embedded) return host;
  // 단독 화면: .view-in 의 transform 때문에 position:fixed 가 갇히지 않게 body 로 옮겨 그린다
  return <BodyPortal>{host}</BodyPortal>;
}

function BodyPortal({ children }: { children: ReactNode }) {
  const [body, setBody] = useState<HTMLElement | null>(null);
  const mark = useCallback((el: HTMLElement | null) => {
    if (el) setBody(el.ownerDocument.body);
  }, []);
  return (
    <>
      <span ref={mark} hidden />
      {body && createPortal(children, body)}
    </>
  );
}

// 시안 map.html 은 따로 된 페이지 — 앱 껍데기(사이드바 등) 위를 화면 가득 덮어 같은 모습으로
const STANDALONE_HOST: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 1000,
  overflowY: "auto",
  overflowX: "hidden",
};
