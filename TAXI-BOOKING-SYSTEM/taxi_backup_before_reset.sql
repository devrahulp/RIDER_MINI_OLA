-- MySQL dump 10.13  Distrib 8.4.13, for Linux (x86_64)
--
-- Host: localhost    Database: TaxiBookingDB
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
-- Table structure for table `Driver`
--

DROP TABLE IF EXISTS `Driver`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Driver` (
  `driver_id` int NOT NULL AUTO_INCREMENT,
  `driver_name` varchar(100) NOT NULL,
  `phone` varchar(15) NOT NULL,
  `license_number` varchar(30) NOT NULL,
  `rating` decimal(3,2) DEFAULT '5.00',
  `is_available` tinyint(1) DEFAULT '1',
  `locked_until` datetime DEFAULT NULL,
  PRIMARY KEY (`driver_id`),
  UNIQUE KEY `phone` (`phone`),
  UNIQUE KEY `license_number` (`license_number`),
  CONSTRAINT `Driver_chk_1` CHECK ((`rating` between 0 and 5))
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Driver`
--

LOCK TABLES `Driver` WRITE;
/*!40000 ALTER TABLE `Driver` DISABLE KEYS */;
INSERT INTO `Driver` VALUES (1,'Arun Kumar','9876500001','KA012026001',4.80,0,'2026-12-09 19:10:34'),(2,'Ramesh Gowda','9876500002','KA012026002',4.50,0,'2026-12-09 19:12:21'),(3,'Suresh Babu','9876500003','KA012026003',4.20,0,'2026-12-09 19:12:21'),(4,'Manoj Kumar','9876500004','KA012026004',4.90,0,NULL),(5,'Kiran Raj','9876500005','KA012026005',3.90,1,NULL),(6,'Vijay Shetty','9876500006','KA012026006',4.60,0,NULL),(7,'Naveen Kumar','9876500007','KA012026007',4.10,0,'2026-12-09 19:12:21'),(8,'Prakash M','9876500008','KA012026008',4.70,0,'2026-12-09 19:10:02'),(9,'Darshan R','9876500009','KA012026009',3.80,0,'2026-12-09 19:12:21'),(10,'Santosh H','9876500010','KA012026010',4.40,0,'2026-12-09 19:12:21');
/*!40000 ALTER TABLE `Driver` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Ride`
--

DROP TABLE IF EXISTS `Ride`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Ride` (
  `ride_id` int NOT NULL AUTO_INCREMENT,
  `rider_id` int NOT NULL,
  `driver_id` int DEFAULT NULL,
  `category_id` int NOT NULL,
  `pickup_location` varchar(255) NOT NULL,
  `drop_location` varchar(255) NOT NULL,
  `pickup_latitude` decimal(10,7) NOT NULL,
  `pickup_longitude` decimal(10,7) NOT NULL,
  `drop_latitude` decimal(10,7) NOT NULL,
  `drop_longitude` decimal(10,7) NOT NULL,
  `distance_km` decimal(8,2) NOT NULL,
  `estimated_duration_min` int NOT NULL,
  `fare` decimal(10,2) NOT NULL,
  `ride_status` enum('REQUESTED','ASSIGNED','IN_PROGRESS','COMPLETED','CANCELLED') DEFAULT 'REQUESTED',
  `payment_mode` enum('CASH','UPI','CARD') NOT NULL,
  `booking_time` datetime DEFAULT CURRENT_TIMESTAMP,
  `start_time` datetime DEFAULT NULL,
  `completion_time` datetime DEFAULT NULL,
  PRIMARY KEY (`ride_id`),
  KEY `rider_id` (`rider_id`),
  KEY `driver_id` (`driver_id`),
  KEY `category_id` (`category_id`),
  CONSTRAINT `Ride_ibfk_1` FOREIGN KEY (`rider_id`) REFERENCES `Rider` (`rider_id`),
  CONSTRAINT `Ride_ibfk_2` FOREIGN KEY (`driver_id`) REFERENCES `Driver` (`driver_id`),
  CONSTRAINT `Ride_ibfk_3` FOREIGN KEY (`category_id`) REFERENCES `VehicleCategory` (`category_id`),
  CONSTRAINT `Ride_chk_1` CHECK ((`distance_km` > 0)),
  CONSTRAINT `Ride_chk_2` CHECK ((`estimated_duration_min` > 0)),
  CONSTRAINT `Ride_chk_3` CHECK ((`fare` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=37 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Ride`
--

LOCK TABLES `Ride` WRITE;
/*!40000 ALTER TABLE `Ride` DISABLE KEYS */;
INSERT INTO `Ride` VALUES (1,1,1,1,'SIT College','Tumkur Bus Stand',13.3370000,77.1170000,13.3420000,77.1020000,4.50,9,94.00,'COMPLETED','UPI','2026-12-01 09:00:00','2026-12-01 09:05:00','2026-12-01 09:20:00'),(2,2,2,2,'Tumkur Railway Station','SIT College',13.3400000,77.1020000,13.3370000,77.1170000,5.00,10,135.00,'COMPLETED','CASH','2026-12-01 10:00:00','2026-12-01 10:05:00','2026-12-01 10:25:00'),(3,3,3,3,'Tumkur Bus Stand','Kyathsandra',13.3420000,77.1020000,13.3500000,77.1200000,7.00,14,240.00,'COMPLETED','CARD','2026-12-01 11:00:00','2026-12-01 11:05:00','2026-12-01 11:30:00'),(4,4,4,1,'SIT College','Tumkur Railway Station',13.3370000,77.1170000,13.3400000,77.1020000,4.00,8,88.00,'COMPLETED','UPI','2026-12-02 09:00:00','2026-12-02 09:05:00','2026-12-02 09:18:00'),(5,5,5,2,'Kyathsandra','Tumkur Bus Stand',13.3500000,77.1200000,13.3420000,77.1020000,6.00,12,150.00,'COMPLETED','CASH','2026-12-02 10:00:00','2026-12-02 10:05:00','2026-12-02 10:25:00'),(6,6,6,4,'SIT College','Tumkur Market',13.3370000,77.1170000,13.3450000,77.1100000,3.00,6,52.00,'COMPLETED','UPI','2026-12-02 11:00:00','2026-12-02 11:05:00','2026-12-02 11:15:00'),(7,7,1,1,'Tumkur Market','SIT College',13.3450000,77.1100000,13.3370000,77.1170000,4.00,8,88.00,'COMPLETED','CARD','2026-12-03 09:00:00','2026-12-03 09:05:00','2026-12-03 09:20:00'),(8,8,2,5,'Tumkur Bus Stand','Kyathsandra',13.3420000,77.1020000,13.3500000,77.1200000,7.00,14,295.00,'COMPLETED','UPI','2026-12-03 10:00:00','2026-12-03 10:05:00','2026-12-03 10:30:00'),(9,9,3,2,'SIT College','Tumkur Market',13.3370000,77.1170000,13.3450000,77.1100000,3.50,7,112.50,'CANCELLED','CASH','2026-12-03 11:00:00',NULL,NULL),(10,10,4,3,'Tumkur Railway Station','Kyathsandra',13.3400000,77.1020000,13.3500000,77.1200000,8.00,16,260.00,'COMPLETED','CARD','2026-12-04 09:00:00','2026-12-04 09:05:00','2026-12-04 09:35:00'),(11,1,5,1,'SIT College','Tumkur Bus Stand',13.3370000,77.1170000,13.3420000,77.1020000,4.50,9,94.00,'COMPLETED','UPI','2026-12-04 10:00:00','2026-12-04 10:05:00','2026-12-04 10:20:00'),(12,2,6,2,'Tumkur Market','Railway Station',13.3450000,77.1100000,13.3400000,77.1020000,5.50,11,142.50,'CANCELLED','CASH','2026-12-04 11:00:00',NULL,NULL),(13,3,1,3,'SIT College','Kyathsandra',13.3370000,77.1170000,13.3500000,77.1200000,6.50,13,230.00,'COMPLETED','CARD','2026-12-05 09:00:00','2026-12-05 09:05:00','2026-12-05 09:30:00'),(14,4,2,1,'Tumkur Bus Stand','SIT College',13.3420000,77.1020000,13.3370000,77.1170000,4.50,9,94.00,'COMPLETED','UPI','2026-12-05 10:00:00','2026-12-05 10:05:00','2026-12-05 10:20:00'),(15,5,3,2,'Kyathsandra','Tumkur Market',13.3500000,77.1200000,13.3450000,77.1100000,6.00,12,150.00,'COMPLETED','CASH','2026-12-05 11:00:00','2026-12-05 11:05:00','2026-12-05 11:25:00'),(16,6,4,4,'Tumkur Market','SIT College',13.3450000,77.1100000,13.3370000,77.1170000,3.00,6,52.00,'ASSIGNED','UPI','2026-12-06 09:00:00',NULL,NULL),(17,7,8,1,'SIT College','Tumkur Railway Station',13.3370000,77.1170000,13.3400000,77.1020000,4.00,8,88.00,'ASSIGNED','CASH','2026-12-06 10:00:00',NULL,NULL),(18,8,5,2,'Tumkur Bus Stand','Kyathsandra',13.3420000,77.1020000,13.3500000,77.1200000,6.50,13,157.50,'IN_PROGRESS','CARD','2026-12-06 11:00:00','2026-12-06 11:05:00',NULL),(19,9,7,1,'Tumkur Railway Station','SIT College',13.3400000,77.1020000,13.3370000,77.1170000,4.50,9,94.00,'COMPLETED','UPI','2026-12-07 09:00:00','2026-12-07 09:05:00','2026-12-07 09:20:00'),(20,10,8,3,'SIT College','Tumkur Bus Stand',13.3370000,77.1170000,13.3420000,77.1020000,5.00,10,200.00,'COMPLETED','CASH','2026-12-07 10:00:00','2026-12-07 10:05:00','2026-12-07 10:25:00'),(21,1,1,1,'SIT Tumkur','Tumkur Bus Stand',13.3409000,77.1010000,13.3370000,77.1170000,1.78,4,61.36,'COMPLETED','UPI','2026-12-09 17:28:04','2026-12-09 17:38:51','2026-12-09 17:38:54'),(22,1,NULL,4,'Tumakuru, Tumkur taluk, Tumakuru, Karnataka, 572101, India','Tumakuru, Tumkur taluk, Tumakuru, Karnataka, 572101, India',13.3290762,77.0929548,13.3238980,77.1166380,2.63,6,48.67,'REQUESTED','CASH','2026-12-09 18:32:51',NULL,NULL),(23,1,1,4,'Tumakuru, Tumkur taluk, Tumakuru, Karnataka, 572101, India','Tumakuru, Tumkur taluk, Tumakuru, Karnataka, 572101, India',13.3290762,77.0929548,13.3239398,77.1041109,1.34,3,37.06,'COMPLETED','CASH','2026-12-09 18:34:14','2026-12-09 18:36:41','2026-12-09 18:36:56'),(24,4,NULL,4,'Tumakuru, Tumkur taluk, Tumakuru, Karnataka, 572101, India','Tumakuru, Tumkur taluk, Tumakuru, Karnataka, 572101, India',13.3290762,77.0929548,13.3239398,77.1041109,1.34,3,37.06,'REQUESTED','CASH','2026-12-09 18:34:37',NULL,NULL),(25,7,NULL,3,'Tumakuru, Tumkur taluk, Tumakuru, Karnataka, 572101, India','Tumakuru, Tumkur taluk, Tumakuru, Karnataka, 572101, India',13.3290762,77.0929548,13.3239398,77.1041109,1.34,3,126.80,'REQUESTED','CASH','2026-12-09 18:34:48',NULL,NULL),(26,1,1,4,'Auto-assignment verification pickup','Auto-assignment verification destination',12.9716000,77.5946000,12.9352000,77.6245000,5.18,11,71.62,'ASSIGNED','CASH','2026-12-09 18:59:34',NULL,NULL),(27,1,NULL,4,'Concurrent test pickup 2','Concurrent test drop 2',12.9716200,77.5946000,12.9352000,77.6245000,5.19,11,71.71,'REQUESTED','CASH','2026-12-09 19:01:21',NULL,NULL),(28,1,8,4,'Concurrent test pickup 1','Concurrent test drop 1',12.9716100,77.5946000,12.9352000,77.6245000,5.19,11,71.71,'COMPLETED','CASH','2026-12-09 19:01:21','2026-12-09 19:02:02','2026-12-09 19:02:02'),(29,1,9,4,'Concurrent test pickup 7','Concurrent test drop 7',12.9716700,77.5946000,12.9352000,77.6245000,5.19,11,71.71,'ASSIGNED','CASH','2026-12-09 19:01:21',NULL,NULL),(30,1,7,4,'Concurrent test pickup 6','Concurrent test drop 6',12.9716600,77.5946000,12.9352000,77.6245000,5.19,11,71.71,'ASSIGNED','CASH','2026-12-09 19:01:21',NULL,NULL),(31,1,NULL,4,'Concurrent test pickup 5','Concurrent test drop 5',12.9716500,77.5946000,12.9352000,77.6245000,5.19,11,71.71,'REQUESTED','CASH','2026-12-09 19:01:21',NULL,NULL),(32,1,2,4,'Concurrent test pickup 3','Concurrent test drop 3',12.9716300,77.5946000,12.9352000,77.6245000,5.19,11,71.71,'ASSIGNED','CASH','2026-12-09 19:01:21',NULL,NULL),(33,1,NULL,4,'Concurrent test pickup 0','Concurrent test drop 0',12.9716000,77.5946000,12.9352000,77.6245000,5.18,11,71.62,'REQUESTED','CASH','2026-12-09 19:01:21',NULL,NULL),(34,1,10,4,'Concurrent test pickup 4','Concurrent test drop 4',12.9716400,77.5946000,12.9352000,77.6245000,5.19,11,71.71,'ASSIGNED','CASH','2026-12-09 19:01:21',NULL,NULL),(35,1,3,4,'Concurrent test pickup 8','Concurrent test drop 8',12.9716800,77.5946000,12.9352000,77.6245000,5.19,11,71.71,'ASSIGNED','CASH','2026-12-09 19:01:21',NULL,NULL),(36,1,NULL,2,'Tumakuru, Tumkur taluk, Tumakuru, Karnataka, 572101, India','Tumakuru, Tumkur taluk, Tumakuru, Karnataka, 572101, India',13.3331686,77.0880655,13.3299114,77.0917503,0.54,2,68.10,'REQUESTED','UPI','2026-12-09 19:22:59',NULL,NULL);
/*!40000 ALTER TABLE `Ride` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Rider`
--

DROP TABLE IF EXISTS `Rider`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Rider` (
  `rider_id` int NOT NULL AUTO_INCREMENT,
  `rider_name` varchar(100) NOT NULL,
  `phone` varchar(15) NOT NULL,
  `email` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`rider_id`),
  UNIQUE KEY `phone` (`phone`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Rider`
--

LOCK TABLES `Rider` WRITE;
/*!40000 ALTER TABLE `Rider` DISABLE KEYS */;
INSERT INTO `Rider` VALUES (1,'Rahul Sharma','9123400001','rahul@gmail.com'),(2,'Priya Rao','9123400002','priya@gmail.com'),(3,'Amit Kumar','9123400003','amit@gmail.com'),(4,'Sneha Reddy','9123400004','sneha@gmail.com'),(5,'Vikas Gowda','9123400005','vikas@gmail.com'),(6,'Ananya S','9123400006','ananya@gmail.com'),(7,'Karthik M','9123400007','karthik@gmail.com'),(8,'Divya P','9123400008','divya@gmail.com'),(9,'Rohit N','9123400009','rohit@gmail.com'),(10,'Meghana K','9123400010','meghana@gmail.com');
/*!40000 ALTER TABLE `Rider` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `VehicleCategory`
--

DROP TABLE IF EXISTS `VehicleCategory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `VehicleCategory` (
  `category_id` int NOT NULL AUTO_INCREMENT,
  `category_name` varchar(50) NOT NULL,
  `base_fare` decimal(10,2) NOT NULL,
  `fare_per_km` decimal(10,2) NOT NULL,
  `capacity` int NOT NULL,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `category_name` (`category_name`),
  CONSTRAINT `VehicleCategory_chk_1` CHECK ((`base_fare` >= 0)),
  CONSTRAINT `VehicleCategory_chk_2` CHECK ((`fare_per_km` >= 0)),
  CONSTRAINT `VehicleCategory_chk_3` CHECK ((`capacity` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `VehicleCategory`
--

LOCK TABLES `VehicleCategory` WRITE;
/*!40000 ALTER TABLE `VehicleCategory` DISABLE KEYS */;
INSERT INTO `VehicleCategory` VALUES (1,'Mini',40.00,12.00,4),(2,'Sedan',60.00,15.00,4),(3,'SUV',100.00,20.00,6),(4,'Auto',25.00,9.00,3),(5,'Premium',120.00,25.00,4);
/*!40000 ALTER TABLE `VehicleCategory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `vw_driver_earnings`
--

DROP TABLE IF EXISTS `vw_driver_earnings`;
/*!50001 DROP VIEW IF EXISTS `vw_driver_earnings`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_driver_earnings` AS SELECT 
 1 AS `driver_id`,
 1 AS `driver_name`,
 1 AS `total_completed_rides`,
 1 AS `total_earnings`,
 1 AS `average_fare`*/;
SET character_set_client = @saved_cs_client;

--
-- Final view structure for view `vw_driver_earnings`
--

/*!50001 DROP VIEW IF EXISTS `vw_driver_earnings`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = latin1 */;
/*!50001 SET character_set_results     = latin1 */;
/*!50001 SET collation_connection      = latin1_swedish_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `vw_driver_earnings` AS select `d`.`driver_id` AS `driver_id`,`d`.`driver_name` AS `driver_name`,count(`r`.`ride_id`) AS `total_completed_rides`,coalesce(sum(`r`.`fare`),0) AS `total_earnings`,coalesce(avg(`r`.`fare`),0) AS `average_fare` from (`Driver` `d` left join `Ride` `r` on(((`d`.`driver_id` = `r`.`driver_id`) and (`r`.`ride_status` = 'COMPLETED')))) group by `d`.`driver_id`,`d`.`driver_name` */;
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

-- Dump completed on 2026-12-09 19:26:03
