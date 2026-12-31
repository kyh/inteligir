CREATE TABLE `meaning` (
	`only` integer PRIMARY KEY DEFAULT true,
	`problem` text,
	`running_until` integer,
	CONSTRAINT "meaning_only_check" CHECK("only" = 1)
);
--> statement-breakpoint
CREATE TABLE `note_passage` (
	`path` text NOT NULL,
	`position` integer NOT NULL,
	`embedding` F32_BLOB(1536) NOT NULL,
	`text` text NOT NULL,
	CONSTRAINT `note_passage_pk` PRIMARY KEY(`path`, `position`)
);
--> statement-breakpoint
CREATE TABLE `note_reading` (
	`path` text PRIMARY KEY,
	`hash` text NOT NULL,
	`middle` F32_BLOB(1536)
);
