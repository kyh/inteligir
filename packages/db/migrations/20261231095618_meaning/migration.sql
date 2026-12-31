CREATE EXTENSION IF NOT EXISTS vector;--> statement-breakpoint
CREATE TABLE "meaning" (
	"problem" text,
	"running_until" timestamp with time zone,
	"user_id" text PRIMARY KEY
);
--> statement-breakpoint
ALTER TABLE "meaning" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "note_passage" (
	"embedding" halfvec(1536) NOT NULL,
	"path" text,
	"position" integer,
	"text" text NOT NULL,
	"user_id" text,
	CONSTRAINT "note_passage_pkey" PRIMARY KEY("user_id","path","position")
);
--> statement-breakpoint
ALTER TABLE "note_passage" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "note_reading" (
	"hash" text NOT NULL,
	"path" text,
	"user_id" text,
	CONSTRAINT "note_reading_pkey" PRIMARY KEY("user_id","path")
);
--> statement-breakpoint
ALTER TABLE "note_reading" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "meaning" ADD CONSTRAINT "meaning_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "note_passage" ADD CONSTRAINT "note_passage_user_id_path_note_reading_user_id_path_fkey" FOREIGN KEY ("user_id","path") REFERENCES "note_reading"("user_id","path") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "note_reading" ADD CONSTRAINT "note_reading_user_id_meaning_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "meaning"("user_id") ON DELETE CASCADE;