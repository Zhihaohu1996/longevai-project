-- DB-enforced idempotency for engine-raised alerts: `openKey` is
-- `${orgId}:${residentId}:${ruleCode}` while the alert is OPEN and NULL once it
-- leaves OPEN. Concurrent evaluations can both pass the app-level dup check,
-- but only one insert survives this unique index (MySQL allows multiple NULLs).
ALTER TABLE `alerts` ADD COLUMN `openKey` VARCHAR(140) NULL;

CREATE UNIQUE INDEX `alerts_openKey_key` ON `alerts`(`openKey`);
