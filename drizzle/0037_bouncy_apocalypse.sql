CREATE TABLE `photo` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`file_name` varchar(100) NOT NULL,
	`original_name` varchar(255) NOT NULL DEFAULT '',
	`mime_type` varchar(50) NOT NULL,
	`size` int NOT NULL,
	`latitude` double NOT NULL,
	`longitude` double NOT NULL,
	`accuracy` double NOT NULL,
	`address` varchar(500),
	`captured_at` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `photo_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `photo` ADD CONSTRAINT `photo_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `photo_user_created_idx` ON `photo` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `photo_captured_idx` ON `photo` (`captured_at`);