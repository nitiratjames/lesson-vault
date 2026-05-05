CREATE TABLE `outdated_flags` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`note_slug` text NOT NULL,
	`source_id` integer NOT NULL,
	`source_update_id` integer,
	`severity` text DEFAULT 'info' NOT NULL,
	`summary` text NOT NULL,
	`suggested_change` text,
	`status` text DEFAULT 'open' NOT NULL,
	`created_at` integer NOT NULL,
	`resolved_at` integer,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`source_update_id`) REFERENCES `source_updates`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `outdated_flags_status_idx` ON `outdated_flags` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `outdated_flags_note_idx` ON `outdated_flags` (`note_slug`);--> statement-breakpoint
CREATE TABLE `source_updates` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`source_id` integer NOT NULL,
	`external_id` text NOT NULL,
	`version` text,
	`title` text NOT NULL,
	`body` text,
	`url` text,
	`published_at` integer,
	`fetched_at` integer NOT NULL,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `source_updates_source_idx` ON `source_updates` (`source_id`,`published_at`);--> statement-breakpoint
CREATE INDEX `source_updates_external_idx` ON `source_updates` (`source_id`,`external_id`);--> statement-breakpoint
CREATE TABLE `sources` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`type` text NOT NULL,
	`identifier` text NOT NULL,
	`etag` text,
	`last_modified_header` text,
	`last_checked_at` integer,
	`last_published_at` integer,
	`failure_count` integer DEFAULT 0 NOT NULL,
	`last_error` text
);
--> statement-breakpoint
CREATE INDEX `sources_unique_idx` ON `sources` (`type`,`identifier`);