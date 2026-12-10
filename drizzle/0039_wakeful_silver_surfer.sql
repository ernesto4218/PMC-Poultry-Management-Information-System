CREATE TABLE `checklist_draft` (
	`id` varchar(36) NOT NULL,
	`photo_id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`status` enum('draft','submitted') NOT NULL DEFAULT 'draft',
	`extraction_status` varchar(20) NOT NULL,
	`data` json,
	`errors` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `checklist_draft_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `checklist_draft` ADD CONSTRAINT `checklist_draft_photo_id_photo_id_fk` FOREIGN KEY (`photo_id`) REFERENCES `photo`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `checklist_draft` ADD CONSTRAINT `checklist_draft_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `draft_photo_idx` ON `checklist_draft` (`photo_id`);--> statement-breakpoint
CREATE INDEX `draft_user_status_idx` ON `checklist_draft` (`user_id`,`status`);