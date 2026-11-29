"use client";

// 함께(커뮤니티 보기), 11/25: 수백 장의 참여 사진을 "사진 벽"으로 보여 준다.
// 레퍼런스: Pinterest·Cosmos·Are.na의 이미지 우선 벽(masonry) — 글은 숨기고 사진이 전부를 말하게,
// 마우스를 올리면 이름·한 줄·좋아요. 도전별로 걸러 보기. 대화(단톡방)는 Circle 라운지(/lounge)로 옮김.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CommunityPost } from "@/lib/types";
import { usePreview } from "@/lib/preview-state";
import { Icon } from "@/components/ui/Icon";
import { useOpenPost } from "./useOpenPost";
import { useToggleLike } from "./useToggleLike";

/* eslint-disable @next/next/no-img-element */

type Tile = CommunityPost & { ratio?: number; soo?: boolean };

const PAGE = 48;

export function TogetherView() {
  const { state } = usePreview();
  const [filter, setFilter] = useState<string>("all");
  const [shown, setShown] = useState(PAGE);
  const more = useRef<HTMLDivElement>(null);

  const tiles: Tile[] = state.community;

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    tiles.forEach((t) => (c[t.challenge] = (c[t.challenge] ?? 0) + 1));
    return c;
  }, [tiles]);

  const realCount = tiles.filter((t) => !t.sample).length;
  const list = filter === "all" ? tiles : tiles.filter((t) => t.challenge === filter);
  const visible = list.slice(0, shown);

  // 끝에 닿으면 더 보여 준다
  useEffect(() => {
    const el = more.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (e) => {
        if (e[0].isIntersecting) setShown((n) => n + PAGE);
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [filter, shown, list.length]);

  const pick = (id: string) => {
    setFilter(id);
    setShown(PAGE);
  };

  return (
    <>
      <div className="page-heading wall-heading">
        <div>
          <div className="eyebrow">SAME LITTLE THING, YOUR OWN WAY</div>
          <h1>
            Our little <em>moments.</em>
          </h1>
          <p>
            <strong>{realCount}</strong> public {realCount === 1 ? "moment" : "moments"} shared at the table.{tiles.some((p) => p.sample) && " Sample stories are also on display."}
          </p>
        </div>
        {state.circle ? (
          <Link className="wall-lounge" href="/lounge">
            <Icon name="message" /> Circle lounge
          </Link>
        ) : null}
      </div>

      <div className="wall-filters" role="tablist" aria-label="Filter by challenge">
        <button role="tab" aria-selected={filter === "all"} className={filter === "all" ? "on" : ""} onClick={() => pick("all")}>
          Everything <span>{tiles.length}</span>
        </button>
        {state.challenges.map((c) => (
          <button key={c.id} role="tab" aria-selected={filter === c.id} className={filter === c.id ? "on" : ""} onClick={() => pick(c.id)}>
            <img src={c.cover} alt="" />
            {c.short} <span>{counts[c.id] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="wall">
        {visible.map((t) => (
          <WallTile key={t.id} t={t} />
        ))}
      </div>
      {shown < list.length ? <div ref={more} className="wall-more" aria-hidden="true" /> : <p className="wall-end">That’s everyone for now.</p>}
    </>
  );
}

function WallTile({ t }: { t: Tile }) {
  const router = useRouter();
  const openPost = useOpenPost();
  const { toggleLike, pending } = useToggleLike();
  const { state } = usePreview();
  const liked = state.likes.includes(t.id);
  return (
    <figure className={`wall-tile ${t.mine ? "mine" : ""}`} style={{ "--r": t.ratio ?? 1.1 } as CSSProperties}>
      <button
        className="wall-open"
        onClick={() => t.mine ? router.push(`/me?moment=${encodeURIComponent(t.id)}`) : openPost(t.id)}
        aria-label={t.mine ? "Open your moment" : `Open ${t.name}’s moment`}
      >
        <img src={t.image} alt="" loading="lazy" decoding="async" />
      </button>
      {t.mine ? <span className="wall-you">You</span> : null}
      {t.soo || t.sooPick ? (
        <span className="wall-soo" title="Soo left a note">
          <img src="/assets/soo-story.jpg" alt="" />
        </span>
      ) : null}
      <figcaption>
        <span className={`avatar ${t.color}`}>{t.initial}</span>
        <span>
          <strong>{t.mine ? "You" : t.name}{t.sample ? " · Sample" : ""}</strong>
          <small>{t.note}</small>
        </span>
        <button className={`wall-like ${liked ? "liked" : ""}`} disabled={pending} aria-pressed={liked}
          onClick={() => toggleLike(t.id)} aria-label="Send a little love">
          <Icon name="heart" />{t.likes}
        </button>
      </figcaption>
    </figure>
  );
}
