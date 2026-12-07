CREATE TABLE `trucker` (
	`id` varchar(36) NOT NULL,
	`name` varchar(150) NOT NULL,
	`contact_person` varchar(120) NOT NULL DEFAULT '',
	`phone` varchar(80) NOT NULL DEFAULT '',
	`address` varchar(255) NOT NULL DEFAULT '',
	`notes` varchar(500) NOT NULL DEFAULT '',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trucker_id` PRIMARY KEY(`id`),
	CONSTRAINT `trucker_name_unique` UNIQUE(`name`)
);
