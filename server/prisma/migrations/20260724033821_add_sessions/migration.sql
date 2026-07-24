-- CreateTable
CREATE TABLE `sessions` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `residentId` VARCHAR(191) NOT NULL,
    `type` ENUM('PHYSIO', 'PSYCH', 'MEDICAL', 'NUTRITION', 'ACTIVITY', 'FAMILY_VISIT') NOT NULL,
    `title` VARCHAR(120) NOT NULL,
    `scheduledAt` DATETIME(3) NOT NULL,
    `durationMin` INTEGER NOT NULL DEFAULT 30,
    `status` ENUM('SCHEDULED', 'COMPLETED', 'CANCELLED', 'MISSED') NOT NULL DEFAULT 'SCHEDULED',
    `ownerRole` ENUM('OWNER', 'CEO', 'GERONTOLOGIST', 'GERIATRICIAN', 'FAMILY_DOCTOR', 'PSYCHOLOGIST', 'PHYSIOTHERAPIST', 'NUTRITIONIST', 'CHEF', 'NURSE', 'FINANCE', 'FAMILY', 'RESIDENT') NOT NULL,
    `notes` VARCHAR(500) NULL,
    `createdById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `sessions_orgId_scheduledAt_idx`(`orgId`, `scheduledAt`),
    INDEX `sessions_residentId_scheduledAt_idx`(`residentId`, `scheduledAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_residentId_fkey` FOREIGN KEY (`residentId`) REFERENCES `residents`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
