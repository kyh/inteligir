CREATE TABLE `account` (
	`access_token` text,
	`access_token_expires_at` integer,
	`account_id` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`id` text PRIMARY KEY,
	`id_token` text,
	`password` text,
	`provider_id` text NOT NULL,
	`refresh_token` text,
	`refresh_token_expires_at` integer,
	`scope` text,
	`updated_at` integer NOT NULL,
	`user_id` text NOT NULL,
	CONSTRAINT `fk_account_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `oauth_access_token` (
	`authorization_code_id` text,
	`client_id` text NOT NULL,
	`confirmation` text,
	`created_at` integer,
	`expires_at` integer,
	`id` text PRIMARY KEY,
	`reference_id` text,
	`refresh_id` text,
	`requested_user_info_claims` text,
	`resources` text,
	`revoked` integer,
	`scopes` text NOT NULL,
	`session_id` text,
	`token` text UNIQUE,
	`user_id` text,
	CONSTRAINT `fk_oauth_access_token_client_id_oauth_client_client_id_fk` FOREIGN KEY (`client_id`) REFERENCES `oauth_client`(`client_id`) ON DELETE CASCADE,
	CONSTRAINT `fk_oauth_access_token_refresh_id_oauth_refresh_token_id_fk` FOREIGN KEY (`refresh_id`) REFERENCES `oauth_refresh_token`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_oauth_access_token_session_id_session_id_fk` FOREIGN KEY (`session_id`) REFERENCES `session`(`id`) ON DELETE SET NULL,
	CONSTRAINT `fk_oauth_access_token_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `oauth_client` (
	`application_type` text,
	`backchannel_logout_session_required` integer,
	`backchannel_logout_uri` text,
	`client_credentials_scopes` text DEFAULT '[]',
	`client_discovery_id` text,
	`client_id` text NOT NULL UNIQUE,
	`client_secret` text,
	`contacts` text,
	`created_at` integer,
	`disabled` integer DEFAULT false,
	`dpop_bound_access_tokens` integer DEFAULT false,
	`enable_end_session` integer,
	`grant_types` text,
	`icon` text,
	`id` text PRIMARY KEY,
	`jwks` text,
	`jwks_uri` text,
	`metadata` text,
	`name` text,
	`policy` text,
	`post_logout_redirect_uris` text,
	`redirect_uris` text NOT NULL,
	`reference_id` text,
	`require_pkce` integer,
	`response_types` text,
	`scopes` text,
	`skip_consent` integer,
	`software_id` text,
	`software_statement` text,
	`software_version` text,
	`subject_type` text,
	`token_endpoint_auth_method` text,
	`tos` text,
	`updated_at` integer,
	`uri` text,
	`user_id` text,
	CONSTRAINT `fk_oauth_client_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `oauth_client_assertion` (
	`expires_at` integer NOT NULL,
	`id` text PRIMARY KEY
);
--> statement-breakpoint
CREATE TABLE `oauth_client_resource` (
	`client_id` text NOT NULL,
	`created_at` integer,
	`id` text PRIMARY KEY,
	`metadata` text,
	`resource_id` text NOT NULL,
	CONSTRAINT `fk_oauth_client_resource_client_id_oauth_client_client_id_fk` FOREIGN KEY (`client_id`) REFERENCES `oauth_client`(`client_id`) ON DELETE CASCADE,
	CONSTRAINT `fk_oauth_client_resource_resource_id_oauth_resource_identifier_fk` FOREIGN KEY (`resource_id`) REFERENCES `oauth_resource`(`identifier`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `oauth_consent` (
	`client_id` text NOT NULL,
	`created_at` integer,
	`id` text PRIMARY KEY,
	`reference_id` text,
	`requested_user_info_claims` text,
	`resources` text,
	`scopes` text NOT NULL,
	`updated_at` integer,
	`user_id` text,
	CONSTRAINT `fk_oauth_consent_client_id_oauth_client_client_id_fk` FOREIGN KEY (`client_id`) REFERENCES `oauth_client`(`client_id`) ON DELETE CASCADE,
	CONSTRAINT `fk_oauth_consent_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `oauth_refresh_token` (
	`auth_time` integer,
	`authorization_code_id` text,
	`client_id` text NOT NULL,
	`confirmation` text,
	`created_at` integer,
	`expires_at` integer,
	`id` text PRIMARY KEY,
	`reference_id` text,
	`requested_user_info_claims` text,
	`resources` text,
	`revoked` integer,
	`rotated_at` integer,
	`rotation_replay_expires_at` integer,
	`rotation_replay_response` text,
	`scopes` text NOT NULL,
	`session_id` text,
	`token` text NOT NULL UNIQUE,
	`user_id` text NOT NULL,
	CONSTRAINT `fk_oauth_refresh_token_client_id_oauth_client_client_id_fk` FOREIGN KEY (`client_id`) REFERENCES `oauth_client`(`client_id`) ON DELETE CASCADE,
	CONSTRAINT `fk_oauth_refresh_token_session_id_session_id_fk` FOREIGN KEY (`session_id`) REFERENCES `session`(`id`) ON DELETE SET NULL,
	CONSTRAINT `fk_oauth_refresh_token_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `oauth_resource` (
	`access_token_ttl` integer,
	`allowed_scopes` text,
	`created_at` integer,
	`custom_claims` text,
	`disabled` integer DEFAULT false,
	`dpop_bound_access_tokens_required` integer DEFAULT false,
	`id` text PRIMARY KEY,
	`identifier` text NOT NULL UNIQUE,
	`metadata` text,
	`name` text NOT NULL,
	`policy_version` integer DEFAULT 1,
	`refresh_token_ttl` integer,
	`signing_algorithm` text,
	`signing_key_id` text,
	`updated_at` integer
);
--> statement-breakpoint
CREATE TABLE `rate_limit` (
	`count` integer NOT NULL,
	`id` text PRIMARY KEY,
	`key` text NOT NULL UNIQUE,
	`last_request` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `session` (
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`expires_at` integer NOT NULL,
	`id` text PRIMARY KEY,
	`ip_address` text,
	`token` text NOT NULL UNIQUE,
	`updated_at` integer NOT NULL,
	`user_agent` text,
	`user_id` text NOT NULL,
	CONSTRAINT `fk_session_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `user` (
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`email` text NOT NULL UNIQUE,
	`email_verified` integer DEFAULT false NOT NULL,
	`id` text PRIMARY KEY,
	`image` text,
	`name` text NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `verification` (
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`expires_at` integer NOT NULL,
	`id` text PRIMARY KEY,
	`identifier` text NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `access_key` (
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`hash` text NOT NULL UNIQUE,
	`id` text PRIMARY KEY,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`used_at` integer,
	`user_id` text NOT NULL,
	CONSTRAINT `fk_access_key_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `bookmark_run` (
	`due_at` integer NOT NULL,
	`running_until` integer,
	`user_id` text PRIMARY KEY,
	CONSTRAINT `fk_bookmark_run_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `site` (
	`only` integer PRIMARY KEY DEFAULT true,
	`secret` text NOT NULL,
	CONSTRAINT "site_only_check" CHECK("only" = 1)
);
--> statement-breakpoint
CREATE INDEX `account_userId_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE INDEX `oauth_access_token_clientId_idx` ON `oauth_access_token` (`client_id`);--> statement-breakpoint
CREATE INDEX `oauth_access_token_sessionId_idx` ON `oauth_access_token` (`session_id`);--> statement-breakpoint
CREATE INDEX `oauth_access_token_userId_idx` ON `oauth_access_token` (`user_id`);--> statement-breakpoint
CREATE INDEX `oauth_access_token_authorizationCodeId_idx` ON `oauth_access_token` (`authorization_code_id`);--> statement-breakpoint
CREATE INDEX `oauth_access_token_refreshId_idx` ON `oauth_access_token` (`refresh_id`);--> statement-breakpoint
CREATE INDEX `oauth_client_userId_idx` ON `oauth_client` (`user_id`);--> statement-breakpoint
CREATE INDEX `oauth_client_resource_resourceId_idx` ON `oauth_client_resource` (`resource_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `oauth_client_resource_client_resource_uidx` ON `oauth_client_resource` (`client_id`,`resource_id`);--> statement-breakpoint
CREATE INDEX `oauth_consent_clientId_idx` ON `oauth_consent` (`client_id`);--> statement-breakpoint
CREATE INDEX `oauth_consent_userId_idx` ON `oauth_consent` (`user_id`);--> statement-breakpoint
CREATE INDEX `oauth_refresh_token_clientId_idx` ON `oauth_refresh_token` (`client_id`);--> statement-breakpoint
CREATE INDEX `oauth_refresh_token_sessionId_idx` ON `oauth_refresh_token` (`session_id`);--> statement-breakpoint
CREATE INDEX `oauth_refresh_token_userId_idx` ON `oauth_refresh_token` (`user_id`);--> statement-breakpoint
CREATE INDEX `oauth_refresh_token_authorizationCodeId_idx` ON `oauth_refresh_token` (`authorization_code_id`);--> statement-breakpoint
CREATE INDEX `session_userId_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);--> statement-breakpoint
CREATE INDEX `access_key_user_idx` ON `access_key` (`user_id`);--> statement-breakpoint
CREATE INDEX `bookmark_run_due_idx` ON `bookmark_run` (`due_at`);