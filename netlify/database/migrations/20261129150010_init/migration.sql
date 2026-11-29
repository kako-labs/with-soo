CREATE TABLE "attempts" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"challenge_id" text NOT NULL,
	"parent_id" text,
	"title" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"headline" text,
	"twist" text,
	"visibility" text DEFAULT 'private' NOT NULL,
	"youtube_consent" boolean DEFAULT false NOT NULL,
	"sent_to_creator" boolean DEFAULT false NOT NULL,
	"path" text DEFAULT 'soo' NOT NULL,
	"image_key" text,
	"image_url" text DEFAULT '' NOT NULL,
	"image_ratio" real,
	"filename" text DEFAULT '' NOT NULL,
	"place" text DEFAULT '' NOT NULL,
	"seed_like_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attempts_visibility_check" CHECK ("visibility" in ('private', 'community')),
	CONSTRAINT "attempts_path_check" CHECK ("path" in ('soo', 'pantry', 'little'))
);
--> statement-breakpoint
CREATE TABLE "challenges" (
	"id" text PRIMARY KEY,
	"creator_id" text NOT NULL,
	"title" text NOT NULL,
	"short" text NOT NULL,
	"category_label" text DEFAULT 'In the kitchen' NOT NULL,
	"cover" text DEFAULT '' NOT NULL,
	"image" text DEFAULT '' NOT NULL,
	"time_label" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"tiny_label" text DEFAULT '' NOT NULL,
	"tiny_text" text DEFAULT '' NOT NULL,
	"full_label" text DEFAULT '' NOT NULL,
	"full_text" text DEFAULT '' NOT NULL,
	"ingredients" jsonb DEFAULT '[]' NOT NULL,
	"steps" jsonb DEFAULT '[]' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"starts_on" date,
	"is_starter" boolean DEFAULT false NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "challenges_status_check" CHECK ("status" in ('draft', 'scheduled', 'live'))
);
--> statement-breakpoint
CREATE TABLE "likes" (
	"user_id" text,
	"attempt_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "likes_pkey" PRIMARY KEY("user_id","attempt_id")
);
--> statement-breakpoint
CREATE TABLE "message_hearts" (
	"user_id" text,
	"message_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "message_hearts_pkey" PRIMARY KEY("user_id","message_id")
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" text PRIMARY KEY,
	"channel" text NOT NULL,
	"user_id" text NOT NULL,
	"text" text NOT NULL,
	"attempt_id" text,
	"seed_heart_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_events" (
	"id" text PRIMARY KEY,
	"type" text NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"price_cents" integer NOT NULL,
	"currency" text NOT NULL,
	"interval" text NOT NULL,
	"stripe_price_id" text
);
--> statement-breakpoint
CREATE TABLE "poll_options" (
	"poll_id" text,
	"id" text,
	"label" text NOT NULL,
	"image" text DEFAULT '' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "poll_options_pkey" PRIMARY KEY("poll_id","id")
);
--> statement-breakpoint
CREATE TABLE "polls" (
	"id" text PRIMARY KEY,
	"question" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"opens_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closes_at" timestamp with time zone,
	CONSTRAINT "polls_status_check" CHECK ("status" in ('open', 'closed'))
);
--> statement-breakpoint
CREATE TABLE "rate_hits" (
	"bucket" text,
	"window_start" timestamp with time zone,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "rate_hits_pkey" PRIMARY KEY("bucket","window_start")
);
--> statement-breakpoint
CREATE TABLE "reactions" (
	"id" text PRIMARY KEY,
	"attempt_id" text NOT NULL,
	"creator_id" text NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reactions_attempt_creator_unique" UNIQUE("attempt_id","creator_id")
);
--> statement-breakpoint
CREATE TABLE "sandboxes" (
	"id" text PRIMARY KEY,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"plan_id" text NOT NULL,
	"provider" text NOT NULL,
	"provider_customer_id" text,
	"provider_subscription_id" text UNIQUE,
	"status" text NOT NULL,
	"current_period_end" timestamp with time zone NOT NULL,
	"cancel_at_period_end" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subscriptions_provider_check" CHECK ("provider" in ('stripe', 'demo', 'extriver')),
	CONSTRAINT "subscriptions_status_check" CHECK ("status" in ('active', 'trialing', 'past_due', 'canceled', 'incomplete'))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY,
	"kind" text NOT NULL,
	"role" text DEFAULT 'fan' NOT NULL,
	"identity_id" text UNIQUE,
	"email" text,
	"name" text NOT NULL,
	"color" text DEFAULT 'olive' NOT NULL,
	"place" text DEFAULT '' NOT NULL,
	"sandbox_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_kind_check" CHECK ("kind" in ('real', 'persona', 'template', 'guest')),
	CONSTRAINT "users_role_check" CHECK ("role" in ('fan', 'creator')),
	CONSTRAINT "users_guest_sandbox_check" CHECK (("kind" = 'guest') = ("sandbox_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "votes" (
	"poll_id" text,
	"user_id" text,
	"option_id" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "votes_pkey" PRIMARY KEY("poll_id","user_id")
);
--> statement-breakpoint
CREATE INDEX "attempts_user_idx" ON "attempts" ("user_id");--> statement-breakpoint
CREATE INDEX "attempts_challenge_idx" ON "attempts" ("challenge_id");--> statement-breakpoint
CREATE INDEX "attempts_sent_idx" ON "attempts" ("sent_to_creator");--> statement-breakpoint
CREATE INDEX "attempts_image_key_idx" ON "attempts" ("image_key");--> statement-breakpoint
CREATE INDEX "likes_attempt_idx" ON "likes" ("attempt_id");--> statement-breakpoint
CREATE INDEX "messages_channel_idx" ON "messages" ("channel","created_at");--> statement-breakpoint
CREATE INDEX "subscriptions_user_idx" ON "subscriptions" ("user_id");--> statement-breakpoint
CREATE INDEX "users_sandbox_idx" ON "users" ("sandbox_id");--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_challenge_id_challenges_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id");--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "attempts"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_creator_id_users_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "likes" ADD CONSTRAINT "likes_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "likes" ADD CONSTRAINT "likes_attempt_id_attempts_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "attempts"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "message_hearts" ADD CONSTRAINT "message_hearts_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "message_hearts" ADD CONSTRAINT "message_hearts_message_id_messages_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_attempt_id_attempts_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "attempts"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "poll_options" ADD CONSTRAINT "poll_options_poll_id_polls_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "polls"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_attempt_id_attempts_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "attempts"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_creator_id_users_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_plans_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_sandbox_id_sandboxes_id_fkey" FOREIGN KEY ("sandbox_id") REFERENCES "sandboxes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_poll_id_polls_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "polls"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_option_fk" FOREIGN KEY ("poll_id","option_id") REFERENCES "poll_options"("poll_id","id") ON DELETE CASCADE;