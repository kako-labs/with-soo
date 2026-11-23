"use client";

// 미리보기 상태(좋아요·저장·투표·내 기록·저널·Circle 등).
// 지금은 시안처럼 브라우저 localStorage에 저장한다.
// 나중에 DB로 옮길 때 이 파일의 update 함수들을 서버 액션 호출로 바꾸면 된다.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { PreviewState } from "@/lib/types";

const KEY = "with-soo-preview-v1";

export const defaultPreviewState = (): PreviewState => ({
  circle: false,
  likes: [],
  saved: [],
  vote: "",
  submissions: [],
  journal: "",
  creatorReplies: {},
  reviewDraft: [],
  reviewSelection: [],
});

function load(): PreviewState {
  try {
    return { ...defaultPreviewState(), ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return defaultPreviewState();
  }
}

interface PreviewContextValue {
  state: PreviewState;
  /** 처음 렌더(서버)에서는 false. localStorage를 읽은 뒤 true. */
  hydrated: boolean;
  /**
   * 상태를 바꾸고 저장한다. 저장에 실패하면(용량 초과 등) 바꾸지 않고 false를 돌려준다.
   */
  update: (change: (prev: PreviewState) => PreviewState) => boolean;
  reset: () => void;
}

const PreviewContext = createContext<PreviewContextValue | null>(null);

export function PreviewStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PreviewState>(defaultPreviewState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage는 브라우저에서만 읽을 수 있다
    setState(load());
    setHydrated(true);
  }, []);

  // 최신 상태를 ref로 들고 있어야 update가 저장 성공/실패를 바로(동기로) 알려줄 수 있다.
  // (setState의 updater는 나중에 실행될 수 있어서 그 안에서 결과를 정하면 늘 true가 된다)
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const loadedRef = useRef(false);
  useEffect(() => {
    loadedRef.current = hydrated;
  }, [hydrated]);

  const update = useCallback((change: (prev: PreviewState) => PreviewState) => {
    // 아직 localStorage를 읽기 전이면 먼저 읽는다 (빈 상태로 덮어쓰지 않게)
    if (!loadedRef.current) {
      stateRef.current = load();
      loadedRef.current = true;
    }
    const next = change(stateRef.current);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      return false;
    }
    stateRef.current = next;
    setState(next);
    return true;
  }, []);

  const reset = useCallback(() => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* 무시 */
    }
    stateRef.current = defaultPreviewState();
    setState(stateRef.current);
  }, []);

  const value = useMemo(() => ({ state, hydrated, update, reset }), [state, hydrated, update, reset]);
  return <PreviewContext.Provider value={value}>{children}</PreviewContext.Provider>;
}

export function usePreview(): PreviewContextValue {
  const ctx = useContext(PreviewContext);
  if (!ctx) throw new Error("usePreview must be used inside PreviewStateProvider");
  return ctx;
}
