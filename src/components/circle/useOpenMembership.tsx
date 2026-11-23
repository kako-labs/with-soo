"use client";

// 담당: Circle·Studio 담당. 다른 화면에서 이 훅을 불러 쓴다 — 이름·인자 모양은 바꾸지 말 것.
// 시안: app.js openMembership(fromSubmit) + 'activate-circle' / 'back-submit' / 'close'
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
            <p>One request is included in this preview, with a clear place to follow its progress.</p>
          </section>
        </div>
        <div>
          <Icon name="people" />
          <section>
            <strong>A voice in the next challenge</strong>
            <p>Vote for what we try next and bring an idea of your own.</p>
          </section>
        </div>
        <div>
          <Icon name="message" />
          <section>
            <strong>A seat at our monthly table</strong>
            <p>A conversation around our attempts, with questions and a replay.</p>
          </section>
        </div>
      </div>
      <div className="membership-banner">
        <strong>Explore the experience</strong>
        <span>Preview access · No payment</span>
      </div>
      <p className="field-help">
        The membership price, response allowance, delivery time, and live-event schedule are still being explored.
        Activating this preview does not create a real subscription.
      </p>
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
