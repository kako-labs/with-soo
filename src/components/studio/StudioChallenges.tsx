"use client";

// SOO 관리자 화면 · Challenges (11/27). 사용자: “챌린지를 등록하는 화면도 있어야 할 거 같아. UI 비슷하게 해서 잘 만들어줘”.
// 목록(공개 중·예약·임시 저장) → 새로 만들기/고치기 편집기. 편집기 오른쪽에는 팬 앱 Today 카드 모양 미리보기.
// 11/27 사용자: 「Two ways to join」·「How long」 “둘 다 빼줘” → 칸 없음(DB 열은 빈 값으로 둔다).
// 저장은 DB(studio_challenges). 처음 도전 3개(mock)는 목록에만 보이고 고치지 않는다.
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { prepareImage, uploadImage } from "@/components/compose/prepareImage";
import { deleteStudioChallenge, saveStudioChallenge } from "@/server/actions";
import { guarded } from "@/lib/session-guard";
import { isCalendarDate, isChallengeAvailable, koreanDate } from "@/lib/challenge-catalog";
import { usePreview } from "@/lib/preview-state";
import type { ChallengeStatus, StudioChallenge } from "@/lib/types";
import { StudioRefresh } from "./StudioRefresh";
import { StudioChallengeRequest } from "./studio-challenge-request";
import { inboxFocus, useNow, useStudioChallenges, useStudioStats } from "./useStudioQueue";

/** 분야 추천 — 여기서 고르거나 직접 적는다 */
const CATEGORIES = [
  "In the kitchen",
  "A little outside",
  "Just for you",
  "Around the home",
  "Moving my body",
  "Making something",
  "With someone I love",
  "At work",
  "Winding down",
];
const STATUS_LABEL: Record<ChallengeStatus, string> = { live: "Live", scheduled: "Scheduled", draft: "Draft" };

type Filter = "all" | ChallengeStatus;
type Draft = Omit<StudioChallenge, "updatedAt" | "builtIn" | "id"> & { id?: string };

const EMPTY: Draft = {
  title: "",
  short: "",
  category: "In the kitchen",
  cover: "",
  time: "",
  description: "",
  tiny: "",
  full: "",
  ingredients: [],
  steps: [""],
  status: "draft",
  startsOn: "",
};

const fmtDate = (d: string) => isCalendarDate(d) ? new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) : "";

/* eslint-disable @next/next/no-img-element -- 시안과 같은 <img> */
export function StudioChallenges() {
  const catalog = useStudioChallenges();
  const stats = useStudioStats();
  const { refresh: refreshFan } = usePreview();
  const now = useNow(catalog.data);
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<Draft | null>(null);

  const list = useMemo(() => catalog.data?.map((challenge) => ({
    challenge,
    status: isChallengeAvailable(challenge, new Date(now)) ? "live" as const : challenge.status,
  })), [catalog.data, now]);

  const refreshList = () => { void catalog.refresh(); void stats.refresh(); };

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: 0, live: 0, scheduled: 0, draft: 0 };
    for (const x of list ?? []) {
      c.all++;
      c[x.status]++;
    }
    return c;
  }, [list]);
  const shown = (list ?? []).filter(({ status }) => filter === "all" || status === filter);

  if (editing) {
    return (
      <ChallengeEditor
        initial={editing}
        now={now}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          catalog.update((current) => current && [saved, ...current.filter((c) => c.id !== saved.id)]);
          void catalog.refresh();
          void refreshFan();
          setEditing(null);
          setFilter("all");
        }}
        onDeleted={(id) => {
          catalog.update((current) => current?.filter((c) => c.id !== id) ?? null);
          void catalog.refresh();
          void refreshFan();
          setEditing(null);
        }}
      />
    );
  }

  return (
    <div className="ch-page">
      <header className="ch-head">
        <div>
          <h1>
            Little things <em>to try.</em>
          </h1>
          <p>{list ? `${counts.live} live · ${counts.scheduled} scheduled · ${counts.draft} drafts` : " "}</p>
        </div>
        <button className="btn btn-primary ch-new" onClick={() => setEditing({ ...EMPTY, steps: [""] })}>
          <Icon name="plus" />
          New challenge
        </button>
      </header>

      <StudioRefresh
        refresh={refreshList}
        pending={catalog.pending || stats.pending}
        error={catalog.error ? "Couldn’t load challenges." : stats.error ? "Couldn’t load photo counts." : ""}
      />
      {!list && !catalog.error ? <p className="studio-list-notice" role="status">Loading challenges…</p> : null}

      <div className="inbox-tabs ch-filter" role="tablist" aria-label="Status">
        {(["all", "live", "scheduled", "draft"] as Filter[]).map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}>
            {f === "all" ? "All" : STATUS_LABEL[f]} <span>{list ? counts[f] : "–"}</span>
          </button>
        ))}
      </div>

      {list && !shown.length && !catalog.error && !catalog.pending ? (
        <p className="studio-list-notice">No {filter === "draft" ? "drafts" : filter === "all" ? "challenges" : `${filter} challenges`} yet.</p>
      ) : null}
      <div className="ch-grid">
        <button className="ch-card ch-card-new" onClick={() => setEditing({ ...EMPTY, steps: [""] })}>
          <span>
            <Icon name="plus" />
          </span>
          <strong>New challenge</strong>
          <small>A little thing from your day</small>
        </button>
        {shown.map(({ challenge: c, status }) => {
          const photos = stats.data && Object.hasOwn(stats.data.photosByChallenge, c.id) ? stats.data.photosByChallenge[c.id] : 0;
          const inner = (
            <>
              <div className="ch-cover">
                {c.cover ? <img src={c.cover} alt="" /> : <span className="ch-cover-empty"><Icon name="camera" /></span>}
                <span className={`ch-status ${status}`}>
                  {status === "scheduled" && c.startsOn ? `Starts ${fmtDate(c.startsOn)}` : STATUS_LABEL[status]}
                </span>
              </div>
              <div className="ch-card-body">
                <small>{c.category}</small>
                <strong>{c.short || c.title || "Untitled"}</strong>
                <span>
                  <b>{stats.data ? photos.toLocaleString("en-US") : "—"}</b> {photos === 1 ? "photo" : "photos"}
                </span>
              </div>
            </>
          );
          return c.builtIn ? (
            <Link
              key={c.id}
              className="ch-card"
              href="/studio/inbox"
              onClick={() => Object.assign(inboxFocus, { tab: "waiting", challenge: c.id })}
              title="See photos for this challenge"
            >
              {inner}
            </Link>
          ) : (
            <button key={c.id} className="ch-card" onClick={() => setEditing({ ...c })}>
              {inner}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ChallengeEditor({
  initial,
  now,
  onClose,
  onSaved,
  onDeleted,
}: {
  initial: Draft;
  now: number;
  onClose: () => void;
  onSaved: (c: StudioChallenge) => void;
  onDeleted: (id: string) => void;
}) {
  const { toast } = useOverlay();
  const [d, setD] = useState<Draft>(initial);
  const [request] = useState(() => new StudioChallengeRequest());
  const [persisted, setPersisted] = useState<Draft>(initial);
  type Operation = ChallengeStatus | "delete" | "upload";
  const [operation, setOperation] = useState<Operation | null>(null);
  const active = useRef<Operation | null>(null);
  const busy = operation !== null;
  const uploading = operation === "upload";
  const [customCat, setCustomCat] = useState(false);
  const [when, setWhen] = useState<"now" | "later">(() =>
    initial.status === "scheduled" && initial.startsOn > koreanDate() ? "later" : "now");
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const today = now ? koreanDate(now) : "";
  const visibleStatus = isChallengeAvailable(persisted, new Date(now)) ? "live" : persisted.status;
  const ready = !!(d.cover && d.title.trim() && d.short.trim());

  const run = async (kind: Operation, action: () => Promise<void>, fallback: string) => {
    if (active.current) return;
    active.current = kind;
    setOperation(kind);
    try {
      await action();
    } catch (error) {
      toast(kind === "upload" && error instanceof Error ? error.message : fallback);
    } finally {
      active.current = null;
      setOperation(null);
    }
  };

  const pickPhoto = (file?: File) => {
    if (file) void run("upload", async () => {
      set("cover", await uploadImage(await prepareImage(file)));
    }, "The photo could not be added. Please try again.");
  };

  const save = (status: ChallengeStatus) => {
    if (status !== "draft" && !ready) {
      toast("Add a photo, a title and a short name first.");
      return;
    }
    if (status === "scheduled" && (!isCalendarDate(d.startsOn) || d.startsOn < koreanDate())) {
      toast("Choose today or a future date in Korea.");
      return;
    }
    void run(status, async () => {
      const saved = await request.save({
        ...d,
        status,
        startsOn: status === "live" ? "" : d.startsOn,
        ingredients: d.ingredients.filter((i) => i.name.trim()).map((i) => ({ name: i.name, link: i.link || "" })),
        steps: d.steps.map((s) => s.trim()).filter(Boolean),
      }, (input) => guarded(() => saveStudioChallenge(input)), (recovered) => {
        setPersisted(recovered);
        set("id", recovered.id);
      });
      toast(isChallengeAvailable(saved) ? "Your challenge is live." : saved.status === "scheduled" ? `Scheduled for ${fmtDate(saved.startsOn)}.` : "Saved as a draft.");
      onSaved(saved);
    }, "The challenge could not be saved. Please try again.");
  };

  const remove = () => {
    const id = d.id;
    if (!id) return;
    void run("delete", async () => {
      await guarded(() => deleteStudioChallenge(id));
      toast("Challenge removed.");
      onDeleted(id);
    }, "The challenge could not be removed. Please try again.");
  };

  const steps = d.steps.length ? d.steps : [""];

  return (
    <div className="ch-editor">
      <header className="ch-editor-head">
        <button className="moment-close" onClick={onClose} disabled={busy} aria-label="Back to challenges">
          ←
        </button>
        <h1>{d.id ? "Edit challenge" : "New challenge"}</h1>
        {d.id ? <span className={`ch-status ${visibleStatus}`}>{STATUS_LABEL[visibleStatus]}</span> : null}
      </header>

      <div className="ch-editor-body">
        <fieldset className="ch-form" disabled={busy} aria-label="Challenge settings">
          {/* 1. 사진 */}
          <section className="ch-section">
            <h2>
              <span>1</span> Photo
            </h2>
            <button
              className={`ch-drop${d.cover ? " has" : ""}`}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                pickPhoto(e.dataTransfer.files[0]);
              }}
            >
              {d.cover ? <img src={d.cover} alt="Challenge photo" /> : null}
              <span className="ch-drop-label">
                <Icon name={uploading ? "clock" : "camera"} />
                {uploading ? "Adding…" : d.cover ? "Change photo" : "Add a photo from your day"}
              </span>
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pickPhoto(e.target.files?.[0])} />
          </section>

          {/* 2. 기본 */}
          <section className="ch-section">
            <h2>
              <span>2</span> The little thing
            </h2>
            <label className="ch-field">
              <span>Title</span>
              <input className="form-field ch-title-input" value={d.title} maxLength={120} placeholder="A little comfort. Made together." onChange={(e) => set("title", e.target.value)} />
            </label>
            <label className="ch-field">
              <span>Short name</span>
              <input className="form-field" value={d.short} maxLength={80} placeholder="Your kind of comfort bowl" onChange={(e) => set("short", e.target.value)} />
            </label>
            <div className="ch-field">
              <span>Where it happens</span>
              <div className="ch-pills">
                {[...CATEGORIES, ...(d.category && !CATEGORIES.includes(d.category) ? [d.category] : [])].map((c) => (
                  <button key={c} aria-pressed={!customCat && d.category === c} onClick={() => {
                    setCustomCat(false);
                    set("category", c);
                  }}>
                    {c}
                  </button>
                ))}
                {customCat ? (
                  <input
                    className="form-field ch-cat-input"
                    autoFocus
                    maxLength={40}
                    placeholder="e.g. On the way to work"
                    value={d.category}
                    onChange={(e) => set("category", e.target.value)}
                    onBlur={() => {
                      if (!d.category.trim()) set("category", CATEGORIES[0]);
                      setCustomCat(false);
                    }}
                    onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                    aria-label="Your own place"
                  />
                ) : (
                  <button className="ch-cat-add" onClick={() => {
                    setCustomCat(true);
                    set("category", "");
                  }}>
                    <Icon name="plus" /> Your own
                  </button>
                )}
              </div>
            </div>
            <label className="ch-field">
              <span>Your story</span>
              <textarea
                className="form-field"
                value={d.description}
                maxLength={600}
                placeholder="Today I’m making… Make it your way, and share a little of your day."
                onChange={(e) => set("description", e.target.value)}
              />
            </label>
          </section>

          {/* 3. 준비물 */}
          <section className="ch-section">
            <h2>
              <span>3</span> What you need <small>optional</small>
            </h2>
            {d.ingredients.map((ing, i) => (
              <div className="ch-row-input ch-ing" key={i}>
                <input
                  className="form-field"
                  value={ing.name}
                  maxLength={100}
                  placeholder="Cooked rice"
                  aria-label={`Item ${i + 1}`}
                  onChange={(e) => set("ingredients", d.ingredients.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                />
                <input
                  className="form-field ch-link"
                  value={ing.link ?? ""}
                  maxLength={500}
                  placeholder="Shop link (optional)"
                  aria-label={`Shop link for item ${i + 1}`}
                  onChange={(e) => set("ingredients", d.ingredients.map((x, j) => (j === i ? { ...x, link: e.target.value } : x)))}
                />
                <button className="ch-x" aria-label="Remove item" onClick={() => set("ingredients", d.ingredients.filter((_, j) => j !== i))}>
                  <Icon name="close" />
                </button>
              </div>
            ))}
            <button className="ch-add" onClick={() => set("ingredients", [...d.ingredients, { name: "" }])}>
              <Icon name="plus" /> Add an item
            </button>
          </section>

          {/* 4. 순서 */}
          <section className="ch-section">
            <h2>
              <span>4</span> Steps
            </h2>
            {steps.map((st, i) => (
              <div className="ch-row-input ch-step" key={i}>
                <b>{i + 1}</b>
                <input
                  className="form-field"
                  value={st}
                  maxLength={300}
                  placeholder={i === 0 ? "Get your things ready." : "Then…"}
                  aria-label={`Step ${i + 1}`}
                  onChange={(e) => set("steps", steps.map((x, j) => (j === i ? e.target.value : x)))}
                />
                {steps.length > 1 ? (
                  <button className="ch-x" aria-label="Remove step" onClick={() => set("steps", steps.filter((_, j) => j !== i))}>
                    <Icon name="close" />
                  </button>
                ) : null}
              </div>
            ))}
            {steps.length < 12 ? (
              <button className="ch-add" onClick={() => set("steps", [...steps, ""])}>
                <Icon name="plus" /> Add a step
              </button>
            ) : null}
          </section>

          {/* 5. 공개 */}
          <section className="ch-section ch-publish">
            <h2>
              <span>5</span> When fans see it
            </h2>
            <div className="ch-pills">
              <button aria-pressed={when === "now"} onClick={() => setWhen("now")}>
                Now
              </button>
              <button aria-pressed={when === "later"} onClick={() => setWhen("later")}>
                <Icon name="calendar" /> On a date
              </button>
              {when === "later" ? (
                <input type="date" className="form-field ch-date" min={today} value={d.startsOn} onChange={(e) => set("startsOn", e.target.value)} aria-label="Start date" />
              ) : null}
            </div>
            {when === "later" ? <p className="ch-timezone">Scheduled challenges go live at midnight in Korea (Asia/Seoul).</p> : null}
            <div className="ch-actions">
              {d.id ? (
                <button className="text-button ch-delete" onClick={remove}>
                  {operation === "delete" ? "Deleting…" : "Delete"}
                </button>
              ) : null}
              <button className="btn btn-secondary" onClick={() => save("draft")}>
                {operation === "draft" ? "Saving…" : "Save draft"}
              </button>
              <button className="btn btn-primary" onClick={() => save(when === "now" ? "live" : "scheduled")}>
                <Icon name={when === "now" ? "heart" : "calendar"} />
                {operation === "live" ? "Publishing…" : operation === "scheduled" ? "Scheduling…" : when === "now" ? "Publish" : "Schedule"}
              </button>
            </div>
            {!ready ? <p className="ch-need">A photo, a title and a short name are needed to publish.</p> : null}
          </section>
        </fieldset>

        {/* 팬이 보는 모습 (팬 앱 Today 카드 모양) */}
        <aside className="ch-preview" aria-label="Preview">
          <span className="ch-preview-label">What fans will see</span>
          <div className="ch-phone">
            <div className="ch-p-cover">
              {d.cover ? <img src={d.cover} alt="" /> : <span className="ch-cover-empty"><Icon name="camera" /></span>}
              <span className="ch-p-eyebrow">IT STARTED AT SOO’S TABLE</span>
              <div className="ch-p-title">
                <span className="soo-avatar studio-avatar" aria-hidden="true" />
                <strong>{d.title || "Your challenge title"}</strong>
              </div>
            </div>
            <div className="ch-p-body">
              <span className="ch-p-kicker">A CHALLENGE WE COULD TRY TOGETHER</span>
              <h3>{(d.short || "A short name").replace(/\.?$/, ".")}</h3>
              <p>{d.description || "A few words from you about this little thing."}</p>
              <div className="ch-p-meta">
                <span>{d.category}</span>
              </div>
              <div className="ch-p-buttons">
                <span>How to make it</span>
                <span className="primary">
                  <Icon name="camera" /> Share my photo
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
