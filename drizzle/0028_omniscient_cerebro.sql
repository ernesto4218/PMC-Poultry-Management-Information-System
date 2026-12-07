ALTER TABLE `order_plan` ADD `billing_trucker` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `order_plan` ADD `feeds_labor` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `order_plan` ADD `date_arrival` date;--> statement-breakpoint
ALTER TABLE `order_plan` ADD `supplier_dr` varchar(80);--> statement-breakpoint
ALTER TABLE `order_plan` ADD `date_dr_recv` date;--> statement-breakpoint
ALTER TABLE `order_plan` ADD `date_frwrd_acctg` date;--> statement-breakpoint
ALTER TABLE `order_plan` ADD `sale_inv` varchar(80);--> statement-breakpoint
ALTER TABLE `order_plan` ADD `amount` decimal(14,2);--> statement-breakpoint
ALTER TABLE `order_plan` ADD `due_date` date;