CREATE TABLE `order_plan` (
	`id` varchar(36) NOT NULL,
	`plan_number` varchar(20) NOT NULL,
	`status` varchar(20) NOT NULL DEFAULT 'draft',
	`supplier_id` varchar(36),
	`truck_plate` varchar(50) NOT NULL,
	`delivery_date` date NOT NULL,
	`total_qty` int NOT NULL,
	`approved_at` timestamp,
	`received_at` timestamp,
	`created_by` varchar(36),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `order_plan_id` PRIMARY KEY(`id`),
	CONSTRAINT `order_plan_number_unique` UNIQUE(`plan_number`)
);
--> statement-breakpoint
CREATE TABLE `order_plan_item` (
	`id` varchar(36) NOT NULL,
	`plan_id` varchar(36) NOT NULL,
	`line_id` varchar(36) NOT NULL,
	`document_id` varchar(12) NOT NULL,
	`row_index` int NOT NULL,
	`farm_id` varchar(36),
	`farm_name` varchar(150) NOT NULL DEFAULT '',
	`batch_number` varchar(100) NOT NULL DEFAULT '',
	`feed_name` varchar(150) NOT NULL DEFAULT '',
	`due_date` date NOT NULL,
	`need` int NOT NULL,
	`qty` int NOT NULL,
	`priority_rank` int,
	CONSTRAINT `order_plan_item_id` PRIMARY KEY(`id`),
	CONSTRAINT `order_plan_item_plan_row_unique` UNIQUE(`plan_id`,`document_id`,`row_index`)
);
--> statement-breakpoint
CREATE TABLE `order_plan_line` (
	`id` varchar(36) NOT NULL,
	`plan_id` varchar(36) NOT NULL,
	`feed_type` varchar(40) NOT NULL,
	`qty` int NOT NULL,
	`extra` int NOT NULL DEFAULT 0,
	CONSTRAINT `order_plan_line_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `order_plan` ADD CONSTRAINT `order_plan_supplier_id_feed_supplier_id_fk` FOREIGN KEY (`supplier_id`) REFERENCES `feed_supplier`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `order_plan_item` ADD CONSTRAINT `order_plan_item_plan_id_order_plan_id_fk` FOREIGN KEY (`plan_id`) REFERENCES `order_plan`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `order_plan_item` ADD CONSTRAINT `order_plan_item_line_id_order_plan_line_id_fk` FOREIGN KEY (`line_id`) REFERENCES `order_plan_line`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `order_plan_item` ADD CONSTRAINT `order_plan_item_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `order_plan_line` ADD CONSTRAINT `order_plan_line_plan_id_order_plan_id_fk` FOREIGN KEY (`plan_id`) REFERENCES `order_plan`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `order_plan_status_idx` ON `order_plan` (`status`);--> statement-breakpoint
CREATE INDEX `order_plan_delivery_idx` ON `order_plan` (`delivery_date`);--> statement-breakpoint
CREATE INDEX `order_plan_item_ref_idx` ON `order_plan_item` (`document_id`,`row_index`);--> statement-breakpoint
CREATE INDEX `order_plan_line_plan_idx` ON `order_plan_line` (`plan_id`);