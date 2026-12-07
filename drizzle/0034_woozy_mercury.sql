CREATE TABLE `budget_placement` (
	`id` varchar(36) NOT NULL,
	`document_id` varchar(12) NOT NULL,
	`farm_id` varchar(36),
	`chick_batch_id` varchar(36) NOT NULL,
	`farm_code` varchar(150) NOT NULL,
	`farm_name` varchar(150) NOT NULL,
	`batch_number` varchar(100) NOT NULL DEFAULT '',
	`date_set` date NOT NULL,
	`volume` int NOT NULL,
	`grand_total` decimal(14,2) NOT NULL DEFAULT 0,
	`per_bird` decimal(14,4) NOT NULL DEFAULT 0,
	`content_hash` varchar(64) NOT NULL,
	`snapshot` json NOT NULL,
	`status` varchar(20) NOT NULL DEFAULT 'pending',
	`approved_at` timestamp,
	`approved_by` varchar(36),
	`voided_at` timestamp,
	`created_by` varchar(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `budget_placement_id` PRIMARY KEY(`id`),
	CONSTRAINT `budget_placement_document_id_unique` UNIQUE(`document_id`),
	CONSTRAINT `budget_placement_batch_unique` UNIQUE(`chick_batch_id`)
);
--> statement-breakpoint
ALTER TABLE `budget_placement` ADD CONSTRAINT `budget_placement_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `budget_placement` ADD CONSTRAINT `budget_placement_chick_batch_id_chick_batch_id_fk` FOREIGN KEY (`chick_batch_id`) REFERENCES `chick_batch`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `budget_placement_farm_created_idx` ON `budget_placement` (`farm_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `budget_placement_status_idx` ON `budget_placement` (`status`);--> statement-breakpoint
CREATE INDEX `budget_placement_created_idx` ON `budget_placement` (`created_at`);