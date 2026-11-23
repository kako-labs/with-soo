"use client";

// 담당: Circle·Studio 담당. 다른 화면에서 이 훅을 불러 쓴다 — 이름·인자 모양은 바꾸지 말 것.
// 시안: app.js openTable() + 'table-question' + 'calendar'(downloadCalendar)
import { useCallback, type RefObject } from "react";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { usePreview } from "@/lib/preview-state";
import { sampleTableIcs, sampleTableIcsName } from "@/lib/mock/circle";
import { downloadText } from "./download";

type FieldRef = RefObject<HTMLTextAreaElement | null>;

function TableBody({ field }: { field: FieldRef }) {
  return (
    <>
      <div className="dialog-eyebrow">SOO’S CIRCLE · EVENT CONCEPT</div>
      <h3 className="membership-title">
        Good food.
        <br />
        A little real conversation.
      </h3>
      {/* eslint-disable-next-line @next/next/no-img-element -- 시안과 같은 <img> */}
      <img
        className="detail-image"
        style={{ height: 190, objectPosition: "center 60%" }}
        src="/assets/table.jpg"
        alt="A table ready for preparing a meal"
      />
      <p>
        Bring your happy accidents, questions, and little wins. This is a preview of a monthly conversation with Soo,
        built around the things we tried together.
      </p>
      <div className="muted-box">
        Illustrative event: Sunday, November 29, 1:00 PM Eastern. This is a sample schedule, not an announced
        appearance.
      </div>
      <label className="form-label" htmlFor="table-question">
        What would you bring to the conversation?
      </label>
      <textarea
        id="table-question"
        ref={field}
        className="form-field"
        placeholder="A little question, a little story…"
        maxLength={500}
      />
    </>
  );
}

function TableFooter({ field }: { field: FieldRef }) {
  const { update } = usePreview();
  const { closeModal, toast } = useOverlay();

  const calendar = () => {
    downloadText(sampleTableIcs, sampleTableIcsName, "text/calendar;charset=utf-8");
    toast("Sample calendar event downloaded.");
  };

  const keepQuestion = () => {
    const value = field.current?.value.trim() ?? "";
    if (!value) {
      field.current?.focus();
      toast("Add a little question first.");
      return;
    }
    update((prev) => ({ ...prev, tableQuestion: value }));
    closeModal();
    toast("Your question is kept in this preview. Nothing was sent.");
  };

  return (
    <>
      <button className="btn btn-secondary" onClick={calendar}>
        <Icon name="calendar" />
        Save sample event
      </button>
      <button className="btn btn-primary" onClick={keepQuestion}>
        <Icon name="message" />
        Keep my question
      </button>
    </>
  );
}

export function useOpenTable() {
  const { openModal } = useOverlay();
  return useCallback(() => {
    // 본문 textarea와 footer 버튼이 같은 ref를 본다
    const field: FieldRef = { current: null };
    openModal({
      title: "A seat at the monthly table",
      body: <TableBody field={field} />,
      footer: <TableFooter field={field} />,
    });
  }, [openModal]);
}
