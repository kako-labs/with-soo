"use client";

// 시안 map.html + map.js (+ 앱 안에 넣는 map-component.js) 를 옮김.
// 시안처럼 <soo-participation-map> 의 shadow DOM 안에 그려서 styles.css 와 섞이지 않게 한다.
//   embedded  — My story 「My map」 탭 안 (머리말·맺음말·푸터는 CSS로 숨김, 시안과 같음)
//   기본       — /me/map 단독 화면 (시안 map.html: 자체 상단바 포함, 앱 화면을 덮는다)

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DetailedHTMLProps, type HTMLAttributes, type ReactNode,
} from "react";
import {
  mapCaptions, mapCategoryMeta, mapStories,
} from "@/lib/mock/map";
import { mapBaseCss, mapEmbeddedCss, mobileMapCss, recordedMapCss } from "./mapStyles";
import { storyCardCss } from "./storyCardCss";
import { usePreview } from "@/lib/preview-state";
import {
  MAP_FIRST_DAY, MAP_LAST_DAY, MAP_WIDTH, monthNumber, monthStart, positionRecordedMonth, recordedMoments, type Moment,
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

type Filter = string | null;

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
        s: { ...s, categoryLabel: mapCategoryMeta[s.category].name },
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

type Detail = { kind: "moment"; key: string } | null;

const PAPER_NODE = (
  <span className="paper-node">
    <svg viewBox="0 0 80 70" aria-hidden="true">
      <rect x="17" y="8" width="48" height="54" rx="3" fill="#fffaf1" transform="rotate(-9 40 35)" />
      <path d="M26 23h28M25 31h29M24 39h25M23 47h19" stroke="#c7b3cf" strokeWidth="2" strokeLinecap="round" />
      <path d="M54 48c-6-9-13 2-1 8 12-7 5-17 1-8Z" fill="#bb8fae" />
    </svg>
  </span>
);

function groupCover(photos: Moment[]) {
  return photos.findLast((moment) => moment.reply) ?? photos[photos.length - 1];
}

function MobileMap({ lanes, filter, hydrated, selected, openMoment }: {
  lanes: ReturnType<typeof positionRecordedMonth>["lanes"];
  filter: Filter;
  hydrated: boolean;
  selected: string | null;
  openMoment: (key: string) => void;
}) {
  const visibleLanes = lanes.filter(({ label }) => filter === null || label === filter);
  const photoButton = (photos: Moment[], showChallenge = false) => {
    const moment = groupCover(photos);
    const selectedHere = photos.some((photo) => photo.key === selected);
    const count = photos.length > 1 ? `${photos.length} photos` : `attempt ${moment.index + 1}`;
    const date = shortDate.format(moment.date);

    return (
      <button className="mobile-moment" key={moment.key} type="button"
        data-attempts={photos.map((photo) => photo.key).join(" ")} data-challenge={moment.s.id}
        aria-pressed={selectedHere}
        aria-label={`${date}: ${moment.s.title}, ${count}${moment.reply ? ", Soo left a note" : ""}`}
        onClick={() => openMoment(moment.key)}>
        <span className="mobile-moment-photo" data-pile={photos.length > 1 || undefined}>
          {moment.e.image ? <img src={moment.e.image} alt="" loading="lazy" /> : PAPER_NODE}
          {moment.reply && <span className="mobile-reply-pin"><img src="/assets/soo-story.jpg" alt="" /></span>}
          {photos.length > 1 && <span className="mobile-pile-count">{photos.length}</span>}
        </span>
        <time dateTime={moment.date.toISOString()}>{date}</time>
        {showChallenge && <strong>{moment.s.title}</strong>}
      </button>
    );
  };

  return (
    <div className="mobile-map">
      {visibleLanes.map(({ category, label, rows }) => {
        const standalone = rows.filter((row) => row.standalone);
        const connected = rows.filter((row) => !row.standalone);
        return (
          <section className="mobile-map-lane" data-category={category} key={label}
            aria-label={label}>
            <h2><i className={`color-dot ${category}`} />{label}</h2>
            {connected.map(({ story, groups }) => (
              <div className="mobile-thread" key={story.id} data-thread={story.id}>
                <h3>{story.title}</h3>
                <div className="mobile-tries">{groups.map(({ photos }) => photoButton(photos))}</div>
              </div>
            ))}
            {standalone.length > 0 && (
              <div className="mobile-standalone">
                {connected.length > 0 && <h3>More moments</h3>}
                <div className="mobile-tries">{standalone.map(({ groups }) => photoButton(groups[0].photos, true))}</div>
              </div>
            )}
          </section>
        );
      })}
      {visibleLanes.length === 0 && (
        <p className="mobile-map-empty">
          {hydrated ? "No moments in this part of your story yet." : "Loading your moments…"}
        </p>
      )}
    </div>
  );
}

function MapContent({ embedded, root, requestedMomentId }: {
  embedded: boolean;
  root: ShadowRoot;
  requestedMomentId: string | null;
}) {
  const router = useRouter();
  const openedRequest = useRef<string | null>(null);
  const [monthChoice, setMonthChoice] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>(null);
  const [selected, setSelected] = useState<string | null>(null);
  // 시안 lastKeys: 직전 화면에 있던 점 (없던 점에 is-new)
  const [lastKeys, setLastKeys] = useState<Set<string>>(() => new Set());
  const [detail, setDetail] = useState<Detail>(null);
  const [detailSeq, setDetailSeq] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<string | null>(null);

  const { state, hydrated, loadError, refresh } = usePreview();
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
  const thisMonth = useMemo(() => recorded.filter((m) => monthNumber(m.date) === activeMonth), [recorded, activeMonth]);
  const all = useMemo(() => example ? exampleMoments() : thisMonth, [example, thisMonth]);
  const history = example ? all : recorded;
  const layout = positionRecordedMonth(all, days);
  const rows = layout.lanes.flatMap((lane) => lane.rows);
  const sceneWidth = layout.width;
  const match = useCallback((m: Moment) => filter === null || m.s.categoryLabel === filter, [filter]);
  const shown = all.filter(match);
  const activityCount = new Set(all.map((m) => m.s.id)).size;
  const replies = all.filter((m) => m.reply).length;
  const returns = all.filter((m) => m.index > 0).length;

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    const viewport = windowRef.current;
    if (!viewport) return;

    viewport.scrollLeft = 0;
  }, [activeMonth, example]);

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
      const b = key ? [...root.querySelectorAll<HTMLElement>(`button[data-attempts~="${CSS.escape(key)}"]`)]
        .find((button) => button.getClientRects().length > 0) : null;
      b?.focus({ preventScroll: true });
      if (requestedMomentId && openedRequest.current === requestedMomentId) {
        router.replace("/me", { scroll: false });
      }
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
  }, [root, requestedMomentId, router]);

  const touch = useCallback(() => setLastKeys(new Set(all.map((m) => m.key))), [all]);

  const openMoment = useCallback((key: string) => {
    const m = history.find((a) => a.key === key);
    if (!m) return;
    touch();
    setSelected(key);
    if (!match(m)) setFilter(null);
    if (!example && monthNumber(m.date) !== activeMonth) setMonthChoice(monthNumber(m.date));
    setDetail({ kind: "moment", key });
    setDetailSeq((n) => n + 1);
  }, [history, touch, match, example, activeMonth]);

  useEffect(() => {
    if (!requestedMomentId) {
      openedRequest.current = null;
      return;
    }
    if (!hydrated || openedRequest.current === requestedMomentId) return;
    const moment = recorded.find((item) => item.submissionId === requestedMomentId);
    if (!moment) return;
    const frame = requestAnimationFrame(() => {
      openedRequest.current = requestedMomentId;
      openMoment(moment.key);
    });
    return () => cancelAnimationFrame(frame);
  }, [hydrated, recorded, requestedMomentId, openMoment]);
  // 「다시 해보기」 — 같은 도전의 사진 올리기 창을 바로 연다 (11/23: 미리보기 안내 대신 실제 올리기)
  const openRetry = (moment?: Moment) => {
    dialogRef.current?.close();
    const challengeId = moment ? (moment.submissionId ? moment.s.id : CHALLENGE_FOR_STORY[moment.s.id]) : undefined;
    openCompose({ challengeId, parentId: moment?.submissionId ?? "" });
  };
  const closeDetail = () => dialogRef.current?.close();

  const paths = rows.flatMap(({ story, groups, y }) =>
    groups.slice(1).map(({ day }, index) => (
      <path
        key={story.id + "-" + day}
        className={`line-${story.category} retry-line ${filter === null || filter === story.categoryLabel ? "" : "dim"}`}
        data-thread={story.id}
        d={`M${layout.dayX[groups[index].day]} ${y} H${layout.dayX[day]}`}
      />
    )),
  );
  const current = detail?.kind === "moment" ? history.find((a) => a.key === detail.key) : undefined;
  const thread = current ? history.filter((a) => a.s.id === current.s.id) : [];

  const filterButton = (id: Filter, label: ReactNode) => (
    <button
      key={id === null ? "all-categories" : "category-" + id}
      data-filter={id ?? "all"}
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
      <style>{mapBaseCss + (embedded ? "\n" + mapEmbeddedCss : "") + storyCardCss + recordedMapCss + mobileMapCss}</style>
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
              <span>Y</span>
              <strong>You</strong>
              <span className="profile-label">MY CORNER</span>
            </Link>
          </header>
        </>
      )}
      <main id="content">
        {!embedded && loadError && <p role="alert">{loadError} <button onClick={() => void refresh()}>Try again</button></p>}
        {requestedMomentId && hydrated && !recorded.some((m) => m.submissionId === requestedMomentId) &&
          <p role="status">This moment could not be found in your story.</p>}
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
                  setFilter(null);
                  setMonthChoice(Number(event.target.value));
                }}>
                  {months.map((month) => <option key={month} value={month}>{monthTitle.format(monthStart(month))}</option>)}
                </select>
              </label>
            ) : null}
            <div className="filters" role="group" aria-label="Filter moments">
              {filterButton(null, <>Everything <span id="all-count">{all.length}</span></>)}
              {layout.lanes.map(({ category, label }) => filterButton(label, <><i className={`color-dot ${category}`} />{label}</>))}
            </div>
          </div>
          <div id="map-view">
            <div
              className="map-viewport"
              id="map-window"
              ref={windowRef}
              tabIndex={0}
              aria-label={monthLabel + " map. Lines connect repeat attempts. Other moments are grouped by category. Scroll sideways to browse dates."}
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
                    <div key={first}><span className="map-week-label">{monthShort.format(displayedMonth)} {first}–{last}</span></div>
                  ))}
                </div>
                {layout.lanes.map(({ category, label, top, height, standaloneTop, rows: categoryRows }) => (
                  <div key={label} className={`lane lane-${category}`} style={{ top, height }} aria-hidden="true">
                    {standaloneTop !== undefined && categoryRows.some((row) => !row.standalone) && (
                      <div className="map-standalone-divider" style={{ top: standaloneTop - top }} />
                    )}
                  </div>
                ))}
                <div className="map-row-labels" aria-hidden="true">
                  <div className="map-row-label-column">
                    <span className="map-axis-label">Challenges</span>
                    {layout.lanes.map(({ category, label, top, height, standaloneTop, rows: categoryRows }) => (
                      <div key={label} className="map-row-label-group" data-category={category} style={{ top, height }}>
                        <span className="map-row-category">{label}</span>
                        {categoryRows.filter((row) => !row.standalone).map(({ story, y }) => (
                          <span key={story.id} className="map-row-title" style={{ top: y - top }}>{story.title}</span>
                        ))}
                        {standaloneTop !== undefined && categoryRows.some((row) => !row.standalone) && (
                          <span className="map-row-title map-standalone-label" style={{ top: standaloneTop + 39 - top }}>
                            More moments
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                <svg id="connections" viewBox={`0 0 ${sceneWidth} ${layout.height}`} preserveAspectRatio="none" aria-hidden="true">
                  {paths}
                </svg>
                <div id="map-nodes">
                  {rows.flatMap(({ story, y, standalone, groups }) => groups.map(({ day, photos }) => {
                    const m = groupCover(photos);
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
                        data-standalone={standalone || undefined}
                        data-day-count={pile ? photos.length : undefined}
                        style={{
                          left: pct(layout.dayX[day], sceneWidth),
                          top: pct(y, layout.height),
                          ...nodeColor(mapCategoryMeta[story.category].color),
                        }}
                        title={`${pile ? story.title : m.caption} · ${shortDate.format(m.date)}`}
                        aria-label={`${shortDate.format(m.date)}: ${story.title}, ${count}${m.reply ? ", Soo left a note" : ""}`}
                        aria-pressed={pressed}
                        onClick={() => openMoment(m.key)}
                      >
                        <span className="node-photo">{m.e.image ? <img src={m.e.image} alt="" /> : PAPER_NODE}</span>
                        {m.reply && (
                          <span className="soo-pin">
                            <img src="/assets/soo-story.jpg" alt="Soo left a note" />
                          </span>
                        )}
                        {pile && <span className="map-day-count">{photos.length} photos</span>}
                        {standalone ? (
                          <span className="map-standalone-caption">
                            <strong>{story.title}</strong>
                            <time className="recorded-date" dateTime={m.date.toISOString()}>{shortDate.format(m.date)}</time>
                          </span>
                        ) : (
                          <time className="recorded-date" dateTime={m.date.toISOString()}>{shortDate.format(m.date)}</time>
                        )}
                      </button>
                    );
                  }))}
                </div>
                <div id="map-empty" hidden={shown.length > 0}>
                  {hydrated ? "No moments in this part of your story yet." : "Loading your moments…"}
                </div>
              </div>
            </div>
            <MobileMap lanes={layout.lanes} filter={filter} hydrated={hydrated}
              selected={selected} openMoment={openMoment} />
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
        {current && (
          <div className="sc">
            <div className="sc-head">
              <span>
                <i className={`color-dot ${current.s.category}`} />
                {current.s.categoryLabel} · {current.s.title}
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
                {current.submissionId && <small className="sc-audience">
                  {current.privacy === "community" ? "Shared with the table" : current.request ? "Just me and Soo" : "Just me"}
                  {current.youtube ? " · YouTube review allowed" : ""}
                </small>}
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
                    aria-label={`Attempt ${a.index + 1}, ${shortDate.format(a.date)}`}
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
export function ParticipationMap({ embedded = false, requestedMomentId = null }: {
  embedded?: boolean;
  requestedMomentId?: string | null;
}) {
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
      {root && createPortal(<MapContent embedded={embedded} root={root} requestedMomentId={requestedMomentId} />, root)}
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
