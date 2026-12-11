CREATE TABLE `farm_validator` (
	`id` varchar(36) NOT NULL,
	`farm_id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `farm_validator_id` PRIMARY KEY(`id`),
	CONSTRAINT `farm_validator_unique` UNIQUE(`farm_id`,`user_id`)
);
--> statement-breakpoint
ALTER TABLE `farm_validator` ADD CONSTRAINT `farm_validator_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `farm_validator` ADD CONSTRAINT `farm_validator_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `farm_validator_user_idx` ON `farm_validator` (`user_id`);--> statement-breakpoint
CREATE INDEX `farm_validator_farm_idx` ON `farm_validator` (`farm_id`);