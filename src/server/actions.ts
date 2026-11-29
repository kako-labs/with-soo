"use server";

// Server functions the screens call. Each one checks who is calling (auth.ts) — server
// functions can be POSTed from outside the app — then delegates to the read/write modules.
import { z } from "zod";
import { currentUser, requireCreator } from "@/server/auth";
import { isMember } from "@/server/membership";
import { channelFor, creatorQueueFor, loadStateFor, studioChallengesFor, studioStatsFor } from "@/server/reads";
import { channels } from "@/lib/mock/chat";
import type { ChatMessage, PreviewState, StudioChallenge, StudioRecord, StudioStats, Submission } from "@/lib/types";

const channelId = z.string().refine((id) => channels.some((c) => c.id === id), "Unknown channel");

/** Lounge is for Circle members only (11/25). */
async function requireMember() {
  const viewer = await currentUser();
  if (!(await isMember(viewer.id))) throw new Error("Circle members only");
  return viewer;
}

/** Everything the fan screens need, loaded once when the app opens. */
export async function loadState(): Promise<PreviewState> {
  return loadStateFor(await currentUser());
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

const notPorted = (): never => {
  throw new Error("Not available yet");
};

/* Writes are ported to the new schema in the next step of the infra plan. */
export async function toggleLike(_postId: string): Promise<boolean> { return notPorted(); }
export async function castVote(_optionId: string): Promise<void> { return notPorted(); }
export async function joinCircle(): Promise<{ redirect: string | null }> { return notPorted(); }
export async function leaveCircle(): Promise<{ redirect: string | null }> { return notPorted(); }
export async function addAttempt(_input: unknown): Promise<Submission> { return notPorted(); }
export async function sendReply(_recordId: string, _text: string): Promise<void> { return notPorted(); }
export async function saveStudioChallenge(_input: unknown): Promise<StudioChallenge> { return notPorted(); }
export async function deleteStudioChallenge(_id: string): Promise<void> { return notPorted(); }
export async function toggleMessageHeart(_messageId: string): Promise<boolean> { return notPorted(); }
export async function sendMessage(_input: unknown): Promise<ChatMessage> { return notPorted(); }
