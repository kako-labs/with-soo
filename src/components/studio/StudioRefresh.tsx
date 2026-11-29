"use client";

export function StudioRefresh({
  refresh, pending, error,
}: {
  refresh: () => void;
  pending: boolean;
  error: string;
}) {
  return (
    <div className="studio-refresh">
      {error ? <span role="alert">{error}</span> : null}
      <button className="text-button" onClick={refresh} disabled={pending}>
        {pending ? "Refreshing…" : error ? "Retry" : "Refresh"}
      </button>
    </div>
  );
}
