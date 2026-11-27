"use client";

// SOO 관리자 화면 · Overview (11/27). 들어오면 먼저 보는 숫자판:
// 구독자·이번 달 매출·이번 주 사진·기다리는 사진 → 구독자 추이 → 기다리는 사진 → 도전별 → 다음 도전 투표.
// 구독자·매출·사진 합계는 예시 숫자(실서비스에서는 결제·DB 집계). 기다리는 사진·투표는 DB를 더한다.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { challenges } from "@/lib/mock/challenges";
import { voteOptions } from "@/lib/mock/circle";
import { overviewSample as S } from "@/lib/mock/studio";
import { loadStudioStats } from "@/server/actions";
import type { StudioStats } from "@/lib/types";
import { ageDays, ageLabel, inboxFocus, useNow, useStudioQueue } from "./useStudioQueue";

const fmt = (n: number) => n.toLocaleString("en-US");
const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
const pct = (a: number, b: number) => Math.round(((a - b) / b) * 100);

/* eslint-disable @next/next/no-img-element -- 시안과 같은 <img> */
export function StudioOverview() {
  const { queue } = useStudioQueue();
  const [stats, setStats] = useState<StudioStats | null>(null);
  const now = useNow();

  useEffect(() => {
    loadStudioStats()
      .then(setStats)
      .catch(() => setStats({ votes: {}, members: 0 }));
  }, []);

  const members = S.members.map((m, i) => (i === S.members.length - 1 ? m + (stats?.members ?? 0) : m));
  const membersNow = members[members.length - 1];
  const membersPrev = members[members.length - 2];
  const revenue = membersNow * S.price;

  const waiting = useMemo(() => {
    if (!queue) return [];
    return queue.records.filter((r) => !queue.replies[r.id]).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
  }, [queue]);
  const oldest = waiting[0];

  const perChallenge = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of waiting) if (r.challenge) c[r.challenge] = (c[r.challenge] ?? 0) + 1;
    return c;
  }, [waiting]);

  const votes = voteOptions.map((o) => ({ ...o, n: (S.votes[o.id] ?? 0) + (stats?.votes[o.id] ?? 0) }));
  const voteTotal = votes.reduce((n, v) => n + v.n, 0) || 1;

  const openInbox = (focus: typeof inboxFocus) => Object.assign(inboxFocus, focus);
  const hour = now ? new Date(now).getHours() : 9;
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="overview">
      <header className="overview-head">
        <div>
          <span className="eyebrow">SOO’S STUDIO</span>
          <h1>
            {greeting}, <em>Soo.</em>
          </h1>
        </div>
        <span className="overview-date">
          <Icon name="calendar" />
          {now ? new Date(now).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) : ""}
        </span>
      </header>

      <div className="kpi-row">
        <div className="kpi">
          <span className="kpi-label">
            <Icon name="circle" /> Circle members
          </span>
          <strong>{fmt(membersNow)}</strong>
          <Delta value={pct(membersNow, membersPrev)} />
          <Spark values={members} />
        </div>
        <div className="kpi">
          <span className="kpi-label">
            <Icon name="heart" /> Revenue · Nov
          </span>
          <strong>{money(revenue)}</strong>
          <Delta value={pct(revenue, membersPrev * S.price)} />
          <Spark values={members.map((m) => m * S.price)} />
        </div>
        <div className="kpi">
          <span className="kpi-label">
            <Icon name="camera" /> Photos this week
          </span>
          <strong>{fmt(S.photosThisWeek)}</strong>
          <Delta value={pct(S.photosThisWeek, S.photosLastWeek)} />
          <Spark values={[198, 221, 240, 236, S.photosLastWeek, S.photosThisWeek]} />
        </div>
        <Link className="kpi kpi-accent" href="/studio/inbox" onClick={() => openInbox({ tab: "waiting" })}>
          <span className="kpi-label">
            <Icon name="message" /> Waiting for you
          </span>
          <strong>{queue ? waiting.length : "–"}</strong>
          <span className="kpi-sub">{oldest ? `oldest ${ageLabel(oldest.createdAt, now)}` : queue ? "all caught up" : ""}</span>
          <span className="kpi-go">
            Open inbox <span aria-hidden="true">→</span>
          </span>
        </Link>
      </div>

      <div className="overview-grid">
        <section className="ov-card ov-members">
          <div className="ov-card-head">
            <h2>Circle members</h2>
            <span>
              ${S.price.toFixed(2)} <small>/ month</small>
            </span>
          </div>
          <Bars values={members} labels={S.months} />
        </section>

        <section className="ov-card ov-waiting">
          <div className="ov-card-head">
            <h2>Waiting longest</h2>
            <Link href="/studio/inbox" onClick={() => openInbox({ tab: "waiting" })}>
              See all <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="waiting-strip">
            {waiting.slice(0, 6).map((r) => (
              <Link key={r.id} href="/studio/inbox" onClick={() => openInbox({ tab: "waiting", id: r.id, challenge: "all" })}>
                <img src={r.image} alt="" />
                <span className={ageDays(r.createdAt, now) >= 3 ? "old" : ""}>{ageLabel(r.createdAt, now)}</span>
                <small>{r.author}</small>
              </Link>
            ))}
            {queue && !waiting.length ? (
              <p className="inbox-empty">
                <Icon name="check" /> All caught up.
              </p>
            ) : null}
          </div>
        </section>
      </div>

      <section className="ov-challenges" aria-label="Challenges">
        {Object.values(challenges).map((c) => {
          const s = S.challenges[c.id] ?? { photos: 0, cameBack: 0 };
          return (
            <Link
              key={c.id}
              className="ov-challenge"
              href="/studio/inbox"
              onClick={() => openInbox({ tab: "waiting", challenge: c.id })}
            >
              <img src={c.cover} alt="" />
              <div>
                <strong>{c.short}</strong>
                <div className="ov-ch-stats">
                  <span>
                    <b>{fmt(s.photos)}</b> photos
                  </span>
                  <span className={perChallenge[c.id] ? "waiting" : ""}>
                    <b>{perChallenge[c.id] ?? 0}</b> waiting
                  </span>
                </div>
                <div className="meter" aria-label={`${Math.round(s.cameBack * 100)}% came back`}>
                  <span style={{ width: `${s.cameBack * 100}%` }} />
                </div>
                <small>{Math.round(s.cameBack * 100)}% came back for another try</small>
              </div>
            </Link>
          );
        })}
      </section>

      <section className="ov-card ov-vote">
        <div className="ov-card-head">
          <h2>Next challenge vote</h2>
          <span>{fmt(voteTotal)} votes</span>
        </div>
        {votes.map((v) => (
          <div className="vote-row" key={v.id}>
            <img src={v.image} alt="" />
            <span>{v.title}</span>
            <div className="meter">
              <span style={{ width: `${(v.n / voteTotal) * 100}%` }} />
            </div>
            <b>{Math.round((v.n / voteTotal) * 100)}%</b>
          </div>
        ))}
      </section>

      <p className="overview-note">Members, revenue and photo totals are sample numbers for the demo.</p>
    </div>
  );
}

function Delta({ value }: { value: number }) {
  return <span className={`kpi-delta${value < 0 ? " down" : ""}`}>{`${value >= 0 ? "▲" : "▼"} ${Math.abs(value)}%`}</span>;
}

/** 작은 추이선 */
function Spark({ values }: { values: number[] }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${28 - ((v - min) / (max - min || 1)) * 24}`).join(" ");
  return (
    <svg className="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} />
    </svg>
  );
}

/** 월별 막대 */
function Bars({ values, labels }: { values: number[]; labels: string[] }) {
  const max = Math.max(...values);
  return (
    <div className="bars" role="img" aria-label={labels.map((l, i) => `${l} ${values[i]}`).join(", ")}>
      {values.map((v, i) => (
        <div key={labels[i]} className={i === values.length - 1 ? "now" : ""}>
          <b>{fmt(v)}</b>
          <span style={{ height: `${(v / max) * 100}%` }} />
          <small>{labels[i]}</small>
        </div>
      ))}
    </div>
  );
}
