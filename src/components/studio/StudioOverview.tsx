"use client";

// SOO 관리자 화면 · Overview (11/27 2차). 사용자: “더 딱 한 눈에 들어오게”, 기다리는 사진 줄은 Inbox와 겹쳐서 뺌.
// 레퍼런스: Substack Home(숫자 3개 + 큰 그래프 하나), Patreon Insights, YouTube Studio 대시보드.
// 구성: ① 숫자 3개를 누르면 바뀌는 큰 그래프 하나 ② 할 일 카드(답장 기다리는 수) ③ 도전별 표 ④ 다음 도전 투표.
// 구독자·매출·사진 합계는 예시 숫자(실서비스에서는 결제·DB 집계). 기다리는 수·투표·회원 수는 DB를 더한다.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { challenges } from "@/lib/mock/challenges";
import { voteOptions } from "@/lib/mock/circle";
import { overviewSample as S } from "@/lib/mock/studio";
import { loadStudioStats } from "@/server/actions";
import type { StudioStats } from "@/lib/types";
import { ageLabel, inboxFocus, useNow, useStudioQueue } from "./useStudioQueue";

const fmt = (n: number) => n.toLocaleString("en-US");
const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
const pct = (a: number, b: number) => Math.round(((a - b) / b) * 100);

type Metric = "revenue" | "members" | "photos";

/* eslint-disable @next/next/no-img-element -- 시안과 같은 <img> */
export function StudioOverview() {
  const { queue } = useStudioQueue();
  const [stats, setStats] = useState<StudioStats | null>(null);
  const [metric, setMetric] = useState<Metric>("revenue");
  const now = useNow();

  useEffect(() => {
    loadStudioStats()
      .then(setStats)
      .catch(() => setStats({ votes: {}, members: 0 }));
  }, []);

  const members = S.members.map((m, i) => (i === S.members.length - 1 ? m + (stats?.members ?? 0) : m));
  const series: Record<Metric, { label: string; values: number[]; labels: string[]; show: (n: number) => string }> = {
    revenue: { label: "Revenue / month", values: members.map((m) => m * S.price), labels: S.months, show: money },
    members: { label: "Circle members", values: members, labels: S.months, show: fmt },
    photos: { label: "Photos / week", values: S.photosWeekly, labels: S.weeks, show: fmt },
  };

  const waiting = useMemo(() => {
    if (!queue) return [];
    return queue.records.filter((r) => !queue.replies[r.id]).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
  }, [queue]);
  const perChallenge = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of waiting) if (r.challenge) c[r.challenge] = (c[r.challenge] ?? 0) + 1;
    return c;
  }, [waiting]);

  const votes = voteOptions.map((o) => ({ ...o, n: (S.votes[o.id] ?? 0) + (stats?.votes[o.id] ?? 0) }));
  const voteTotal = votes.reduce((n, v) => n + v.n, 0) || 1;
  const lead = [...votes].sort((a, b) => b.n - a.n)[0];

  const openInbox = (focus: typeof inboxFocus) => Object.assign(inboxFocus, focus);
  const hour = now ? new Date(now).getHours() : 9;
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const active = series[metric];

  return (
    <div className="overview">
      <header className="overview-head">
        <h1>
          {greeting}, <em>Soo.</em>
        </h1>
      </header>

      <div className="ov-top">
        {/* ① 숫자 3개 + 큰 그래프 하나 */}
        <section className="ov-card ov-hero" aria-label="Growth">
          <div className="hero-metrics" role="tablist" aria-label="Chart">
            {(Object.keys(series) as Metric[]).map((k) => {
              const v = series[k].values;
              const d = pct(v[v.length - 1], v[v.length - 2]);
              return (
                <button key={k} role="tab" aria-selected={metric === k} onClick={() => setMetric(k)}>
                  <span>{series[k].label}</span>
                  <strong>{series[k].show(v[v.length - 1])}</strong>
                  <em className={d < 0 ? "down" : ""}>{`${d >= 0 ? "▲" : "▼"} ${Math.abs(d)}%`}</em>
                </button>
              );
            })}
          </div>
          <AreaChart values={active.values} labels={active.labels} show={active.show} />
        </section>

        {/* ② 할 일: 답장 기다리는 사진 (사진 줄은 Inbox에만) */}
        <Link className="ov-card ov-todo" href="/studio/inbox" onClick={() => openInbox({ tab: "waiting", challenge: "all" })}>
          <span className="todo-label">
            <Icon name="message" /> Waiting for your note
          </span>
          <strong>{queue ? waiting.length : "–"}</strong>
          <span className="todo-sub">{waiting[0] ? `oldest ${ageLabel(waiting[0].createdAt, now)}` : queue ? "All caught up" : ""}</span>
          <div className="todo-split" aria-hidden="true">
            {Object.values(challenges).map((c) =>
              perChallenge[c.id] ? <span key={c.id} className={`split-${c.id}`} style={{ flex: perChallenge[c.id] }} /> : null,
            )}
          </div>
          <ul className="todo-legend">
            {Object.values(challenges).map((c) => (
              <li key={c.id}>
                <i className={`split-${c.id}`} />
                {c.short}
                <b>{perChallenge[c.id] ?? 0}</b>
              </li>
            ))}
          </ul>
          <span className="todo-go">
            Open inbox <span aria-hidden="true">→</span>
          </span>
        </Link>
      </div>

      <div className="ov-bottom">
        {/* ③ 도전별 한 표 */}
        <section className="ov-card ov-table" aria-label="Challenges">
          <div className="ov-card-head">
            <h2>Challenges</h2>
          </div>
          <div className="ch-row ch-headrow" aria-hidden="true">
            <span />
            <span>Photos</span>
            <span>Came back</span>
            <span>Waiting</span>
          </div>
          {Object.values(challenges).map((c) => {
            const s = S.challenges[c.id] ?? { photos: 0, cameBack: 0 };
            const w = perChallenge[c.id] ?? 0;
            return (
              <Link
                key={c.id}
                className="ch-row"
                href="/studio/inbox"
                onClick={() => openInbox({ tab: "waiting", challenge: c.id })}
              >
                <span className="ch-name">
                  <img src={c.cover} alt="" />
                  {c.short}
                </span>
                <span className="ch-num">{fmt(s.photos)}</span>
                <span className="ch-back">
                  <span className="meter">
                    <span style={{ width: `${s.cameBack * 100}%` }} />
                  </span>
                  {Math.round(s.cameBack * 100)}%
                </span>
                <span className={`ch-wait${w ? " on" : ""}`}>{w}</span>
              </Link>
            );
          })}
        </section>

        {/* ④ 다음 도전 투표 */}
        <section className="ov-card ov-vote" aria-label="Next challenge vote">
          <div className="ov-card-head">
            <h2>Next challenge</h2>
            <span>{fmt(voteTotal)} votes</span>
          </div>
          {votes.map((v) => (
            <div className={`vote-row${v.id === lead.id ? " lead" : ""}`} key={v.id}>
              <img src={v.image} alt="" />
              <div>
                <span>{v.title}</span>
                <div className="meter">
                  <span style={{ width: `${(v.n / voteTotal) * 100}%` }} />
                </div>
              </div>
              <b>{Math.round((v.n / voteTotal) * 100)}%</b>
            </div>
          ))}
        </section>
      </div>

      <p className="overview-note">Members, revenue and photo totals are sample numbers for the demo.</p>
    </div>
  );
}

/** 큰 추이 그래프 하나 (면 + 선, 마지막 점 강조) */
function AreaChart({ values, labels, show }: { values: number[]; labels: string[]; show: (n: number) => string }) {
  const W = 600;
  const H = 200;
  const max = Math.max(...values) * 1.1;
  const x = (i: number) => (i / (values.length - 1)) * W;
  const y = (v: number) => H - (v / max) * H;
  const line = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const last = values.length - 1;
  return (
    <div className="area-chart" role="img" aria-label={labels.map((l, i) => `${l} ${show(values[i])}`).join(", ")}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} className="grid" />
        ))}
        <polygon points={`0,${H} ${line} ${W},${H}`} className="area" />
        <polyline points={line} className="stroke" />
      </svg>
      <div className="area-plot" aria-hidden="true">
        <span className="area-dot" style={{ top: `${(y(values[last]) / H) * 100}%` }} />
        <span className="area-tip" style={{ top: `${(y(values[last]) / H) * 100}%` }}>
          {show(values[last])}
        </span>
      </div>
      <div className="area-labels">
        {labels.map((l, i) => (
          <span key={l} className={i === last ? "now" : ""}>
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}
