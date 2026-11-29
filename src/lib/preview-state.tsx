"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { LatestRead } from "./latest-read";
import type { PreviewState, Submission } from "@/lib/types";
import { addAttempt, castVote, joinCircle, leaveCircle, loadState, sendReply, toggleLike } from "@/server/actions";
import { completeIdentityCallback, startIdentitySession } from "@/lib/identity-client";
import { guarded } from "@/lib/session-guard";

export const defaultPreviewState = (): PreviewState => ({
  challenges: [],
  community: [],
  circle: false,
  likes: [],
  vote: "",
  poll: null,
  viewer: null,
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

/** Pages that work without a session (no loading, no redirect). */
const PUBLIC_PATHS = ["/login"];
/** Re-read on window focus at most this often (each read wakes the database). */
const FOCUS_REFRESH_MS = 60_000;


export function PreviewStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PreviewState>(defaultPreviewState);
  const [hydrated, setHydrated] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [reads] = useState(() => new LatestRead());
  const pathname = usePathname();
  const pending = useRef(new Set<string>());

  const lastRead = useRef(0);
  const refresh = useCallback(() => reads.run(() => guarded(async () => {
    const next = await loadState();
    // Signed out: let withSessionRetry refresh an expired Identity session once, then go to /login.
    if (!next) throw new Error("Not signed in");
    return next;
  }), (next) => {
    lastRead.current = Date.now();
    setState(next);
    setHydrated(true);
    setLoadError("");
  }, () => setLoadError("Your latest information could not be loaded.")), [reads]);

  useEffect(() => {
    if (PUBLIC_PATHS.includes(pathname)) return;
    let cancelled = false;
    void (async () => {
      // Returning from Google sign-in: store the session, then reload so the server sees it.
      if (await completeIdentityCallback()) {
        window.location.replace("/");
        return;
      }
      // Schedules the automatic refresh of the 1-hour Identity token (no-op for demo visitors).
      await startIdentitySession();
      if (!cancelled) void refresh();
    })();
    const onFocus = () => {
      if (Date.now() - lastRead.current > FOCUS_REFRESH_MS) void refresh();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      reads.invalidate();
      window.removeEventListener("focus", onFocus);
    };
  }, [pathname, reads, refresh]);

  const save = useCallback(async <T,>(
    key: string, call: () => Promise<T>, apply: (prev: PreviewState, result: T) => PreviewState,
  ) => {
    if (pending.current.has(key)) return false;
    pending.current.add(key);
    try {
      const result = await guarded(call);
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
  // Joining goes through checkout and leaving through the billing portal; membership
  // changes only when the payment provider confirms it (webhook), so just follow the redirect.
  const membership = useCallback(async (call: () => Promise<{ redirect: string | null }>) => {
    if (pending.current.has("membership")) return false;
    pending.current.add("membership");
    try {
      const { redirect } = await guarded(call);
      if (redirect) {
        window.location.assign(redirect);
        // The page is leaving for checkout; keep the caller waiting instead of showing a result.
        return new Promise<boolean>(() => {});
      }
      reads.invalidate();
      await refresh();
      return true;
    } catch {
      void refresh();
      return false;
    } finally {
      pending.current.delete("membership");
    }
  }, [reads, refresh]);
  const join = useCallback(() => membership(joinCircle), [membership]);
  const leave = useCallback(() => membership(leaveCircle), [membership]);

  const addSubmission = useCallback(async (input: NewSubmission) => {
    try {
      const saved = await guarded(() => addAttempt(input));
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
