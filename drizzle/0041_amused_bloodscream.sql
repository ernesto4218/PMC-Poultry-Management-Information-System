ALTER TABLE `farm_validator` DROP INDEX `farm_validator_unique`;--> statement-breakpoint
DROP INDEX `farm_validator_user_idx` ON `farm_validator`;--> statement-breakpoint
ALTER TABLE `farm_validator` ADD CONSTRAINT `farm_validator_user_unique` UNIQUE(`user_id`);