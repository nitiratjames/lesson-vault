CREATE TABLE `ai_cache` (
	`input_hash` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`output` text NOT NULL,
	`created_at` integer NOT NULL,
	`last_hit_at` integer NOT NULL,
	`hit_count` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `ai_runs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`note_slug` text,
	`type` text NOT NULL,
	`provider` text NOT NULL,
	`model` text NOT NULL,
	`input_hash` text NOT NULL,
	`output` text NOT NULL,
	`input_tokens` integer DEFAULT 0 NOT NULL,
	`cached_input_tokens` integer DEFAULT 0 NOT NULL,
	`output_tokens` integer DEFAULT 0 NOT NULL,
	`cost_micro_usd` integer DEFAULT 0 NOT NULL,
	`cache_hit` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `ai_runs_slug_idx` ON `ai_runs` (`note_slug`);--> statement-breakpoint
CREATE INDEX `ai_runs_created_idx` ON `ai_runs` (`created_at`);