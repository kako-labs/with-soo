"use server";

// Server functions the screens call. Each one checks who is calling (auth.ts) — server
// functions can be POSTed from outside the app — then delegates to the read/write modules.
import { z } from "zod";
import { currentUser, getViewer, requireCreator, type Viewer } from "@/server/auth";
import { cancelDemoSubscription, isMember } from "@/server/membership";
import { getPaymentProvider } from "@/server/payments/stripe";
import { limit } from "@/server/rate-limit";
import { channelFor, creatorQueueFor, loadStateFor, studioChallengesFor, studioStatsFor } from "@/server/reads";
import * as writes from "@/server/writes";
import { channels } from "@/lib/mock/chat";
import type { ChatMessage, PreviewState, StudioChallenge, StudioRecord, StudioStats, Submission } from "@/lib/types";

const channelId = z.string().refine((id) => channels.some((c) => c.id === id), "Unknown channel");

/** Every write counts against one per-user budget: 30 per minute. */
async function writer(who: Promise<Viewer>): Promise<Viewer> {
  const viewer = await who;
  await limit(`write:${viewer.id}`, 30, 60);
  return viewer;
}

/** Lounge is for Circle members only (11/25). */
async function requireMember() {
  const viewer = await currentUser();
  if (!(await isMember(viewer.id))) throw new Error("Circle members only");
  return viewer;
}

/** Whether this request is signed in (used by the client before retrying after a failure). */
export async function sessionStatus(): Promise<{ signedIn: boolean }> {
  return { signedIn: !!(await getViewer()) };
}

/** Everything the fan screens need, loaded once when the app opens. Null when signed out (not an error). */
export async function loadState(): Promise<PreviewState | null> {
  const viewer = await getViewer();
  return viewer ? loadStateFor(viewer) : null;
}

export async function loadCreatorQueue(): Promise<{ records: StudioRecord[]; replies: Record<string, string> }> {
  return creatorQueueFor(await requireCreator());
}

export async function loadStudioStats(): Promise<StudioStats> {
  return studioStatsFor(await requireCreator());
}

export async function loadStudioChallenges(): Promise<StudioChallenge[]> {
  return studioChallengesFor(await requireCreator());
}

export async function loadChannel(channel: string): Promise<ChatMessage[]> {
  const id = channelId.parse(channel);
  return channelFor(await requireMember(), id);
}

export async function toggleLike(postId: string): Promise<boolean> {
  return writes.toggleLike(await writer(currentUser()), postId);
}

export async function castVote(optionId: string): Promise<void> {
  return writes.castVote(await writer(currentUser()), optionId);
}

/** Joining goes to checkout; membership turns on only when the provider's webhook confirms it. */
export async function joinCircle(): Promise<{ redirect: string | null }> {
  const viewer = await currentUser();
  if (await isMember(viewer.id)) return { redirect: null };
  await limit(`checkout:${viewer.id}`, 5, 600);
  return { redirect: await getPaymentProvider().createCheckout(viewer, "circle-monthly") };
}

/** Demo memberships end at once; paid ones are managed in the provider's billing portal. */
export async function leaveCircle(): Promise<{ redirect: string | null }> {
  const viewer = await currentUser();
  if (await cancelDemoSubscription(viewer.id)) return { redirect: null };
  if (!(await isMember(viewer.id))) return { redirect: null };
  return { redirect: await getPaymentProvider().createPortal(viewer.id) };
}

export async function addAttempt(input: z.input<typeof writes.attemptInput>): Promise<Submission> {
  return writes.addAttempt(await writer(currentUser()), input);
}

/** recordId is "local:<attemptId>" as returned by loadCreatorQueue. */
export async function sendReply(recordId: string, text: string): Promise<void> {
  return writes.sendReply(await writer(requireCreator()), recordId, text);
}

export async function saveStudioChallenge(input: z.input<typeof writes.challengeInput>): Promise<StudioChallenge> {
  return writes.saveStudioChallenge(await writer(requireCreator()), input);
}

export async function deleteStudioChallenge(id: string): Promise<void> {
  return writes.deleteStudioChallenge(await writer(requireCreator()), id);
}

export async function toggleMessageHeart(messageId: string): Promise<boolean> {
  return writes.toggleMessageHeart(await writer(currentUser()), messageId);
}

export async function sendMessage(input: z.input<typeof writes.messageInput>): Promise<ChatMessage> {
  channelId.parse(input.channel);
  return writes.sendMessage(await writer(currentUser()), input);
}
