"use client";

// 시안 case 'notifications'
import { Icon } from "@/components/ui/Icon";
import { useOpenReaction } from "@/components/story/useOpenReaction";
import { useOpenChallenge } from "@/components/challenge/useOpenChallenge";
import { useOpenMembership } from "@/components/circle/useOpenMembership";

export function NotificationsBody() {
  const openReaction = useOpenReaction();
  const openChallenge = useOpenChallenge();
  const openMembership = useOpenMembership();
  return (
    <>
      <div className="dialog-eyebrow">SAMPLE ACTIVITY</div>
      <button className="notice-item" onClick={() => openReaction()}>
        <span>
          <Icon name="heart" />
        </span>
        <section>
          <strong>What would a personal reaction feel like?</strong>
          <p>Open an illustrative note to your first comfort bowl.</p>
        </section>
      </button>
      <button className="notice-item" onClick={() => openChallenge("comfort")}>
        <span>
          <Icon name="sun" />
        </span>
        <section>
          <strong>There’s a little comfort on the table.</strong>
          <p>Try today’s challenge, whenever you are ready.</p>
        </section>
      </button>
      <button className="notice-item" onClick={() => openMembership()}>
        <span>
          <Icon name="people" />
        </span>
        <section>
          <strong>Your voice, a little closer.</strong>
          <p>Explore how the Circle could choose what happens next.</p>
        </section>
      </button>
    </>
  );
}
