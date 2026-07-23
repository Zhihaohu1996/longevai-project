-- One ACTIVE care cycle per resident, enforced at the DB (activeKey = residentId
-- while ACTIVE, NULL otherwise; MySQL permits many NULLs in a unique index).
-- Also make cycleNumber unique per resident. Closes the check-then-create race.
ALTER TABLE `care_cycles` ADD COLUMN `activeKey` VARCHAR(40) NULL;

-- Backfill existing ACTIVE cycles so the invariant holds for seeded data too.
UPDATE `care_cycles` SET `activeKey` = `residentId` WHERE `status` = 'ACTIVE';

CREATE UNIQUE INDEX `care_cycles_activeKey_key` ON `care_cycles`(`activeKey`);
CREATE UNIQUE INDEX `care_cycles_residentId_cycleNumber_key` ON `care_cycles`(`residentId`, `cycleNumber`);
