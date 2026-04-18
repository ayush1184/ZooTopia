-- MySQL dump 10.13  Distrib 9.6.0, for macos26.2 (arm64)
--
-- Host: 127.0.0.1    Database: zootopia_db
-- ------------------------------------------------------
-- Server version	8.0.45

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
-- Table structure for table `Animal`
--

DROP TABLE IF EXISTS `Animal`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Animal` (
  `animal_id` int NOT NULL AUTO_INCREMENT,
  `enclosure_id` int NOT NULL,
  `common_name` varchar(255) DEFAULT NULL,
  `scientific_name` varchar(255) DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  `birth_date` date DEFAULT NULL,
  `sex` char(1) DEFAULT NULL,
  `health_status` varchar(100) DEFAULT NULL,
  `weight` decimal(10,2) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`animal_id`),
  KEY `fk_animal_enclosure` (`enclosure_id`),
  CONSTRAINT `fk_animal_enclosure` FOREIGN KEY (`enclosure_id`) REFERENCES `Enclosure` (`enclosure_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Animal`
--

LOCK TABLES `Animal` WRITE;
/*!40000 ALTER TABLE `Animal` DISABLE KEYS */;
INSERT INTO `Animal` VALUES (1,1,'Lion','Panthera leo','Simba','2010-01-01','M','Healthy',190.50,1),(2,2,'Tiger','Panthera tigris','Shere Khan','2011-02-08','F','Under observation',225.50,1),(3,3,'Elephant','Loxodonta africana','Martha','2012-03-15','M','Minor issues',5411.00,1),(4,4,'Giraffe','Giraffa camelopardalis','Zazu','2013-04-22','F','Healthy',916.50,1),(5,5,'Gorilla','Gorilla gorilla','Rocco','2014-05-01','M','Under observation',182.00,1),(6,6,'Panda','Ailuropoda melanoleuca','Bao Bao','2015-06-08','F','Minor issues',100.20,1),(7,1,'Polar Bear','Ursus maritimus','Yukon','2016-07-15','M','Healthy',436.20,1),(8,2,'Red Fox','Vulpes vulpes','Ember','2017-08-22','F','Under observation',11.40,1),(9,3,'Lion','Panthera leo','Mufasa','2018-09-01','M','Minor issues',207.00,1),(10,4,'Tiger','Panthera tigris','Amur','2019-10-08','F','Healthy',242.00,1),(11,5,'Elephant','Loxodonta africana','Dumbo','2020-11-15','M','Under observation',5400.00,1),(12,6,'Giraffe','Giraffa camelopardalis','Geoffrey','2021-12-22','F','Minor issues',905.50,1),(13,1,'Gorilla','Gorilla gorilla','Bongo','2022-01-01','M','Healthy',171.00,0),(14,2,'Panda','Ailuropoda melanoleuca','Mei Mei','2023-02-08','F','Healthy',116.70,1),(15,3,'Polar Bear','Ursus maritimus','Nord','2024-03-15','M','Minor issues',452.70,1),(16,4,'Red Fox','Vulpes vulpes','Tod','2025-04-22','F','Healthy',9.40,1),(17,5,'Lion','Panthera leo','Zuri','2010-05-01','M','Under observation',196.00,1),(18,6,'Tiger','Panthera tigris','Tigra','2011-06-08','F','Minor issues',231.00,1);
/*!40000 ALTER TABLE `Animal` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = latin1 */ ;
/*!50003 SET character_set_results = latin1 */ ;
/*!50003 SET collation_connection  = latin1_swedish_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_animal_healthy_notify` AFTER UPDATE ON `Animal` FOR EACH ROW BEGIN
  IF (OLD.health_status IS NULL OR LOWER(OLD.health_status) <> 'healthy')
     AND LOWER(NEW.health_status) = 'healthy' THEN

    INSERT INTO WorkerNotification
           (worker_id, animal_id, sick_report_id, message, created_at)
    SELECT sr.worker_id,
           NEW.animal_id,
           sr.sick_report_id,
           CONCAT(
               NEW.name,
               ' (',
               COALESCE(NEW.common_name, 'unknown species'),
               ') has been treated by the vet and is now Healthy. Ready to return to normal care.'
           ),
           NOW()
    FROM   SickReport sr
    WHERE  sr.animal_id = NEW.animal_id
      AND  sr.status    = 'pending';

    UPDATE SickReport
    SET    status = 'resolved'
    WHERE  animal_id = NEW.animal_id
      AND  status    = 'pending';

  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `Customer`
--

DROP TABLE IF EXISTS `Customer`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Customer` (
  `customer_id` int NOT NULL AUTO_INCREMENT,
  `first_name` varchar(100) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `email` varchar(255) NOT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `registration_date` date NOT NULL,
  `date_of_birth` date NOT NULL,
  PRIMARY KEY (`customer_id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Customer`
--

LOCK TABLES `Customer` WRITE;
/*!40000 ALTER TABLE `Customer` DISABLE KEYS */;
INSERT INTO `Customer` VALUES (1,'Chris','Customer','customer1@zootopia.local','111-111-1111','2026-04-15','1998-05-10'),(2,'Nina','Visitor','customer2@zootopia.local','222-222-2222','2026-04-15','2001-09-21');
/*!40000 ALTER TABLE `Customer` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `CustomerMembership`
--

DROP TABLE IF EXISTS `CustomerMembership`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `CustomerMembership` (
  `membership_id` int NOT NULL AUTO_INCREMENT,
  `customer_id` int NOT NULL,
  `age` varchar(50) NOT NULL,
  `price` int NOT NULL,
  `membership_tier` varchar(100) NOT NULL,
  `start_date` date NOT NULL,
  `benefits` text,
  PRIMARY KEY (`membership_id`),
  KEY `fk_membership_customer` (`customer_id`),
  CONSTRAINT `fk_membership_customer` FOREIGN KEY (`customer_id`) REFERENCES `Customer` (`customer_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `CustomerMembership`
--

LOCK TABLES `CustomerMembership` WRITE;
/*!40000 ALTER TABLE `CustomerMembership` DISABLE KEYS */;
INSERT INTO `CustomerMembership` VALUES (1,2,'Senior',120,'Silver','2026-03-16','Priority entry + store discounts'),(3,1,'Senior',120,'Silver','2026-04-10',NULL),(4,1,'Member',140,'Gold Membership','2026-04-15','Priority entry + extra event tickets');
/*!40000 ALTER TABLE `CustomerMembership` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = latin1 */ ;
/*!50003 SET character_set_results = latin1 */ ;
/*!50003 SET collation_connection  = latin1_swedish_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_membership_expiry_notification` AFTER INSERT ON `CustomerMembership` FOR EACH ROW BEGIN
  DECLARE v_duration INT;
  DECLARE v_end_date DATE;
  DECLARE v_notify_date DATE;

  SELECT duration_months INTO v_duration
  FROM membership_type
  WHERE name = NEW.membership_tier
  AND is_active = 1
  LIMIT 1;

  IF v_duration IS NOT NULL AND v_duration > 0 THEN
    SET v_end_date = DATE_ADD(NEW.start_date, INTERVAL v_duration MONTH);
    SET v_notify_date = DATE_SUB(v_end_date, INTERVAL 7 DAY);

    IF v_notify_date >= CURDATE() THEN
      INSERT INTO CustomerNotification (customer_id, message, is_read, created_at)
      VALUES (
        NEW.customer_id,
        CONCAT('Your ', NEW.membership_tier, ' membership expires on ', v_end_date, '. Renew to keep your benefits!'),
        0,
        v_notify_date
      );
    END IF;
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `CustomerNotification`
--

DROP TABLE IF EXISTS `CustomerNotification`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `CustomerNotification` (
  `notification_id` int NOT NULL AUTO_INCREMENT,
  `customer_id` int NOT NULL,
  `message` text NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  KEY `fk_custnotif_customer` (`customer_id`),
  CONSTRAINT `fk_custnotif_customer` FOREIGN KEY (`customer_id`) REFERENCES `Customer` (`customer_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `CustomerNotification`
--

LOCK TABLES `CustomerNotification` WRITE;
/*!40000 ALTER TABLE `CustomerNotification` DISABLE KEYS */;
INSERT INTO `CustomerNotification` VALUES (1,1,'Your memeberships is expiring in seven days',1,'2026-04-15 22:56:53'),(2,1,'Your Gold Membership membership expires on 2027-04-15. Renew to keep your benefits!',0,'2027-04-08 00:00:00');
/*!40000 ALTER TABLE `CustomerNotification` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Enclosure`
--

DROP TABLE IF EXISTS `Enclosure`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Enclosure` (
  `enclosure_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `enclosure_type` varchar(100) NOT NULL,
  `capacity` int NOT NULL,
  `current_occupancy` int NOT NULL DEFAULT '0',
  `location_zone` varchar(100) NOT NULL,
  `maintenance_cost` decimal(10,2) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`enclosure_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Enclosure`
--

LOCK TABLES `Enclosure` WRITE;
/*!40000 ALTER TABLE `Enclosure` DISABLE KEYS */;
INSERT INTO `Enclosure` VALUES (1,'Savannah Ridge','Savannah',12,2,'Zone A',1200.00,1),(2,'Jungle Canopy','Tropical',10,3,'Zone B',1500.00,1),(3,'Arctic Expanse','Arctic',8,3,'Zone C',2000.00,1),(4,'Temperate Forest','Forest',9,3,'Zone D',1100.00,1),(5,'Woodland Walkthrough','Woodland',14,3,'Zone E',900.00,1),(6,'Wetland Habitat','Wetlands',11,3,'Zone F',1300.00,1);
/*!40000 ALTER TABLE `Enclosure` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Event`
--

DROP TABLE IF EXISTS `Event`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Event` (
  `event_id` int NOT NULL AUTO_INCREMENT,
  `enclosure_id` int NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text,
  `event_datetime` datetime NOT NULL,
  `duration_minutes` int NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`event_id`),
  KEY `fk_event_enclosure` (`enclosure_id`),
  CONSTRAINT `fk_event_enclosure` FOREIGN KEY (`enclosure_id`) REFERENCES `Enclosure` (`enclosure_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Event`
--

LOCK TABLES `Event` WRITE;
/*!40000 ALTER TABLE `Event` DISABLE KEYS */;
INSERT INTO `Event` VALUES (1,1,'Keeper Talk','A quick behind-the-scenes session with the zookeepers.','2026-04-16 10:00:00',20,1),(2,2,'Feeding Frenzy','Watch animals enjoy specially prepared enrichment feeds.','2026-04-17 11:00:00',30,1),(3,3,'Wildlife Yoga (Family Session)','Relax with guided stretches in the garden area.','2026-04-18 12:00:00',25,1),(4,4,'Conservation Spotlight','Learn how we support animals in the wild.','2026-04-19 13:00:00',35,1),(5,5,'Keeper Talk','A quick behind-the-scenes session with the zookeepers.','2026-04-20 10:00:00',20,1),(6,6,'Feeding Frenzy','Watch animals enjoy specially prepared enrichment feeds.','2026-04-21 11:00:00',30,1),(7,1,'Wildlife Yoga (Family Session)','Relax with guided stretches in the garden area.','2026-04-22 12:00:00',25,1),(8,2,'Conservation Spotlight','Learn how we support animals in the wild.','2026-04-23 13:00:00',35,1);
/*!40000 ALTER TABLE `Event` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `FeedingSchedule`
--

DROP TABLE IF EXISTS `FeedingSchedule`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `FeedingSchedule` (
  `feeding_schedule_id` int NOT NULL AUTO_INCREMENT,
  `animal_id` int NOT NULL,
  `worker_id` int NOT NULL,
  `feeding_time` time NOT NULL,
  `food_type` varchar(255) NOT NULL,
  `quantity` decimal(10,2) NOT NULL,
  `frequency` varchar(100) NOT NULL,
  PRIMARY KEY (`feeding_schedule_id`),
  KEY `fk_feed_animal` (`animal_id`),
  KEY `fk_feed_worker` (`worker_id`),
  CONSTRAINT `fk_feed_animal` FOREIGN KEY (`animal_id`) REFERENCES `Animal` (`animal_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_feed_worker` FOREIGN KEY (`worker_id`) REFERENCES `Worker` (`worker_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `FeedingSchedule`
--

LOCK TABLES `FeedingSchedule` WRITE;
/*!40000 ALTER TABLE `FeedingSchedule` DISABLE KEYS */;
INSERT INTO `FeedingSchedule` VALUES (1,1,2,'09:00:00','Premium pellets',1.00,'Daily'),(2,2,2,'15:30:00','Fresh greens',1.75,'Twice daily'),(3,3,2,'09:00:00','Fruit blend',2.50,'Every other day'),(4,4,2,'15:30:00','Meat mix',3.25,'Daily'),(5,5,2,'09:00:00','Bamboo & supplements',4.00,'Twice daily'),(6,6,2,'15:30:00','Premium pellets',4.75,'Every other day'),(7,7,2,'09:00:00','Fresh greens',1.00,'Daily'),(8,8,2,'15:30:00','Fruit blend',1.75,'Twice daily'),(9,9,2,'09:00:00','Meat mix',2.50,'Every other day'),(11,11,2,'09:00:00','Premium pellets',4.00,'Twice daily'),(13,13,2,'09:00:00','Fruit blend',1.00,'Daily'),(14,14,2,'15:30:00','Meat mix',1.75,'Twice daily'),(15,15,2,'09:00:00','Bamboo & supplements',2.50,'Every other day'),(16,16,2,'15:30:00','Premium pellets',3.25,'Daily'),(17,17,2,'09:00:00','Fresh greens',4.00,'Twice daily'),(18,18,2,'15:30:00','Fruit blend',4.75,'Every other day');
/*!40000 ALTER TABLE `FeedingSchedule` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `FoodStand`
--

DROP TABLE IF EXISTS `FoodStand`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `FoodStand` (
  `food_stand_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `location` varchar(255) NOT NULL,
  `opening_time` time NOT NULL,
  `closing_time` time NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`food_stand_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `FoodStand`
--

LOCK TABLES `FoodStand` WRITE;
/*!40000 ALTER TABLE `FoodStand` DISABLE KEYS */;
INSERT INTO `FoodStand` VALUES (1,'Savannah Bites','Zone A Promenade','11:00:00','19:00:00',1),(2,'Arctic Cocoa Cart','Zone C Path','10:00:00','18:00:00',1),(3,'Wetland Nacho Bar','Zone F Boardwalk','11:30:00','20:00:00',1);
/*!40000 ALTER TABLE `FoodStand` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `GiftShop`
--

DROP TABLE IF EXISTS `GiftShop`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `GiftShop` (
  `gift_shop_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `location` varchar(255) NOT NULL,
  `opening_time` time NOT NULL,
  `closing_time` time NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`gift_shop_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `GiftShop`
--

LOCK TABLES `GiftShop` WRITE;
/*!40000 ALTER TABLE `GiftShop` DISABLE KEYS */;
INSERT INTO `GiftShop` VALUES (1,'Aurora Gift Shop','Main Plaza','10:00:00','18:00:00',1),(2,'Jungle Keepsakes','Canopy Walk','09:30:00','17:30:00',1),(3,'Wildlife Wonders','North Gate','10:30:00','19:00:00',1);
/*!40000 ALTER TABLE `GiftShop` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Product`
--

DROP TABLE IF EXISTS `Product`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Product` (
  `product_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `product_price` decimal(10,2) NOT NULL,
  `category` varchar(100) DEFAULT NULL,
  `description` text,
  PRIMARY KEY (`product_id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Product`
--

LOCK TABLES `Product` WRITE;
/*!40000 ALTER TABLE `Product` DISABLE KEYS */;
INSERT INTO `Product` VALUES (1,'Lion Plush',19.99,'Gift','Soft plush toy'),(2,'Giraffe Figurine',12.50,'Gift','Collector figurine'),(3,'Zoo Map Poster',7.50,'Gift','High-quality poster'),(4,'Enclosure Sticker Pack',2.99,'Gift','10-sticker pack'),(5,'Elephant Keychain',5.25,'Gift','Metal keychain'),(6,'Panda Bookmark',3.25,'Gift','Laminated bookmark'),(7,'Savannah Snack Mix',4.50,'Food','Trail snack mix'),(8,'Tropical Fruit Cup',6.75,'Food','Seasonal fruit cup'),(9,'Arctic Hot Cocoa',5.95,'Food','Warm cocoa drink'),(10,'Jungle Jerky',8.50,'Food','Smoky jerky bites'),(11,'Wetland Nachos',7.25,'Food','Cheesy nacho bowl'),(12,'Polar Pop Ice',4.95,'Food','Icy dessert cup');
/*!40000 ALTER TABLE `Product` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `SickReport`
--

DROP TABLE IF EXISTS `SickReport`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `SickReport` (
  `sick_report_id` int NOT NULL AUTO_INCREMENT,
  `animal_id` int NOT NULL,
  `worker_id` int NOT NULL,
  `reported_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `notes` text,
  `status` varchar(50) NOT NULL DEFAULT 'pending',
  PRIMARY KEY (`sick_report_id`),
  KEY `fk_sickreport_animal` (`animal_id`),
  KEY `fk_sickreport_worker` (`worker_id`),
  CONSTRAINT `fk_sickreport_animal` FOREIGN KEY (`animal_id`) REFERENCES `Animal` (`animal_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_sickreport_worker` FOREIGN KEY (`worker_id`) REFERENCES `Worker` (`worker_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `SickReport`
--

LOCK TABLES `SickReport` WRITE;
/*!40000 ALTER TABLE `SickReport` DISABLE KEYS */;
INSERT INTO `SickReport` VALUES (1,14,2,'2026-04-15 23:42:34','Coughing','resolved'),(2,14,2,'2026-04-18 00:54:29','Laying down all day!','resolved');
/*!40000 ALTER TABLE `SickReport` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = latin1 */ ;
/*!50003 SET character_set_results = latin1 */ ;
/*!50003 SET collation_connection  = latin1_swedish_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_sick_report_auto_status` AFTER INSERT ON `SickReport` FOR EACH ROW BEGIN
  -- Update animal health status to Sick
  UPDATE Animal
  SET health_status = 'Sick'
  WHERE animal_id = NEW.animal_id
    AND is_active = 1
    AND health_status NOT IN ('Sick', 'Under observation', 'Injured');

  -- Send notification to all active vets
  INSERT INTO WorkerNotification (worker_id, animal_id, sick_report_id, message)
  SELECT w.worker_id,
         NEW.animal_id,
         NEW.sick_report_id,
         CONCAT('URGENT: Animal "', a.name, '" has been reported sick.')
  FROM Worker w
  JOIN Animal a ON a.animal_id = NEW.animal_id
  WHERE w.is_active = 1
    AND w.role = 'vet';
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `Ticket`
--

DROP TABLE IF EXISTS `Ticket`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Ticket` (
  `ticket_id` int NOT NULL AUTO_INCREMENT,
  `customer_id` int NOT NULL,
  `age` varchar(50) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `valid_days` int NOT NULL,
  `description` text,
  `visit_date` date NOT NULL,
  `date_bought` date NOT NULL,
  `date_expired` date NOT NULL,
  PRIMARY KEY (`ticket_id`),
  KEY `fk_ticket_customer` (`customer_id`),
  CONSTRAINT `fk_ticket_customer` FOREIGN KEY (`customer_id`) REFERENCES `Customer` (`customer_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Ticket`
--

LOCK TABLES `Ticket` WRITE;
/*!40000 ALTER TABLE `Ticket` DISABLE KEYS */;
INSERT INTO `Ticket` VALUES (1,1,'Child',18.99,7,'Enjoy a full day of exhibits and shows.','2026-04-12','2026-04-12','2026-04-18'),(2,2,'Adult',22.49,30,'Perfect for weekend family visits.','2026-04-09','2026-04-09','2026-05-08');
/*!40000 ALTER TABLE `Ticket` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Transaction`
--

DROP TABLE IF EXISTS `Transaction`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Transaction` (
  `transaction_id` int NOT NULL AUTO_INCREMENT,
  `customer_id` int NOT NULL,
  `worker_id` int NOT NULL,
  `gift_shop_id` int DEFAULT NULL,
  `food_stand_id` int DEFAULT NULL,
  `transaction_time` datetime NOT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  PRIMARY KEY (`transaction_id`),
  KEY `fk_tx_customer` (`customer_id`),
  KEY `fk_tx_worker` (`worker_id`),
  KEY `fk_tx_giftshop` (`gift_shop_id`),
  KEY `fk_tx_foodstand` (`food_stand_id`),
  CONSTRAINT `fk_tx_customer` FOREIGN KEY (`customer_id`) REFERENCES `Customer` (`customer_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tx_foodstand` FOREIGN KEY (`food_stand_id`) REFERENCES `FoodStand` (`food_stand_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_tx_giftshop` FOREIGN KEY (`gift_shop_id`) REFERENCES `GiftShop` (`gift_shop_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_tx_worker` FOREIGN KEY (`worker_id`) REFERENCES `Worker` (`worker_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Transaction`
--

LOCK TABLES `Transaction` WRITE;
/*!40000 ALTER TABLE `Transaction` DISABLE KEYS */;
INSERT INTO `Transaction` VALUES (1,1,3,1,1,'2026-04-12 12:15:00',44.99),(2,2,3,NULL,NULL,'2026-04-09 13:15:00',0.00),(3,1,3,3,3,'2026-04-06 14:15:00',57.65),(4,2,3,1,NULL,'2026-04-03 15:15:00',13.49),(5,1,3,NULL,2,'2026-03-31 16:15:00',35.20),(6,2,3,3,NULL,'2026-03-28 12:15:00',80.69);
/*!40000 ALTER TABLE `Transaction` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `TransactionItem`
--

DROP TABLE IF EXISTS `TransactionItem`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `TransactionItem` (
  `transaction_item_id` int NOT NULL AUTO_INCREMENT,
  `transaction_id` int NOT NULL,
  `product_id` int NOT NULL,
  `quantity` int NOT NULL,
  `product_price` decimal(10,2) NOT NULL,
  PRIMARY KEY (`transaction_item_id`),
  KEY `fk_txitem_tx` (`transaction_id`),
  KEY `fk_txitem_product` (`product_id`),
  CONSTRAINT `fk_txitem_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_txitem_tx` FOREIGN KEY (`transaction_id`) REFERENCES `Transaction` (`transaction_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `TransactionItem`
--

LOCK TABLES `TransactionItem` WRITE;
/*!40000 ALTER TABLE `TransactionItem` DISABLE KEYS */;
INSERT INTO `TransactionItem` VALUES (1,1,1,1,19.99),(2,1,2,2,12.50),(3,3,7,3,4.50),(4,3,8,1,6.75),(5,3,9,2,5.95),(6,3,10,3,8.50),(7,4,4,1,2.99),(8,4,5,2,5.25),(9,5,7,2,4.50),(10,5,8,3,6.75),(11,5,9,1,5.95),(12,6,4,3,2.99),(13,6,5,1,5.25),(14,6,6,2,3.25),(15,6,1,3,19.99);
/*!40000 ALTER TABLE `TransactionItem` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `UserAccount`
--

DROP TABLE IF EXISTS `UserAccount`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `UserAccount` (
  `user_account_id` int NOT NULL AUTO_INCREMENT,
  `worker_id` int DEFAULT NULL,
  `customer_id` int DEFAULT NULL,
  `email` varchar(255) NOT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` varchar(50) NOT NULL,
  `last_login` datetime DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`user_account_id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `username` (`username`),
  KEY `fk_user_worker` (`worker_id`),
  KEY `fk_user_customer` (`customer_id`),
  CONSTRAINT `fk_user_customer` FOREIGN KEY (`customer_id`) REFERENCES `Customer` (`customer_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_user_worker` FOREIGN KEY (`worker_id`) REFERENCES `Worker` (`worker_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `UserAccount`
--

LOCK TABLES `UserAccount` WRITE;
/*!40000 ALTER TABLE `UserAccount` DISABLE KEYS */;
INSERT INTO `UserAccount` VALUES (1,1,NULL,'admin1@zootopia.local','admin1','$2b$10$UPLzCPPYwbbekodEb12oAOpSCO78DnB3ZWRGWe6zBX3Kv1gzJMqN2','admin',NULL,1),(2,2,NULL,'worker1@zootopia.local','worker1','$2b$10$UPLzCPPYwbbekodEb12oAOpSCO78DnB3ZWRGWe6zBX3Kv1gzJMqN2','worker',NULL,1),(3,3,NULL,'worker2@zootopia.local','worker2','$2b$10$UPLzCPPYwbbekodEb12oAOpSCO78DnB3ZWRGWe6zBX3Kv1gzJMqN2','worker',NULL,1),(4,4,NULL,'worker3@zootopia.local','worker3','$2b$10$UPLzCPPYwbbekodEb12oAOpSCO78DnB3ZWRGWe6zBX3Kv1gzJMqN2','worker',NULL,1),(5,5,NULL,'worker4@zootopia.local','worker4','$2b$10$UPLzCPPYwbbekodEb12oAOpSCO78DnB3ZWRGWe6zBX3Kv1gzJMqN2','worker',NULL,1),(6,6,NULL,'worker5@zootopia.local','worker5','$2b$10$UPLzCPPYwbbekodEb12oAOpSCO78DnB3ZWRGWe6zBX3Kv1gzJMqN2','worker',NULL,1),(7,7,NULL,'vet1@zootopia.local','vet1','$2b$10$UPLzCPPYwbbekodEb12oAOpSCO78DnB3ZWRGWe6zBX3Kv1gzJMqN2','vet',NULL,1),(8,8,NULL,'vet2@zootopia.local','vet2','$2b$10$UPLzCPPYwbbekodEb12oAOpSCO78DnB3ZWRGWe6zBX3Kv1gzJMqN2','vet',NULL,1),(9,NULL,1,'customer1@zootopia.local','customer1','$2b$10$UPLzCPPYwbbekodEb12oAOpSCO78DnB3ZWRGWe6zBX3Kv1gzJMqN2','customer',NULL,1),(10,NULL,2,'customer2@zootopia.local','customer2','$2b$10$UPLzCPPYwbbekodEb12oAOpSCO78DnB3ZWRGWe6zBX3Kv1gzJMqN2','customer',NULL,1);
/*!40000 ALTER TABLE `UserAccount` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `VetRecord`
--

DROP TABLE IF EXISTS `VetRecord`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `VetRecord` (
  `vet_record_id` int NOT NULL AUTO_INCREMENT,
  `animal_id` int NOT NULL,
  `worker_id` int NOT NULL,
  `visit_date` date NOT NULL,
  `diagnosis` text,
  `treatment` text,
  `notes` text,
  `cost` decimal(10,2) DEFAULT NULL,
  `isUnderTreatment` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`vet_record_id`),
  KEY `fk_vetrecord_animal` (`animal_id`),
  KEY `fk_vetrecord_worker` (`worker_id`),
  CONSTRAINT `fk_vetrecord_animal` FOREIGN KEY (`animal_id`) REFERENCES `Animal` (`animal_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_vetrecord_worker` FOREIGN KEY (`worker_id`) REFERENCES `Worker` (`worker_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `VetRecord`
--

LOCK TABLES `VetRecord` WRITE;
/*!40000 ALTER TABLE `VetRecord` DISABLE KEYS */;
INSERT INTO `VetRecord` VALUES (1,1,7,'2026-04-01','Routine checkup','Hydration therapy and observation','Notes for Simba: follow-up required if symptoms return.',80.00,0),(2,2,7,'2026-03-25','Light dehydration','Topical treatment and follow-up','Notes for Shere Khan: follow-up required if symptoms return.',125.50,0),(3,3,7,'2026-03-18','Minor skin irritation','Dental cleaning scheduled','Notes for Martha: follow-up required if symptoms return.',171.00,0),(4,4,7,'2026-03-11','Dental sensitivity','Diet adjustment for 3 days','Notes for Zazu: follow-up required if symptoms return.',216.50,0),(5,5,7,'2026-03-04','Under observation (behavioral)','Enrichment plan updated','Notes for Rocco: follow-up required if symptoms return.',80.00,0),(6,6,7,'2026-02-25','All clear after treatment','Anti-inflammatory course','Notes for Bao Bao: follow-up required if symptoms return.',125.50,0),(7,7,7,'2026-02-18','Digestive upset - mild','Monitoring only','Notes for Yukon: follow-up required if symptoms return.',171.00,0),(8,8,7,'2026-02-11','Recovered well after enrichment program','Nutritional supplement added','Notes for Ember: follow-up required if symptoms return.',216.50,0),(9,14,7,'2026-04-13','Medication Given','Antibiotics',NULL,10.00,0),(10,14,8,'2026-04-17','Diagnosed Food Poisoning',NULL,NULL,20.00,0);
/*!40000 ALTER TABLE `VetRecord` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Worker`
--

DROP TABLE IF EXISTS `Worker`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Worker` (
  `worker_id` int NOT NULL AUTO_INCREMENT,
  `supervisor_id` int DEFAULT NULL,
  `enclosure_id` int DEFAULT NULL,
  `first_name` varchar(100) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `role` varchar(100) NOT NULL,
  `hire_date` date NOT NULL,
  `salary` decimal(10,2) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`worker_id`),
  KEY `fk_worker_supervisor` (`supervisor_id`),
  KEY `fk_worker_enclosure` (`enclosure_id`),
  CONSTRAINT `fk_worker_enclosure` FOREIGN KEY (`enclosure_id`) REFERENCES `Enclosure` (`enclosure_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_worker_supervisor` FOREIGN KEY (`supervisor_id`) REFERENCES `Worker` (`worker_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Worker`
--

LOCK TABLES `Worker` WRITE;
/*!40000 ALTER TABLE `Worker` DISABLE KEYS */;
INSERT INTO `Worker` VALUES (1,NULL,1,'Ayush','Admin','admin','2026-04-15',90000.00,1),(2,NULL,2,'Zoe','Sheikh','worker','2026-04-15',55000.00,1),(3,NULL,3,'Vera','Vendor','vendor','2026-04-15',50000.00,1),(4,NULL,4,'Maya','Mammals','zookeeper','2026-04-15',52000.00,1),(5,NULL,5,'Sam','Savanna','zookeeper','2026-04-15',53000.00,1),(6,NULL,6,'Rio','Reptiles','zookeeper','2026-04-15',51500.00,1),(7,NULL,1,'Dana','Diaz','vet','2026-04-15',95000.00,1),(8,NULL,2,'Elliot','Evans','vet','2026-04-15',92000.00,1);
/*!40000 ALTER TABLE `Worker` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `WorkerNotification`
--

DROP TABLE IF EXISTS `WorkerNotification`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `WorkerNotification` (
  `notification_id` int NOT NULL AUTO_INCREMENT,
  `worker_id` int NOT NULL,
  `animal_id` int NOT NULL,
  `sick_report_id` int NOT NULL,
  `message` text NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  KEY `fk_notif_worker` (`worker_id`),
  KEY `fk_notif_animal` (`animal_id`),
  KEY `fk_notif_sickreport` (`sick_report_id`),
  CONSTRAINT `fk_notif_animal` FOREIGN KEY (`animal_id`) REFERENCES `Animal` (`animal_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_notif_sickreport` FOREIGN KEY (`sick_report_id`) REFERENCES `SickReport` (`sick_report_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_notif_worker` FOREIGN KEY (`worker_id`) REFERENCES `Worker` (`worker_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `WorkerNotification`
--

LOCK TABLES `WorkerNotification` WRITE;
/*!40000 ALTER TABLE `WorkerNotification` DISABLE KEYS */;
INSERT INTO `WorkerNotification` VALUES (1,7,14,1,'URGENT: Animal \"Mei Mei\" has been reported sick.',1,'2026-04-15 23:42:34'),(2,8,14,1,'URGENT: Animal \"Mei Mei\" has been reported sick.',1,'2026-04-15 23:42:34'),(4,2,14,1,'Mei Mei (Panda) has been treated by the vet and is now Healthy. Ready to return to normal care.',1,'2026-04-15 23:43:33'),(5,7,14,2,'URGENT: Animal \"Mei Mei\" has been reported sick.',1,'2026-04-18 00:54:29'),(6,8,14,2,'URGENT: Animal \"Mei Mei\" has been reported sick.',1,'2026-04-18 00:54:29'),(8,2,14,2,'Mei Mei (Panda) has been treated by the vet and is now Healthy. Ready to return to normal care.',1,'2026-04-18 00:54:58');
/*!40000 ALTER TABLE `WorkerNotification` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `membership_type`
--

DROP TABLE IF EXISTS `membership_type`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `membership_type` (
  `membership_type_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `price` decimal(10,2) DEFAULT NULL,
  `duration_months` int DEFAULT NULL,
  `benefits` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`membership_type_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `membership_type`
--

LOCK TABLES `membership_type` WRITE;
/*!40000 ALTER TABLE `membership_type` DISABLE KEYS */;
INSERT INTO `membership_type` VALUES (1,'Silver Membership',180.00,12,'Discounts at gift shops and events',1),(2,'Gold Membership',320.00,12,'Priority entry + extra event tickets',1),(3,'Platinum Membership',520.00,12,'Behind-the-scenes experiences',1);
/*!40000 ALTER TABLE `membership_type` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `species`
--

DROP TABLE IF EXISTS `species`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `species` (
  `species_id` int NOT NULL AUTO_INCREMENT,
  `common_name` varchar(255) NOT NULL,
  `scientific_name` varchar(255) NOT NULL,
  `conservation_status` varchar(100) DEFAULT NULL,
  `diet_type` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`species_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `species`
--

LOCK TABLES `species` WRITE;
/*!40000 ALTER TABLE `species` DISABLE KEYS */;
INSERT INTO `species` VALUES (1,'Lion','Panthera leo','Vulnerable','Carnivore',1),(2,'Tiger','Panthera tigris','Endangered','Carnivore',1),(3,'Elephant','Loxodonta africana','Vulnerable','Herbivore',1),(4,'Giraffe','Giraffa camelopardalis','Near Threatened','Herbivore',1),(5,'Gorilla','Gorilla gorilla','Critically Endangered','Herbivore',1),(6,'Panda','Ailuropoda melanoleuca','Vulnerable','Herbivore',1),(7,'Polar Bear','Ursus maritimus','Vulnerable','Carnivore',1),(8,'Red Fox','Vulpes vulpes','Least Concern','Omnivore',1);
/*!40000 ALTER TABLE `species` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ticket_type`
--

DROP TABLE IF EXISTS `ticket_type`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ticket_type` (
  `ticket_type_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `price` decimal(10,2) DEFAULT NULL,
  `valid_days` int DEFAULT NULL,
  `description` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`ticket_type_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ticket_type`
--

LOCK TABLES `ticket_type` WRITE;
/*!40000 ALTER TABLE `ticket_type` DISABLE KEYS */;
INSERT INTO `ticket_type` VALUES (1,'Standard Entry',25.00,1,'Single-day access to zoo grounds',1),(2,'Family Pass',85.00,2,'Two-day access for families',1),(3,'Annual Member',240.00,365,'Year-long admission with benefits',1);
/*!40000 ALTER TABLE `ticket_type` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `v_animal_health_summary`
--

DROP TABLE IF EXISTS `v_animal_health_summary`;
/*!50001 DROP VIEW IF EXISTS `v_animal_health_summary`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_animal_health_summary` AS SELECT 
 1 AS `animal_id`,
 1 AS `animal_name`,
 1 AS `species`,
 1 AS `enclosure_name`,
 1 AS `health_status`,
 1 AS `latest_visit_date`,
 1 AS `latest_diagnosis`,
 1 AS `latest_treatment`,
 1 AS `total_vet_spend`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_revenue_breakdown_by_venue`
--

DROP TABLE IF EXISTS `v_revenue_breakdown_by_venue`;
/*!50001 DROP VIEW IF EXISTS `v_revenue_breakdown_by_venue`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_revenue_breakdown_by_venue` AS SELECT 
 1 AS `venue_type`,
 1 AS `venue_id`,
 1 AS `venue_name`,
 1 AS `total_revenue`,
 1 AS `top_product_id`,
 1 AS `top_product_name`,
 1 AS `top_product_qty`,
 1 AS `top_product_revenue`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_worker_workload`
--

DROP TABLE IF EXISTS `v_worker_workload`;
/*!50001 DROP VIEW IF EXISTS `v_worker_workload`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_worker_workload` AS SELECT 
 1 AS `worker_id`,
 1 AS `worker_name`,
 1 AS `role`,
 1 AS `enclosure_name`,
 1 AS `feeding_schedule_count`,
 1 AS `vet_record_count`,
 1 AS `events_count`,
 1 AS `total_responsibilities`*/;
SET character_set_client = @saved_cs_client;

--
-- Dumping routines for database 'zootopia_db'
--
--
-- WARNING: can't read the INFORMATION_SCHEMA.libraries table. It's most probably an old server 8.0.45.
--

--
-- Final view structure for view `v_animal_health_summary`
--

/*!50001 DROP VIEW IF EXISTS `v_animal_health_summary`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = latin1 */;
/*!50001 SET character_set_results     = latin1 */;
/*!50001 SET collation_connection      = latin1_swedish_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_animal_health_summary` AS select `a`.`animal_id` AS `animal_id`,`a`.`name` AS `animal_name`,`a`.`common_name` AS `species`,`e`.`name` AS `enclosure_name`,`a`.`health_status` AS `health_status`,`vr_latest`.`visit_date` AS `latest_visit_date`,`vr_latest`.`diagnosis` AS `latest_diagnosis`,`vr_latest`.`treatment` AS `latest_treatment`,coalesce(`total`.`total_vet_spend`,0) AS `total_vet_spend` from (((`Animal` `a` join `Enclosure` `e` on((`e`.`enclosure_id` = `a`.`enclosure_id`))) left join (select `ranked`.`animal_id` AS `animal_id`,`ranked`.`visit_date` AS `visit_date`,`ranked`.`diagnosis` AS `diagnosis`,`ranked`.`treatment` AS `treatment` from (select `vr`.`animal_id` AS `animal_id`,`vr`.`visit_date` AS `visit_date`,`vr`.`diagnosis` AS `diagnosis`,`vr`.`treatment` AS `treatment`,row_number() OVER (PARTITION BY `vr`.`animal_id` ORDER BY `vr`.`visit_date` desc,`vr`.`vet_record_id` desc )  AS `rn` from `VetRecord` `vr`) `ranked` where (`ranked`.`rn` = 1)) `vr_latest` on((`vr_latest`.`animal_id` = `a`.`animal_id`))) left join (select `VetRecord`.`animal_id` AS `animal_id`,sum(coalesce(`VetRecord`.`cost`,0)) AS `total_vet_spend` from `VetRecord` group by `VetRecord`.`animal_id`) `total` on((`total`.`animal_id` = `a`.`animal_id`))) where ((`a`.`is_active` = 1) and (`e`.`is_active` = 1)) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_revenue_breakdown_by_venue`
--

/*!50001 DROP VIEW IF EXISTS `v_revenue_breakdown_by_venue`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = latin1 */;
/*!50001 SET character_set_results     = latin1 */;
/*!50001 SET collation_connection      = latin1_swedish_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_revenue_breakdown_by_venue` AS with `sales` as (select (case when (`t`.`gift_shop_id` is not null) then 'GiftShop' when (`t`.`food_stand_id` is not null) then 'FoodStand' else 'Unknown' end) AS `venue_type`,coalesce(`t`.`gift_shop_id`,`t`.`food_stand_id`) AS `venue_id`,coalesce(`gs`.`name`,`fs`.`name`) AS `venue_name`,`ti`.`product_id` AS `product_id`,sum(`ti`.`quantity`) AS `qty_sold`,sum((`ti`.`quantity` * `ti`.`product_price`)) AS `product_revenue` from (((`Transaction` `t` join `TransactionItem` `ti` on((`ti`.`transaction_id` = `t`.`transaction_id`))) left join `GiftShop` `gs` on(((`gs`.`gift_shop_id` = `t`.`gift_shop_id`) and (`gs`.`is_active` = 1)))) left join `FoodStand` `fs` on(((`fs`.`food_stand_id` = `t`.`food_stand_id`) and (`fs`.`is_active` = 1)))) where (((`t`.`gift_shop_id` is not null) or (`t`.`food_stand_id` is not null)) and (((`t`.`gift_shop_id` is not null) and (`gs`.`gift_shop_id` is not null)) or ((`t`.`food_stand_id` is not null) and (`fs`.`food_stand_id` is not null)))) group by (case when (`t`.`gift_shop_id` is not null) then 'GiftShop' when (`t`.`food_stand_id` is not null) then 'FoodStand' else 'Unknown' end),coalesce(`t`.`gift_shop_id`,`t`.`food_stand_id`),coalesce(`gs`.`name`,`fs`.`name`),`ti`.`product_id`), `totals` as (select `sales`.`venue_type` AS `venue_type`,`sales`.`venue_id` AS `venue_id`,`sales`.`venue_name` AS `venue_name`,sum(`sales`.`product_revenue`) AS `total_revenue` from `sales` group by `sales`.`venue_type`,`sales`.`venue_id`,`sales`.`venue_name`), `ranked` as (select `s`.`venue_type` AS `venue_type`,`s`.`venue_id` AS `venue_id`,`s`.`venue_name` AS `venue_name`,`s`.`product_id` AS `product_id`,`s`.`qty_sold` AS `qty_sold`,`s`.`product_revenue` AS `product_revenue`,rank() OVER (PARTITION BY `s`.`venue_type`,`s`.`venue_id` ORDER BY `s`.`qty_sold` desc )  AS `rnk` from `sales` `s`) select `t`.`venue_type` AS `venue_type`,`t`.`venue_id` AS `venue_id`,`t`.`venue_name` AS `venue_name`,`t`.`total_revenue` AS `total_revenue`,`r`.`product_id` AS `top_product_id`,`p`.`name` AS `top_product_name`,`r`.`qty_sold` AS `top_product_qty`,`r`.`product_revenue` AS `top_product_revenue` from ((`totals` `t` join `ranked` `r` on(((`r`.`venue_type` = `t`.`venue_type`) and (`r`.`venue_id` = `t`.`venue_id`) and (`r`.`venue_name` = `t`.`venue_name`) and (`r`.`rnk` = 1)))) left join `Product` `p` on((`p`.`product_id` = `r`.`product_id`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_worker_workload`
--

/*!50001 DROP VIEW IF EXISTS `v_worker_workload`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = latin1 */;
/*!50001 SET character_set_results     = latin1 */;
/*!50001 SET collation_connection      = latin1_swedish_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_worker_workload` AS select `w`.`worker_id` AS `worker_id`,concat(`w`.`first_name`,' ',`w`.`last_name`) AS `worker_name`,`w`.`role` AS `role`,`enc`.`name` AS `enclosure_name`,coalesce(`fs_cnt`.`feeding_schedule_count`,0) AS `feeding_schedule_count`,coalesce(`vr_cnt`.`vet_record_count`,0) AS `vet_record_count`,coalesce(`ev_cnt`.`events_count`,0) AS `events_count`,((coalesce(`fs_cnt`.`feeding_schedule_count`,0) + coalesce(`vr_cnt`.`vet_record_count`,0)) + coalesce(`ev_cnt`.`events_count`,0)) AS `total_responsibilities` from ((((`Worker` `w` left join `Enclosure` `enc` on((`enc`.`enclosure_id` = `w`.`enclosure_id`))) left join (select `FeedingSchedule`.`worker_id` AS `worker_id`,count(0) AS `feeding_schedule_count` from `FeedingSchedule` group by `FeedingSchedule`.`worker_id`) `fs_cnt` on((`fs_cnt`.`worker_id` = `w`.`worker_id`))) left join (select `VetRecord`.`worker_id` AS `worker_id`,count(0) AS `vet_record_count` from `VetRecord` group by `VetRecord`.`worker_id`) `vr_cnt` on((`vr_cnt`.`worker_id` = `w`.`worker_id`))) left join (select `Event`.`enclosure_id` AS `enclosure_id`,count(0) AS `events_count` from `Event` where (`Event`.`is_active` = 1) group by `Event`.`enclosure_id`) `ev_cnt` on((`ev_cnt`.`enclosure_id` = `w`.`enclosure_id`))) where (`w`.`is_active` = 1) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-17 20:53:38
