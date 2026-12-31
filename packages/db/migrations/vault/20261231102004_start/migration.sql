CREATE TABLE `bookmark` (
	`attempts` integer DEFAULT 0 NOT NULL,
	`bookmarked_at` integer,
	`external_id` text NOT NULL,
	`position` integer PRIMARY KEY AUTOINCREMENT,
	`post` text,
	`saved_at` integer,
	`source` text NOT NULL,
	`url` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `connection` (
	`account` text,
	`checked_at` integer,
	`problem` text,
	`sealed` text NOT NULL,
	`source` text PRIMARY KEY
);
--> statement-breakpoint
CREATE TABLE `vault` (
	`only` integer PRIMARY KEY DEFAULT true,
	`revision` integer NOT NULL,
	CONSTRAINT "vault_only_check" CHECK("only" = 1)
);
--> statement-breakpoint
CREATE TABLE `vault_file` (
	`path` text PRIMARY KEY,
	`name` text NOT NULL,
	`hash` text,
	`revision` integer NOT NULL,
	`bytes` integer NOT NULL,
	`modified_at` integer NOT NULL,
	`text` text,
	`folded` text,
	`data` blob,
	CONSTRAINT "vault_file_content_check" CHECK(("text" is not null) + ("data" is not null) = ("hash" is not null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bookmark_source_idx` ON `bookmark` (`source`,`external_id`);--> statement-breakpoint
CREATE INDEX `bookmark_waiting_idx` ON `bookmark` (`attempts`,`position`) WHERE "bookmark"."saved_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX `vault_file_revision_idx` ON `vault_file` (`revision`);--> statement-breakpoint
CREATE UNIQUE INDEX `vault_file_name_idx` ON `vault_file` (`name`) WHERE "vault_file"."hash" is not null;