ALTER TABLE `dispatch` ADD `billing_trucker` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `dispatch` ADD `feeds_labor` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `dispatch` ADD `remarks` varchar(500) DEFAULT '' NOT NULL;