"use client";

// SOO 관리자 화면 · Challenges (11/27). 사용자: “챌린지를 등록하는 화면도 있어야 할 거 같아. UI 비슷하게 해서 잘 만들어줘”.
// 목록(공개 중·예약·임시 저장) → 새로 만들기/고치기 편집기. 편집기 오른쪽에는 팬 앱 Today 카드 모양 미리보기.
// 저장은 DB(studio_challenges). 처음 도전 3개(mock)는 목록에만 보이고 고치지 않는다.
// 아직 안 한 것: 새로 만든 도전을 팬 앱 Today에 띄우기(팬 앱은 아직 mock 도전을 읽음).
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { prepareImage, uploadImage } from "@/components/compose/prepareImage";
import { deleteStudioChallenge, loadStudioChallenges, saveStudioChallenge } from "@/server/actions";
import { overviewSample as S } from "@/lib/mock/studio";
import type { ChallengeStatus, StudioChallenge } from "@/lib/types";
import { inboxFocus, useNow } from "./useStudioQueue";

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
const TIMES = ["5 minutes", "10 minutes", "20 minutes", "30 minutes"];
const STATUS_LABEL: Record<ChallengeStatus, string> = { live: "Live", scheduled: "Scheduled", draft: "Draft" };

type Filter = "all" | ChallengeStatus;
type Draft = Omit<StudioChallenge, "updatedAt" | "builtIn" | "id"> & { id?: string };

const EMPTY: Draft = {
  title: "",
  short: "",
  category: "In the kitchen",
  cover: "",
  time: "20 minutes",
  description: "",
  tiny: "",
  full: "",
  ingredients: [],
  steps: [""],
  status: "draft",
  startsOn: "",
};

const fmtDate = (d: string) => (d ? new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "");

/* eslint-disable @next/next/no-img-element -- 시안과 같은 <img> */
export function StudioChallenges() {
  const [list, setList] = useState<StudioChallenge[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<Draft | null>(null);

  useEffect(() => {
    loadStudioChallenges()
      .then(setList)
      .catch(() => setList([]));
  }, []);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: 0, live: 0, scheduled: 0, draft: 0 };
    for (const x of list ?? []) {
      c.all++;
      c[x.status]++;
    }
    return c;
  }, [list]);
  const shown = (list ?? []).filter((c) => filter === "all" || c.status === filter);

  if (editing) {
    return (
      <ChallengeEditor
        initial={editing}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          setList((l) => [saved, ...(l ?? []).filter((x) => x.id !== saved.id)]);
          setEditing(null);
          setFilter("all");
        }}
        onDeleted={(id) => {
          setList((l) => (l ?? []).filter((x) => x.id !== id));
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

      <div className="inbox-tabs ch-filter" role="tablist" aria-label="Status">
        {(["all", "live", "scheduled", "draft"] as Filter[]).map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}>
            {f === "all" ? "All" : STATUS_LABEL[f]} <span>{list ? counts[f] : "–"}</span>
          </button>
        ))}
      </div>

      <div className="ch-grid">
        <button className="ch-card ch-card-new" onClick={() => setEditing({ ...EMPTY, steps: [""] })}>
          <span>
            <Icon name="plus" />
          </span>
          <strong>New challenge</strong>
          <small>A little thing from your day</small>
        </button>
        {shown.map((c) => {
          const photos = c.builtIn ? S.challenges[c.id]?.photos : undefined;
          const inner = (
            <>
              <div className="ch-cover">
                {c.cover ? <img src={c.cover} alt="" /> : <span className="ch-cover-empty"><Icon name="camera" /></span>}
                <span className={`ch-status ${c.status}`}>
                  {c.status === "scheduled" && c.startsOn ? `Starts ${fmtDate(c.startsOn)}` : STATUS_LABEL[c.status]}
                </span>
              </div>
              <div className="ch-card-body">
                <small>{c.category}</small>
                <strong>{c.short || c.title || "Untitled"}</strong>
                <span>
                  {photos !== undefined ? (
                    <>
                      <b>{photos.toLocaleString("en-US")}</b> photos
                    </>
                  ) : c.status === "live" ? (
                    "Just started"
                  ) : (
                    c.time
                  )}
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
  onClose,
  onSaved,
  onDeleted,
}: {
  initial: Draft;
  onClose: () => void;
  onSaved: (c: StudioChallenge) => void;
  onDeleted: (id: string) => void;
}) {
  const { toast } = useOverlay();
  const now = useNow();
  const [d, setD] = useState<Draft>(initial);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [customCat, setCustomCat] = useState(false);
  const [when, setWhen] = useState<"now" | "later">(initial.status === "scheduled" ? "later" : "now");
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const today = now ? new Date(now).toISOString().slice(0, 10) : "";
  const ready = !!(d.cover && d.title.trim() && d.short.trim());

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      set("cover", await uploadImage(await prepareImage(file)));
    } catch (e) {
      toast(e instanceof Error ? e.message : "The photo could not be added.");
    } finally {
      setUploading(false);
    }
  };

  const save = async (status: ChallengeStatus) => {
    if (status !== "draft" && !ready) {
      toast("Add a photo, a title and a short name first.");
      return;
    }
    if (status === "scheduled" && !d.startsOn) {
      toast("Pick a start date.");
      return;
    }
    setSaving(true);
    try {
      const saved = await saveStudioChallenge({
        ...d,
        status,
        ingredients: d.ingredients.filter((i) => i.name.trim()).map((i) => ({ name: i.name, link: i.link || "" })),
        steps: d.steps.map((s) => s.trim()).filter(Boolean),
      });
      toast(status === "live" ? "Your challenge is live." : status === "scheduled" ? `Scheduled for ${fmtDate(saved.startsOn)}.` : "Saved as a draft.");
      onSaved(saved);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!d.id) return onClose();
    await deleteStudioChallenge(d.id);
    toast("Challenge removed.");
    onDeleted(d.id);
  };

  const steps = d.steps.length ? d.steps : [""];

  return (
    <div className="ch-editor">
      <header className="ch-editor-head">
        <button className="moment-close" onClick={onClose} aria-label="Back to challenges">
          ←
        </button>
        <h1>{d.id ? "Edit challenge" : "New challenge"}</h1>
        {d.id ? <span className={`ch-status ${d.status}`}>{STATUS_LABEL[d.status]}</span> : null}
      </header>

      <div className="ch-editor-body">
        <div className="ch-form">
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
            <div className="ch-field">
              <span>How long</span>
              <div className="ch-pills">
                {TIMES.map((t) => (
                  <button key={t} aria-pressed={d.time === t} onClick={() => set("time", t)}>
                    {t.replace(" minutes", " min")}
                  </button>
                ))}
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

          {/* 3. 참여 방법 */}
          <section className="ch-section">
            <h2>
              <span>3</span> Two ways to join
            </h2>
            <div className="ch-ways">
              <label className="ch-way">
                <span>
                  <Icon name="leaf" /> Small start
                </span>
                <input className="form-field" value={d.tiny} maxLength={200} placeholder="Use what you have. A small version counts." onChange={(e) => set("tiny", e.target.value)} />
              </label>
              <label className="ch-way">
                <span>
                  <Icon name="heart" /> Like Soo
                </span>
                <input className="form-field" value={d.full} maxLength={200} placeholder="Try it the way I did, then add your touch." onChange={(e) => set("full", e.target.value)} />
              </label>
            </div>
          </section>

          {/* 4. 준비물 */}
          <section className="ch-section">
            <h2>
              <span>4</span> What you need <small>optional</small>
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

          {/* 5. 순서 */}
          <section className="ch-section">
            <h2>
              <span>5</span> Steps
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

          {/* 6. 공개 */}
          <section className="ch-section ch-publish">
            <h2>
              <span>6</span> When fans see it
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
            <div className="ch-actions">
              {d.id ? (
                <button className="text-button ch-delete" onClick={remove} disabled={saving}>
                  Delete
                </button>
              ) : null}
              <button className="btn btn-secondary" onClick={() => save("draft")} disabled={saving}>
                Save draft
              </button>
              <button className="btn btn-primary" onClick={() => save(when === "now" ? "live" : "scheduled")} disabled={saving || uploading}>
                <Icon name={when === "now" ? "heart" : "calendar"} />
                {when === "now" ? "Publish" : "Schedule"}
              </button>
            </div>
            {!ready ? <p className="ch-need">A photo, a title and a short name are needed to publish.</p> : null}
          </section>
        </div>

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
                <span>
                  <Icon name="clock" /> {d.time}
                </span>
                <span>{d.category}</span>
              </div>
              {d.tiny || d.full ? (
                <div className="ch-p-ways">
                  {d.tiny ? (
                    <div>
                      <b>Small start</b>
                      <span>{d.tiny}</span>
                    </div>
                  ) : null}
                  {d.full ? (
                    <div>
                      <b>Like Soo</b>
                      <span>{d.full}</span>
                    </div>
                  ) : null}
                </div>
              ) : null}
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
