CREATE TABLE "bookmark" (
	"attempts" integer DEFAULT 0 NOT NULL,
	"bookmarked_at" timestamp with time zone,
	"external_id" text,
	"post" jsonb,
	"position" bigint GENERATED ALWAYS AS IDENTITY (sequence name "bookmark_position_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"saved_at" timestamp with time zone,
	"source" text,
	"url" text NOT NULL,
	CONSTRAINT "bookmark_pkey" PRIMARY KEY("source","external_id")
);
--> statement-breakpoint
ALTER TABLE "bookmark" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "bookmark_run" (
	"due_at" timestamp with time zone NOT NULL,
	"only" boolean PRIMARY KEY DEFAULT true,
	"running_until" timestamp with time zone,
	CONSTRAINT "bookmark_run_only_check" CHECK ("only")
);
--> statement-breakpoint
ALTER TABLE "bookmark_run" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "connection" (
	"account" text,
	"checked_at" timestamp with time zone,
	"problem" text,
	"sealed" text NOT NULL,
	"source" text PRIMARY KEY
);
--> statement-breakpoint
ALTER TABLE "connection" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "bookmark_waiting_idx" ON "bookmark" ("attempts","position") WHERE "saved_at" is null;