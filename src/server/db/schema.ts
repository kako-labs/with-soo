// Database tables (Drizzle, Postgres on Netlify Database).
// Design: docs/superpowers/specs/2026-11-29-netlify-infra-design.md §6.
// Every row written by a demo visitor hangs off a guest user whose sandbox is deleted
// after 24h; ON DELETE CASCADE removes the rest.
import { sql } from "drizzle-orm";
import {
  boolean, check, date, foreignKey, index, integer, jsonb, pgTable, primaryKey, real, text, timestamp, unique,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const sandboxes = pgTable("sandboxes", {
  id: text("id").primaryKey(),
  createdAt: createdAt(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    /** real: signed in with Identity · persona: sample content · template: demo source · guest: demo visitor */
    kind: text("kind").$type<"real" | "persona" | "template" | "guest">().notNull(),
    role: text("role").$type<"fan" | "creator">().notNull().default("fan"),
    identityId: text("identity_id").unique(),
    email: text("email"),
    name: text("name").notNull(),
    color: text("color").$type<"pink" | "sage" | "lilac" | "olive">().notNull().default("olive"),
    place: text("place").notNull().default(""),
    sandboxId: text("sandbox_id").references(() => sandboxes.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [
    check("users_kind_check", sql`${t.kind} in ('real', 'persona', 'template', 'guest')`),
    check("users_role_check", sql`${t.role} in ('fan', 'creator')`),
    check("users_guest_sandbox_check", sql`(${t.kind} = 'guest') = (${t.sandboxId} is not null)`),
    index("users_sandbox_idx").on(t.sandboxId),
  ],
);

export interface Ingredient { name: string; link?: string }

export const challenges = pgTable(
  "challenges",
  {
    id: text("id").primaryKey(),
    creatorId: text("creator_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    short: text("short").notNull(),
    categoryLabel: text("category_label").notNull().default("In the kitchen"),
    cover: text("cover").notNull().default(""),
    /** Hero photo on Today (starter challenges show Soo); falls back to cover. */
    image: text("image").notNull().default(""),
    timeLabel: text("time_label").notNull().default(""),
    description: text("description").notNull().default(""),
    tinyLabel: text("tiny_label").notNull().default(""),
    tinyText: text("tiny_text").notNull().default(""),
    fullLabel: text("full_label").notNull().default(""),
    fullText: text("full_text").notNull().default(""),
    ingredients: jsonb("ingredients").$type<Ingredient[]>().notNull().default([]),
    steps: jsonb("steps").$type<string[]>().notNull().default([]),
    status: text("status").$type<"draft" | "scheduled" | "live">().notNull().default("draft"),
    /** Asia/Seoul calendar date (YYYY-MM-DD) */
    startsOn: date("starts_on", { mode: "string" }),
    isStarter: boolean("is_starter").notNull().default(false),
    position: integer("position").notNull().default(0),
    /** Deleted challenges stay referenced by past attempts. */
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [check("challenges_status_check", sql`${t.status} in ('draft', 'scheduled', 'live')`)],
);

export const attempts = pgTable(
  "attempts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    challengeId: text("challenge_id").notNull().references(() => challenges.id),
    parentId: text("parent_id"),
    /** Challenge short title at the time of posting. */
    title: text("title").notNull(),
    note: text("note").notNull().default(""),
    /** Optional one-line headline and "what I changed" (sample posts); fans' posts leave them null. */
    headline: text("headline"),
    twist: text("twist"),
    visibility: text("visibility").$type<"private" | "community">().notNull().default("private"),
    youtubeConsent: boolean("youtube_consent").notNull().default(false),
    sentToCreator: boolean("sent_to_creator").notNull().default(false),
    path: text("path").$type<"soo" | "pantry" | "little">().notNull().default("soo"),
    /** Netlify Blobs key for uploads; null for bundled sample photos. */
    imageKey: text("image_key"),
    imageUrl: text("image_url").notNull().default(""),
    /** Height / width of the photo, for the wall layout (null = default). */
    imageRatio: real("image_ratio"),
    filename: text("filename").notNull().default(""),
    place: text("place").notNull().default(""),
    /** Sample like count for persona photos, added to real likes. */
    seedLikeCount: integer("seed_like_count").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({ columns: [t.parentId], foreignColumns: [t.id], name: "attempts_parent_fk" }).onDelete("set null"),
    check("attempts_visibility_check", sql`${t.visibility} in ('private', 'community')`),
    check("attempts_path_check", sql`${t.path} in ('soo', 'pantry', 'little')`),
    index("attempts_user_idx").on(t.userId),
    index("attempts_challenge_idx").on(t.challengeId),
    index("attempts_sent_idx").on(t.sentToCreator),
    index("attempts_image_key_idx").on(t.imageKey),
  ],
);

/** SOO notes. One note per creator per attempt. */
export const reactions = pgTable(
  "reactions",
  {
    id: text("id").primaryKey(),
    attemptId: text("attempt_id").notNull().references(() => attempts.id, { onDelete: "cascade" }),
    creatorId: text("creator_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [unique("reactions_attempt_creator_unique").on(t.attemptId, t.creatorId)],
);

export const likes = pgTable(
  "likes",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    attemptId: text("attempt_id").notNull().references(() => attempts.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.attemptId] }), index("likes_attempt_idx").on(t.attemptId)],
);

export const polls = pgTable(
  "polls",
  {
    id: text("id").primaryKey(),
    question: text("question").notNull(),
    status: text("status").$type<"open" | "closed">().notNull().default("open"),
    opensAt: timestamp("opens_at", { withTimezone: true }).notNull().defaultNow(),
    closesAt: timestamp("closes_at", { withTimezone: true }),
  },
  (t) => [check("polls_status_check", sql`${t.status} in ('open', 'closed')`)],
);

export const pollOptions = pgTable(
  "poll_options",
  {
    pollId: text("poll_id").notNull().references(() => polls.id, { onDelete: "cascade" }),
    id: text("id").notNull(),
    label: text("label").notNull(),
    image: text("image").notNull().default(""),
    position: integer("position").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.pollId, t.id] })],
);

export const votes = pgTable(
  "votes",
  {
    pollId: text("poll_id").notNull().references(() => polls.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    optionId: text("option_id").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.pollId, t.userId] }),
    foreignKey({ columns: [t.pollId, t.optionId], foreignColumns: [pollOptions.pollId, pollOptions.id], name: "votes_option_fk" }).onDelete("cascade"),
  ],
);

/** Circle lounge messages. */
export const messages = pgTable(
  "messages",
  {
    id: text("id").primaryKey(),
    channel: text("channel").notNull(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    /** The sender's own attempt whose photo is attached. */
    attemptId: text("attempt_id").references(() => attempts.id, { onDelete: "set null" }),
    seedHeartCount: integer("seed_heart_count").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("messages_channel_idx").on(t.channel, t.createdAt)],
);

export const messageHearts = pgTable(
  "message_hearts",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    messageId: text("message_id").notNull().references(() => messages.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.messageId] })],
);

export const plans = pgTable("plans", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  priceCents: integer("price_cents").notNull(),
  currency: text("currency").notNull(),
  interval: text("interval").notNull(),
  stripePriceId: text("stripe_price_id"),
});

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    planId: text("plan_id").notNull().references(() => plans.id),
    provider: text("provider").$type<"stripe" | "demo" | "extriver">().notNull(),
    providerCustomerId: text("provider_customer_id"),
    providerSubscriptionId: text("provider_subscription_id").unique(),
    status: text("status").$type<"active" | "trialing" | "past_due" | "canceled" | "incomplete">().notNull(),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }).notNull(),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("subscriptions_provider_check", sql`${t.provider} in ('stripe', 'demo', 'extriver')`),
    check("subscriptions_status_check", sql`${t.status} in ('active', 'trialing', 'past_due', 'canceled', 'incomplete')`),
    index("subscriptions_user_idx").on(t.userId),
  ],
);

/** Processed payment webhook events (idempotency). */
export const paymentEvents = pgTable("payment_events", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

/** App-level rate limiting counters. */
export const rateHits = pgTable(
  "rate_hits",
  {
    bucket: text("bucket").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.bucket, t.windowStart] })],
);
