"use client";

// 시안 openSearch() + results(): 도전 검색, 결과를 누르면 도전 열기
import { useEffect, useRef, useState } from "react";
import { challengeList } from "@/lib/mock/challenges";
import { useOpenChallenge } from "@/components/challenge/useOpenChallenge";

export function SearchBody() {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const openChallenge = useOpenChallenge();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const q = query.toLowerCase().trim();
  const choices = challengeList.filter((c) =>
    [c.title, c.short, c.categoryLabel, c.description, c.tiny, c.full].join(" ").toLowerCase().includes(q),
  );

  return (
    <>
      <label htmlFor="search-query" className="form-label">
        What are you in the mood for?
      </label>
      <input
        ref={inputRef}
        type="search"
        id="search-query"
        className="form-field"
        placeholder="Try kitchen, walk, or a little kindness…"
        autoComplete="off"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="search-results" id="search-results">
        {choices.length ? (
          choices.map((c) => (
            <button key={c.id} className="search-result" onClick={() => openChallenge(c.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 시안과 같은 <img> */}
              <img src={c.cover} alt="" />
              <div>
                <strong>{c.short}</strong>
                <span>
                  {c.categoryLabel} · {c.time}
                </span>
              </div>
            </button>
          ))
        ) : (
          <p className="field-help">Nothing here just yet. Try “kitchen”, “walk”, or “kindness”.</p>
        )}
      </div>
    </>
  );
}
