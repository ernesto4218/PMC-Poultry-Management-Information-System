ALTER TABLE `feed_order` ADD `date_arrival` varchar(10);--> statement-breakpoint
ALTER TABLE `feed_order` ADD `supplier_dr` varchar(80);--> statement-breakpoint
ALTER TABLE `feed_order` ADD `date_dr_recv` varchar(10);--> statement-breakpoint
ALTER TABLE `feed_order` ADD `date_frwrd_acctg` varchar(10);--> statement-breakpoint
ALTER TABLE `feed_order` ADD `sale_inv` varchar(80);--> statement-breakpoint
ALTER TABLE `feed_order` ADD `amount` decimal(14,2);--> statement-breakpoint
ALTER TABLE `feed_order` ADD `due_date` varchar(10);