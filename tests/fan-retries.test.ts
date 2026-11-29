import { beforeEach, expect, it } from "vitest";
import { getCompose, prepareSubmission, resetCompose, setCompose, setDraft } from "@/components/compose/store";
import { DraftRequest } from "@/lib/draft-request";

beforeEach(() => resetCompose());

it("reopens an unconfirmed photo without reuploading or changing its submission identity", async () => {
  const file = new File(["garden photo"], "mint.jpg", { type: "image/jpeg" });
  setCompose({ challengeId: "garden", media: { name: file.name, file, url: "blob:mint", type: file.type } });
  setDraft({ note: "Mint leaves", privacy: "community", request: true });
  let uploads = 0;
  const upload = async () => `/api/uploads/mint-${++uploads}.jpg`;
  const first = await prepareSubmission(true, upload);
  // Opening the modal updates its own step/preview state and copies the draft.
  setCompose({ ready: false, step: 2, draft: { ...getCompose().draft } });
  const retry = await prepareSubmission(true, upload);
  expect(retry).toEqual(first);
  expect(first.image).toBe("/api/uploads/mint-1.jpg");
  expect(uploads).toBe(1);
  expect(first.requestId).toMatch(/^[a-f\d-]{36}$/);
  setDraft({ privacy: "private" });
  const edited = await prepareSubmission(true, upload);
  expect(edited.requestId).not.toBe(first.requestId);
  expect(edited.image).toBe(first.image);
  expect(uploads).toBe(1);
});

it("allows a new identical photo after the previous save was confirmed", async () => {
  const media = { url: "/assets/table.jpg", name: "Table", type: "image/jpeg", sample: true };
  setCompose({ media });
  const saved = await prepareSubmission(false);
  resetCompose();
  setCompose({ media });
  const second = await prepareSubmission(false);
  expect(second.requestId).not.toBe(saved.requestId);
});

it("replays the same message, including its attachment, until the draft changes or is confirmed", () => {
  const request = new DraftRequest();
  const body = { channel: "lounge", text: "Mint leaves", image: "/api/uploads/mint.jpg" };
  const first = request.identify(body);
  expect(request.identify({ ...body })).toEqual(first);
  const edited = request.identify({ ...body, text: "Fresh mint" });
  expect(edited.requestId).not.toBe(first.requestId);
  const detached = request.identify({ ...body, text: "Fresh mint", image: undefined });
  expect(detached.requestId).not.toBe(edited.requestId);
  request.clear();
  expect(request.identify({ ...body, text: "Fresh mint", image: undefined }).requestId).not.toBe(detached.requestId);
});
