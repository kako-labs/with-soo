import { LatestRead } from "@/lib/latest-read";

export function createStudioResource<T>(load: () => Promise<T>) {
  const reads = new LatestRead();
  const listeners = new Set<() => void>();
  const initial = { data: null as T | null, pending: false, error: false };
  let snapshot = initial;
  let pathname: string | null = null;
  const connections = new Map<EventTarget, number>();

  function publish(next: typeof initial) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  function refresh() {
    publish({ ...snapshot, pending: true, error: false });
    return reads.run(load,
      (data) => publish({ data, pending: false, error: false }),
      () => publish({ ...snapshot, pending: false, error: true }),
    );
  }

  function refreshOnFocus() {
    void refresh();
  }

  function connect(target: EventTarget, path: string | null) {
    const attached = connections.get(target) ?? 0;
    if (!attached) target.addEventListener("focus", refreshOnFocus);
    connections.set(target, attached + 1);
    if (!attached || pathname !== path || !snapshot.pending) void refresh();
    pathname = path;

    return () => {
      const remaining = (connections.get(target) ?? 1) - 1;
      if (remaining) connections.set(target, remaining);
      else {
        connections.delete(target);
        target.removeEventListener("focus", refreshOnFocus);
      }
    };
  }

  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => initial,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    connect,
    refresh,
    update(apply: (data: T | null) => T | null) {
      reads.invalidate();
      publish({ ...snapshot, data: apply(snapshot.data), pending: false });
    },
  };
}
