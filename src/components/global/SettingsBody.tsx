"use client";

// 시안 case 'settings' + case 'reset'
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { usePreview } from "@/lib/preview-state";
import { useOpenMembership } from "@/components/circle/useOpenMembership";
import { resetActiveFilter } from "@/components/together/filter-store";
import { setChosenPath } from "@/components/challenge/chosenPath";
import { resetCompose } from "@/components/compose/store";
import { resetStudioMemory } from "@/components/studio/StudioView";

export function SettingsBody() {
  const { state, reset } = usePreview();
  const { closeModal, toast } = useOverlay();
  const openMembership = useOpenMembership();
  const router = useRouter();

  const onReset = () => {
    reset();
    resetActiveFilter();
    setChosenPath("soo");
    resetCompose();
    resetStudioMemory();
    closeModal();
    router.push("/");
    toast("A fresh little beginning. Preview reset.");
  };

  return (
    <>
      <div className="dialog-eyebrow">OLIVIA’S CORNER</div>
      <h3 className="membership-title">Make yourself at home.</h3>
      <p>
        You’re exploring an independent concept. Your saved moments, likes, votes, and notes stay in this
        browser.
      </p>
      <div className="settings-options">
        <button className="btn btn-secondary" onClick={() => openMembership()}>
          <Icon name="circle" />
          {state.circle ? "Circle preview active" : "Try Circle preview"}
        </button>
        <button className="btn btn-soft" onClick={onReset}>
          Reset sample experience
        </button>
      </div>
      <div className="muted-box">No real account, payment, media upload, or creator message is connected.</div>
    </>
  );
}
