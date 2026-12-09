-- MySQL dump 10.13  Distrib 8.4.13, for Linux (aarch64)
--
-- Host: localhost    Database: local
-- ------------------------------------------------------
-- Server version	8.4.13

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `local`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `local` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `local`;

--
-- Table structure for table `__drizzle_migrations`
--

DROP TABLE IF EXISTS `__drizzle_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `__drizzle_migrations` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `hash` text NOT NULL,
  `created_at` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `id` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=38 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `__drizzle_migrations`
--

LOCK TABLES `__drizzle_migrations` WRITE;
/*!40000 ALTER TABLE `__drizzle_migrations` DISABLE KEYS */;
INSERT INTO `__drizzle_migrations` VALUES (1,'e3cb2477507e734b2dd2491d0ec195e74f9f538af00bc443066df5733695497a',1794571472862),(2,'87a69aa04298eaa603d57c33271b4acd1dec5ea0fe9c58cb919c69922efa2ccb',1794662270309),(3,'3029a38ba0794a5064523e01b3c0a8fba5250577a9474f04066f17a73c75747e',1794806683159),(4,'3bd011e7f830953553d7c999a6383768ff14a042dc07a7b4aa21738b475041ff',1794835809190),(5,'5af8d02bf895ed7049a369b9c0c767d2a6b2b5aa7e2e801d04a30a60cfc54477',1794837214617),(6,'8838dcd5e6eee2350c116ba43baa0cad501bab45383f5c6ba8acdde20efea3c5',1794875171122),(7,'e833ecbf6d4f2dff79db8e0957467484e865ae1cff19a09a5d5980246aba76c8',1794876664876),(8,'689cc595e62ef3ef7f79029f2a8fece9af87067584d8b495decb0945c775479b',1794880040851),(9,'d0f694b29d06a80ed125f51cd112d8c0f8d3d870fb52b99a337542ec7edf0432',1794880718535),(10,'f1acfd104df775e6e23476bee341dc41aac5f924355d2b398287d6db1feff3cf',1794965345591),(11,'301b50f4d359f65749d9cb33be7e0e96907e2fa5a74878978ecd51ee7ae9e367',1794966129756),(12,'f1ea0607ceaa5080062fa157f0227b82241f22026188b848906f9b0acab4bf85',1795051158024),(13,'3ba955990dde7b35dc606d73f2cf79a0a8624ed64095a1b46db7378118f6bd96',1795153049314),(14,'a4083dbb2a5585af9120ddd6b42d68545c8fa6d6fbc14e6d0261ea00bc9a30cc',1795154472642),(15,'50c7050257debf8e1399fcd1ad04d2469b51634ded75c4835f293be7991d1890',1795155105613),(16,'9feb1c199d2313f1ac00f22c3dd1660a238ab9433e00475a958e3536e88b5d1f',1795508501454),(17,'9176b6dd1f6adce13c582817d02f28049ac2a8345dbcd0267c9161aea33be6c1',1795664188435),(18,'9ad855de00a4da3a477210860e20dc9f4953e8ab6ef394628b53370519b4cb9c',1795670205541),(19,'48900713523d2e829cfc649f161ef43392634cc1b2439115ee31785ca9003952',1795741302264),(20,'586426895e0232baac1df5b7a227ca21664cbd2da24e3b4a7b963707ab9f92ff',1795768822122),(21,'71e63871d6a117565083b75fc691ed742fe4b3ee3f0526e395f690220d211370',1795826636131),(22,'4f1facbe5c2b16c5c6d206dafa6e74efce039a11c487c9686ba67c39be6ce8da',1795828500027),(23,'feddf74d55b9f8d579985d53671cbb040e55a494603e5ffd747f97df78d23280',1795831579296),(24,'3c658ed69ac461b387dda554baeca55e1ad6df8c8b201031908ad45aaccdddae',1796178932896),(25,'36d18eaa19d3ed3817d846c9557889670ad6e0d9cfba0ca9e6d4ee25342548c6',1796180819675),(26,'7c70e0451c555cd7613ddbb796635de639aa051d8d3e873de173dee35f0be4e9',1796181865161),(27,'5ad2d2aa16adf7ed42405eae8146863ce77fadcd877401d70987afe1af4faefe',1796190090880),(28,'1b99b1cac512cec6b10d6b4b7504e043b023be30908727b866bb8562b21d6b88',1796276056673),(29,'b5f3b721b13da4b8e2438549a15cc05ae8407c32b2b457936a9826471d9b4876',1796288035312),(30,'055c8ab05fe7bd8f9b83b9afdca4c7aac5dc446499d0f19ac4bef2acdc2a21c1',1796343453943),(31,'82bc665bc30bc7c987f603e7351a006df3dcd5d0b6a8c7c2287578d5d7d437d5',1796346526310),(32,'fc2591143d9c4657d816163beb492934c9a4234bae936e9c4dd7381d9ebb8e5c',1796365617734),(33,'1220ee9c10e3c48a35f548d9479af5de812761b5c833ba9454f8cdda5babf15d',1796366267580),(34,'327154b7415d2ceb60604a259bd1705597c874626315a227691585a21647ebbf',1796368224722),(35,'3bf61df25eed71060dab06a10172121c80b700301d5fb6b5f10ea13628892646',1796606635344),(36,'286b7ff14d10d2cf3f563e8292883137d8881cea6904ca2cb606173a8abc2ca7',1796608580287),(37,'221f5c67558984ae1513fb64716ed2e6f920619349e62c41bd34b4f4171edcd8',1796787241496);
/*!40000 ALTER TABLE `__drizzle_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `account`
--

DROP TABLE IF EXISTS `account`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `account` (
  `id` varchar(36) NOT NULL,
  `account_id` text NOT NULL,
  `provider_id` text NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `access_token` text,
  `refresh_token` text,
  `id_token` text,
  `access_token_expires_at` timestamp(3) NULL DEFAULT NULL,
  `refresh_token_expires_at` timestamp(3) NULL DEFAULT NULL,
  `scope` text,
  `password` text,
  `created_at` timestamp(3) NOT NULL DEFAULT (now()),
  `updated_at` timestamp(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `account_userId_idx` (`user_id`),
  CONSTRAINT `account_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `account`
--

LOCK TABLES `account` WRITE;
/*!40000 ALTER TABLE `account` DISABLE KEYS */;
/*!40000 ALTER TABLE `account` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `budget_placement`
--

DROP TABLE IF EXISTS `budget_placement`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `budget_placement` (
  `id` varchar(36) NOT NULL,
  `document_id` varchar(12) NOT NULL,
  `farm_id` varchar(36) DEFAULT NULL,
  `chick_batch_id` varchar(36) NOT NULL,
  `farm_code` varchar(150) NOT NULL,
  `farm_name` varchar(150) NOT NULL,
  `batch_number` varchar(100) NOT NULL DEFAULT '',
  `date_set` date NOT NULL,
  `volume` int NOT NULL,
  `grand_total` decimal(14,2) NOT NULL DEFAULT '0.00',
  `per_bird` decimal(14,4) NOT NULL DEFAULT '0.0000',
  `content_hash` varchar(64) NOT NULL,
  `snapshot` json NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `approved_at` timestamp NULL DEFAULT NULL,
  `approved_by` varchar(36) DEFAULT NULL,
  `voided_at` timestamp NULL DEFAULT NULL,
  `created_by` varchar(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  `void_reason` varchar(500) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `budget_placement_document_id_unique` (`document_id`),
  UNIQUE KEY `budget_placement_batch_unique` (`chick_batch_id`),
  KEY `budget_placement_farm_created_idx` (`farm_id`,`created_at`),
  KEY `budget_placement_status_idx` (`status`),
  KEY `budget_placement_created_idx` (`created_at`),
  CONSTRAINT `budget_placement_chick_batch_id_chick_batch_id_fk` FOREIGN KEY (`chick_batch_id`) REFERENCES `chick_batch` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `budget_placement_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `budget_placement`
--

LOCK TABLES `budget_placement` WRITE;
/*!40000 ALTER TABLE `budget_placement` DISABLE KEYS */;
/*!40000 ALTER TABLE `budget_placement` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `budget_report`
--

DROP TABLE IF EXISTS `budget_report`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `budget_report` (
  `id` varchar(36) NOT NULL,
  `document_id` varchar(12) NOT NULL,
  `farm_id` varchar(36) DEFAULT NULL,
  `chick_batch_id` varchar(36) NOT NULL,
  `batch_number` varchar(100) NOT NULL DEFAULT '',
  `farm_code` varchar(150) NOT NULL,
  `farm_name` varchar(150) NOT NULL,
  `volume` int NOT NULL,
  `grand_total` decimal(14,2) NOT NULL DEFAULT '0.00',
  `content_hash` varchar(64) NOT NULL,
  `snapshot` json NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `created_by` varchar(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  UNIQUE KEY `budget_report_document_id_unique` (`document_id`),
  KEY `budget_report_farm_created_idx` (`farm_id`,`created_at`),
  KEY `budget_report_batch_idx` (`chick_batch_id`),
  KEY `budget_report_farm_hash_idx` (`farm_id`,`content_hash`),
  KEY `budget_report_created_idx` (`created_at`),
  CONSTRAINT `budget_report_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `budget_report`
--

LOCK TABLES `budget_report` WRITE;
/*!40000 ALTER TABLE `budget_report` DISABLE KEYS */;
/*!40000 ALTER TABLE `budget_report` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chick_batch`
--

DROP TABLE IF EXISTS `chick_batch`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chick_batch` (
  `id` varchar(36) NOT NULL,
  `farm_id` varchar(36) NOT NULL,
  `batch_number` varchar(100) NOT NULL,
  `date_set` date NOT NULL,
  `volume` int NOT NULL,
  `sequence` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `chick_batch_number_unique` (`batch_number`),
  UNIQUE KEY `chick_batch_farm_date_seq_unique` (`farm_id`,`date_set`,`sequence`),
  KEY `chick_batch_farm_idx` (`farm_id`),
  CONSTRAINT `chick_batch_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `chick_batch`
--

LOCK TABLES `chick_batch` WRITE;
/*!40000 ALTER TABLE `chick_batch` DISABLE KEYS */;
/*!40000 ALTER TABLE `chick_batch` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chick_batch_report_snapshot`
--

DROP TABLE IF EXISTS `chick_batch_report_snapshot`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chick_batch_report_snapshot` (
  `id` varchar(36) NOT NULL,
  `document_id` varchar(64) NOT NULL,
  `filters` json NOT NULL,
  `snapshot` json NOT NULL,
  `created_by` varchar(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `voided_at` timestamp NULL DEFAULT NULL,
  `reprint_count` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `chick_batch_report_snapshot_document_id_unique` (`document_id`),
  KEY `cbrs_created_at_idx` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `chick_batch_report_snapshot`
--

LOCK TABLES `chick_batch_report_snapshot` WRITE;
/*!40000 ALTER TABLE `chick_batch_report_snapshot` DISABLE KEYS */;
/*!40000 ALTER TABLE `chick_batch_report_snapshot` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `dispatch`
--

DROP TABLE IF EXISTS `dispatch`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `dispatch` (
  `id` varchar(36) NOT NULL,
  `trip_code` varchar(30) NOT NULL,
  `truck_id` varchar(36) DEFAULT NULL,
  `driver_id` varchar(36) DEFAULT NULL,
  `dispatch_date` date NOT NULL,
  `truck_capacity` int NOT NULL DEFAULT '560',
  `total_bags` int NOT NULL DEFAULT '0',
  `notes` varchar(500) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'dispatched',
  `created_by` varchar(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  `arrival_date` date DEFAULT NULL,
  `supplier_dr_number` varchar(60) DEFAULT NULL,
  `dr_received_date` date DEFAULT NULL,
  `forwarded_accounting_date` date DEFAULT NULL,
  `sale_invoice_number` varchar(60) DEFAULT NULL,
  `amount` decimal(14,2) DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `billing_trucker` tinyint(1) NOT NULL DEFAULT '0',
  `feeds_labor` tinyint(1) NOT NULL DEFAULT '0',
  `remarks` varchar(500) NOT NULL DEFAULT '',
  `trucker` text,
  PRIMARY KEY (`id`),
  UNIQUE KEY `dispatch_trip_code_unique` (`trip_code`),
  KEY `dispatch_driver_id_driver_id_fk` (`driver_id`),
  KEY `dispatch_date_idx` (`dispatch_date`),
  KEY `dispatch_status_idx` (`status`),
  KEY `dispatch_truck_idx` (`truck_id`),
  CONSTRAINT `dispatch_driver_id_driver_id_fk` FOREIGN KEY (`driver_id`) REFERENCES `driver` (`id`) ON DELETE SET NULL,
  CONSTRAINT `dispatch_truck_id_truck_id_fk` FOREIGN KEY (`truck_id`) REFERENCES `truck` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dispatch`
--

LOCK TABLES `dispatch` WRITE;
/*!40000 ALTER TABLE `dispatch` DISABLE KEYS */;
/*!40000 ALTER TABLE `dispatch` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `dispatch_item`
--

DROP TABLE IF EXISTS `dispatch_item`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `dispatch_item` (
  `id` varchar(36) NOT NULL,
  `dispatch_id` varchar(36) NOT NULL,
  `document_id` varchar(12) NOT NULL,
  `row_index` int NOT NULL,
  `farm_id` varchar(36) DEFAULT NULL,
  `farm_code` varchar(150) NOT NULL DEFAULT '',
  `farm_name` varchar(150) NOT NULL DEFAULT '',
  `batch_number` varchar(100) NOT NULL DEFAULT '',
  `feed_name` varchar(150) NOT NULL DEFAULT '',
  `feed_product_id` varchar(36) DEFAULT NULL,
  `scheduled_qty` int NOT NULL,
  `loaded_qty` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  KEY `dispatch_item_dispatch_idx` (`dispatch_id`),
  KEY `dispatch_item_ref_idx` (`document_id`,`row_index`),
  KEY `dispatch_item_feed_idx` (`feed_product_id`),
  KEY `dispatch_item_farm_idx` (`farm_id`),
  CONSTRAINT `dispatch_item_dispatch_id_dispatch_id_fk` FOREIGN KEY (`dispatch_id`) REFERENCES `dispatch` (`id`) ON DELETE CASCADE,
  CONSTRAINT `dispatch_item_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm` (`id`) ON DELETE SET NULL,
  CONSTRAINT `dispatch_item_feed_product_id_feed_product_id_fk` FOREIGN KEY (`feed_product_id`) REFERENCES `feed_product` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dispatch_item`
--

LOCK TABLES `dispatch_item` WRITE;
/*!40000 ALTER TABLE `dispatch_item` DISABLE KEYS */;
/*!40000 ALTER TABLE `dispatch_item` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `driver`
--

DROP TABLE IF EXISTS `driver`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `driver` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL DEFAULT '',
  `phone` varchar(80) NOT NULL DEFAULT '',
  `address` varchar(255) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'Active',
  `notes` varchar(500) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `driver_name_idx` (`name`),
  KEY `driver_status_idx` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `driver`
--

LOCK TABLES `driver` WRITE;
/*!40000 ALTER TABLE `driver` DISABLE KEYS */;
/*!40000 ALTER TABLE `driver` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `farm`
--

DROP TABLE IF EXISTS `farm`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `farm` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `code` varchar(150) NOT NULL,
  `type` varchar(150) NOT NULL,
  `volume` int NOT NULL DEFAULT '40000',
  `standard_medication_id` varchar(36) DEFAULT NULL,
  `address` varchar(255) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  `staff` int NOT NULL DEFAULT '0',
  `particulars_memory_id` varchar(36) DEFAULT NULL,
  `brooding` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `farm_name_unique` (`name`),
  UNIQUE KEY `farm_code_unique` (`code`),
  KEY `farm_standard_medication_idx` (`standard_medication_id`),
  KEY `farm_particulars_memory_idx` (`particulars_memory_id`),
  CONSTRAINT `farm_particulars_memory_id_particulars_memory_id_fk` FOREIGN KEY (`particulars_memory_id`) REFERENCES `particulars_memory` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `farm`
--

LOCK TABLES `farm` WRITE;
/*!40000 ALTER TABLE `farm` DISABLE KEYS */;
/*!40000 ALTER TABLE `farm` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `farm_stock`
--

DROP TABLE IF EXISTS `farm_stock`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `farm_stock` (
  `id` varchar(36) NOT NULL,
  `farm_id` varchar(36) NOT NULL,
  `feed_product_id` varchar(36) NOT NULL,
  `on_hand` int NOT NULL DEFAULT '0',
  `min_stock` int NOT NULL DEFAULT '0',
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `farm_stock_farm_product_unique` (`farm_id`,`feed_product_id`),
  KEY `farm_stock_farm_idx` (`farm_id`),
  KEY `farm_stock_product_idx` (`feed_product_id`),
  CONSTRAINT `farm_stock_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm` (`id`) ON DELETE CASCADE,
  CONSTRAINT `farm_stock_feed_product_id_feed_product_id_fk` FOREIGN KEY (`feed_product_id`) REFERENCES `feed_product` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `farm_stock`
--

LOCK TABLES `farm_stock` WRITE;
/*!40000 ALTER TABLE `farm_stock` DISABLE KEYS */;
/*!40000 ALTER TABLE `farm_stock` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `farm_stock_movement`
--

DROP TABLE IF EXISTS `farm_stock_movement`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `farm_stock_movement` (
  `id` varchar(36) NOT NULL,
  `farm_id` varchar(36) NOT NULL,
  `movement_type` varchar(30) NOT NULL,
  `direction` varchar(3) NOT NULL,
  `feed_product_id` varchar(36) NOT NULL,
  `chick_batch_id` varchar(36) DEFAULT NULL,
  `qty` int NOT NULL,
  `truck_plate` varchar(50) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'Completed',
  `remarks` varchar(500) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  KEY `farm_stock_movement_chick_batch_id_chick_batch_id_fk` (`chick_batch_id`),
  KEY `fsm_farm_idx` (`farm_id`),
  KEY `fsm_created_idx` (`created_at`),
  KEY `fsm_product_idx` (`feed_product_id`),
  KEY `fsm_type_idx` (`movement_type`),
  KEY `fsm_status_idx` (`status`),
  CONSTRAINT `farm_stock_movement_chick_batch_id_chick_batch_id_fk` FOREIGN KEY (`chick_batch_id`) REFERENCES `chick_batch` (`id`) ON DELETE SET NULL,
  CONSTRAINT `farm_stock_movement_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `farm_stock_movement_feed_product_id_feed_product_id_fk` FOREIGN KEY (`feed_product_id`) REFERENCES `feed_product` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `farm_stock_movement`
--

LOCK TABLES `farm_stock_movement` WRITE;
/*!40000 ALTER TABLE `farm_stock_movement` DISABLE KEYS */;
/*!40000 ALTER TABLE `farm_stock_movement` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feed_order`
--

DROP TABLE IF EXISTS `feed_order`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `feed_order` (
  `id` varchar(36) NOT NULL,
  `order_number` varchar(20) NOT NULL,
  `supplier_id` varchar(36) NOT NULL,
  `feed_product_id` varchar(36) NOT NULL,
  `qty` int NOT NULL,
  `pull_out_date` date DEFAULT NULL,
  `f_sched_date` date DEFAULT NULL,
  `trucker` varchar(150) NOT NULL DEFAULT '',
  `truck_plate` varchar(50) NOT NULL DEFAULT '',
  `driver` varchar(150) NOT NULL DEFAULT '',
  `billing_trucker` tinyint(1) NOT NULL DEFAULT '0',
  `feeds_labor` tinyint(1) NOT NULL DEFAULT '0',
  `remarks` varchar(500) NOT NULL DEFAULT '',
  `created_by` varchar(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  `date_arrival` varchar(10) DEFAULT NULL,
  `supplier_dr` varchar(80) DEFAULT NULL,
  `date_dr_recv` varchar(10) DEFAULT NULL,
  `date_frwrd_acctg` varchar(10) DEFAULT NULL,
  `sale_inv` varchar(80) DEFAULT NULL,
  `amount` decimal(14,2) DEFAULT NULL,
  `due_date` varchar(10) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `feed_order_number_unique` (`order_number`),
  KEY `feed_order_supplier_idx` (`supplier_id`),
  KEY `feed_order_product_idx` (`feed_product_id`),
  KEY `feed_order_created_idx` (`created_at`),
  CONSTRAINT `feed_order_feed_product_id_feed_product_id_fk` FOREIGN KEY (`feed_product_id`) REFERENCES `feed_product` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `feed_order_supplier_id_feed_supplier_id_fk` FOREIGN KEY (`supplier_id`) REFERENCES `feed_supplier` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feed_order`
--

LOCK TABLES `feed_order` WRITE;
/*!40000 ALTER TABLE `feed_order` DISABLE KEYS */;
/*!40000 ALTER TABLE `feed_order` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feed_order_log`
--

DROP TABLE IF EXISTS `feed_order_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `feed_order_log` (
  `id` varchar(36) NOT NULL,
  `order_id` varchar(36) NOT NULL,
  `action` varchar(20) NOT NULL,
  `changes` json NOT NULL,
  `changed_by` varchar(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  KEY `feed_order_log_order_idx` (`order_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feed_order_log`
--

LOCK TABLES `feed_order_log` WRITE;
/*!40000 ALTER TABLE `feed_order_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `feed_order_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feed_product`
--

DROP TABLE IF EXISTS `feed_product`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `feed_product` (
  `id` varchar(36) NOT NULL,
  `supplier_id` varchar(36) NOT NULL,
  `feed_type` varchar(40) NOT NULL,
  `stage` varchar(60) NOT NULL,
  `name` varchar(150) NOT NULL DEFAULT '',
  `sku` varchar(60) NOT NULL DEFAULT '',
  `active` int NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `feed_product_supplier_idx` (`supplier_id`),
  KEY `feed_product_type_idx` (`feed_type`),
  KEY `feed_product_stage_idx` (`stage`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feed_product`
--

LOCK TABLES `feed_product` WRITE;
/*!40000 ALTER TABLE `feed_product` DISABLE KEYS */;
/*!40000 ALTER TABLE `feed_product` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feed_stock`
--

DROP TABLE IF EXISTS `feed_stock`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `feed_stock` (
  `id` varchar(36) NOT NULL,
  `feed_product_id` varchar(36) NOT NULL,
  `on_hand` int NOT NULL DEFAULT '0',
  `min_stock` int NOT NULL DEFAULT '0',
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `feed_stock_product_unique` (`feed_product_id`),
  CONSTRAINT `feed_stock_feed_product_id_feed_product_id_fk` FOREIGN KEY (`feed_product_id`) REFERENCES `feed_product` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feed_stock`
--

LOCK TABLES `feed_stock` WRITE;
/*!40000 ALTER TABLE `feed_stock` DISABLE KEYS */;
/*!40000 ALTER TABLE `feed_stock` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feed_stock_movement`
--

DROP TABLE IF EXISTS `feed_stock_movement`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `feed_stock_movement` (
  `id` varchar(36) NOT NULL,
  `movement_type` varchar(30) NOT NULL,
  `direction` varchar(3) NOT NULL,
  `feed_product_id` varchar(36) NOT NULL,
  `supplier_id` varchar(36) DEFAULT NULL,
  `farm_id` varchar(36) DEFAULT NULL,
  `driver_id` varchar(36) DEFAULT NULL,
  `qty` int NOT NULL,
  `chick_in_code` varchar(100) NOT NULL DEFAULT '',
  `truck_plate` varchar(50) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'Completed',
  `remarks` varchar(500) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  KEY `feed_stock_movement_supplier_id_feed_supplier_id_fk` (`supplier_id`),
  KEY `feed_stock_movement_farm_id_farm_id_fk` (`farm_id`),
  KEY `feed_stock_movement_driver_id_driver_id_fk` (`driver_id`),
  KEY `fsm_created_idx` (`created_at`),
  KEY `fsm_product_idx` (`feed_product_id`),
  KEY `fsm_type_idx` (`movement_type`),
  KEY `fsm_status_idx` (`status`),
  CONSTRAINT `feed_stock_movement_driver_id_driver_id_fk` FOREIGN KEY (`driver_id`) REFERENCES `driver` (`id`) ON DELETE SET NULL,
  CONSTRAINT `feed_stock_movement_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm` (`id`) ON DELETE SET NULL,
  CONSTRAINT `feed_stock_movement_feed_product_id_feed_product_id_fk` FOREIGN KEY (`feed_product_id`) REFERENCES `feed_product` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `feed_stock_movement_supplier_id_feed_supplier_id_fk` FOREIGN KEY (`supplier_id`) REFERENCES `feed_supplier` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feed_stock_movement`
--

LOCK TABLES `feed_stock_movement` WRITE;
/*!40000 ALTER TABLE `feed_stock_movement` DISABLE KEYS */;
/*!40000 ALTER TABLE `feed_stock_movement` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feed_supplier`
--

DROP TABLE IF EXISTS `feed_supplier`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `feed_supplier` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `code` varchar(50) NOT NULL,
  `contact_person` varchar(120) NOT NULL DEFAULT '',
  `email` varchar(190) NOT NULL DEFAULT '',
  `phone` varchar(80) NOT NULL DEFAULT '',
  `address` varchar(255) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'Active',
  `notes` varchar(500) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `feed_supplier_name_unique` (`name`),
  UNIQUE KEY `feed_supplier_code_unique` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feed_supplier`
--

LOCK TABLES `feed_supplier` WRITE;
/*!40000 ALTER TABLE `feed_supplier` DISABLE KEYS */;
/*!40000 ALTER TABLE `feed_supplier` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medication_memory`
--

DROP TABLE IF EXISTS `medication_memory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medication_memory` (
  `id` varchar(36) NOT NULL,
  `farm_group` varchar(20) NOT NULL,
  `standard_medicine_id` varchar(36) NOT NULL,
  `ages` json DEFAULT NULL,
  `position` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_memory_group_med` (`farm_group`,`standard_medicine_id`),
  KEY `medication_memory_standard_medicine_id_standard_medicine_id_fk` (`standard_medicine_id`),
  CONSTRAINT `medication_memory_standard_medicine_id_standard_medicine_id_fk` FOREIGN KEY (`standard_medicine_id`) REFERENCES `standard_medicine` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medication_memory`
--

LOCK TABLES `medication_memory` WRITE;
/*!40000 ALTER TABLE `medication_memory` DISABLE KEYS */;
/*!40000 ALTER TABLE `medication_memory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medication_report`
--

DROP TABLE IF EXISTS `medication_report`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medication_report` (
  `id` varchar(36) NOT NULL,
  `document_id` varchar(12) NOT NULL,
  `farm_id` varchar(36) DEFAULT NULL,
  `chick_batch_id` varchar(36) DEFAULT NULL,
  `farm_code` varchar(150) NOT NULL,
  `farm_name` varchar(150) NOT NULL,
  `volume` int NOT NULL,
  `content_hash` varchar(64) NOT NULL,
  `snapshot` json NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `created_by` varchar(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  UNIQUE KEY `medication_report_document_id_unique` (`document_id`),
  KEY `medication_report_farm_created_idx` (`farm_id`,`created_at`),
  KEY `medication_report_farm_hash_idx` (`farm_id`,`content_hash`),
  KEY `medication_report_created_idx` (`created_at`),
  CONSTRAINT `medication_report_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medication_report`
--

LOCK TABLES `medication_report` WRITE;
/*!40000 ALTER TABLE `medication_report` DISABLE KEYS */;
/*!40000 ALTER TABLE `medication_report` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_plan`
--

DROP TABLE IF EXISTS `order_plan`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_plan` (
  `id` varchar(36) NOT NULL,
  `plan_number` varchar(20) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'draft',
  `supplier_id` varchar(36) DEFAULT NULL,
  `truck_plate` varchar(50) NOT NULL,
  `delivery_date` date NOT NULL,
  `total_qty` int NOT NULL,
  `approved_at` timestamp NULL DEFAULT NULL,
  `received_at` timestamp NULL DEFAULT NULL,
  `created_by` varchar(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  `billing_trucker` tinyint(1) NOT NULL DEFAULT '0',
  `feeds_labor` tinyint(1) NOT NULL DEFAULT '0',
  `date_arrival` date DEFAULT NULL,
  `supplier_dr` varchar(80) DEFAULT NULL,
  `date_dr_recv` date DEFAULT NULL,
  `date_frwrd_acctg` date DEFAULT NULL,
  `sale_inv` varchar(80) DEFAULT NULL,
  `amount` decimal(14,2) DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `remarks` varchar(250) DEFAULT NULL,
  `driver_id` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_plan_number_unique` (`plan_number`),
  KEY `order_plan_supplier_id_feed_supplier_id_fk` (`supplier_id`),
  KEY `order_plan_status_idx` (`status`),
  KEY `order_plan_delivery_idx` (`delivery_date`),
  KEY `order_plan_driver_id_driver_id_fk` (`driver_id`),
  CONSTRAINT `order_plan_driver_id_driver_id_fk` FOREIGN KEY (`driver_id`) REFERENCES `driver` (`id`) ON DELETE SET NULL,
  CONSTRAINT `order_plan_supplier_id_feed_supplier_id_fk` FOREIGN KEY (`supplier_id`) REFERENCES `feed_supplier` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_plan`
--

LOCK TABLES `order_plan` WRITE;
/*!40000 ALTER TABLE `order_plan` DISABLE KEYS */;
/*!40000 ALTER TABLE `order_plan` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_plan_item`
--

DROP TABLE IF EXISTS `order_plan_item`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_plan_item` (
  `id` varchar(36) NOT NULL,
  `plan_id` varchar(36) NOT NULL,
  `line_id` varchar(36) NOT NULL,
  `document_id` varchar(12) NOT NULL,
  `row_index` int NOT NULL,
  `farm_id` varchar(36) DEFAULT NULL,
  `farm_name` varchar(150) NOT NULL DEFAULT '',
  `batch_number` varchar(100) NOT NULL DEFAULT '',
  `feed_name` varchar(150) NOT NULL DEFAULT '',
  `due_date` date NOT NULL,
  `need` int NOT NULL,
  `qty` int NOT NULL,
  `priority_rank` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_plan_item_plan_row_unique` (`plan_id`,`document_id`,`row_index`),
  KEY `order_plan_item_line_id_order_plan_line_id_fk` (`line_id`),
  KEY `order_plan_item_farm_id_farm_id_fk` (`farm_id`),
  KEY `order_plan_item_ref_idx` (`document_id`,`row_index`),
  CONSTRAINT `order_plan_item_farm_id_farm_id_fk` FOREIGN KEY (`farm_id`) REFERENCES `farm` (`id`) ON DELETE SET NULL,
  CONSTRAINT `order_plan_item_line_id_order_plan_line_id_fk` FOREIGN KEY (`line_id`) REFERENCES `order_plan_line` (`id`) ON DELETE CASCADE,
  CONSTRAINT `order_plan_item_plan_id_order_plan_id_fk` FOREIGN KEY (`plan_id`) REFERENCES `order_plan` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_plan_item`
--

LOCK TABLES `order_plan_item` WRITE;
/*!40000 ALTER TABLE `order_plan_item` DISABLE KEYS */;
/*!40000 ALTER TABLE `order_plan_item` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_plan_line`
--

DROP TABLE IF EXISTS `order_plan_line`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_plan_line` (
  `id` varchar(36) NOT NULL,
  `plan_id` varchar(36) NOT NULL,
  `feed_type` varchar(40) NOT NULL,
  `qty` int NOT NULL,
  `extra` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `order_plan_line_plan_idx` (`plan_id`),
  CONSTRAINT `order_plan_line_plan_id_order_plan_id_fk` FOREIGN KEY (`plan_id`) REFERENCES `order_plan` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_plan_line`
--

LOCK TABLES `order_plan_line` WRITE;
/*!40000 ALTER TABLE `order_plan_line` DISABLE KEYS */;
/*!40000 ALTER TABLE `order_plan_line` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `particulars`
--

DROP TABLE IF EXISTS `particulars`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `particulars` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  `category` text NOT NULL DEFAULT (_utf8mb4'OTHERS'),
  PRIMARY KEY (`id`),
  UNIQUE KEY `particulars_name_unique` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `particulars`
--

LOCK TABLES `particulars` WRITE;
/*!40000 ALTER TABLE `particulars` DISABLE KEYS */;
/*!40000 ALTER TABLE `particulars` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `particulars_memory`
--

DROP TABLE IF EXISTS `particulars_memory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `particulars_memory` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `notes` varchar(500) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  `type` text NOT NULL DEFAULT (_utf8mb4'standard'),
  PRIMARY KEY (`id`),
  KEY `particulars_memory_name_idx` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `particulars_memory`
--

LOCK TABLES `particulars_memory` WRITE;
/*!40000 ALTER TABLE `particulars_memory` DISABLE KEYS */;
/*!40000 ALTER TABLE `particulars_memory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `particulars_memory_item`
--

DROP TABLE IF EXISTS `particulars_memory_item`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `particulars_memory_item` (
  `id` varchar(36) NOT NULL,
  `memory_id` varchar(36) NOT NULL,
  `particular_id` varchar(36) NOT NULL,
  `label` varchar(100) NOT NULL DEFAULT '',
  `mode` varchar(10) NOT NULL DEFAULT 'static',
  `qty` decimal(14,2) NOT NULL DEFAULT '0.00',
  `formula_key` varchar(100) DEFAULT NULL,
  `formula_params` json DEFAULT NULL,
  `price` decimal(14,2) NOT NULL DEFAULT '0.00',
  `adjustment_days` int DEFAULT NULL,
  `position` int NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `pmi_memory_idx` (`memory_id`),
  KEY `pmi_particular_idx` (`particular_id`),
  CONSTRAINT `particulars_memory_item_memory_id_particulars_memory_id_fk` FOREIGN KEY (`memory_id`) REFERENCES `particulars_memory` (`id`) ON DELETE CASCADE,
  CONSTRAINT `particulars_memory_item_particular_id_particulars_id_fk` FOREIGN KEY (`particular_id`) REFERENCES `particulars` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `particulars_memory_item`
--

LOCK TABLES `particulars_memory_item` WRITE;
/*!40000 ALTER TABLE `particulars_memory_item` DISABLE KEYS */;
/*!40000 ALTER TABLE `particulars_memory_item` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `session`
--

DROP TABLE IF EXISTS `session`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `session` (
  `id` varchar(36) NOT NULL,
  `expires_at` timestamp(3) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp(3) NOT NULL DEFAULT (now()),
  `updated_at` timestamp(3) NOT NULL,
  `ip_address` text,
  `user_agent` text,
  `user_id` varchar(36) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `session_token_unique` (`token`),
  KEY `session_userId_idx` (`user_id`),
  CONSTRAINT `session_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `session`
--

LOCK TABLES `session` WRITE;
/*!40000 ALTER TABLE `session` DISABLE KEYS */;
/*!40000 ALTER TABLE `session` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_age_medicine`
--

DROP TABLE IF EXISTS `standard_age_medicine`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_age_medicine` (
  `id` varchar(36) NOT NULL,
  `age` varchar(20) NOT NULL,
  `medications` json NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `standard_age_medicine_age_unique` (`age`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_age_medicine`
--

LOCK TABLES `standard_age_medicine` WRITE;
/*!40000 ALTER TABLE `standard_age_medicine` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_age_medicine` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_area`
--

DROP TABLE IF EXISTS `standard_area`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_area` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `standard_area_name_unique` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_area`
--

LOCK TABLES `standard_area` WRITE;
/*!40000 ALTER TABLE `standard_area` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_area` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_cost`
--

DROP TABLE IF EXISTS `standard_cost`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_cost` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `farmcode` varchar(150) NOT NULL,
  `category` varchar(150) NOT NULL,
  `qty` decimal(10,2) NOT NULL DEFAULT '0.00',
  `amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `amount_php` decimal(14,2) NOT NULL DEFAULT '0.00',
  `is_archived` tinyint NOT NULL DEFAULT '0',
  `archived_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `standard_cost_name_farmcode_idx` (`name`,`farmcode`),
  KEY `standard_cost_archived_idx` (`is_archived`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_cost`
--

LOCK TABLES `standard_cost` WRITE;
/*!40000 ALTER TABLE `standard_cost` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_cost` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_cost_history`
--

DROP TABLE IF EXISTS `standard_cost_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_cost_history` (
  `id` varchar(36) NOT NULL,
  `standard_id` varchar(36) NOT NULL,
  `action` varchar(20) NOT NULL,
  `changes` json DEFAULT NULL,
  `changed_at` timestamp NOT NULL DEFAULT (now()),
  `changed_by` varchar(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `standard_cost_history_standard_idx` (`standard_id`),
  KEY `standard_cost_history_changed_at_idx` (`changed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_cost_history`
--

LOCK TABLES `standard_cost_history` WRITE;
/*!40000 ALTER TABLE `standard_cost_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_cost_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_manpower`
--

DROP TABLE IF EXISTS `standard_manpower`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_manpower` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `farmcode` varchar(150) NOT NULL,
  `category` varchar(150) NOT NULL,
  `qty` int NOT NULL DEFAULT '0',
  `cost` decimal(10,2) NOT NULL DEFAULT '0.00',
  `hours` decimal(10,2) NOT NULL DEFAULT '0.00',
  `multiplier` decimal(10,2) NOT NULL DEFAULT '1.00',
  `amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `amount_php` decimal(14,2) NOT NULL DEFAULT '0.00',
  `is_archived` tinyint NOT NULL DEFAULT '0',
  `archived_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `standard_manpower_name_farmcode_idx` (`name`,`farmcode`),
  KEY `standard_manpower_archived_idx` (`is_archived`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_manpower`
--

LOCK TABLES `standard_manpower` WRITE;
/*!40000 ALTER TABLE `standard_manpower` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_manpower` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_manpower_history`
--

DROP TABLE IF EXISTS `standard_manpower_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_manpower_history` (
  `id` varchar(36) NOT NULL,
  `standard_id` varchar(36) NOT NULL,
  `action` varchar(20) NOT NULL,
  `changes` json DEFAULT NULL,
  `changed_at` timestamp NOT NULL DEFAULT (now()),
  `changed_by` varchar(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `standard_manpower_history_standard_idx` (`standard_id`),
  KEY `standard_manpower_history_changed_at_idx` (`changed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_manpower_history`
--

LOCK TABLES `standard_manpower_history` WRITE;
/*!40000 ALTER TABLE `standard_manpower_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_manpower_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_medication`
--

DROP TABLE IF EXISTS `standard_medication`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_medication` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `notes` varchar(500) NOT NULL DEFAULT '',
  `is_archived` tinyint NOT NULL DEFAULT '0',
  `archived_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `standard_medication_name_idx` (`name`),
  KEY `standard_medication_archived_idx` (`is_archived`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_medication`
--

LOCK TABLES `standard_medication` WRITE;
/*!40000 ALTER TABLE `standard_medication` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_medication` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_medication_age`
--

DROP TABLE IF EXISTS `standard_medication_age`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_medication_age` (
  `id` varchar(36) NOT NULL,
  `standard_id` varchar(36) NOT NULL,
  `age` varchar(20) NOT NULL,
  `note` varchar(200) NOT NULL DEFAULT '',
  `medications` json NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `standard_medication_age_standard_age_unique` (`standard_id`,`age`),
  KEY `standard_medication_age_standard_idx` (`standard_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_medication_age`
--

LOCK TABLES `standard_medication_age` WRITE;
/*!40000 ALTER TABLE `standard_medication_age` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_medication_age` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_medicine`
--

DROP TABLE IF EXISTS `standard_medicine`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_medicine` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `area_name` varchar(150) NOT NULL,
  `value` decimal(10,2) DEFAULT NULL,
  `unit` varchar(20) NOT NULL,
  `am_duration` varchar(50) NOT NULL DEFAULT '2-3hrs',
  `am_pm_duration` varchar(50) NOT NULL DEFAULT '3 hrs',
  `pm_duration` varchar(50) NOT NULL DEFAULT '2-3 hrs',
  `is_archived` tinyint NOT NULL DEFAULT '0',
  `archived_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  `price` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `standard_medicine_name_area_idx` (`name`,`area_name`),
  KEY `standard_medicine_area_idx` (`area_name`),
  KEY `standard_medicine_archived_idx` (`is_archived`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_medicine`
--

LOCK TABLES `standard_medicine` WRITE;
/*!40000 ALTER TABLE `standard_medicine` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_medicine` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_medicine_history`
--

DROP TABLE IF EXISTS `standard_medicine_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_medicine_history` (
  `id` varchar(36) NOT NULL,
  `standard_id` varchar(36) NOT NULL,
  `action` varchar(20) NOT NULL,
  `changes` json DEFAULT NULL,
  `changed_at` timestamp NOT NULL DEFAULT (now()),
  `changed_by` varchar(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `standard_medicine_history_standard_idx` (`standard_id`),
  KEY `standard_medicine_history_changed_at_idx` (`changed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_medicine_history`
--

LOCK TABLES `standard_medicine_history` WRITE;
/*!40000 ALTER TABLE `standard_medicine_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_medicine_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_medvac`
--

DROP TABLE IF EXISTS `standard_medvac`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_medvac` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `farmtype` varchar(150) NOT NULL,
  `category` varchar(150) NOT NULL,
  `value` decimal(10,2) DEFAULT NULL,
  `is_archived` tinyint NOT NULL DEFAULT '0',
  `archived_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `standard_medvac_name_farmtype_idx` (`name`,`farmtype`),
  KEY `standard_medvac_archived_idx` (`is_archived`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_medvac`
--

LOCK TABLES `standard_medvac` WRITE;
/*!40000 ALTER TABLE `standard_medvac` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_medvac` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_medvac_history`
--

DROP TABLE IF EXISTS `standard_medvac_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_medvac_history` (
  `id` varchar(36) NOT NULL,
  `standard_id` varchar(36) NOT NULL,
  `action` varchar(20) NOT NULL,
  `changes` json DEFAULT NULL,
  `changed_at` timestamp NOT NULL DEFAULT (now()),
  `changed_by` varchar(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `standard_medvac_history_standard_idx` (`standard_id`),
  KEY `standard_medvac_history_changed_at_idx` (`changed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_medvac_history`
--

LOCK TABLES `standard_medvac_history` WRITE;
/*!40000 ALTER TABLE `standard_medvac_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_medvac_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_supplies`
--

DROP TABLE IF EXISTS `standard_supplies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_supplies` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `farmcode` varchar(150) NOT NULL,
  `category` varchar(150) NOT NULL,
  `per_thousand` decimal(10,2) DEFAULT NULL,
  `standard_per_farm` decimal(10,2) DEFAULT NULL,
  `unit` varchar(50) NOT NULL,
  `is_archived` tinyint NOT NULL DEFAULT '0',
  `archived_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `standard_supplies_name_farmcode_idx` (`name`,`farmcode`),
  KEY `standard_supplies_archived_idx` (`is_archived`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_supplies`
--

LOCK TABLES `standard_supplies` WRITE;
/*!40000 ALTER TABLE `standard_supplies` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_supplies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `standard_supplies_history`
--

DROP TABLE IF EXISTS `standard_supplies_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `standard_supplies_history` (
  `id` varchar(36) NOT NULL,
  `standard_id` varchar(36) NOT NULL,
  `action` varchar(20) NOT NULL,
  `changes` json DEFAULT NULL,
  `changed_at` timestamp NOT NULL DEFAULT (now()),
  `changed_by` varchar(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `standard_supplies_history_standard_idx` (`standard_id`),
  KEY `standard_supplies_history_changed_at_idx` (`changed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `standard_supplies_history`
--

LOCK TABLES `standard_supplies_history` WRITE;
/*!40000 ALTER TABLE `standard_supplies_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `standard_supplies_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `supplier_brands`
--

DROP TABLE IF EXISTS `supplier_brands`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `supplier_brands` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  UNIQUE KEY `supplier_brands_name_unique` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `supplier_brands`
--

LOCK TABLES `supplier_brands` WRITE;
/*!40000 ALTER TABLE `supplier_brands` DISABLE KEYS */;
/*!40000 ALTER TABLE `supplier_brands` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `supplier_item_categories`
--

DROP TABLE IF EXISTS `supplier_item_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `supplier_item_categories` (
  `id` varchar(36) NOT NULL,
  `category_name` varchar(150) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  UNIQUE KEY `supplier_item_categories_name_unique` (`category_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `supplier_item_categories`
--

LOCK TABLES `supplier_item_categories` WRITE;
/*!40000 ALTER TABLE `supplier_item_categories` DISABLE KEYS */;
/*!40000 ALTER TABLE `supplier_item_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `supplier_items`
--

DROP TABLE IF EXISTS `supplier_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `supplier_items` (
  `id` varchar(36) NOT NULL,
  `category_name` varchar(150) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  UNIQUE KEY `supplier_items_category_name_unique` (`category_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `supplier_items`
--

LOCK TABLES `supplier_items` WRITE;
/*!40000 ALTER TABLE `supplier_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `supplier_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `truck`
--

DROP TABLE IF EXISTS `truck`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `truck` (
  `id` varchar(36) NOT NULL,
  `plate_number` varchar(50) NOT NULL,
  `capacity` int NOT NULL DEFAULT '0',
  `status` varchar(20) NOT NULL DEFAULT 'Active',
  `driver_id` varchar(36) DEFAULT NULL,
  `notes` varchar(500) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  `trucker` varchar(150) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `truck_plate_unique` (`plate_number`),
  KEY `truck_driver_idx` (`driver_id`),
  KEY `truck_status_idx` (`status`),
  KEY `truck_trucker_idx` (`trucker`),
  CONSTRAINT `truck_driver_id_driver_id_fk` FOREIGN KEY (`driver_id`) REFERENCES `driver` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `truck`
--

LOCK TABLES `truck` WRITE;
/*!40000 ALTER TABLE `truck` DISABLE KEYS */;
/*!40000 ALTER TABLE `truck` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trucker`
--

DROP TABLE IF EXISTS `trucker`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `trucker` (
  `id` varchar(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `contact_person` varchar(120) NOT NULL DEFAULT '',
  `phone` varchar(80) NOT NULL DEFAULT '',
  `address` varchar(255) NOT NULL DEFAULT '',
  `notes` varchar(500) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `trucker_name_unique` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trucker`
--

LOCK TABLES `trucker` WRITE;
/*!40000 ALTER TABLE `trucker` DISABLE KEYS */;
/*!40000 ALTER TABLE `trucker` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user` (
  `id` varchar(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `role` varchar(50) DEFAULT 'User',
  `email` varchar(255) NOT NULL,
  `email_verified` tinyint(1) NOT NULL DEFAULT '0',
  `image` text,
  `created_at` timestamp(3) NOT NULL DEFAULT (now()),
  `updated_at` timestamp(3) NOT NULL DEFAULT (now()),
  `first` varchar(50) DEFAULT '',
  `middle` varchar(50) DEFAULT '',
  `last` varchar(50) DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user`
--

LOCK TABLES `user` WRITE;
/*!40000 ALTER TABLE `user` DISABLE KEYS */;
/*!40000 ALTER TABLE `user` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `verification`
--

DROP TABLE IF EXISTS `verification`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `verification` (
  `id` varchar(36) NOT NULL,
  `identifier` varchar(255) NOT NULL,
  `value` text NOT NULL,
  `expires_at` timestamp(3) NOT NULL,
  `created_at` timestamp(3) NOT NULL DEFAULT (now()),
  `updated_at` timestamp(3) NOT NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  KEY `verification_identifier_idx` (`identifier`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `verification`
--

LOCK TABLES `verification` WRITE;
/*!40000 ALTER TABLE `verification` DISABLE KEYS */;
/*!40000 ALTER TABLE `verification` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-09  8:03:40
