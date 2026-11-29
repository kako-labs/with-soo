"use client";

// 구독(Circle) 안내 창. 혜택: SOO 직접 반응 + 다음 도전 투표. 가격은 임시값 $3.99.
import { useCallback, useState } from "react";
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
            <strong>A direct line to Soo</strong>
            <p>Send your photos straight to Soo, as many as you like. She sends a note to the ones that speak to her.</p>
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
  const { state, joinCircle } = usePreview();
  const { closeModal, toast, setCloseBlocked } = useOverlay();
  const openCompose = useOpenCompose();

  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const activate = async () => {
    if (pending) return;
    setError(false);
    setPending(true);
    setCloseBlocked(true);
    const ok = state.circle || await joinCircle();
    setPending(false);
    setCloseBlocked(false);
    if (!ok) {
      setError(true);
      return;
    }
    // 올리기 화면에서 왔으면 올리기 시트로 돌아간다 (초안은 올리기 담당이 보관)
    if (fromSubmit) openCompose();
    else {
      closeModal();
      toast("Circle preview is active. No payment or subscription was created.");
    }
  };

  return (
    <>
      {error && <p role="alert">Circle could not be activated. Please try again.</p>}
      <button className="text-button" disabled={pending} onClick={fromSubmit ? () => openCompose() : closeModal}>
        {fromSubmit ? "Back to my moment" : "Maybe a little later"}
      </button>
      <button className="btn btn-primary" disabled={pending} onClick={activate}>
        <Icon name="circle" />
        {pending ? "Activating…" : state.circle ? "Continue in Circle preview" : "Try Circle in this preview"}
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
