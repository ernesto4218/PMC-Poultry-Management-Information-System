ALTER TABLE `truck` ADD `trucker` varchar(150) DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX `truck_trucker_idx` ON `truck` (`trucker`);