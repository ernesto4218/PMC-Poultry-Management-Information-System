CREATE TABLE `farm_stock` (
	`id` varchar(36) NOT NULL,
	`farm_id` varchar(36) NOT NULL,
	`feed_product_id` varchar(36) NOT NULL,
	`on_hand` int NOT NULL DEFAULT 0,
	`min_stock` int NOT NULL DEFAULT 0,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `farm_stock_id` PRIMARY KEY(`id`),
	CONSTRAINT `farm_stock_farm_product_unique` UNIQUE(`farm_id`,`feed_product_id`)
);
--> statement-breakpoint
CREATE TABLE `farm_stock_movement` (
	`id` varchar(36) NOT NULL,
	`farm_id` varchar(36) NOT NULL,
	`movement_type` varchar(30) NOT NULL,
	`direction` varchar(3) NOT NULL,
	`feed_product_id` varchar(36) NOT NULL,
	`chick_batch_id` varchar(36),
	`qty` int NOT NULL,
	`truck_plate` varchar(50) NOT NULL DEFAULT '',
	`status` varchar(20) NOT NULL DEFAULT 'Completed',
	`remarks` varchar(500) NOT NULL DEFAULT '',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `farm_stock_movement_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `feed_order` (
	`id` varchar(36) NOT NULL,
	`order_number` varchar(20) NOT NULL,
	`supplier_id` varchar(36) NOT NULL,
	`feed_product_id` varchar(36) NOT NULL,
	`qty` int NOT NULL,
	`pull_out_date` date,
	`f_sched_date` date,
	`trucker` varchar(150) NOT NULL DEFAULT '',
	`truck_plate` varchar(50) NOT NULL DEFAULT '',
	`driver` varchar(150) NOT NULL DEFAULT '',
	`billing_trucker` boolean NOT NULL DEFAULT false,
	`feeds_labor` boolean NOT NULL DEFAULT false,
	`remarks` varchar(500) NOT NULL DEFAULT '',
	`created_by` varchar(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `feed_order_id` PRIMARY KEY(`id`),
	CONSTRAINT `feed_order_number_unique` UNIQUE(`order_number`)
);
--> statement-breakpoint
ALTER TABLE `farm_stock` ADD CONSTRAINT `farm_stock_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `farm_stock` ADD CONSTRAINT `farm_stock_feed_product_id_feed_product_id_fk` FOREIGN KEY (`feed_product_id`) REFERENCES `feed_product`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `farm_stock_movement` ADD CONSTRAINT `farm_stock_movement_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `farm_stock_movement` ADD CONSTRAINT `farm_stock_movement_feed_product_id_feed_product_id_fk` FOREIGN KEY (`feed_product_id`) REFERENCES `feed_product`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `farm_stock_movement` ADD CONSTRAINT `farm_stock_movement_chick_batch_id_chick_batch_id_fk` FOREIGN KEY (`chick_batch_id`) REFERENCES `chick_batch`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `feed_order` ADD CONSTRAINT `feed_order_supplier_id_feed_supplier_id_fk` FOREIGN KEY (`supplier_id`) REFERENCES `feed_supplier`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `feed_order` ADD CONSTRAINT `feed_order_feed_product_id_feed_product_id_fk` FOREIGN KEY (`feed_product_id`) REFERENCES `feed_product`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `farm_stock_farm_idx` ON `farm_stock` (`farm_id`);--> statement-breakpoint
CREATE INDEX `farm_stock_product_idx` ON `farm_stock` (`feed_product_id`);--> statement-breakpoint
CREATE INDEX `fsm_farm_idx` ON `farm_stock_movement` (`farm_id`);--> statement-breakpoint
CREATE INDEX `fsm_created_idx` ON `farm_stock_movement` (`created_at`);--> statement-breakpoint
CREATE INDEX `fsm_product_idx` ON `farm_stock_movement` (`feed_product_id`);--> statement-breakpoint
CREATE INDEX `fsm_type_idx` ON `farm_stock_movement` (`movement_type`);--> statement-breakpoint
CREATE INDEX `fsm_status_idx` ON `farm_stock_movement` (`status`);--> statement-breakpoint
CREATE INDEX `feed_order_supplier_idx` ON `feed_order` (`supplier_id`);--> statement-breakpoint
CREATE INDEX `feed_order_product_idx` ON `feed_order` (`feed_product_id`);--> statement-breakpoint
CREATE INDEX `feed_order_created_idx` ON `feed_order` (`created_at`);