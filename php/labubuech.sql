-- Tabelle fürs Labubuech
-- In phpMyAdmin die Datenbank wählen, Reiter «SQL», alles einfügen, «OK».
-- Gibt es die Tabelle schon, passiert nichts.

CREATE TABLE IF NOT EXISTS `labubuech` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, -- in UTC
  `name` VARCHAR(24) NOT NULL,
  `message` TEXT NOT NULL,
  `hidden` TINYINT(1) NOT NULL DEFAULT 0, -- 1 = ausgeblendet
  `visitor` CHAR(64) NOT NULL,            -- Hash vom Besucher-Cookie, keine IP-Adresse
  PRIMARY KEY (`id`),
  KEY `visitor_day` (`visitor`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
