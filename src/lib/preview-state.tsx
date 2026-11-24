"use client";

// 화면 상태(구독 여부·좋아요·투표·내 기록·SOO 반응).
// 앱이 열릴 때 서버(DB)에서 한 번 읽고, 바꿀 때는 서버 함수(src/server/actions.ts)를 부른다.
// 화면은 먼저 바뀌고(빠르게 보이게), 서버가 실패하면 서버 값으로 되돌린다.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { PreviewState, Submission } from "@/lib/types";
import { addAttempt, castVote, joinCircle, leaveCircle, loadState, sendReply, toggleLike } from "@/server/actions";

export const defaultPreviewState = (): PreviewState => ({
  circle: false,
  likes: [],
  vote: "",
  submissions: [],
  creatorReplies: {},
});

export type NewSubmission = Parameters<typeof addAttempt>[0];

interface PreviewContextValue {
  state: PreviewState;
  /** 서버에서 처음 읽기 전에는 false */
  hydrated: boolean;
  /** 서버에서 다시 읽기 (다른 화면에서 바뀐 것 반영) */
  refresh: () => Promise<void>;
  like: (postId: string) => Promise<boolean>;
  vote: (optionId: string) => Promise<boolean>;
  joinCircle: () => Promise<boolean>;
  /** 미리보기용 구독 해지 */
  leaveCircle: () => Promise<boolean>;
  /** 저장된 기록을 돌려준다. 실패하면 null */
  addSubmission: (input: NewSubmission) => Promise<Submission | null>;
  reply: (recordId: string, text: string) => Promise<boolean>;
}

const PreviewContext = createContext<PreviewContextValue | null>(null);

export function PreviewStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PreviewState>(defaultPreviewState);
  const [hydrated, setHydrated] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setState(await loadState());
    } catch (e) {
      console.error("[with soo] could not load state", e);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 처음 한 번 서버에서 읽는다
    void refresh();
  }, [refresh]);

  /** 화면을 먼저 바꾸고 서버 함수를 부른다. 실패하면 서버 값으로 되돌린다 */
  const optimistic = useCallback(
    async (change: (prev: PreviewState) => PreviewState, call: () => Promise<unknown>) => {
      setState(change);
      try {
        await call();
        return true;
      } catch (e) {
        console.error("[with soo] save failed", e);
        await refresh();
        return false;
      }
    },
    [refresh],
  );

  const like = useCallback(
    (postId: string) =>
      optimistic(
        (prev) => ({
          ...prev,
          likes: prev.likes.includes(postId) ? prev.likes.filter((x) => x !== postId) : [...prev.likes, postId],
        }),
        () => toggleLike(postId),
      ),
    [optimistic],
  );

  const vote = useCallback(
    (optionId: string) => optimistic((prev) => ({ ...prev, vote: optionId }), () => castVote(optionId)),
    [optimistic],
  );

  const join = useCallback(
    () => optimistic((prev) => ({ ...prev, circle: true }), () => joinCircle()),
    [optimistic],
  );

  const leave = useCallback(
    () => optimistic((prev) => ({ ...prev, circle: false }), () => leaveCircle()),
    [optimistic],
  );

  const addSubmission = useCallback(async (input: NewSubmission) => {
    try {
      const saved = await addAttempt(input);
      setState((prev) => ({ ...prev, submissions: [saved, ...prev.submissions] }));
      return saved;
    } catch (e) {
      console.error("[with soo] could not save moment", e);
      return null;
    }
  }, []);

  const reply = useCallback(
    (recordId: string, text: string) =>
      optimistic(
        (prev) => ({ ...prev, creatorReplies: { ...prev.creatorReplies, [recordId]: text } }),
        () => sendReply(recordId, text),
      ),
    [optimistic],
  );

  const value = useMemo(
    () => ({ state, hydrated, refresh, like, vote, joinCircle: join, leaveCircle: leave, addSubmission, reply }),
    [state, hydrated, refresh, like, vote, join, leave, addSubmission, reply],
  );
  return <PreviewContext.Provider value={value}>{children}</PreviewContext.Provider>;
}

export function usePreview(): PreviewContextValue {
  const ctx = useContext(PreviewContext);
  if (!ctx) throw new Error("usePreview must be used inside PreviewStateProvider");
  return ctx;
}
