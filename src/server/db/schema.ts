// DB 표 정의 (Drizzle, SQLite).
// 도전·가상 팬 사진·지도 예시 같은 "콘텐츠"는 아직 src/lib/mock 에 코드로 둔다.
// 여기에는 사람이 만드는 기록(참여·반응·좋아요·투표·구독 여부)만 둔다.
import { sql } from "drizzle-orm";
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

const timestamp = (name: string) =>
  integer(name, { mode: "timestamp_ms" }).notNull().default(sql`(cast(unixepoch('subsec') * 1000 as integer))`);

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  /** fan | creator */
  role: text("role").notNull().default("fan"),
  /** Circle(구독) 중인지. 결제가 붙으면 결제 서비스의 웹훅이 이 값을 바꾼다 */
  circle: integer("circle", { mode: "boolean" }).notNull().default(false),
  createdAt: timestamp("created_at"),
});

/** 팬이 올린 참여 기록 (사진 한 장) */
export const attempts = sqliteTable(
  "attempts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    challengeId: text("challenge_id").notNull(),
    title: text("title").notNull(),
    note: text("note").notNull().default(""),
    /** private: 나만 | community: 앱에 공개 */
    visibility: text("visibility").notNull().default("private"),
    /** 유튜브 리뷰에 소개해도 된다는 동의 */
    youtube: integer("youtube", { mode: "boolean" }).notNull().default(false),
    /** SOO에게 보내기 (Circle 회원이 체크한 것, 횟수 제한 없음) */
    request: integer("request", { mode: "boolean" }).notNull().default(false),
    imageUrl: text("image_url").notNull().default(""),
    filename: text("filename").notNull().default(""),
    path: text("path").notNull().default("soo"),
    /** 같은 도전의 이전 기록 (재도전 연결) */
    parentId: text("parent_id"),
    createdAt: timestamp("created_at"),
  },
  (t) => [index("attempts_user_idx").on(t.userId), index("attempts_request_idx").on(t.request)],
);

/**
 * SOO의 반응. attempt_id는 attempts.id 이거나, 아직 mock인 가상 팬 기록 id(예: "helen")라서
 * 외래키를 걸지 않는다.
 */
export const reactions = sqliteTable("reactions", {
  attemptId: text("attempt_id").primaryKey(),
  creatorId: text("creator_id")
    .notNull()
    .references(() => users.id),
  text: text("text").notNull(),
  createdAt: timestamp("created_at"),
});

/** 좋아요. post_id는 mock 팬 사진 id 또는 attempts.id */
export const likes = sqliteTable(
  "likes",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull(),
    createdAt: timestamp("created_at"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.postId] })],
);

/** 다음 도전 투표 (한 사람 한 표, 바꿀 수 있음) */
export const votes = sqliteTable("votes", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  optionId: text("option_id").notNull(),
  updatedAt: timestamp("updated_at"),
});

/** Circle 라운지 대화 (11/25). Circle 회원만 읽고 쓴다. challenge_id = 채널 id (lounge · 도전 id) */
export const messages = sqliteTable(
  "messages",
  {
    id: text("id").primaryKey(),
    challengeId: text("challenge_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    /** 같이 붙인 내 기록 사진 (선택) */
    imageUrl: text("image_url").notNull().default(""),
    createdAt: timestamp("created_at"),
  },
  (t) => [index("messages_challenge_idx").on(t.challengeId, t.createdAt)],
);

/** 라운지 하트. message_id는 데모 메시지 id일 수 있다. */
export const messageHearts = sqliteTable(
  "message_hearts",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    messageId: text("message_id").notNull(),
    createdAt: timestamp("created_at"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.messageId] })],
);

/**
 * SOO가 관리자 화면(/studio/challenges)에서 만든 도전 (11/27).
 * 처음 도전 3개는 아직 src/lib/mock/challenges.ts 에 있고, 여기에는 새로 만든 것만 둔다.
 * status: draft(임시 저장) | scheduled(시작일 예약) | live(공개)
 */
export const studioChallenges = sqliteTable("studio_challenges", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  short: text("short").notNull(),
  /** 분야 이름 (자유 글, 예: "In the kitchen") */
  category: text("category").notNull().default("kitchen"),
  cover: text("cover").notNull().default(""),
  time: text("time").notNull().default(""),
  description: text("description").notNull().default(""),
  tiny: text("tiny").notNull().default(""),
  full: text("full").notNull().default(""),
  /** [{ name, link? }] */
  ingredients: text("ingredients", { mode: "json" }).$type<{ name: string; link?: string }[]>().notNull().default([]),
  steps: text("steps", { mode: "json" }).$type<string[]>().notNull().default([]),
  status: text("status").notNull().default("draft"),
  /** 시작일 (YYYY-MM-DD) */
  startsOn: text("starts_on").notNull().default(""),
  createdAt: timestamp("created_at"),
  updatedAt: timestamp("updated_at"),
});

/** 로컬 데모 데이터를 이미 초기화했는지 기록한다. */
export const demoSeed = sqliteTable("demo_seed", {
  id: integer("id").primaryKey(),
});
