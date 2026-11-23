"use client";

// 시안의 openModal / closeModal / toast 를 React로 옮김.
// DOM 구조·id·class(#modal, #modal-content, .dialog-head, .dialog-body, .dialog-footer, #toast)는 시안과 같다.
//
// 쓰는 법:
//   const { openModal, closeModal, toast } = useOverlay();
//   openModal({ title: "...", body: <MyBody />, footer: <MyFooter />, className: "wide" });
//   body/footer 안에서도 usePreview(), useOverlay() 등 훅을 그대로 쓸 수 있다.

import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from "react";
import { Icon } from "@/components/ui/Icon";

export interface ModalSpec {
  title: ReactNode;
  body: ReactNode;
  footer?: ReactNode;
  /** <dialog id="modal">에 붙는 class (시안의 cls 인자) */
  className?: string;
  /** 닫힐 때 한 번 불린다 (영상 재생 멈춤 등) */
  onClose?: () => void;
}

interface OverlayContextValue {
  openModal: (spec: ModalSpec) => void;
  closeModal: () => void;
  toast: (message: string) => void;
  isModalOpen: boolean;
  /** 저장 중에는 닫기를 막는다 (시안의 withSooMobile.isSaving) */
  setCloseBlocked: (blocked: boolean) => void;
}

const OverlayContext = createContext<OverlayContextValue | null>(null);

export function OverlayProvider({ children }: { children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const lastFocus = useRef<Element | null>(null);
  const blocked = useRef(false);
  const [spec, setSpec] = useState<ModalSpec | null>(null);
  const specRef = useRef<ModalSpec | null>(null);
  const [toastText, setToastText] = useState("");
  const [toastShown, setToastShown] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openModal = useCallback((next: ModalSpec) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) lastFocus.current = document.activeElement;
    specRef.current = next;
    setSpec(next);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }, []);

  const finishClose = useCallback(() => {
    specRef.current?.onClose?.();
    specRef.current = null;
    setSpec(null);
    const el = lastFocus.current as HTMLElement | null;
    if (el?.isConnected) el.focus();
  }, []);

  const closeModal = useCallback(() => {
    if (blocked.current) return;
    const dialog = dialogRef.current;
    // dialog.close()가 "close" 이벤트를 내고, 그 처리기가 finishClose를 부른다
    if (dialog?.open) dialog.close();
    else if (specRef.current) finishClose();
  }, [finishClose]);

  const toast = useCallback((message: string) => {
    setToastText(message);
    setToastShown(true);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastShown(false), 4200);
  }, []);

  const setCloseBlocked = useCallback((value: boolean) => {
    blocked.current = value;
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onCancel = (e: Event) => {
      if (blocked.current) {
        e.preventDefault();
        return;
      }
    };
    const onClose = () => {
      if (specRef.current) finishClose();
    };
    // 바깥(배경) 클릭으로 닫기 — 시안과 같은 판정
    const onClick = (e: MouseEvent) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeModal();
    };
    dialog.addEventListener("cancel", onCancel);
    dialog.addEventListener("close", onClose);
    dialog.addEventListener("click", onClick);
    return () => {
      dialog.removeEventListener("cancel", onCancel);
      dialog.removeEventListener("close", onClose);
      dialog.removeEventListener("click", onClick);
    };
  }, [closeModal, finishClose]);

  const value = useMemo(
    () => ({ openModal, closeModal, toast, isModalOpen: spec !== null, setCloseBlocked }),
    [openModal, closeModal, toast, spec, setCloseBlocked],
  );

  return (
    <OverlayContext.Provider value={value}>
      {children}
      <dialog id="modal" ref={dialogRef} aria-labelledby="modal-title" className={spec?.className ?? ""}>
        <div id="modal-content">
          {spec && (
            <>
              <div className="dialog-head">
                <h2 id="modal-title">{spec.title}</h2>
                <button className="icon-button" onClick={closeModal} aria-label="Close dialog">
                  <Icon name="close" />
                </button>
              </div>
              <div className="dialog-body">{spec.body}</div>
              {spec.footer ? <div className="dialog-footer">{spec.footer}</div> : null}
            </>
          )}
        </div>
      </dialog>
      <div id="toast" role="status" aria-live="polite" className={toastShown ? "toast show" : "toast"}>
        {toastText}
      </div>
    </OverlayContext.Provider>
  );
}

export function useOverlay(): OverlayContextValue {
  const ctx = useContext(OverlayContext);
  if (!ctx) throw new Error("useOverlay must be used inside OverlayProvider");
  return ctx;
}
