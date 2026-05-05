CREATE TABLE `flashcards` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`note_slug` text NOT NULL,
	`question` text NOT NULL,
	`answer` text NOT NULL,
	`source` text DEFAULT 'manual' NOT NULL,
	`state` text NOT NULL,
	`due_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`suspended` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE INDEX `flashcards_due_idx` ON `flashcards` (`due_at`);--> statement-breakpoint
CREATE INDEX `flashcards_slug_idx` ON `flashcards` (`note_slug`);