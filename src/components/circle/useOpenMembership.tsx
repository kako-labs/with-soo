"use client";

// 구독(Circle) 안내 창. 혜택: SOO 직접 반응 + 다음 도전 투표. 가격은 임시값 $3.99.
import { useCallback } from "react";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { useOpenCompose } from "@/components/compose/useOpenCompose";
import { usePreview } from "@/lib/preview-state";

function MembershipBody() {
  return (
    <>
      <div className="dialog-eyebrow">SOO’S CIRCLE</div>
      <h3 className="membership-title">
        Your moment matters.
        <br />
        Let her see it, too.
      </h3>
      <p>Bring a little of your life into the things you already love watching.</p>
      <div className="member-includes">
        <div>
          <Icon name="heart" />
          <section>
            <strong>A personal reaction to your attempt</strong>
            <p>Ask Soo to look at your moment. 2 requests a month, answered within 7 days.</p>
          </section>
        </div>
        <div>
          <Icon name="people" />
          <section>
            <strong>A voice in the next challenge</strong>
            <p>Vote for what we try next.</p>
          </section>
        </div>
      </div>
      <div className="membership-banner">
        <strong>$3.99 / month</strong>
        <span>Sample pricing · No payment in this preview</span>
      </div>
      <p className="field-help">Price and allowances are sample values. Activating this preview does not create a real subscription.</p>
    </>
  );
}

function MembershipFooter({ fromSubmit }: { fromSubmit: boolean }) {
  const { state, update } = usePreview();
  const { closeModal, toast } = useOverlay();
  const openCompose = useOpenCompose();

  const activate = () => {
    update((prev) => ({ ...prev, circle: true }));
    // 올리기 화면에서 왔으면 올리기 시트로 돌아간다 (초안은 올리기 담당이 보관)
    if (fromSubmit) openCompose();
    else {
      closeModal();
      toast("Circle preview is active. No payment or subscription was created.");
    }
  };

  return (
    <>
      <button className="text-button" onClick={fromSubmit ? () => openCompose() : closeModal}>
        {fromSubmit ? "Back to my moment" : "Maybe a little later"}
      </button>
      <button className="btn btn-primary" onClick={activate}>
        <Icon name="circle" />
        {state.circle ? "Continue in Circle preview" : "Try Circle in this preview"}
      </button>
    </>
  );
}

export function useOpenMembership() {
  const { openModal } = useOverlay();
  return useCallback(
    (opts?: { returnTo?: "submit" }) => {
      const fromSubmit = opts?.returnTo === "submit";
      openModal({
        title: "There’s a little more in the Circle",
        body: <MembershipBody />,
        footer: <MembershipFooter fromSubmit={fromSubmit} />,
      });
    },
    [openModal],
  );
}
