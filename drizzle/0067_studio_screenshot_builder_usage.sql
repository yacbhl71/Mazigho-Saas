-- Operator-only aggregate usage counter for Studio screenshot-to-store draft generation.
-- Persists only userId, periodKey (YYYY-MM-DD or YYYY-MM) and requestCount:
-- zero screenshot bytes, zero prompts, zero generated HTML/CSS, zero store data.
CREATE TABLE IF NOT EXISTS `studioScreenshotBuilderUsage` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `periodKey` varchar(10) NOT NULL,
  `requestCount` int NOT NULL DEFAULT 0,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `studio_screenshot_builder_usage_user_period_unique` (`userId`, `periodKey`),
  KEY `studio_screenshot_builder_usage_user_period_idx` (`userId`, `periodKey`)
);
