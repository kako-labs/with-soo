"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";

const pixelsPerCard = 118;
const dragThreshold = 7;
const snapAllowance = 17;

type Drag = { pointer: number; x: number; y: number; position: number; moved: boolean };

export function useDeckMotion(count: number) {
  const last = Math.max(0, count - 1);
  const surface = useRef<HTMLDivElement>(null);
  const animation = useRef<number | null>(null);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const current = useRef(0);
  const [position, setPosition] = useState(0);
  const [selected, setSelected] = useState(0);

  const update = useCallback((value: number) => {
    current.current = Math.max(0, Math.min(last, value));
    setPosition(current.current);
  }, [last]);

  const stop = useCallback(() => {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
  }, []);

  const settleTo = useCallback((index: number) => {
    stop();
    const target = Math.max(0, Math.min(last, index));
    const origin = current.current;
    setSelected(target);
    if (origin === target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      update(target);
      return;
    }

    const started = performance.now();
    const duration = 225;
    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - started) / duration);
      const blend = 1 - (1 - elapsed) ** 3;
      update(origin + (target - origin) * blend);
      animation.current = elapsed < 1 ? requestAnimationFrame(tick) : null;
    };
    animation.current = requestAnimationFrame(tick);
  }, [last, stop, update]);

  useEffect(() => stop, [stop]);

  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    let lastWheel = -Infinity;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const next = Math.round(current.current) + Math.sign(event.deltaY);
      if (next < 0 || next > last) return;
      event.preventDefault();
      const now = performance.now();
      if (now - lastWheel < 250 || drag.current?.moved) return;
      lastWheel = now;
      settleTo(next);
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [last, settleTo]);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    stop();
    drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, position: current.current, moved: false };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current;
    if (!gesture || gesture.pointer !== event.pointerId) return;
    const deltaY = event.clientY - gesture.y;
    if (!gesture.moved) {
      if (Math.abs(deltaY) < dragThreshold || Math.abs(deltaY) < Math.abs(event.clientX - gesture.x)) return;
      gesture.moved = true;
      event.currentTarget.dataset.dragging = "true";
      event.currentTarget.setPointerCapture(gesture.pointer);
    }
    update(gesture.position + deltaY / pixelsPerCard);
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>, canceled = false) {
    const gesture = drag.current;
    if (!gesture || gesture.pointer !== event.pointerId) return;
    drag.current = null;
    if (!gesture.moved) {
      if (current.current !== selected) settleTo(selected);
      return;
    }

    delete event.currentTarget.dataset.dragging;
    suppressClick.current = true;
    const delta = event.clientY - gesture.y;
    const projected = gesture.position + (delta + Math.sign(delta) * snapAllowance) / pixelsPerCard;
    settleTo(Math.round(canceled ? gesture.position : projected));
  }

  return {
    surface,
    position,
    selected,
    navigation: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (event: PointerEvent<HTMLDivElement>) => finishDrag(event),
      onPointerCancel: (event: PointerEvent<HTMLDivElement>) => finishDrag(event, true),
      onLostPointerCapture: (event: PointerEvent<HTMLDivElement>) => {
        // Touch starts with implicit capture on the image. Its release bubbles during the handoff.
        if (event.target === event.currentTarget) finishDrag(event, true);
      },
      onPointerLeave: (event: PointerEvent<HTMLDivElement>) => { if (!drag.current?.moved) finishDrag(event, true); },
      onClickCapture: (event: MouseEvent<HTMLDivElement>) => {
        if (!suppressClick.current || event.detail === 0) return;
        suppressClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      },
      onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget) return;
        const directions: Record<string, number> = {
          ArrowDown: selected + 1, ArrowUp: selected - 1,
          PageDown: selected + 1, PageUp: selected - 1, Home: 0, End: last,
        };
        if (directions[event.key] === undefined) return;
        event.preventDefault();
        settleTo(directions[event.key]);
      },
    },
  };
}
