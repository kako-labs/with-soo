"use client";

// 함께(커뮤니티 보기), 11/25: 수백 장의 참여 사진을 "사진 벽"으로 보여 준다.
// 레퍼런스: Pinterest·Cosmos·Are.na의 이미지 우선 벽(masonry) — 글은 숨기고 사진이 전부를 말하게,
// 마우스를 올리면 이름·한 줄·좋아요. 도전별로 걸러 보기. 대화(단톡방)는 Circle 라운지(/lounge)로 옮김.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { challengeList } from "@/lib/mock/challenges";
import { posts } from "@/lib/mock/community";
import { wallPosts } from "@/lib/mock/wall";
import { usePreview } from "@/lib/preview-state";
import { Icon } from "@/components/ui/Icon";
import { useOpenPost } from "./useOpenPost";
import { useToggleLike } from "./useToggleLike";

/* eslint-disable @next/next/no-img-element */

interface Tile {
  key: string;
  challenge: string;
  image: string;
  ratio: number;
  name: string;
  initial: string;
  color: string;
  note: string;
  likes: number;
  mine?: boolean;
  soo?: boolean;
  postId?: string;
}

const PAGE = 48;

export function TogetherView() {
  const { state } = usePreview();
  const [filter, setFilter] = useState<string>("all");
  const [shown, setShown] = useState(PAGE);
  const more = useRef<HTMLDivElement>(null);

  const tiles = useMemo<Tile[]>(() => {
    const own: Tile[] = state.submissions
      .filter((s) => s.privacy === "community" && s.image)
      .map((s) => ({
        key: s.id,
        challenge: s.challenge,
        image: s.image,
        ratio: 1,
        name: "You",
        initial: "O",
        color: "olive",
        note: s.note || s.title,
        likes: 0,
        mine: true,
        soo: !!state.creatorReplies?.["local:" + s.id],
      }));
    // 예시 팬 글은 사진이 겹치는 것을 빼고 (같은 사진이 벽에 두 번 보이지 않게)
    const seen = new Set<string>();
    const base: Tile[] = posts.filter((p) => !seen.has(p.image) && seen.add(p.image)).map((p) => ({
      key: p.id,
      challenge: p.challenge,
      image: p.image,
      ratio: 1.15,
      name: p.name,
      initial: p.initial,
      color: p.color,
      note: p.title,
      likes: p.likes,
      soo: !!p.sooPick,
      postId: p.id,
    }));
    const wall: Tile[] = wallPosts.map((p) => ({
      key: p.id,
      challenge: p.challenge,
      image: p.image,
      ratio: p.ratio,
      name: p.name,
      initial: p.initial,
      color: p.color,
      note: p.note,
      likes: p.likes,
      soo: p.soo,
      postId: p.id,
    }));
    // 내 사진 → 예시 팬 사진과 벽 사진을 섞어서 (같은 사진끼리 몰리지 않게)
    const mixed: Tile[] = [];
    const rest = [...wall];
    base.forEach((b, i) => {
      mixed.push(b, ...rest.splice(0, i < 3 ? 2 : 4));
    });
    return [...own, ...mixed, ...rest];
  }, [state.submissions, state.creatorReplies]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    tiles.forEach((t) => (c[t.challenge] = (c[t.challenge] ?? 0) + 1));
    return c;
  }, [tiles]);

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
  }, [filter, shown]);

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
            <strong>{tiles.length}</strong> moments from people trying the same little things this week.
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
        {challengeList.map((c) => (
          <button key={c.id} role="tab" aria-selected={filter === c.id} className={filter === c.id ? "on" : ""} onClick={() => pick(c.id)}>
            <img src={c.cover} alt="" />
            {c.short} <span>{counts[c.id] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="wall">
        {visible.map((t) => (
          <WallTile key={t.key} t={t} />
        ))}
      </div>
      {shown < list.length ? <div ref={more} className="wall-more" aria-hidden="true" /> : <p className="wall-end">That’s everyone for now.</p>}
    </>
  );
}

function WallTile({ t }: { t: Tile }) {
  const router = useRouter();
  const openPost = useOpenPost();
  const toggleLike = useToggleLike();
  const { state } = usePreview();
  const liked = t.postId ? state.likes.includes(t.postId) : false;
  return (
    <figure className={`wall-tile ${t.mine ? "mine" : ""}`} style={{ "--r": t.ratio } as CSSProperties}>
      <button
        className="wall-open"
        onClick={() => (t.postId ? openPost(t.postId) : router.push("/me"))}
        aria-label={t.mine ? "Open your moment" : `Open ${t.name}’s moment`}
      >
        <img src={t.image} alt="" loading="lazy" decoding="async" />
      </button>
      {t.mine ? <span className="wall-you">You</span> : null}
      {t.soo ? (
        <span className="wall-soo" title="Soo left a note">
          <img src="/assets/soo-story.jpg" alt="" />
        </span>
      ) : null}
      <figcaption>
        <span className={`avatar ${t.color}`}>{t.initial}</span>
        <span>
          <strong>{t.name}</strong>
          <small>{t.note}</small>
        </span>
        {t.postId ? (
          <button className={`wall-like ${liked ? "liked" : ""}`} onClick={() => toggleLike(t.postId!)} aria-label="Send a little love">
            <Icon name="heart" />
            {t.likes + (liked ? 1 : 0)}
          </button>
        ) : null}
      </figcaption>
    </figure>
  );
}
