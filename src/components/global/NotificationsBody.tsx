"use client";

// 알림: "SOO가 반응했어요" 한 가지만. (11/23 정리)
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { usePreview } from "@/lib/preview-state";
import { momentHref } from "@/lib/records";

export function NotificationsBody() {
  const { state } = usePreview();
  const { closeModal } = useOverlay();
  const router = useRouter();
  const replied = state.submissions.filter((s) => state.creatorReplies?.["local:" + s.id]);

  if (!replied.length) {
    return <div className="empty-state">No new notes from Soo yet. When she reacts to your moment, you’ll see it here.</div>;
  }
  return (
    <>
      {replied.map((s) => (
        <button
          key={s.id}
          className="notice-item"
          onClick={() => {
            closeModal();
            router.push(momentHref(s.id));
          }}
        >
          <span>
            <Icon name="heart" />
          </span>
          <section>
            <strong>Soo sent you a note.</strong>
            <p>“{state.creatorReplies["local:" + s.id]}”</p>
          </section>
        </button>
      ))}
    </>
  );
}
