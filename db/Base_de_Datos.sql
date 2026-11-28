-- --------------------------------------------------------
-- Host:                         127.0.0.1
-- Versión del servidor:         8.0.44 - MySQL Community Server - GPL
-- SO del servidor:              Win64
-- HeidiSQL Versión:             12.15.0.7171
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Volcando estructura de base de datos para aritmetica_interactiva
CREATE DATABASE IF NOT EXISTS `aritmetica_interactiva` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `aritmetica_interactiva`;

-- Volcando estructura para tabla aritmetica_interactiva.estudiantes
CREATE TABLE IF NOT EXISTS `estudiantes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  `apellido` varchar(50) NOT NULL,
  `edad` int NOT NULL,
  `numero_documento` varchar(10) NOT NULL,
  `nivel` int DEFAULT '1',
  `puntos` int DEFAULT '0',
  `estrellas` int DEFAULT '0',
  `avatar` varchar(50) DEFAULT 'M',
  `creado_en` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `numero_documento` (`numero_documento`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Volcando datos para la tabla aritmetica_interactiva.estudiantes: ~0 rows (aproximadamente)

-- Volcando estructura para tabla aritmetica_interactiva.operaciones
CREATE TABLE IF NOT EXISTS `operaciones` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  `descripcion` text,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Volcando datos para la tabla aritmetica_interactiva.operaciones: ~4 rows (aproximadamente)
INSERT IGNORE INTO `operaciones` (`id`, `nombre`, `descripcion`) VALUES
	(1, 'Suma', 'Unimos cantidades y sumamos varios valores'),
	(2, 'Resta', 'Encontramos la diferencia o quitamos una cantidad'),
	(3, 'Multiplicación', 'Sumamos el mismo número varias veces'),
	(4, 'División', 'Repartimos una cantidad en partes iguales');

-- Volcando estructura para tabla aritmetica_interactiva.profesores
CREATE TABLE IF NOT EXISTS `profesores` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  `apellido` varchar(50) NOT NULL,
  `correo` varchar(100) NOT NULL,
  `contrasena` varchar(255) NOT NULL,
  `creado_en` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `correo` (`correo`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Volcando datos para la tabla aritmetica_interactiva.profesores: ~1 rows (aproximadamente)
INSERT IGNORE INTO `profesores` (`id`, `nombre`, `apellido`, `correo`, `contrasena`, `creado_en`) VALUES
	(1, 'Administrador', 'Docente', 'profesor@sagrado.edu.co', '$2a$10$Dq4Xtb065IF06QcrddMiVOQBFCE3vMoTsEaSLzVw6CnojxvG8oZLa', '2026-11-18 17:16:29');

-- Volcando estructura para tabla aritmetica_interactiva.progreso_operacion
CREATE TABLE IF NOT EXISTS `progreso_operacion` (
  `id` int NOT NULL AUTO_INCREMENT,
  `estudiante_id` int NOT NULL,
  `operacion_id` int NOT NULL,
  `aciertos` int DEFAULT '0',
  `errores` int DEFAULT '0',
  `estrellas_ganadas` int DEFAULT '0',
  `puntos_ganados` int DEFAULT '0',
  `precision_porcentaje` decimal(5,2) DEFAULT '0.00',
  `fecha_intento` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `estudiante_id` (`estudiante_id`),
  KEY `operacion_id` (`operacion_id`),
  CONSTRAINT `progreso_operacion_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `progreso_operacion_ibfk_2` FOREIGN KEY (`operacion_id`) REFERENCES `operaciones` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Volcando datos para la tabla aritmetica_interactiva.progreso_operacion: ~0 rows (aproximadamente)

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
