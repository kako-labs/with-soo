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
  mapCaptions, mapCategoryMeta, mapStories, type MapCategory,
} from "@/lib/mock/map";
import { mapBaseCss, mapEmbeddedCss, recordedMapCss, mapAlbumCss } from "./mapStyles";
import { storyCardCss } from "./storyCardCss";
import { usePreview } from "@/lib/preview-state";
import {
  MAP_FIRST_DAY, MAP_LAST_DAY, MAP_WIDTH, groupMomentsByDay, monthNumber, monthStart, positionRecordedMonth, recordedMoments, type Moment,
} from "./withMySubmissions";
import { useOpenCompose } from "@/components/compose/useOpenCompose";

/** 지도 이야기 → 도전 */
const CHALLENGE_FOR_STORY: Record<string, string> = { rice: "comfort", chicken: "comfort", table: "comfort", walk: "walk", note: "note", morning: "note" };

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

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const monthTitle = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const monthShort = new Intl.DateTimeFormat("en-US", { month: "short" });
const exampleMonth = new Date(2026, 11, 1);

function exampleMoments(): Moment[] {
  return mapStories
    .flatMap((s) => {
      const attempts = s.events.filter((e) => e.type !== "reply");
      return attempts.map((e, i) => ({
        key: e.key ?? s.id + "-" + e.day,
        s,
        e,
        index: i,
        date: new Date(2026, 11, e.day),
        caption: e.caption ?? mapCaptions[s.id]?.[i] ?? e.title ?? s.title,
        reply: s.events.find(
          (r) => r.type === "reply" && r.day > e.day && r.day < (attempts[i + 1]?.day || 99),
        ),
      }));
    });
}

const pct = (v: number, total: number) => `${(v / total) * 100}%`;
const nodeColor = (color: string) => ({ "--node-color": color }) as CSSProperties;

type HistoryView = "date" | "challenge";
type Detail = { kind: "moment"; key: string } | { kind: "day"; photos: Moment[] } | null;
const longDate = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });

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
  const [monthChoice, setMonthChoice] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<HistoryView>("date");
  const [selected, setSelected] = useState<string | null>(null);
  // 시안 lastKeys: 직전 화면에 있던 점 (없던 점에 is-new)
  const [lastKeys, setLastKeys] = useState<Set<string>>(() => new Set());
  const [detail, setDetail] = useState<Detail>(null);
  const [detailSeq, setDetailSeq] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<string | null>(null);

  const { state, hydrated } = usePreview();
  const openCompose = useOpenCompose();
  const recorded = useMemo(() => recordedMoments(state), [state]);
  const months = useMemo(() => [...new Set(recorded.map((m) => monthNumber(m.date)))].reverse(), [recorded]);
  const example = hydrated && recorded.length === 0;
  const activeMonth = monthChoice !== null && months.includes(monthChoice)
    ? monthChoice
    : months[0] ?? monthNumber(new Date());
  const displayedMonth = example ? exampleMonth : monthStart(activeMonth);
  const monthLabel = monthTitle.format(displayedMonth);
  const days = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 0).getDate();
  const weeks = Array.from({ length: Math.ceil(days / 7) }, (_, i) => ({
    first: i * 7 + 1,
    last: Math.min(days, (i + 1) * 7),
  }));
  const thisMonth = recorded.filter((m) => monthNumber(m.date) === activeMonth);
  const all = example ? exampleMoments() : thisMonth;
  const history = example ? all : recorded;
  const layout = positionRecordedMonth(all, days);
  const rows = layout.lanes.flatMap((lane) => lane.rows);
  const latest = thisMonth.at(-1);
  const latestX = latest ? layout.dayX[latest.date.getDate()] : undefined;
  const sceneWidth = layout.width;
  const match = useCallback((m: Moment) => filter === "all" || m.s.category === filter, [filter]);
  const shown = all.filter(match);
  const albumDays = groupMomentsByDay(shown);
  const activityCount = new Set(all.map((m) => m.s.id)).size;
  const replies = all.filter((m) => m.reply).length;
  const returns = all.filter((m) => m.index > 0).length;

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    const viewport = windowRef.current;
    if (view !== "challenge" || !viewport) return;

    // Start near the most recent photo on a narrow map.
    if (window.innerWidth <= 700 && latestX !== undefined) {
      viewport.scrollLeft = latestX / sceneWidth * viewport.scrollWidth - viewport.clientWidth * 0.65;
    } else {
      viewport.scrollLeft = example && window.innerWidth <= 700 ? 90 : 0;
    }
  }, [activeMonth, example, latestX, sceneWidth, view]);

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
      const opener = openerRef.current;
      if (opener?.isConnected) {
        opener.focus({ preventScroll: true });
        return;
      }
      const key = selectedRef.current;
      const b = key ? root.querySelector<HTMLElement>(`.moment-node[data-attempts~="${CSS.escape(key)}"]`) : null;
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

  const touch = () => setLastKeys(new Set(all.map((m) => m.key)));

  const openMoment = (key: string, opener?: HTMLElement) => {
    const m = history.find((a) => a.key === key);
    if (!m) return;
    if (opener) openerRef.current = opener;
    touch();
    setSelected(key);
    if (!match(m)) setFilter("all");
    if (!example && monthNumber(m.date) !== activeMonth) setMonthChoice(monthNumber(m.date));
    setDetail({ kind: "moment", key });
    setDetailSeq((n) => n + 1);
  };
  const openDay = (photos: Moment[], opener: HTMLElement) => {
    if (photos.length === 1) {
      openMoment(photos[0].key, opener);
      return;
    }
    openerRef.current = opener;
    setDetail({ kind: "day", photos });
    setDetailSeq((n) => n + 1);
  };

  // 「다시 해보기」 — 같은 도전의 사진 올리기 창을 바로 연다 (11/23: 미리보기 안내 대신 실제 올리기)
  const openRetry = (moment?: Moment) => {
    dialogRef.current?.close();
    const challengeId = moment ? (moment.submissionId ? moment.s.id : CHALLENGE_FOR_STORY[moment.s.id]) : undefined;
    openCompose({ challengeId: challengeId ?? "comfort", parentId: moment?.submissionId ?? "" });
  };
  const closeDetail = () => dialogRef.current?.close();

  const paths = rows.flatMap(({ story, groups, y }) =>
    groups.slice(1).map(({ day }, index) => (
      <path
        key={story.id + "-" + day}
        className={`line-${story.category} retry-line ${filter === "all" || filter === story.category ? "" : "dim"}`}
        data-thread={story.id}
        d={`M${layout.dayX[groups[index].day]} ${y} H${layout.dayX[day]}`}
      />
    )),
  );
  const current = detail?.kind === "moment" ? history.find((a) => a.key === detail.key) : undefined;
  const thread = current ? history.filter((a) => a.s.id === current.s.id) : [];
  const dayDetail = detail?.kind === "day" ? detail.photos : null;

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
  return (
    <>
      <style>{mapBaseCss + (embedded ? "\n" + mapEmbeddedCss : "") + storyCardCss + recordedMapCss + mapAlbumCss}</style>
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
              {example ? "My December" : monthLabel}<span className="title-dot">.</span>
            </h1>
            <p>You tried. You came back. Look how much you’ve made room for.</p>
          </div>
          <div className="month-summary" aria-label={example ? "Your sample month" : monthLabel + " summary"}>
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
        <section className="map-card" aria-label={monthLabel + " participation map"} aria-busy={!hydrated}>
          <div className="toolbar">
            {example ? (
              <span className="map-month-label">Example map · December</span>
            ) : months.length > 1 ? (
              <label className="map-month-picker">
                <span className="map-month-label">Month</span>
                <select value={activeMonth} onChange={(event) => {
                  touch();
                  setMonthChoice(Number(event.target.value));
                }}>
                  {months.map((month) => <option key={month} value={month}>{monthTitle.format(monthStart(month))}</option>)}
                </select>
              </label>
            ) : null}
            <div className="map-view-choice" role="group" aria-label="View participation history">
              <button type="button" aria-pressed={view === "date"} onClick={() => setView("date")}>By date</button>
              <button type="button" aria-pressed={view === "challenge"} onClick={() => setView("challenge")}>By challenge</button>
            </div>
            <div className="filters" role="group" aria-label="Filter moments">
              {filterButton("all", <>Everything <span id="all-count">{all.length}</span></>)}
              {filterButton("kitchen", <><i className="color-dot kitchen" />Kitchen</>)}
              {filterButton("outside", <><i className="color-dot outside" />Outside</>)}
              {filterButton("self", <><i className="color-dot self" />For me</>)}
            </div>
          </div>
          {view === "date" ? (
            <section className="map-date-album" aria-label={monthLabel + " photo album"}>
              {albumDays.map(({ day, photos }) => {
                const date = photos[0].date;
                const note = photos.some((photo) => photo.reply);
                const previews = photos.slice(-2);
                const description = photos.length === 1 ? photos[0].s.title : photos.length + " moments";
                return (
                  <button
                    key={day}
                    type="button"
                    className="album-day"
                    data-day={day}
                    data-moments={photos.length}
                    aria-haspopup="dialog"
                    aria-label={longDate.format(date) + ", " + description + (note ? ", Soo left a note" : "")}
                    onClick={(event) => openDay(photos, event.currentTarget)}
                  >
                    <span className="album-cover" data-pair={previews.length > 1 || undefined}>
                      {previews.map((photo) => (
                        <span className="album-picture" key={photo.key}>
                          {photo.e.image ? <img src={photo.e.image} alt="" /> : PAPER_NODE}
                        </span>
                      ))}
                      {note && <img className="album-soo" src="/assets/soo-story.jpg" alt="" />}
                    </span>
                    <span className="album-caption">
                      <time dateTime={date.toISOString()}>{shortDate.format(date)}</time>
                      {photos.length > 1 && <span>{photos.length} moments</span>}
                    </span>
                  </button>
                );
              })}
              {!albumDays.length && (
                <p className="album-empty">{hydrated ? "No moments in this part of your story yet." : "Loading your moments…"}</p>
              )}
            </section>
          ) : (
            <>
              <div id="map-view">
                <div
                  className="map-viewport"
                  id="map-window"
                  ref={windowRef}
                  tabIndex={0}
                  aria-label={monthLabel + " map. Each row is one challenge. Scroll sideways to browse dates."}
                >
                  <div
                    className="map-scene" id="map-scene" data-recorded
                    style={{
                      "--recorded-map-height": layout.height + "px",
                      "--recorded-map-expansion": Math.round(layout.expansion) + "px",
                    } as CSSProperties}
                  >
                    <div className="week-grid" aria-hidden="true" style={{
                      left: pct(MAP_FIRST_DAY, sceneWidth),
                      right: pct(MAP_WIDTH - MAP_LAST_DAY, sceneWidth),
                      gridTemplateColumns: weeks.map(({ first, last }) =>
                        `minmax(0, ${layout.weekEdges[last] - layout.weekEdges[first - 1]}fr)`
                      ).join(" "),
                    }}>
                      {weeks.map(({ first, last }) => (
                        <div key={first}>{monthShort.format(displayedMonth)} {first}–{last}</div>
                      ))}
                    </div>
                    {layout.lanes.map(({ category, top, height }) => (
                      <div key={category} className={`lane lane-${category}`} style={{ top, height }} aria-hidden="true" />
                    ))}
                    <div className="map-row-labels" aria-hidden="true">
                      <div className="map-row-label-column">
                        {layout.lanes.map(({ category, top, height, rows: categoryRows }) => (
                          <div key={category} className="map-row-label-group" data-category={category} style={{ top, height }}>
                            <span className="map-row-category">{mapCategoryMeta[category].name}</span>
                            {categoryRows.map(({ story, y }) => (
                              <span key={story.id} className="map-row-title" style={{ top: y - top }}>{story.title}</span>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                    <svg id="connections" viewBox={`0 0 ${sceneWidth} ${layout.height}`} preserveAspectRatio="none" aria-hidden="true">
                      {paths}
                    </svg>
                    <div id="map-nodes">
                      {rows.flatMap(({ story, y, groups }) => groups.map(({ day, photos }) => {
                        const m = photos.findLast((moment) => moment.reply) ?? photos[photos.length - 1];
                        const pile = photos.length > 1;
                        const pressed = photos.some((photo) => photo.key === selected);
                        const known = photos.some((photo) => lastKeys.has(photo.key));
                        const count = pile ? photos.length + " photos" : "attempt " + (m.index + 1);
                        return (
                          <button
                            key={story.id + "-" + day}
                            className={`moment-node ${match(m) ? "" : "dim"} ${pressed ? "is-active" : ""} ${known ? "" : "is-new"}`}
                            data-moment={m.key}
                            data-attempts={photos.map((photo) => photo.key).join(" ")}
                            data-challenge={story.id}
                            data-day-count={pile ? photos.length : undefined}
                            style={{
                              left: pct(layout.dayX[day], sceneWidth),
                              top: pct(y, layout.height),
                              ...nodeColor(mapCategoryMeta[story.category].color),
                            }}
                            title={`${pile ? story.title : m.caption} · ${shortDate.format(m.date)}`}
                            aria-label={`${shortDate.format(m.date)}: ${story.title}, ${count}${m.reply ? ", Soo left a note" : ""}`}
                            aria-pressed={pressed}
                            onClick={(event) => openMoment(m.key, event.currentTarget)}
                          >
                            <span className="node-photo">{m.e.image ? <img src={m.e.image} alt="" /> : PAPER_NODE}</span>
                            {m.reply && (
                              <span className="soo-pin">
                                <img src="/assets/soo-story.jpg" alt="Soo left a note" />
                              </span>
                            )}
                            {pile && <span className="map-day-count">{photos.length} photos</span>}
                            <time className="recorded-date" dateTime={m.date.toISOString()}>{shortDate.format(m.date)}</time>
                          </button>
                        );
                      }))}
                    </div>
                    <div id="map-empty" hidden={shown.length > 0}>
                      {hydrated ? "No moments in this part of your story yet." : "Loading your moments…"}
                    </div>
                  </div>
                </div>
                <p className="mobile-hint">Swipe to explore · Tap a photo</p>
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
                    Note from Soo
                  </span>
                </div>
                <span className="map-tip">Tap a photo to open it</span>
              </div>
            </>
          )}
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
          <button id="next-try" onClick={() => openRetry(all.find((m) => m.key === selected))}>
            Make another memory <span>+</span>
          </button>
        </section>
        <footer>
          {example && <>
            <span className="sample-mark">DESIGN PREVIEW</span>
            <span>Olivia’s fictional December. Reference photos and illustrative notes from Soo.</span>
          </>}
          <Link href="/me">Back to the app</Link>
        </footer>
      </main>
      {/* 사진을 누르면 가운데 카드로 (11/24: 오른쪽 서랍 대신). 아래 줄에 그 도전의 이야기가 이어진다 */}
      <dialog id="story-dialog" className="story-card" ref={dialogRef} aria-labelledby="story-title">
        {dayDetail && (
          <div className="sc">
            <div className="sc-head album-dialog-heading">
              <h2 id="story-title">{longDate.format(dayDetail[0].date)}</h2>
              <button className="close" aria-label="Close moment" onClick={closeDetail}>×</button>
            </div>
            <div className="album-day-list">
              {dayDetail.map((photo) => (
                <button
                  key={photo.key}
                  type="button"
                  className="album-day album-day-option"
                  aria-label={photo.e.note || photo.e.title || photo.s.title}
                  onClick={() => openMoment(photo.key)}
                >
                  <span className="album-cover">
                    <span className="album-picture">
                      {photo.e.image ? <img src={photo.e.image} alt="" /> : PAPER_NODE}
                    </span>
                  </span>
                  <span className="album-option-label">
                    <strong>{photo.e.note || photo.e.title || photo.s.title}</strong>
                    <span>{photo.s.title}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        {current && (
          <div className="sc">
            <div className="sc-head">
              <span>
                <i className={`color-dot ${current.s.category}`} />
                {mapCategoryMeta[current.s.category].name} · {current.s.title}
              </span>
              <button className="close" aria-label="Close moment" onClick={closeDetail}>
                ×
              </button>
            </div>
            <div className="sc-main">
              {current.e.image ? (
                <img className="sc-photo" src={current.e.image} alt="Photo of this attempt" />
              ) : (
                <div className="sc-photo sc-paper">“{current.e.title}”</div>
              )}
              <div className="sc-text">
                <span className="sc-date">
                  {shortDate.format(current.date)} · {current.index ? "TRY " + (current.index + 1) : "FIRST TRY"}
                </span>
                <h2 id="story-title">{current.e.title}</h2>
                <p>{current.e.note}</p>
                {current.reply ? (
                  <div className="sc-reply">
                    <img src="/assets/soo-story.jpg" alt="Soo" />
                    <div>
                      <strong>Soo{current.reply.day ? " · " + shortDate.format(new Date(2026, 11, current.reply.day)) : ""}</strong>
                      <span>“{current.reply.note}”</span>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
            <div className="sc-journey" aria-label={`The ${current.s.title} story`}>
              {thread.map((a, i) => (
                <div className="sc-step-wrap" key={a.key}>
                  {i > 0 ? (
                    <span className={`sc-link ${thread[i - 1].reply ? "with-soo" : ""}`}>
                      {thread[i - 1].reply ? <img src="/assets/soo-story.jpg" alt="Note from Soo" /> : null}
                    </span>
                  ) : null}
                  <button
                    className={`sc-step ${a.key === current.key ? "is-selected" : ""}`}
                    aria-pressed={a.key === current.key}
                    onClick={() => openMoment(a.key)}
                  >
                    {a.e.image ? <img src={a.e.image} alt="" /> : <span className="sc-step-paper">✎</span>}
                    <small>{shortDate.format(a.date)}</small>
                  </button>
                </div>
              ))}
              <span className="sc-link" />
              <button className="sc-step sc-next" onClick={() => openRetry(current)} aria-label="Give this another try">
                <span>+</span>
                <small>Next try</small>
              </button>
            </div>
          </div>
        )}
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
