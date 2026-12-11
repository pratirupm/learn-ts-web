PRAGMA foreign_keys=OFF;--> statement-breakpoint
INSERT INTO `users` (`email`, `password_hash`, `created_at`)
SELECT 'legacy@localhost', '!disabled', 0
WHERE EXISTS (SELECT 1 FROM `tasks` WHERE `user_id` IS NULL);--> statement-breakpoint
UPDATE `tasks` SET `user_id` = (SELECT `id` FROM `users` WHERE `email` = 'legacy@localhost') WHERE `user_id` IS NULL;--> statement-breakpoint
CREATE TABLE `__new_tasks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`title` text NOT NULL,
	`category` text DEFAULT '' NOT NULL,
	`done` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_tasks`("id", "user_id", "title", "category", "done", "created_at") SELECT "id", "user_id", "title", "category", "done", "created_at" FROM `tasks`;--> statement-breakpoint
DROP TABLE `tasks`;--> statement-breakpoint
ALTER TABLE `__new_tasks` RENAME TO `tasks`;--> statement-breakpoint
PRAGMA foreign_keys=ON;