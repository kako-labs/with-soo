CREATE TABLE "studio_challenges" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"short" text NOT NULL,
	"category" text DEFAULT 'kitchen' NOT NULL,
	"cover" text DEFAULT '' NOT NULL,
	"time" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"tiny" text DEFAULT '' NOT NULL,
	"full" text DEFAULT '' NOT NULL,
	"ingredients" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"steps" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"starts_on" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
