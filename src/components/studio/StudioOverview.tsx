"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { usePollOptions } from "@/components/circle/usePollOptions";
import { StudioRefresh } from "./StudioRefresh";
import { buildChallengeFilters } from "./studio-inbox-model";
import { ageLabel, inboxFocus, useNow, useStudioChallenges, useStudioQueue, useStudioStats } from "./useStudioQueue";

const fmt = (n: number) => n.toLocaleString("en-US");
const displayDate = new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric", timeZone: "UTC" });
const dayLabel = (date: string) => displayDate.format(new Date(`${date}T00:00:00Z`));
const ACCENTS = ["#eea6b8", "#9ccaa6", "#c3a9ec", "#e7bb83", "#95bacf"];

type Metric = "revenue" | "members" | "photos";

/* eslint-disable @next/next/no-img-element -- Local photos use the same image treatment as Inbox. */
export function StudioOverview() {
  const { queue, pending: queuePending, error: queueError, refresh: refreshQueue } = useStudioQueue();
  const catalog = useStudioChallenges();
  const statsResource = useStudioStats();
  const voteOptions = usePollOptions();
  const stats = statsResource.data;
  const [metric, setMetric] = useState<Metric>("photos");
  const now = useNow(catalog.data);

  const realRecords = useMemo(() => queue?.records.filter((r) => !r.sample) ?? [], [queue]);
  const waiting = useMemo(() => realRecords
    .filter((r) => !queue?.replies[r.id])
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)), [queue, realRecords]);
  const waitingByChallenge = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of waiting) {
      if (r.challenge) counts.set(r.challenge, (counts.get(r.challenge) ?? 0) + 1);
    }
    return counts;
  }, [waiting]);

  const queueChallengeIds = new Set(realRecords.map((r) => r.challenge));
  const rows = [...buildChallengeFilters(catalog.data, realRecords, now, stats?.photosChallengeTitles).values()];
  const legend = rows.flatMap((row, i) => {
    const count = waitingByChallenge.get(row.id);
    return count ? [{ ...row, count, color: ACCENTS[i % ACCENTS.length] }] : [];
  });

  const votes = voteOptions.map((o) => ({ ...o, count: stats?.votes[o.id] ?? 0 }));
  const voteTotal = votes.reduce((sum, v) => sum + v.count, 0);
  const mostVotes = Math.max(0, ...votes.map((v) => v.count));
  const photoDays = stats?.dailyPhotos ?? [];
  const lastWeekPhotos = photoDays.reduce((sum, day) => sum + day.count, 0);
  const sample = stats?.sample;
  const lastRevenue = sample ? sample.revenue[sample.revenue.length - 1] : 0;
  const series: Record<Metric, { label: string; value: string; caption: string }> = {
    revenue: sample
      ? { label: "Revenue / month", value: "$" + fmt(lastRevenue), caption: "Sample · members × $3.99" }
      : { label: "Revenue / month", value: "—", caption: "Billing unavailable" },
    members: { label: "Circle members", value: stats ? fmt(stats.members) : "—", caption: sample ? "Sample + this demo" : "Current members" },
    photos: { label: "Photos / last 7 days", value: stats ? fmt(lastWeekPhotos) : "—", caption: stats ? `${fmt(stats.photos)} all time` : "Korea time" },
  };

  const openInbox = (challenge: string | null) => Object.assign(inboxFocus, { tab: "waiting", challenge });
  const hour = now ? new Date(now).getHours() : 9;
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const oldest = ageLabel(waiting[0]?.createdAt, now);
  const waitingDescription = queueError ? "Inbox refresh failed"
    : queuePending || !queue ? "Checking for new moments…"
    : oldest ? `Oldest ${oldest}`
    : waiting.length ? "Moments waiting" : "All caught up";
  const refreshing = queuePending || catalog.pending || statsResource.pending;
  const failed = [
    queueError ? "Inbox" : "",
    catalog.error ? "challenges" : "",
    statsResource.error ? "metrics" : "",
  ].filter(Boolean);
  const refresh = () => { void refreshQueue(); void catalog.refresh(); void statsResource.refresh(); };

  return (
    <div className="overview">
      <header className="overview-head">
        <h1>
          {greeting}, <em>Soo.</em>
        </h1>
        <StudioRefresh refresh={refresh} pending={refreshing} error={failed.length ? `Couldn’t load ${failed.join(", ")}.` : ""} />
      </header>

      <div className="ov-top">
        <section className="ov-card ov-hero" aria-label="Growth">
          <div className="hero-metrics" role="tablist" aria-label="Chart">
            {(Object.keys(series) as Metric[]).map((key) => (
              <button key={key} role="tab" aria-selected={metric === key} onClick={() => setMetric(key)}>
                <span>{series[key].label}</span>
                <strong>{series[key].value}</strong>
                <small>{series[key].caption}</small>
              </button>
            ))}
          </div>
          {metric === "photos" && photoDays.length ? (
            <AreaChart values={photoDays.map((d) => d.count)} labels={photoDays.map((d) => dayLabel(d.date))} />
          ) : sample && metric !== "photos" ? (
            <AreaChart values={metric === "revenue" ? sample.revenue : sample.members} labels={sample.months} />
          ) : (
            <p className="area-unavailable">
              {metric === "revenue" ? "Revenue will be available when billing is connected."
                : metric === "members" ? "Membership history is unavailable."
                : statsResource.error ? "Photo activity couldn’t be loaded." : "Loading photo activity…"}
            </p>
          )}
        </section>

        <Link className="ov-card ov-todo" href="/studio/inbox" onClick={() => openInbox(null)}>
          <span className="todo-label">
            <Icon name="message" /> Waiting for your note
          </span>
          <strong>{queue ? waiting.length : "—"}</strong>
          <span className="todo-sub">{waitingDescription}</span>
          {legend.length ? (
            <>
              <div className="todo-split" aria-hidden="true">
                {legend.map((row) => <span key={row.id} style={{ flex: row.count, backgroundColor: row.color }} />)}
              </div>
              <ul className="todo-legend">
                {legend.map((row) => (
                  <li key={row.id}>
                    <i style={{ backgroundColor: row.color }} />
                    {row.label}
                    <b>{row.count}</b>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <span className="todo-go">
            Open inbox <span aria-hidden="true">→</span>
          </span>
        </Link>
      </div>

      <div className="ov-bottom">
        <section className="ov-card ov-table" aria-label="Challenges">
          <div className="ov-card-head">
            <h2>Challenges</h2>
          </div>
          <div className="ch-row ch-headrow" aria-hidden="true">
            <span />
            <span>Photos</span>
            <span>Waiting</span>
          </div>
          {!rows.length && !catalog.error ? <p className="studio-list-notice" role="status">{catalog.data ? "No challenges to show." : "Loading challenges…"}</p> : null}
          {rows.map((c) => {
            const count = stats && Object.hasOwn(stats.photosByChallenge, c.id) ? stats.photosByChallenge[c.id] : 0;
            const w = waitingByChallenge.get(c.id) ?? 0;
            const details = (
              <>
                <span className="ch-name">
                  {c.cover ? <img src={c.cover} alt="" /> : <i className="studio-challenge-thumb"><Icon name="camera" /></i>}
                  <span>{c.label}{c.archived ? <small>Archived</small> : null}</span>
                </span>
                <span className="ch-num">{stats ? fmt(count) : "—"}</span>
                <span className={`ch-wait${w ? " on" : ""}`}>{queue ? fmt(w) : "—"}</span>
              </>
            );
            return c.active || queueChallengeIds.has(c.id) ? (
              <Link key={c.id} className="ch-row" href="/studio/inbox" onClick={() => openInbox(c.id)}>{details}</Link>
            ) : (
              <div key={c.id} className="ch-row">{details}</div>
            );
          })}
        </section>

        <section className="ov-card ov-vote" aria-label="Next challenge vote">
          <div className="ov-card-head">
            <h2>Next challenge</h2>
            <span>{stats ? `${fmt(voteTotal)} ${voteTotal === 1 ? "vote" : "votes"}` : statsResource.error ? "Unavailable" : "Loading…"}</span>
          </div>
          {votes.map((v) => {
            const share = voteTotal ? (v.count / voteTotal) * 100 : 0;
            return (
              <div className={`vote-row${v.count > 0 && v.count === mostVotes ? " lead" : ""}`} key={v.id}>
                <img src={v.image} alt="" />
                <div>
                  <span>{v.title}</span>
                  {stats ? <div className="meter"><span style={{ width: `${share}%` }} /></div> : null}
                </div>
                <b>{stats ? `${Math.round(share)}%` : "—"}</b>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}

function AreaChart({ values, labels }: { values: number[]; labels: string[] }) {
  const W = 600;
  const H = 200;
  const max = Math.max(1, ...values) * 1.1;
  const x = (i: number) => (i / Math.max(1, values.length - 1)) * W;
  const y = (v: number) => H - (v / max) * H;
  const line = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const last = values.length - 1;
  return (
    <div className="area-chart" role="img" aria-label={`Daily photos in Korea time. ${labels.map((l, i) => `${l}, ${fmt(values[i])}`).join(". ")}`}>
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
          {fmt(values[last])}
        </span>
      </div>
      <div className="area-labels" aria-hidden="true">
        {labels.map((l, i) => (
          <span key={l} className={i === last ? "now" : ""}>
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}
