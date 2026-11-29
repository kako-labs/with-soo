"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { LatestRead } from "./latest-read";
import type { PreviewState, Submission } from "@/lib/types";
import { addAttempt, castVote, joinCircle, leaveCircle, loadState, sendReply, toggleLike } from "@/server/actions";

export const defaultPreviewState = (): PreviewState => ({
  challenges: [],
  community: [],
  circle: false,
  likes: [],
  vote: "",
  poll: null,
  submissions: [],
  creatorReplies: {},
});

export type NewSubmission = Parameters<typeof addAttempt>[0];

interface PreviewContextValue {
  state: PreviewState;
  /** 서버에서 처음 읽기 전에는 false */
  hydrated: boolean;
  loadError: string;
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

  const [loadError, setLoadError] = useState("");
  const [reads] = useState(() => new LatestRead());
  const pathname = usePathname();
  const pending = useRef(new Set<string>());

  const refresh = useCallback(() => reads.run(loadState, (next) => {
    setState(next);
    setHydrated(true);
    setLoadError("");
  }, () => setLoadError("Your latest information could not be loaded.")), [reads]);

  useEffect(() => {
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      reads.invalidate();
      window.removeEventListener("focus", refresh);
    };
  }, [pathname, reads, refresh]);

  const save = useCallback(async <T,>(
    key: string, call: () => Promise<T>, apply: (prev: PreviewState, result: T) => PreviewState,
  ) => {
    if (pending.current.has(key)) return false;
    pending.current.add(key);
    try {
      const result = await call();
      reads.invalidate();
      setState((prev) => apply(prev, result));
      void refresh();
      return true;
    } catch {
      // The server may have committed a write whose response was lost.
      void refresh();
      return false;
    } finally {
      pending.current.delete(key);
    }
  }, [reads, refresh]);

  const like = useCallback((id: string) => save("like:" + id, () => toggleLike(id), (prev, liked) => {
    const wasLiked = prev.likes.includes(id);
    return {
      ...prev,
      likes: liked ? [...prev.likes.filter((key) => key !== id), id] : prev.likes.filter((key) => key !== id),
      community: prev.community.map((p) => p.id === id
        ? { ...p, likes: Math.max(0, p.likes + Number(liked) - Number(wasLiked)) } : p),
    };
  }), [save]);

  const vote = useCallback((id: string) => save("vote", () => castVote(id), (prev) => ({ ...prev, vote: id })), [save]);
  const join = useCallback(() => save("membership", joinCircle, (prev) => ({ ...prev, circle: true })), [save]);
  const leave = useCallback(() => save("membership", leaveCircle, (prev) => ({ ...prev, circle: false })), [save]);

  const addSubmission = useCallback(async (input: NewSubmission) => {
    try {
      const saved = await addAttempt(input);
      reads.invalidate();
      setState((prev) => ({ ...prev, submissions: [saved, ...prev.submissions.filter((s) => s.id !== saved.id)] }));
      void refresh();
      return saved;
    } catch {
      void refresh();
      return null;
    }
  }, [reads, refresh]);

  const reply = useCallback((id: string, text: string) => save("reply:" + id, () => sendReply(id, text),
    (prev) => ({ ...prev, creatorReplies: { ...prev.creatorReplies, [id]: text } })), [save]);

  const value = useMemo(
    () => ({ state, hydrated, loadError, refresh, like, vote, joinCircle: join, leaveCircle: leave, addSubmission, reply }),
    [state, hydrated, loadError, refresh, like, vote, join, leave, addSubmission, reply],
  );
  return <PreviewContext.Provider value={value}>{children}</PreviewContext.Provider>;
}

export function usePreview(): PreviewContextValue {
  const ctx = useContext(PreviewContext);
  if (!ctx) throw new Error("usePreview must be used inside PreviewStateProvider");
  return ctx;
}
