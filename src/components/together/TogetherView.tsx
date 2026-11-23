"use client";

// 담당: Together 담당. 시안의 renderTogether (experience.js는 이 화면에 덧붙이는 것 없음)
import { Icon } from "@/components/ui/Icon";
import { FilterTabs } from "./FilterTabs";
import { VisiblePosts } from "./MomentsGrid";

export function TogetherView() {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">SAME LITTLE THING, YOUR OWN WAY</div>
          <h1>
            Our little <em>moments.</em>
          </h1>
          <p>Different days, different kitchens. One thing we’re trying together.</p>
        </div>
      </div>
      <section className="wide-community">
        <div className="filter-line">
          <FilterTabs />
          <span className="quiet-note">
            <Icon name="people" />
            Illustrative community
          </span>
        </div>
        <div className="moment-grid" id="feed-grid">
          <VisiblePosts limit={20} />
        </div>
      </section>
    </>
  );
}
