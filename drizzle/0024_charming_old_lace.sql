CREATE TABLE `feed_order_log` (
	`id` varchar(36) NOT NULL,
	`order_id` varchar(36) NOT NULL,
	`action` varchar(20) NOT NULL,
	`changes` json NOT NULL,
	`changed_by` varchar(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `feed_order_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `feed_order_log_order_idx` ON `feed_order_log` (`order_id`,`created_at`);