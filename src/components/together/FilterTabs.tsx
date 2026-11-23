"use client";

// 시안 filterTabs()
import { setActiveFilter, useActiveFilter, type MomentFilter } from "./filter-store";

const TABS: [MomentFilter, string][] = [
  ["all", "All moments"],
  ["first", "First tries"],
  ["own", "Made it mine"],
  ["again", "Tried again"],
];

export function FilterTabs() {
  const active = useActiveFilter();
  return (
    <div className="tabs" role="group" aria-label="Filter shared moments">
      {TABS.map(([value, label]) => (
        <button
          key={value}
          className={`tab ${active === value ? "active" : ""}`}
          data-filter={value}
          aria-pressed={active === value}
          onClick={() => setActiveFilter(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
