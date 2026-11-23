"use client";

// 시안 mobile-compose.js 의 3단계 올리기 화면(사진 → 이야기 → 공개 범위)과 app.js saveMoment.
// 시안은 데스크톱에서도 같은 화면(withSooMobile.open)을 쓴다. 차이는 CSS 미디어쿼리뿐.

import { useEffect, useRef, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Flower, Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/Overlay";
import { useOpenMembership } from "@/components/circle/useOpenMembership";
import { usePreview } from "@/lib/preview-state";
import { challenges } from "@/lib/mock/challenges";
import type { Submission } from "@/lib/types";
import {
  composeAdvance, emptyDraft, focusTitle, getCompose, revokeMedia, setCompose, setDraft, snapReview,
  STATUS_KEEP, useCompose, type ComposeStep, type SelectedMedia,
} from "./store";
import { prepareImage } from "./prepareImage";

/** 시안 composeCameraIcon (스프라이트가 아닌 인라인 SVG) */
export function CameraIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 6 9.5 3h5L16 6h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="12.5" r="4" />
    </svg>
  );
}

const STEPS: { n: ComposeStep; label: string }[] = [
  { n: 1, label: "Photo" },
  { n: 2, label: "Your story" },
  { n: 3, label: "Sharing" },
];

const isVideo = (m: SelectedMedia | null) => !!m?.type.startsWith("video");

function selectedFileText(m: SelectedMedia | null) {
  if (!m) return "";
  if (m.sample) return "Sample photo · just exploring";
  if (m.source === "camera") return "Camera photo ready";
  if (isVideo(m)) return "Video selected · only its details remain after reload";
  return "Photo selected";
}

function mediaLoaded(sel: SelectedMedia) {
  if (getCompose().media !== sel) return;
  setCompose({ ready: true, error: "" });
  snapReview();
}

function mediaFailed(sel: SelectedMedia) {
  if (getCompose().media !== sel) return;
  setCompose({
    ready: false,
    mediaError: true,
    error: "This photo could not be opened. Choose a JPG, PNG or WebP photo, or try taking another one.",
  });
}

/** 새 사진/영상을 미리보기로 (시안 composePreview) */
function showMedia(media: SelectedMedia) {
  setCompose({ media, ready: isVideo(media), mediaError: false, error: "", captureStatus: STATUS_KEEP });
  snapReview();
}

function MiniReview() {
  const s = useCompose();
  if (!s.media) return <div className="compose-mini-review" />;
  return (
    <div className="compose-mini-review">
      {isVideo(s.media) ? (
        <span className="compose-video-chip"><Icon name="play" /></span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- blob/data URL 미리보기
        <img alt="Your chosen photo" src={s.media.url} />
      )}
      <span>
        <strong>{s.review.title || "Your little moment"}</strong>
        <small>{s.review.note || "A little moment, worth keeping."}</small>
      </span>
    </div>
  );
}

export function ComposeBody({ pathName }: { pathName: string }) {
  const s = useCompose();
  const { state } = usePreview();
  const openMembership = useOpenMembership();
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const c = challenges[s.challengeId] ?? challenges.comfort;
  const prior = state.submissions.filter((x) => x.challenge === s.challengeId);
  const available = state.circle && !state.submissions.some((x) => x.request);
  const { draft, media } = s;

  // 단계가 바뀌면 맨 위로 (시안 modal.scrollTop=0)
  useEffect(() => {
    const modal = document.getElementById("modal");
    if (modal) modal.scrollTop = 0;
  }, [s.step]);

  // 파일 고르기를 취소했을 때 안내
  useEffect(() => {
    const onCancel = () =>
      setCompose({
        captureStatus: getCompose().media
          ? "No new photo chosen. Your earlier photo and words are still here."
          : "No photo chosen. Try again, or choose from your library.",
      });
    const inputs = [cameraRef.current, fileRef.current];
    inputs.forEach((i) => i?.addEventListener("cancel", onCancel));
    return () => inputs.forEach((i) => i?.removeEventListener("cancel", onCancel));
  }, []);

  function chooseMedia(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const valid = /^(image\/(jpeg|png|webp)|video\/(mp4|quicktime|webm))$/.test(file.type);
    if (!valid) {
      setCompose({ error: "Please choose a JPG, PNG, WebP, MP4, MOV, or WebM file." });
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      setCompose({ error: "Please choose a smaller moment: 30 MB or less." });
      return;
    }
    revokeMedia(getCompose().media);
    showMedia({
      name: file.name,
      type: file.type,
      url: URL.createObjectURL(file),
      file,
      source: e.target.id === "moment-camera" ? "camera" : "library",
    });
  }

  function pick(input: HTMLInputElement | null) {
    if (getCompose().busy || !input) return;
    input.value = "";
    input.click();
  }

  function remove() {
    if (getCompose().busy) return;
    revokeMedia(getCompose().media);
    if (cameraRef.current) cameraRef.current.value = "";
    if (fileRef.current) fileRef.current.value = "";
    setCompose({ media: null, ready: false, mediaError: false, step: 1, error: "" });
    snapReview();
  }

  function samplePhoto() {
    if (getCompose().busy) return;
    revokeMedia(getCompose().media);
    showMedia({ name: "A sample comfort bowl.jpg", type: "image/jpeg", url: c.cover, sample: true });
  }

  function joinFromSubmit() {
    setCompose({ returning: true });
    openMembership({ returnTo: "submit" });
  }

  return (
    <form
      id="moment-form"
      className="mobile-moment-form"
      onSubmit={(e) => {
        e.preventDefault();
        composeAdvance();
      }}
    >
      <ol className="compose-progress" aria-label="Share a moment">
        {STEPS.map(({ n, label }) => (
          <li
            key={n}
            data-compose-indicator={n}
            className={s.step === n ? "active" : undefined}
            aria-current={s.step === n ? "step" : undefined}
          >
            {label}
          </li>
        ))}
      </ol>
      <div className="compose-context">
        {c.short}
        <span>{pathName}</span>
      </div>
      <input type="hidden" id="moment-path" value={draft.path} readOnly />

      <section className="compose-panel" data-compose-panel="1" hidden={s.step !== 1}>
        <h3>Keep this little moment.</h3>
        <p>A quick photo is a lovely place to start.</p>
        <div
          className={`compose-photo${media ? " has-photo" : ""}${s.mediaError ? " media-error" : ""}`}
          id="upload-zone"
        >
          {media &&
            (isVideo(media) ? (
              <video key={media.url} className="upload-preview" src={media.url} controls playsInline muted />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- blob/data URL 미리보기
              <img
                key={media.url}
                className="upload-preview"
                alt="Your selected photo"
                src={media.url}
                onLoad={() => mediaLoaded(media)}
                onError={() => mediaFailed(media)}
              />
            ))}
          <span className="compose-camera-icon"><CameraIcon /></span>
          <strong>{media ? "Your little moment is ready." : "Your version belongs here."}</strong>
          <small>A photo or a short clip · Up to 30 MB</small>
        </div>
        <input
          ref={cameraRef}
          className="compose-file-input"
          type="file"
          id="moment-camera"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          aria-label="Take a photo with the back camera"
          onChange={chooseMedia}
        />
        <input
          ref={fileRef}
          className="compose-file-input"
          type="file"
          id="moment-file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
          aria-label="Choose a photo or video from your library"
          onChange={chooseMedia}
        />
        <div className="compose-media-buttons">
          <button type="button" className="take-photo" data-compose="camera" onClick={() => pick(cameraRef.current)}>
            <CameraIcon />
            <span>
              Take a photo<small>Or take another one</small>
            </span>
          </button>
          <button type="button" data-compose="library" onClick={() => pick(fileRef.current)}>
            <Icon name="upload" />
            <span>
              Photo library<small>Photos &amp; short clips</small>
            </span>
          </button>
        </div>
        <div className="compose-photo-tools">
          <button type="button" className="text-button" data-compose="remove" hidden={!media} onClick={remove}>
            Remove photo
          </button>
          <button type="button" className="text-button" onClick={samplePhoto}>
            Use a sample photo
          </button>
        </div>
        <p id="selected-file" className="compose-filename" aria-live="polite">
          {selectedFileText(media)}
        </p>
        <p className="compose-device-help" id="capture-status" aria-live="polite">
          {s.captureStatus}
        </p>
      </section>

      <section className="compose-panel" data-compose-panel="2" hidden={s.step !== 2}>
        <MiniReview />
        <h3>A little story to keep.</h3>
        <p>A sentence is enough. You can leave the note blank.</p>
        <label className="form-label" htmlFor="moment-title">Name this moment</label>
        <input
          className="form-field"
          id="moment-title"
          maxLength={70}
          value={draft.title}
          enterKeyHint="next"
          onChange={(e) => setDraft({ title: e.target.value })}
        />
        <label className="form-label" htmlFor="moment-note">
          What surprised you? <span>(optional)</span>
        </label>
        <textarea
          className="form-field"
          id="moment-note"
          maxLength={500}
          placeholder="The part I want to remember…"
          value={draft.note}
          onChange={(e) => setDraft({ note: e.target.value })}
        />
        <label className="form-label" htmlFor="moment-parent">Where does it belong?</label>
        <select
          className="form-field"
          id="moment-parent"
          value={prior.some((p) => p.id === draft.parentId) ? draft.parentId : ""}
          onChange={(e) => setDraft({ parentId: e.target.value })}
        >
          <option value="">A new little beginning</option>
          {prior.map((p) => (
            <option key={p.id} value={p.id}>
              Another try after: {p.title}
            </option>
          ))}
        </select>
        <small className="compose-help">
          {prior.length
            ? "Your earlier attempt stays connected."
            : "After your first attempt, you can connect another try here."}
        </small>
      </section>

      <section className="compose-panel" data-compose-panel="3" hidden={s.step !== 3}>
        <MiniReview />
        <h3>Your moment. Your choice.</h3>
        <p>Choose who sees this little part of your day.</p>
        <label className="privacy-row">
          <input
            type="radio"
            name="privacy"
            value="private"
            checked={draft.privacy !== "community"}
            onChange={() => setDraft({ privacy: "private" })}
          />
          <Icon name="lock" />
          <span>
            <strong>Just me and Soo</strong>
            <small>Your own little corner</small>
          </span>
        </label>
        <label className="privacy-row">
          <input
            type="radio"
            name="privacy"
            value="community"
            checked={draft.privacy === "community"}
            onChange={() => setDraft({ privacy: "community" })}
          />
          <Icon name="people" />
          <span>
            <strong>Share with our table</strong>
            <small>Let others see your version in the app</small>
          </span>
        </label>
        <label className="consent-row">
          <input
            type="checkbox"
            id="youtube-consent"
            checked={draft.youtube}
            onChange={(e) => setDraft({ youtube: e.target.checked })}
          />
          <span>
            Soo may feature this in a YouTube review.<small>Optional. Separate from sharing in the app.</small>
          </span>
        </label>
        <label className="consent-row">
          <input
            type="checkbox"
            id="request-reaction"
            disabled={!available}
            checked={available && draft.request}
            onChange={(e) => setDraft({ request: e.target.checked })}
          />
          <span>
            {state.circle
              ? available
                ? "Include my personal-reaction request in this preview."
                : "My sample personal-reaction request is already used."
              : "A personal reaction is a Circle benefit."}
            {!state.circle && (
              <>
                {" "}
                <button type="button" className="text-button" onClick={joinFromSubmit}>
                  Explore Circle
                </button>
              </>
            )}
          </span>
        </label>
        <div className="compose-preview-note">
          <Icon name="lock" />
          This preview saves on this device. Nothing is uploaded or sent to Soo.
        </div>
      </section>
      <p className="form-error compose-error" id="form-error" role="alert">
        {s.error}
      </p>
    </form>
  );
}

export function ComposeFooter() {
  const s = useCompose();
  const { state, update } = usePreview();
  const { openModal, closeModal, toast, setCloseBlocked } = useOverlay();

  function back() {
    const cur = getCompose();
    if (cur.busy) return;
    if (cur.step === 1) closeModal();
    else {
      setCompose({ step: (cur.step - 1) as ComposeStep, error: "" });
      snapReview();
    }
  }

  /** 시안 saveMoment */
  async function saveMoment() {
    const { draft, media, challengeId } = getCompose();
    if (!media) return;
    let image = "";
    if (media.sample) image = media.url;
    else if (media.type.startsWith("image") && media.file) image = await prepareImage(media.file);
    const submission: Submission = {
      id: "moment-" + Date.now(),
      challenge: challengeId,
      title: draft.title.trim(),
      note: draft.note.trim(),
      privacy: draft.privacy,
      youtube: draft.youtube,
      request: state.circle && draft.request && !state.submissions.some((x) => x.request),
      image,
      filename: media.name,
      path: draft.path || "soo",
      parentId: draft.parentId || "",
    };
    const ok = update((prev) => ({ ...prev, submissions: [submission, ...prev.submissions] }));
    if (!ok) {
      toast("Your browser could not save this preview. You can still explore.");
      setCompose({
        error: "This device could not save the preview. Your photo and words are still here; no moment was saved.",
      });
      return;
    }
    const priv = draft.privacy === "private";
    openModal({
      title: "A little moment, kept.",
      body: (
        <div className="success-state">
          <div className="success-flower"><Flower /></div>
          <h3>You made a little room<br />for yourself.</h3>
          <p>
            Your moment is saved in this browser’s preview. {submission.request ? "Your sample reaction request is included. " : ""}Nothing has been uploaded or sent to Soo.
          </p>
          <div className="meta-chips" style={{ justifyContent: "center" }}>
            <span className="meta-chip">
              <Icon name={priv ? "lock" : "people"} />
              {priv ? "Just me and Soo" : "Shared with the table"}
            </span>
            {draft.youtube ? <span className="meta-chip">Video-review permission selected</span> : null}
          </div>
        </div>
      ),
      footer: <SuccessFooter />,
    });
    revokeMedia(media);
    setCompose({ draft: emptyDraft(), media: null, ready: false, mediaError: false, returning: false });
  }

  async function save() {
    const cur = getCompose();
    if (cur.busy) return;
    if (!cur.ready) {
      setCompose({ step: 1 });
      snapReview();
      return;
    }
    if (!cur.draft.title.trim()) {
      setCompose({ step: 2 });
      snapReview();
      focusTitle();
      return;
    }
    // 두 번 저장 막기 + 저장 중에는 창을 닫지 못하게
    setCompose({ busy: true });
    setCloseBlocked(true);
    try {
      await saveMoment();
    } catch {
      setCompose({ error: "This photo could not be saved. Your draft is still here. Try a different photo." });
    } finally {
      setCompose({ busy: false });
      setCloseBlocked(false);
    }
  }

  return (
    <>
      <button className="btn btn-secondary" data-compose="back" disabled={s.busy} onClick={back}>
        {s.step === 1 ? "Not now" : "Back"}
      </button>
      <button
        className="btn btn-primary"
        data-compose="next"
        hidden={s.step === 3}
        disabled={s.step === 1 && !s.ready}
        onClick={composeAdvance}
      >
        {s.step === 1 ? "Use this photo" : "Choose sharing"}
      </button>
      <button
        className="btn btn-primary"
        data-compose="save"
        hidden={s.step !== 3}
        disabled={!s.ready || s.busy}
        aria-busy={s.busy || undefined}
        onClick={save}
      >
        {s.busy ? (
          "Saving your moment…"
        ) : (
          <>
            <Icon name="heart" />
            Save my moment
          </>
        )}
      </button>
    </>
  );
}

function SuccessFooter() {
  const { closeModal } = useOverlay();
  const router = useRouter();
  return (
    <>
      <button className="text-button" onClick={closeModal}>Stay a little longer</button>
      <button
        className="btn btn-primary"
        onClick={() => {
          closeModal();
          router.push("/me");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      >
        <Icon name="book" />
        See my story
      </button>
    </>
  );
}
